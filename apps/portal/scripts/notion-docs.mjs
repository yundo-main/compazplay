#!/usr/bin/env node
/**
 * compazplay Notion 문서 업로더 (외부 패키지 불필요, Node 내장 fetch 사용)
 *
 * 사용법:
 *   node scripts/notion-docs.mjs --list
 *   node scripts/notion-docs.mjs --upload <PARENT_PAGE_ID_OR_URL> <MARKDOWN_FILE>
 */

import fs from "node:fs";
import path from "node:path";

const NOTION_VERSION = "2022-06-28";

function loadNotionKey() {
  if (process.env.NOTION_API_KEY) return process.env.NOTION_API_KEY.trim();
  for (const envFile of [".env.local", ".env"]) {
    const full = path.resolve(process.cwd(), envFile);
    if (!fs.existsSync(full)) continue;
    const raw = fs.readFileSync(full, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const m = line.match(/^\s*NOTION_API_KEY\s*=\s*(.+?)\s*$/);
      if (m) return m[1].replace(/^["']|["']$/g, "").trim();
    }
  }
  return null;
}

function normalizePageId(input) {
  const cleaned = input.trim();
  const hexMatch = cleaned.match(/([0-9a-fA-F]{32})(?:[?#]|$)/);
  const raw = hexMatch ? hexMatch[1] : cleaned.replace(/-/g, "");
  if (!/^[0-9a-fA-F]{32}$/.test(raw)) {
    throw new Error(`유효한 Notion 페이지 ID 또는 URL이 아닙니다: ${input}`);
  }
  return `${raw.slice(0, 8)}-${raw.slice(8, 12)}-${raw.slice(12, 16)}-${raw.slice(16, 20)}-${raw.slice(20)}`;
}

async function notionRequest(apiKey, endpoint, options = {}) {
  const res = await fetch(`https://api.notion.com/v1${endpoint}`, {
    method: options.method ?? "GET",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Notion-Version": NOTION_VERSION,
      "Content-Type": "application/json",
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`Notion API 오류 (${res.status}): ${data.message || JSON.stringify(data)}`);
  }
  return data;
}

function extractPageTitle(page) {
  const props = page.properties || {};
  for (const val of Object.values(props)) {
    if (val?.type === "title" && Array.isArray(val.title)) {
      return val.title.map((t) => t.plain_text).join("") || "(제목 없음)";
    }
  }
  return "(제목 없음)";
}

const VALID_CODE_LANGS = new Set([
  "bash", "c", "c#", "c++", "css", "diff", "docker", "go", "graphql", "html",
  "java", "javascript", "json", "kotlin", "markdown", "mermaid", "plain text",
  "powershell", "python", "ruby", "rust", "scss", "shell", "sql", "swift",
  "toml", "typescript", "xml", "yaml",
]);

const LANG_ALIASES = {
  text: "plain text",
  txt: "plain text",
  env: "bash",
  sh: "shell",
  zsh: "shell",
  ts: "typescript",
  tsx: "typescript",
  js: "javascript",
  jsx: "javascript",
  py: "python",
  md: "markdown",
  yml: "yaml",
};

function normalizeLang(lang) {
  const key = (lang || "").trim().toLowerCase();
  const mapped = LANG_ALIASES[key] || key;
  return VALID_CODE_LANGS.has(mapped) ? mapped : "plain text";
}

function parseRichText(text) {
  if (!text) return [{ type: "text", text: { content: "" } }];
  const tokens = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\[([^\]]+)\]\((https?:\/\/[^)]+)\))/g;
  let lastIndex = 0;
  let m;

  while ((m = regex.exec(text)) !== null) {
    if (m.index > lastIndex) {
      tokens.push({ type: "text", text: { content: text.slice(lastIndex, m.index) } });
    }
    const tok = m[0];
    if (tok.startsWith("**") && tok.endsWith("**")) {
      tokens.push({
        type: "text",
        text: { content: tok.slice(2, -2) },
        annotations: { bold: true },
      });
    } else if (tok.startsWith("`") && tok.endsWith("`")) {
      tokens.push({
        type: "text",
        text: { content: tok.slice(1, -1) },
        annotations: { code: true },
      });
    } else if (m[2] && m[3]) {
      tokens.push({
        type: "text",
        text: { content: m[2], link: { url: m[3] } },
      });
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: "text", text: { content: text.slice(lastIndex) } });
  }

  // Notion rich_text 항목당 2000자 제한 보호
  const chunked = [];
  for (const item of tokens) {
    const content = item.text?.content ?? "";
    if (content.length <= 1800) {
      chunked.push(item);
    } else {
      for (let i = 0; i < content.length; i += 1800) {
        chunked.push({
          ...item,
          text: { ...item.text, content: content.slice(i, i + 1800) },
        });
      }
    }
  }
  return chunked.length ? chunked : [{ type: "text", text: { content: "" } }];
}

function flushTable(blocks, rows) {
  if (rows.length < 2) return;
  const parsed = rows
    .filter((r) => !/^\|\s*[:\-|\s]+\|$/.test(r.trim()))
    .map((r) =>
      r
        .trim()
        .replace(/^\|/, "")
        .replace(/\|$/, "")
        .split("|")
        .map((c) => c.trim())
    );
  if (!parsed.length) return;
  const width = Math.max(...parsed.map((r) => r.length));
  const tableRows = parsed.map((cells) => {
    const padded = Array.from({ length: width }, (_, i) => parseRichText(cells[i] ?? ""));
    return { type: "table_row", table_row: { cells: padded } };
  });
  blocks.push({
    type: "table",
    table: {
      table_width: width,
      has_column_header: true,
      has_row_header: false,
      children: tableRows,
    },
  });
}

function markdownToBlocks(md) {
  const lines = md.split(/\r?\n/);
  const blocks = [];
  let title = null;
  let inCode = false;
  let codeLang = "plain text";
  let codeLines = [];
  let tableRows = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed.startsWith("```")) {
      if (tableRows.length) {
        flushTable(blocks, tableRows);
        tableRows = [];
      }
      if (!inCode) {
        inCode = true;
        codeLang = normalizeLang(trimmed.slice(3));
        codeLines = [];
      } else {
        const codeText = codeLines.join("\n");
        const rich = [];
        for (let pos = 0; pos < Math.max(codeText.length, 1); pos += 1800) {
          rich.push({ type: "text", text: { content: codeText.slice(pos, pos + 1800) } });
        }
        blocks.push({
          type: "code",
          code: { language: codeLang, rich_text: rich },
        });
        inCode = false;
      }
      continue;
    }

    if (inCode) {
      codeLines.push(line);
      continue;
    }

    if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
      tableRows.push(trimmed);
      continue;
    } else if (tableRows.length) {
      flushTable(blocks, tableRows);
      tableRows = [];
    }

    if (!trimmed) continue;

    if (/^---+$/.test(trimmed)) {
      blocks.push({ type: "divider", divider: {} });
      continue;
    }

    if (trimmed.startsWith("# ")) {
      const h1 = trimmed.slice(2).trim();
      if (!title) {
        title = h1;
        continue; // 문서 첫 H1은 페이지 제목으로 사용
      }
      blocks.push({ type: "heading_1", heading_1: { rich_text: parseRichText(h1) } });
      continue;
    }

    if (trimmed.startsWith("## ")) {
      blocks.push({
        type: "heading_2",
        heading_2: { rich_text: parseRichText(trimmed.slice(3).trim()) },
      });
      continue;
    }

    if (trimmed.startsWith("### ")) {
      blocks.push({
        type: "heading_3",
        heading_3: { rich_text: parseRichText(trimmed.slice(4).trim()) },
      });
      continue;
    }

    const todoMatch = trimmed.match(/^-\s+\[([ xX])\]\s+(.+)$/);
    if (todoMatch) {
      blocks.push({
        type: "to_do",
        to_do: {
          checked: todoMatch[1].toLowerCase() === "x",
          rich_text: parseRichText(todoMatch[2]),
        },
      });
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      blocks.push({
        type: "bulleted_list_item",
        bulleted_list_item: { rich_text: parseRichText(trimmed.replace(/^[-*]\s+/, "")) },
      });
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      blocks.push({
        type: "numbered_list_item",
        numbered_list_item: { rich_text: parseRichText(trimmed.replace(/^\d+\.\s+/, "")) },
      });
      continue;
    }

    if (trimmed.startsWith("> ")) {
      blocks.push({
        type: "quote",
        quote: { rich_text: parseRichText(trimmed.slice(2).trim()) },
      });
      continue;
    }

    blocks.push({
      type: "paragraph",
      paragraph: { rich_text: parseRichText(trimmed) },
    });
  }

  if (tableRows.length) {
    flushTable(blocks, tableRows);
  }

  return { title, blocks };
}

async function listPages(apiKey) {
  const res = await notionRequest(apiKey, "/search", {
    method: "POST",
    body: {
      filter: { property: "object", value: "page" },
      sort: { direction: "descending", timestamp: "last_edited_time" },
      page_size: 25,
    },
  });

  if (!res.results?.length) {
    console.log("연결된 Notion 페이지가 없습니다. Notion 페이지 우측 상단 ··· > Connections에서 봇을 추가해 주세요.");
    return;
  }

  for (const page of res.results) {
    const title = extractPageTitle(page);
    const parentType = page.parent?.type || "unknown";
    console.log(`${page.id} | [${parentType}] ${title} | ${page.url}`);
  }
}

async function archiveSameTitleChild(apiKey, parentId, title) {
  const children = await notionRequest(apiKey, `/blocks/${parentId}/children?page_size=100`);
  for (const child of children.results || []) {
    if (child.type === "child_page" && child.child_page?.title === title) {
      await notionRequest(apiKey, `/pages/${child.id}`, {
        method: "PATCH",
        body: { archived: true },
      });
      console.log(`[i] 기존 동명 페이지 아카이브 완료: ${title} (${child.id})`);
    }
  }
}

async function uploadMarkdown(apiKey, parentArg, mdPath) {
  const parentId = normalizePageId(parentArg);
  const absPath = path.resolve(process.cwd(), mdPath);
  if (!fs.existsSync(absPath)) {
    throw new Error(`파일을 찾을 수 없습니다: ${absPath}`);
  }

  const raw = fs.readFileSync(absPath, "utf8");
  const { title: parsedTitle, blocks } = markdownToBlocks(raw);
  const title = parsedTitle || path.basename(absPath, path.extname(absPath));

  await archiveSameTitleChild(apiKey, parentId, title);

  const firstChunk = blocks.slice(0, 100);
  const created = await notionRequest(apiKey, "/pages", {
    method: "POST",
    body: {
      parent: { page_id: parentId },
      properties: {
        title: {
          title: [{ type: "text", text: { content: title } }],
        },
      },
      children: firstChunk,
    },
  });

  for (let i = 100; i < blocks.length; i += 100) {
    await notionRequest(apiKey, `/blocks/${created.id}/children`, {
      method: "PATCH",
      body: { children: blocks.slice(i, i + 100) },
    });
  }

  console.log(`[OK] 업로드 완료: "${title}"`);
  console.log(`     Page ID: ${created.id}`);
  console.log(`     URL: ${created.url}`);
}

async function main() {
  const apiKey = loadNotionKey();
  if (!apiKey) {
    console.error("오류: NOTION_API_KEY가 .env 또는 환경변수에 설정되어 있지 않습니다.");
    process.exit(1);
  }

  const [cmd, arg1, arg2] = process.argv.slice(2);
  if (cmd === "--list") {
    await listPages(apiKey);
  } else if (cmd === "--upload" && arg1 && arg2) {
    await uploadMarkdown(apiKey, arg1, arg2);
  } else {
    console.log("사용법:");
    console.log("  node scripts/notion-docs.mjs --list");
    console.log("  node scripts/notion-docs.mjs --upload <PARENT_PAGE_ID_OR_URL> <MARKDOWN_FILE>");
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
