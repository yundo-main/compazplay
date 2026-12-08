"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Compass, RotateCcw, ShieldAlert, Tent } from "lucide-react";

interface ErrorBoundaryProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorBoundaryProps) {
  useEffect(() => {
    console.error("[CompaZ RouteError]", error);
  }, [error]);

  return (
    <main
      role="alert"
      className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#0d1b24] px-6 py-16 text-[#f4ebd9]"
      style={{
        backgroundImage:
          "radial-gradient(circle at 50% 28%, rgba(201, 162, 82, 0.14), transparent 52%), radial-gradient(circle at 16% 84%, rgba(184, 135, 60, 0.1), transparent 44%), linear-gradient(to right, rgba(201, 162, 82, 0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(201, 162, 82, 0.05) 1px, transparent 1px)",
        backgroundSize: "100% 100%, 100% 100%, 36px 36px, 36px 36px",
      }}
    >
      <section className="relative w-full max-w-lg rounded-2xl border border-[#c9a252]/40 bg-[#122633]/95 p-8 text-center shadow-[0_24px_64px_rgba(4,10,15,0.62)] sm:p-10">
        {/* Antique brass corner accents */}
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

        {/* Compass Error Emblem */}
        <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full border border-[#c9a252]/45 bg-[#0d1b24] shadow-[inset_0_0_24px_rgba(201,162,82,0.14)]">
          <div className="relative flex items-center justify-center">
            <Compass className="h-10 w-10 text-[#c9a252]" strokeWidth={1.6} />
            <ShieldAlert
              className="absolute -right-2 -bottom-2 h-5 w-5 rounded-full bg-[#0d1b24] p-0.5 text-[#e2a452]"
              strokeWidth={2}
            />
          </div>
        </div>

        <p className="font-mono text-[11px] tracking-[0.22em] text-[#c9a252] uppercase">
          COMPAZ · TEMPORARY ROUTE DISRUPTION
        </p>

        <h1 className="font-display mt-2 text-2xl font-bold tracking-tight text-[#f4ebd9] sm:text-[26px]">
          항로 통신이 잠시 흔들렸습니다
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-[#ede2cc]/85">
          페이지를 불러오거나 데이터 저장소와 통신하는 과정에서 일시적인 장애가 발생했습니다.
          <br className="hidden sm:inline" /> 잠시 후 다시 시도하거나 세계 지도·컴파즈 쉘터로 이동해 보세요.
        </p>

        {error?.digest ? (
          <div className="mt-5 rounded-xl border border-[#c9a252]/30 bg-[#0d1b24]/90 px-4 py-2.5 text-left font-mono text-xs text-[#ede2cc]/80">
            <span className="text-[#c9a252]">오류 다이제스트</span>
            <p className="mt-1 break-all text-[#f4ebd9]">{error.digest}</p>
          </div>
        ) : null}

        <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:justify-center">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#c9a252] bg-[#b8873c] px-5 py-2.5 text-sm font-semibold text-[#0d1b24] transition-colors hover:bg-[#c9a252]"
          >
            <RotateCcw className="h-4 w-4" />
            다시 시도
          </button>

          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#c9a252]/45 bg-[#0d1b24] px-5 py-2.5 text-sm font-medium text-[#f4ebd9] transition-colors hover:border-[#c9a252] hover:bg-[#173040]"
          >
            <Compass className="h-4 w-4 text-[#c9a252]" />
            세계 지도로 돌아가기
          </Link>

          <Link
            href="/shelter"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#c9a252]/30 bg-[#122633] px-5 py-2.5 text-sm font-medium text-[#ede2cc] transition-colors hover:border-[#c9a252]/65 hover:text-[#f4ebd9]"
          >
            <Tent className="h-4 w-4 text-[#c9a252]" />
            쉘터로 이동
          </Link>
        </div>
      </section>
    </main>
  );
}
