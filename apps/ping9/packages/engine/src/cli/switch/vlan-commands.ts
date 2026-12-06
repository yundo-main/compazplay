// Switch의 VLAN 명령어: vlan, no vlan, name, show vlan brief (FR-31).
// 구성은 vlan/* Command를 dispatch해서만 바꾼다 (AD-3).

import { switchVlans } from "@ping9/shared";
import type { ConsoleLine } from "@ping9/shared";

import { customParam, defineCommand, linesFromDispatch, param } from "../ios";
import type { CommandContext, CommandDefinition, CommandOutcome } from "../ios";
import { showVlanBriefLines } from "./show-vlan";
import { parseVlanList } from "./vlan-list";

export const VLAN_ID = param("id", "vlan-id", "VLAN ID (1-4094)");

/** 만들어진 VLAN의 번호. 지우거나 조회하는 명령에만 단다 — 만드는 자리는 새 번호를 쳐야 하므로 */
const existingVlanIds: NonNullable<Parameters<typeof param>[3]> = (typed, _kind, device) =>
  device === undefined || (device.kind !== "switch" && device.kind !== "l3switch")
    ? []
    : switchVlans(device.config).map((vlan) => String(vlan.id)).filter((id) => id.startsWith(typed));

export const VLAN_ID_EXISTING = param("id", "vlan-id", "VLAN ID (1-4094)", existingVlanIds);

/** `vlan 10,20-30`처럼 여러 VLAN을 쓴 목록. 범위를 낱개로 펼친다 */
const VLAN_LIST = customParam("list", "VLAN list (for example 10,20-30)", (text, kind) => {
  if (kind !== "switch" && kind !== "l3switch") return { ok: false, error: { code: "CLI_INVALID_VALUE", params: { token: text.slice(0, 64) } } };
  const parsed = parseVlanList(text);
  if (!parsed.ok) return { ok: false, error: parsed.error };
  const ids: number[] = [];
  for (const range of parsed.ranges) {
    if (range[1] - range[0] + 1 > 64) {
      return { ok: false, error: { code: "CLI_INVALID_VALUE", params: { token: text.slice(0, 64) } } };
    }
    for (let id = range[0]; id <= range[1]; id++) if (!ids.includes(id)) ids.push(id);
  }
  return ids.length > 64
    ? { ok: false, error: { code: "CLI_INVALID_VALUE", params: { token: text.slice(0, 64) } } }
    : { ok: true, value: ids.join(",") };
});

function showVlanBrief(context: CommandContext, onlyId?: number): CommandOutcome {
  if (context.device.kind !== "switch") return {};
  const lines: ConsoleLine[] = showVlanBriefLines(context.device.config, onlyId).map((text) => ({ kind: "text", text }));
  return { lines };
}

export const VLAN_COMMANDS: readonly CommandDefinition[] = [
  defineCommand({
    modes: ["config"],
    devices: ["switch", "l3switch"],
    tokens: ["vlan", VLAN_ID],
    help: "Create a VLAN or enter its configuration mode",
    run: (args, context) => {
      if (context.device.kind !== "switch") return {};
      const vlanId = Number(args.id);
      const enter: CommandOutcome = { session: { mode: "config-vlan", targetVlan: vlanId } };

      // 이미 있으면 만들지 않고 들어가기만 한다
      if (switchVlans(context.device.config).some((vlan) => vlan.id === vlanId)) return enter;

      const result = context.dispatch({ type: "vlan/create", deviceId: context.device.id, vlanId });
      return result.ok ? { ...enter, lines: linesFromDispatch(result) } : { lines: linesFromDispatch(result) };
    },
  }),
  defineCommand({
    modes: ["config"],
    devices: ["switch", "l3switch"],
    tokens: ["no", "vlan", VLAN_ID_EXISTING],
    help: "Delete a VLAN",
    run: (args, context) => ({
      lines: linesFromDispatch(
        context.dispatch({ type: "vlan/remove", deviceId: context.device.id, vlanId: Number(args.id) }),
      ),
    }),
  }),
  // `vlan 10,20-30` — 여러 VLAN을 한 번에 만든다 (E6.134). 설정 모드로 들어가지 않는다
  defineCommand({
    modes: ["config"],
    devices: ["switch", "l3switch"],
    tokens: ["vlan", VLAN_LIST],
    help: "Create several VLANs at once",
    run: (args, context) => {
      if (context.device.kind !== "switch") return {};
      const have = new Set(switchVlans(context.device.config).map((vlan) => vlan.id));
      return {
        lines: String(args.list).split(",").map(Number).filter((id) => !have.has(id)).flatMap((vlanId) =>
          linesFromDispatch(context.dispatch({ type: "vlan/create", deviceId: context.device.id, vlanId })),
        ),
      };
    },
  }),
  defineCommand({
    modes: ["config"],
    devices: ["switch", "l3switch"],
    tokens: ["no", "vlan", VLAN_LIST],
    help: "Delete several VLANs at once",
    run: (args, context) => ({
      lines: String(args.list).split(",").map(Number).flatMap((vlanId) =>
        linesFromDispatch(context.dispatch({ type: "vlan/remove", deviceId: context.device.id, vlanId })),
      ),
    }),
  }),
  defineCommand({
    modes: ["config-vlan"],
    devices: ["switch", "l3switch"],
    tokens: ["name", param("name", "word", "VLAN name")],
    help: "Set the name of this VLAN",
    run: (args, context) => {
      const vlanId = context.session.targetVlan;
      if (vlanId === undefined) return {};
      return {
        lines: linesFromDispatch(
          context.dispatch({ type: "vlan/rename", deviceId: context.device.id, vlanId, name: String(args.name) }),
        ),
      };
    },
  }),
  defineCommand({
    modes: ["privileged"],
    devices: ["switch", "l3switch"],
    tokens: ["show", "vlan", "brief"],
    help: "Show VLANs and their access ports",
    run: (_args, context) => showVlanBrief(context),
  }),
  defineCommand({
    modes: ["privileged"],
    devices: ["switch", "l3switch"],
    tokens: ["show", "vlan", "id", VLAN_ID_EXISTING],
    help: "Show one VLAN and its access ports",
    run: (args, context) => showVlanBrief(context, Number(args.id)),
  }),
  defineCommand({
    modes: ["privileged"],
    devices: ["switch", "l3switch"],
    tokens: ["show", "vlan"],
    help: "Show VLANs and their access ports",
    run: (_args, context) => showVlanBrief(context),
  }),
];
