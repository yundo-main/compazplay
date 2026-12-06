// 학습 경로(lessonPath) — 단계별 지도·이어서 학습·다음 레슨이 쓰는 순서 (E6.138)
import { describe, expect, it } from "vitest";
import { LESSONS } from "@ping9/edu-core";
import { lessonPath, LEVEL_ORDER } from "./lesson-list";

describe("lessonPath", () => {
  const path = lessonPath(LESSONS);

  it("초급이 전부 앞에 오고 중급·고급·심화가 뒤에 온다", () => {
    const levels = path.map<string>((lesson) => lesson.level ?? "expert");
    for (const level of LEVEL_ORDER) {
      const first = levels.indexOf(level);
      const last = levels.lastIndexOf(level);
      for (let i = first; i <= last; i += 1) expect(levels[i]).toBe(level);
    }
  });

  it("초급 마지막의 다음은 중급이다 — 배열 순서를 쓰면 초급으로 역행한다", () => {
    const lastBeginner = path.map((lesson) => lesson.level).lastIndexOf("beginner");
    expect(path[lastBeginner + 1]!.level).toBe("intermediate");
  });

  it("배열 순서와 달리 난이도가 역행하지 않는다", () => {
    for (let i = 1; i < path.length; i += 1) {
      const prev = LEVEL_ORDER.indexOf(path[i - 1]!.level ?? "expert");
      const cur = LEVEL_ORDER.indexOf(path[i]!.level ?? "expert");
      expect(cur).toBeGreaterThanOrEqual(prev);
    }
  });
});
