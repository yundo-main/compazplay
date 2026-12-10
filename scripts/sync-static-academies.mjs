#!/usr/bin/env node
/**
 * Syncs static SLG academies (`apps/git`, `apps/sw`, `apps/data`, `apps/python`, `apps/docker`) into
 * `apps/portal/public/{git,sw,data,python,docker}` for unified single-domain hosting
 * (`https://www.compazplay.com/{git,sw,data,python,docker}`).
 *
 * Source of truth remains `apps/{git,sw,data,python,docker}`; `apps/portal/public/{git,sw,data,python,docker}`
 * is generated automatically on `predev` and `prebuild`.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PORTAL_PUBLIC = path.join(ROOT, "apps/portal/public");

const ACADEMIES = [
  {
    slug: "git",
    sourceDir: path.join(ROOT, "apps/git"),
    subdirs: [
      "01_init_stage",
      "02_history_diff",
      "03_rollback",
      "04_branch_merge",
      "05_github_remote",
      "06_gitlab_ops",
    ],
  },
  {
    slug: "sw",
    sourceDir: path.join(ROOT, "apps/sw"),
    subdirs: ["requirements", "dev-methodology", "uml"],
  },
  {
    slug: "data",
    sourceDir: path.join(ROOT, "apps/data"),
    subdirs: [
      "00_intro",
      "01_data_analysis",
      "02_stats_cleaning",
      "03_hypothesis",
      "04_regression",
      "05_dashboard",
    ],
  },
  {
    slug: "python",
    sourceDir: path.join(ROOT, "apps/python"),
    subdirs: [
      "01_basics",
      "02_collections_control",
      "03_functions_io_modules",
      "04_exceptions_regex",
      "05_oop_classes",
      "06_projects",
    ],
  },
  {
    slug: "docker",
    sourceDir: path.join(ROOT, "apps/docker"),
    subdirs: [
      "01_containers",
      "02_dockerfile",
      "03_layers",
      "04_volumes",
      "05_network",
      "06_compose",
    ],
  },
  {
    slug: "ml",
    sourceDir: path.join(ROOT, "apps/ml"),
    subdirs: [
      "01_ml_foundations",
      "02_features_preprocessing",
      "03_supervised_learning",
      "04_evaluation_tuning",
      "05_neural_networks",
      "06_mlops_deployment",
    ],
  },
  {
    slug: "hyperia",
    sourceDir: path.join(ROOT, "apps/hyperia"),
    subdirs: [
      "01_semantic_html",
      "02_css_layout",
      "03_responsive_tokens",
      "04_dom_events",
      "05_accessibility_a11y",
      "06_web_performance",
    ],
  },
];

const SKIP_NAMES = new Set([
  "package.json",
  "vercel.json",
  ".turbo",
  ".agents",
  ".gitignore",
  "portal-registration",
  "node_modules",
  ".DS_Store",
]);

const TEXT_EXTENSIONS = new Set([".html", ".js", ".css"]);

function rewriteTextForBasePath(content, slug, subdirs) {
  const base = `/${slug}`;
  let out = content;

  // 1. Asset references: "/assets/", "./assets/", "../assets/" -> "/<slug>/assets/"
  out = out.replace(/(["'`])(?:\.\.\/|\.\/|\/)assets\//g, `$1${base}/assets/`);

  // 2. Subdirectory guide links: "/<subdir>/" or "./<subdir>/" -> "/<slug>/<subdir>/"
  for (const subdir of subdirs) {
    const escaped = subdir.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`(["'\`])(?:\\.\\/|\\/)${escaped}\\/`, "g");
    out = out.replace(re, `$1${base}/${subdir}/`);
  }

  // 3. Back-to-academy-map links: href="../index.html", href="./index.html", href="/"
  out = out.replace(/href=(["'])(?:\.\.\/|\.\/)index\.html\1/g, `href=$1${base}$1`);
  out = out.replace(/href=(["'])\/\1/g, `href=$1${base}$1`);

  return out;
}

function copyDirRecursive(srcDir, destDir, slug, subdirs) {
  fs.mkdirSync(destDir, { recursive: true });
  const entries = fs.readdirSync(srcDir, { withFileTypes: true });
  let fileCount = 0;

  for (const entry of entries) {
    if (SKIP_NAMES.has(entry.name)) continue;
    if (entry.name.endsWith(".md")) continue;

    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);

    if (entry.isDirectory()) {
      fileCount += copyDirRecursive(srcPath, destPath, slug, subdirs);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (TEXT_EXTENSIONS.has(ext)) {
        const raw = fs.readFileSync(srcPath, "utf8");
        const rewritten = rewriteTextForBasePath(raw, slug, subdirs);
        fs.writeFileSync(destPath, rewritten, "utf8");
      } else {
        fs.copyFileSync(srcPath, destPath);
      }
      fileCount += 1;
    }
  }

  return fileCount;
}

function main() {
  let totalFiles = 0;
  for (const academy of ACADEMIES) {
    if (!fs.existsSync(academy.sourceDir)) {
      console.warn(`[sync-static-academies] Skipping missing source: ${academy.sourceDir}`);
      continue;
    }
    const targetDir = path.join(PORTAL_PUBLIC, academy.slug);
    fs.rmSync(targetDir, { recursive: true, force: true });
    const count = copyDirRecursive(academy.sourceDir, targetDir, academy.slug, academy.subdirs);
    totalFiles += count;
    console.log(`[sync-static-academies] Synced /${academy.slug} (${count} files)`);
  }
  console.log(`[sync-static-academies] Done (${totalFiles} files total).`);
}

main();
