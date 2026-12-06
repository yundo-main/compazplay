// Switch의 조회 명령어: show interfaces trunk (T5.3.2), show running-config (T3.4.1),
// show mac address-table (T3.4.2).
// 출력의 열 구성과 글은 직접 설계한 것이다 (설계 7.5절). 구성은 shared의 읽기 함수로,
// 포트 상태는 화면과 같은 계산(computeViews)으로 읽는다 (AD-7).

import { shortPortName, switchPorts, switchVlans } from "@ping9/shared";
import type { ConsoleLine, L3SwitchDevice, MacTableEntryView, SwitchDevice } from "@ping9/shared";

import { computeViews } from "../../views";
import { customParam, defineCommand, param } from "../ios";
import { completePortName, resolvePortName } from "../ios/port-name";
import type { CommandContext, CommandDefinition, CommandOutcome } from "../ios";
import { tableLines } from "../ios/table";
import { l3RunningConfigLines } from "../l3switch/running-config";
import { runningConfigLines } from "./running-config";
import { formatVlanList } from "./vlan-list";

const asText = (lines: readonly string[]): ConsoleLine[] => lines.map((text) => ({ kind: "text", text }));

/** Switch가 아닌 장비에서는 아무것도 내지 않는다 (정의의 `devices`가 이미 막는다) */
function onSwitch(context: CommandContext, lines: (device: SwitchDevice | L3SwitchDevice) => readonly string[]): CommandOutcome {
  return context.device.kind === "switch" || context.device.kind === "l3switch"
    ? { lines: asText(lines(context.device)) } : {};
}

function showInterfacesTrunk(context: CommandContext): CommandOutcome {
  return onSwitch(context, (device) => {
    const statuses = computeViews(context.document)[device.id]?.ports ?? [];
    const rows = switchPorts(device.config)
      .filter((port) => port.mode === "trunk")
      .map((port) => [
        shortPortName(port.name),
        statuses.find((status) => status.name === port.name)?.status ?? "",
        formatVlanList(port.allowedVlans),
      ]);
    return tableLines(["Port", "Status", "Allowed VLANs"], rows);
  });
}

/** MAC 주소 테이블의 줄. 값은 화면의 테이블과 같은 것(DeviceView.macTable)이다 */
export function macAddressTableLines(entries: readonly MacTableEntryView[]): string[] {
  return tableLines(
    ["VLAN", "MAC address", "Port"],
    entries.map((entry) => [String(entry.vlan), entry.mac, shortPortName(entry.port)]),
  );
}

/** 배운 주소는 Runtime(Switch 모델)에 있다 (T5.2.2). Runtime 없이 쓰는 콘솔(테스트)에서는 빈 테이블이다 */
function showMacAddressTable(context: CommandContext): CommandOutcome {
  return onSwitch(context, (device) => macAddressTableLines(context.runtime?.macTable(device.id) ?? []));
}

/** `show interfaces status` — 포트 전부를 한 줄씩 (E6.134) */
function showInterfacesStatus(context: CommandContext): CommandOutcome {
  return onSwitch(context, (device) => {
    const statuses = computeViews(context.document)[device.id]?.ports ?? [];
    const rows = switchPorts(device.config).map((port) => [
      shortPortName(port.name),
      port.description ?? "",
      statuses.find((status) => status.name === port.name)?.status ?? (port.adminUp ? "up" : "down"),
      port.mode === "trunk" ? "trunk" : String(port.accessVlan),
    ]);
    return tableLines(["Port", "Name", "Status", "VLAN"], rows);
  });
}

/** `show interfaces switchport` — 포트의 스위치 설정 (E6.134) */
function showInterfacesSwitchport(context: CommandContext, only?: string): CommandOutcome {
  return onSwitch(context, (device) =>
    switchPorts(device.config)
      .filter((port) => only === undefined || port.name === only)
      .flatMap((port) => [
        `Name: ${port.name}`,
        `Switchport: Enabled`,
        `Administrative Mode: ${port.mode === "trunk" ? "trunk" : "static access"}`,
        `Access Mode VLAN: ${port.accessVlan} (default)`,
        `Trunking VLANs Enabled: ${formatVlanList(port.allowedVlans)}`,
        "",
      ]),
  );
}

const SHOW_PORT = customParam(
  "port", "Interface name (for example fa0/1)",
  (text, kind) => {
    const port = resolvePortName(kind, text);
    return port === undefined
      ? { ok: false, error: { code: "CLI_INVALID_VALUE", params: { token: text.slice(0, 64) } } }
      : { ok: true, value: port };
  },
  completePortName,
);

export const SHOW_COMMANDS: readonly CommandDefinition[] = [
  defineCommand({
    modes: ["privileged"],
    devices: ["switch", "l3switch"],
    tokens: ["show", "interfaces"],
    help: "Show every port, its state and VLAN",
    run: (_args, context) => showInterfacesStatus(context),
  }),
  defineCommand({
    modes: ["privileged"],
    devices: ["switch", "l3switch"],
    tokens: ["show", "interfaces", "status"],
    help: "Show every port, its state and VLAN",
    run: (_args, context) => showInterfacesStatus(context),
  }),
  defineCommand({
    modes: ["privileged"],
    devices: ["switch", "l3switch"],
    tokens: ["show", "interfaces", SHOW_PORT],
    help: "Show one port, its state and VLAN",
    run: (args, context) => onSwitch(context, (device) => {
      const port = switchPorts(device.config).find((entry) => entry.name === args.port);
      if (port === undefined) return ["% Invalid interface"];
      const statuses = computeViews(context.document)[device.id]?.ports ?? [];
      const status = statuses.find((entry) => entry.name === port.name)?.status ?? (port.adminUp ? "up" : "down");
      return [
        `${port.name} is ${status}`,
        ...(port.description !== undefined ? [`  Description: ${port.description}`] : []),
        `  Switchport mode: ${port.mode === "trunk" ? "trunk" : `access (VLAN ${port.accessVlan})`}`,
        ...(port.mode === "trunk" ? [`  Trunking VLANs Enabled: ${formatVlanList(port.allowedVlans)}`] : []),
      ];
    }),
  }),
  defineCommand({
    modes: ["privileged"],
    devices: ["switch", "l3switch"],
    tokens: ["clear", "mac", "address-table"],
    help: "Remove learned MAC addresses",
    run: (_args, context) => { context.runtime?.clearMacTable(context.device.id); return {}; },
  }),
  defineCommand({
    modes: ["privileged"],
    devices: ["switch", "l3switch"],
    tokens: ["show", "interfaces", "switchport"],
    help: "Show switch settings for every port",
    run: (_args, context) => showInterfacesSwitchport(context),
  }),
  defineCommand({
    modes: ["privileged"],
    devices: ["switch", "l3switch"],
    tokens: ["show", "interfaces", SHOW_PORT, "switchport"],
    help: "Show switch settings for one port",
    run: (args, context) => showInterfacesSwitchport(context, String(args.port)),
  }),
  // 배운 주소를 VLAN·포트로 걸러 본다 (E6.134)
  defineCommand({
    modes: ["privileged"],
    devices: ["switch", "l3switch"],
    tokens: ["show", "mac", "address-table", "vlan", param("id", "vlan-id", "VLAN ID (1-4094)", (typed, _kind, device) =>
      device !== undefined && (device.kind === "switch" || device.kind === "l3switch")
        ? switchVlans(device.config).map((vlan) => String(vlan.id)).filter((id) => id.startsWith(typed))
        : [])],
    help: "Show learned MAC addresses on one VLAN",
    run: (args, context) => onSwitch(context, (device) =>
      macAddressTableLines((context.runtime?.macTable(device.id) ?? []).filter((entry) => entry.vlan === Number(args.id)))),
  }),
  defineCommand({
    modes: ["privileged"],
    devices: ["switch", "l3switch"],
    tokens: ["show", "mac", "address-table", "interface", SHOW_PORT],
    help: "Show learned MAC addresses on one port",
    run: (args, context) => onSwitch(context, (device) =>
      macAddressTableLines((context.runtime?.macTable(device.id) ?? []).filter((entry) => entry.port === args.port))),
  }),
  defineCommand({
    modes: ["privileged"],
    devices: ["switch", "l3switch"],
    tokens: ["show", "interfaces", "trunk"],
    help: "Show trunk ports and the VLANs they carry",
    run: (_args, context) => showInterfacesTrunk(context),
  }),
  defineCommand({
    modes: ["privileged"],
    devices: ["switch", "l3switch"],
    tokens: ["show", "running-config"],
    help: "Show the configuration as commands",
    run: (_args, context) => context.device.kind === "l3switch"
      ? { lines: asText(l3RunningConfigLines(context.device)) }
      : onSwitch(context, (device) => device.kind === "switch" ? runningConfigLines(device) : []),
  }),
  defineCommand({
    modes: ["privileged"],
    devices: ["switch", "l3switch"],
    tokens: ["show", "mac", "address-table"],
    help: "Show the MAC addresses this switch has learned",
    run: (_args, context) => showMacAddressTable(context),
  }),
];
