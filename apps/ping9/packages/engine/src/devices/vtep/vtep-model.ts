// VTEP 모델 (E6.121) — eth0↔eth1 전용 VXLAN 터널 끝장비.
// eth0으로 들어온 L2 프레임을 전부 UDP/4789 봉투로 싸 상대 VTEP(remote)으로 보내고,
// eth1으로 온 봉투를 풀어 eth0 링크로 내보낸다. 라우팅·스위칭·MAC 학습은 없다 —
// "터널=긴 케이블" 단순화는 라우터의 VXLAN 브리지(E6.109)와 같다.
// 언더레이는 eth1의 ip/mask + gateway 하나뿐 — remote가 같은 서브넷이면 remote로,
// 아니면 gateway로 ARP한다. 설정은 reducer(vtep/set)로만 바뀐다 — CLI가 없다.

import { BROADCAST_MAC, VXLAN_PORT, isSameNetwork } from "@ping9/shared";
import type { DeviceView, FrameSnapshot, IcmpMessage, Ipv4Header, TopologyDocument, VtepDevice } from "@ping9/shared";

import type { Frame, SimContext, TimerRef } from "../../kernel";
import { deviceRef, findDevice, isAdminUp, portLink, portMac } from "../../topology";
import { portViewsOf } from "../../views";
import { transmit } from "../link";
import type { ConfigChange, DeviceModel } from "../model";
import { ArpModule } from "../../protocols/arp";
import type { PendingSend } from "../../protocols/arp";

const TTL = 64;

function vtepIn(document: TopologyDocument, deviceId: string): VtepDevice | undefined {
  const device = findDevice(document, deviceId);
  return device?.kind === "vtep" ? device : undefined;
}

export class VtepModel implements DeviceModel {
  readonly deviceId: string;
  readonly #getDocument: () => TopologyDocument;
  /** eth1의 ARP — eth0은 L2 통과라 ARP를 안 쓴다 */
  #wanArp: ArpModule | undefined;

  constructor(deviceId: string, getDocument: () => TopologyDocument) {
    this.deviceId = deviceId;
    this.#getDocument = getDocument;
  }

  #device(): VtepDevice {
    const device = vtepIn(this.#getDocument(), this.deviceId);
    if (device === undefined) throw new Error(`VtepModel: vtep ${this.deviceId} is not in the document`);
    return device;
  }

  #arp(): ArpModule {
    if (this.#wanArp === undefined) {
      const getDocument = this.#getDocument;
      const deviceId = this.deviceId;
      const current = () => this.#device();
      this.#wanArp = new ArpModule({
        get device() { return deviceRef(current()); },
        ipOf: () => current().config.ip,
        macOf: () => portMac(current(), "eth1"),
        linkOf: () => portLink(getDocument(), { deviceId, port: "eth1" })?.linkId,
        transmit: (ctx, _port, frame) => transmit(ctx, getDocument(), { deviceId, port: "eth1" }, frame),
      });
    }
    return this.#wanArp;
  }

  onFrame(ctx: SimContext, port: string, frame: Frame): void {
    const device = this.#device();
    const ref = deviceRef(device);
    if (!isAdminUp(device, port)) {
      ctx.record({ frame, deviceId: device.id, inPort: port, layer: "L2", action: "drop",
        reason: { code: "IF_DOWN", params: { device: ref, port } } });
      return;
    }
    if (port === "eth0") { this.#encapsulate(ctx, frame); return; }
    // eth1 — 언더레이: ARP와 자기 주소의 UDP/4789만 본다
    const mac = frame.snapshot.ethernet.destinationMac;
    if (mac !== portMac(device, "eth1") && mac !== BROADCAST_MAC) {
      ctx.record({ frame, deviceId: device.id, inPort: port, layer: "L2", action: "drop",
        reason: { code: "NOT_FOR_ME", params: { device: ref } } });
      return;
    }
    if (frame.snapshot.arp !== undefined) { this.#arp().onArp(ctx, "eth1", frame); return; }
    this.#receiveIp(ctx, frame);
  }

  /** eth0으로 들어온 프레임을 UDP/4789 봉투로 싸서 remote로 보낸다 */
  #encapsulate(ctx: SimContext, frame: Frame): void {
    const device = this.#device();
    const config = device.config;
    const reject = (detail: string) => ctx.record({
      frame, deviceId: device.id, layer: "VXLAN", action: "drop",
      reason: { code: "VXLAN_REJECTED", params: { device: deviceRef(device), detail } },
    });
    if (config.adminUp === false) { reject("터널이 꺼져 있습니다"); return; }
    if (config.ip === undefined || config.vni === undefined || config.remote === undefined) {
      reject("터널 미완성 — eth1 주소·VNI·상대 주소를 설정해 주세요");
      return;
    }
    // remote가 eth1 서브넷 안이면 remote로, 아니면 기본 경로로 보낸다
    const nextHop = config.mask !== undefined && isSameNetwork(config.remote, config.ip, config.mask)
      ? config.remote : config.gateway;
    if (nextHop === undefined) {
      reject("언더레이 경로가 없어요 — 상대가 다른 서브넷이면 기본 경로(gateway)가 필요합니다");
      return;
    }
    const outer = ctx.updateFrame(frame, {
      ethernet: frame.snapshot.ethernet,
      ipv4: { sourceIp: config.ip, destinationIp: config.remote, ttl: TTL, protocol: 17 },
      udp: { sourcePort: VXLAN_PORT, destinationPort: VXLAN_PORT },
      vxlan: { vni: config.vni, payload: frame.snapshot },
    });
    const wrapped = ctx.record({ frame: outer, deviceId: device.id, layer: "VXLAN", action: "create", reason: {
      code: "VXLAN_ENCAPSULATED", params: { device: deviceRef(device), tunnel: "vxlan0", peer: config.remote, vni: config.vni },
    } });
    const ipv4 = outer.snapshot.ipv4!;
    const pending: PendingSend = {
      build: (destinationMac): FrameSnapshot => ({
        ethernet: { sourceMac: portMac(device, "eth1"), destinationMac },
        ipv4, udp: outer.snapshot.udp, vxlan: outer.snapshot.vxlan,
      }),
      onSend: (context, sent, cause) => {
        const linkId = portLink(this.#getDocument(), { deviceId: device.id, port: "eth1" })?.linkId;
        context.record({
          frame: sent, deviceId: device.id, outPort: "eth1", ...(linkId === undefined ? {} : { linkId }),
          ...(cause === undefined ? {} : { parentSeq: cause }), layer: "VXLAN", action: "forward",
          reason: { code: "IPV4_FORWARDED", params: {
            device: deviceRef(device), sourceIp: ipv4.sourceIp, targetIp: ipv4.destinationIp, port: "eth1", nextHop, ttl: ipv4.ttl } },
        });
      },
    };
    this.#arp().send(ctx, "eth1", nextHop, pending, wrapped);
  }

  /** eth1으로 온 IP — 자기 주소의 UDP/4789 봉투만 받고 나머지는 버린다 */
  #receiveIp(ctx: SimContext, frame: Frame): void {
    const device = this.#device();
    const ref = deviceRef(device);
    const { ipv4, icmp } = frame.snapshot;
    if (ipv4 === undefined) return;
    const received = ctx.record({
      frame, deviceId: device.id, inPort: "eth1", layer: "L3", action: "receive",
      reason: { code: "IPV4_RECEIVED", params: { device: ref, sourceIp: ipv4.sourceIp, targetIp: ipv4.destinationIp } },
    });
    const config = device.config;
    if (config.ip === undefined || ipv4.destinationIp !== config.ip) {
      ctx.record({ frame, deviceId: device.id, inPort: "eth1", layer: "L3", action: "drop", parentSeq: received,
        reason: { code: "NOT_FOR_ME", params: { device: ref } } });
      return;
    }
    const { udp, vxlan } = frame.snapshot;
    if (ipv4.protocol === 17 && udp?.destinationPort === VXLAN_PORT && vxlan !== undefined) {
      this.#decapsulate(ctx, frame, received);
      return;
    }
    if (icmp?.type === "echo-request") {
      const request = ctx.record({ frame, deviceId: device.id, inPort: "eth1", layer: "ICMP", action: "receive", parentSeq: received,
        reason: { code: "ICMP_ECHO_REQUEST_RECEIVED", params: { device: ref, sourceIp: ipv4.sourceIp, targetIp: ipv4.destinationIp } } });
      const nextHop = config.mask !== undefined && isSameNetwork(ipv4.sourceIp, config.ip, config.mask)
        ? ipv4.sourceIp : config.gateway;
      if (nextHop === undefined) return;
      const reply: Ipv4Header = { sourceIp: config.ip, destinationIp: ipv4.sourceIp, ttl: TTL };
      const pending: PendingSend = {
        build: (destinationMac): FrameSnapshot => ({
          ethernet: { sourceMac: portMac(device, "eth1"), destinationMac }, ipv4: reply,
          icmp: { type: "echo-reply", sequence: icmp.sequence } as IcmpMessage,
        }),
        onSend: (context, sent, cause) => {
          const linkId = portLink(this.#getDocument(), { deviceId: device.id, port: "eth1" })?.linkId;
          context.record({
            frame: sent, deviceId: device.id, outPort: "eth1", ...(linkId === undefined ? {} : { linkId }),
            ...(cause === undefined ? {} : { parentSeq: cause }), layer: "ICMP", action: "reply",
            reason: { code: "ICMP_ECHO_REPLY_SENT", params: { device: ref, sourceIp: reply.sourceIp, targetIp: reply.destinationIp } },
          });
        },
      };
      this.#arp().send(ctx, "eth1", nextHop, pending, request);
      return;
    }
    // VTEP은 터널만 종단한다 — 다른 패킷은 조용히 버린다
    ctx.record({ frame, deviceId: device.id, inPort: "eth1", layer: "L3", action: "drop", parentSeq: received,
      reason: { code: "NOT_FOR_ME", params: { device: ref } } });
  }

  /** UDP/4789 봉투를 풀어 이더넷 프레임을 eth0 링크로 내보낸다 */
  #decapsulate(ctx: SimContext, frame: Frame, parentSeq: number): void {
    const { ipv4, vxlan } = frame.snapshot;
    const device = this.#device();
    const config = device.config;
    const ok = config.adminUp !== false && vxlan !== undefined && config.vni === vxlan.vni && config.remote === ipv4?.sourceIp;
    if (!ok) {
      ctx.record({ frame, deviceId: device.id, inPort: "eth1", layer: "VXLAN", action: "drop", parentSeq,
        reason: { code: "VXLAN_REJECTED", params: { device: deviceRef(device),
          detail: "VNI/상대 주소가 맞지 않거나 터널이 꺼져 있습니다" } } });
      return;
    }
    const restored = ctx.updateFrame(frame, vxlan!.payload);
    const received = ctx.record({ frame: restored, deviceId: device.id, inPort: "eth1", layer: "VXLAN", action: "receive", parentSeq,
      reason: { code: "VXLAN_DECAPSULATED", params: { device: deviceRef(device), tunnel: "vxlan0", peer: ipv4!.sourceIp, vni: vxlan!.vni } } });
    transmit(ctx, this.#getDocument(), { deviceId: device.id, port: "eth0" }, restored, received);
  }

  onTimer(ctx: SimContext, timer: TimerRef): void {
    this.#wanArp?.onTimer(ctx, timer);
  }

  startRun(): void {
    this.#wanArp?.discardPending();
  }

  arpTable() { return this.#wanArp?.view() ?? []; }

  onConfigChanged(change: ConfigChange): void {
    const before = vtepIn(change.previous, this.deviceId);
    const after = vtepIn(change.document, this.deviceId);
    if (before === undefined || after === undefined) return;
    if (JSON.stringify(before.config) !== JSON.stringify(after.config) ||
      JSON.stringify(change.previous.links) !== JSON.stringify(change.document.links)) {
      this.#wanArp = undefined;
    }
    this.startRun();
  }

  view(): DeviceView {
    const device = this.#device();
    const config = device.config;
    return {
      kind: "vtep",
      ports: portViewsOf(this.#getDocument(), device),
      arpTable: this.arpTable(),
      tunnel: {
        name: "vxlan0", localPort: "eth0", sourceIp: config.ip,
        vni: config.vni, destination: config.remote,
        status: config.adminUp === false ? "admin-down" as const
          : config.vni !== undefined && config.remote !== undefined && config.ip !== undefined ? "up" as const : "down" as const,
      },
    };
  }
}
