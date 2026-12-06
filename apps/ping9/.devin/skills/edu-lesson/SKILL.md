---
name: edu-lesson
description: PING9 Edu 레슨 JSON 형식. 레슨·퀴즈 문제를 새로 만들 때 사용 — 시뮬레이터 레슨(토폴로지+checks)과 퀴즈 레슨(startDocument 없음+선택지) 두 종류가 있다. 등록·트랙 배치·검증 절차를 다룬다.
---

# Edu 레슨 형식

레슨은 `edu/core/src/lessons/*.json`의 JSON 데이터다 — 코드가 아니라 데이터로 둔다.
`defineLesson`이 로드 시점에 스키마·토폴로지·check를 검증하므로, `pnpm -C edu/core test`만
돌려도 형식 오류가 잡힌다.

## 레슨 두 종류

| | 시뮬레이터 레슨 | 퀴즈 레슨 (E6.130~) |
|---|---|---|
| `startDocument` | **필수** — 시작 토폴로지 (엔진 Document 형식) | **없음** |
| `checks` | **필수, 최소 1개** — ping/route/trace/link/ip | **금지** |
| `steps[].quiz` | 선택 — 안내 중간에 퀴즈를 섞을 수도 있음 | **최소 1개 필수** |
| 완료 조건 | checks 전부 통과 | 모든 quiz 문항 정답 |

`startDocument === undefined`가 퀴즈 레슨의 유일한 표시다 — 별도 mode 필드는 없다.

## 공통 필드

```json
{
  "id": "q1-ipclass-basics",        // ^[a-z0-9-]+$ — URL·진도 키
  "unit": "n5-subnet",              // 단원 id — UNIT_TITLES(lesson-list.tsx)에 있어야 제목이 뜬다
  "order": 7,                       // 단원 안 순서 (양수)
  "title": "…", "summary": "…",     // 카드 제목·한 줄 요약
  "level": "beginner",              // beginner/intermediate/advanced/expert — 게스트는 beginner만 보임
  "mode": "debug",                  // 선택 — "오류 찾기" 배지 (기본 build)
  "tags": ["IP/서브넷"],            // 프로토콜 트랙·검색 그룹 기준 — PROTOCOL_ORDER 목록 참고
  "minutes": 5,                     // 예상 소요
  "goals": [{ "text": "…", "step": 2 }]  // 학습 목표 — step은 목표가 다뤄지는 단계 번호(1-based)
}
```

## steps

```json
"steps": [
  {
    "short": "클래스 구분법",          // 네비·점 툴팁의 짧은 제목
    "chapter": "복습",               // 같은 챕터끼리 묶어 보임
    "text": "마크다운 가능 — **굵게** · `코드` · 목록",
    "hint": "접는 힌트",
    "callout": { "kind": "tip", "text": "강조 박스 — tip/warn/note" }
  },
  {
    "short": "문제 1",
    "chapter": "기초 문제",
    "text": "`10.34.7.1`은 어느 클래스입니까?",   // quiz가 있으면 text가 곧 질문
    "quiz": {
      "choices": ["A 클래스", "B 클래스", "C 클래스", "D 클래스"],  // 최소 2개
      "answer": 0,                    // 정답의 choices 인덱스 — 범위 밖이면 스키마 거부
      "explain": "첫 옥텟 10은 1~126 범위 — A 클래스예요"   // 오답 시 보여 주는 해설
    }
  }
]
```

- steps는 최소 1개. quiz 없는 단계는 안내/복습 카드로 자유 네비게이션,
  quiz 있는 단계는 정답을 맞혀야 "다음"이 열린다
- checks 종류 (시뮬레이터 레슨 전용): `ping` `route` `trace` `link` `ip` —
  형식은 `edu/core/src/lesson.ts`의 checkSchema, 예시는 기존 n-*.json 참고

## 등록 절차

1. `edu/core/src/lessons/<id>.json` 작성
2. `edu/core/src/lessons/index.ts` — `import xx from "./<id>.json"` + `defineLesson(xx)`를 LESSONS에 추가
3. 트랙 배치 (해당 시):
   - **일반/전체 탭** — `unit`이 `n*`로 시작하면 UNIT_ORDER에 자동 포함
   - **계층 트랙** — `os-*` 단원 + `tags: ["네트워크 모델"]`
   - **IP 주소 공부** — `IP_ORDER`(lesson-list.tsx)에 레슨 id 추가
   - **심화** — `ADV_ORDER`의 단원
   - **프로토콜** — `tags`가 PROTOCOL_ORDER 값과 일치해야 함
   - 새 단원이면 `UNIT_TITLES`에 제목도 추가
4. 검증 — `pnpm check` (타입+테스트+빌드). 레슨 수가 바뀌면 개수 테스트 기대값을 갱신해야 할 수 있다

## 주의

- 게스트는 `level: "beginner"` 레슨만 본다 — 샘플 확인은 beginner로
- 퀴즈 레슨은 카드 썸네일이 물음표로 자동 대체된다
- 시뮬레이터 레슨의 `checks` 안 `trace` 코드는 엔진 REASON_CODES에 있는 것만 허용
- 문서 본문·질문·해설은 한국어, id·필드명은 영어
