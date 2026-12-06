// E6.134 L2 스위치 명령 보강: description, interface range, do 접두어,
// show interfaces status·switchport, show vlan id, mac-table 필터,
// default interface, vlan <list> — 공개 인터페이스(createSimulator)로만 확인한다.
import type { ConsoleLine, ConsoleResult, SwitchConfig } from "@ping9/shared";
import { TWO_PC_SWITCH, twoPcSwitchDocument } from "@ping9/shared/examples";
import { describe, expect, test } from "vitest";

import { switchPort } from "@ping9/shared";

import { createSimulator } from "../../index";
import type { ConsolePort, Simulator } from "../../index";

const SW = TWO_PC_SWITCH.sw1.id;
const CONFIG = ["enable", "configure terminal"];

async function run(port: ConsolePort, ...lines: string[]): Promise<ConsoleResult> {
  let result: ConsoleResult = { lines: [] as readonly ConsoleLine[], prompt: port.prompt() };
  for (const line of lines) result = await port.exec(line);
  return result;
}

function open() {
  const simulator = createSimulator();
  simulator.load(twoPcSwitchDocument);
  return { simulator, port: simulator.console(SW) };
}

const config = (simulator: Simulator) =>
  simulator.getSnapshot().document.devices.find((device) => device.id === SW)!.config as SwitchConfig;
const portOf = (simulator: Simulator, name: string) => switchPort(config(simulator), name);

const textOf = (result: ConsoleResult) =>
  result.lines.map((line) => (line.kind === "text" ? line.text : `[${line.kind}]`));

describe("description — 포트 메모", () => {
  test("여러 단어의 메모를 쓰고 지운다", async () => {
    const { simulator, port } = open();
    await run(port, ...CONFIG, "interface fa0/1");
    expect(await run(port, "description uplink to core")).toEqual({ lines: [], prompt: "SW1(config-if)#" });
    expect(portOf(simulator, "FastEthernet0/1")?.description).toBe("uplink to core");

    expect(await run(port, "no description")).toEqual({ lines: [], prompt: "SW1(config-if)#" });
    expect(portOf(simulator, "FastEthernet0/1")?.description).toBeUndefined();
  });

  test("running-config에 description 줄이 나온다", async () => {
    const { port } = open();
    await run(port, ...CONFIG, "interface fa0/1", "description to pc1", "end");
    const result = await run(port, "show running-config");
    const lines = textOf(result);
    const at = lines.indexOf("interface FastEthernet0/1");
    expect(lines[at + 1]).toBe(" description to pc1");
  });
});

describe("interface range — 여러 포트를 한 번에", () => {
  test("범위로 들어가면 목록 전부에 적용된다", async () => {
    const { simulator, port } = open();
    expect(await run(port, ...CONFIG, "interface range fa0/1-4")).toEqual({
      lines: [],
      prompt: "SW1(config-if)#",
    });
    await run(port, "switchport access vlan 10");
    for (const name of ["FastEthernet0/1", "FastEthernet0/2", "FastEthernet0/3", "FastEthernet0/4"]) {
      expect(portOf(simulator, name)?.accessVlan).toBe(10);
    }
    expect(portOf(simulator, "FastEthernet0/5")?.accessVlan).toBe(1);
  });

  test("쉼표 목록과 섞은 범위도 읽는다", async () => {
    const { simulator, port } = open();
    await run(port, ...CONFIG, "vlan 10", "exit", "interface range fa0/1,fa0/7-8", "switchport access vlan 10");
    expect(portOf(simulator, "FastEthernet0/1")?.accessVlan).toBe(10);
    expect(portOf(simulator, "FastEthernet0/7")?.accessVlan).toBe(10);
    expect(portOf(simulator, "FastEthernet0/8")?.accessVlan).toBe(10);
    expect(portOf(simulator, "FastEthernet0/2")?.accessVlan).toBe(1);
  });

  test("shutdown과 description도 범위 전부에 걸린다", async () => {
    const { simulator, port } = open();
    await run(port, ...CONFIG, "interface range fa0/5-6", "shutdown", "description unused");
    expect(portOf(simulator, "FastEthernet0/5")?.adminUp).toBe(false);
    expect(portOf(simulator, "FastEthernet0/6")?.adminUp).toBe(false);
    expect(portOf(simulator, "FastEthernet0/6")?.description).toBe("unused");
    expect(portOf(simulator, "FastEthernet0/4")?.adminUp).toBe(true);
  });

  test("거꾸로 범위나 없는 포트는 오류다", async () => {
    const { port } = open();
    await run(port, ...CONFIG);
    expect((await run(port, "interface range fa0/4-1")).lines[0]?.kind).toBe("error");
    expect((await run(port, "interface range fa0/9")).lines[0]?.kind).toBe("error");
    expect(port.prompt()).toBe("SW1(config)#");
  });
});

describe("do 접두어 — 설정 모드에서 show", () => {
  test("config와 config-if에서 show를 친다", async () => {
    const { port } = open();
    await run(port, ...CONFIG, "vlan 10", "exit", "interface fa0/1");
    const result = await run(port, "do show vlan brief");
    expect(textOf(result).some((line) => line.includes("10"))).toBe(true);
    expect(result.prompt).toBe("SW1(config-if)#");
  });

  test("do의 Tab 완성과 ? 도움말은 privileged의 것을 보여 준다", async () => {
    const { port } = open();
    await run(port, ...CONFIG);
    expect(port.complete("do sh")).toBe("do show ");
    expect(port.help("do ").map((entry) => entry.token)).toContain("show");
  });
});

describe("show 보강", () => {
  test("show interfaces status — 포트·이름·상태·VLAN", async () => {
    const { port } = open();
    await run(port, ...CONFIG, "interface fa0/1", "description to pc1", "switchport access vlan 10", "end");
    const result = await run(port, "show interfaces status");
    const lines = textOf(result);
    expect(lines[0]).toMatch(/^Port +Name +Status +VLAN$/);
    expect(lines.find((line) => line.startsWith("Fa0/1"))).toMatch(/^Fa0\/1 +to pc1 +\S+ +10$/);
  });

  test("show interfaces switchport — 포트의 스위치 설정", async () => {
    const { port } = open();
    await run(port, ...CONFIG, "interface fa0/1", "switchport mode trunk", "end");
    const result = await run(port, "show interfaces fa0/1 switchport");
    const lines = textOf(result);
    expect(lines).toContain("Name: FastEthernet0/1");
    expect(lines).toContain("Administrative Mode: trunk");
  });

  test("show vlan id — 한 VLAN만", async () => {
    const { port } = open();
    await run(port, ...CONFIG, "vlan 10", "name SALES", "end");
    const result = await run(port, "show vlan id 10");
    const lines = textOf(result);
    expect(lines[0]).toContain("VLAN");
    expect(lines).toHaveLength(2);
    expect(lines[1]).toContain("SALES");
  });

  test("show mac address-table vlan·interface 필터", async () => {
    const { simulator, port } = open();
    // PC끼리 ping을 시켜 주소를 배우게 한다
    await run(port, ...CONFIG, "vlan 10", "exit");
    await run(port, "interface fa0/1", "switchport access vlan 10", "exit");
    await run(port, "interface fa0/2", "switchport access vlan 10", "end");
    const pc1 = simulator.console(TWO_PC_SWITCH.pc1.id);
    await run(pc1, `ping -n 1 ${TWO_PC_SWITCH.pc2.ip}`);

    const all = await run(port, "show mac address-table");
    const rows = textOf(all).slice(1);
    expect(rows.length).toBeGreaterThan(0);

    const filtered = await run(port, "show mac address-table vlan 10");
    expect(textOf(filtered).slice(1)).toEqual(rows);

    const onPort = await run(port, "show mac address-table interface fa0/1");
    for (const row of textOf(onPort).slice(1)) {
      expect(row.trimEnd().endsWith("Fa0/1")).toBe(true);
    }
  });
});

describe("default interface — 포트를 처음 값으로", () => {
  test("모든 설정이 기본으로 돌아간다", async () => {
    const { simulator, port } = open();
    await run(port, ...CONFIG, "vlan 10", "exit", "interface fa0/1",
      "switchport mode trunk", "switchport trunk allowed vlan 10-20",
      "description uplink", "shutdown", "exit");
    expect(await run(port, "default interface fa0/1")).toEqual({ lines: [], prompt: "SW1(config)#" });

    const effective = portOf(simulator, "FastEthernet0/1");
    expect(effective.description).toBeUndefined();
    expect(effective.adminUp).toBe(true);
    expect(effective.mode).toBe("access");
    expect(effective.accessVlan).toBe(1);
    expect(effective.allowedVlans).toEqual([[1, 4094]]);
  });
});

describe("vlan <list> — 여러 VLAN을 한 번에", () => {
  test("쉼표와 범위로 만들고 지운다", async () => {
    const { simulator, port } = open();
    expect(await run(port, ...CONFIG, "vlan 10,20-22")).toEqual({ lines: [], prompt: "SW1(config)#" });
    expect(config(simulator).vlans.map((vlan) => vlan.id)).toEqual([1, 10, 20, 21, 22]);

    expect(await run(port, "no vlan 20-21")).toEqual({ lines: [], prompt: "SW1(config)#" });
    expect(config(simulator).vlans.map((vlan) => vlan.id)).toEqual([1, 10, 22]);
  });

  test("이미 있는 VLAN은 건너뛰고 없는 것만 만든다", async () => {
    const { simulator, port } = open();
    await run(port, ...CONFIG, "vlan 10", "exit");
    await run(port, "vlan 10");
    // vlan 10 단독은 모드 진입 — 목록은 범위가 필요하다
    await run(port, "exit", "vlan 10,30");
    expect(config(simulator).vlans.map((vlan) => vlan.id)).toEqual([1, 10, 30]);
  });
});
