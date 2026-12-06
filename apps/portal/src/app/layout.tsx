import type { Metadata } from "next";
import { resolveMetadataBase } from "@/lib/validators";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: resolveMetadataBase(process.env.NEXT_PUBLIC_SITE_URL),
  title: "컴파즈 (CompaZ) — 탐험의 세계 · 아스트롤라베 환성",
  description: "중세의 나침반과 현대의 기술 대륙이 이어진 컴파즈(CompaZ) 세계의 통합 교육 포털입니다.",
  icons: {
    icon: "/images/compaz-traveler-emblem.jpg",
    apple: "/images/compaz-traveler-emblem.jpg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
