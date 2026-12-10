/**
 * compazplay 통합 관리자 전 권역 콘텐츠 통제 게이트 (Fallback-First)
 * realmKey: "hyperia" — 아스키아 행성 · 히페리아 대륙
 */
(function applyHyperiaRealmGate() {
  const REALM_KEY = "hyperia";
  const REALM_TITLE = "히페리아 대륙";
  const PLANET_HREF = "/planets/asciia";
  const PLANET_LABEL = "아스키아 행성으로";

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function isSafeResourceUrl(url) {
    return typeof url === "string" && /^(https?:\/\/|\.?\/)/i.test(url.trim());
  }

  async function run() {
    try {
      const host = (window.location.hostname || "").toLowerCase();
      const isPortalOrigin =
        host === "compazplay.com" ||
        host === "www.compazplay.com" ||
        host === "localhost" ||
        host === "127.0.0.1";
      const apiBase = isPortalOrigin ? "" : "https://www.compazplay.com";
      const res = await fetch(`${apiBase}/api/realms/manifest?realm=${REALM_KEY}`, {
        credentials: "include",
      });
      if (!res.ok) return;
      const data = await res.json();
      window.__COMPAZ_REALM_MANIFEST_HYPERIA__ = data;
      window.dispatchEvent(
        new CustomEvent("compaz:realm-manifest", { detail: { realm: REALM_KEY, data } }),
      );

      if (data && data.accessible === false) {
        const overlay = document.createElement("div");
        overlay.style.cssText =
          "position:fixed;inset:0;z-index:9999;background:rgba(22,25,32,0.96);color:#f7f1e5;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;";
        overlay.innerHTML = `<div style="max-width:420px;border:1px solid rgba(201,150,72,0.55);background:#1f242e;border-radius:16px;padding:24px;">
          <h2 style="color:#f0c97a;font-size:18px;margin:0 0 8px;">${REALM_TITLE} 권역이 현재 제한되어 있습니다</h2>
          <p style="color:#c2ccd6;font-size:13px;line-height:1.6;margin:0 0 16px;">${escapeHtml(
            data.noticeBanner || "총괄 관리자에 의해 이 권역의 접근이 잠금 또는 지정 반 전용으로 설정되어 있습니다.",
          )}</p>
          <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
            <a href="${PLANET_HREF}" style="display:inline-block;padding:8px 14px;border-radius:10px;border:1px solid rgba(240,201,122,0.6);background:#253746;color:#f7f1e5;font-weight:700;font-size:12px;text-decoration:none;">${PLANET_LABEL}</a>
            <a href="/hyperia" style="display:inline-block;padding:8px 16px;border-radius:10px;border:1px solid #f0c97a;background:#8b5e24;color:#fffaf0;font-weight:700;font-size:12px;text-decoration:none;">성해 지도로 돌아가기</a>
          </div>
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
          if (unit.unit_type === "guide") {
            guideUnits.push({
              title: typeof unit.title === "string" && unit.title.trim() ? unit.title.trim() : unit.unit_key,
              summary: typeof unit.summary === "string" ? unit.summary : "",
              resourceUrl,
            });
          }
        }
      }

      if (data?.noticeBanner || guideUnits.length > 0) {
        const stack = document.createElement("div");
        stack.style.cssText =
          "position:fixed;top:54px;left:50%;transform:translateX(-50%);z-index:60;display:flex;flex-direction:column;align-items:center;gap:6px;max-width:calc(100vw - 320px);pointer-events:none;";

        if (data?.noticeBanner) {
          const bar = document.createElement("div");
          bar.style.cssText =
            "pointer-events:auto;background:rgba(24,29,39,0.95);border:1px solid rgba(240,201,122,0.62);color:#ffe8b3;padding:6px 14px;border-radius:999px;font-size:12px;font-weight:600;box-shadow:0 4px 14px rgba(0,0,0,0.35);";
          bar.textContent = `공지: ${data.noticeBanner}`;
          stack.appendChild(bar);
        }

        if (guideUnits.length > 0) {
          const guideBar = document.createElement("div");
          guideBar.style.cssText =
            "pointer-events:auto;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px;background:rgba(22,26,34,0.92);backdrop-filter:blur(8px);border:1px solid rgba(201,150,72,0.55);color:#f7f1e5;padding:4px 12px;border-radius:999px;font-size:11.5px;box-shadow:0 4px 14px rgba(0,0,0,0.35);";
          const label = document.createElement("span");
          label.style.cssText = "color:#c99648;font-weight:700;";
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
  }

  run();
})();
