/**
 * compazplay 북극 Git 보관소 (git.compazplay.com)
 * Tier C 채점기 · 결정론적 선택지 셔플 · SLG 4대 지표 어댑터 (무의존성 ES Module)
 * sim-spec.md Section 3 규격 준수
 */

/**
 * 입력 정규화:
 * 1. 빈 줄 및 `#` 주석 줄 제거
 * 2. 줄별 연속 공백을 단일 공백으로 축약하고 앞뒤 trim
 * @param {string} raw
 * @returns {{ lines: string[], text: string }}
 */
export function normalizeTierCInput(raw) {
  const lines = String(raw ?? "")
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length > 0 && !line.startsWith("#"));
  return {
    lines,
    text: lines.join("\n"),
  };
}

/**
 * command_sequence: patterns[]가 서로 다른 줄에서 순서대로 매칭되는지 판정
 * @param {string[]} lines
 * @param {string[]} patterns
 * @returns {boolean}
 */
function matchCommandSequence(lines, patterns) {
  let i = 0;
  for (const p of patterns) {
    const re = new RegExp(p);
    while (i < lines.length && !re.test(lines[i])) {
      i += 1;
    }
    if (i >= lines.length) return false;
    i += 1;
  }
  return true;
}

/**
 * Tier C CLI/파일 제출물 채점
 * @param {string} rawInput
 * @param {Array<{ kind: 'regex_present'|'regex_absent'|'command_sequence', pattern?: string, patterns?: string[], message: string }>} checks
 * @returns {{ passed: boolean, passedCount: number, totalCount: number, failedCount: number, normalizedLines: string[], results: Array<{ index: number, kind: string, passed: boolean, message: string }> }}
 */
export function gradeTierCSubmission(rawInput, checks) {
  const safeChecks = Array.isArray(checks) ? checks : [];
  const { lines, text } = normalizeTierCInput(rawInput);

  const results = safeChecks.map((check, index) => {
    let passed = false;
    if (check.kind === "regex_present") {
      const re = new RegExp(check.pattern, "m");
      passed = re.test(text);
    } else if (check.kind === "regex_absent") {
      const re = new RegExp(check.pattern, "m");
      passed = !re.test(text);
    } else if (check.kind === "command_sequence") {
      passed = matchCommandSequence(lines, Array.isArray(check.patterns) ? check.patterns : []);
    }
    return {
      index,
      kind: check.kind,
      passed,
      message: check.message,
    };
  });

  const passedCount = results.filter((r) => r.passed).length;
  return {
    passed: passedCount === results.length && results.length > 0,
    passedCount,
    totalCount: results.length,
    failedCount: results.length - passedCount,
    normalizedLines: lines,
    results,
  };
}

/**
 * 결정론적 Fisher-Yates 셔플 (시드 기반 안정적 선택지 순서)
 * @param {string} seed
 * @param {number} length
 * @returns {number[]}
 */
export function getDeterministicChoiceOrder(seed, length) {
  const indices = Array.from({ length }, (_, i) => i);
  const str = String(seed ?? "");
  let hash = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  let state = hash >>> 0;
  for (let i = indices.length - 1; i > 0; i -= 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1);
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices;
}

/**
 * Studio Claude 4대 지표(delta) → apps/git 상단 HUD 4대 지표 매핑
 * traceability -> history (이력)
 * stability -> safety (안정성)
 * speed -> branching (분기력)
 * collaboration -> collab (협업)
 * @param {Record<string, number>|null|undefined} delta
 * @returns {{ history: number, safety: number, branching: number, collab: number }}
 */
export function mapEncounterDeltaToSlg(delta) {
  if (!delta || typeof delta !== "object") {
    return { history: 0, safety: 0, branching: 0, collab: 0 };
  }
  return {
    history: Number(delta.traceability ?? delta.history ?? 0),
    safety: Number(delta.stability ?? delta.safety ?? 0),
    branching: Number(delta.speed ?? delta.branching ?? 0),
    collab: Number(delta.collaboration ?? delta.collab ?? 0),
  };
}
