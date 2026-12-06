/**
 * compazplay 메트리카 평원 (data.compazplay.com) — 공용 Google SSO 어댑터
 *
 * compazplay.com 메인 포털과 동일한 Supabase 프로젝트(sqyamqlvrhignebhtazb) 및
 * .compazplay.com 공용 쿠키(@supabase/ssr createBrowserClient)를 사용하여
 * 별도 로그인 화면 없이 포털 통합 인증 세션을 공유합니다.
 */
import { createBrowserClient } from "https://esm.sh/@supabase/ssr@0.12.7";

const SUPABASE_URL = "https://sqyamqlvrhignebhtazb.supabase.co";
const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_50UNM65oui_kMlOopjMjew_2zgVxRu-";
const PORTAL_URL = "https://www.compazplay.com";
const REDIRECT_GUARD_KEY = "cp_data_sso_redirect_ts";

function isCompazplayProdHost(hostname) {
  const host = (hostname || "").toLowerCase();
  return host === "compazplay.com" || host.endsWith(".compazplay.com");
}

function getPortalLoginUrl(forceReauth = false) {
  const current = new URL(window.location.href);
  current.searchParams.delete("requireAuth");
  const next = current.toString();
  const reauthParam = forceReauth ? "&reauth=1" : "";
  return `${PORTAL_URL}/login?next=${encodeURIComponent(next)}${reauthParam}`;
}

function getDisplayName(user) {
  if (!user) return "";
  return (
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    (user.email ? user.email.split("@")[0] : "탐험가")
  );
}

function ensureStyles() {
  if (document.getElementById("cp-sso-style")) return;
  const style = document.createElement("style");
  style.id = "cp-sso-style";
  style.textContent = `
    #cp-sso-gate {
      position: fixed;
      inset: 0;
      z-index: 9999;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      background: #140f0b;
      color: #f5efe3;
      font-family: "Pretendard", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }
    #cp-sso-gate .cp-sso-card {
      width: 100%;
      max-width: 440px;
      background: #1e1712;
      border: 1px solid rgba(212, 166, 87, 0.45);
      border-radius: 18px;
      padding: 28px 26px;
      text-align: center;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45);
    }
    #cp-sso-gate .cp-sso-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      color: #7ee3ca;
      background: rgba(45, 106, 94, 0.25);
      margin-bottom: 12px;
    }
    #cp-sso-gate h1 {
      margin: 0 0 8px;
      font-family: "Iowan Old Style", "Gowun Batang", Georgia, serif;
      font-size: 20px;
      line-height: 1.35;
    }
    #cp-sso-gate p {
      margin: 0;
      font-size: 13px;
      line-height: 1.65;
      color: #b8a58b;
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
      padding: 10px 16px;
      border-radius: 11px;
      background: #b8843b;
      color: #fffaf0;
      font-size: 13px;
      font-weight: 700;
      text-decoration: none;
    }
    #cp-sso-gate a.cp-sso-secondary {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 9px 14px;
      border-radius: 11px;
      border: 1px solid rgba(212, 166, 87, 0.35);
      background: rgba(255, 255, 255, 0.04);
      color: #e6dac3;
      font-size: 12px;
      font-weight: 600;
      text-decoration: none;
    }
    .cp-sso-emblem-link {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 52px;
      height: 52px;
      margin: 0 auto 12px;
      border-radius: 999px;
      border: 1.5px solid rgba(212, 166, 87, 0.55);
      overflow: hidden;
      transition: transform .15s, border-color .15s;
    }
    .cp-sso-emblem-link:hover {
      border-color: #f0c97a;
      transform: scale(1.04);
    }
    .cp-sso-emblem-link img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    #cp-sso-userbar {
      position: fixed;
      right: 14px;
      bottom: 14px;
      z-index: 35;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 6px 10px 6px 12px;
      border-radius: 999px;
      background: rgba(20, 15, 11, 0.92);
      border: 1px solid rgba(212, 166, 87, 0.42);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
      font-family: "Pretendard", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      font-size: 12px;
      color: #f5efe3;
    }
    #cp-sso-userbar .cp-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #48a894;
      flex: none;
    }
    #cp-sso-userbar .cp-name {
      max-width: 130px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-weight: 600;
    }
    #cp-sso-userbar button,
    #cp-sso-userbar a {
      border: 1px solid rgba(212, 166, 87, 0.32);
      background: rgba(255, 255, 255, 0.05);
      color: #e6dac3;
      border-radius: 999px;
      padding: 3px 9px;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      text-decoration: none;
    }
    #cp-sso-userbar button:hover,
    #cp-sso-userbar a:hover {
      border-color: #f0c97a;
      color: #fff;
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
  `;
  document.head.appendChild(style);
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
        <a class="cp-sso-emblem-link" href="${PORTAL_URL}" title="compazplay 메인 포털로 돌아가기" aria-label="compazplay 메인 포털로 돌아가기">
          <img src="/assets/compaz-icon.png" alt="compazplay" />
        </a>
        <div class="cp-sso-pill">compazplay 통합 인증 연동</div>
        <h1>메트리카 평원 입장을 확인하고 있습니다</h1>
        <p>메인 포털(compazplay.com)의 통합 인증 세션을 불러오는 중입니다...</p>
      </div>
    `;
  } else {
    gate.innerHTML = `
      <div class="cp-sso-card">
        <a class="cp-sso-emblem-link" href="${PORTAL_URL}" title="compazplay 메인 포털로 돌아가기" aria-label="compazplay 메인 포털로 돌아가기">
          <img src="/assets/compaz-icon.png" alt="compazplay" />
        </a>
        <div class="cp-sso-pill">compazplay 통합 인증 연동</div>
        <h1>메인 포털 로그인이 필요합니다</h1>
        <p>메트리카 평원은 별도 가입 없이 <strong>compazplay.com</strong>의 통합 계정으로 이용합니다. 잠시 후 포털 로그인 화면으로 이동합니다.</p>
        <div class="cp-sso-actions">
          <a class="cp-sso-primary" href="${loginUrl}">compazplay에서 로그인하기</a>
          <a class="cp-sso-secondary" href="${PORTAL_URL}">compazplay.com 포털로 이동</a>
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
  bar.innerHTML = `
    <span class="cp-dot" aria-hidden="true"></span>
    <span class="cp-name" title="${user.email || name}">${name}</span>
    <a class="cp-sso-portal-link" href="${PORTAL_URL}" title="compazplay 메인 포털로 돌아가기" aria-label="compazplay 메인 포털로 돌아가기"><img src="/assets/compaz-icon.png" alt="" /><span>포털</span></a>
    <button type="button" id="cp-sso-signout">로그아웃</button>
  `;

  const signoutBtn = document.getElementById("cp-sso-signout");
  if (signoutBtn) {
    signoutBtn.addEventListener("click", async () => {
      try {
        await supabase.auth.signOut();
      } finally {
        window.location.href = getPortalLoginUrl();
      }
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
    if (!error && data?.user) {
      try {
        sessionStorage.removeItem(REDIRECT_GUARD_KEY);
      } catch {
        // ignore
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
      const lastTs = Number(sessionStorage.getItem(REDIRECT_GUARD_KEY) || "0");
      recentlyRedirected = Date.now() - lastTs < 12000;
    } catch {
      recentlyRedirected = false;
    }

    const loginUrl = getPortalLoginUrl(recentlyRedirected);
    renderGate("unauthenticated", loginUrl);

    if (!recentlyRedirected) {
      try {
        sessionStorage.setItem(REDIRECT_GUARD_KEY, String(Date.now()));
      } catch {
        // ignore
      }
      window.setTimeout(() => {
        window.location.replace(loginUrl);
      }, 450);
    }
  }
}

initCompazplaySso();
