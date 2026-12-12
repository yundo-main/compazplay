import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "북극 Git 보관소 · 통합 전략 아카데미 | 컴파즈",
  description:
    "북극 Git 보관소 17개 조우 턴이 단일 전략판(/git)에 통합되었습니다. 북극 Git 보관소로 이동합니다.",
};

/**
 * SPEC-006 (Zero Separate-Course Rule):
 * "레슨은 별도의 과정이 되지 않는다. 전략판 거점을 점령하는 플레이 자체가 곧 학습·실습·디버깅이다."
 * 기존 `/north-pole/lessons` 북마크·링크 호환을 위해 통합 Git SLG 아카데미(`/git`)로 리다이렉트합니다.
 */
export default function NorthPoleGitLessonsRedirectPage() {
  redirect("/git");
}
