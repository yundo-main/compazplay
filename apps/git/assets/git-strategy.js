/**
 * compazplay 북극 Git 보관소 (git.compazplay.com)
 * 전략 시뮬레이션 대화형 버전 관리 교육 통합 엔진 (SPEC-006)
 * - 6대 거점 100dvh 전략판 + 17개 무경계 조우(Wave) 상태머신
 * - quiz / decision / debug / build 4모드 인라인 실행 & 3단계 힌트
 */

import {
  DEEP_GUIDES,
  MENTORS,
  TACTICS_CODEX,
  TERRITORIES,
  getRankInfo,
} from "./git-campaign-data.js";
import {
  ALL_ENCOUNTERS,
  ENCOUNTER_MODE_LABELS,
  TERRITORY_ENCOUNTERS,
  TOTAL_ENCOUNTER_COUNT,
} from "./git-encounters-data.js";
import {
  getDeterministicChoiceOrder,
  gradeTierCSubmission,
  mapEncounterDeltaToSlg,
} from "./git-tier-c-grader.js";

const STORAGE_KEY = "compaz_git_slg_v1";
const RESOURCE_KEYS = ["history", "safety", "branching", "collab"];
const RESOURCE_LABELS = {
  history: "이력",
  safety: "안정성",
  branching: "분기력",
  collab: "협업",
};

const DEFAULT_STATE = {
  resources: { history: 60, safety: 60, branching: 60, collab: 65 },
  xp: 0,
  conquered: [],
  activeTerritoryId: "01_init_stage",
  waveIndex: 0,
  stepIndex: 0,
  awaitingNextAfterChoice: null,
  encounterProgress: {},
  territoryWaveResume: {},
  history: [],
  dialogueVisible: true,
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_STATE),
      ...parsed,
      resources: {
        ...DEFAULT_STATE.resources,
        ...(parsed.resources || {}),
      },
      conquered: Array.isArray(parsed.conquered) ? parsed.conquered : [],
      encounterProgress:
        parsed.encounterProgress && typeof parsed.encounterProgress === "object"
          ? parsed.encounterProgress
          : {},
      territoryWaveResume:
        parsed.territoryWaveResume && typeof parsed.territoryWaveResume === "object"
          ? parsed.territoryWaveResume
          : {},
      history: Array.isArray(parsed.history) ? parsed.history : [],
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

function saveState(nextState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
  } catch {
    // ignore storage errors
  }
}

function clamp(val, min = 10, max = 100) {
  return Math.max(min, Math.min(max, val));
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatDialogueHtml(raw) {
  const safe = escapeHtml(raw)
    .replace(/&lt;hl&gt;(.*?)&lt;\/hl&gt;/g, '<span class="hl">$1</span>')
    .replace(/`([^`]+)`/g, '<code class="inline-cmd">$1</code>');
  return safe;
}

let state = loadState();
let rightTab = "territories";
let toastTimer = null;

// Transient encounter UI state (not persisted)
let hintOpen = false;
let hintLevel = 1;
let quizWrongFeedback = null;
let quizPassedFeedback = null;
let codeGradeState = null;
let currentCodeDraft = null;
let lastPreChoiceSnapshot = null;

const el = {
  mapRoutes: document.getElementById("mapRoutes"),
  mapMarkers: document.getElementById("mapMarkers"),
  commanderRank: document.getElementById("commanderRank"),
  commanderLevel: document.getElementById("commanderLevel"),
  xpValue: document.getElementById("xpValue"),
  conqueredValue: document.getElementById("conqueredValue"),
  encounterValue: document.getElementById("encounterValue"),
  tacticalBody: document.getElementById("tacticalBody"),
  tacticalTabs: document.querySelectorAll(".tactical-tab"),
  dialogueLayer: document.getElementById("dialogueLayer"),
  mentorPortrait: document.getElementById("mentorPortrait"),
  speakerName: document.getElementById("speakerName"),
  speakerRole: document.getElementById("speakerRole"),
  territoryCrumb: document.getElementById("territoryCrumb"),
  hintToggleBtn: document.getElementById("hintToggleBtn"),
  guideShortcut: document.getElementById("guideShortcut"),
  waveStrip: document.getElementById("waveStrip"),
  hintDrawer: document.getElementById("hintDrawer"),
  dialogueScrollBody: document.getElementById("dialogueScrollBody"),
  dialogueText: document.getElementById("dialogueText"),
  outcomeStrip: document.getElementById("outcomeStrip"),
  choiceList: document.getElementById("choiceList"),
  dialogueHint: document.getElementById("dialogueHint"),
  dialogueNextBtn: document.getElementById("dialogueNextBtn"),
  toggleDialogueBtn: document.getElementById("toggleDialogueBtn"),
  closeDialogueBtn: document.getElementById("closeDialogueBtn"),
  captureToast: document.getElementById("captureToast"),
  codexCount: document.getElementById("codexCount"),
  modalBackdrop: document.getElementById("slgModalBackdrop"),
  modalTitle: document.getElementById("slgModalTitle"),
  modalBody: document.getElementById("slgModalBody"),
  modalCloseBtn: document.getElementById("slgModalClose"),
};

function getTerritory(id) {
  return TERRITORIES.find((t) => t.id === id) || TERRITORIES[0];
}

function getTerritoryEncounters(territoryId) {
  const list = TERRITORY_ENCOUNTERS[territoryId];
  return Array.isArray(list) && list.length > 0 ? list : null;
}

function getCompletedEncounterCount() {
  return ALL_ENCOUNTERS.filter((enc) => Boolean(state.encounterProgress[enc.id]?.completed)).length;
}

function getTerritoryEncounterStats(territoryId) {
  const list = getTerritoryEncounters(territoryId);
  if (!list) return null;
  const completed = list.filter((enc) => Boolean(state.encounterProgress[enc.id]?.completed)).length;
  return { completed, total: list.length };
}

function getFirstIncompleteWaveIndex(territoryId) {
  const list = getTerritoryEncounters(territoryId);
  if (!list) return 0;
  const idx = list.findIndex((enc) => !state.encounterProgress[enc.id]?.completed);
  return idx === -1 ? 0 : idx;
}

function getCurrentContext() {
  const territory = getTerritory(state.activeTerritoryId);
  const encounters = getTerritoryEncounters(territory.id);
  if (encounters) {
    const safeWaveIdx = Math.max(0, Math.min(state.waveIndex || 0, encounters.length - 1));
    const encounter = encounters[safeWaveIdx];
    const totalSteps = encounter.steps.length;
    const safeStepIdx = Math.max(0, Math.min(state.stepIndex || 0, totalSteps - 1));
    const step = encounter.steps[safeStepIdx];
    return {
      mode: "encounter",
      territory,
      encounters,
      waveIdx: safeWaveIdx,
      encounter,
      stepIdx: safeStepIdx,
      totalSteps,
      step,
    };
  }
  const totalSteps = territory.steps.length;
  const safeStepIdx = Math.max(0, Math.min(state.stepIndex || 0, totalSteps - 1));
  const step = territory.steps[safeStepIdx];
  return {
    mode: "legacy",
    territory,
    encounters: null,
    waveIdx: 0,
    encounter: null,
    stepIdx: safeStepIdx,
    totalSteps,
    step,
  };
}

function resetTransientEncounterUi() {
  hintOpen = false;
  hintLevel = 1;
  quizWrongFeedback = null;
  quizPassedFeedback = null;
  codeGradeState = null;
  currentCodeDraft = null;
  clearResourceSignals();
}

function getNextUnconqueredTerritory() {
  return TERRITORIES.find((t) => !state.conquered.includes(t.id)) || TERRITORIES[0];
}

function showToast(message) {
  el.captureToast.textContent = message;
  el.captureToast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.captureToast.classList.remove("show");
  }, 3400);
}

function flashResourceDeltas(delta) {
  if (!delta) return;
  for (const key of RESOURCE_KEYS) {
    const val = delta[key] || 0;
    if (val === 0) continue;
    const chip = document.querySelector(`.res-chip[data-res="${key}"]`);
    if (!chip) continue;
    const badge = document.createElement("span");
    badge.className = `res-delta ${val > 0 ? "pos" : "neg"}`;
    badge.textContent = `${val > 0 ? "+" : ""}${val}`;
    chip.appendChild(badge);
    setTimeout(() => badge.remove(), 1550);
  }
}

function clearResourceSignals() {
  document.querySelectorAll(".res-chip").forEach((chip) => {
    chip.classList.remove("signal-up", "signal-down");
    const sig = chip.querySelector(".res-signal-arrow");
    if (sig) sig.remove();
  });
}

function previewResourceSignals(delta) {
  clearResourceSignals();
  if (!delta) return;
  for (const key of RESOURCE_KEYS) {
    const val = delta[key] || 0;
    if (val === 0) continue;
    const chip = document.querySelector(`.res-chip[data-res="${key}"]`);
    if (!chip) continue;
    const isUp = val > 0;
    chip.classList.add(isUp ? "signal-up" : "signal-down");
    const valEl = chip.querySelector(".res-val");
    if (valEl) {
      const arrow = document.createElement("span");
      arrow.className = `res-signal-arrow ${isUp ? "up" : "down"}`;
      arrow.textContent = Math.abs(val) >= 12 ? (isUp ? " ▲▲" : " ▼▼") : (isUp ? " ▲" : " ▼");
      valEl.appendChild(arrow);
    }
  }
}

function formatOrderImpactSignals(delta) {
  if (!delta) return "";
  return Object.entries(delta)
    .filter(([, v]) => v !== 0)
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
    .slice(0, 2)
    .map(([k, v]) => {
      const label = RESOURCE_LABELS[k] || k;
      const arrows = Math.abs(v) >= 12 ? (v > 0 ? "▲▲" : "▼▼") : (v > 0 ? "▲" : "▼");
      return `<span class="order-sig ${v > 0 ? "up" : "down"}">${escapeHtml(label)} ${arrows}</span>`;
    })
    .join("");
}

function renderHud() {
  const rank = getRankInfo(state.xp, state.conquered.length);
  el.commanderRank.textContent = rank.title;
  el.commanderLevel.textContent = `Lv.${rank.level} · 지구 · 북극 (공통 기초)`;
  el.xpValue.textContent = String(state.xp);
  el.conqueredValue.textContent = `${state.conquered.length}/${TERRITORIES.length}`;
  if (el.encounterValue) {
    el.encounterValue.textContent = `${getCompletedEncounterCount()}/${TOTAL_ENCOUNTER_COUNT}`;
  }

  for (const key of RESOURCE_KEYS) {
    const val = state.resources[key];
    const chip = document.querySelector(`.res-chip[data-res="${key}"]`);
    if (!chip) continue;
    const valEl = chip.querySelector(".res-val");
    const fillEl = chip.querySelector(".res-fill");
    if (valEl) valEl.textContent = `${val}/100`;
    if (fillEl) fillEl.style.width = `${val}%`;
  }

  const unlockedCount = TACTICS_CODEX.filter((t) => state.conquered.includes(t.territoryId)).length;
  el.codexCount.textContent = `${unlockedCount}/${TACTICS_CODEX.length}`;
  el.toggleDialogueBtn.textContent = state.dialogueVisible ? "지도 크게 보기" : "브리핑 열기";
}

function renderMap() {
  const edges = [
    ["01_init_stage", "02_history_diff"],
    ["02_history_diff", "03_rollback"],
    ["02_history_diff", "04_branch_merge"],
    ["03_rollback", "04_branch_merge"],
    ["04_branch_merge", "05_github_remote"],
    ["03_rollback", "06_gitlab_ops"],
    ["05_github_remote", "06_gitlab_ops"],
  ];

  el.mapRoutes.innerHTML = edges
    .map(([aId, bId]) => {
      const a = getTerritory(aId);
      const b = getTerritory(bId);
      const bothConquered =
        state.conquered.includes(a.id) && state.conquered.includes(b.id);
      const cls = bothConquered ? "route-line conquered" : "route-line";
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2 - 2.5;
      return `<path class="${cls}" d="M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}" />`;
    })
    .join("");

  el.mapMarkers.innerHTML = "";
  for (const t of TERRITORIES) {
    const isConquered = state.conquered.includes(t.id);
    const isActive = state.activeTerritoryId === t.id;
    const stats = getTerritoryEncounterStats(t.id);
    const mentor = MENTORS[t.mentorId] || MENTORS.branca;
    const statusClass = isConquered
      ? "conquered"
      : isActive || (stats && stats.completed > 0)
      ? "active"
      : "pending";
    const statusLabel = isConquered
      ? "점령"
      : stats
      ? `${stats.completed}/${stats.total}`
      : isActive
      ? "기록 중"
      : `0${t.order}`;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `territory-node ${statusClass}${isActive ? " active" : ""}`;
    btn.dataset.territory = t.id;
    btn.dataset.territoryId = t.id;
    btn.style.left = `${t.x}%`;
    btn.style.top = `${t.y}%`;
    btn.setAttribute("aria-label", `${t.name} (${t.subtitle}) 열기`);
    btn.innerHTML = `
      <span class="territory-tile">
        <span class="territory-crest">
          <img src="${mentor.portrait}" alt="${escapeHtml(mentor.name)}" />
        </span>
      </span>
      <span class="territory-banner">
        <span class="territory-name">${escapeHtml(t.name)}</span>
        <span class="territory-status ${statusClass}">${statusLabel}</span>
      </span>
    `;
    btn.addEventListener("click", () => selectTerritory(t.id, true));
    el.mapMarkers.appendChild(btn);
  }
}

function renderTacticalPanel() {
  el.tacticalTabs.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === rightTab);
  });

  if (rightTab === "territories") {
    el.tacticalBody.innerHTML = TERRITORIES.map((t) => {
      const conquered = state.conquered.includes(t.id);
      const active = state.activeTerritoryId === t.id;
      const stats = getTerritoryEncounterStats(t.id);
      let badgeText = conquered ? "점령" : active ? "진행" : "대기";
      if (stats) {
        if (conquered || stats.completed >= stats.total) {
          badgeText = `${stats.total}/${stats.total} 완료`;
        } else if (stats.completed > 0) {
          badgeText = `${stats.completed}/${stats.total} 진행 중`;
        } else if (active) {
          badgeText = `0/${stats.total} 진행`;
        } else {
          badgeText = `${stats.total}턴 대기`;
        }
      }

      return `
        <button
          type="button"
          class="tactical-item${conquered ? " conquered" : ""}${active ? " active" : ""}"
          data-tid="${t.id}"
          data-territory="${t.id}"
          data-territory-id="${t.id}"
        >
          <span class="tactical-item-left">
            <span class="tactical-dot"></span>
            <span>
              <div class="tactical-item-title">${escapeHtml(t.name)}</div>
              <div class="tactical-item-sub">${escapeHtml(t.shortName)} · ${escapeHtml(t.coords)}</div>
            </span>
          </span>
          <span class="tactical-badge">${escapeHtml(badgeText)}</span>
        </button>
      `;
    }).join("");

    el.tacticalBody.querySelectorAll("[data-tid]").forEach((node) => {
      node.addEventListener("click", () => selectTerritory(node.dataset.tid, true));
    });
  } else {
    el.tacticalBody.innerHTML = `
      <a class="tactical-item" href="https://www.compazplay.com">
        <span class="tactical-item-left">
          <span class="tactical-dot"></span>
          <span>
            <div class="tactical-item-title">컴파즈 포털</div>
            <div class="tactical-item-sub">컴파즈 성해 · 세계 지도</div>
          </span>
        </span>
        <span class="tactical-badge">메인</span>
      </a>
      <a class="tactical-item" href="https://ping9.compazplay.com/" target="_blank" rel="noopener noreferrer">
        <span class="tactical-item-left">
          <span class="tactical-dot"></span>
          <span>
            <div class="tactical-item-title">남극 Ping9 기지</div>
            <div class="tactical-item-sub">네트워크 패킷 시뮬레이터</div>
          </span>
        </span>
        <span class="tactical-badge">이동</span>
      </a>
      <a class="tactical-item" href="https://linux.compazplay.com/" target="_blank" rel="noopener noreferrer">
        <span class="tactical-item-left">
          <span class="tactical-dot"></span>
          <span>
            <div class="tactical-item-title">쉘리아 리눅스</div>
            <div class="tactical-item-sub">가상 터미널 실습 랩</div>
          </span>
        </span>
        <span class="tactical-badge">이동</span>
      </a>
      <a class="tactical-item" href="/sw">
        <span class="tactical-item-left">
          <span class="tactical-dot"></span>
          <span>
            <div class="tactical-item-title">청사진 군도 · SW 공학</div>
            <div class="tactical-item-sub">요구사항 · SDLC · UML</div>
          </span>
        </span>
        <span class="tactical-badge">이동</span>
      </a>
      <a class="tactical-item" href="/data">
        <span class="tactical-item-left">
          <span class="tactical-dot"></span>
          <span>
            <div class="tactical-item-title">메트리카 평원 · DATA</div>
            <div class="tactical-item-sub">EDA · 통계 · 회귀 · 대시보드</div>
          </span>
        </span>
        <span class="tactical-badge">이동</span>
      </a>
      ${DEEP_GUIDES.map(
        (g) => `
        <a class="tactical-item conquered" href="${chapterResourceOverrides.get(g.id) || g.href}" target="_blank" rel="noopener noreferrer">
          <span class="tactical-item-left">
            <span class="tactical-dot"></span>
            <span>
              <div class="tactical-item-title">${escapeHtml(g.title)}</div>
              <div class="tactical-item-sub">전법 두루마리 · ${escapeHtml(g.badge)}</div>
            </span>
          </span>
          <span class="tactical-badge">참고 ↗</span>
        </a>
      `
      ).join("")}
    `;
  }
}

const chapterResourceOverrides = new Map();

function isSafeResourceUrl(url) {
  return typeof url === "string" && /^(https?:\/\/|\.?\/)/i.test(url.trim());
}

function renderHintDrawer(encounter) {
  if (!el.hintToggleBtn || !el.hintDrawer) return;
  const hints = Array.isArray(encounter?.hints) ? encounter.hints : [];
  if (hints.length === 0) {
    el.hintToggleBtn.hidden = true;
    el.hintDrawer.hidden = true;
    el.hintDrawer.innerHTML = "";
    return;
  }

  el.hintToggleBtn.hidden = false;
  el.hintToggleBtn.classList.toggle("active", hintOpen);
  el.hintToggleBtn.textContent = hintOpen
    ? `힌트 접기 (${hintLevel}/${hints.length})`
    : `힌트 (${hints.length}단계)`;

  if (!hintOpen) {
    el.hintDrawer.hidden = true;
    el.hintDrawer.innerHTML = "";
    return;
  }

  const visibleHints = hints.slice(0, hintLevel);
  const hasMore = hintLevel < hints.length;

  el.hintDrawer.hidden = false;
  el.hintDrawer.innerHTML = `
    <div class="hint-drawer-head">
      <span class="hint-drawer-title">전술 힌트 · ${hintLevel}/${hints.length}단계 공개</span>
      <div class="hint-drawer-actions">
        ${
          hasMore
            ? `<button type="button" class="hint-more-btn" id="hintRevealNextBtn">+ ${hintLevel + 1}단계 힌트 펼치기</button>`
            : `<a class="hint-shelter-link" href="/shelter?from=git">더 깊은 도움 · 쉘터 지원 ↗</a>`
        }
      </div>
    </div>
    <ol class="hint-list">
      ${visibleHints
        .map(
          (text, idx) => `
          <li class="hint-item">
            <span class="hint-stage-badge">${idx + 1}단계</span>
            <span>${formatDialogueHtml(text.replace(/^\d+단계\s*힌트:\s*/, ""))}</span>
          </li>
        `
        )
        .join("")}
    </ol>
  `;

  const nextBtn = document.getElementById("hintRevealNextBtn");
  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      hintLevel = Math.min(hints.length, hintLevel + 1);
      renderHintDrawer(encounter);
    });
  }
}

function renderWaveStrip(ctx) {
  if (!el.waveStrip) return;
  if (ctx.mode !== "encounter" || !ctx.encounters) {
    el.waveStrip.hidden = true;
    el.waveStrip.innerHTML = "";
    return;
  }

  const { encounters, waveIdx, encounter } = ctx;
  const firstIncomplete = encounters.findIndex((e) => !state.encounterProgress[e.id]?.completed);
  const maxUnlocked = firstIncomplete === -1 ? encounters.length - 1 : firstIncomplete;
  const modeLabel = ENCOUNTER_MODE_LABELS[encounter.mode] || encounter.mode;

  const dotsHtml = encounters
    .map((enc, idx) => {
      const done = Boolean(state.encounterProgress[enc.id]?.completed);
      const isCurrent = idx === waveIdx;
      const unlocked = done || idx <= maxUnlocked;
      const cls = [
        "wave-dot",
        done ? "done" : "",
        isCurrent ? "current" : "",
        enc.checkpoint ? "checkpoint" : "",
      ]
        .filter(Boolean)
        .join(" ");
      const title = `${idx + 1}턴 · ${enc.title}${enc.checkpoint ? " (중간 교두보)" : ""}`;
      return `<button type="button" class="${cls}" data-wave-idx="${idx}" ${
        unlocked ? "" : "disabled"
      } title="${escapeHtml(title)}" aria-label="${escapeHtml(title)}">${
        done ? "✓" : idx + 1
      }</button>`;
    })
    .join("");

  const chapterBadgeHtml = encounter.chapter
    ? `<span class="wave-chapter-badge">${escapeHtml(encounter.chapter)}</span>`
    : "";

  const checkpointBadgeHtml = encounter.checkpoint
    ? `<span class="wave-checkpoint-badge">⚑ 교두보 체크포인트 (${waveIdx + 1}/${encounters.length})</span>`
    : "";

  el.waveStrip.hidden = false;
  el.waveStrip.innerHTML = `
    <div class="wave-strip-left">
      <span class="wave-dots" role="group" aria-label="거점 공략 턴 진행">${dotsHtml}</span>
      <span class="wave-turn-label">턴 ${waveIdx + 1}/${encounters.length} · <b>${escapeHtml(modeLabel)}</b></span>
      ${chapterBadgeHtml}
      ${checkpointBadgeHtml}
    </div>
    <div class="wave-encounter-title" title="${escapeHtml(encounter.title)}">${escapeHtml(encounter.title)}</div>
  `;

  el.waveStrip.querySelectorAll("[data-wave-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetIdx = Number(btn.dataset.waveIdx);
      if (Number.isNaN(targetIdx) || targetIdx === waveIdx) return;
      state.waveIndex = targetIdx;
      state.stepIndex = 0;
      state.awaitingNextAfterChoice = null;
      resetTransientEncounterUi();
      saveState(state);
      renderAll();
    });
  });
}

function updateSpeakerHeader(mentorId, territory, crumbText) {
  const mentor = MENTORS[mentorId] || MENTORS.branca;
  if (el.mentorPortrait.dataset.mentor !== mentor.id) {
    el.mentorPortrait.dataset.mentor = mentor.id;
    el.mentorPortrait.src = mentor.portrait;
    el.mentorPortrait.alt = `${mentor.name} (${mentor.title})`;
    el.mentorPortrait.style.animation = "none";
    void el.mentorPortrait.offsetWidth;
    el.mentorPortrait.style.animation = "";
  }
  el.speakerName.textContent = mentor.name;
  el.speakerRole.textContent = mentor.title;
  el.territoryCrumb.textContent = crumbText;
  el.guideShortcut.href = chapterResourceOverrides.get(territory.id) || territory.guideUrl;
}

function getAdvanceButtonLabel(ctx) {
  if (ctx.mode === "encounter") {
    const isLastStep = ctx.stepIdx >= ctx.totalSteps - 1;
    const isLastWave = ctx.waveIdx >= ctx.encounters.length - 1;
    if (!isLastStep) return "다음 단계 ▸";
    if (!isLastWave) {
      return ctx.encounter.checkpoint ? "교두보 확보 · 후반전 출정 ▸" : "다음 턴 ▸";
    }
    return state.conquered.includes(ctx.territory.id)
      ? "다음 거점으로 출정 ▸"
      : `${ctx.territory.name} 거점 점령 완료 ⚑`;
  }
  const isLastStep = ctx.stepIdx >= ctx.totalSteps - 1;
  return isLastStep
    ? state.conquered.includes(ctx.territory.id)
      ? "다음 거점으로 출정 ▸"
      : `${ctx.territory.name} 점령 완료 ⚑`
    : "다음 보고 듣기 ▸";
}

function renderDialogue() {
  el.dialogueLayer.classList.toggle("hidden", !state.dialogueVisible);

  const ctx = getCurrentContext();
  const { territory, step, stepIdx, totalSteps } = ctx;
  const afterChoice = state.awaitingNextAfterChoice;

  renderWaveStrip(ctx);
  renderHintDrawer(ctx.encounter);

  const speakingMentorId = afterChoice
    ? afterChoice.responseMentorId || afterChoice.responseSpeakerId || step.speakerId || step.mentorId || territory.mentorId
    : step.speakerId || step.mentorId || territory.mentorId;

  const crumbText =
    ctx.mode === "encounter"
      ? `${territory.name} · 턴 ${ctx.waveIdx + 1}/${ctx.encounters.length} (${stepIdx + 1}/${totalSteps})`
      : `${territory.name} · ${stepIdx + 1}/${totalSteps}`;

  updateSpeakerHeader(speakingMentorId, territory, crumbText);

  // 1) After decision choice feedback state
  if (afterChoice) {
    el.dialogueText.innerHTML = formatDialogueHtml(afterChoice.response);
    el.choiceList.innerHTML = "";
    el.outcomeStrip.hidden = false;

    const gradeText =
      afterChoice.quality === "best"
        ? "최적 전략"
        : afterChoice.quality === "partial"
        ? "절충 선택"
        : "이력 위험";

    const slgDelta = mapEncounterDeltaToSlg(afterChoice.delta);
    const deltasHtml = Object.entries(slgDelta)
      .filter(([, v]) => v !== 0)
      .map(
        ([k, v]) =>
          `<span class="delta-pill ${v > 0 ? "pos" : "neg"}">${RESOURCE_LABELS[k] || k} ${v > 0 ? "+" : ""}${v}</span>`
      )
      .join("");

    const retryBtnHtml =
      afterChoice.quality !== "best"
        ? `<button type="button" class="delta-pill retry-pill-btn" data-retry-decision="1">↺ 다시 판단하기</button>`
        : "";

    el.outcomeStrip.innerHTML = `
      <span class="outcome-grade ${afterChoice.quality}">${gradeText}</span>
      <span class="delta-pill">${escapeHtml(afterChoice.tag || "작전 결정")}</span>
      <span class="delta-pill pos">명성 +${afterChoice.xp || 0}</span>
      ${deltasHtml}
      ${retryBtnHtml}
    `;
    const retryBtn = el.outcomeStrip.querySelector("[data-retry-decision]");
    if (retryBtn) retryBtn.addEventListener("click", retryCurrentDecision);

    const isFinalCapture =
      ctx.mode === "encounter"
        ? stepIdx >= totalSteps - 1 && ctx.waveIdx >= ctx.encounters.length - 1
        : stepIdx >= totalSteps - 1;

    el.dialogueNextBtn.hidden = false;
    el.dialogueNextBtn.classList.toggle("capture", isFinalCapture);
    el.dialogueNextBtn.textContent = getAdvanceButtonLabel(ctx);
    el.dialogueHint.textContent = "Enter 또는 버튼 클릭으로 계속 진행합니다.";
    return;
  }

  // 2) Step type: dialogue
  if (step.type === "dialogue") {
    el.outcomeStrip.hidden = true;
    el.outcomeStrip.innerHTML = "";
    el.dialogueText.innerHTML = formatDialogueHtml(step.text);
    el.choiceList.innerHTML = "";
    el.dialogueNextBtn.hidden = false;
    el.dialogueNextBtn.classList.remove("capture");
    el.dialogueNextBtn.textContent = "계속 ▸";
    el.dialogueHint.textContent = "대사 클릭 또는 Space/Enter로 다음 브리핑을 봅니다.";
    return;
  }

  // 3) Step type: quiz (encounter mode)
  if (step.type === "quiz") {
    clearResourceSignals();
    el.dialogueText.innerHTML = formatDialogueHtml(step.prompt);

    if (quizPassedFeedback) {
      el.outcomeStrip.hidden = false;
      el.outcomeStrip.innerHTML = `
        <span class="outcome-grade best">정찰 완료</span>
        ${quizPassedFeedback.xp > 0 ? `<span class="delta-pill pos">명성 +${quizPassedFeedback.xp}</span>` : ""}
        <span class="outcome-feedback-text">${formatDialogueHtml(quizPassedFeedback.response)}</span>
      `;
      const isFinalCapture =
        ctx.mode === "encounter" &&
        stepIdx >= totalSteps - 1 &&
        ctx.waveIdx >= ctx.encounters.length - 1;
      el.dialogueNextBtn.hidden = false;
      el.dialogueNextBtn.classList.toggle("capture", isFinalCapture);
      el.dialogueNextBtn.textContent = getAdvanceButtonLabel(ctx);
      el.dialogueHint.textContent = "정답을 확인했습니다. Enter 또는 버튼으로 계속 진행하세요.";
    } else if (quizWrongFeedback) {
      el.outcomeStrip.hidden = false;
      el.outcomeStrip.innerHTML = `
        <span class="outcome-grade risky">재확인 필요</span>
        <span class="outcome-feedback-text">${formatDialogueHtml(quizWrongFeedback.response)}</span>
      `;
      el.dialogueNextBtn.hidden = true;
      el.dialogueHint.textContent = "멘토 조언을 참고해 다른 선택지를 골라 다시 시도하세요. (1~4)";
    } else {
      el.outcomeStrip.hidden = true;
      el.outcomeStrip.innerHTML = "";
      el.dialogueNextBtn.hidden = true;
      el.dialogueHint.textContent = "정답을 선택하거나 숫자 키(1~4)로 정찰 결과를 보고하세요.";
    }

    const seed = `${ctx.encounter?.id || territory.id}:${step.step || stepIdx}`;
    const orderedIndices = getDeterministicChoiceOrder(seed, step.choices.length);

    el.choiceList.innerHTML = orderedIndices
      .map((origIdx, displayIdx) => {
        const c = step.choices[origIdx];
        const isPassedChoice = quizPassedFeedback && quizPassedFeedback.choiceIdx === origIdx;
        const isWrongChoice = quizWrongFeedback && quizWrongFeedback.choiceIdx === origIdx;
        const stateCls = isPassedChoice ? " quiz-correct" : isWrongChoice ? " quiz-wrong" : "";
        return `
          <button type="button" class="choice-btn${stateCls}" data-quiz-idx="${origIdx}" ${
            quizPassedFeedback ? "disabled" : ""
          }>
            <span class="choice-left">
              <span class="choice-num">${displayIdx + 1}</span>
              <span class="choice-label">${formatDialogueHtml(c.label)}</span>
            </span>
            ${
              isPassedChoice
                ? `<span class="choice-tag correct-tag">✓ 정답</span>`
                : isWrongChoice
                ? `<span class="choice-tag wrong-tag">↺ 재시도</span>`
                : ""
            }
          </button>
        `;
      })
      .join("");

    if (!quizPassedFeedback) {
      el.choiceList.querySelectorAll("[data-quiz-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          chooseQuizOption(Number(btn.dataset.quizIdx));
        });
      });
    }
    return;
  }

  // 4) Step type: decision (both encounter & legacy)
  if (step.type === "decision") {
    clearResourceSignals();
    el.outcomeStrip.hidden = true;
    el.outcomeStrip.innerHTML = "";
    el.dialogueText.innerHTML = formatDialogueHtml(step.prompt);
    el.dialogueNextBtn.hidden = true;
    el.dialogueHint.textContent = "전술 작전 카드를 선택하거나 숫자 키(1~3)로 작전을 하달하세요.";

    const advisorsHtml =
      Array.isArray(step.advisors) && step.advisors.length > 0
        ? `<div class="advisor-debate">
            ${step.advisors
              .map((adv) => {
                const m = MENTORS[adv.mentorId] || MENTORS.branca;
                return `
                  <div class="advisor-quote">
                    <img class="advisor-mini-avatar" src="${escapeHtml(m.portrait)}" alt="${escapeHtml(m.name)}" />
                    <div class="advisor-quote-body">
                      <span class="advisor-quote-name">${escapeHtml(m.name)}:</span>
                      <span class="advisor-quote-text">${escapeHtml(adv.text)}</span>
                    </div>
                  </div>
                `;
              })
              .join("")}
          </div>`
        : "";

    const seed = `${ctx.encounter?.id || territory.id}:${step.step || stepIdx}`;
    const orderedChoiceIndices = getDeterministicChoiceOrder(seed, step.choices.length);

    const cardsHtml = orderedChoiceIndices
      .map((origIdx, displayIdx) => {
        const c = step.choices[origIdx];
        const slgDelta = mapEncounterDeltaToSlg(c.delta);
        const title = c.orderTitle || c.tag || `작전안 ${String.fromCharCode(65 + displayIdx)}`;
        const cmd = c.cmd || "";
        const traits = c.traits || c.tag || "";
        const signalsHtml = formatOrderImpactSignals(slgDelta);
        return `
          <button type="button" class="tactical-order-card" data-choice-idx="${origIdx}" title="${escapeHtml(c.label)}">
            <span class="order-card-head">
              <span class="order-key">${displayIdx + 1}</span>
              <span class="order-title">${escapeHtml(title)}</span>
              <span class="order-stamp" aria-hidden="true">印</span>
            </span>
            ${cmd ? `<code class="order-cmd">${escapeHtml(cmd)}</code>` : ""}
            <span class="order-traits">${escapeHtml(traits)}</span>
            <span class="order-desc">${formatDialogueHtml(c.label)}</span>
            <span class="order-signals">${signalsHtml}</span>
          </button>
        `;
      })
      .join("");

    el.choiceList.innerHTML = `${advisorsHtml}<div class="tactical-order-grid">${cardsHtml}</div>`;

    el.choiceList.querySelectorAll("[data-choice-idx]").forEach((btn) => {
      const idx = Number(btn.dataset.choiceIdx);
      const choiceObj = step.choices[idx];
      const slgDelta = mapEncounterDeltaToSlg(choiceObj?.delta);
      btn.addEventListener("mouseenter", () => previewResourceSignals(slgDelta));
      btn.addEventListener("focus", () => previewResourceSignals(slgDelta));
      btn.addEventListener("mouseleave", clearResourceSignals);
      btn.addEventListener("blur", clearResourceSignals);
      btn.addEventListener("click", () => {
        clearResourceSignals();
        chooseDecisionOption(idx);
      });
    });
    return;
  }

  // 5) Step type: debug / build (inline CLI or File workbench)
  if (step.type === "debug" || step.type === "build") {
    clearResourceSignals();
    const enc = ctx.encounter;
    const savedProgress = enc ? state.encounterProgress[enc.id] : null;
    if (currentCodeDraft === null) {
      currentCodeDraft =
        typeof savedProgress?.lastCode === "string" ? savedProgress.lastCode : step.starterCode || "";
    }

    el.dialogueText.innerHTML = formatDialogueHtml(step.text);

    if (codeGradeState && codeGradeState.passed) {
      el.outcomeStrip.hidden = false;
      el.outcomeStrip.innerHTML = `
        <span class="outcome-grade best">작전 검증 통과</span>
        ${codeGradeState.xp > 0 ? `<span class="delta-pill pos">명성 +${codeGradeState.xp}</span>` : ""}
        <span class="outcome-feedback-text">${formatDialogueHtml(codeGradeState.takeaway || "모든 작전 검증 조건을 충족했습니다.")}</span>
      `;
      const isFinalCapture =
        ctx.mode === "encounter" &&
        stepIdx >= totalSteps - 1 &&
        ctx.waveIdx >= ctx.encounters.length - 1;
      el.dialogueNextBtn.hidden = false;
      el.dialogueNextBtn.classList.toggle("capture", isFinalCapture);
      el.dialogueNextBtn.textContent = getAdvanceButtonLabel(ctx);
      el.dialogueHint.textContent = "검증이 완료되었습니다. 버튼을 눌러 다음 단계로 이동하세요.";
    } else {
      el.outcomeStrip.hidden = true;
      el.outcomeStrip.innerHTML = "";
      el.dialogueNextBtn.hidden = true;
      el.dialogueHint.textContent = "명령/코드를 작성하고 [작전 실행(채점)] 또는 Ctrl/Cmd+Enter를 누르세요.";
    }

    const headerLabel =
      step.inputKind === "file"
        ? `파일 복구 · ${step.fileName || "target-file"}`
        : step.type === "build"
        ? "북극 보관소 CLI · 원정 명령 작성"
        : "북극 보관소 CLI · 현장 복구 패드";

    const calloutHtml = step.callout
      ? `<div class="workbench-callout ${escapeHtml(step.callout.kind || "info")}">
           <span class="callout-icon">${step.callout.kind === "danger" ? "⚠" : step.callout.kind === "warn" ? "!" : "i"}</span>
           <span>${formatDialogueHtml(step.callout.text)}</span>
         </div>`
      : "";

    const resultsHtml = codeGradeState
      ? `<ul class="check-results-list" aria-live="polite">
          ${codeGradeState.results
            .map(
              (r) => `
              <li class="check-result-item ${r.passed ? "pass" : "fail"}">
                <span class="check-icon">${r.passed ? "✓" : "✕"}</span>
                <span>${formatDialogueHtml(r.message)}</span>
              </li>
            `
            )
            .join("")}
        </ul>`
      : "";

    el.choiceList.innerHTML = `
      <div class="encounter-workbench">
        <div class="workbench-head">
          <span class="workbench-file-tag ${step.inputKind === "file" ? "file-kind" : "cli-kind"}">${escapeHtml(headerLabel)}</span>
          <div class="workbench-actions">
            <button type="button" class="wb-reset-btn" id="wbResetBtn">초기화</button>
            <button type="button" class="wb-run-btn" id="wbRunBtn">작전 실행 (채점) ▸</button>
          </div>
        </div>
        ${calloutHtml}
        <textarea
          id="wbCodeInput"
          class="workbench-textarea"
          spellcheck="false"
          autocomplete="off"
          autocorrect="off"
          autocapitalize="off"
          rows="6"
          aria-label="${escapeHtml(headerLabel)}"
        >${escapeHtml(currentCodeDraft)}</textarea>
        ${resultsHtml}
      </div>
    `;

    const textarea = document.getElementById("wbCodeInput");
    const resetBtn = document.getElementById("wbResetBtn");
    const runBtn = document.getElementById("wbRunBtn");

    if (textarea) {
      textarea.addEventListener("input", () => {
        currentCodeDraft = textarea.value;
      });
      textarea.addEventListener("keydown", (ev) => {
        if ((ev.metaKey || ev.ctrlKey) && ev.key === "Enter") {
          ev.preventDefault();
          runCodeCheck();
        }
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        currentCodeDraft = step.starterCode || "";
        codeGradeState = null;
        renderDialogue();
      });
    }

    if (runBtn) {
      runBtn.addEventListener("click", () => {
        runCodeCheck();
      });
    }
  }
}

function selectTerritory(territoryId, openDialogue = true) {
  state.activeTerritoryId = territoryId;
  const encounters = getTerritoryEncounters(territoryId);
  if (encounters) {
    state.waveIndex = getFirstIncompleteWaveIndex(territoryId);
  } else {
    state.waveIndex = 0;
  }
  state.stepIndex = 0;
  state.awaitingNextAfterChoice = null;
  resetTransientEncounterUi();
  if (openDialogue) state.dialogueVisible = true;
  saveState(state);
  renderAll();
}

function retryCurrentDecision() {
  if (!state.awaitingNextAfterChoice) return;
  if (lastPreChoiceSnapshot) {
    state.resources = { ...lastPreChoiceSnapshot.resources };
    state.xp = lastPreChoiceSnapshot.xp;
    state.history = lastPreChoiceSnapshot.history.slice();
    lastPreChoiceSnapshot = null;
  }
  state.awaitingNextAfterChoice = null;
  saveState(state);
  renderAll();
}

function chooseQuizOption(choiceIdx) {
  const ctx = getCurrentContext();
  if (!ctx.step || ctx.step.type !== "quiz") return;
  const choice = ctx.step.choices[choiceIdx];
  if (!choice) return;

  const encId = ctx.encounter?.id;
  if (encId) {
    const prev = state.encounterProgress[encId] || { completed: false, xpEarned: 0, attempts: 0 };
    prev.attempts = (prev.attempts || 0) + 1;
    state.encounterProgress[encId] = prev;
  }

  if (!choice.correct) {
    quizWrongFeedback = { choiceIdx, response: choice.response };
    quizPassedFeedback = null;
    saveState(state);
    renderDialogue();
    return;
  }

  let xpGain = 0;
  if (encId) {
    const prev = state.encounterProgress[encId];
    if (!prev.completed) {
      xpGain = 60;
      state.xp += xpGain;
      prev.xpEarned = (prev.xpEarned || 0) + xpGain;
    }
  } else {
    xpGain = 60;
    state.xp += xpGain;
  }

  quizWrongFeedback = null;
  quizPassedFeedback = { choiceIdx, response: choice.response, xp: xpGain };
  saveState(state);
  renderHud();
  renderDialogue();
}

function chooseDecisionOption(choiceIdx) {
  const ctx = getCurrentContext();
  if (!ctx.step || ctx.step.type !== "decision") return;
  const choice = ctx.step.choices[choiceIdx];
  if (!choice) return;

  lastPreChoiceSnapshot = {
    resources: { ...state.resources },
    xp: state.xp,
    history: state.history.slice(),
  };

  const slgDelta = mapEncounterDeltaToSlg(choice.delta);
  for (const key of RESOURCE_KEYS) {
    state.resources[key] = clamp(state.resources[key] + (slgDelta[key] || 0));
  }
  const xpGain = Number(choice.xp || 0);
  state.xp += xpGain;

  const encId = ctx.encounter?.id;
  if (encId) {
    const prev = state.encounterProgress[encId] || { completed: false, xpEarned: 0, attempts: 0 };
    prev.attempts = (prev.attempts || 0) + 1;
    prev.xpEarned = Math.max(prev.xpEarned || 0, xpGain);
    state.encounterProgress[encId] = prev;
  }

  state.awaitingNextAfterChoice = choice;
  state.history.unshift({
    territoryName: ctx.encounter
      ? `${ctx.territory.name} · 턴 ${ctx.waveIdx + 1}`
      : ctx.territory.name,
    choiceLabel: choice.label,
    tag: choice.tag || "작전 결정",
    quality: choice.quality || "best",
    xp: xpGain,
    at: new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }),
  });
  state.history = state.history.slice(0, 24);

  saveState(state);
  flashResourceDeltas(slgDelta);
  renderAll();
}

function runCodeCheck() {
  const ctx = getCurrentContext();
  if (ctx.mode !== "encounter" || !ctx.encounter) return;
  const { step, encounter } = ctx;
  if (step.type !== "debug" && step.type !== "build") return;

  const textarea = document.getElementById("wbCodeInput");
  const rawInput = textarea ? textarea.value : currentCodeDraft || "";
  currentCodeDraft = rawInput;

  const grade = gradeTierCSubmission(rawInput, encounter.checks || []);
  const prev = state.encounterProgress[encounter.id] || {
    completed: false,
    xpEarned: 0,
    attempts: 0,
  };
  prev.attempts = (prev.attempts || 0) + 1;
  prev.lastCode = rawInput;

  let xpGain = 0;
  if (grade.passed && !prev.completed) {
    xpGain = step.type === "build" ? 180 : 150;
    state.xp += xpGain;
    prev.xpEarned = (prev.xpEarned || 0) + xpGain;
  }
  state.encounterProgress[encounter.id] = prev;

  codeGradeState = {
    passed: grade.passed,
    results: grade.results,
    xp: xpGain,
    takeaway: encounter.codex?.keyTakeaway || "",
  };

  if (grade.passed) {
    state.history.unshift({
      territoryName: `${ctx.territory.name} · 턴 ${ctx.waveIdx + 1}`,
      choiceLabel: encounter.title,
      tag: ENCOUNTER_MODE_LABELS[encounter.mode] || "작전 통과",
      quality: "best",
      xp: xpGain,
      at: new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }),
    });
    state.history = state.history.slice(0, 24);
  }

  saveState(state);
  renderHud();
  renderDialogue();
}

function completeCurrentWaveOrTerritory(ctx) {
  const { territory } = ctx;

  if (ctx.mode === "encounter" && ctx.encounter) {
    const enc = ctx.encounter;
    const prev = state.encounterProgress[enc.id] || { completed: false, xpEarned: 0, attempts: 1 };
    prev.completed = true;
    state.encounterProgress[enc.id] = prev;

    const isLastWave = ctx.waveIdx >= ctx.encounters.length - 1;
    if (!isLastWave) {
      if (enc.checkpoint) {
        showToast(
          `⚑ 교두보 확보! [${territory.name} · ${enc.chapter || "전반전"}] 체크포인트가 저장되었습니다.`
        );
      }
      state.waveIndex = ctx.waveIdx + 1;
      state.territoryWaveResume[territory.id] = state.waveIndex;
      state.stepIndex = 0;
      resetTransientEncounterUi();
      saveState(state);
      renderAll();
      return;
    }

    // Final wave of territory completed -> conquer territory!
    state.territoryWaveResume[territory.id] = 0;
    const newlyConquered = !state.conquered.includes(territory.id);
    if (newlyConquered) {
      state.conquered.push(territory.id);
      showToast(`${territory.name} 점령 완료! 산출물 [${territory.deliverable}] 확보`);
    }
    const next = getNextUnconqueredTerritory();
    if (state.conquered.length >= TERRITORIES.length) {
      if (newlyConquered) {
        showToast("북극 Git 보관소 6대 거점 통일 완료! 하단 '서고실'과 '전법 · 도감'에서 결과를 확인하세요.");
      }
      state.dialogueVisible = false;
      resetTransientEncounterUi();
      saveState(state);
      renderAll();
      openModal("hq");
      return;
    }

    state.activeTerritoryId = next.id;
    state.waveIndex = getFirstIncompleteWaveIndex(next.id);
    state.stepIndex = 0;
    resetTransientEncounterUi();
    saveState(state);
    renderAll();
    return;
  }

  // Legacy territory completion
  const newlyConquered = !state.conquered.includes(territory.id);
  if (newlyConquered) {
    state.conquered.push(territory.id);
    showToast(`${territory.name} 점령 완료! 산출물 [${territory.deliverable}] 확보`);
  }
  const next = getNextUnconqueredTerritory();
  if (state.conquered.length >= TERRITORIES.length) {
    if (newlyConquered) {
      showToast("북극 Git 보관소 6대 거점 통일 완료! 하단 '서고실'과 '전법 · 도감'에서 결과를 확인하세요.");
    }
    state.dialogueVisible = false;
    resetTransientEncounterUi();
    saveState(state);
    renderAll();
    openModal("hq");
    return;
  }

  state.activeTerritoryId = next.id;
  state.waveIndex = getFirstIncompleteWaveIndex(next.id);
  state.stepIndex = 0;
  resetTransientEncounterUi();
  saveState(state);
  renderAll();
}

function advanceDialogue() {
  const ctx = getCurrentContext();
  const { step, stepIdx, totalSteps } = ctx;

  // After decision feedback
  if (state.awaitingNextAfterChoice) {
    state.awaitingNextAfterChoice = null;
    lastPreChoiceSnapshot = null;
    if (stepIdx < totalSteps - 1) {
      state.stepIndex = stepIdx + 1;
      quizWrongFeedback = null;
      quizPassedFeedback = null;
      codeGradeState = null;
      currentCodeDraft = null;
      saveState(state);
      renderAll();
    } else {
      completeCurrentWaveOrTerritory(ctx);
    }
    return;
  }

  // After quiz correct
  if (step.type === "quiz" && quizPassedFeedback) {
    quizPassedFeedback = null;
    quizWrongFeedback = null;
    if (stepIdx < totalSteps - 1) {
      state.stepIndex = stepIdx + 1;
      saveState(state);
      renderAll();
    } else {
      completeCurrentWaveOrTerritory(ctx);
    }
    return;
  }

  // After debug/build passed
  if ((step.type === "debug" || step.type === "build") && codeGradeState?.passed) {
    codeGradeState = null;
    currentCodeDraft = null;
    if (stepIdx < totalSteps - 1) {
      state.stepIndex = stepIdx + 1;
      saveState(state);
      renderAll();
    } else {
      completeCurrentWaveOrTerritory(ctx);
    }
    return;
  }

  // Normal dialogue step
  if (step.type === "dialogue" && stepIdx < totalSteps - 1) {
    state.stepIndex = stepIdx + 1;
    saveState(state);
    renderAll();
  }
}

function openModal(kind) {
  if (kind === "mentors") {
    el.modalTitle.textContent = "조언자 도감 · 북극 Git 보관소 (브랑카 & 풀리)";
    el.modalBody.innerHTML = `
      <div class="mentor-grid">
        ${Object.values(MENTORS)
          .map(
            (m) => `
          <article class="mentor-card">
            <div class="mentor-card-img">
              <img src="${m.portrait}" alt="${escapeHtml(m.name)}" />
            </div>
            <div class="mentor-card-info">
              <h3>${escapeHtml(m.name)}</h3>
              <div class="mentor-card-role">${escapeHtml(m.title)}</div>
              <p class="mentor-card-quote">“${escapeHtml(m.quote)}”</p>
              <div class="mentor-card-spec">담당 거점: ${escapeHtml(m.realm)} · ${escapeHtml(m.specialty)}</div>
            </div>
          </article>
        `
          )
          .join("")}
      </div>
    `;
  } else if (kind === "codex") {
    el.modalTitle.textContent = "전법 두루마리 & Git 6단계 심화 참고 도감";
    el.modalBody.innerHTML = `
      <div>
        <div class="section-kicker">전법 두루마리 · 참고용 심화 도감 6단계 (선택 열람)</div>
        <div class="deep-guide-grid">
          ${DEEP_GUIDES.map(
            (g) => `
            <a class="deep-guide-card" href="${chapterResourceOverrides.get(g.id) || g.href}" target="_blank" rel="noopener noreferrer">
              <div class="deep-guide-top">
                <span>STAGE ${g.num}</span>
                <span>${g.badge}</span>
              </div>
              <h3>${escapeHtml(g.title)}</h3>
              <p>${escapeHtml(g.desc)}</p>
              <div class="deep-guide-cta">전법 두루마리 열기 ↗</div>
            </a>
          `
          ).join("")}
        </div>
      </div>
      <div>
        <div class="section-kicker">거점 점령으로 해금되는 Git 핵심 전법 (${TACTICS_CODEX.filter((t) => state.conquered.includes(t.territoryId)).length}/${TACTICS_CODEX.length})</div>
        <div class="tactics-grid">
          ${TACTICS_CODEX.map((t) => {
            const unlocked = state.conquered.includes(t.territoryId);
            const terr = getTerritory(t.territoryId);
            return `
              <div class="tactic-card${unlocked ? "" : " locked"}">
                <div class="tactic-top">
                  <span class="tactic-code">${escapeHtml(t.code)} · ${escapeHtml(t.category)}</span>
                  <span class="tactic-state">${unlocked ? "해금 완료" : `${escapeHtml(terr.name)} 점령 시 해금`}</span>
                </div>
                <h4>${escapeHtml(t.name)}</h4>
                <p>${escapeHtml(t.summary)}</p>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;
  } else if (kind === "hq") {
    const rank = getRankInfo(state.xp, state.conquered.length);
    const encDone = getCompletedEncounterCount();
    el.modalTitle.textContent = `서고실 · ${rank.title} (영지 ${state.conquered.length}/${TERRITORIES.length} · 조우 ${encDone}/${TOTAL_ENCOUNTER_COUNT})`;
    el.modalBody.innerHTML = `
      <div>
        <div class="section-kicker">확보한 버전 관리 산출물</div>
        <div class="deliverable-grid">
          ${TERRITORIES.map((t) => {
            const done = state.conquered.includes(t.id);
            const stats = getTerritoryEncounterStats(t.id);
            const sub = stats
              ? `${t.name} · ${stats.completed}/${stats.total} 조우 완료`
              : `${t.name} · ${t.subtitle}`;
            return `
              <div class="deliverable-card${done ? " done" : ""}">
                <div>
                  <div style="font-size:13px;font-weight:700;color:var(--parchment)">${escapeHtml(t.deliverable)}</div>
                  <div style="font-size:11px;color:var(--parchment-muted)">${escapeHtml(sub)}</div>
                </div>
                <span class="territory-status ${done ? "conquered" : "pending"}">${done ? "확보" : "미확보"}</span>
              </div>
            `;
          }).join("")}
        </div>
      </div>
      <div>
        <div class="section-kicker">최근 버전 관리 작전 기록 (${state.history.length}건)</div>
        ${
          state.history.length === 0
            ? `<p style="margin:0;font-size:12.5px;color:var(--parchment-muted)">아직 기록된 작전이 없습니다. 지도 위의 거점을 클릭해 첫 항해일지를 열어 보세요.</p>`
            : `<div class="log-list">
                ${state.history
                  .slice(0, 8)
                  .map(
                    (h) => `
                  <div class="log-row">
                    <div class="log-row-head">
                      <span>${escapeHtml(h.territoryName)} · ${escapeHtml(h.tag)}</span>
                      <span>+${h.xp} 명성 · ${escapeHtml(h.at)}</span>
                    </div>
                    <div>${escapeHtml(h.choiceLabel)}</div>
                  </div>
                `
                  )
                  .join("")}
              </div>`
        }
      </div>
      <button type="button" class="danger-btn" id="resetCampaignBtn">캠페인 진행 기록 초기화</button>
    `;

    const resetBtn = document.getElementById("resetCampaignBtn");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        if (!window.confirm("점령한 거점과 17개 조우 진행 기록을 초기 상태로 되돌리시겠습니까?")) return;
        state = structuredClone(DEFAULT_STATE);
        resetTransientEncounterUi();
        saveState(state);
        closeModal();
        renderAll();
        showToast("북극 Git 보관소 캠페인이 초기화되었습니다.");
      });
    }
  } else if (kind === "help") {
    el.modalTitle.textContent = "북극 Git 보관소 탐험 안내";
    el.modalBody.innerHTML = `
      <div class="log-list">
        <div class="log-row">
          <div class="log-row-head"><span>1. 무경계 거점 공략전 (17개 조우 통합)</span><span>STAGE 01 → STAGE 06</span></div>
          <div>지도의 6대 거점을 클릭하면 별도 페이지로 이동하지 않고 전략판 안에서 <strong>전황 정찰(퀴즈) · 작전 판단(의사결정) · 현장 복구(디버깅) · 원정 완수(명령 작성)</strong> 턴을 연속 공략합니다.</div>
        </div>
        <div class="log-row">
          <div class="log-row-head"><span>2. 3단계 힌트 & 중간 교두보</span><span>HINT · CHECKPOINT</span></div>
          <div>막히는 턴에서는 조우창 상단 <strong>힌트 (3단계)</strong>를 펼쳐 단계별 조언을 확인하세요. 7턴 구성인 <strong>쌍갈래 쇄빙 수로</strong>는 3턴 완료 시 중간 교두보가 자동 저장됩니다.</div>
        </div>
        <div class="log-row">
          <div class="log-row-head"><span>3. 전법 두루마리 & 쉘터 지원</span><span>선택 참고서</span></div>
          <div>깊은 명령어 해설이 필요할 때만 <strong>전법 두루마리 ↗</strong>를 열어 참고하고, 해결이 어려우면 상단 <strong>쉘터 지원</strong>으로 이동할 수 있습니다.</div>
        </div>
        <div class="log-row">
          <div class="log-row-head"><span>4. 단축키</span><span>KEYBOARD</span></div>
          <div><strong>Space / Enter</strong>: 다음 대사 · <strong>1 ~ 4</strong>: 선택지 결정 · <strong>Ctrl/Cmd + Enter</strong>: 작전 실행(채점) · <strong>Esc</strong>: 모달 닫기</div>
        </div>
      </div>
    `;
  }

  el.modalBackdrop.classList.add("open");
}

function closeModal() {
  el.modalBackdrop.classList.remove("open");
}

function renderAll() {
  renderHud();
  renderMap();
  renderTacticalPanel();
  renderDialogue();
}

el.dialogueNextBtn.addEventListener("click", advanceDialogue);
el.dialogueText.addEventListener("click", () => {
  const ctx = getCurrentContext();
  if (
    state.awaitingNextAfterChoice ||
    quizPassedFeedback ||
    codeGradeState?.passed ||
    (ctx.step && ctx.step.type === "dialogue")
  ) {
    advanceDialogue();
  }
});

if (el.hintToggleBtn) {
  el.hintToggleBtn.addEventListener("click", () => {
    const ctx = getCurrentContext();
    if (!ctx.encounter) return;
    hintOpen = !hintOpen;
    if (hintOpen && hintLevel < 1) hintLevel = 1;
    renderHintDrawer(ctx.encounter);
  });
}

el.toggleDialogueBtn.addEventListener("click", () => {
  state.dialogueVisible = !state.dialogueVisible;
  saveState(state);
  renderAll();
});

el.closeDialogueBtn.addEventListener("click", () => {
  state.dialogueVisible = false;
  saveState(state);
  renderAll();
});

el.tacticalTabs.forEach((btn) => {
  btn.addEventListener("click", () => {
    rightTab = btn.dataset.tab || "territories";
    renderTacticalPanel();
  });
});

document.getElementById("dockMissionBtn")?.addEventListener("click", () => {
  state.dialogueVisible = true;
  saveState(state);
  renderAll();
});

document.getElementById("dockMentorsBtn")?.addEventListener("click", () => openModal("mentors"));
document.getElementById("dockCodexBtn")?.addEventListener("click", () => openModal("codex"));
document.getElementById("dockHqBtn")?.addEventListener("click", () => openModal("hq"));
document.getElementById("dockHelpBtn")?.addEventListener("click", () => openModal("help"));

document.getElementById("dockDeployBtn")?.addEventListener("click", () => {
  if (state.conquered.length >= TERRITORIES.length) {
    openModal("hq");
    return;
  }
  const next = getNextUnconqueredTerritory();
  selectTerritory(next.id, true);
  showToast(`${next.name}(으)로 출정합니다!`);
});

el.modalCloseBtn.addEventListener("click", closeModal);
el.modalBackdrop.addEventListener("click", (ev) => {
  if (ev.target === el.modalBackdrop) closeModal();
});

window.addEventListener("keydown", (ev) => {
  if (el.modalBackdrop.classList.contains("open")) {
    if (ev.key === "Escape") closeModal();
    return;
  }
  if (!state.dialogueVisible) return;

  // Never hijack typing inside textarea/input
  const tag = (ev.target?.tagName || "").toUpperCase();
  if (tag === "TEXTAREA" || tag === "INPUT") return;

  const ctx = getCurrentContext();
  const step = ctx.step;

  if (ev.key === "Enter" || ev.key === " ") {
    if (
      state.awaitingNextAfterChoice ||
      quizPassedFeedback ||
      codeGradeState?.passed ||
      (step && step.type === "dialogue")
    ) {
      ev.preventDefault();
      advanceDialogue();
    }
  } else if (["1", "2", "3", "4"].includes(ev.key) && !state.awaitingNextAfterChoice) {
    const idx = Number(ev.key) - 1;
    if (step && step.type === "decision") {
      const seed = `${ctx.encounter?.id || ctx.territory.id}:${step.step || ctx.stepIdx}`;
      const ordered = getDeterministicChoiceOrder(seed, step.choices.length);
      if (idx < ordered.length) {
        ev.preventDefault();
        chooseDecisionOption(ordered[idx]);
      }
    } else if (step && step.type === "quiz" && !quizPassedFeedback) {
      const seed = `${ctx.encounter?.id || ctx.territory.id}:${step.step || ctx.stepIdx}`;
      const ordered = getDeterministicChoiceOrder(seed, step.choices.length);
      if (idx < ordered.length) {
        ev.preventDefault();
        chooseQuizOption(ordered[idx]);
      }
    }
  }
});

renderAll();

// 통합 관리자 전 권역 콘텐츠 통제 게이트 연동 (Fallback-First)
(async function applyGitRealmControlGate() {
  try {
    const host = (window.location.hostname || "").toLowerCase();
    const isPortalOrigin =
      host === "compazplay.com" ||
      host === "www.compazplay.com" ||
      host === "localhost" ||
      host === "127.0.0.1";
    const apiBase = isPortalOrigin ? "" : "https://www.compazplay.com";
    const res = await fetch(`${apiBase}/api/realms/manifest?realm=git`, {
      credentials: "include",
    });
    if (!res.ok) return;
    const data = await res.json();
    if (data && data.accessible === false) {
      const overlay = document.createElement("div");
      overlay.style.cssText =
        "position:fixed;inset:0;z-index:9999;background:rgba(11,18,25,0.96);color:#f3f1ea;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;";
      overlay.innerHTML = `<div style="max-width:420px;border:1px solid rgba(212,166,87,0.55);background:#131e28;border-radius:16px;padding:24px;">
        <h2 style="color:#f2cf84;font-size:18px;margin:0 0 8px;">북극 Git 보관소 권역이 현재 제한되어 있습니다</h2>
        <p style="color:#b8c7d4;font-size:13px;line-height:1.6;margin:0 0 16px;">${escapeHtml(
          data.noticeBanner || "총괄 관리자에 의해 이 권역의 접근이 잠금 또는 지정 반 전용으로 설정되어 있습니다.",
        )}</p>
        <a href="https://www.compazplay.com" style="display:inline-block;padding:8px 16px;border-radius:10px;border:1px solid #f2cf84;background:#8b5e24;color:#fffaf0;font-weight:700;font-size:12px;text-decoration:none;">컴파즈 세계 지도로 돌아가기</a>
      </div>`;
      document.body.appendChild(overlay);
      return;
    }

    if (Array.isArray(data?.hiddenUnitKeys) && data.hiddenUnitKeys.length > 0) {
      const hidden = new Set(data.hiddenUnitKeys);
      const css = [...hidden]
        .map((k) => `[data-territory="${k}"], [data-territory-id="${k}"] { display: none !important; }`)
        .join("\n");
      const style = document.createElement("style");
      style.textContent = css;
      document.head.appendChild(style);
    }

    const guideUnits = [];
    if (Array.isArray(data?.units)) {
      for (const unit of data.units) {
        if (!unit || typeof unit !== "object" || unit.effective_visible === false) continue;
        const resourceUrl =
          unit.payload && isSafeResourceUrl(unit.payload.resourceUrl)
            ? unit.payload.resourceUrl.trim()
            : null;
        if (!resourceUrl) continue;
        if (unit.unit_type === "chapter" && typeof unit.unit_key === "string") {
          chapterResourceOverrides.set(unit.unit_key, resourceUrl);
        } else if (unit.unit_type === "guide") {
          guideUnits.push({
            title: typeof unit.title === "string" && unit.title.trim() ? unit.title.trim() : unit.unit_key,
            summary: typeof unit.summary === "string" ? unit.summary : "",
            resourceUrl,
          });
        }
      }

      const activeOverride = chapterResourceOverrides.get(state.activeTerritoryId);
      if (activeOverride) {
        const shortcut = document.getElementById("guideShortcut");
        if (shortcut) shortcut.setAttribute("href", activeOverride);
      }
      renderTacticalPanel();
    }

    if (data?.noticeBanner || guideUnits.length > 0) {
      const stack = document.createElement("div");
      stack.style.cssText =
        "position:fixed;top:54px;left:50%;transform:translateX(-50%);z-index:60;display:flex;flex-direction:column;align-items:center;gap:6px;max-width:calc(100vw - 320px);pointer-events:none;";

      if (data?.noticeBanner) {
        const bar = document.createElement("div");
        bar.style.cssText =
          "pointer-events:auto;background:rgba(16,32,44,0.95);border:1px solid rgba(242,207,132,0.62);color:#ffe8b3;padding:6px 14px;border-radius:999px;font-size:12px;font-weight:600;box-shadow:0 4px 14px rgba(0,0,0,0.35);";
        bar.textContent = `공지: ${data.noticeBanner}`;
        stack.appendChild(bar);
      }

      if (guideUnits.length > 0) {
        const guideBar = document.createElement("div");
        guideBar.style.cssText =
          "pointer-events:auto;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px;background:rgba(13,21,28,0.92);backdrop-filter:blur(8px);border:1px solid rgba(212,166,87,0.55);color:#f3f1ea;padding:4px 12px;border-radius:999px;font-size:11.5px;box-shadow:0 4px 14px rgba(0,0,0,0.35);";
        const label = document.createElement("span");
        label.style.cssText = "color:#d4a657;font-weight:700;";
        label.textContent = "학습 자료:";
        guideBar.appendChild(label);

        for (const g of guideUnits) {
          const link = document.createElement("a");
          link.href = g.resourceUrl;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          if (g.summary) link.title = g.summary;
          link.style.cssText =
            "display:inline-flex;align-items:center;gap:3px;padding:2px 9px;border-radius:999px;border:1px solid rgba(242,207,132,0.5);background:rgba(139,94,36,0.28);color:#f5d58c;font-weight:600;text-decoration:none;white-space:nowrap;";
          link.textContent = `${g.title} ↗`;
          guideBar.appendChild(link);
        }
        stack.appendChild(guideBar);
      }

      document.body.appendChild(stack);
    }
  } catch {
    // Fallback-first: ignore network errors when offline
  }
})();
