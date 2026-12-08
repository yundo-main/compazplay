#!/usr/bin/env node
/**
 * CompaZ Quality & Guardrail Harness (`pnpm harness`)
 *
 * 결정론적 정적 검증 4종:
 *  1) 스토리보드 SSOT & 16대 대륙 키 정합성
 *  2) Supabase 신규 마이그레이션(010+) 비파괴(Additive-only) & RLS 필수 검사
 *  3) 디자인 시스템 금지 패턴(하드코딩 SaaS 팔레트) 검사
 *  4) Git 작성자(yundo-main) & 추적 금지 파일(.env / docs) 스테이징 검사
 */

import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const failures = [];
const warnings = [];
const passes = [];

function pass(msg) {
  passes.push(msg);
  console.log(`  [PASS] ${msg}`);
}

function warn(msg) {
  warnings.push(msg);
  console.log(`  [WARN] ${msg}`);
}

function fail(msg) {
  failures.push(msg);
  console.error(`  [FAIL] ${msg}`);
}

console.log("\n=== CompaZ Development Harness ===\n");

// 1) Storyboard SSOT & 16 Realms Integrity
console.log("1. Storyboard SSOT & Registry Integrity");
const storyboardPath = path.join(ROOT, "packages/registry/STORYBOARD.md");
const matrixPath = path.join(ROOT, "packages/registry/storyboard/09-implementation-matrix.md");
const explorerPath = path.join(ROOT, "apps/portal/src/lib/explorer-world.ts");

if (!fs.existsSync(storyboardPath) || !fs.existsSync(matrixPath)) {
  fail("STORYBOARD.md 또는 09-implementation-matrix.md 파일이 없습니다.");
} else {
  const matrixText = fs.readFileSync(matrixPath, "utf8");
  const explorerText = fs.readFileSync(explorerPath, "utf8");
  const realmKeyBlock = explorerText.match(/export type RealmKey =([\s\S]*?);/);
  const realmKeys = realmKeyBlock
    ? [...realmKeyBlock[1].matchAll(/"([a-z0-9_-]+)"/g)].map((m) => m[1])
    : [];

  if (realmKeys.length !== 16) {
    fail(`explorer-world.ts의 RealmKey 개수가 16개가 아닙니다 (현재 ${realmKeys.length}개).`);
  } else {
    const missing = realmKeys.filter((key) => !matrixText.includes(`\`${key}\``));
    if (missing.length > 0) {
      fail(`09-implementation-matrix.md에 누락된 대륙 키: ${missing.join(", ")}`);
    } else {
      pass(`STORYBOARD.md 및 09-implementation-matrix.md에 16대 대륙 키가 모두 매핑됨`);
    }
  }
}

// 2) Supabase Additive-only & RLS Guard (010+)
console.log("\n2. Supabase Migration Additive-Only & RLS Guard (010+)");
const migrationsDir = path.join(ROOT, "supabase/migrations");
if (fs.existsSync(migrationsDir)) {
  const sqlFiles = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();
  const checked = sqlFiles.filter((f) => {
    const num = Number.parseInt(f.slice(0, 3), 10);
    return Number.isFinite(num) && num >= 10;
  });

  let dbClean = true;
  for (const file of checked) {
    const content = fs.readFileSync(path.join(migrationsDir, file), "utf8");
    const destructive = content.match(
      /\b(drop\s+table|drop\s+policy|drop\s+trigger|truncate\s+table|alter\s+table\s+\S+\s+drop\s+column)\b/i,
    );
    if (destructive) {
      fail(`${file}: 금지된 파괴적 SQL 키워드 감지 (${destructive[0]})`);
      dbClean = false;
    }

    const createdTables = [...content.matchAll(/create\s+table\s+if\s+not\s+exists\s+public\.([a-z0-9_]+)/gi)].map(
      (m) => m[1],
    );
    for (const tbl of createdTables) {
      const rlsRegex = new RegExp(`alter\\s+table\\s+public\\.${tbl}\\s+enable\\s+row\\s+level\\s+security`, "i");
      if (!rlsRegex.test(content)) {
        fail(`${file}: 신규 테이블 public.${tbl}에 RLS 활성화 구문이 누락됨`);
        dbClean = false;
      }
    }
  }
  if (dbClean) {
    pass(`신규 마이그레이션 ${checked.length}개 파일 모두 비파괴 규칙 & RLS 활성화 통과`);
  }
}

// 3) Design System Anti-Pattern Guard
console.log("\n3. Design System Anti-Pattern Guard");
const componentsDir = path.join(ROOT, "apps/portal/src/components");
if (fs.existsSync(componentsDir)) {
  const tsxFiles = fs.readdirSync(componentsDir).filter((f) => f.endsWith(".tsx"));
  const bannedPattern = /\b(bg-blue-600|bg-indigo-600|bg-purple-600|from-purple-600|to-cyan-500)\b/;
  const hits = [];
  for (const file of tsxFiles) {
    const text = fs.readFileSync(path.join(componentsDir, file), "utf8");
    const m = text.match(bannedPattern);
    if (m) hits.push(`${file} (${m[0]})`);
  }
  if (hits.length > 0) {
    warn(`금지된 임의 팔레트 하드코딩 감지: ${hits.join(", ")}`);
  } else {
    pass(`apps/portal/src/components (${tsxFiles.length}개 파일) 디자인 시스템 금지 팔레트 0건`);
  }
}

// 4) Git Author & Staged Secrets Guard
console.log("\n4. Git Author & Deployment Safety Guard");
try {
  const gitUser = execSync("git config --local user.name", { encoding: "utf8" }).trim();
  if (gitUser !== "yundo-main") {
    fail(`로컬 git user.name이 'yundo-main'이 아닙니다 (현재: '${gitUser}')`);
  } else {
    pass("로컬 git user.name = yundo-main 확인");
  }

  const staged = execSync("git diff --cached --name-only", { encoding: "utf8" })
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  const forbiddenStaged = staged.filter(
    (f) =>
      f === ".env" ||
      (f.startsWith(".env.") && f !== ".env.example") ||
      f.startsWith("docs/"),
  );
  if (forbiddenStaged.length > 0) {
    fail(`추적 금지 파일이 스테이징되어 있습니다: ${forbiddenStaged.join(", ")}`);
  } else {
    pass("추적 금지 파일(.env*, docs/) 스테이징 0건");
  }
} catch {
  warn("Git 저장소 정보를 읽지 못했습니다 (CI/비-Git 환경일 수 있음).");
}

console.log("\n----------------------------------");
console.log(`Summary: ${passes.length} passed, ${warnings.length} warnings, ${failures.length} failed`);
if (failures.length > 0) {
  console.error("Harness FAILED. 위 항목을 수정한 뒤 다시 실행해 주세요.\n");
  process.exit(1);
}
console.log("Harness PASSED.\n");
