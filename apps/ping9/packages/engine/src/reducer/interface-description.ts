// reducer: `interface/set-description` (E6.136). `description`·`no description`이 보낸다.
// Router의 물리 인터페이스·터널·루프백, L3 Switch의 SVI·라우티드 포트를 다룬다.
// Switch의 L2 포트 메모는 `switchport/set-description`이 한다.

import { errorInfo, isLoopbackName, isSviName, isTunnelName, LIMITS } from "@ping9/shared";
import { describeValue } from "../describe";
import type { CommandHandler } from "../reducer";
import { checkRouterPort, findRouter, withRouterConfig } from "./router-common";
import { findL3Switch, withL3SwitchConfig } from "./l3switch";
import { updateTunnel } from "./router-tunnel";
import { updateLoopback } from "./router-loopback";

export const setInterfaceDescription: CommandHandler<"interface/set-description"> = (document, command) => {
  if (command.description !== undefined && typeof command.description !== "string") {
    return { ok: false, error: errorInfo("DOCUMENT_INVALID_SHAPE", { path: "description" }) };
  }
  if (typeof command.description === "string" && command.description.length > LIMITS.maxPortDescriptionLength) {
    return { ok: false, error: errorInfo("LIMIT_EXCEEDED", { limit: "portDescription", max: LIMITS.maxPortDescriptionLength }) };
  }
  // 빈 글은 지운다 — `no description`과 같다
  const description = command.description === undefined || command.description === "" ? undefined : command.description;

  const router = findRouter(document, command.deviceId);
  if (router.ok) {
    const device = router.device;
    if (typeof command.port === "string" && isTunnelName(command.port)) {
      return updateTunnel(document, device, command.port, { description });
    }
    if (typeof command.port === "string" && isLoopbackName(command.port)) {
      return updateLoopback(document, device, command.port, { description });
    }
    const portError = checkRouterPort(device, command.port);
    if (portError !== null) return { ok: false, error: portError };
    const iface = device.config.interfaces[command.port];
    const next = { adminUp: iface?.adminUp ?? false, ...iface };
    if (description === undefined) delete next.description; else next.description = description;
    return withRouterConfig(document, device, {
      ...device.config,
      interfaces: { ...device.config.interfaces, [command.port]: next },
    });
  }

  const l3 = findL3Switch(document, command.deviceId);
  if (l3.ok) {
    const device = l3.device;
    // SVI·라우티드 포트는 interfaces에 쓴다. L2 포트는 switchport/set-description으로 보내야 한다
    if (typeof command.port !== "string" || (!isSviName(command.port) && device.config.ports[command.port]?.routed !== true)) {
      return { ok: false, error: errorInfo("UNKNOWN_PORT", { deviceId: device.id, kind: "l3switch", port: describeValue(command.port) }) };
    }
    const iface = device.config.interfaces[command.port];
    if (iface === undefined) {
      return { ok: false, error: errorInfo("UNKNOWN_PORT", { deviceId: device.id, kind: "l3switch", port: command.port }) };
    }
    const next = { ...iface };
    if (description === undefined) delete next.description; else next.description = description;
    return withL3SwitchConfig(document, device, {
      ...device.config,
      interfaces: { ...device.config.interfaces, [command.port]: next },
    });
  }
  return router;
};
