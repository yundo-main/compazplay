"use client";

import { useEffect } from "react";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    console.error("[CompaZ GlobalError]", error);
  }, [error]);

  return (
    <html lang="ko">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
          backgroundColor: "#0d1b24",
          backgroundImage:
            "radial-gradient(circle at 50% 25%, rgba(201, 162, 82, 0.16), transparent 55%), radial-gradient(circle at 80% 85%, rgba(184, 135, 60, 0.1), transparent 45%)",
          color: "#f4ebd9",
          fontFamily:
            '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif',
        }}
      >
        <main
          role="alert"
          style={{
            width: "100%",
            maxWidth: "520px",
            borderRadius: "18px",
            border: "1px solid rgba(201, 162, 82, 0.42)",
            backgroundColor: "#122633",
            padding: "40px 32px",
            textAlign: "center",
            boxShadow: "0 24px 64px rgba(4, 10, 15, 0.65)",
          }}
        >
          {/* Antique Brass Compass Emblem */}
          <div
            style={{
              width: "76px",
              height: "76px",
              margin: "0 auto 20px",
              borderRadius: "9999px",
              border: "1px solid rgba(201, 162, 82, 0.5)",
              backgroundColor: "#0d1b24",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg
              width="48"
              height="48"
              viewBox="0 0 120 120"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="60" cy="60" r="50" stroke="#c9a252" strokeWidth="2" strokeOpacity="0.65" />
              <circle
                cx="60"
                cy="60"
                r="40"
                stroke="#b8873c"
                strokeWidth="1.2"
                strokeDasharray="4 4"
                strokeOpacity="0.7"
              />
              <polygon points="60,20 67,56 60,60 53,56" fill="#c9a252" />
              <polygon points="60,100 67,64 60,60 53,64" fill="#b8873c" fillOpacity="0.5" />
              <circle cx="60" cy="60" r="5" fill="#0d1b24" stroke="#f4ebd9" strokeWidth="2" />
            </svg>
          </div>

          <p
            style={{
              margin: "0 0 8px",
              fontSize: "11px",
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              color: "#c9a252",
              fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
            }}
          >
            COMPAZ · CRITICAL NAVIGATION FAULT
          </p>

          <h1
            style={{
              margin: "0 0 12px",
              fontSize: "24px",
              lineHeight: 1.35,
              fontWeight: 700,
              color: "#f4ebd9",
              fontFamily: '"Iowan Old Style", "Gowun Batang", "AppleMyungjo", Georgia, serif',
            }}
          >
            아스트롤라베 항해 장치가 잠시 멈췄습니다
          </h1>

          <p
            style={{
              margin: "0 0 24px",
              fontSize: "14px",
              lineHeight: 1.65,
              color: "#ede2cc",
              opacity: 0.86,
            }}
          >
            예기치 못한 치명적 오류가 발생하여 포털 화면을 불러오지 못했습니다.
            <br />
            아래 버튼으로 항로를 다시 시도하거나 아스트롤라베 환성으로 귀환해 보세요.
          </p>

          {error?.digest ? (
            <div
              style={{
                margin: "0 auto 24px",
                padding: "10px 14px",
                borderRadius: "10px",
                border: "1px solid rgba(201, 162, 82, 0.28)",
                backgroundColor: "#0d1b24",
                fontSize: "12px",
                color: "#ede2cc",
                fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
              }}
            >
              항해 기록 코드 (Digest): <strong style={{ color: "#c9a252" }}>{error.digest}</strong>
            </div>
          ) : null}

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "12px",
              justifyContent: "center",
            }}
          >
            <button
              type="button"
              onClick={() => reset()}
              style={{
                cursor: "pointer",
                padding: "11px 22px",
                borderRadius: "10px",
                border: "1px solid #c9a252",
                backgroundColor: "#b8873c",
                color: "#0d1b24",
                fontWeight: 700,
                fontSize: "14px",
              }}
            >
              다시 시도
            </button>

            <button
              type="button"
              onClick={() => {
                window.location.href = "/";
              }}
              style={{
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "11px 22px",
                borderRadius: "10px",
                border: "1px solid rgba(201, 162, 82, 0.48)",
                backgroundColor: "#0d1b24",
                color: "#f4ebd9",
                fontWeight: 600,
                fontSize: "14px",
              }}
            >
              아스트롤라베 환성으로 귀환
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
