// 레슨 형식 (dev-plan E1). 단원별 커리큘럼의 한 과제 — 시작 토폴로지와
// 완료 조건(Check)의 나열이다. 채점기(grader, E2)가 Check를 평가한다.

import { REASON_CODES, validateDocument, type ReasonCode, type TopologyDocument } from "@ping9/shared";
import { z } from "zod";

/** 장비 참조 — 레슨 안에서 장비는 이름으로 가리킨다 (학생이 보는 이름과 같다) */
const deviceName = z.string().min(1).max(64);

/** 완료 조건 — 순서대로 평가된다 */
export const checkSchema = z.discriminatedUnion("kind", [
  // from 장비 콘솔에서 to(IP 또는 장비 이름)로 ping이 성공한다
  z.object({ kind: z.literal("ping"), from: deviceName, to: z.string().min(1), expect: z.enum(["success", "fail"]).optional() }),
  // 장비의 라우팅 표에 이 네트워크로 가는 경로가 있다. mask가 있으면 마스크까지 같아야 한다 —
  // 요약 경로(수퍼넷)와 개별 경로를 구별한다 (E6.32)
  z.object({ kind: z.literal("route"), device: deviceName, network: z.string().min(1), mask: z.string().min(1).optional() }),
  // 추적에 이 이유 코드의 이벤트가 남는다 (예: ARP_REQUEST_SENT)
  z.object({ kind: z.literal("trace"), code: z.string().min(1) }),
  // 두 장비의 포트 사이에 링크가 있다
  z.object({
    kind: z.literal("link"),
    a: z.object({ device: deviceName, port: z.string().min(1) }),
    b: z.object({ device: deviceName, port: z.string().min(1) }),
  }),
  // 장비의 이 포트에 이 주소가 설정돼 있다 (PC의 ip/config나 라우터의 interface)
  z.object({ kind: z.literal("ip"), device: deviceName, port: z.string().min(1), ip: z.string().min(1), mask: z.string().min(1) }),
]);
export type Check = z.infer<typeof checkSchema>;

export const lessonSchema = z.object({
  /** "n1-first-ping" — URL·진도 키로 쓴다 */
  id: z.string().regex(/^[a-z0-9-]+$/),
  /** "n1-basics" — 커리큘럼 단원 id */
  unit: z.string().regex(/^[a-z0-9-]+$/),
  /** 단원 안 순서 */
  order: z.number().int().positive(),
  title: z.string().min(1),
  /** 목록 카드에 보이는 한 줄 요약 */
  summary: z.string().min(1),
  /** 난이도 — 카드·플레이어의 배지 (designed-to-scale의 level) */
  level: z.enum(["beginner", "intermediate", "advanced", "expert"]).optional(),
  /** 레슨 형태 — 기본은 "build"(처음부터 만들기). "debug"는 잘못 설정된 토폴로지를 제시하고
   *  학생이 원인을 찾아 고치는 "오류 찾기" 레슨 (E6.25) */
  mode: z.enum(["build", "debug"]).optional(),
  /** 분류 태그 — 검색·목록 칩에 표시. 계층 트랙은 "네트워크 모델" (E6.65) */
  tags: z.array(z.string().min(1)).optional(),
  /** 예상 소요 시간(분) */
  minutes: z.number().int().positive().optional(),
  /** 학습 목표 — 레슨 시작 시 보이는 목록, step은 해당 목표가 다뤄지는 단계 번호(1-based) */
  goals: z.array(z.object({ text: z.string().min(1), step: z.number().int().positive() })).optional(),
  /** 단계 안내 — 학생이 순서대로 넘기는 안내 카드 (마크다운 허용, hint는 접는 힌트).
   *  quiz가 있으면 그 단계는 선택지 문제 — 정답을 맞혀야 다음으로 넘어간다 */
  steps: z.array(z.object({
    /** 짧은 단계 제목 — 네비·제목줄에 보인다 */
    short: z.string().optional(),
    /** 챕터 이름 — 같은 챕터의 단계들을 묶어 보여 준다 */
    chapter: z.string().optional(),
    text: z.string().min(1),
    hint: z.string().optional(),
    /** 강조 박스 — 본문과 별도로 눈에 띄는 팁/경고 */
    callout: z.object({
      kind: z.enum(["tip", "warn", "note"]),
      text: z.string().min(1),
    }).optional(),
    /** 선택지 문제 — text가 질문, choices는 보기, answer는 정답의 인덱스 (E6.130) */
    quiz: z.object({
      choices: z.array(z.string().min(1)).min(2),
      answer: z.number().int().nonnegative(),
      /** 오답을 골랐을 때 보여 주는 설명 */
      explain: z.string().optional(),
    }).optional(),
  })).min(1),
  /** 시작 토폴로지 — 엔진의 Document와 같은 형식. shared의 topologyDocumentSchema는
   *  내부용이라 여기선 `validateDocument`로 검증한다.
   *  없으면 시뮬레이터를 쓰지 않는 퀴즈 레슨 — 플레이어가 캔버스 없이 단계만 보여 준다 */
  startDocument: z.custom<TopologyDocument>((value) => validateDocument(value).ok).optional(),
  checks: z.array(checkSchema).min(1).optional(),
}).superRefine((lesson, ctx) => {
  if (lesson.startDocument === undefined) {
    // 시뮬레이터 없는 레슨은 선택지 문제가 최소 하나 있어야 완료할 수 있다
    if (!lesson.steps.some((step) => step.quiz !== undefined)) {
      ctx.addIssue({ code: "custom", path: ["steps"], message: "startDocument가 없으면 quiz 단계가 하나 이상 필요해요" });
    }
    if (lesson.checks !== undefined) {
      ctx.addIssue({ code: "custom", path: ["checks"], message: "퀴즈 레슨에는 checks를 두지 않아요" });
    }
  } else if (lesson.checks === undefined) {
    ctx.addIssue({ code: "custom", path: ["checks"], message: "시뮬레이터 레슨에는 checks가 필요해요" });
  }
  for (const [index, step] of lesson.steps.entries()) {
    if (step.quiz !== undefined && step.quiz.answer >= step.quiz.choices.length) {
      ctx.addIssue({ code: "custom", path: ["steps", index, "quiz", "answer"], message: "answer가 choices 범위를 벗어났어요" });
    }
  }
});
export type Lesson = z.infer<typeof lessonSchema>;

/** 레슨을 정의하고 검증한다 — JSON 데이터든 코드든 잘못된 내용은 정의 시점에 걸린다 */
export function defineLesson(input: unknown): Lesson {
  return lessonSchema.parse(input);
}

/** 이유 코드 문자열이 엔진의 ReasonCode인지 — trace 체크의 오타를 정의 시점에 잡는다 */
const REASON_CODE_SET = new Set<string>(REASON_CODES);
export function isReasonCode(code: string): code is ReasonCode {
  return REASON_CODE_SET.has(code);
}
