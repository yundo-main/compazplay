/**
 * compazplay 청사진 군도 (sw.compazplay.com) — 공용 Google SSO 어댑터
 *
 * compazplay.com 메인 포털과 동일한 Supabase 프로젝트(sqyamqlvrhignebhtazb) 및
 * .compazplay.com 공용 쿠키(@supabase/ssr createBrowserClient)를 사용하여
 * 별도 로그인 없이 Google OAuth 통합 세션을 자동 공유합니다.
 *
 * - sw.compazplay.com / *.compazplay.com 운영 호스트:
 *   세션 미확인 시 https://compazplay.com/login?next=<현재URL> 로 자동 이동 후 복귀
 * - localhost / file:// / *.vercel.app 프리뷰 호스트:
 *   로컬 미리보기 허용 (?requireAuth=1 로 강제 테스트 가능)
 */
import { createBrowserClient } from "https://esm.sh/@supabase/ssr@0.12.7";

const SUPABASE_URL = "https://sqyamqlvrhignebhtazb.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_50UNM65oui_kMlOopjMjew_2zgVxRu-";
const PORTAL_URL = (() => {
  const host = (window.location.hostname || "").toLowerCase();
  if (
    host === "compazplay.com" ||
    host === "www.compazplay.com" ||
    host === "localhost" ||
    host === "127.0.0.1"
  ) {
    return window.location.origin;
  }
  return "https://www.compazplay.com";
})();
const SSO_REDIRECT_GUARD_KEY = "cp_sw_sso_redirect_ts";

function isCompazplayProdHost(hostname) {
  const host = (hostname || "").toLowerCase();
  return host === "compazplay.com" || host.endsWith(".compazplay.com");
}

function getPortalLoginUrl(forceReauth = false) {
  const next = isCompazplayProdHost(window.location.hostname)
    ? window.location.href
    : "/";
  const reauthParam = forceReauth ? "&reauth=1" : "";
  return `${PORTAL_URL}/login?next=${encodeURIComponent(next)}${reauthParam}`;
}

function getDisplayName(user) {
  const meta = (user && user.user_metadata) || {};
  if (typeof meta.full_name === "string" && meta.full_name.trim()) return meta.full_name.trim();
  if (typeof meta.name === "string" && meta.name.trim()) return meta.name.trim();
  if (user && user.email) return user.email.split("@")[0];
  return "탐험가";
}

function ensureStyles() {
  if (document.getElementById("cp-sso-styles")) return;
  const style = document.createElement("style");
  style.id = "cp-sso-styles";
  style.textContent = `
    #cp-sso-gate {
      position: fixed;
      inset: 0;
      z-index: 9999;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      background: var(--bg, #f5efe3);
      color: var(--fg, var(--ink, #231911));
      font-family: var(--font-body, system-ui, sans-serif);
    }
    #cp-sso-gate .cp-sso-card {
      width: 100%;
      max-width: 420px;
      border-radius: 20px;
      border: 1px solid var(--border, var(--line, #d9cbb3));
      background: var(--surface, #fbf8f1);
      padding: 28px 24px;
      text-align: center;
      box-shadow: 0 14px 36px rgba(35, 25, 17, 0.12);
    }
    #cp-sso-gate .cp-sso-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(45, 106, 94, 0.14);
      color: var(--patina, var(--good, #2d6a5e));
      font-size: 11px;
      font-weight: 700;
      margin-bottom: 12px;
    }
    #cp-sso-gate h1 {
      margin: 0;
      font-family: var(--font-display, Georgia, serif);
      font-size: 20px;
      line-height: 1.35;
    }
    #cp-sso-gate p {
      margin: 10px 0 0;
      font-size: 13px;
      line-height: 1.6;
      color: var(--fg-muted, var(--muted, #695744));
    }
    #cp-sso-gate .cp-sso-actions {
      margin-top: 20px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    #cp-sso-gate a.cp-sso-primary {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 11px 16px;
      border-radius: 12px;
      background: var(--primary, var(--accent, #9a6b2f));
      color: var(--primary-fg, #fbf8f1);
      font-size: 13px;
      font-weight: 700;
      text-decoration: none;
    }
    #cp-sso-gate a.cp-sso-secondary {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 9px 14px;
      border-radius: 12px;
      border: 1px solid var(--border, var(--line, #d9cbb3));
      color: var(--fg-muted, var(--muted, #695744));
      font-size: 12px;
      font-weight: 600;
      text-decoration: none;
    }
    #cp-sso-userbar {
      position: fixed;
      right: 16px;
      bottom: 16px;
      z-index: 900;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 6px 10px 6px 12px;
      border-radius: 999px;
      border: 1px solid var(--border-strong, var(--line, #c2ae8c));
      background: var(--surface, #fbf8f1);
      color: var(--fg, var(--ink, #231911));
      font-family: var(--font-body, system-ui, sans-serif);
      font-size: 12px;
      box-shadow: 0 6px 20px rgba(35, 25, 17, 0.14);
    }
    #cp-sso-userbar .cp-dot {
      width: 7px;
      height: 7px;
      border-radius: 999px;
      background: var(--patina, var(--good, #2d6a5e));
      flex: none;
    }
    #cp-sso-userbar .cp-name {
      font-weight: 600;
      max-width: 140px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    #cp-sso-userbar button,
    #cp-sso-userbar a {
      border: 1px solid var(--border, var(--line, #d9cbb3));
      background: var(--bg, #f5efe3);
      color: var(--fg-muted, var(--muted, #695744));
      border-radius: 999px;
      padding: 3px 9px;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      text-decoration: none;
    }
    #cp-sso-userbar button:hover,
    #cp-sso-userbar a:hover {
      border-color: var(--primary, var(--accent, #9a6b2f));
      color: var(--fg, var(--ink, #231911));
    }
    .cp-sso-emblem-link {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 52px;
      height: 52px;
      margin: 0 auto 12px;
      border-radius: 999px;
      border: 1.5px solid var(--border, var(--line, #d9cbb3));
      overflow: hidden;
      transition: transform .15s, border-color .15s;
    }
    .cp-sso-emblem-link:hover {
      border-color: var(--primary, var(--accent, #9a6b2f));
      transform: scale(1.04);
    }
    .cp-sso-emblem-link img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    #cp-sso-userbar a.cp-sso-portal-link {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 2px 9px 2px 3px;
    }
    #cp-sso-userbar a.cp-sso-portal-link img {
      width: 18px;
      height: 18px;
      border-radius: 999px;
      object-fit: cover;
      display: block;
    }
    #cp-signout-backdrop {
      position: fixed;
      inset: 0;
      z-index: 10000;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      background: rgba(8, 6, 4, 0.76);
      backdrop-filter: blur(4px);
    }
    #cp-signout-dialog {
      width: 100%;
      max-width: 400px;
      border-radius: 16px;
      border: 1px solid rgba(212, 166, 87, 0.5);
      background: rgba(20, 15, 11, 0.96);
      color: #f5efe3;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.65);
      overflow: hidden;
      font-family: var(--font-body, system-ui, sans-serif);
    }
    #cp-signout-dialog .cp-so-head {
      padding: 14px 18px;
      border-bottom: 1px solid rgba(212, 166, 87, 0.25);
      background: #1b140e;
      font-family: var(--font-display, Georgia, serif);
      font-size: 15px;
      font-weight: 700;
      color: #f0c97a;
    }
    #cp-signout-dialog .cp-so-body {
      padding: 18px;
      font-size: 13px;
      line-height: 1.6;
      color: #e8dac2;
    }
    #cp-signout-dialog .cp-so-sub {
      margin-top: 6px;
      font-size: 12px;
      color: #b8a58b;
    }
    #cp-signout-dialog .cp-so-actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      padding: 0 18px 18px;
    }
    #cp-signout-dialog button {
      border-radius: 10px;
      padding: 8px 14px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }
    #cp-signout-dialog .cp-so-cancel {
      border: 1px solid rgba(212, 166, 87, 0.35);
      background: #1e1712;
      color: #e6dac3;
    }
    #cp-signout-dialog .cp-so-confirm {
      border: none;
      background: linear-gradient(90deg, #b58134, #d4a657);
      color: #191109;
    }
  `;
  document.head.appendChild(style);
}

function clearAllSupabaseCookies() {
  try {
    const names = document.cookie
      .split(";")
      .map((part) => part.split("=")[0]?.trim())
      .filter((name) => name && name.startsWith("sb-"));
    const isProd = isCompazplayProdHost(window.location.hostname);
    for (const name of names) {
      document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax`;
      if (isProd) {
        document.cookie = `${name}=; domain=.compazplay.com; path=/; max-age=0; SameSite=Lax; Secure`;
      }
    }
  } catch {
    // ignore cookie errors
  }
}

function openSignOutConfirmModal(onConfirm) {
  ensureStyles();
  const existing = document.getElementById("cp-signout-backdrop");
  if (existing) existing.remove();

  const backdrop = document.createElement("div");
  backdrop.id = "cp-signout-backdrop";
  backdrop.innerHTML = `
    <div id="cp-signout-dialog" role="dialog" aria-modal="true" aria-labelledby="cp-so-title">
      <div class="cp-so-head" id="cp-so-title">활동 내용 저장 후 로그아웃</div>
      <div class="cp-so-body">
        <div><strong>활동 내용을 저장한 뒤 로그아웃하시겠습니까?</strong></div>
        <div class="cp-so-sub">현재까지의 탐험 진행 기록을 안전하게 저장한 뒤 초기 로그인 화면으로 이동합니다.</div>
      </div>
      <div class="cp-so-actions">
        <button type="button" class="cp-so-cancel" id="cp-so-cancel">취소</button>
        <button type="button" class="cp-so-confirm" id="cp-so-confirm">저장 후 로그아웃</button>
      </div>
    </div>
  `;

  const close = () => {
    window.removeEventListener("keydown", onKey);
    backdrop.remove();
  };
  const onKey = (ev) => {
    if (ev.key === "Escape") close();
  };
  window.addEventListener("keydown", onKey);
  backdrop.addEventListener("click", (ev) => {
    if (ev.target === backdrop) close();
  });

  document.body.appendChild(backdrop);
  document.getElementById("cp-so-cancel")?.addEventListener("click", close);
  const confirmBtn = document.getElementById("cp-so-confirm");
  confirmBtn?.addEventListener("click", async () => {
    confirmBtn.setAttribute("disabled", "true");
    confirmBtn.textContent = "저장 후 로그아웃 중...";
    try {
      await onConfirm();
    } finally {
      window.removeEventListener("keydown", onKey);
    }
  });
}

function renderGate(mode, loginUrl) {
  ensureStyles();
  let gate = document.getElementById("cp-sso-gate");
  if (!gate) {
    gate = document.createElement("div");
    gate.id = "cp-sso-gate";
    document.body.appendChild(gate);
  }
  if (mode === "loading") {
    gate.innerHTML = `
      <div class="cp-sso-card">
        <a class="cp-sso-emblem-link" href="${PORTAL_URL}" title="컴파즈 세계 지도로 돌아가기" aria-label="컴파즈 세계 지도로 돌아가기">
          <img src="/assets/compaz-icon.png" alt="compazplay" />
        </a>
        <div class="cp-sso-pill">컴파즈 (CompaZ) · 청사진 군도</div>
        <h1>청사진 군도 입항을 확인하고 있습니다</h1>
        <p>아스트롤라베 환성에서 탐험가 인장을 확인하는 중입니다...</p>
      </div>
    `;
  } else {
    gate.innerHTML = `
      <div class="cp-sso-card">
        <a class="cp-sso-emblem-link" href="${PORTAL_URL}" title="컴파즈 세계 지도로 돌아가기" aria-label="컴파즈 세계 지도로 돌아가기">
          <img src="/assets/compaz-icon.png" alt="compazplay" />
        </a>
        <div class="cp-sso-pill">컴파즈 (CompaZ) · 청사진 군도</div>
        <h1>컴파즈 로그인이 필요합니다</h1>
        <p>청사진 군도는 <strong>컴파즈(CompaZ)</strong> 탐험가 로그인 후 바로 입장할 수 있습니다. 잠시 후 로그인 화면으로 이동합니다.</p>
        <div class="cp-sso-actions">
          <a class="cp-sso-primary" href="${loginUrl}">컴파즈 로그인 화면으로 이동</a>
        </div>
      </div>
    `;
  }
}

function removeGate() {
  const gate = document.getElementById("cp-sso-gate");
  if (gate) gate.remove();
}

function renderUserBar(user, supabase) {
  ensureStyles();
  let bar = document.getElementById("cp-sso-userbar");
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "cp-sso-userbar";
    document.body.appendChild(bar);
  }

  const name = getDisplayName(user);
  const shelterUrl = `${PORTAL_URL}/shelter?from=sw&return=${encodeURIComponent(window.location.href)}`;
  bar.innerHTML = `
    <span class="cp-dot" aria-hidden="true"></span>
    <span class="cp-name" title="${user.email || name}">${name}</span>
    <a class="cp-sso-shelter-link" href="${shelterUrl}" target="compaz-shelter" rel="noopener noreferrer" title="탐험 중 막혔을 때 컴파즈 쉘터를 소환해 SW 힌트 확인" style="border-color:rgba(154,107,47,0.7);background:rgba(154,107,47,0.14);color:var(--primary,#9a6b2f);">✦ 쉘터 힌트</a>
    <a class="cp-sso-portal-link" href="${PORTAL_URL}" title="compazplay 메인 포털로 돌아가기" aria-label="compazplay 메인 포털로 돌아가기"><img src="/assets/compaz-icon.png" alt="" /><span>포털</span></a>
    <button type="button" id="cp-sso-signout">로그아웃</button>
  `;

  const signoutBtn = document.getElementById("cp-sso-signout");
  if (signoutBtn) {
    signoutBtn.addEventListener("click", () => {
      openSignOutConfirmModal(async () => {
        try {
          window.dispatchEvent(new CustomEvent("compazplay:before-signout"));
          await supabase.auth.signOut();
        } finally {
          clearAllSupabaseCookies();
          window.location.replace(`${PORTAL_URL}/login`);
        }
      });
    });
  }
}

async function initCompazplaySso() {
  const host = window.location.hostname;
  const params = new URLSearchParams(window.location.search);
  const prodHost = isCompazplayProdHost(host);
  const enforceAuth = prodHost || params.get("requireAuth") === "1";

  const supabase = createBrowserClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookieOptions: prodHost
      ? { domain: ".compazplay.com", path: "/", sameSite: "lax", secure: true }
      : { path: "/", sameSite: "lax" },
  });

  window.compazplaySupabase = supabase;

  if (enforceAuth) {
    renderGate("loading", getPortalLoginUrl());
  }

  try {
    const { data, error } = await supabase.auth.getUser();
    if (!error && data && data.user) {
      try {
        sessionStorage.removeItem(SSO_REDIRECT_GUARD_KEY);
      } catch {
        // ignore storage errors
      }
      removeGate();
      renderUserBar(data.user, supabase);
      window.dispatchEvent(new CustomEvent("compazplay:auth", { detail: { user: data.user } }));
      return;
    }
  } catch (err) {
    console.warn("[compazplay-sso] session check failed:", err);
  }

  if (enforceAuth) {
    let recentlyRedirected = false;
    try {
      const lastTs = Number(sessionStorage.getItem(SSO_REDIRECT_GUARD_KEY) || "0");
      recentlyRedirected = Date.now() - lastTs < 12000;
    } catch {
      recentlyRedirected = false;
    }

    const manualLoginUrl = getPortalLoginUrl(true);
    const autoLoginUrl = getPortalLoginUrl(false);
    renderGate("unauthenticated", recentlyRedirected ? manualLoginUrl : autoLoginUrl);

    if (!recentlyRedirected) {
      try {
        sessionStorage.setItem(SSO_REDIRECT_GUARD_KEY, String(Date.now()));
      } catch {
        // ignore storage errors
      }
      window.setTimeout(() => {
        window.location.replace(autoLoginUrl);
      }, 450);
    }
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initCompazplaySso);
} else {
  initCompazplaySso();
}
