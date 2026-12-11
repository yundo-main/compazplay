/**
 * compazplay 랑글리아 행성 · 그라디엔트 고원 (www.compazplay.com/ml)
 * 전략 시뮬레이션 대화형 머신러닝(ML) 교육 엔진
 */

import {
  DEEP_GUIDES,
  MENTORS,
  TACTICS_CODEX,
  TERRITORIES,
  getRankInfo,
} from "./ml-campaign-data.js";

const STORAGE_KEY = "compaz_ml_slg_v1";
const RESOURCE_KEYS = ["accuracy", "generalization", "efficiency", "reliability"];
const RESOURCE_LABELS = {
  accuracy: "정확도",
  generalization: "일반화",
  efficiency: "효율",
  reliability: "신뢰성",
};

const DEFAULT_STATE = {
  resources: { accuracy: 60, generalization: 60, efficiency: 60, reliability: 65 },
  xp: 0,
  conquered: [],
  activeTerritoryId: "ml-01",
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
    // ignore storage errors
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

let state = loadState();
let rightTab = "territories";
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

function renderHud() {
  const rank = getRankInfo(state.xp, state.conquered.length);
  el.commanderRank.textContent = rank.title;
  el.commanderLevel.textContent = `Lv.${rank.level} · 랑글리아 행성`;
  el.xpValue.textContent = String(state.xp);
  el.conqueredValue.textContent = `${state.conquered.length}/${TERRITORIES.length}`;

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
    ["ml-01", "ml-02"],
    ["ml-01", "ml-03"],
    ["ml-02", "ml-04"],
    ["ml-03", "ml-04"],
    ["ml-04", "ml-05"],
    ["ml-03", "ml-06"],
    ["ml-05", "ml-06"],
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
    const mentor = MENTORS[t.mentorId] || MENTORS.descen;
    const statusClass = isConquered ? "conquered" : isActive ? "active" : "pending";
    const statusLabel = isConquered ? "점령" : isActive ? "관측 중" : `0${t.order}`;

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

const chapterResourceOverrides = new Map();

function isSafeResourceUrl(url) {
  return typeof url === "string" && /^(https?:\/\/|\.?\/)/i.test(url.trim());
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
          <span class="tactical-badge">${conquered ? "점령" : active ? "진행" : "대기"}</span>
        </button>
      `;
    }).join("");

    el.tacticalBody.querySelectorAll("[data-tid]").forEach((node) => {
      node.addEventListener("click", () => selectTerritory(node.dataset.tid, true));
    });
  } else {
    el.tacticalBody.innerHTML = `
      <a class="tactical-item" href="/planets/langlia">
        <span class="tactical-item-left">
          <span class="tactical-dot"></span>
          <span>
            <div class="tactical-item-title">랑글리아 행성 지도</div>
            <div class="tactical-item-sub">AI 길드 · 그라디엔트 고원 · 오라클 성채</div>
          </span>
        </span>
        <span class="tactical-badge">행성</span>
      </a>
      <a class="tactical-item" href="/ml">
        <span class="tactical-item-left">
          <span class="tactical-dot"></span>
          <span>
            <div class="tactical-item-title">컴파즈 성해 지도</div>
            <div class="tactical-item-sub">아스트롤라베 환성 · 6대 행성 워프게이트</div>
          </span>
        </span>
        <span class="tactical-badge">메인</span>
      </a>
      <a class="tactical-item" href="/shelter?from=ml&return=/ml">
        <span class="tactical-item-left">
          <span class="tactical-dot"></span>
          <span>
            <div class="tactical-item-title">성좌의 틈 · 쉘터 소환</div>
            <div class="tactical-item-sub">ML 실습 힌트 · 개념 Q&amp;A</div>
          </span>
        </span>
        <span class="tactical-badge">쉘터</span>
      </a>
      <a class="tactical-item" href="/data">
        <span class="tactical-item-left">
          <span class="tactical-dot"></span>
          <span>
            <div class="tactical-item-title">메트리카 평원 · DATA</div>
            <div class="tactical-item-sub">통계 · 가설검정 · 회귀 분석 선행</div>
          </span>
        </span>
        <span class="tactical-badge">이동</span>
      </a>
      <a class="tactical-item" href="/python">
        <span class="tactical-item-left">
          <span class="tactical-dot"></span>
          <span>
            <div class="tactical-item-title">피토니아 공방 · PYTHON</div>
            <div class="tactical-item-sub">파이썬 문법 · 객체지향 · 데이터 처리</div>
          </span>
        </span>
        <span class="tactical-badge">이동</span>
      </a>
      ${DEEP_GUIDES.map(
        (g) => `
        <a class="tactical-item conquered" href="${chapterResourceOverrides.get(g.id) || g.href}">
          <span class="tactical-item-left">
            <span class="tactical-dot"></span>
            <span>
              <div class="tactical-item-title">${escapeHtml(g.title)}</div>
              <div class="tactical-item-sub">심화 도감 · ${escapeHtml(g.badge)}</div>
            </span>
          </span>
          <span class="tactical-badge">열기</span>
        </a>
      `
      ).join("")}
    `;
  }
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
  const mentor = MENTORS[speakingMentorId] || MENTORS.descen;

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
  el.territoryCrumb.textContent = `${territory.name} · ${safeIdx + 1}/${totalSteps}`;
  el.guideShortcut.href = chapterResourceOverrides.get(territory.id) || territory.guideUrl;

  if (afterChoice) {
    el.dialogueText.innerHTML = formatDialogueHtml(afterChoice.response);
    el.choiceList.innerHTML = "";
    el.outcomeStrip.hidden = false;

    const gradeText =
      afterChoice.quality === "best"
        ? "최적 설계"
        : afterChoice.quality === "partial"
        ? "절충 선택"
        : "누수·과적합 위험";

    const deltasHtml = Object.entries(afterChoice.delta)
      .filter(([, v]) => v !== 0)
      .map(
        ([k, v]) =>
          `<span class="delta-pill ${v > 0 ? "pos" : "neg"}">${RESOURCE_LABELS[k] || k} ${v > 0 ? "+" : ""}${v}</span>`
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
    el.dialogueText.innerHTML = formatDialogueHtml(step.text);
    el.choiceList.innerHTML = "";
    el.dialogueNextBtn.hidden = false;
    el.dialogueNextBtn.classList.remove("capture");
    el.dialogueNextBtn.textContent = "계속 ▸";
    el.dialogueHint.textContent = "대사 클릭 또는 Space/Enter로 다음 브리핑을 봅니다.";
  } else {
    el.dialogueText.innerHTML = formatDialogueHtml(step.prompt);
    el.dialogueNextBtn.hidden = true;
    el.dialogueHint.textContent = "ML 모델링 전략을 클릭하거나 숫자 키(1~3)로 결정하세요.";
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
      btn.addEventListener("click", () => chooseOption(Number(btn.dataset.choiceIdx)));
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

  for (const key of RESOURCE_KEYS) {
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
      const newlyConquered = !state.conquered.includes(territory.id);
      if (newlyConquered) {
        state.conquered.push(territory.id);
        showToast(`${territory.name} 점령 완료! 산출물 [${territory.deliverable}] 확보`);
      }
      const next = getNextUnconqueredTerritory();
      if (state.conquered.length >= TERRITORIES.length) {
        if (newlyConquered) {
          showToast("그라디엔트 고원 6대 거점 정복 완료! 하단 '관측실'과 '전법 · 도감'에서 결과를 확인하세요.");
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
  if (step && step.type === "dialogue" && state.stepIndex < totalSteps - 1) {
    state.stepIndex += 1;
    saveState(state);
    renderAll();
  }
}

function openModal(kind) {
  if (kind === "mentors") {
    el.modalTitle.textContent = "조언자 도감 · 그라디엔트 고원 (디센 · 라마 · 제미우스 · 아리아)";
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
    el.modalTitle.textContent = "전법 도감 & 머신러닝 6단계 심화 도감";
    el.modalBody.innerHTML = `
      <div>
        <div class="section-kicker">심화 학습 도감 6단계 (기초 · 전처리 · 지도학습 · 평가/튜닝 · 신경망 · MLOps)</div>
        <div class="deep-guide-grid">
          ${DEEP_GUIDES.map(
            (g) => `
            <a class="deep-guide-card" href="${chapterResourceOverrides.get(g.id) || g.href}">
              <div class="deep-guide-top">
                <span>ML ${g.num}</span>
                <span>${g.badge}</span>
              </div>
              <h3>${escapeHtml(g.title)}</h3>
              <p>${escapeHtml(g.desc)}</p>
              <div class="deep-guide-cta">심화 도감 열기 →</div>
            </a>
          `
          ).join("")}
        </div>
      </div>
      <div>
        <div class="section-kicker">거점 점령으로 해금되는 ML 핵심 전법 (${TACTICS_CODEX.filter((t) => state.conquered.includes(t.territoryId)).length}/${TACTICS_CODEX.length})</div>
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
    el.modalTitle.textContent = `경사 관측실 · ${rank.title} (거점 ${state.conquered.length}/${TERRITORIES.length})`;
    el.modalBody.innerHTML = `
      <div>
        <div class="section-kicker">확보한 그라디엔트 고원 산출물</div>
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
        <div class="section-kicker">최근 ML 의사결정 기록 (${state.history.length}건)</div>
        ${
          state.history.length === 0
            ? `<p style="margin:0;font-size:12.5px;color:var(--parchment-muted)">아직 기록된 의사결정이 없습니다. 지도 위의 거점을 클릭해 첫 브리핑을 열어 보세요.</p>`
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
        if (!window.confirm("점령한 거점과 ML 4대 지표를 초기 상태로 되돌리시겠습니까?")) return;
        state = structuredClone(DEFAULT_STATE);
        saveState(state);
        closeModal();
        renderAll();
        showToast("그라디엔트 고원 캠페인이 초기화되었습니다.");
      });
    }
  } else if (kind === "help") {
    el.modalTitle.textContent = "그라디엔트 고원 탐험 안내";
    el.modalBody.innerHTML = `
      <div class="log-list">
        <div class="log-row">
          <div class="log-row-head"><span>1. 6대 거점 선택 & 전략 브리핑</span><span>ML 01 → ML 06</span></div>
          <div>지도의 6대 거점(등고선 기지 · 불균형 협곡 · 경사 관측소 · 앙상블 능선 · 프리즘 정상 · 보석 관측소)을 클릭하면 디센·라마·제미우스·아리아가 실전 머신러닝 과제를 제시합니다.</div>
        </div>
        <div class="log-row">
          <div class="log-row-head"><span>2. 의사결정 & 4대 지표</span><span>정확도 · 일반화 · 효율 · 신뢰성</span></div>
          <div>선택에 따라 상단 4대 지표와 명성이 실시간으로 변화하며, 데이터 누수 차단·불균형 평가·GBDT 앙상블·SHAP·과적합 제어·MLOps 원리를 해설합니다.</div>
        </div>
        <div class="log-row">
          <div class="log-row-head"><span>3. 심화 학습 도감 6단계 연동</span><span>하단 [전법 · 도감]</span></div>
          <div>하단 <strong>전법 · 도감</strong> 또는 대화창 <strong>심화 도감 ↗</strong>에서 실전 scikit-learn / PyTorch / MLOps 코드와 체크리스트를 열람할 수 있습니다.</div>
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

// Listen for realm manifest overrides from assets/realm-gate.js
window.addEventListener("compaz:realm-manifest", (ev) => {
  const data = ev?.detail?.data;
  if (!data || !Array.isArray(data.units)) return;
  for (const unit of data.units) {
    if (!unit || typeof unit !== "object" || unit.effective_visible === false) continue;
    const resourceUrl =
      unit.payload && isSafeResourceUrl(unit.payload.resourceUrl)
        ? unit.payload.resourceUrl.trim()
        : null;
    if (resourceUrl && unit.unit_type === "chapter" && typeof unit.unit_key === "string") {
      chapterResourceOverrides.set(unit.unit_key, resourceUrl);
    }
  }
  const activeOverride = chapterResourceOverrides.get(state.activeTerritoryId);
  if (activeOverride && el.guideShortcut) {
    el.guideShortcut.setAttribute("href", activeOverride);
  }
  renderTacticalPanel();
});

renderAll();
