export interface PortalRouteLoadingProps {
  /** 상단 구역 배지 텍스트 (예: "ASTROLABE CITADEL") */
  badge: string;
  /** 메인 안내 제목 (예: "아스트롤라베 환성 항로를 펼치는 중입니다") */
  title: string;
  /** 보조 설명 문구 */
  description: string;
  /** 하단 상태 힌트 (선택) */
  hint?: string;
}

export function PortalRouteLoading({
  badge,
  title,
  description,
  hint = "나침반 바늘이 좌표를 정렬하고 있습니다. 잠시만 기다려 주세요.",
}: PortalRouteLoadingProps) {
  return (
    <main
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#0d1b24] px-6 py-16 text-[#f4ebd9]"
      style={{
        backgroundImage:
          "radial-gradient(circle at 50% 34%, rgba(201, 162, 82, 0.14), transparent 52%), radial-gradient(circle at 18% 82%, rgba(45, 106, 94, 0.16), transparent 44%), linear-gradient(to right, rgba(201, 162, 82, 0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(201, 162, 82, 0.05) 1px, transparent 1px)",
        backgroundSize: "100% 100%, 100% 100%, 36px 36px, 36px 36px",
      }}
    >
      <div className="relative w-full max-w-md rounded-2xl border border-[#c9a252]/35 bg-[#122633]/92 px-8 py-10 text-center shadow-[0_24px_60px_rgba(4,10,15,0.62)]">
        {/* Corner brass ornaments */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 left-3 h-3 w-3 border-t-2 border-l-2 border-[#c9a252]/65"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 right-3 h-3 w-3 border-t-2 border-r-2 border-[#c9a252]/65"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 left-3 h-3 w-3 border-b-2 border-l-2 border-[#c9a252]/65"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 bottom-3 h-3 w-3 border-r-2 border-b-2 border-[#c9a252]/65"
        />

        {/* Rotating antique brass compass SVG */}
        <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full border border-[#c9a252]/40 bg-[#0d1b24]/90 shadow-[inset_0_0_24px_rgba(201,162,82,0.14)]">
          <svg
            viewBox="0 0 120 120"
            className="h-20 w-20"
            aria-hidden="true"
            fill="none"
          >
            {/* Outer astrolabe ring */}
            <circle
              cx="60"
              cy="60"
              r="52"
              stroke="#c9a252"
              strokeOpacity="0.45"
              strokeWidth="1.4"
            />
            <circle
              cx="60"
              cy="60"
              r="45"
              stroke="#b8873c"
              strokeOpacity="0.65"
              strokeWidth="1"
              strokeDasharray="3 5"
              className="compaz-armillary-orbit"
            />
            {/* Cardinal ticks */}
            <g stroke="#c9a252" strokeWidth="1.5" strokeLinecap="round">
              <line x1="60" y1="7" x2="60" y2="15" />
              <line x1="60" y1="105" x2="60" y2="113" />
              <line x1="7" y1="60" x2="15" y2="60" />
              <line x1="105" y1="60" x2="113" y2="60" />
            </g>
            {/* Rotating compass rose & needle */}
            <g className="motion-safe:animate-[spin_9s_linear_infinite] origin-center">
              <polygon
                points="60,20 67,56 60,60 53,56"
                fill="#c9a252"
                stroke="#f4ebd9"
                strokeOpacity="0.5"
                strokeWidth="0.8"
              />
              <polygon
                points="60,100 67,64 60,60 53,64"
                fill="#b8873c"
                fillOpacity="0.55"
                stroke="#c9a252"
                strokeOpacity="0.45"
                strokeWidth="0.8"
              />
              <polygon
                points="26,60 55,55 60,60 55,65"
                fill="#ede2cc"
                fillOpacity="0.35"
              />
              <polygon
                points="94,60 65,55 60,60 65,65"
                fill="#ede2cc"
                fillOpacity="0.35"
              />
            </g>
            {/* Center brass rivet */}
            <circle cx="60" cy="60" r="5" fill="#0d1b24" stroke="#c9a252" strokeWidth="2" />
            <circle cx="60" cy="60" r="1.8" fill="#f4ebd9" />
          </svg>
        </div>

        <p className="mb-2 font-mono text-[11px] tracking-[0.22em] text-[#c9a252] uppercase">
          {badge}
        </p>
        <h1 className="font-display text-xl font-semibold tracking-tight text-[#f4ebd9] sm:text-2xl">
          {title}
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[#ede2cc]/80">
          {description}
        </p>

        <div className="mt-6 flex items-center justify-center gap-2 text-xs text-[#c9a252]/85">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#c9a252] motion-safe:animate-pulse" />
          <span>{hint}</span>
        </div>
      </div>
    </main>
  );
}
