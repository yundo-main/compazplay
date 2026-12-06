// 레슨 안내 텍스트의 `코드`와 코드블록 명령어가 실제 콘솔에서 읽히는지 감사한다.
// 레슨이 학생에게 시키는 명령이 CLI에 없으면 여기서 잡힌다 (E6.135).
import { createSimulator } from "@ping9/engine";
import type { ConsoleResult } from "@ping9/shared";
import type { Device } from "@ping9/shared";
import { expect, test } from "vitest";
import { LESSONS } from "./lessons";

const VERBS = new Set(
  `vlan interface switchport ip no show ping traceroute name shutdown enable configure exit end
   description default do router network tunnel crypto access-list set delete commit run hostname
   arp dns dir cd ls cat echo cls ssh version key-id local-subnet remote-subnet spi peer
   source-interface policy outside-to-inside overload curl nslookup iptables systemctl haproxy sudo
   passive-interface bandwidth clock`.split(/\s+/),
);

/** 안내 텍스트에서 `코드`와 ```블록```의 명령어 후보 */
function extractCommands(): Set<string> {
  const found = new Set<string>();
  for (const lesson of LESSONS) {
    for (const step of lesson.steps) {
      const text = [step.text, step.hint ?? "", step.callout?.text ?? ""].join("\n");
      const blocks = [...text.matchAll(/```\n?([\s\S]*?)```/g)].map((m) => m[1]!);
      for (const block of blocks) {
        for (const line of block.split("\n")) {
          const trimmed = line.trim();
          if (trimmed) found.add(trimmed);
        }
      }
      const inline = text.replace(/```[\s\S]*?```/g, "");
      for (const m of inline.matchAll(/`([^`]+)`/g)) {
        for (const part of m[1]!.split(",")) {
          const item = part.trim().replace(/[.,;]$/, "");
          if (item) found.add(item);
        }
      }
    }
  }
  return found;
}

function isCommandLike(text: string): boolean {
  if (/[<>…→가-힣]/.test(text)) return false;
  const first = text.split(/\s+/)[0] ?? "";
  return VERBS.has(first.toLowerCase());
}

const unknownOf = (result: ConsoleResult): boolean =>
  result.lines.some((line) =>
    (line.kind === "error" && "code" in line && (line as { code?: string }).code === "CLI_UNKNOWN_COMMAND") ||
    (line.kind === "notice" && "code" in line && (line as { code?: string }).code === "PC_UNKNOWN_COMMAND") ||
    (line.kind === "text" && /지원하지 않는|command not found/.test((line as { text: string }).text)),
  );

const PREFIXES: readonly (readonly string[])[] = [
  [],
  ["enable"],
  ["enable", "configure terminal"],
  ["enable", "configure terminal", "interface FastEthernet0/1"],
  ["enable", "configure terminal", "interface GigabitEthernet0/0"],
  ["enable", "configure terminal", "interface tunnel 0"],
  ["enable", "configure terminal", "interface vlan 1"],
  ["enable", "configure terminal", "vlan 2"],
  ["enable", "configure terminal", "router rip"],
  ["enable", "configure terminal", "crypto ipsec profile T"],
  ["configure"], // vyos
];

test("레슨 텍스트의 명령어가 어느 장비에서든 읽히는지 감사", async () => {
  const commands = [...extractCommands()].filter(isCommandLike).sort();

  // 장비 종류·CLI 종류별로 하나씩만 대표시킨다
  const devices = new Map<string, { lesson: string; device: Device }>();
  for (const lesson of LESSONS) {
    if (lesson.startDocument === undefined) continue;
    for (const device of lesson.startDocument.devices) {
      const cfg = device.config as { cliStyle?: string; os?: string };
      const key = `${device.kind}:${cfg.cliStyle ?? ""}:${cfg.os ?? ""}`;
      if (!devices.has(key)) devices.set(key, { lesson: lesson.id, device });
    }
  }

  const missing = new Map<string, Set<string>>(); // command → 시도한 장비 키
  for (const { lesson, device } of devices.values()) {
    const target = LESSONS.find((entry) => entry.id === lesson)!;
    const sim = createSimulator();
    sim.load(target.startDocument!);
    const port = sim.console(device.id);
    const key = `${device.kind}:${(device.config as { cliStyle?: string }).cliStyle ?? ""}`;

    for (const prefix of PREFIXES) {
      for (const line of prefix) await port.exec(line);
      for (const command of commands) {
        const done = missing.get(command);
        if (done?.has(`${key}:ok`)) continue;
        const result = await port.exec(command);
        if (!unknownOf(result)) {
          missing.set(command, new Set([...(done ?? []), `${key}:ok`]));
        } else if (!missing.has(command)) {
          missing.set(command, new Set());
        }
      }
    }
  }

  // 어떤 장비·모드에서도 읽히지 않은 명령
  // 어떤 장비·모드에서도 읽히지 않은 명령은 레슨에 없는 명령이다
  const tried = (command: string) => missing.get(command);
  const neverOk = commands.filter((command) => !(tried(command)?.size ?? 0));
  expect(neverOk, `레슨 텍스트의 명령인데 어느 장비에서도 읽히지 않음:\n${neverOk.join("\n")}`).toEqual([]);
}, 300000);
