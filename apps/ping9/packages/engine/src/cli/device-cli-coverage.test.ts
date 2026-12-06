// E6.136 장비 명령 전수 감사 후 추가한 명령들: clear 계열·show interfaces·show version·
// l3switch의 ping/traceroute·서버 useradd/userdel·기본 셸 명령·
// 라우터 인터페이스 description/default interface — 공개 인터페이스(createSimulator)로만 확인한다.
import type { Command, ConsoleLine, ConsoleResult, RouterConfig, RouterDevice, ServerDevice, TopologyDocument } from "@ping9/shared";
import { ROUTER_LAB, oneRouterLabDocument } from "@ping9/shared/examples";
import { TWO_PC_SWITCH, twoPcSwitchDocument } from "@ping9/shared/examples";
import { describe, expect, test } from "vitest";

import { createSimulator } from "../index";
import type { ConsolePort, Simulator } from "../index";

const CONFIG = ["enable", "configure terminal"];
const R1 = ROUTER_LAB.r1;

async function run(port: ConsolePort, ...lines: string[]): Promise<ConsoleResult> {
  let result: ConsoleResult = { lines: [] as readonly ConsoleLine[], prompt: port.prompt() };
  for (const line of lines) result = await port.exec(line);
  return result;
}

const textOf = (result: ConsoleResult) =>
  result.lines.map((line) => (line.kind === "text" ? line.text : `[${line.kind}]`));

function openRouter() {
  const simulator = createSimulator();
  simulator.load(oneRouterLabDocument);
  return { simulator, port: simulator.console(R1) };
}

const routerConfig = (simulator: Simulator): RouterConfig =>
  (simulator.getSnapshot().document.devices.find((device) => device.id === R1) as RouterDevice).config;

describe("clear — 런타임 테이블 비우기", () => {
  test("clear mac address-table — 스위치가 배운 주소를 지운다", async () => {
    const simulator = createSimulator();
    simulator.load(twoPcSwitchDocument);
    const port = simulator.console(TWO_PC_SWITCH.sw1.id);
    // 주소를 배우게 한다
    await run(simulator.console(TWO_PC_SWITCH.pc1.id), `ping -n 1 ${TWO_PC_SWITCH.pc2.ip}`);
    await run(port, "enable");
    const learned = textOf(await run(port, "show mac address-table"));
    expect(learned.length).toBeGreaterThan(1);

    expect(await run(port, "clear mac address-table")).toEqual({ lines: [], prompt: "SW1#" });
    expect(textOf(await run(port, "show mac address-table")).length).toBe(1);
  });

  test("clear ip arp — 라우터 ARP 표를 지운다", async () => {
    const { simulator, port } = openRouter();
    // PC가 게이트웨이와 통신해 ARP 항목이 생긴다
    await run(simulator.console(ROUTER_LAB.pc1), "ping -n 1 192.168.1.1");
    await run(port, "enable");
    const learned = textOf(await run(port, "show arp"));
    expect(learned.some((line) => line.includes("192.168.1.10"))).toBe(true);

    expect(await run(port, "clear ip arp")).toEqual({ lines: [], prompt: "R1#" });
    expect(textOf(await run(port, "show arp")).some((line) => line.includes("192.168.1.10"))).toBe(false);
  });

  test("clear ip nat translations — NAT 변환 표를 지운다", async () => {
    const { port } = openRouter();
    await run(port, ...CONFIG, "interface gi0/0", "ip nat inside", "exit",
      "interface gi0/1", "ip nat outside", "exit", "end");
    expect(await run(port, "clear ip nat translations")).toEqual({ lines: [], prompt: "R1#" });
  });

  test("clear ip route — 배운 경로를 지우고 다시 배운다", async () => {
    const { port } = openRouter();
    await run(port, "enable");
    expect(await run(port, "clear ip route 192.168.2.0")).toEqual({ lines: [], prompt: "R1#" });
    expect(await run(port, "clear ip route *")).toEqual({ lines: [], prompt: "R1#" });
  });
});

describe("show interfaces — 인터페이스 상세", () => {
  test("라우터: 모든 인터페이스의 주소·상태를 보여 준다", async () => {
    const { port } = openRouter();
    await run(port, "enable");
    const lines = textOf(await run(port, "show interfaces"));
    expect(lines).toContain("GigabitEthernet0/0 is up");
    expect(lines).toContain("  Internet address is 192.168.1.1");
    expect(lines).toContain("GigabitEthernet0/1 is up");
    expect(lines).toContain("GigabitEthernet0/2 is admin-down");
  });

  test("스위치: 포트 하나의 상세를 보여 준다", async () => {
    const simulator = createSimulator();
    simulator.load(twoPcSwitchDocument);
    const port = simulator.console(TWO_PC_SWITCH.sw1.id);
    await run(port, "enable");
    const lines = textOf(await run(port, "show interfaces fa0/1"));
    expect(lines[0]).toBe("FastEthernet0/1 is up");
    expect(lines.some((line) => line.includes("Switchport mode"))).toBe(true);
  });
});

describe("show version — 장비 정보", () => {
  test("user 모드에서도 동작한다", async () => {
    const { port } = openRouter();
    const lines = textOf(await run(port, "show version"));
    expect(lines.some((line) => line.includes("R1"))).toBe(true);
  });
});

describe("라우터 인터페이스 — description과 default", () => {
  test("description을 쓰고 지운다", async () => {
    const { simulator, port } = openRouter();
    await run(port, ...CONFIG, "interface gi0/0", "description uplink to core", "end");
    expect(routerConfig(simulator).interfaces["GigabitEthernet0/0"]?.description).toBe("uplink to core");
    await run(port, "configure terminal", "interface gi0/0", "no description", "end");
    expect(routerConfig(simulator).interfaces["GigabitEthernet0/0"]?.description).toBeUndefined();
  });

  test("running-config에 description 줄이 나온다", async () => {
    const { port } = openRouter();
    await run(port, ...CONFIG, "interface gi0/0", "description to pc1 lan", "end");
    const lines = textOf(await run(port, "show running-config"));
    const at = lines.indexOf("interface GigabitEthernet0/0");
    const end = lines.indexOf("!", at);
    expect(lines.slice(at, end === -1 ? undefined : end)).toContain(" description to pc1 lan");
  });

  test("default interface — 인터페이스를 처음 값으로 되돌린다", async () => {
    const { simulator, port } = openRouter();
    await run(port, ...CONFIG, "interface gi0/0", "description edge", "ip nat inside", "end");
    await run(port, "configure terminal", "default interface gi0/0", "end");
    const config = routerConfig(simulator).interfaces["GigabitEthernet0/0"];
    expect(config?.ip).toBeUndefined();
    expect(config?.nat).toBeUndefined();
    expect(config?.description).toBeUndefined();
    expect(config?.adminUp).toBe(false);
  });

  test("interface range — 범위의 포트 전부를 설정한다", async () => {
    const { simulator, port } = openRouter();
    await run(port, ...CONFIG, "interface range gi0/0-1", "shutdown", "end");
    const interfaces = routerConfig(simulator).interfaces;
    expect(interfaces["GigabitEthernet0/0"]?.adminUp).toBe(false);
    expect(interfaces["GigabitEthernet0/1"]?.adminUp).toBe(false);
  });
});

describe("L3 스위치 — 라우팅 명령", () => {
  // PC1 — L3SW1(Vlan10/20 SVI) — PC2 (l3switch-model.test.ts와 같은 토폴로지)
  const IDS = {
    pc1: "00000000-0000-4000-8000-000000000021",
    pc2: "00000000-0000-4000-8000-000000000022",
    sw: "00000000-0000-4000-8000-000000000023",
  } as const;
  const document: TopologyDocument = {
    schemaVersion: 1,
    devices: [
      { id: IDS.pc1, kind: "pc", name: "PC1", position: { x: 100, y: 300 },
        config: { ip: "10.0.10.10", mask: "255.255.255.0", gateway: "10.0.10.1" } },
      { id: IDS.pc2, kind: "pc", name: "PC2", position: { x: 600, y: 300 },
        config: { ip: "10.0.20.10", mask: "255.255.255.0", gateway: "10.0.20.1" } },
      { id: IDS.sw, kind: "l3switch", name: "L3SW1", position: { x: 350, y: 150 },
        config: {
          vlans: [{ id: 1, name: "default" }, { id: 10, name: "VLAN0010" }, { id: 20, name: "VLAN0020" }],
          ports: {
            "FastEthernet0/1": { adminUp: true, mode: "access", accessVlan: 10 },
            "FastEthernet0/2": { adminUp: true, mode: "access", accessVlan: 20 },
          },
          ipRouting: true,
          interfaces: {
            Vlan10: { adminUp: true, ip: "10.0.10.1", mask: "255.255.255.0" },
            Vlan20: { adminUp: true, ip: "10.0.20.1", mask: "255.255.255.0" },
          },
          staticRoutes: [],
        } },
    ],
    links: [
      { id: "00000000-0000-4000-8000-0000000000c1", ends: [{ deviceId: IDS.pc1, port: "Ethernet0" }, { deviceId: IDS.sw, port: "FastEthernet0/1" }] },
      { id: "00000000-0000-4000-8000-0000000000c2", ends: [{ deviceId: IDS.pc2, port: "Ethernet0" }, { deviceId: IDS.sw, port: "FastEthernet0/2" }] },
    ],
  };

  function open() {
    const simulator = createSimulator();
    simulator.load(document);
    return { simulator, port: simulator.console(IDS.sw) };
  }

  test("ping — SVI에서 다른 네트워크의 호스트로 보낸다", async () => {
    const { port } = open();
    const lines = textOf(await run(port, "ping 10.0.20.10"));
    expect(lines.some((line) => line.includes("Reply") || line.includes("!"))).toBe(true);
  });

  test("traceroute — 다음 홉까지 가는 길을 보여 준다", async () => {
    const { port } = open();
    const lines = textOf(await run(port, "traceroute 10.0.20.10"));
    expect(lines.some((line) => line.includes("10.0.20.10"))).toBe(true);
  });

  test("show arp / clear arp — ARP 표를 보고 지운다", async () => {
    const { simulator, port } = open();
    await run(simulator.console(IDS.pc1), "ping -n 1 10.0.10.1");
    await run(port, "enable");
    const learned = textOf(await run(port, "show arp"));
    expect(learned.some((line) => line.includes("10.0.10.10"))).toBe(true);
    expect(await run(port, "clear arp")).toEqual({ lines: [], prompt: "L3SW1#" });
  });
});

describe("서버 — SSH 계정 관리", () => {
  const PC1 = "11111111-1111-4111-8111-111111111111";
  const SRV = "22222222-2222-4222-8222-222222222222";

  function open() {
    const simulator = createSimulator();
    const must = (command: Command) => expect(simulator.dispatch(command)).toMatchObject({ ok: true });
    must({ type: "device/add", id: PC1, kind: "pc", position: { x: 0, y: 0 } } as Command);
    must({ type: "device/add", id: SRV, kind: "server", position: { x: 400, y: 0 } } as Command);
    must({ type: "device/rename", deviceId: SRV, name: "SRV1" } as Command);
    return { simulator, port: simulator.console(SRV) };
  }
  const accounts = (simulator: Simulator) =>
    (simulator.getSnapshot().document.devices.find((device) => device.id === SRV) as ServerDevice).config.sshAccounts ?? [];

  test("useradd와 userdel로 SSH 계정을 만든다", async () => {
    const { simulator, port } = open();
    await run(port, "useradd student -p pass123");
    expect(accounts(simulator).map((account) => account.user)).toContain("student");
    await run(port, "userdel student");
    expect(accounts(simulator).map((account) => account.user)).not.toContain("student");
  });
});

describe("PC — 기본 셸 명령", () => {
  function openPc() {
    const simulator = createSimulator();
    simulator.load(twoPcSwitchDocument);
    return simulator.console(TWO_PC_SWITCH.pc1.id);
  }

  test("ver과 hostname과 whoami", async () => {
    const port = openPc();
    expect(textOf(await run(port, "ver")).some((line) => line.includes("Windows"))).toBe(true);
    expect(textOf(await run(port, "hostname")).some((line) => line.includes("PC1"))).toBe(true);
    expect(textOf(await run(port, "whoami")).some((line) => line.includes("\\") || line.includes("PC1"))).toBe(true);
  });
});

describe("lb — traceroute와 기본 명령", () => {
  test("whoami·uname·hostname", async () => {
    const simulator = createSimulator();
    const must = (command: Command) => expect(simulator.dispatch(command)).toMatchObject({ ok: true });
    const LB = "33333333-3333-4333-8333-333333333333";
    must({ type: "device/add", id: LB, kind: "lb", position: { x: 0, y: 0 } } as Command);
    const port = simulator.console(LB);
    expect(textOf(await run(port, "whoami"))).toEqual(["root"]);
    expect(textOf(await run(port, "uname"))).toEqual(["Linux"]);
    expect(textOf(await run(port, "uname -a")).some((line) => line.includes("Linux"))).toBe(true);
  });
});
