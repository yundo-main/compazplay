/**
 * compazplay 청사진 군도 (sw.compazplay.com)
 * 전략 시뮬레이션 대화형 SW 공학 교육 엔진
 */

import {
  DEEP_GUIDES,
  MENTORS,
  TACTICS_CODEX,
  TERRITORIES,
  getRankInfo,
} from "./sw-campaign-data.js";

const STORAGE_KEY = "compazplay-sw-campaign-v1";
const VISITED_KEY = "compazplay-blueprint-visited";

const DEFAULT_STATE = {
  resources: { req: 60, time: 65, cost: 70, qual: 60 },
  xp: 0,
  conquered: [],
  activeTerritoryId: "citadel",
  stepIndex: 0,
  awaitingNextAfterChoice: null,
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
      history: Array.isArray(parsed.history) ? parsed.history : [],
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

function syncVisitedFlag(territoryId) {
  const map = {
    "req-harbor": "req",
    "sdlc-shipyard": "sdlc",
    "uml-observatory": "uml",
  };
  const key = map[territoryId];
  if (!key) return;
  try {
    const list = JSON.parse(localStorage.getItem(VISITED_KEY) || "[]");
    if (Array.isArray(list) && !list.includes(key)) {
      list.push(key);
      localStorage.setItem(VISITED_KEY, JSON.stringify(list));
    }
  } catch {
    // ignore
  }
}

function clamp(val, min = 10, max = 100) {
  return Math.max(min, Math.min(max, val));
}

function formatDialogueHtml(raw) {
  return raw.replace(/<hl>(.*?)<\/hl>/g, '<span class="hl">$1</span>');
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ── 앱 컨트롤러 ──
let state = loadState();
let rightTab = "territories";
let typewriterTimer = null;
let toastTimer = null;

const el = {
  mapRoutes: document.getElementById("mapRoutes"),
  mapMarkers: document.getElementById("mapMarkers"),
  commanderRank: document.getElementById("commanderRank"),
  commanderLevel: document.getElementById("commanderLevel"),
  xpValue: document.getElementById("xpValue"),
  conqueredValue: document.getElementById("conqueredValue"),
  tacticalBody: document.getElementById("tacticalBody"),
  tacticalTabs: document.querySelectorAll(".tactical-tab"),
  dialogueLayer: document.getElementById("dialogueLayer"),
  mentorPortrait: document.getElementById("mentorPortrait"),
  speakerName: document.getElementById("speakerName"),
  speakerRole: document.getElementById("speakerRole"),
  territoryCrumb: document.getElementById("territoryCrumb"),
  guideShortcut: document.getElementById("guideShortcut"),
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

function getNextUnconqueredTerritory() {
  return TERRITORIES.find((t) => !state.conquered.includes(t.id)) || TERRITORIES[0];
}

function showToast(message) {
  el.captureToast.textContent = message;
  el.captureToast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.captureToast.classList.remove("show");
  }, 3200);
}

function flashResourceDeltas(delta) {
  if (!delta) return;
  for (const key of ["req", "time", "cost", "qual"]) {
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

function renderHud() {
  const rank = getRankInfo(state.xp, state.conquered.length);
  el.commanderRank.textContent = rank.title;
  el.commanderLevel.textContent = `Lv.${rank.level} · 풀스택 길드 · 불리아 행성`;
  el.xpValue.textContent = String(state.xp);
  el.conqueredValue.textContent = `${state.conquered.length}/${TERRITORIES.length}`;

  for (const key of ["req", "time", "cost", "qual"]) {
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
  // 1) 항로 연결선 (중심 본성에서 각 외곽 거점으로 연결)
  const hub = getTerritory("citadel");
  const edges = [
    ["citadel", "req-harbor"],
    ["citadel", "sdlc-shipyard"],
    ["citadel", "uml-observatory"],
    ["citadel", "pattern-arch"],
    ["sdlc-shipyard", "qa-lighthouse"],
    ["req-harbor", "pattern-arch"],
  ];

  el.mapRoutes.innerHTML = edges
    .map(([aId, bId]) => {
      const a = getTerritory(aId);
      const b = getTerritory(bId);
      const bothConquered =
        state.conquered.includes(a.id) && state.conquered.includes(b.id);
      const cls = bothConquered ? "route-line conquered" : "route-line";
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2 - 3;
      return `<path class="${cls}" d="M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}" />`;
    })
    .join("");

  // 2) 거점 마커
  el.mapMarkers.innerHTML = "";
  for (const t of TERRITORIES) {
    const isConquered = state.conquered.includes(t.id);
    const isActive = state.activeTerritoryId === t.id;
    const mentor = MENTORS[t.mentorId];
    const statusClass = isConquered ? "conquered" : isActive ? "active" : "pending";
    const statusLabel = isConquered ? "점령" : isActive ? "공략 중" : `0${t.order}`;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `territory-node ${statusClass}${isActive ? " active" : ""}`;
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

  // 본성 참조 유지 (lint unused 방지)
  void hub;
}

function renderTacticalPanel() {
  el.tacticalTabs.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === rightTab);
  });

  if (rightTab === "territories") {
    el.tacticalBody.innerHTML = TERRITORIES.map((t) => {
      const conquered = state.conquered.includes(t.id);
      const active = state.activeTerritoryId === t.id;
      return `
        <button type="button" class="tactical-item${conquered ? " conquered" : ""}${active ? " active" : ""}" data-tid="${t.id}">
          <span class="tactical-item-left">
            <span class="tactical-dot"></span>
            <span>
              <div class="tactical-item-title">${escapeHtml(t.name)}</div>
              <div class="tactical-item-sub">${escapeHtml(t.shortName)} · ${escapeHtml(t.coords)}</div>
            </span>
          </span>
          <span class="tactical-badge">${conquered ? "점령" : active ? "진행" : "대기"}</span>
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
            <div class="tactical-item-title">compazplay 메인 포털</div>
            <div class="tactical-item-sub">세계 지도 · 탐험가의 서재</div>
          </span>
        </span>
        <span class="tactical-badge">메인</span>
      </a>
      <a class="tactical-item" href="https://ping9.compazplay.com/" target="_blank" rel="noopener noreferrer">
        <span class="tactical-item-left">
          <span class="tactical-dot"></span>
          <span>
            <div class="tactical-item-title">Ping9 Edu · 남극 기지</div>
            <div class="tactical-item-sub">네트워크 패킷 시뮬레이터</div>
          </span>
        </span>
        <span class="tactical-badge">이동</span>
      </a>
      <a class="tactical-item" href="https://linux.compazplay.com/" target="_blank" rel="noopener noreferrer">
        <span class="tactical-item-left">
          <span class="tactical-dot"></span>
          <span>
            <div class="tactical-item-title">리눅스 쉘 랩 · 쉘리아</div>
            <div class="tactical-item-sub">가상 터미널 실습 랩</div>
          </span>
        </span>
        <span class="tactical-badge">이동</span>
      </a>
      <a class="tactical-item" href="/git">
        <span class="tactical-item-left">
          <span class="tactical-dot"></span>
          <span>
            <div class="tactical-item-title">북극 Git 보관소 · GIT</div>
            <div class="tactical-item-sub">버전 관리 · 브랜치 · GitHub/GitLab</div>
          </span>
        </span>
        <span class="tactical-badge">이동</span>
      </a>
      <a class="tactical-item" href="/data">
        <span class="tactical-item-left">
          <span class="tactical-dot"></span>
          <span>
            <div class="tactical-item-title">메트리카 평원 · 데이터 분석</div>
            <div class="tactical-item-sub">EDA · 통계 · 회귀 · 대시보드</div>
          </span>
        </span>
        <span class="tactical-badge">이동</span>
      </a>
      ${DEEP_GUIDES.map(
        (g) => `
        <a class="tactical-item conquered" href="${g.href}">
          <span class="tactical-item-left">
            <span class="tactical-dot"></span>
            <span>
              <div class="tactical-item-title">${escapeHtml(g.title)}</div>
              <div class="tactical-item-sub">심화 가이드 · ${escapeHtml(g.badge)}</div>
            </span>
          </span>
          <span class="tactical-badge">열기</span>
        </a>
      `
      ).join("")}
    `;
  }
}

function setDialogueTextAnimated(htmlStr) {
  clearTimeout(typewriterTimer);
  el.dialogueText.innerHTML = htmlStr;
}

const chapterResourceOverrides = new Map();

function isSafeResourceUrl(url) {
  return typeof url === "string" && /^(https?:\/\/|\/)/i.test(url.trim());
}

function renderDialogue() {
  el.dialogueLayer.classList.toggle("hidden", !state.dialogueVisible);

  const territory = getTerritory(state.activeTerritoryId);
  const totalSteps = territory.steps.length;
  const safeIdx = Math.min(state.stepIndex, totalSteps - 1);
  const step = territory.steps[safeIdx];
  const afterChoice = state.awaitingNextAfterChoice;

  const speakingMentorId = afterChoice
    ? afterChoice.responseMentorId
    : step.mentorId;
  const mentor = MENTORS[speakingMentorId] || MENTORS.archim;

  if (el.mentorPortrait.dataset.mentor !== mentor.id) {
    el.mentorPortrait.dataset.mentor = mentor.id;
    el.mentorPortrait.src = mentor.portrait;
    el.mentorPortrait.alt = `${mentor.name} (${mentor.title})`;
    // 재진입 애니메이션
    el.mentorPortrait.style.animation = "none";
    void el.mentorPortrait.offsetWidth;
    el.mentorPortrait.style.animation = "";
  }

  el.speakerName.textContent = mentor.name;
  el.speakerRole.textContent = mentor.title;
  el.territoryCrumb.textContent = `${territory.name} · ${safeIdx + 1}/${totalSteps}`;
  el.guideShortcut.href = chapterResourceOverrides.get(territory.id) || territory.guideUrl;

  if (afterChoice) {
    // 선택지 결과 피드백 화면
    setDialogueTextAnimated(formatDialogueHtml(afterChoice.response));
    el.choiceList.innerHTML = "";
    el.outcomeStrip.hidden = false;

    const gradeText =
      afterChoice.quality === "best"
        ? "최적 전법"
        : afterChoice.quality === "partial"
        ? "절충 선택"
        : "위험 전법";

    const labels = { req: "명세", time: "일정", cost: "예산", qual: "품질" };
    const deltasHtml = Object.entries(afterChoice.delta)
      .filter(([, v]) => v !== 0)
      .map(
        ([k, v]) =>
          `<span class="delta-pill ${v > 0 ? "pos" : "neg"}">${labels[k]} ${v > 0 ? "+" : ""}${v}</span>`
      )
      .join("");

    const retryBtnHtml = afterChoice.quality !== "best"
      ? `<button type="button" class="delta-pill" data-retry-decision="1" style="cursor:pointer;border:1px solid rgba(212,163,90,.65);background:rgba(212,163,90,.16);color:#f5d393;font-weight:700;">↺ 다시 판단하기</button>`
      : "";
    el.outcomeStrip.innerHTML = `
      <span class="outcome-grade ${afterChoice.quality}">${gradeText}</span>
      <span class="delta-pill">${escapeHtml(afterChoice.tag)}</span>
      <span class="delta-pill pos">명성 +${afterChoice.xp}</span>
      ${deltasHtml}
      ${retryBtnHtml}
    `;
    const retryBtn = el.outcomeStrip.querySelector("[data-retry-decision]");
    if (retryBtn) retryBtn.addEventListener("click", retryCurrentDecision);

    const isLastStep = safeIdx >= totalSteps - 1;
    el.dialogueNextBtn.hidden = false;
    el.dialogueNextBtn.classList.toggle("capture", isLastStep);
    el.dialogueNextBtn.textContent = isLastStep
      ? state.conquered.includes(territory.id)
        ? "다음 거점으로 출정 ▸"
        : `${territory.name} 점령 완료 ▸`
      : "다음 보고 듣기 ▸";
    el.dialogueHint.textContent = "Enter 또는 버튼 클릭으로 계속 진행합니다.";
    return;
  }

  el.outcomeStrip.hidden = true;
  el.outcomeStrip.innerHTML = "";

  if (step.type === "dialogue") {
    setDialogueTextAnimated(formatDialogueHtml(step.text));
    el.choiceList.innerHTML = "";
    el.dialogueNextBtn.hidden = false;
    el.dialogueNextBtn.classList.remove("capture");
    el.dialogueNextBtn.textContent = "계속 ▸";
    el.dialogueHint.textContent = "대사 클릭 또는 Space/Enter로 다음 브리핑을 봅니다.";
  } else {
    // decision step
    setDialogueTextAnimated(formatDialogueHtml(step.prompt));
    el.dialogueNextBtn.hidden = true;
    el.dialogueHint.textContent = "전술 선택지를 클릭하거나 숫자 키(1~3)로 지휘 결정을 내리세요.";
    const orderedChoiceIndices = getShuffledChoiceIndices(territory.id, safeIdx, step.choices.length);
    el.choiceList.innerHTML = orderedChoiceIndices
      .map((origIdx, displayIdx) => {
        const c = step.choices[origIdx];
        return `
        <button type="button" class="choice-btn" data-choice-idx="${origIdx}">
          <span class="choice-left">
            <span class="choice-num">${displayIdx + 1}</span>
            <span class="choice-label">${escapeHtml(c.label)}</span>
          </span>
          <span class="choice-tag">전략안 ${String.fromCharCode(65 + displayIdx)}</span>
        </button>
      `;
      })
      .join("");

    el.choiceList.querySelectorAll("[data-choice-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        chooseOption(Number(btn.dataset.choiceIdx));
      });
    });
  }
}

function selectTerritory(territoryId, openDialogue = true) {
  state.activeTerritoryId = territoryId;
  state.stepIndex = 0;
  state.awaitingNextAfterChoice = null;
  if (openDialogue) state.dialogueVisible = true;
  saveState(state);
  renderAll();
}


const shuffledChoiceOrderMap = new Map();
let lastPreChoiceSnapshot = null;

function getShuffledChoiceIndices(territoryId, stepIdx, choiceCount) {
  const key = `${territoryId}:${stepIdx}:${choiceCount}`;
  let order = shuffledChoiceOrderMap.get(key);
  if (!order || order.length !== choiceCount) {
    order = Array.from({ length: choiceCount }, (_, i) => i);
    for (let i = order.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    shuffledChoiceOrderMap.set(key, order);
  }
  return order;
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

function chooseOption(choiceIdx) {
  const territory = getTerritory(state.activeTerritoryId);
  const step = territory.steps[state.stepIndex];
  if (!step || step.type !== "decision") return;
  const choice = step.choices[choiceIdx];
  if (!choice) return;

  lastPreChoiceSnapshot = {
    resources: { ...state.resources },
    xp: state.xp,
    history: state.history.slice(),
  };

  for (const key of ["req", "time", "cost", "qual"]) {
    state.resources[key] = clamp(state.resources[key] + (choice.delta[key] || 0));
  }
  state.xp += choice.xp;
  state.awaitingNextAfterChoice = choice;
  state.history.unshift({
    territoryName: territory.name,
    choiceLabel: choice.label,
    tag: choice.tag,
    quality: choice.quality,
    xp: choice.xp,
    at: new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }),
  });
  state.history = state.history.slice(0, 24);

  saveState(state);
  flashResourceDeltas(choice.delta);
  renderAll();
}

function advanceDialogue() {
  const territory = getTerritory(state.activeTerritoryId);
  const totalSteps = territory.steps.length;

  if (state.awaitingNextAfterChoice) {
    state.awaitingNextAfterChoice = null;
    if (state.stepIndex < totalSteps - 1) {
      state.stepIndex += 1;
    } else {
      // 거점 점령 완료!
      const newlyConquered = !state.conquered.includes(territory.id);
      if (newlyConquered) {
        state.conquered.push(territory.id);
        syncVisitedFlag(territory.id);
        showToast(`${territory.name} 점령 완료! 산출물 [${territory.deliverable}] 확보`);
      }
      const next = getNextUnconqueredTerritory();
      if (state.conquered.length >= TERRITORIES.length) {
        if (newlyConquered) {
          showToast("청사진 군도 6대 거점 통일 완료! 하단 '설계실'과 '전법'에서 결과를 확인하세요.");
        }
        state.dialogueVisible = false;
        openModal("hq");
      } else {
        state.activeTerritoryId = next.id;
        state.stepIndex = 0;
      }
    }
    saveState(state);
    renderAll();
    return;
  }

  const step = territory.steps[state.stepIndex];
  if (step && step.type === "dialogue") {
    if (state.stepIndex < totalSteps - 1) {
      state.stepIndex += 1;
      saveState(state);
      renderAll();
    }
  }
}

// ── 하단 독 모달 렌더링 ──
function openModal(kind) {
  if (kind === "mentors") {
    el.modalTitle.textContent = "조언자 도감 · 풀스택 길드 · 불리아 행성 전략가 4인";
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
    el.modalTitle.textContent = "전법 도감 & 심화 SW 공학 가이드 3종";
    el.modalBody.innerHTML = `
      <div>
        <div class="section-kicker">심화 인터랙티브 가이드 (기존 도면 3종 바로가기)</div>
        <div class="deep-guide-grid">
          ${DEEP_GUIDES.map(
            (g) => `
            <a class="deep-guide-card" href="${g.href}">
              <div class="deep-guide-top">
                <span>GUIDE ${g.num}</span>
                <span>${g.badge}</span>
              </div>
              <h3>${escapeHtml(g.title)}</h3>
              <p>${escapeHtml(g.desc)}</p>
              <div class="deep-guide-cta">심화 가이드 열기 →</div>
            </a>
          `
          ).join("")}
        </div>
      </div>
      <div>
        <div class="section-kicker">거점 점령으로 해금되는 SW 공학 핵심 전법 (${TACTICS_CODEX.filter((t) => state.conquered.includes(t.territoryId)).length}/${TACTICS_CODEX.length})</div>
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
    el.modalTitle.textContent = `설계실 · ${rank.title} (영지 ${state.conquered.length}/${TERRITORIES.length})`;
    el.modalBody.innerHTML = `
      <div>
        <div class="section-kicker">확보한 SW 공학 산출물</div>
        <div class="deliverable-grid">
          ${TERRITORIES.map((t) => {
            const done = state.conquered.includes(t.id);
            return `
              <div class="deliverable-card${done ? " done" : ""}">
                <div>
                  <div style="font-size:13px;font-weight:700;color:var(--parchment)">${escapeHtml(t.deliverable)}</div>
                  <div style="font-size:11px;color:var(--parchment-muted)">${escapeHtml(t.name)} · ${escapeHtml(t.subtitle)}</div>
                </div>
                <span class="territory-status ${done ? "conquered" : "pending"}">${done ? "확보" : "미확보"}</span>
              </div>
            `;
          }).join("")}
        </div>
      </div>
      <div>
        <div class="section-kicker">최근 지휘 의사결정 기록 (${state.history.length}건)</div>
        ${
          state.history.length === 0
            ? `<p style="margin:0;font-size:12.5px;color:var(--parchment-muted)">아직 기록된 지휘 결정이 없습니다. 지도 위의 거점을 클릭해 첫 시나리오를 시작해 보세요.</p>`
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
        if (!window.confirm("점령한 거점과 자원 지표를 초기 상태로 되돌리시겠습니까?")) return;
        state = structuredClone(DEFAULT_STATE);
        saveState(state);
        closeModal();
        renderAll();
        showToast("캠페인이 초기 상태로 재시작되었습니다.");
      });
    }
  } else if (kind === "help") {
    el.modalTitle.textContent = "청사진 군도 지휘 안내";
    el.modalBody.innerHTML = `
      <div class="log-list">
        <div class="log-row">
          <div class="log-row-head"><span>1. 영지 클릭 & 대화 진행</span><span>MAP → BRIEFING</span></div>
          <div>지도 위의 6개 거점(본성·요구사항·SDLC·UML·패턴·QA)을 클릭하면 담당 전략가가 등장해 실무 시나리오를 브리핑합니다.</div>
        </div>
        <div class="log-row">
          <div class="log-row-head"><span>2. 의사결정 & 4대 지표</span><span>명세 · 일정 · 예산 · 품질</span></div>
          <div>선택지에 따라 상단의 4대 프로젝트 지표와 명성이 실시간으로 변하며, 멘토가 SW 공학 원리와 트레이드오프를 설명합니다.</div>
        </div>
        <div class="log-row">
          <div class="log-row-head"><span>3. 기존 심화 가이드 연동</span><span>하단 [전법] 버튼</span></div>
          <div>언제든 하단 <strong>전법</strong> 버튼이나 대화창 우측 <strong>심화 도감 ↗</strong>에서 요구사항·SDLC·UML 2.5 심화 문서로 이동할 수 있습니다.</div>
        </div>
        <div class="log-row">
          <div class="log-row-head"><span>4. 단축키</span><span>KEYBOARD</span></div>
          <div><strong>Space / Enter</strong>: 다음 대사 · <strong>1 / 2 / 3</strong>: 선택지 결정 · <strong>Esc</strong>: 모달 닫기</div>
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

// ── 이벤트 바인딩 ──
el.dialogueNextBtn.addEventListener("click", advanceDialogue);
el.dialogueText.addEventListener("click", () => {
  const territory = getTerritory(state.activeTerritoryId);
  const step = territory.steps[state.stepIndex];
  if (state.awaitingNextAfterChoice || (step && step.type === "dialogue")) {
    advanceDialogue();
  }
});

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

  if (ev.key === "Enter" || ev.key === " ") {
    const territory = getTerritory(state.activeTerritoryId);
    const step = territory.steps[state.stepIndex];
    if (state.awaitingNextAfterChoice || (step && step.type === "dialogue")) {
      ev.preventDefault();
      advanceDialogue();
    }
  } else if (["1", "2", "3"].includes(ev.key) && !state.awaitingNextAfterChoice) {
    const territory = getTerritory(state.activeTerritoryId);
    const step = territory.steps[state.stepIndex];
    if (step && step.type === "decision") {
      const idx = Number(ev.key) - 1;
      const ordered = getShuffledChoiceIndices(territory.id, state.stepIndex, step.choices.length);
      if (idx < ordered.length) {
        ev.preventDefault();
        chooseOption(ordered[idx]);
      }
    }
  }
});

// 초기 렌더링
renderAll();

// 통합 관리자 전 권역 콘텐츠 통제 게이트 연동
(async function applySwRealmControlGate() {
  try {
    const host = (window.location.hostname || "").toLowerCase();
    const isPortalOrigin =
      host === "compazplay.com" ||
      host === "www.compazplay.com" ||
      host === "localhost" ||
      host === "127.0.0.1";
    const apiBase = isPortalOrigin ? "" : "https://www.compazplay.com";
    const res = await fetch(`${apiBase}/api/realms/manifest?realm=sweng`, {
      credentials: "include",
    });
    if (!res.ok) return;
    const data = await res.json();
    if (data && data.accessible === false) {
      const overlay = document.createElement("div");
      overlay.style.cssText =
        "position:fixed;inset:0;z-index:9999;background:rgba(15,11,8,0.95);color:#f5efe3;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;";
      overlay.innerHTML = `<div style="max-width:420px;border:1px solid rgba(212,166,87,0.5);background:#1e1712;border-radius:16px;padding:24px;">
        <h2 style="color:#f0c97a;font-size:18px;margin:0 0 8px;">청사진 군도 권역이 현재 제한되어 있습니다</h2>
        <p style="color:#c9bba5;font-size:13px;line-height:1.6;margin:0 0 16px;">${escapeHtml(
          data.noticeBanner || "총괄 관리자에 의해 이 권역의 접근이 잠금 또는 지정 반 전용으로 설정되어 있습니다.",
        )}</p>
        <a href="https://www.compazplay.com" style="display:inline-block;padding:8px 16px;border-radius:10px;border:1px solid #f0c97a;background:#8b5e24;color:#fffaf0;font-weight:700;font-size:12px;text-decoration:none;">컴파즈 세계 지도로 돌아가기</a>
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
        const resourceUrl = unit.payload && isSafeResourceUrl(unit.payload.resourceUrl)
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
    }

    if (data?.noticeBanner || guideUnits.length > 0) {
      const stack = document.createElement("div");
      stack.style.cssText =
        "position:fixed;top:54px;left:50%;transform:translateX(-50%);z-index:60;display:flex;flex-direction:column;align-items:center;gap:6px;max-width:calc(100vw - 320px);pointer-events:none;";

      if (data?.noticeBanner) {
        const bar = document.createElement("div");
        bar.style.cssText =
          "pointer-events:auto;background:rgba(51,35,18,0.95);border:1px solid rgba(240,201,122,0.6);color:#ffe8b3;padding:6px 14px;border-radius:999px;font-size:12px;font-weight:600;box-shadow:0 4px 14px rgba(0,0,0,0.35);";
        bar.textContent = `공지: ${data.noticeBanner}`;
        stack.appendChild(bar);
      }

      if (guideUnits.length > 0) {
        const guideBar = document.createElement("div");
        guideBar.style.cssText =
          "pointer-events:auto;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px;background:rgba(20,15,11,0.90);backdrop-filter:blur(8px);border:1px solid rgba(212,166,87,0.55);color:#f5efe3;padding:4px 12px;border-radius:999px;font-size:11.5px;box-shadow:0 4px 14px rgba(0,0,0,0.35);";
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
            "display:inline-flex;align-items:center;gap:3px;padding:2px 9px;border-radius:999px;border:1px solid rgba(240,201,122,0.5);background:rgba(139,94,36,0.28);color:#f5d58c;font-weight:600;text-decoration:none;white-space:nowrap;";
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
