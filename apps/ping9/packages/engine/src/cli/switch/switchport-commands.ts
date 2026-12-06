// Switch 포트의 명령어: switchport mode, switchport access vlan (T5.2.1, FR-32),
// switchport trunk allowed vlan (T5.3.1, FR-33).
// 인터페이스 설정 모드에서 쓴다. 구성은 switchport/* Command를 dispatch해서만 바꾼다 (AD-3).

import { ALL_VLANS, DEFAULT_VLAN_ID, isSviName, switchPort } from "@ping9/shared";
import type { Command, SwitchportMode, VlanRange } from "@ping9/shared";

import { customParam, defineCommand, linesFromDispatch, param } from "../ios";
import { completePortName, resolvePortName } from "../ios/port-name";
import type { CommandContext, CommandDefinition, CommandOutcome } from "../ios";
import { parseVlanList } from "./vlan-list";
import { VLAN_ID } from "./vlan-commands";

/** 설정 중인 포트(들)에 Command를 보낸다. `interface range`면 범위 전부에 같은 설정을 건다 (E6.134).
 * 성공하면 알림만, 실패하면 오류 줄이 나온다 */
function onPort(context: CommandContext, command: (deviceId: string, port: string) => Command): CommandOutcome {
  const ports = context.session.targetPorts
    ?? (context.session.targetPort === undefined ? [] : [context.session.targetPort]);
  return {
    lines: ports.flatMap((port) => linesFromDispatch(context.dispatch(command(context.device.id, port)))),
  };
}

const setMode = (mode: SwitchportMode) => (_args: unknown, context: CommandContext) =>
  onPort(context, (deviceId, port) => ({ type: "switchport/set-mode", deviceId, port, mode }));

const setAccessVlan = (context: CommandContext, vlanId: number) =>
  onPort(context, (deviceId, port) => ({ type: "switchport/set-access-vlan", deviceId, port, vlanId }));

const setAllowedVlans = (context: CommandContext, allowedVlans: readonly VlanRange[]) =>
  onPort(context, (deviceId, port) => ({ type: "switchport/set-allowed-vlans", deviceId, port, allowedVlans }));

/** l3switch의 SVI·라우티드 포트는 interfaces에, L2 포트는 ports에 메모가 간다 (E6.136) */
function descriptionCommand(context: CommandContext, port: string): "switchport/set-description" | "interface/set-description" {
  const device = context.device;
  return device.kind === "l3switch" && (isSviName(port) || device.config.ports[port]?.routed === true)
    ? "interface/set-description" : "switchport/set-description";
}

/** `10,20-30`, `all`, `none`. 값은 읽은 글 그대로 넘기고 실행할 때 다시 읽는다 */
const VLAN_LIST = customParam("list", "VLAN list (for example 10,20-30), all or none", (text) => {
  const parsed = parseVlanList(text);
  return parsed.ok ? { ok: true, value: text } : parsed;
});

const PORT_NAME = customParam(
  "port", "Interface name (for example fa0/1)",
  (text, kind) => {
    const port = resolvePortName(kind, text);
    return port === undefined
      ? { ok: false, error: { code: "CLI_INVALID_VALUE", params: { token: text.slice(0, 64) } } }
      : { ok: true, value: port };
  },
  completePortName,
);

export const SWITCHPORT_COMMANDS: readonly CommandDefinition[] = [
  defineCommand({
    modes: ["config-if"],
    devices: ["switch", "l3switch"],
    tokens: ["switchport", "mode", "access"],
    help: "Carry one VLAN without tags",
    run: setMode("access"),
  }),
  defineCommand({
    modes: ["config-if"],
    devices: ["switch", "l3switch"],
    tokens: ["switchport", "mode", "trunk"],
    help: "Carry several VLANs with tags",
    run: setMode("trunk"),
  }),
  defineCommand({
    modes: ["config-if"],
    devices: ["switch", "l3switch"],
    tokens: ["switchport", "access", "vlan", VLAN_ID],
    help: "Set the VLAN of this port when it is in access mode",
    run: (args, context) => setAccessVlan(context, Number(args.id)),
  }),
  defineCommand({
    modes: ["config-if"],
    devices: ["switch", "l3switch"],
    tokens: ["no", "switchport", "access", "vlan"],
    help: "Put this port back in VLAN 1",
    run: (_args, context) => setAccessVlan(context, DEFAULT_VLAN_ID),
  }),
  // trunk 허용 목록 (T5.3.1, FR-33)
  defineCommand({
    modes: ["config-if"],
    devices: ["switch", "l3switch"],
    tokens: ["switchport", "trunk", "allowed", "vlan", VLAN_LIST],
    help: "Set the VLANs this port carries when it is in trunk mode",
    run: (args, context) => {
      const parsed = parseVlanList(String(args.list));
      return parsed.ok ? setAllowedVlans(context, parsed.ranges) : {};
    },
  }),
  // 지금 목록에 더한다. show running-config가 긴 목록을 여러 줄로 나눠 쓸 때 이 형태를 쓴다
  defineCommand({
    modes: ["config-if"],
    devices: ["switch", "l3switch"],
    tokens: ["switchport", "trunk", "allowed", "vlan", "add", VLAN_LIST],
    help: "Add VLANs to the ones this port carries",
    run: (args, context) => {
      const parsed = parseVlanList(String(args.list));
      const port = context.session.targetPort;
      if (!parsed.ok || port === undefined || context.device.kind !== "switch") return {};
      // 합치고 정렬하는 일은 reducer가 한다
      const current = switchPort(context.device.config, port).allowedVlans;
      return setAllowedVlans(context, [...current, ...parsed.ranges]);
    },
  }),
  defineCommand({
    modes: ["config-if"],
    devices: ["switch", "l3switch"],
    tokens: ["no", "switchport", "trunk", "allowed", "vlan"],
    help: "Carry every VLAN again",
    run: (_args, context) => setAllowedVlans(context, ALL_VLANS),
  }),
  // 포트 메모 (E6.134). `description uplink to core`처럼 여러 단어를 받는다
  defineCommand({
    modes: ["config-if"],
    devices: ["switch", "l3switch"],
    tokens: ["description", param("text", "rest", "Description text")],
    help: "Write a note for this port",
    run: (args, context) => onPort(context, (deviceId, port) =>
      ({ type: descriptionCommand(context, port), deviceId, port, description: String(args.text) })),
  }),
  defineCommand({
    modes: ["config-if"],
    devices: ["switch", "l3switch"],
    tokens: ["no", "description"],
    help: "Clear this port's note",
    run: (_args, context) => onPort(context, (deviceId, port) =>
      ({ type: descriptionCommand(context, port), deviceId, port })),
  }),
  // 포트 설정을 처음 값으로 되돌린다 — access·VLAN 1·전부 허용·켜짐·메모 없음 (E6.134)
  defineCommand({
    modes: ["config"],
    devices: ["switch", "l3switch"],
    tokens: ["default", "interface", PORT_NAME],
    help: "Reset a port to its default settings",
    run: (args, context) => {
      const port = resolvePortName(context.device.kind, String(args.port));
      if (port === undefined) return {};
      const deviceId = context.device.id;
      const resets: Command[] = [
        { type: "switchport/set-mode", deviceId, port, mode: "access" },
        { type: "switchport/set-access-vlan", deviceId, port, vlanId: DEFAULT_VLAN_ID },
        { type: "switchport/set-allowed-vlans", deviceId, port, allowedVlans: ALL_VLANS },
        { type: "switchport/set-description", deviceId, port },
        { type: "interface/set-admin", deviceId, port, adminUp: true },
      ];
      return { lines: resets.flatMap((command) => linesFromDispatch(context.dispatch(command))) };
    },
  }),
];
