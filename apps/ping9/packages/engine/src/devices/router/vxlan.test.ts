import { normalizeRouterConfig, validateDocument, validateTrace } from "@ping9/shared";
import type { ConsoleResult, RouterDevice } from "@ping9/shared";
import { vxlanLabDocument, VXLAN_LAB as LAB, vxlanUnderlayDocument } from "@ping9/shared/examples";
import { describe, expect, test } from "vitest";
import { createSimulator } from "../../simulator";

const text = (result: ConsoleResult) => result.lines.flatMap(line => line.kind === "text" ? [line.text] : []).join("\n");
const open = (document = vxlanLabDocument) => { const sim = createSimulator(); expect(sim.load(document).ok).toBe(true); return sim; };
const configOf = (sim: ReturnType<typeof open>, id: string) => (sim.getSnapshot().document.devices.find(device => device.id === id) as RouterDevice).config;
const latest = (sim: ReturnType<typeof open>) => sim.getTrace(sim.getSnapshot().traces[0]!.id)!;
const ping = async (sim: ReturnType<typeof open>, id: string = LAB.pcA, target = "192.168.50.20") => text(await sim.console(id).exec(`ping -n 1 ${target}`));
async function run(sim: ReturnType<typeof open>, id: string, lines: readonly string[]) {
  for (const line of lines) expect((await sim.console(id).exec(line)).lines.filter(item => item.kind === "error"), line).toEqual([]);
}

describe("VXLAN은 인터넷 구름 위로 L2를 잇는다", () => {
  test("브리지 없이는 실패하고 VyOS로 양 끝을 설정하면 같은 서브넷 ping이 성공한다", async () => {
    const sim = open(vxlanUnderlayDocument);
    expect(await ping(sim)).not.toContain("bytes=32");
    for (const [id, localEth, sourceEth, peer] of [
      [LAB.r1, "eth0", "eth1", "1.0.0.6"],
      [LAB.r2, "eth1", "eth0", "1.0.0.2"],
    ] as const) {
      await run(sim, id, ["configure", "set interfaces vxlan vxlan0 vni 100", `set interfaces vxlan vxlan0 remote ${peer}`,
        `set interfaces vxlan vxlan0 source-interface ${sourceEth}`,
        "set interfaces bridge br0 member interface vxlan0", `set interfaces bridge br0 member interface ${localEth}`, "commit", "exit"]);
      expect(text(await sim.console(id).exec("show interfaces vxlan vxlan0"))).toContain("up");
    }
    expect(await ping(sim)).toContain("bytes=32");
    expect(await ping(sim, LAB.pcB, "192.168.50.10")).toContain("bytes=32");
  });

  test("봉투는 UDP/4789+VNI를 싣고 구름이 바깥 주소만 전달하며 안쪽 이더넷은 보존된다", async () => {
    const sim = open(); await ping(sim);
    const trace = latest(sim);
    expect(trace.result.status).toBe("success"); expect(validateTrace(trace).ok).toBe(true);
    const transit = trace.events.filter(event => event.deviceId === LAB.cloud && event.reason.code === "IPV4_FORWARDED");
    expect(transit).toHaveLength(4);
    expect(transit[0]!.frame).toMatchObject({
      ipv4: { sourceIp: "1.0.0.2", destinationIp: "1.0.0.6", protocol: 17 },
      udp: { destinationPort: 4789 },
      vxlan: { vni: 100, payload: { arp: { operation: "request", targetIp: "192.168.50.20" } } },
    });
    expect(trace.events.filter(event => event.reason.code === "VXLAN_ENCAPSULATED")).toHaveLength(4);
    expect(trace.events.filter(event => event.reason.code === "VXLAN_DECAPSULATED")).toHaveLength(4);
  });

  test.each(["shutdown", "no-route", "wrong-vni", "wrong-peer"])("장애 %s는 실패하고 복원 후 성공한다", async kind => {
    const sim = open();
    if (kind === "shutdown") sim.dispatch({ type: "interface/set-admin", deviceId: LAB.r2, port: "Vxlan0", adminUp: false });
    if (kind === "no-route") sim.dispatch({ type: "route/remove", deviceId: LAB.r1, network: "1.0.0.4", mask: "255.255.255.252", nextHop: "1.0.0.1" });
    if (kind === "wrong-vni") sim.dispatch({ type: "vxlan/set", deviceId: LAB.r2, name: "Vxlan0", config: { ...configOf(sim, LAB.r2).vxlans!.Vxlan0!, vni: 200 } });
    if (kind === "wrong-peer") sim.dispatch({ type: "vxlan/set", deviceId: LAB.r2, name: "Vxlan0", config: { ...configOf(sim, LAB.r2).vxlans!.Vxlan0!, destination: "1.0.0.1" } });
    expect(await ping(sim)).not.toContain("bytes=32");
    expect(validateTrace(latest(sim)).ok).toBe(true);
    sim.load(vxlanLabDocument); expect(await ping(sim)).toContain("bytes=32");
  });

  test("show configuration commands로 재구성하고 JSON을 왕복해도 브리지가 유지된다", async () => {
    const source = open(); const target = open(vxlanUnderlayDocument);
    for (const id of [LAB.r1, LAB.r2]) {
      const lines = text(await source.console(id).exec("show configuration commands")).split("\n");
      await run(target, id, ["configure", ...lines, "commit", "exit"]);
      const stripped = (config: RouterDevice["config"]) => ({ ...normalizeRouterConfig(config), vyos: undefined });
      expect(stripped(configOf(target, id))).toEqual(stripped(configOf(source, id)));
    }
    expect(await ping(target)).toContain("bytes=32");
    const sim = open(); expect(sim.load(JSON.parse(JSON.stringify(vxlanLabDocument))).ok).toBe(true);
    expect(validateDocument(sim.getSnapshot().document).ok).toBe(true);
    expect(await ping(sim)).toContain("bytes=32");
  });
});
