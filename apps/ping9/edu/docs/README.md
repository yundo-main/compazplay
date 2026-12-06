# PING9 Edu — 스펙 문서

PING9 Edu의 스펙 문서 모음 — 이 저장소의 유일한 제품이므로 요구사항·설계·작업 기록을 이 폴더에서 관리한다. (`docs/`는 옛 ping9-app 본체의 문서로 이력만 남는다)

| 문서 | 내용 | 상태 |
|---|---|---|
| [dev-plan.md](dev-plan.md) | 개발 계획 — 단계, 레슨 형식, 소스 트리 제안 | 초안 |
| `task-logs/` | Edu Task별 작업 기록 (`E-시리즈` 번호) | 시작 전 |

## 규칙

- Task는 `edu/docs/task-logs/`에 기록한다 — `E-시리즈` 번호를 쓴다. 옛 본체 T-시리즈는 `docs/task-logs/`에 이력으로 남아 있다 (T0.75에서 동결)
- 스펙·설계 변경은 `docs/project-plan/`이 아니라 이 폴더에 둔다
- 엔진·공용 패키지(`packages/`)의 구조·경계 스펙은 `docs/repo-structure.md`·`docs/core-sharing.md`가 맡는다
