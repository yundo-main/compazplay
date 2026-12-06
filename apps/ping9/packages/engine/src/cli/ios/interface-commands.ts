// `interface <이름>`: 인터페이스 설정 모드로 들어간다 (T3.3.1). `shutdown`: 포트를 끈다 (T3.3.2).
// 장비 종류를 가리지 않는다. 포트 이름은 그 장비 종류의 것으로 읽는다.

import { errorInfo, isLoopbackName, isTunnelName } from "@ping9/shared";

import { customParam, defineCommand } from "./define";
import type { CommandContext, CommandDefinition, CommandOutcome, ParamValue } from "./define";
import { completePortName, completePortNumber, completePortType, isPortType, parsePortList, resolvePortName } from "./port-name";
import { linesFromDispatch } from "./session";

/** 오류에 담을 글을 자른다. 해석기의 한도와 같다 */
const clip = (text: string): string => text.slice(0, 64);

const invalid = (text: string): ParamValue => ({
  ok: false,
  error: errorInfo("CLI_INVALID_VALUE", { token: clip(text) }),
});

/** `fa0/1`, `FastEthernet0/1`처럼 붙여 쓴 이름. 값은 전체 이름이다 */
const PORT = customParam(
  "port", "Interface name (for example fa0/1)",
  (text, kind) => {
    const port = resolvePortName(kind, text);
    return port === undefined ? invalid(text) : { ok: true, value: port };
  },
  completePortName,
);

// `fastethernet 0/1`처럼 종류와 번호를 띄어 쓴 이름
const PORT_TYPE = customParam(
  "type", "Interface type (for example fastethernet)",
  (text, kind) => isPortType(kind, text) ? { ok: true, value: text } : invalid(text),
  completePortType,
);
const PORT_NUMBER = customParam(
  "number", "Interface number (for example 0/1)",
  (text) => /^\d+(\/\d+)*$/.test(text) ? { ok: true, value: text } : invalid(text),
  completePortNumber,
);

function setAdmin(context: CommandContext, adminUp: boolean): CommandOutcome {
  const ports = context.session.targetPorts
    ?? (context.session.targetPort === undefined ? [] : [context.session.targetPort]);
  return {
    lines: ports.flatMap((port) => linesFromDispatch(
      context.dispatch({ type: "interface/set-admin", deviceId: context.device.id, port, adminUp }),
    )),
  };
}

function enterInterface(context: CommandContext, port: string): CommandOutcome {
  if (context.device.kind === "router") {
    if (isTunnelName(port) && context.device.config.tunnels?.[port] === undefined) {
      const result = context.dispatch({ type: "tunnel/set", deviceId: context.device.id, name: port, config: { mode: "gre", adminUp: false } });
      if (!result.ok) return { lines: linesFromDispatch(result) };
    }
    // 루프백은 실제처럼 만들면 바로 켜진다 (T0.57)
    if (isLoopbackName(port) && context.device.config.loopbacks?.[port] === undefined) {
      const result = context.dispatch({ type: "loopback/set", deviceId: context.device.id, name: port, config: { adminUp: true } });
      if (!result.ok) return { lines: linesFromDispatch(result) };
    }
  }
  return { session: { mode: "config-if", targetPort: port } };
}

const PORT_LIST = customParam(
  "ports", "Port range (for example fa0/1-8 or fa0/1,fa0/3)",
  (text, kind) => {
    const ports = parsePortList(kind, text);
    return ports === undefined ? invalid(text) : { ok: true, value: ports.join(",") };
  },
  completePortName,
);

export const INTERFACE_COMMANDS: readonly CommandDefinition[] = [
  // 여러 포트를 한 번에 설정한다 (E6.134). 세션의 targetPorts가 늘어서
  // switchport·shutdown·description 같은 포트 명령이 전부에 적용된다
  defineCommand({
    modes: ["config"],
    devices: ["switch", "l3switch", "router"],
    tokens: ["interface", "range", PORT_LIST],
    help: "Configure several ports at once",
    run: (args) => {
      const ports = String(args.ports).split(",");
      return { session: { mode: "config-if", targetPort: ports[0], targetPorts: ports } };
    },
  }),
  defineCommand({
    modes: ["config"],
    tokens: ["interface", PORT],
    help: "Enter interface configuration mode",
    run: (args, context) => enterInterface(context, String(args.port)),
  }),
  defineCommand({
    modes: ["config"],
    tokens: ["interface", PORT_TYPE, PORT_NUMBER],
    help: "Enter interface configuration mode",
    run: (args, context) => {
      const typed = `${String(args.type)} ${String(args.number)}`;
      const port = resolvePortName(context.device.kind, typed);
      // 두 단어를 합쳐야 포트가 정해지므로 없는 포트는 여기서 알린다 (틀린 위치는 없다)
      if (port === undefined) return { lines: [{ kind: "error", ...errorInfo("CLI_INVALID_VALUE", { token: clip(typed) }) }] };
      return enterInterface(context, port);
    },
  }),
  // 포트를 끄고 켠다 (T3.3.2). Document는 interface/set-admin으로만 바꾼다 (AD-3)
  defineCommand({
    modes: ["config-if"],
    tokens: ["shutdown"],
    help: "Disable this interface",
    run: (_args, context) => setAdmin(context, false),
  }),
  defineCommand({
    modes: ["config-if"],
    tokens: ["no", "shutdown"],
    help: "Enable this interface",
    run: (_args, context) => setAdmin(context, true),
  }),
];
