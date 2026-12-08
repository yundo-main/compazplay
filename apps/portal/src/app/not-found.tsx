import Link from "next/link";
import { Compass, MapPin, Users } from "lucide-react";

export default function NotFound() {
  return (
    <main
      className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#0d1b24] px-6 py-16 text-[#f4ebd9]"
      style={{
        backgroundImage:
          "radial-gradient(circle at 50% 30%, rgba(201, 162, 82, 0.15), transparent 52%), radial-gradient(circle at 82% 78%, rgba(45, 106, 94, 0.16), transparent 44%), linear-gradient(to right, rgba(201, 162, 82, 0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(201, 162, 82, 0.05) 1px, transparent 1px)",
        backgroundSize: "100% 100%, 100% 100%, 36px 36px, 36px 36px",
      }}
    >
      <section className="relative w-full max-w-xl rounded-2xl border border-[#c9a252]/40 bg-[#122633]/95 p-8 text-center shadow-[0_24px_64px_rgba(4,10,15,0.62)] sm:p-11">
        {/* Corner ornaments */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 left-3 h-3.5 w-3.5 border-t-2 border-l-2 border-[#c9a252]/70"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 right-3 h-3.5 w-3.5 border-t-2 border-r-2 border-[#c9a252]/70"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 left-3 h-3.5 w-3.5 border-b-2 border-l-2 border-[#c9a252]/70"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 bottom-3 h-3.5 w-3.5 border-r-2 border-b-2 border-[#c9a252]/70"
        />

        {/* Brass astrolabe 404 emblem */}
        <div className="mx-auto mb-5 flex h-24 w-24 items-center justify-center rounded-full border border-[#c9a252]/45 bg-[#0d1b24] shadow-[inset_0_0_24px_rgba(201,162,82,0.16)]">
          <svg
            viewBox="0 0 120 120"
            className="h-20 w-20"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="60" cy="60" r="52" stroke="#c9a252" strokeOpacity="0.45" strokeWidth="1.4" />
            <circle
              cx="60"
              cy="60"
              r="42"
              stroke="#b8873c"
              strokeOpacity="0.65"
              strokeWidth="1.1"
              strokeDasharray="4 5"
            />
            <line x1="60" y1="8" x2="60" y2="18" stroke="#c9a252" strokeWidth="1.6" />
            <line x1="60" y1="102" x2="60" y2="112" stroke="#c9a252" strokeWidth="1.6" />
            <line x1="8" y1="60" x2="18" y2="60" stroke="#c9a252" strokeWidth="1.6" />
            <line x1="102" y1="60" x2="112" y2="60" stroke="#c9a252" strokeWidth="1.6" />
            <text
              x="60"
              y="66"
              textAnchor="middle"
              fill="#f4ebd9"
              fontSize="24"
              fontWeight="700"
              fontFamily="Georgia, serif"
            >
              404
            </text>
          </svg>
        </div>

        <p className="font-mono text-[11px] tracking-[0.24em] text-[#c9a252] uppercase">
          UNCHARTED SEA · ROUTE 404
        </p>

        <h1 className="font-display mt-2 text-2xl font-bold tracking-tight text-[#f4ebd9] sm:text-3xl">
          미개척 항로에 도착했습니다
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-[#ede2cc]/85">
          요청하신 좌표는 아직 비나리아 대양의 해도에 기록되지 않았거나 항로가 이동되었습니다.
          <br className="hidden sm:inline" /> 아스트롤라베 환성으로 귀환하거나 아래 거점에서 탐험을 이어가 보세요.
        </p>

        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#c9a252] bg-[#b8873c] px-4 py-3 text-sm font-semibold text-[#0d1b24] transition-colors hover:bg-[#c9a252] sm:col-span-3"
          >
            <Compass className="h-4 w-4" />
            아스트롤라베 환성으로 귀환
          </Link>

          <Link
            href="/expedition/nearfield"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#c9a252]/40 bg-[#0d1b24] px-4 py-2.5 text-sm font-medium text-[#f4ebd9] transition-colors hover:border-[#c9a252] hover:bg-[#173040] sm:col-span-2"
          >
            <MapPin className="h-4 w-4 text-[#c9a252]" />
            근교 답사
          </Link>

          <Link
            href="/muster"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#c9a252]/40 bg-[#0d1b24] px-4 py-2.5 text-sm font-medium text-[#f4ebd9] transition-colors hover:border-[#c9a252] hover:bg-[#173040]"
          >
            <Users className="h-4 w-4 text-[#c9a252]" />
            집결소
          </Link>
        </div>
      </section>
    </main>
  );
}
