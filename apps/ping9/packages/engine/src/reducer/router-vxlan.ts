import { errorInfo, isVxlanName } from "@ping9/shared";
import type { RouterDevice, TopologyDocument, VxlanBridgeConfig } from "@ping9/shared";
import type { CommandHandler, ReduceResult } from "../reducer";
import { findRouter, withRouterConfig } from "./router-common";

export function updateVxlan(document: TopologyDocument, device: RouterDevice, name: string, patch: Partial<VxlanBridgeConfig>): ReduceResult {
  const current = device.config.vxlans?.[name];
  if (current === undefined) return { ok: false, error: errorInfo("TUNNEL_INVALID_CONFIG", { detail: `${name}: 먼저 interface vxlan을 생성하세요` }) };
  return withRouterConfig(document, device, {
    ...device.config, vxlans: { ...device.config.vxlans, [name]: { ...current, ...patch } },
  });
}

export const setVxlan: CommandHandler<"vxlan/set"> = (document, command) => {
  const found = findRouter(document, command.deviceId);
  if (!found.ok) return found;
  if (typeof command.name !== "string" || !isVxlanName(command.name)) {
    return { ok: false, error: errorInfo("TUNNEL_INVALID_CONFIG", { detail: "Vxlan0~Vxlan3만 지원합니다" }) };
  }
  return withRouterConfig(document, found.device, {
    ...found.device.config, vxlans: { ...found.device.config.vxlans, [command.name]: command.config },
  });
};

export const removeVxlan: CommandHandler<"vxlan/remove"> = (document, command) => {
  const found = findRouter(document, command.deviceId);
  if (!found.ok) return found;
  if (typeof command.name !== "string" || !isVxlanName(command.name)) {
    return { ok: false, error: errorInfo("TUNNEL_INVALID_CONFIG", { detail: "Vxlan0~Vxlan3만 지원합니다" }) };
  }
  const vxlans = Object.fromEntries(Object.entries(found.device.config.vxlans ?? {}).filter(([name]) => name !== command.name));
  return withRouterConfig(document, found.device, { ...found.device.config, vxlans });
};
