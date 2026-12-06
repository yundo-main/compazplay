import { completeChoices, customParam, defineCommand, linesFromDispatch, param } from "../ios";
import type { CommandDefinition } from "../ios";
import { completePortName, resolvePortName } from "../ios/port-name";

export const ROUTER_INTERFACE_COMMANDS: readonly CommandDefinition[] = [
  defineCommand({
    modes: ["config-if"], devices: ["router"],
    tokens: ["ip", "address", param("ip", "ipv4", "Interface IPv4 address"), param("mask", "mask", "Subnet mask")],
    help: "Set the interface IPv4 address and subnet mask",
    run: (args, context) => {
      const port = context.session.targetPort;
      if (port === undefined) return {};
      return { lines: linesFromDispatch(context.dispatch({
        type: "interface/set-ip", deviceId: context.device.id, port, ip: String(args.ip), mask: String(args.mask),
      })) };
    },
  }),
  defineCommand({
    modes: ["config-if"], devices: ["router"],
    tokens: ["ip", "nat", param("role", "word", "NAT role (inside|outside)", completeChoices("inside", "outside"))],
    help: "Mark the interface as NAT inside or outside",
    run: (args, context) => {
      const port = context.session.targetPort;
      if (port === undefined) return {};
      return { lines: linesFromDispatch(context.dispatch({
        type: "interface/set-nat", deviceId: context.device.id, port, nat: String(args.role) as "inside" | "outside",
      })) };
    },
  }),
  defineCommand({
    modes: ["config-if"], devices: ["router"],
    tokens: ["no", "ip", "nat", param("role", "word", "NAT role (inside|outside)", completeChoices("inside", "outside"))],
    help: "Remove the NAT role from the interface",
    run: (_args, context) => {
      const port = context.session.targetPort;
      if (port === undefined) return {};
      return { lines: linesFromDispatch(context.dispatch({
        type: "interface/set-nat", deviceId: context.device.id, port, nat: null,
      })) };
    },
  }),
  defineCommand({
    modes: ["config-if"], devices: ["router"], tokens: ["no", "ip", "address"],
    help: "Remove the interface IPv4 address",
    run: (_args, context) => {
      const port = context.session.targetPort;
      if (port === undefined) return {};
      return { lines: linesFromDispatch(context.dispatch({ type: "interface/clear-ip", deviceId: context.device.id, port })) };
    },
  }),
  // 인터페이스 메모 (E6.136). `description uplink to core`처럼 여러 단어를 받는다
  defineCommand({
    modes: ["config-if"], devices: ["router"],
    tokens: ["description", param("text", "rest", "Description text")],
    help: "Write a note for this interface",
    run: (args, context) => {
      const port = context.session.targetPort;
      if (port === undefined) return {};
      return { lines: linesFromDispatch(context.dispatch({
        type: "interface/set-description", deviceId: context.device.id, port, description: String(args.text),
      })) };
    },
  }),
  // 인터페이스를 처음 값으로 되돌린다 — IP 없음·켜짐·NAT 없음·메모 없음 (E6.136)
  defineCommand({
    modes: ["config"], devices: ["router"],
    tokens: ["default", "interface", customParam("port", "Interface name (for example gi0/0)",
      (text, kind) => {
        const port = resolvePortName(kind, text);
        return port === undefined ? { ok: false, error: { code: "CLI_INVALID_VALUE", params: { token: text.slice(0, 64) } } } : { ok: true, value: port };
      },
      completePortName)],
    help: "Reset an interface to its default settings",
    run: (args, context) => {
      const port = resolvePortName("router", String(args.port));
      if (port === undefined) return {};
      const deviceId = context.device.id;
      return {
        lines: [
          ...linesFromDispatch(context.dispatch({ type: "interface/clear-ip", deviceId, port })),
          ...linesFromDispatch(context.dispatch({ type: "interface/set-nat", deviceId, port, nat: null })),
          ...linesFromDispatch(context.dispatch({ type: "interface/set-description", deviceId, port })),
          ...linesFromDispatch(context.dispatch({ type: "interface/set-admin", deviceId, port, adminUp: false })),
        ],
      };
    },
  }),
  defineCommand({
    modes: ["config-if"], devices: ["router"], tokens: ["no", "description"],
    help: "Clear this interface's note",
    run: (_args, context) => {
      const port = context.session.targetPort;
      if (port === undefined) return {};
      return { lines: linesFromDispatch(context.dispatch({ type: "interface/set-description", deviceId: context.device.id, port })) };
    },
  }),
];
