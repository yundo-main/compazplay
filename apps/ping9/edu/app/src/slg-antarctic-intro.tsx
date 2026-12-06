import { useEffect, useState } from "react";

interface AntarcticSlgIntroProps {
  readonly open: boolean;
  readonly explorerName: string;
  readonly totalLessons: number;
  readonly totalPassed: number;
  readonly onComplete: () => void;
}

const SLIDES = [
  {
    eyebrow: "PROLOGUE · I",
    title: "남극 Ping9 기지에 입항하신 것을 환영합니다",
    body: "빙하 너머 6개의 극지 통신 거점이 하나의 거대한 네트워크 항로로 연결되어 있습니다. 석조 등대 관측소부터 빙벽 방화벽 요새까지, 모든 통신선의 안전이 지휘관님의 설계에 달려 있습니다.",
  },
  {
    eyebrow: "PROLOGUE · II",
    title: "실제 패킷과 라우터로 증명하는 남극 전술 실습",
    body: "지도 위의 6개 거점을 선택해 기초(N1~N2)·스위치·라우팅·서비스·보안 요새·계층 탑의 과제를 확인하고, 클릭 한 번으로 네트워크 시뮬레이터에 출항해 직접 토폴로지를 구축하고 자동 채점을 받아보세요.",
  },
  {
    eyebrow: "PROLOGUE · III",
    title: "한결 통신 대장 & 핑구와 함께 출항을 시작하세요",
    body: "우측 전술 패널에서 오늘의 과제와 거점 진행률을 확인하고, 하단 '출정' 버튼으로 지금 이어서 할 실습에 즉시 돌입할 수 있습니다. 준비되셨다면 남극 지휘소를 열어 보겠습니다.",
  },
] as const;

export function AntarcticSlgIntro({
  open,
  explorerName,
  totalLessons,
  totalPassed,
  onComplete,
}: AntarcticSlgIntroProps) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!open) return;
    setStep(0);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        onComplete();
      } else if (ev.key === "Enter" || ev.key === " " || ev.key === "ArrowRight") {
        ev.preventDefault();
        setStep((prev) => {
          if (prev >= SLIDES.length - 1) {
            onComplete();
            return prev;
          }
          return prev + 1;
        });
      } else if (ev.key === "ArrowLeft") {
        setStep((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onComplete]);

  if (!open) return null;

  const slide = SLIDES[step] ?? SLIDES[0];
  const isLast = step >= SLIDES.length - 1;

  return (
    <div className="p9-slg-intro" role="dialog" aria-modal="true" aria-label="남극 Ping9 기지 오프닝 인트로">
      <div className="p9-slg-intro-card">
        <div className="p9-slg-intro-hero">
          <img src="/images/ping9-antarctic-map.jpg" alt="남극 Ping9 기지 전술 지도" />
          <div className="p9-slg-intro-hero-overlay">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
              <span className="p9-slg-zone-tag">남극 Ping9 기지 · {slide.eyebrow}</span>
              <button type="button" className="p9-slg-hud-btn" onClick={onComplete}>
                건너뛰기 ✕
              </button>
            </div>
            <div style={{ fontSize: 11.5, color: "#bcecff", fontFamily: "var(--mono)" }}>
              탐험가 {explorerName} · 현재 통과 {totalPassed}/{totalLessons} 레슨
            </div>
          </div>
        </div>

        <div className="p9-slg-intro-body">
          <img
            src="/images/ping9-commander.png"
            alt="한결 통신 대장과 핑구"
            className="p9-slg-intro-portrait"
          />
          <div className="p9-slg-intro-copy">
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span className="p9-slg-nameplate">한결 &amp; 핑구</span>
              <span className="p9-slg-role">남극 기지 통신 지휘관</span>
            </div>
            <h2>{slide.title}</h2>
            <p>{slide.body}</p>

            <div className="p9-slg-intro-foot">
              <div className="p9-slg-intro-dots" aria-hidden="true">
                {SLIDES.map((_, idx) => (
                  <span key={idx} className={`p9-slg-intro-dot${idx <= step ? " on" : ""}`} />
                ))}
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                {step > 0 && (
                  <button
                    type="button"
                    className="p9-slg-hud-btn"
                    onClick={() => setStep((s) => Math.max(0, s - 1))}
                  >
                    ← 이전
                  </button>
                )}
                <button
                  type="button"
                  className="p9-slg-cta-primary"
                  onClick={() => {
                    if (isLast) onComplete();
                    else setStep((s) => s + 1);
                  }}
                >
                  {isLast ? "남극 기지 지휘소 열기 →" : "다음 브리핑 →"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
