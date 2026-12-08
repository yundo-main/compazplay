export type TabulaMissionId = "s1-select" | "s2-where" | "s3-group";

export type TabulaTableName = "explorers" | "realms";

export interface TabulaRow {
  [column: string]: string | number;
}

export interface TabulaTableSchema {
  readonly name: TabulaTableName;
  readonly description: string;
  readonly columns: readonly {
    readonly name: string;
    readonly type: "INTEGER" | "TEXT";
    readonly note: string;
  }[];
}

export const TABULA_TABLES: Record<TabulaTableName, readonly TabulaRow[]> = {
  explorers: [
    { id: 1, name: "한결", guild: "security", level: 7, xp: 820 },
    { id: 2, name: "아르킴", guild: "fullstack", level: 9, xp: 1150 },
    { id: 3, name: "케플러", guild: "data", level: 8, xp: 940 },
    { id: 4, name: "브랑카", guild: "frontend", level: 6, xp: 610 },
    { id: 5, name: "도크", guild: "infra", level: 4, xp: 420 },
    { id: 6, name: "루트", guild: "security", level: 3, xp: 310 },
  ],
  realms: [
    { realm_key: "network", name: "남극 Ping9 기지", sea: "시큐라 해", status: "open" },
    { realm_key: "linux", name: "쉘리아 대륙", sea: "시큐라 해", status: "open" },
    { realm_key: "git", name: "북극 Git 보관소", sea: "아스키아 해", status: "open" },
    { realm_key: "sweng", name: "청사진 군도", sea: "불리아 해", status: "open" },
    { realm_key: "data", name: "메트리카 평원", sea: "로지카 해", status: "open" },
    { realm_key: "python", name: "피토니아 공방", sea: "비나리아 대양", status: "beta" },
  ],
};

export const TABULA_TABLE_SCHEMAS: readonly TabulaTableSchema[] = [
  {
    name: "explorers",
    description: "컴파즈 세계 탐험가 명부 (6행)",
    columns: [
      { name: "id", type: "INTEGER", note: "탐험가 번호" },
      { name: "name", type: "TEXT", note: "탐험가 이름" },
      { name: "guild", type: "TEXT", note: "소속 길드 (security, frontend, fullstack, data, infra)" },
      { name: "level", type: "INTEGER", note: "탐험 레벨" },
      { name: "xp", type: "INTEGER", note: "누적 경험치" },
    ],
  },
  {
    name: "realms",
    description: "컴파즈 대륙·권역 색인표 (6행)",
    columns: [
      { name: "realm_key", type: "TEXT", note: "권역 식별 키" },
      { name: "name", type: "TEXT", note: "권역 이름" },
      { name: "sea", type: "TEXT", note: "소속 해역" },
      { name: "status", type: "TEXT", note: "개방 상태 (open, beta)" },
    ],
  },
];

export interface TabulaSqlMission {
  readonly id: TabulaMissionId;
  readonly order: number;
  readonly shortLabel: string;
  readonly title: string;
  readonly instruction: string;
  readonly hint: string;
  readonly starterSql: string;
  readonly solutionSql: string;
}

export const TABULA_SQL_MISSIONS: readonly TabulaSqlMission[] = [
  {
    id: "s1-select",
    order: 1,
    shortLabel: "S1 조회",
    title: "미션 1 · 열린 대륙 목록 조회 (SELECT · WHERE)",
    instruction:
      "realms 테이블에서 status가 'open'인 모든 대륙의 전체 컬럼(*)을 조회해 보세요.",
    hint: "SELECT * FROM realms WHERE status = 'open'; 형태로 작성해 보세요.",
    starterSql: "-- realms 테이블에서 status가 'open'인 행을 모두 조회해 보세요\nSELECT * FROM realms;\n",
    solutionSql: "SELECT * FROM realms WHERE status = 'open';",
  },
  {
    id: "s2-where",
    order: 2,
    shortLabel: "S2 조건·정렬",
    title: "미션 2 · 숙련 탐험가 내림차순 조회 (WHERE · ORDER BY)",
    instruction:
      "explorers 테이블에서 xp가 500 이상인 탐험가의 name과 xp 컬럼만 골라, xp가 높은 순서(DESC)로 정렬해 보세요.",
    hint: "SELECT name, xp FROM explorers WHERE xp >= 500 ORDER BY xp DESC;",
    starterSql:
      "-- xp가 500 이상인 탐험가의 name, xp를 xp 내림차순으로 조회해 보세요\nSELECT name, xp FROM explorers;\n",
    solutionSql: "SELECT name, xp FROM explorers WHERE xp >= 500 ORDER BY xp DESC;",
  },
  {
    id: "s3-group",
    order: 3,
    shortLabel: "S3 집계",
    title: "미션 3 · 길드별 탐험가 수 집계 (GROUP BY · COUNT)",
    instruction:
      "explorers 테이블을 guild 기준으로 묶어(GROUP BY), 각 길드별 탐험가 수(COUNT(*))를 집계해 보세요.",
    hint: "SELECT guild, COUNT(*) FROM explorers GROUP BY guild; (별칭 AS cnt 등을 붙여도 통과됩니다)",
    starterSql:
      "-- 길드(guild)별 탐험가 수(COUNT(*))를 집계해 보세요\nSELECT guild, COUNT(*) FROM explorers;\n",
    solutionSql: "SELECT guild, COUNT(*) FROM explorers GROUP BY guild;",
  },
];

export const TABULA_PLAYGROUND_STARTER = `-- 타불라 서고 자유 SQL 실습장
-- 사용 가능 테이블: explorers, realms
SELECT guild, COUNT(*) AS members, AVG(xp) AS avg_xp
FROM explorers
GROUP BY guild
ORDER BY avg_xp DESC;
`;

export interface TabulaSqlResult {
  readonly ok: boolean;
  readonly columns: string[];
  readonly rows: Array<Record<string, string | number>>;
  readonly error?: string;
}

type AggregateFn = "COUNT" | "AVG" | "SUM" | "MIN" | "MAX";

interface SelectItem {
  readonly kind: "star" | "column" | "aggregate";
  readonly column?: string;
  readonly fn?: AggregateFn;
  readonly arg?: string;
  readonly alias: string;
}

type WhereOperator = "=" | "!=" | "<>" | ">=" | "<=" | ">" | "<";

interface WhereCondition {
  readonly column: string;
  readonly op: WhereOperator;
  readonly value: string | number;
}

function stripSqlComments(sql: string): string {
  return sql
    .split(/\r?\n/)
    .map((line) => {
      let inSingle = false;
      let inDouble = false;
      for (let i = 0; i < line.length; i += 1) {
        const ch = line[i];
        if (ch === "'" && !inDouble) inSingle = !inSingle;
        else if (ch === '"' && !inSingle) inDouble = !inDouble;
        else if (ch === "-" && line[i + 1] === "-" && !inSingle && !inDouble) {
          return line.slice(0, i);
        }
      }
      return line;
    })
    .join(" ");
}

function splitTopLevelCommas(segment: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let current = "";
  for (let i = 0; i < segment.length; i += 1) {
    const ch = segment[i];
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
    else if (!inSingle && !inDouble) {
      if (ch === "(") depth += 1;
      else if (ch === ")") depth -= 1;
      else if (ch === "," && depth === 0) {
        parts.push(current.trim());
        current = "";
        continue;
      }
    }
    current += ch;
  }
  if (current.trim().length > 0) {
    parts.push(current.trim());
  }
  return parts;
}

function parseSelectList(selectPart: string): { ok: true; items: SelectItem[] } | { ok: false; error: string } {
  const tokens = splitTopLevelCommas(selectPart);
  if (tokens.length === 0) {
    return { ok: false, error: "SELECT 절에 조회할 컬럼을 입력해 주세요." };
  }

  const items: SelectItem[] = [];
  for (const rawToken of tokens) {
    if (rawToken === "*") {
      items.push({ kind: "star", alias: "*" });
      continue;
    }

    const aggMatch = rawToken.match(
      /^(COUNT|AVG|SUM|MIN|MAX)\s*\(\s*(\*|[a-zA-Z_][a-zA-Z0-9_]*)\s*\)(?:\s+(?:AS\s+)?([a-zA-Z_][a-zA-Z0-9_]*))?$/i,
    );
    if (aggMatch) {
      const fn = aggMatch[1]!.toUpperCase() as AggregateFn;
      const arg = aggMatch[2] === "*" ? "*" : aggMatch[2]!.toLowerCase();
      if (fn !== "COUNT" && arg === "*") {
        return { ok: false, error: `${fn}(*) 구문은 지원하지 않습니다. 숫자 컬럼명을 지정해 주세요.` };
      }
      const alias = aggMatch[3] ?? `${fn}(${arg})`;
      items.push({ kind: "aggregate", fn, arg, alias });
      continue;
    }

    const colMatch = rawToken.match(
      /^([a-zA-Z_][a-zA-Z0-9_]*)(?:\s+(?:AS\s+)?([a-zA-Z_][a-zA-Z0-9_]*))?$/i,
    );
    if (colMatch) {
      const column = colMatch[1]!.toLowerCase();
      const alias = colMatch[2] ?? column;
      items.push({ kind: "column", column, alias });
      continue;
    }

    return { ok: false, error: `SELECT 항목을 해석할 수 없습니다: '${rawToken}'` };
  }

  return { ok: true, items };
}

function parseWhereClause(wherePart: string): { ok: true; conditions: WhereCondition[] } | { ok: false; error: string } {
  const parts = wherePart.split(/\s+AND\s+/i);
  const conditions: WhereCondition[] = [];

  for (const raw of parts) {
    const trimmed = raw.trim();
    const match = trimmed.match(
      /^([a-zA-Z_][a-zA-Z0-9_]*)\s*(>=|<=|!=|<>|=|>|<)\s*(.+)$/,
    );
    if (!match) {
      return { ok: false, error: `WHERE 조건식을 해석할 수 없습니다: '${trimmed}'` };
    }
    const column = match[1]!.toLowerCase();
    const op = match[2]! as WhereOperator;
    const rawVal = match[3]!.trim();

    let value: string | number;
    if (
      (rawVal.startsWith("'") && rawVal.endsWith("'") && rawVal.length >= 2) ||
      (rawVal.startsWith('"') && rawVal.endsWith('"') && rawVal.length >= 2)
    ) {
      value = rawVal.slice(1, -1);
    } else if (/^-?\d+(\.\d+)?$/.test(rawVal)) {
      value = Number(rawVal);
    } else {
      return {
        ok: false,
        error: `WHERE 값 '${rawVal}'의 형식이 올바르지 않습니다. 문자열은 작은따옴표('...')로 감싸 주세요.`,
      };
    }

    conditions.push({ column, op, value });
  }

  return { ok: true, conditions };
}

function evaluateCondition(row: TabulaRow, cond: WhereCondition): boolean {
  const cell = row[cond.column];
  if (cell === undefined) return false;

  switch (cond.op) {
    case "=":
      return cell === cond.value || String(cell) === String(cond.value);
    case "!=":
    case "<>":
      return cell !== cond.value && String(cell) !== String(cond.value);
    case ">=":
      return Number(cell) >= Number(cond.value);
    case "<=":
      return Number(cell) <= Number(cond.value);
    case ">":
      return Number(cell) > Number(cond.value);
    case "<":
      return Number(cell) < Number(cond.value);
  }
}

function computeAggregate(rows: readonly TabulaRow[], fn: AggregateFn, arg: string): number {
  if (fn === "COUNT") {
    if (arg === "*") return rows.length;
    return rows.filter((r) => r[arg] !== undefined && r[arg] !== null).length;
  }

  const nums = rows.map((r) => Number(r[arg])).filter((n) => !Number.isNaN(n));
  if (nums.length === 0) return 0;

  switch (fn) {
    case "SUM":
      return nums.reduce((acc, n) => acc + n, 0);
    case "AVG": {
      const avg = nums.reduce((acc, n) => acc + n, 0) / nums.length;
      return Math.round(avg * 100) / 100;
    }
    case "MIN":
      return Math.min(...nums);
    case "MAX":
      return Math.max(...nums);
  }
}

export function runTabulaSql(sql: string): TabulaSqlResult {
  const cleaned = stripSqlComments(sql).trim().replace(/;+\s*$/, "").trim();
  if (!cleaned) {
    return { ok: false, columns: [], rows: [], error: "실행할 SQL 쿼리를 입력해 주세요." };
  }

  if (!/^SELECT\b/i.test(cleaned)) {
    return {
      ok: false,
      columns: [],
      rows: [],
      error: "타불라 서고는 읽기 전용 조회 실습장입니다. SELECT 문으로 시작해 주세요.",
    };
  }

  const queryMatch = cleaned.match(
    /^SELECT\s+([\s\S]+?)\s+FROM\s+([a-zA-Z_][a-zA-Z0-9_]*)(?:\s+WHERE\s+([\s\S]+?))?(?:\s+GROUP\s+BY\s+([a-zA-Z_][a-zA-Z0-9_]*))?(?:\s+ORDER\s+BY\s+([a-zA-Z0-9_*()]+)(?:\s+(ASC|DESC))?)?(?:\s+LIMIT\s+(\d+))?$/i,
  );

  if (!queryMatch) {
    return {
      ok: false,
      columns: [],
      rows: [],
      error:
        "SQL 구문을 해석할 수 없습니다. SELECT ... FROM 테이블 [WHERE ...] [GROUP BY ...] [ORDER BY ...] [LIMIT ...] 형식을 확인해 주세요.",
    };
  }

  const [, selectRaw, tableRaw, whereRaw, groupByRaw, orderColRaw, orderDirRaw, limitRaw] =
    queryMatch;

  const tableName = tableRaw!.toLowerCase() as TabulaTableName;
  if (!(tableName in TABULA_TABLES)) {
    return {
      ok: false,
      columns: [],
      rows: [],
      error: `알 수 없는 테이블입니다: '${tableRaw}' (사용 가능 테이블: explorers, realms)`,
    };
  }

  const sourceRows = TABULA_TABLES[tableName];
  const tableColumns = Object.keys(sourceRows[0] ?? {});
  const tableColumnSet = new Set(tableColumns);

  const parsedSelect = parseSelectList(selectRaw!);
  if (!parsedSelect.ok) {
    return { ok: false, columns: [], rows: [], error: parsedSelect.error };
  }

  for (const item of parsedSelect.items) {
    if (item.kind === "column" && item.column && !tableColumnSet.has(item.column)) {
      return {
        ok: false,
        columns: [],
        rows: [],
        error: `'${tableName}' 테이블에 '${item.column}' 컬럼이 없습니다. (사용 가능: ${tableColumns.join(", ")})`,
      };
    }
    if (item.kind === "aggregate" && item.arg && item.arg !== "*" && !tableColumnSet.has(item.arg)) {
      return {
        ok: false,
        columns: [],
        rows: [],
        error: `'${tableName}' 테이블에 '${item.arg}' 컬럼이 없습니다. (사용 가능: ${tableColumns.join(", ")})`,
      };
    }
  }

  let filteredRows: TabulaRow[] = [...sourceRows];
  if (whereRaw) {
    const parsedWhere = parseWhereClause(whereRaw);
    if (!parsedWhere.ok) {
      return { ok: false, columns: [], rows: [], error: parsedWhere.error };
    }
    for (const cond of parsedWhere.conditions) {
      if (!tableColumnSet.has(cond.column)) {
        return {
          ok: false,
          columns: [],
          rows: [],
          error: `WHERE 절의 '${cond.column}' 컬럼이 '${tableName}' 테이블에 없습니다.`,
        };
      }
    }
    filteredRows = filteredRows.filter((row) =>
      parsedWhere.conditions.every((cond) => evaluateCondition(row, cond)),
    );
  }

  const groupByCol = groupByRaw ? groupByRaw.toLowerCase() : null;
  if (groupByCol && !tableColumnSet.has(groupByCol)) {
    return {
      ok: false,
      columns: [],
      rows: [],
      error: `GROUP BY 절의 '${groupByCol}' 컬럼이 '${tableName}' 테이블에 없습니다.`,
    };
  }

  const hasAggregate = parsedSelect.items.some((item) => item.kind === "aggregate");
  const hasNonAggregateCol = parsedSelect.items.some(
    (item) => item.kind === "column" || item.kind === "star",
  );

  if (hasAggregate && hasNonAggregateCol && !groupByCol) {
    return {
      ok: false,
      columns: [],
      rows: [],
      error: "집계 함수(COUNT, AVG 등)와 일반 컬럼을 함께 조회하려면 GROUP BY 절이 필요합니다.",
    };
  }

  let outputColumns: string[] = [];
  let projectedEntries: Array<{ output: Record<string, string | number>; source?: TabulaRow }> = [];

  if (groupByCol) {
    const groups = new Map<string | number, TabulaRow[]>();
    for (const row of filteredRows) {
      const key = row[groupByCol]!;
      const bucket = groups.get(key);
      if (bucket) bucket.push(row);
      else groups.set(key, [row]);
    }

    outputColumns = parsedSelect.items.flatMap((item) =>
      item.kind === "star" ? tableColumns : [item.alias],
    );

    for (const [, bucket] of groups.entries()) {
      const outRow: Record<string, string | number> = {};
      const sample = bucket[0]!;
      for (const item of parsedSelect.items) {
        if (item.kind === "star") {
          for (const col of tableColumns) outRow[col] = sample[col]!;
        } else if (item.kind === "column" && item.column) {
          outRow[item.alias] = sample[item.column]!;
        } else if (item.kind === "aggregate" && item.fn && item.arg) {
          outRow[item.alias] = computeAggregate(bucket, item.fn, item.arg);
        }
      }
      projectedEntries.push({ output: outRow, source: sample });
    }
  } else if (hasAggregate) {
    outputColumns = parsedSelect.items.map((item) => item.alias);
    const outRow: Record<string, string | number> = {};
    for (const item of parsedSelect.items) {
      if (item.kind === "aggregate" && item.fn && item.arg) {
        outRow[item.alias] = computeAggregate(filteredRows, item.fn, item.arg);
      }
    }
    projectedEntries.push({ output: outRow });
  } else {
    outputColumns = parsedSelect.items.flatMap((item) =>
      item.kind === "star" ? tableColumns : [item.alias],
    );
    projectedEntries = filteredRows.map((row) => {
      const outRow: Record<string, string | number> = {};
      for (const item of parsedSelect.items) {
        if (item.kind === "star") {
          for (const col of tableColumns) outRow[col] = row[col]!;
        } else if (item.kind === "column" && item.column) {
          outRow[item.alias] = row[item.column]!;
        }
      }
      return { output: outRow, source: row };
    });
  }

  if (orderColRaw) {
    const dir = (orderDirRaw ?? "ASC").toUpperCase() === "DESC" ? -1 : 1;
    const matchedOutKey = outputColumns.find(
      (col) => col.toLowerCase() === orderColRaw.toLowerCase(),
    );
    const matchedSourceKey = tableColumns.find(
      (col) => col.toLowerCase() === orderColRaw.toLowerCase(),
    );
    if (!matchedOutKey && !matchedSourceKey) {
      return {
        ok: false,
        columns: [],
        rows: [],
        error: `ORDER BY 절의 '${orderColRaw}' 컬럼을 찾을 수 없습니다.`,
      };
    }

    projectedEntries.sort((a, b) => {
      const av = matchedOutKey ? a.output[matchedOutKey] : a.source?.[matchedSourceKey!];
      const bv = matchedOutKey ? b.output[matchedOutKey] : b.source?.[matchedSourceKey!];
      if (typeof av === "number" && typeof bv === "number") {
        return (av - bv) * dir;
      }
      return String(av ?? "").localeCompare(String(bv ?? ""), "ko") * dir;
    });
  }

  let finalRows = projectedEntries.map((entry) => entry.output);
  if (limitRaw !== undefined) {
    const limitNum = Number(limitRaw);
    if (!Number.isInteger(limitNum) || limitNum < 0) {
      return { ok: false, columns: [], rows: [], error: `유효하지 않은 LIMIT 값입니다: '${limitRaw}'` };
    }
    finalRows = finalRows.slice(0, limitNum);
  }

  return {
    ok: true,
    columns: outputColumns,
    rows: finalRows,
  };
}

export function evaluateTabulaMission(
  missionId: TabulaMissionId,
  result: TabulaSqlResult,
): { passed: boolean; feedback: string } {
  if (!result.ok) {
    return {
      passed: false,
      feedback: result.error ?? "SQL 실행 중 오류가 발생했습니다. 구문을 다시 확인해 보세요.",
    };
  }

  if (missionId === "s1-select") {
    const expectedRealms = TABULA_TABLES.realms.filter((r) => r.status === "open");
    const requiredCols = ["realm_key", "name", "sea", "status"];
    const hasAllCols = requiredCols.every((c) => result.columns.includes(c));
    if (!hasAllCols) {
      return {
        passed: false,
        feedback: "realms 테이블의 모든 컬럼(SELECT *)을 조회해 주세요.",
      };
    }
    const expectedKeys = new Set(expectedRealms.map((r) => String(r.realm_key)));
    const actualKeys = result.rows.map((r) => String(r.realm_key ?? ""));
    const exactMatch =
      actualKeys.length === expectedKeys.size &&
      actualKeys.every((key) => expectedKeys.has(key));
    if (exactMatch) {
      return {
        passed: true,
        feedback: `실습 통과! 열린 대륙 ${expectedRealms.length}곳을 정확히 조회했습니다.`,
      };
    }
    return {
      passed: false,
      feedback: `status = 'open'인 대륙 ${expectedRealms.length}행이 나와야 합니다. (현재 ${result.rows.length}행)`,
    };
  }

  if (missionId === "s2-where") {
    const expectedExplorers = TABULA_TABLES.explorers
      .filter((e) => Number(e.xp) >= 500)
      .sort((a, b) => Number(b.xp) - Number(a.xp));

    const colsLower = result.columns.map((c) => c.toLowerCase());
    if (
      colsLower.length !== 2 ||
      !colsLower.includes("name") ||
      !colsLower.includes("xp")
    ) {
      return {
        passed: false,
        feedback: "SELECT name, xp 로 두 컬럼만 정확히 선택해 주세요.",
      };
    }

    if (result.rows.length !== expectedExplorers.length) {
      return {
        passed: false,
        feedback: `xp >= 500 조건에 맞는 탐험가는 ${expectedExplorers.length}명입니다. (현재 ${result.rows.length}명)`,
      };
    }

    const nameKey = result.columns.find((c) => c.toLowerCase() === "name")!;
    const xpKey = result.columns.find((c) => c.toLowerCase() === "xp")!;
    const orderedCorrectly = expectedExplorers.every(
      (exp, idx) =>
        result.rows[idx]?.[nameKey] === exp.name &&
        Number(result.rows[idx]?.[xpKey]) === Number(exp.xp),
    );

    if (orderedCorrectly) {
      return {
        passed: true,
        feedback: "실습 통과! XP 500 이상 숙련 탐험가를 내림차순으로 정확히 정렬했습니다.",
      };
    }
    return {
      passed: false,
      feedback: "행 목록이나 정렬 순서가 다릅니다. ORDER BY xp DESC 를 확인해 보세요.",
    };
  }

  if (missionId === "s3-group") {
    const expectedCounts = new Map<string, number>();
    for (const row of TABULA_TABLES.explorers) {
      const g = String(row.guild);
      expectedCounts.set(g, (expectedCounts.get(g) ?? 0) + 1);
    }

    const guildKey = result.columns.find((c) => c.toLowerCase() === "guild");
    const countKey = result.columns.find((c) => c !== guildKey);
    if (!guildKey || !countKey || result.columns.length !== 2) {
      return {
        passed: false,
        feedback: "SELECT guild, COUNT(*) FROM explorers GROUP BY guild; 형식으로 길드와 인원수 2개 컬럼을 조회해 주세요.",
      };
    }

    if (result.rows.length !== expectedCounts.size) {
      return {
        passed: false,
        feedback: `총 ${expectedCounts.size}개 길드별 집계 행이 나와야 합니다. (현재 ${result.rows.length}행)`,
      };
    }

    const actualCounts = new Map<string, number>();
    for (const row of result.rows) {
      actualCounts.set(String(row[guildKey]), Number(row[countKey]));
    }

    const allMatched = Array.from(expectedCounts.entries()).every(
      ([guild, count]) => actualCounts.get(guild) === count,
    );

    if (allMatched) {
      return {
        passed: true,
        feedback: `실습 통과! ${expectedCounts.size}개 길드별 탐험가 수를 정확히 집계했습니다.`,
      };
    }
    return {
      passed: false,
      feedback: "길드별 집계 수치가 일치하지 않습니다. GROUP BY guild 와 COUNT(*) 를 확인해 보세요.",
    };
  }

  return { passed: false, feedback: "알 수 없는 SQL 미션입니다." };
}
