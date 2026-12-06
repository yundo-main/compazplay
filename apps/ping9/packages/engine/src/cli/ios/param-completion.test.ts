// 매개변수 자리의 Tab 완성 (E6.135). 포트 이름·VLAN 번호·고정 선택지를 채운다.
import { twoPcSwitchDocument, TWO_PC_SWITCH, oneRouterLabDocument, ROUTER_LAB } from "@ping9/shared/examples";
import { describe, expect, test } from "vitest";

import { createSimulator } from "../../index";
import type { ConsolePort } from "../../index";

function openSwitch(): ConsolePort {
  const simulator = createSimulator();
  simulator.load(twoPcSwitchDocument);
  return simulator.console(TWO_PC_SWITCH.sw1.id);
}

function openRouter(): ConsolePort {
  const simulator = createSimulator();
  simulator.load(oneRouterLabDocument);
  return simulator.console(ROUTER_LAB.r1);
}

describe("포트 이름 자리", () => {
  test("한 포트로 정해지면 전체 이름으로 완성한다", async () => {
    const port = openSwitch();
    await port.exec("enable");
    await port.exec("configure terminal");

    expect(port.complete("interface fa0/1")).toBe("interface FastEthernet0/1 ");
    expect(port.complete("int fa0/8")).toBe("int FastEthernet0/8 ");
  });

  test("여러 포트면 그대로 두고, Tab을 한 번 더 누르면 후보가 나온다", async () => {
    const port = openSwitch();
    await port.exec("enable");
    await port.exec("configure terminal");

    expect(port.complete("interface fa")).toBeNull();
    // `fa`는 포트 종류(fastethernet)와 포트 이름 둘 다의 접두어다
    expect(port.candidates("interface fa")).toEqual([
      "fastethernet",
      "FastEthernet0/1", "FastEthernet0/2", "FastEthernet0/3", "FastEthernet0/4",
      "FastEthernet0/5", "FastEthernet0/6", "FastEthernet0/7", "FastEthernet0/8",
    ]);
    expect(port.candidates("interface fa0/")).toEqual([
      "FastEthernet0/1", "FastEthernet0/2", "FastEthernet0/3", "FastEthernet0/4",
      "FastEthernet0/5", "FastEthernet0/6", "FastEthernet0/7", "FastEthernet0/8",
    ]);
  });

  test("빈 자리에서도 후보가 나온다 (interface range·default interface·show)", async () => {
    const port = openSwitch();
    await port.exec("enable");
    await port.exec("configure terminal");

    expect(port.candidates("interface ")).toContain("FastEthernet0/1");
    expect(port.candidates("interface range ")).toContain("FastEthernet0/8");
    expect(port.candidates("default interface ")).toContain("FastEthernet0/1");
    await port.exec("end");
    expect(port.candidates("show interfaces ")).toContain("FastEthernet0/1");
    expect(port.candidates("show mac address-table interface ")).toContain("FastEthernet0/1");
  });

  test("포트 종류와 번호 자리", async () => {
    const port = openSwitch();
    await port.exec("enable");
    await port.exec("configure terminal");

    expect(port.candidates("interface fas")).toEqual(expect.arrayContaining(["fastethernet"]));
    expect(port.candidates("interface fastethernet 0/")).toEqual(expect.arrayContaining(["0/1", "0/8"]));
    expect(port.complete("interface fastethernet 0/3")).toBe("interface fastethernet 0/3 ");
  });

  test("라우터는 GigabitEthernet과 Tunnel을 완성한다", async () => {
    const port = openRouter();
    await port.exec("enable");
    await port.exec("configure terminal");

    expect(port.candidates("interface gi")).toEqual([
      "gigabitethernet",
      "GigabitEthernet0/0", "GigabitEthernet0/1", "GigabitEthernet0/2", "GigabitEthernet0/3",
    ]);
    expect(port.candidates("interface t")).toEqual(expect.arrayContaining(["Tunnel0", "tunnel"]));
    expect(port.complete("interface gi0/1")).toBe("interface GigabitEthernet0/1 ");

    // `tunnel source`는 config-if 명령 — 터널 설정 모드에서 후보를 본다
    await port.exec("interface Tunnel0");
    expect(port.candidates("tunnel source ")).toEqual(expect.arrayContaining(["GigabitEthernet0/0"]));
  });
});

describe("VLAN 번호 자리", () => {
  test("지우는 자리는 만들어진 VLAN 번호만 완성한다", async () => {
    const port = openSwitch();
    await port.exec("enable");
    await port.exec("configure terminal");
    await port.exec("vlan 10");
    await port.exec("exit");
    await port.exec("vlan 20");
    await port.exec("exit");

    expect(port.candidates("no vlan ")).toEqual(["1", "10", "20"]);
    expect(port.complete("no vlan 2")).toBe("no vlan 20 ");
    await port.exec("end");
    expect(port.candidates("show vlan id ")).toEqual(["1", "10", "20"]);
    expect(port.candidates("show mac address-table vlan ")).toEqual(["1", "10", "20"]);
  });

  test("만드는 자리는 완성하지 않는다", async () => {
    const port = openSwitch();
    await port.exec("enable");
    await port.exec("configure terminal");

    expect(port.candidates("vlan ")).toEqual([]);
    expect(port.candidates("vlan 1")).toEqual([]);
  });
});

describe("고정 선택지와 do 접두어", () => {
  test("inside|outside, permit|deny를 완성한다", async () => {
    const port = openRouter();
    await port.exec("enable");
    await port.exec("configure terminal");
    await port.exec("interface gi0/0");

    expect(port.candidates("ip nat ")).toEqual(expect.arrayContaining(["inside", "outside"]));
    expect(port.complete("ip nat o")).toBe("ip nat outside ");
    await port.exec("exit");
    expect(port.candidates("access-list 1 ")).toEqual(expect.arrayContaining(["permit", "deny"]));
  });

  test("do 뒤의 매개변수도 완성한다", async () => {
    const port = openSwitch();
    await port.exec("enable");
    await port.exec("configure terminal");
    await port.exec("vlan 10");
    await port.exec("exit");

    expect(port.candidates("do show vlan id ")).toEqual(["1", "10"]);
    expect(port.candidates("do show mac address-table interface fa0/1")).toEqual(["FastEthernet0/1"]);
  });
});
