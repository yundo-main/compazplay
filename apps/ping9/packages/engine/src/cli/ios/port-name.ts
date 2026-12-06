// 인터페이스 이름 해석 (T3.3.1). `FastEthernet0/1`, `fastethernet0/1`, `fa0/1`, `f0/1`을
// 모두 전체 이름 `FastEthernet0/1`로 읽는다. 대소문자를 가리지 않는다.
// 장비 종류별 포트 이름은 shared의 PORT_NAMES가 정한다. Switch와 Router가 함께 쓴다.

import { LOOPBACK_NAMES, PORT_NAMES, TUNNEL_NAMES } from "@ping9/shared";
import type { DeviceKind } from "@ping9/shared";

/** 포트 이름을 종류(글자)와 번호로 나눈다. `FastEthernet0/1` → [`fastethernet`, `0/1`] */
function splitName(name: string): readonly [type: string, number: string] | undefined {
  const match = /^([a-z]+)\s*(\d+(?:\/\d+)*)$/i.exec(name.trim());
  return match === null ? undefined : [match[1]!.toLowerCase(), match[2]!];
}

const namesOf = (kind: DeviceKind): readonly string[] => kind === "router" ? [...PORT_NAMES.router, ...TUNNEL_NAMES, ...LOOPBACK_NAMES] : PORT_NAMES[kind];

/** 이 장비의 포트 종류를 줄여 쓴 글인가 (`f`, `fa`, `fastethernet`) */
export function isPortType(kind: DeviceKind, text: string): boolean {
  const typed = text.toLowerCase();
  return /^[a-z]+$/.test(typed) && namesOf(kind).some((name) => splitName(name)?.[0].startsWith(typed));
}

/** 입력한 글이 가리키는 포트의 전체 이름. 그런 포트가 없거나 둘 이상이면 undefined */
export function resolvePortName(kind: DeviceKind, text: string): string | undefined {
  const typed = splitName(text);
  if (typed === undefined) return undefined;

  const found = namesOf(kind).filter((name) => {
    const full = splitName(name);
    return full !== undefined && full[0].startsWith(typed[0]) && full[1] === typed[1];
  });
  return found.length === 1 ? found[0] : undefined;
}

/**
 * `interface range`의 포트 목록을 읽는다 (E6.134).
 * `fa0/1-8`, `fa0/1-0/8`, `fa0/1,fa0/5-8`, `fastethernet0/1-4`를 받는다.
 * 범위의 끝이 짧은 수(`-8`)면 시작의 마지막 마디만 바꾼다. 포트 순번대로, 중복은 없다.
 * 틀린 글이나 없는 포트·거꾸로 범위는 undefined를 돌려준다.
 */
export function parsePortList(kind: DeviceKind, text: string): readonly string[] | undefined {
  const names = namesOf(kind);
  const result: string[] = [];

  for (const part of text.split(",")) {
    const match = /^([a-z]+)(\d+(?:\/\d+)*)(?:-(\d+)(?:\/(\d+))?)?$/i.exec(part.trim());
    if (match === null) return undefined;

    const type = match[1]!.toLowerCase();
    const start = match[2]!;
    const end = match[3] === undefined
      ? start
      : match[4] === undefined ? start.replace(/\d+$/, match[3]) : `${match[3]}/${match[4]}`;

    const first = resolvePortName(kind, `${type}${start}`);
    const last = resolvePortName(kind, `${type}${end}`);
    if (first === undefined || last === undefined) return undefined;

    const from = names.indexOf(first);
    const to = names.indexOf(last);
    if (from < 0 || to < 0 || from > to) return undefined;

    for (const name of names.slice(from, to + 1)) {
      if (!result.includes(name)) result.push(name);
    }
  }
  return result.length === 0 ? undefined : result;
}

/**
 * 포트 이름 자리의 Tab 후보 (E6.135). 치다 만 글을 종류·번호로 나눠
 * 종류는 접두어로, 번호도 접두어로 본다 — `fa`면 FastEthernet 전부, `gi0/`면 GigabitEthernet의 번호 전부.
 * 후보는 실행에 그대로 쓸 수 있는 전체 이름이다.
 */
export function completePortName(typed: string, kind: DeviceKind): readonly string[] {
  const match = /^([a-z]*)([\d/]*)$/i.exec(typed.trim());
  if (match === null) return [];
  const type = match[1]!.toLowerCase();
  const number = match[2]!;
  return namesOf(kind).filter((name) => {
    const full = splitName(name);
    return full !== undefined && full[0].startsWith(type) && full[1].startsWith(number);
  });
}

/** 포트 종류 자리의 Tab 후보 (`fastethernet`·`gigabitethernet`·`tunnel`·`loopback`) */
export function completePortType(typed: string, kind: DeviceKind): readonly string[] {
  const types = new Set(namesOf(kind).map((name) => splitName(name)?.[0]).filter((type) => type !== undefined));
  return [...types].filter((type) => type.startsWith(typed.toLowerCase()));
}

/** `interface fastethernet <번호>`의 번호 자리 Tab 후보 */
export function completePortNumber(typed: string, kind: DeviceKind): readonly string[] {
  const numbers = new Set(namesOf(kind).map((name) => splitName(name)?.[1]).filter((number) => number !== undefined));
  return [...numbers].filter((number) => number.startsWith(typed));
}

/** `permit|deny`·`inside|outside`처럼 정해진 낱말 자리의 Tab 후보 */
export const completeChoices = (...choices: readonly string[]) =>
  (typed: string): readonly string[] => choices.filter((choice) => choice.startsWith(typed.toLowerCase()));
