import type { Metadata } from "next";
import { resolveMetadataBase } from "@/lib/validators";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: resolveMetadataBase(process.env.NEXT_PUBLIC_SITE_URL),
  title: "compazplay — 통합 교육 포털",
  description: "하나의 통합 인증 계정으로 compazplay 교육 사이트와 실습 환경에 접속하는 교육 포털입니다.",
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
