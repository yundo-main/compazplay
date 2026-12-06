// 레슨 솔루션 회귀 테스트 — 모든 레슨을 학생이 실제로 풀 수 있는지 검증한다.
// 각 레슨의 startDocument를 엔진에 올리고, 안내 단계대로 콘솔 명령·dispatch를 실행한 뒤
// grade()가 통과하는지 본다. 레슨 JSON·엔진·채점기 어느 쪽이 깨져도 여기서 잡힌다.

import { createSimulator, type Simulator } from "@ping9/engine";
import type { TopologyDocument } from "@ping9/shared";
import { expect, test } from "vitest";
import { grade } from "./grader";
import { LESSONS } from "./lessons";
import type { Lesson } from "./lesson";

const lesson = (id: string): Lesson => {
  const found = LESSONS.find((entry) => entry.id === id);
  if (found === undefined) throw new Error(`레슨 없음: ${id}`);
  return found;
};

const idOf = (document: TopologyDocument, name: string): string => {
  const device = document.devices.find((entry) => entry.name === name);
  if (device === undefined) throw new Error(`장비 없음: ${name}`);
  return device.id;
};

function open(target: Lesson): { sim: Simulator; id: (name: string) => string } {
  const document = target.startDocument;
  if (document === undefined) throw new Error(`퀴즈 레슨은 솔루션 테스트 대상이 아님: ${target.id}`);
  const sim = createSimulator();
  const result = sim.load(document);
  expect(result.ok).toBe(true);
  return { sim, id: (name) => idOf(document, name) };
}

/** 콘솔 명령을 순서대로 실행 — 한 줄이라도 error 줄이 나오면 그 줄을 가리켜 실패한다 */
async function run(sim: Simulator, device: string, lines: readonly string[]): Promise<void> {
  for (const line of lines) {
    const result = await sim.console(device).exec(line);
    expect(result.lines.filter((entry) => entry.kind === "error"), `실패한 명령: ${line}`).toEqual([]);
  }
}

test("N1 첫 ping — 두 PC에 주소를 주고 양방향 ping", async () => {
  const target = lesson("n1-first-ping");
  const { sim, id } = open(target);
  expect(sim.dispatch({ type: "pc/set-ip", deviceId: id("PC1"), ip: "192.168.1.10", mask: "255.255.255.0", gateway: null }).ok).toBe(true);
  expect(sim.dispatch({ type: "pc/set-ip", deviceId: id("PC2"), ip: "192.168.1.20", mask: "255.255.255.0", gateway: null }).ok).toBe(true);
  await sim.console(id("PC1")).exec("ping -n 1 192.168.1.20");
  await sim.console(id("PC2")).exec("ping -n 1 192.168.1.10");
  const result = await grade(sim, target);
  expect(result.ok).toBe(true);
});

test("N1 디버그 — PC2의 잘못된 주소를 찾아 고친다", async () => {
  const target = lesson("n1-debug-wrong-ip");
  const { sim, id } = open(target);
  // 시작 상태는 진짜로 깨져 있어야 한다 (디버그 레슨 전제)
  expect((await grade(sim, target)).ok).toBe(false);
  expect(sim.dispatch({ type: "pc/set-ip", deviceId: id("PC2"), ip: "192.168.1.20", mask: "255.255.255.0", gateway: null }).ok).toBe(true);
  await sim.console(id("PC1")).exec("ping -n 1 192.168.1.20");
  await sim.console(id("PC2")).exec("ping -n 1 192.168.1.10");
  const result = await grade(sim, target);
  expect(result.ok).toBe(true);
});

test("N1 클래스풀 — 클래스별 기본 마스크 설정, 다른 네트워크는 실패", async () => {
  const target = lesson("n1-classful-masks");
  const { sim, id } = open(target);
  expect(sim.dispatch({ type: "pc/set-ip", deviceId: id("PC1"), ip: "10.0.0.10", mask: "255.0.0.0", gateway: null }).ok).toBe(true);
  expect(sim.dispatch({ type: "pc/set-ip", deviceId: id("PC2"), ip: "10.0.0.20", mask: "255.0.0.0", gateway: null }).ok).toBe(true);
  expect(sim.dispatch({ type: "pc/set-ip", deviceId: id("PC3"), ip: "172.16.0.10", mask: "255.255.0.0", gateway: null }).ok).toBe(true);
  expect(sim.dispatch({ type: "pc/set-ip", deviceId: id("PC4"), ip: "192.168.1.10", mask: "255.255.255.0", gateway: null }).ok).toBe(true);
  await sim.console(id("PC1")).exec("ping -n 1 10.0.0.20"); // 같은 10.0.0.0/8 — 성공
  await sim.console(id("PC1")).exec("ping -n 1 172.16.0.10"); // 다른 네트워크 + 게이트웨이 없음 — 실패
  await sim.console(id("PC1")).exec("ping -n 1 192.168.1.10");
  const result = await grade(sim, target);
  expect(result.ok).toBe(true);
});

test("N2 ARP — 요청·응답·학습·타임아웃을 추적", async () => {
  const target = lesson("n2-arp-watch");
  const { sim, id } = open(target);
  await sim.console(id("PC1")).exec("ping -n 1 192.168.1.20");
  await sim.console(id("PC1")).exec("ping -n 1 192.168.1.99"); // 응답이 없어 ARP 타임아웃
  await sim.console(id("PC2")).exec("ping -n 1 192.168.1.10");
  const result = await grade(sim, target);
  expect(result.ok).toBe(true);
});


test("N2 ARP 문제 — 이웃 학습과 타임아웃", async () => {
  const target = lesson("n2-arp-neighbor");
  const { sim, id } = open(target);
  await sim.console(id("PC1")).exec("ping -n 1 192.168.1.20");
  await sim.console(id("PC1")).exec("ping -n 1 192.168.1.30");
  await sim.console(id("PC1")).exec("ping -n 1 192.168.1.99"); // 없는 주소 — ARP 타임아웃
  const result = await grade(sim, target);
  expect(result.ok).toBe(true);
});

test("N3 VLAN — 두 VLAN으로 나눠 같은 VLAN끼리만 통신", async () => {
  const target = lesson("n3-vlan-split");
  const { sim, id } = open(target);
  // 분리 전 PC3 방향 ARP를 학습시킨 까다로운 경로 — 나눈 뒤에도 ping-fail 체크는 통과해야 한다
  await sim.console(id("PC1")).exec("ping -n 1 192.168.1.21");
  await run(sim, id("SW1"), [
    "enable", "configure terminal",
    "vlan 10", "vlan 20",
    "interface fastethernet0/1", "switchport mode access", "switchport access vlan 10",
    "interface fastethernet0/2", "switchport access vlan 10",
    "interface fastethernet0/3", "switchport access vlan 20",
    "interface fastethernet0/4", "switchport access vlan 20",
    "end",
  ]);
  await sim.console(id("PC1")).exec("ping -n 1 192.168.1.12"); // 같은 VLAN — 성공
  await sim.console(id("PC1")).exec("ping -n 1 192.168.1.21"); // 다른 VLAN — 실패해야 함
  await sim.console(id("PC3")).exec("ping -n 1 192.168.1.22"); // VLAN 20 쌍도 확인
  const result = await grade(sim, target);
  expect(result.ok).toBe(true);
});


test("N3 VLAN 문제 — 부서별 VLAN 배정", async () => {
  const target = lesson("n3-vlan-teams");
  const { sim, id } = open(target);
  await run(sim, id("SW1"), [
    "enable", "configure terminal",
    "vlan 10", "name sales", "vlan 20", "name dev",
    "interface fastethernet0/1", "switchport mode access", "switchport access vlan 10",
    "interface fastethernet0/2", "switchport access vlan 10",
    "interface fastethernet0/3", "switchport access vlan 20",
    "interface fastethernet0/4", "switchport access vlan 20",
    "end",
  ]);
  await sim.console(id("PC1")).exec("ping -n 1 192.168.1.12");
  await sim.console(id("PC3")).exec("ping -n 1 192.168.1.22");
  await sim.console(id("PC1")).exec("ping -n 1 192.168.1.21"); // 다른 VLAN — 실패해야 함
  const result = await grade(sim, target);
  expect(result.ok).toBe(true);
});

test("N4 L3 스위치 — SVI + ip routing으로 VLAN 간 통신", async () => {
  const target = lesson("n4-intervlan-routing");
  const { sim, id } = open(target);
  await run(sim, id("SW1"), [
    "enable", "configure terminal",
    "interface vlan 10", "ip address 192.168.10.1 255.255.255.0",
    "interface vlan 20", "ip address 192.168.20.1 255.255.255.0",
    "exit", "ip routing", "end",
  ]);
  await sim.console(id("PC1")).exec("ping -n 1 192.168.20.10");
  await sim.console(id("PC2")).exec("ping -n 1 192.168.10.10"); // 반대 방향
  const result = await grade(sim, target);
  expect(result.ok).toBe(true);
});


test("N4 SVI 문제 — VLAN 30·40 게이트웨이와 ip routing", async () => {
  const target = lesson("n4-svi-office");
  const { sim, id } = open(target);
  await run(sim, id("SW1"), [
    "enable", "configure terminal",
    "interface vlan 30", "ip address 192.168.30.1 255.255.255.0",
    "interface vlan 40", "ip address 192.168.40.1 255.255.255.0",
    "exit", "ip routing", "end",
  ]);
  await sim.console(id("PC1")).exec("ping -n 1 192.168.40.10");
  await sim.console(id("PC2")).exec("ping -n 1 192.168.30.10"); // 반대 방향
  const result = await grade(sim, target);
  expect(result.ok).toBe(true);
});

test("N5 서브넷 — /25 둘로 나눠 주소 배정", async () => {
  const target = lesson("n5-subnet-split");
  const { sim, id } = open(target);
  const setIp = (device: string, port: string, ip: string, mask: string) =>
    expect(sim.dispatch({ type: "interface/set-ip", deviceId: device, port, ip, mask }).ok).toBe(true);
  expect(sim.dispatch({ type: "pc/set-ip", deviceId: id("PC1"), ip: "192.168.4.10", mask: "255.255.255.128", gateway: "192.168.4.1" }).ok).toBe(true);
  expect(sim.dispatch({ type: "pc/set-ip", deviceId: id("PC2"), ip: "192.168.4.138", mask: "255.255.255.128", gateway: "192.168.4.129" }).ok).toBe(true);
  setIp(id("R1"), "GigabitEthernet0/0", "192.168.4.1", "255.255.255.128");
  setIp(id("R1"), "GigabitEthernet0/1", "192.168.4.129", "255.255.255.128");
  for (const port of ["GigabitEthernet0/0", "GigabitEthernet0/1"]) {
    expect(sim.dispatch({ type: "interface/set-admin", deviceId: id("R1"), port, adminUp: true }).ok).toBe(true);
  }
  await sim.console(id("PC1")).exec("ping -n 1 192.168.4.138");
  await sim.console(id("PC2")).exec("ping -n 1 192.168.4.10"); // 반대 방향
  const result = await grade(sim, target);
  expect(result.ok).toBe(true);
});

test("N5 서브넷 문제 — /24를 /26 넷으로 나눠 네 LAN에 배정", async () => {
  const target = lesson("n5-subnet-quad");
  const { sim, id } = open(target);
  const setIp = (device: string, port: string, ip: string, mask: string) =>
    expect(sim.dispatch({ type: "interface/set-ip", deviceId: device, port, ip, mask }).ok).toBe(true);
  const ports = ["GigabitEthernet0/0", "GigabitEthernet0/1", "GigabitEthernet0/2", "GigabitEthernet0/3"];
  setIp(id("R1"), ports[0]!, "192.168.8.1", "255.255.255.192");
  setIp(id("R1"), ports[1]!, "192.168.8.65", "255.255.255.192");
  setIp(id("R1"), ports[2]!, "192.168.8.129", "255.255.255.192");
  setIp(id("R1"), ports[3]!, "192.168.8.193", "255.255.255.192");
  for (const port of ports) {
    expect(sim.dispatch({ type: "interface/set-admin", deviceId: id("R1"), port, adminUp: true }).ok).toBe(true);
  }
  expect(sim.dispatch({ type: "pc/set-ip", deviceId: id("PC1"), ip: "192.168.8.10", mask: "255.255.255.192", gateway: "192.168.8.1" }).ok).toBe(true);
  expect(sim.dispatch({ type: "pc/set-ip", deviceId: id("PC2"), ip: "192.168.8.74", mask: "255.255.255.192", gateway: "192.168.8.65" }).ok).toBe(true);
  expect(sim.dispatch({ type: "pc/set-ip", deviceId: id("PC3"), ip: "192.168.8.138", mask: "255.255.255.192", gateway: "192.168.8.129" }).ok).toBe(true);
  expect(sim.dispatch({ type: "pc/set-ip", deviceId: id("PC4"), ip: "192.168.8.202", mask: "255.255.255.192", gateway: "192.168.8.193" }).ok).toBe(true);
  await sim.console(id("PC1")).exec("ping -n 1 192.168.8.202");
  await sim.console(id("PC4")).exec("ping -n 1 192.168.8.10"); // 반대 방향
  const result = await grade(sim, target);
  expect(result.ok).toBe(true);
});

test("N5 VLSM 문제 — 호스트 수에 맞는 서로 다른 마스크 배정", async () => {
  const target = lesson("n5-vlsm-lans");
  const { sim, id } = open(target);
  const setIp = (device: string, port: string, ip: string, mask: string) =>
    expect(sim.dispatch({ type: "interface/set-ip", deviceId: device, port, ip, mask }).ok).toBe(true);
  setIp(id("R1"), "GigabitEthernet0/0", "192.168.50.1", "255.255.255.192");
  setIp(id("R1"), "GigabitEthernet0/1", "192.168.50.65", "255.255.255.224");
  setIp(id("R1"), "GigabitEthernet0/2", "192.168.50.97", "255.255.255.240");
  for (const port of ["GigabitEthernet0/0", "GigabitEthernet0/1", "GigabitEthernet0/2"]) {
    expect(sim.dispatch({ type: "interface/set-admin", deviceId: id("R1"), port, adminUp: true }).ok).toBe(true);
  }
  expect(sim.dispatch({ type: "pc/set-ip", deviceId: id("PC-A"), ip: "192.168.50.10", mask: "255.255.255.192", gateway: "192.168.50.1" }).ok).toBe(true);
  expect(sim.dispatch({ type: "pc/set-ip", deviceId: id("PC-B"), ip: "192.168.50.70", mask: "255.255.255.224", gateway: "192.168.50.65" }).ok).toBe(true);
  expect(sim.dispatch({ type: "pc/set-ip", deviceId: id("PC-C"), ip: "192.168.50.100", mask: "255.255.255.240", gateway: "192.168.50.97" }).ok).toBe(true);
  await sim.console(id("PC-A")).exec("ping -n 1 192.168.50.100");
  await sim.console(id("PC-C")).exec("ping -n 1 192.168.50.10"); // 반대 방향
  const result = await grade(sim, target);
  expect(result.ok).toBe(true);
});

test("N5 수퍼네팅 문제 — 세 /24를 /22 요약 경로 한 줄로", async () => {
  const target = lesson("n5-supernet-summary");
  const { sim, id } = open(target);
  // 개별 /24 세 줄로는 mask 체크를 통과 못 한다 — /22 요약이어야 한다
  await run(sim, id("R1"), [
    "enable", "configure terminal",
    "ip route 10.1.0.0 255.255.252.0 10.255.0.2", "end",
  ]);
  await sim.console(id("PC1")).exec("ping -n 1 10.1.0.10");
  await sim.console(id("PC1")).exec("ping -n 1 10.1.1.10");
  await sim.console(id("PC1")).exec("ping -n 1 10.1.2.10");
  const result = await grade(sim, target);
  expect(result.ok).toBe(true);
});

test("N6 게이트웨이 — 라우터 주소·게이트웨이 설정 후 양방향 ping", async () => {
  const target = lesson("n6-router-gateway");
  const { sim, id } = open(target);
  const setIp = (device: string, port: string, ip: string, mask: string) =>
    expect(sim.dispatch({ type: "interface/set-ip", deviceId: device, port, ip, mask }).ok).toBe(true);
  setIp(id("R1"), "GigabitEthernet0/0", "192.168.1.1", "255.255.255.0");
  setIp(id("R1"), "GigabitEthernet0/1", "10.0.0.1", "255.255.255.0");
  for (const port of ["GigabitEthernet0/0", "GigabitEthernet0/1"]) {
    expect(sim.dispatch({ type: "interface/set-admin", deviceId: id("R1"), port, adminUp: true }).ok).toBe(true);
  }
  expect(sim.dispatch({ type: "pc/set-ip", deviceId: id("PC1"), ip: "192.168.1.10", mask: "255.255.255.0", gateway: "192.168.1.1" }).ok).toBe(true);
  expect(sim.dispatch({ type: "pc/set-ip", deviceId: id("PC2"), ip: "10.0.0.10", mask: "255.255.255.0", gateway: "10.0.0.1" }).ok).toBe(true);
  await sim.console(id("PC1")).exec("ping -n 1 10.0.0.10");
  await sim.console(id("PC2")).exec("ping -n 1 192.168.1.10");
  const result = await grade(sim, target);
  expect(result.ok).toBe(true);
});

test("N6 디버그 — PC1 게이트웨이 오타를 고친다", async () => {
  const target = lesson("n6-debug-gateway");
  const { sim, id } = open(target);
  expect((await grade(sim, target)).ok).toBe(false);
  expect(sim.dispatch({ type: "pc/set-ip", deviceId: id("PC1"), ip: "192.168.1.10", mask: "255.255.255.0", gateway: "192.168.1.1" }).ok).toBe(true);
  await sim.console(id("PC1")).exec("ping -n 1 10.0.0.10");
  await sim.console(id("PC2")).exec("ping -n 1 192.168.1.10");
  const result = await grade(sim, target);
  expect(result.ok).toBe(true);
});

test("N7 RIP — 세 라우터가 경로를 나눠 PC 간 통신", async () => {
  const target = lesson("n7-rip-share");
  const { sim, id } = open(target);
  for (const name of ["R1", "R2", "R3"]) {
    await run(sim, id(name), ["enable", "configure terminal", "router rip", "version 2", "network 10.0.0.0", "end"]);
  }
  await sim.console(id("PC1")).exec("ping -n 1 10.0.3.10");
  await sim.console(id("PC2")).exec("ping -n 1 10.0.1.10"); // 반대 방향
  const result = await grade(sim, target);
  expect(result.ok).toBe(true);
});

test("N7 디버그 — RIP network 선언이 빠진 R2를 고친다", async () => {
  const target = lesson("n7-debug-rip-silent");
  const { sim, id } = open(target);
  expect((await grade(sim, target)).ok).toBe(false);
  await run(sim, id("R2"), ["enable", "configure terminal", "router rip", "version 2", "network 10.0.0.0", "end"]);
  await sim.console(id("PC1")).exec("ping -n 1 10.0.3.10");
  await sim.console(id("PC2")).exec("ping -n 1 10.0.1.10");
  const result = await grade(sim, target);
  expect(result.ok).toBe(true);
});

test("N8 DNS — 서비스를 켜고 nslookup으로 이름 풀이", async () => {
  const target = lesson("n8-dns-server");
  const { sim, id } = open(target);
  await run(sim, id("SRV1"), ["systemctl start dns"]);
  await run(sim, id("PC1"), ["nslookup www.ping9.test 10.0.2.10"]);
  await sim.console(id("PC1")).exec("ping -n 1 10.0.2.10"); // 얻은 주소로 ping
  const result = await grade(sim, target);
  expect(result.ok).toBe(true);
});


test("N8 DNS 문제 — 두 이름 등록 후 nslookup", async () => {
  const target = lesson("n8-dns-records");
  const { sim, id } = open(target);
  expect(sim.dispatch({ type: "server/add-dns-record", deviceId: id("SRV1"), name: "www.ping9.test", address: "10.0.2.20" }).ok).toBe(true);
  expect(sim.dispatch({ type: "server/add-dns-record", deviceId: id("SRV1"), name: "files.ping9.test", address: "10.0.2.20" }).ok).toBe(true);
  await run(sim, id("SRV1"), ["systemctl start dns"]);
  await run(sim, id("PC1"), ["nslookup www.ping9.test 10.0.2.10"]);
  await run(sim, id("PC1"), ["nslookup files.ping9.test 10.0.2.10"]);
  await sim.console(id("PC1")).exec("ping -n 1 10.0.2.20");
  const result = await grade(sim, target);
  expect(result.ok).toBe(true);
});

test("N9 로드밸런서 — 프런트엔드·백엔드 등록 후 요청 분배", async () => {
  const target = lesson("n9-lb-balance");
  const { sim, id } = open(target);
  expect(sim.dispatch({
    type: "lb/set-frontends", deviceId: id("LB1"),
    frontends: [{
      listenPort: 80, mode: "http",
      backends: [
        { ip: "10.0.2.10", port: 80, weight: 1 },
        { ip: "10.0.2.20", port: 80, weight: 1 },
      ],
    }],
  }).ok).toBe(true);
  await run(sim, id("PC1"), ["curl http://10.0.1.1"]);
  const result = await grade(sim, target);
  expect(result.ok).toBe(true);
});


test("N9 LB 문제 — 3:1 가중치 프런트엔드", async () => {
  const target = lesson("n9-lb-weighted");
  const { sim, id } = open(target);
  expect(sim.dispatch({
    type: "lb/set-frontends", deviceId: id("LB1"),
    frontends: [{
      listenPort: 80, mode: "http",
      backends: [
        { ip: "10.0.2.10", port: 80, weight: 3 },
        { ip: "10.0.2.20", port: 80, weight: 1 },
      ],
    }],
  }).ok).toBe(true);
  await run(sim, id("PC1"), ["curl http://10.0.1.1", "curl http://10.0.1.1"]);
  const result = await grade(sim, target);
  expect(result.ok).toBe(true);
});

test("N10 NAT — 사설망이 공인 주소로 바뀌어 바깥과 통신", async () => {
  const target = lesson("n10-nat-outside");
  const { sim, id } = open(target);
  await run(sim, id("R1"), [
    "enable", "configure terminal",
    "interface GigabitEthernet0/0", "ip address 192.168.1.1 255.255.255.0", "no shutdown", "ip nat inside",
    "interface GigabitEthernet0/1", "ip address 203.0.113.1 255.255.255.0", "no shutdown", "ip nat outside",
    "exit", "access-list 1 permit 192.168.1.0 0.0.0.255",
    "ip nat inside source list 1 interface GigabitEthernet0/1 overload", "end",
  ]);
  await sim.console(id("PC1")).exec("ping -n 1 203.0.113.1"); // NAT 없이도 닿는 라우터 바깥 주소
  await sim.console(id("PC1")).exec("ping -n 1 203.0.113.10");
  const result = await grade(sim, target);
  expect(result.ok).toBe(true);
});

test("N10 디버그 — 뒤집힌 inside/outside를 바로잡는다", async () => {
  const target = lesson("n10-debug-nat-swapped");
  const { sim, id } = open(target);
  expect((await grade(sim, target)).ok).toBe(false);
  await run(sim, id("R1"), [
    "enable", "configure terminal",
    "interface GigabitEthernet0/0", "no ip nat outside", "ip nat inside",
    "interface GigabitEthernet0/1", "no ip nat inside", "ip nat outside",
    "end",
  ]);
  await sim.console(id("PC1")).exec("ping -n 1 203.0.113.1");
  await sim.console(id("PC1")).exec("ping -n 1 203.0.113.10");
  const result = await grade(sim, target);
  expect(result.ok).toBe(true);
});

test("N11 방화벽 — ping은 막고 웹만 여는 iptables", async () => {
  const target = lesson("n11-firewall-rules");
  const { sim, id } = open(target);
  await run(sim, id("SRV1"), ["iptables -A INPUT -p icmp -j DROP"]);
  await sim.console(id("PC1")).exec("ping -n 1 10.0.2.10");
  await run(sim, id("SRV1"), [
    "iptables -F INPUT", "iptables -P INPUT DROP", "iptables -A INPUT -p tcp --dport 80 -j ACCEPT",
  ]);
  await run(sim, id("PC1"), ["curl http://10.0.2.10"]);
  const result = await grade(sim, target);
  expect(result.ok).toBe(true);
});


test("N11 디버그 — 뒤집힌 방화벽 규칙 고치기", async () => {
  const target = lesson("n11-debug-firewall-web");
  const { sim, id } = open(target);
  // 시작 상태는 뒤집혀 있어야 한다 — ping은 열리고 웹은 막힘
  expect((await grade(sim, target)).ok).toBe(false);
  await run(sim, id("SRV1"), [
    "iptables -F INPUT", "iptables -P INPUT DROP", "iptables -A INPUT -p tcp --dport 80 -j ACCEPT",
  ]);
  await sim.console(id("PC1")).exec("ping -n 1 10.0.2.10"); // 막혀야 함
  await run(sim, id("PC1"), ["curl http://10.0.2.10"]);
  const result = await grade(sim, target);
  expect(result.ok).toBe(true);
});

test("N12 IPsec — ESP 터널로 ISP 너머 사설망 통신", async () => {
  const target = lesson("n12-ipsec-tunnel");
  const { sim, id } = open(target);
  await run(sim, id("R1"), [
    "enable", "configure terminal",
    "ip route 192.168.2.0 255.255.255.0 10.0.13.2",
    "crypto ipsec profile VPN",
    "source-interface GigabitEthernet0/1", "peer 10.0.23.2",
    "local-subnet 192.168.1.0 255.255.255.0", "remote-subnet 192.168.2.0 255.255.255.0",
    "key-id PING9LAB", "spi inbound 2001", "spi outbound 1001", "no shutdown", "end",
  ]);
  await run(sim, id("R2"), [
    "enable", "configure terminal",
    "ip route 192.168.1.0 255.255.255.0 10.0.23.1",
    "crypto ipsec profile VPN",
    "source-interface GigabitEthernet0/0", "peer 10.0.13.1",
    "local-subnet 192.168.2.0 255.255.255.0", "remote-subnet 192.168.1.0 255.255.255.0",
    "key-id PING9LAB", "spi inbound 1001", "spi outbound 2001", "no shutdown", "end",
  ]);
  await sim.console(id("PC_A")).exec("ping -n 1 192.168.2.10");
  await sim.console(id("PC_B")).exec("ping -n 1 192.168.1.10"); // 터널은 양방향
  const result = await grade(sim, target);
  expect(result.ok).toBe(true);
});
test("N12 디버그 — 어긋난 remote·SPI 고치기", async () => {
  const target = lesson("n12-debug-ipsec-mismatch");
  const { sim, id } = open(target);
  expect((await grade(sim, target)).ok).toBe(false);
  await run(sim, id("R2"), [
    "enable", "configure terminal",
    "crypto ipsec profile VPN",
    "remote-subnet 192.168.1.0 255.255.255.0", "spi inbound 1001", "end",
  ]);
  await sim.console(id("PC_A")).exec("ping -n 1 192.168.2.10");
  await sim.console(id("PC_B")).exec("ping -n 1 192.168.1.10");
  const result = await grade(sim, target);
  expect(result.ok).toBe(true);
});
