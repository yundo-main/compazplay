/**
 * compazplay 북극 Git 보관소 (git.compazplay.com)
 * 17개 통합 조우(Wave) 번들 데이터 (SPEC-006)
 * 원본 출처: apps/portal/src/data/lessons/git/*.json (Read-Only 동기화)
 * 캐릭터 정규화: orion -> branca / pully 완료 (0건 잔존)
 */

export const ENCOUNTER_MODE_LABELS = {
  quiz: "전황 정찰",
  decision: "작전 판단",
  debug: "현장 복구",
  build: "원정 완수",
};

export const TERRITORY_ENCOUNTERS = {
  "01_init_stage": [
    {
      "schemaVersion": 1,
      "id": "git-01-three-areas-quiz",
      "planetKey": "earth",
      "realmKey": "git",
      "unit": "01_basics",
      "order": 1,
      "title": "보관소의 세 서가 — 작업 디렉터리 · 스테이징 · 저장소",
      "summary": "Git이 변경을 세 영역(작업 디렉터리·스테이징·저장소)으로 나눠 기록하는 원리를 확인합니다.",
      "level": "beginner",
      "mode": "quiz",
      "minutes": 5,
      "mentorId": "branca",
      "mascotId": "pully",
      "tags": [
        "Git 기초",
        "staging",
        "commit"
      ],
      "goals": [
        {
          "text": "Git의 세 영역과 add·commit의 역할을 구분한다",
          "step": 1
        },
        {
          "text": "commit이 기록하는 대상을 설명한다",
          "step": 2
        }
      ],
      "hints": [
        "1단계 힌트: 책상(작업 디렉터리) → 접수대(스테이징) → 서고(저장소) 순서로 생각해 보세요.",
        "2단계 힌트: git add는 접수대에 올리는 일, git commit은 접수대에 올라간 것만 서고에 기록하는 일입니다.",
        "3단계 힌트: add 직후 변경은 스테이징 영역에 있고, commit은 스테이징된 변경만 저장소에 기록합니다."
      ],
      "steps": [
        {
          "step": 1,
          "type": "dialogue",
          "speakerId": "branca",
          "short": "보관소 입관",
          "text": "북극 Git 보관소에 오신 걸 환영합니다. 이곳의 기록은 책상, 접수대, 서고 세 곳을 거쳐야 영원히 남습니다."
        },
        {
          "step": 2,
          "type": "quiz",
          "speakerId": "branca",
          "short": "접수대 확인",
          "prompt": "`git add login.js`를 실행한 직후, login.js의 변경은 어디에 있습니까?",
          "choices": [
            {
              "label": "작업 디렉터리에만 있다",
              "correct": false,
              "response": "add를 실행했으니 이미 한 단계 앞으로 이동했습니다."
            },
            {
              "label": "스테이징 영역(인덱스)에 올라가 있다",
              "correct": true,
              "response": "정확합니다. 다음 커밋에 담길 후보로 접수대에 올라간 상태입니다."
            },
            {
              "label": "원격 저장소에 업로드되었다",
              "correct": false,
              "response": "원격으로 보내려면 commit 후 push가 필요합니다."
            }
          ]
        },
        {
          "step": 3,
          "type": "quiz",
          "speakerId": "branca",
          "short": "서고 기록",
          "prompt": "`git commit -m \"fix\"`가 저장소에 기록하는 대상은 무엇입니까?",
          "choices": [
            {
              "label": "작업 디렉터리의 모든 변경",
              "correct": false,
              "response": "add하지 않은 변경은 커밋에 포함되지 않습니다."
            },
            {
              "label": "스테이징 영역에 올라간 변경만",
              "correct": true,
              "response": "맞습니다. 그래서 커밋 단위를 add로 골라 담을 수 있습니다."
            },
            {
              "label": "마지막 push 이후의 모든 파일",
              "correct": false,
              "response": "commit은 로컬 저장소 기록이며 push와 무관합니다."
            }
          ]
        }
      ],
      "codex": {
        "keyTakeaway": "add는 다음 커밋에 담을 변경을 고르는 일이고, commit은 스테이징된 변경만 저장소에 기록합니다.",
        "guideUrl": "/git/01_basics/index.html"
      },
      "territoryId": "01_init_stage",
      "waveIndex": 1,
      "totalWaves": 3
    },
    {
      "schemaVersion": 1,
      "id": "git-01-commit-unit-decision",
      "planetKey": "earth",
      "realmKey": "git",
      "unit": "01_basics",
      "order": 2,
      "title": "항해일지 한 장의 원칙 — 커밋 단위 정하기",
      "summary": "여러 변경이 섞인 작업 디렉터리에서 의미 단위로 커밋을 나누는 판단을 연습합니다.",
      "level": "beginner",
      "mode": "decision",
      "minutes": 6,
      "mentorId": "branca",
      "mascotId": "pully",
      "tags": [
        "commit",
        "커밋 메시지",
        "git add -p"
      ],
      "goals": [
        {
          "text": "하나의 커밋에 하나의 목적만 담아야 하는 이유를 설명한다",
          "step": 1
        },
        {
          "text": "섞인 변경을 나눠 커밋하는 방법을 고른다",
          "step": 2
        }
      ],
      "hints": [
        "1단계 힌트: 나중에 이 커밋 하나만 되돌려야 한다면 무엇이 함께 딸려 오는지 생각해 보세요.",
        "2단계 힌트: git add <파일> 또는 git add -p로 변경을 골라 담을 수 있습니다.",
        "3단계 힌트: 버그 수정, 오탈자 수정은 각각 커밋하고 디버그 출력은 커밋 전에 지웁니다."
      ],
      "steps": [
        {
          "step": 1,
          "type": "dialogue",
          "speakerId": "branca",
          "short": "뒤섞인 일지",
          "text": "작업 디렉터리에 로그인 버그 수정, README 오탈자 수정, 그리고 디버그용 console.log가 한꺼번에 섞여 있습니다."
        },
        {
          "step": 2,
          "type": "decision",
          "speakerId": "branca",
          "short": "커밋 전략 선택",
          "prompt": "이 변경들을 어떻게 기록하는 것이 가장 좋습니까?",
          "choices": [
            {
              "label": "디버그 출력을 지우고, 버그 수정과 README 수정을 각각 별도 커밋으로 나눈다",
              "tag": "의미 단위 커밋",
              "quality": "best",
              "delta": {
                "stability": 10,
                "collaboration": 8,
                "traceability": 14,
                "speed": -2
              },
              "xp": 130,
              "responseSpeakerId": "branca",
              "response": "좋습니다. 커밋마다 목적이 하나라 리뷰·되돌리기·추적이 모두 쉬워집니다."
            },
            {
              "label": "디버그 출력만 지우고 나머지는 \"fix\" 한 커밋으로 묶는다",
              "tag": "뭉친 기록",
              "quality": "partial",
              "delta": {
                "stability": 4,
                "collaboration": 0,
                "traceability": -4,
                "speed": 4
              },
              "xp": 70,
              "responseSpeakerId": "branca",
              "response": "동작은 하지만 나중에 버그 수정만 되돌리기 어렵고 메시지로 의도를 알 수 없습니다."
            },
            {
              "label": "git add . 후 \"update\"로 커밋하고 바로 push한다",
              "tag": "디버그 유출",
              "quality": "risky",
              "delta": {
                "stability": -10,
                "collaboration": -6,
                "traceability": -12,
                "speed": 6
              },
              "xp": 30,
              "responseSpeakerId": "branca",
              "response": "디버그 출력까지 공유 이력에 남았습니다. 커밋 전 git diff --staged로 담긴 내용을 확인하세요."
            }
          ]
        }
      ],
      "codex": {
        "keyTakeaway": "커밋 하나에는 목적 하나만 담고, 커밋 전 git diff --staged로 담긴 내용을 확인합니다.",
        "guideUrl": "/git/01_basics/index.html"
      },
      "territoryId": "01_init_stage",
      "waveIndex": 2,
      "totalWaves": 3
    },
    {
      "schemaVersion": 1,
      "id": "git-01-add-all-debug",
      "planetKey": "earth",
      "realmKey": "git",
      "unit": "01_basics",
      "order": 3,
      "title": "봉인 문서 유출 직전 — 잘못 스테이징된 .env 되돌리기",
      "summary": "git add .로 비밀 설정 파일(.env)이 스테이징된 상황을 진단하고 커밋 전에 바로잡습니다.",
      "level": "beginner",
      "mode": "debug",
      "minutes": 8,
      "mentorId": "branca",
      "mascotId": "pully",
      "tags": [
        "git restore",
        "gitignore",
        "보안"
      ],
      "goals": [
        {
          "text": "스테이징된 파일을 커밋 전에 내리는 명령을 안다",
          "step": 1
        },
        {
          "text": ".gitignore로 같은 실수를 예방한다",
          "step": 2
        },
        {
          "text": "올바른 파일만 골라 커밋한다",
          "step": 3
        }
      ],
      "hints": [
        "1단계 힌트: .env는 아직 커밋되지 않았습니다. 스테이징 영역에서 내리기만 하면 됩니다.",
        "2단계 힌트: git restore --staged <파일>은 작업 내용은 두고 스테이징만 취소합니다. 재발 방지는 .gitignore에 등록하세요.",
        "3단계 힌트: git restore --staged .env → echo \".env\" >> .gitignore → git add .gitignore src/login.js → git commit -m \"feat: add login\" 순서입니다."
      ],
      "steps": [
        {
          "step": 1,
          "type": "dialogue",
          "speakerId": "branca",
          "short": "봉인 경보",
          "text": "잠깐! 접수대에 봉인 문서 .env가 올라가 있습니다. 서고에 기록되면 비밀 열쇠가 영원히 이력에 남습니다."
        },
        {
          "step": 2,
          "type": "decision",
          "speakerId": "branca",
          "short": "대응 선택",
          "prompt": "아직 커밋 전입니다. 가장 안전한 조치는 무엇입니까?",
          "choices": [
            {
              "label": ".env를 스테이징에서 내리고 .gitignore에 등록한 뒤 필요한 파일만 커밋한다",
              "tag": "커밋 전 차단",
              "quality": "best",
              "delta": {
                "stability": 12,
                "collaboration": 6,
                "traceability": 8,
                "speed": 2
              },
              "xp": 130,
              "responseSpeakerId": "branca",
              "response": "정확합니다. 이력에 남기 전에 막는 것이 가장 비용이 적습니다."
            },
            {
              "label": "일단 커밋하고 다음 커밋에서 .env를 삭제한다",
              "tag": "이력 잔존",
              "quality": "risky",
              "delta": {
                "stability": -12,
                "collaboration": -4,
                "traceability": -6,
                "speed": 2
              },
              "xp": 30,
              "responseSpeakerId": "branca",
              "response": "삭제해도 이전 커밋에 비밀값이 남습니다. 커밋 전에 내려야 합니다."
            },
            {
              "label": ".env 파일을 디스크에서 지워 버린다",
              "tag": "설정 손실",
              "quality": "partial",
              "delta": {
                "stability": -4,
                "collaboration": 0,
                "traceability": 0,
                "speed": -4
              },
              "xp": 50,
              "responseSpeakerId": "branca",
              "response": "커밋은 막지만 로컬 설정까지 잃습니다. 스테이징만 취소하면 충분합니다."
            }
          ]
        },
        {
          "step": 3,
          "type": "debug",
          "speakerId": "branca",
          "short": "명령 수정 실습",
          "inputKind": "cli",
          "text": "아래 잘못된 명령을 고쳐 .env를 제외하고 src/login.js만 커밋하세요. 같은 실수를 막도록 .gitignore도 갱신하세요.",
          "starterCode": "# Changes to be committed:\n#   new file:   .env\n#   new file:   src/login.js\ngit add .\ngit commit -m \"add login\"",
          "callout": {
            "kind": "warn",
            "text": "git add .는 .gitignore에 없는 모든 파일을 스테이징합니다."
          }
        }
      ],
      "checks": [
        {
          "kind": "regex_present",
          "pattern": "git\\s+(restore\\s+--staged|rm\\s+--cached|reset(\\s+HEAD)?)\\s+(--\\s+)?\\.env\\b",
          "message": ".env를 스테이징에서 내리는 명령(git restore --staged .env)이 필요합니다."
        },
        {
          "kind": "regex_present",
          "pattern": "\\.env[\\\"']?\\s*>>\\s*\\.gitignore",
          "message": ".env를 .gitignore에 추가해야 합니다."
        },
        {
          "kind": "regex_absent",
          "pattern": "^git\\s+add\\s+(\\.|-A|--all)\\s*$",
          "message": "git add . / -A 대신 커밋할 파일을 직접 지정하세요."
        },
        {
          "kind": "command_sequence",
          "patterns": [
            "git\\s+(restore\\s+--staged|rm\\s+--cached|reset(\\s+HEAD)?)\\s+(--\\s+)?\\.env\\b",
            "git\\s+commit\\b"
          ],
          "message": ".env를 내린 뒤에 커밋해야 합니다."
        }
      ],
      "codex": {
        "keyTakeaway": "커밋 전이라면 git restore --staged로 스테이징만 취소하고, 비밀 파일은 .gitignore로 원천 차단합니다.",
        "guideUrl": "/git/01_basics/index.html"
      },
      "territoryId": "01_init_stage",
      "waveIndex": 3,
      "totalWaves": 3
    }
  ],
  "03_rollback": [
    {
      "schemaVersion": 1,
      "id": "git-05-undo-quiz",
      "planetKey": "earth",
      "realmKey": "git",
      "unit": "05_undo",
      "order": 1,
      "title": "기록 되감기의 세 도구 — restore · reset · revert",
      "summary": "작업 내용·커밋·공유 이력을 되돌리는 세 명령의 차이를 확인합니다.",
      "level": "intermediate",
      "mode": "quiz",
      "minutes": 6,
      "mentorId": "branca",
      "mascotId": "pully",
      "tags": [
        "git restore",
        "git reset",
        "git revert"
      ],
      "goals": [
        {
          "text": "되돌릴 대상에 맞는 명령을 고른다",
          "step": 1
        },
        {
          "text": "공유 이력을 안전하게 되돌리는 방법을 안다",
          "step": 2
        }
      ],
      "hints": [
        "1단계 힌트: 되돌릴 대상이 '아직 커밋 전 파일'인지 '내 로컬 커밋'인지 '이미 공유된 커밋'인지 먼저 구분하세요.",
        "2단계 힌트: reset은 이력 자체를 뒤로 옮기고, revert는 반대 내용의 새 커밋을 추가합니다.",
        "3단계 힌트: 커밋 전 파일은 restore, 공유 전 로컬 커밋은 reset --soft, 공유된 커밋은 revert입니다."
      ],
      "steps": [
        {
          "step": 1,
          "type": "dialogue",
          "speakerId": "branca",
          "short": "되감기 도구",
          "text": "보관소에는 기록을 되감는 도구가 세 가지 있습니다. 잘못 고르면 남의 기록까지 지워집니다."
        },
        {
          "step": 2,
          "type": "quiz",
          "speakerId": "branca",
          "short": "파일 되돌리기",
          "prompt": "커밋 전, 작업 디렉터리에서 map.js의 수정을 버리고 마지막 커밋 상태로 되돌리려면?",
          "choices": [
            {
              "label": "git restore map.js",
              "correct": true,
              "response": "맞습니다. 스테이징하지 않은 수정을 버립니다. 되살릴 수 없으니 주의하세요."
            },
            {
              "label": "git revert map.js",
              "correct": false,
              "response": "revert는 커밋 단위로 동작합니다."
            },
            {
              "label": "git push map.js",
              "correct": false,
              "response": "push는 원격 전송 명령입니다."
            }
          ]
        },
        {
          "step": 3,
          "type": "quiz",
          "speakerId": "branca",
          "short": "로컬 커밋 취소",
          "prompt": "아직 push하지 않은 마지막 커밋을 취소하되 변경 내용은 스테이징 상태로 남기려면?",
          "choices": [
            {
              "label": "git reset --soft HEAD~1",
              "correct": true,
              "response": "정확합니다. 커밋만 취소되고 변경은 스테이징에 남습니다."
            },
            {
              "label": "git reset --hard HEAD~1",
              "correct": false,
              "response": "--hard는 변경 내용까지 모두 버립니다."
            },
            {
              "label": "git restore --staged .",
              "correct": false,
              "response": "이 명령은 커밋을 취소하지 않습니다."
            }
          ]
        },
        {
          "step": 4,
          "type": "quiz",
          "speakerId": "branca",
          "short": "공유 커밋 되돌리기",
          "prompt": "이미 push되어 동료들이 받아 간 커밋을 되돌리는 가장 안전한 방법은?",
          "choices": [
            {
              "label": "git revert <커밋>으로 되돌리는 새 커밋을 만들어 push한다",
              "correct": true,
              "response": "맞습니다. 이력을 지우지 않으니 동료의 이력과 어긋나지 않습니다."
            },
            {
              "label": "git reset --hard 후 git push --force",
              "correct": false,
              "response": "공유 이력을 다시 쓰면 동료의 저장소와 충돌합니다."
            },
            {
              "label": "해당 커밋 파일을 손으로 고쳐 \"fix\"로 커밋한다",
              "correct": false,
              "response": "가능은 하지만 무엇을 되돌렸는지 추적하기 어렵습니다."
            }
          ]
        }
      ],
      "codex": {
        "keyTakeaway": "커밋 전 파일은 restore, 공유 전 로컬 커밋은 reset, 이미 공유된 커밋은 revert로 되돌립니다.",
        "guideUrl": "/git/05_undo/index.html"
      },
      "territoryId": "03_rollback",
      "waveIndex": 1,
      "totalWaves": 4
    },
    {
      "schemaVersion": 1,
      "id": "git-05-undo-shared-decision",
      "planetKey": "earth",
      "realmKey": "git",
      "unit": "05_undo",
      "order": 2,
      "title": "출항한 기록의 회수 — 공유된 커밋 되돌리기",
      "summary": "이미 main에 push된 잘못된 커밋을 팀 이력을 해치지 않고 되돌리는 방법을 고릅니다.",
      "level": "intermediate",
      "mode": "decision",
      "minutes": 6,
      "mentorId": "branca",
      "mascotId": "pully",
      "tags": [
        "git revert",
        "git reset",
        "공유 이력"
      ],
      "goals": [
        {
          "text": "공유 이력을 다시 쓰는 것의 위험을 설명한다",
          "step": 1
        },
        {
          "text": "공유된 커밋에 맞는 되돌리기 방법을 고른다",
          "step": 2
        }
      ],
      "hints": [
        "1단계 힌트: 이 커밋은 이미 동료들이 받아 갔습니다.",
        "2단계 힌트: 이력을 지우는 대신 '되돌렸다'는 기록을 새로 남기는 방법이 있습니다.",
        "3단계 힌트: git revert <커밋>으로 반대 커밋을 만들고 일반 push로 올리세요."
      ],
      "steps": [
        {
          "step": 1,
          "type": "dialogue",
          "speakerId": "branca",
          "short": "잘못된 출항",
          "text": "어제 main에 올라간 좌표 변환 커밋 때문에 지도가 틀어졌습니다. 동료 셋이 이미 이 커밋을 받아 갔습니다."
        },
        {
          "step": 2,
          "type": "decision",
          "speakerId": "branca",
          "short": "회수 방법",
          "prompt": "어떻게 되돌리는 것이 가장 좋습니까?",
          "choices": [
            {
              "label": "git revert로 되돌리는 새 커밋을 만들어 push한다",
              "tag": "이력 보존 회수",
              "quality": "best",
              "delta": {
                "stability": 12,
                "collaboration": 12,
                "traceability": 14,
                "speed": 0
              },
              "xp": 130,
              "responseSpeakerId": "branca",
              "response": "좋습니다. 무엇을 왜 되돌렸는지 이력에 남고 누구의 저장소도 깨지지 않습니다."
            },
            {
              "label": "reset --hard 후 --force-with-lease로 push하고 팀에 재동기화를 요청한다",
              "tag": "조율된 재작성",
              "quality": "partial",
              "delta": {
                "stability": 0,
                "collaboration": -6,
                "traceability": -6,
                "speed": 2
              },
              "xp": 60,
              "responseSpeakerId": "branca",
              "response": "이력은 깔끔하지만 모든 동료가 저장소를 다시 맞춰야 하고 되돌린 기록도 남지 않습니다."
            },
            {
              "label": "reset --hard 후 --force로 push한다",
              "tag": "이력 파괴",
              "quality": "risky",
              "delta": {
                "stability": -14,
                "collaboration": -14,
                "traceability": -14,
                "speed": 4
              },
              "xp": 10,
              "responseSpeakerId": "branca",
              "response": "동료의 저장소와 원격 이력이 어긋나고, 그사이 올라온 다른 커밋까지 사라질 수 있습니다."
            }
          ]
        }
      ],
      "codex": {
        "keyTakeaway": "이미 공유된 커밋은 이력을 지우지 말고 git revert로 되돌리는 커밋을 추가합니다.",
        "guideUrl": "/git/05_undo/index.html"
      },
      "territoryId": "03_rollback",
      "waveIndex": 2,
      "totalWaves": 4
    },
    {
      "schemaVersion": 1,
      "id": "git-05-reset-hard-debug",
      "planetKey": "earth",
      "realmKey": "git",
      "unit": "05_undo",
      "order": 3,
      "title": "지워질 뻔한 항해일지 — reset --hard를 revert로",
      "summary": "공유된 main에서 reset --hard와 강제 push로 커밋을 지우려는 명령을 revert로 바로잡습니다.",
      "level": "intermediate",
      "mode": "debug",
      "minutes": 8,
      "mentorId": "branca",
      "mascotId": "pully",
      "tags": [
        "git revert",
        "reset --hard",
        "force push"
      ],
      "goals": [
        {
          "text": "공유 브랜치에서 reset --hard의 위험을 진단한다",
          "step": 1
        },
        {
          "text": "revert로 안전하게 되돌린다",
          "step": 2
        }
      ],
      "hints": [
        "1단계 힌트: a1b2c3d는 이미 원격 main에 올라간 커밋입니다.",
        "2단계 힌트: 이력을 지우는 reset --hard와 --force push를 모두 없애야 합니다.",
        "3단계 힌트: git revert a1b2c3d → git push origin main 두 줄이면 됩니다."
      ],
      "steps": [
        {
          "step": 1,
          "type": "dialogue",
          "speakerId": "branca",
          "short": "지우개 경보",
          "text": "누군가 잘못 올라간 a1b2c3d 커밋을 지우려고 reset --hard와 강제 push를 준비하고 있습니다. 공유 서고의 일지를 찢는 행동입니다."
        },
        {
          "step": 2,
          "type": "decision",
          "speakerId": "branca",
          "short": "진단",
          "prompt": "이 명령의 가장 큰 문제는?",
          "choices": [
            {
              "label": "공유된 이력을 다시 써서 동료들의 저장소와 어긋나게 만든다",
              "tag": "원인 정확",
              "quality": "best",
              "delta": {
                "stability": 10,
                "collaboration": 10,
                "traceability": 10,
                "speed": 0
              },
              "xp": 120,
              "responseSpeakerId": "branca",
              "response": "정확합니다. 공유 이력은 revert로 되돌려야 합니다."
            },
            {
              "label": "HEAD~1 대신 HEAD~2를 써야 한다",
              "tag": "핵심 아님",
              "quality": "risky",
              "delta": {
                "stability": -4,
                "collaboration": -2,
                "traceability": -2,
                "speed": 0
              },
              "xp": 30,
              "responseSpeakerId": "branca",
              "response": "숫자가 아니라 이력을 지우는 방식 자체가 문제입니다."
            },
            {
              "label": "--force 대신 -f를 써야 한다",
              "tag": "핵심 아님",
              "quality": "risky",
              "delta": {
                "stability": -6,
                "collaboration": -4,
                "traceability": -2,
                "speed": 0
              },
              "xp": 20,
              "responseSpeakerId": "branca",
              "response": "둘은 같은 옵션입니다. 강제 push 자체를 피해야 합니다."
            }
          ]
        },
        {
          "step": 3,
          "type": "debug",
          "speakerId": "branca",
          "short": "되돌리기 명령 수정",
          "inputKind": "cli",
          "text": "이미 push된 a1b2c3d 커밋을 이력을 지우지 않고 되돌린 뒤 원격에 반영하도록 고치세요.",
          "starterCode": "# 현재 브랜치: main (a1b2c3d는 이미 push됨)\ngit reset --hard HEAD~1\ngit push --force origin main",
          "callout": {
            "kind": "warn",
            "text": "reset --hard는 커밋과 작업 내용을 함께 지웁니다."
          }
        }
      ],
      "checks": [
        {
          "kind": "regex_absent",
          "pattern": "git\\s+reset\\s+.*--hard",
          "message": "공유된 main에서 reset --hard를 사용하지 마세요."
        },
        {
          "kind": "regex_absent",
          "pattern": "git\\s+push\\b.*\\s(-f|--force(-with-lease)?)\\b",
          "message": "강제 push(-f, --force)를 사용하지 마세요."
        },
        {
          "kind": "regex_present",
          "pattern": "git\\s+revert\\s+(--no-edit\\s+)?(a1b2c3d|HEAD)\\b",
          "message": "git revert a1b2c3d로 되돌리는 커밋을 만들어야 합니다."
        },
        {
          "kind": "command_sequence",
          "patterns": [
            "git\\s+revert\\b",
            "git\\s+push\\b"
          ],
          "message": "revert 후에 push해야 합니다."
        }
      ],
      "codex": {
        "keyTakeaway": "공유된 브랜치에서는 reset --hard와 강제 push 대신 git revert로 되돌리고 일반 push로 반영합니다.",
        "guideUrl": "/git/05_undo/index.html"
      },
      "territoryId": "03_rollback",
      "waveIndex": 3,
      "totalWaves": 4
    },
    {
      "schemaVersion": 1,
      "id": "git-05-hotfix-revert-build",
      "planetKey": "earth",
      "realmKey": "git",
      "unit": "05_undo",
      "order": 4,
      "title": "긴급 회항 원정 — 작업을 지키며 배포 커밋 되돌리기",
      "summary": "미완성 작업을 stash로 보관한 채 main의 문제 커밋을 revert하고 다시 작업으로 복귀합니다.",
      "level": "advanced",
      "mode": "build",
      "minutes": 12,
      "mentorId": "branca",
      "mascotId": "pully",
      "tags": [
        "git stash",
        "git revert",
        "종합 실습"
      ],
      "goals": [
        {
          "text": "미완성 작업을 stash로 보관한다",
          "step": 1
        },
        {
          "text": "main을 최신화하고 문제 커밋을 revert해 push한다",
          "step": 2
        },
        {
          "text": "원래 브랜치로 돌아가 작업을 복원한다",
          "step": 3
        }
      ],
      "hints": [
        "1단계 힌트: 순서는 작업 보관 → main 이동·최신화 → 되돌리기 → push → 원래 브랜치 복귀 → 작업 복원입니다.",
        "2단계 힌트: 커밋하기 애매한 미완성 변경은 git stash로 잠시 보관하고, 돌아와서 git stash pop으로 꺼냅니다.",
        "3단계 힌트: git stash → git switch main → git pull origin main → git revert 9e8f7a6 → git push origin main → git switch feature/map → git stash pop"
      ],
      "steps": [
        {
          "step": 1,
          "type": "dialogue",
          "speakerId": "branca",
          "short": "긴급 회항",
          "text": "feature/map에서 해도를 그리는 중에, main에 배포된 9e8f7a6 커밋이 항로 계산을 망가뜨렸다는 보고가 왔습니다. 그리던 해도를 잃지 않고 먼저 회항시키세요."
        },
        {
          "step": 2,
          "type": "build",
          "speakerId": "branca",
          "short": "회항 명령 작성",
          "inputKind": "cli",
          "text": "현재 feature/map 브랜치이고 커밋하지 않은 src/map.js 수정이 있습니다. 이 작업을 보관한 뒤 main의 9e8f7a6을 되돌려 push하고, 다시 feature/map으로 돌아와 작업을 복원하는 명령을 순서대로 작성하세요.",
          "starterCode": "# 현재 브랜치: feature/map (src/map.js 수정 중, 커밋 전)\n# 여기에 명령을 한 줄씩 작성하세요\n",
          "callout": {
            "kind": "info",
            "text": "main은 공유 브랜치입니다. 이력을 지우는 명령은 쓰지 마세요."
          }
        }
      ],
      "checks": [
        {
          "kind": "command_sequence",
          "patterns": [
            "^git\\s+stash(\\s+(push|save)\\b.*)?$",
            "git\\s+(switch|checkout)\\s+main\\b",
            "git\\s+pull\\b",
            "git\\s+revert\\s+(--no-edit\\s+)?9e8f7a6\\b",
            "git\\s+push\\b",
            "git\\s+(switch|checkout)\\s+feature/map\\b",
            "git\\s+stash\\s+(pop|apply)\\b"
          ],
          "message": "보관 → main 이동 → pull → revert → push → feature/map 복귀 → stash 복원 순서를 지켜야 합니다."
        },
        {
          "kind": "regex_absent",
          "pattern": "git\\s+reset\\s+.*--hard",
          "message": "reset --hard는 미완성 작업과 공유 이력을 지울 수 있습니다."
        },
        {
          "kind": "regex_absent",
          "pattern": "git\\s+push\\b.*\\s(-f|--force(-with-lease)?)\\b",
          "message": "강제 push는 필요하지 않습니다."
        }
      ],
      "codex": {
        "keyTakeaway": "급한 수정이 오면 미완성 작업은 stash로 보관하고, 공유 커밋은 revert로 되돌린 뒤 stash pop으로 작업에 복귀합니다.",
        "guideUrl": "/git/05_undo/index.html"
      },
      "territoryId": "03_rollback",
      "waveIndex": 4,
      "totalWaves": 4
    }
  ],
  "04_branch_merge": [
    {
      "schemaVersion": 1,
      "id": "git-02-branch-quiz",
      "planetKey": "earth",
      "realmKey": "git",
      "unit": "02_branch",
      "order": 1,
      "title": "갈래 항로의 이정표 — 브랜치와 HEAD",
      "summary": "브랜치가 커밋을 가리키는 포인터이고 HEAD가 현재 위치라는 개념을 확인합니다.",
      "level": "beginner",
      "mode": "quiz",
      "minutes": 5,
      "mentorId": "pully",
      "mascotId": "pully",
      "tags": [
        "branch",
        "HEAD",
        "git switch"
      ],
      "goals": [
        {
          "text": "브랜치와 HEAD의 정체를 설명한다",
          "step": 1
        },
        {
          "text": "브랜치 생성·이동 명령의 효과를 안다",
          "step": 2
        }
      ],
      "hints": [
        "1단계 힌트: 브랜치는 파일을 복사하지 않습니다. 무언가를 '가리키는' 표지입니다.",
        "2단계 힌트: HEAD는 '지금 내가 서 있는 곳'을 가리키는 표지입니다.",
        "3단계 힌트: git switch -c <이름>은 새 브랜치를 만들고 바로 그 브랜치로 이동합니다."
      ],
      "steps": [
        {
          "step": 1,
          "type": "dialogue",
          "speakerId": "pully",
          "short": "갈래 항로",
          "text": "보관소 앞바다에는 여러 갈래 항로가 있습니다. 각 항로 끝에는 마지막 기록을 가리키는 이정표가 서 있죠."
        },
        {
          "step": 2,
          "type": "quiz",
          "speakerId": "pully",
          "short": "브랜치의 정체",
          "prompt": "Git에서 브랜치란 무엇입니까?",
          "choices": [
            {
              "label": "특정 커밋을 가리키는 이동 가능한 포인터",
              "correct": true,
              "response": "맞습니다. 새 커밋을 만들면 이정표가 앞으로 이동합니다."
            },
            {
              "label": "프로젝트 폴더 전체의 복사본",
              "correct": false,
              "response": "Git 브랜치는 파일을 복사하지 않아 만들기 가볍습니다."
            },
            {
              "label": "원격 서버에 있는 별도 저장소",
              "correct": false,
              "response": "원격과 무관하게 로컬에서 만들 수 있습니다."
            }
          ]
        },
        {
          "step": 3,
          "type": "quiz",
          "speakerId": "pully",
          "short": "HEAD",
          "prompt": "HEAD는 무엇을 가리킵니까?",
          "choices": [
            {
              "label": "저장소의 첫 번째 커밋",
              "correct": false,
              "response": "첫 커밋은 루트 커밋이라 부릅니다."
            },
            {
              "label": "현재 체크아웃한 브랜치(또는 커밋)",
              "correct": true,
              "response": "정확합니다. 내가 지금 서 있는 위치입니다."
            },
            {
              "label": "원격의 main 브랜치",
              "correct": false,
              "response": "그것은 origin/main입니다."
            }
          ]
        },
        {
          "step": 4,
          "type": "quiz",
          "speakerId": "pully",
          "short": "새 항로 개척",
          "prompt": "`git switch -c feature/map` 실행 결과는?",
          "choices": [
            {
              "label": "feature/map 브랜치를 만들고 그 브랜치로 이동한다",
              "correct": true,
              "response": "맞습니다. git checkout -b와 같은 효과입니다."
            },
            {
              "label": "feature/map 브랜치로 이동만 하고, 없으면 오류",
              "correct": false,
              "response": "-c 옵션이 생성(create)을 뜻합니다."
            },
            {
              "label": "feature/map 브랜치를 삭제한다",
              "correct": false,
              "response": "삭제는 git branch -d입니다."
            }
          ]
        }
      ],
      "codex": {
        "keyTakeaway": "브랜치는 커밋을 가리키는 가벼운 포인터이고, HEAD는 지금 작업 중인 위치를 가리킵니다.",
        "guideUrl": "/git/02_branch/index.html"
      },
      "territoryId": "04_branch_merge",
      "waveIndex": 1,
      "totalWaves": 7,
      "chapter": "분기 작전",
      "chapterIndex": 1
    },
    {
      "schemaVersion": 1,
      "id": "git-02-branch-strategy-decision",
      "planetKey": "earth",
      "realmKey": "git",
      "unit": "02_branch",
      "order": 2,
      "title": "출항 전야의 항로 배분 — 브랜치 전략 선택",
      "summary": "여러 기능 개발과 긴급 수정이 겹칠 때 main을 지키는 브랜치 전략을 고릅니다.",
      "level": "beginner",
      "mode": "decision",
      "minutes": 6,
      "mentorId": "pully",
      "mascotId": "pully",
      "tags": [
        "branch strategy",
        "pull request",
        "main 보호"
      ],
      "goals": [
        {
          "text": "기능 브랜치와 main 보호의 필요성을 설명한다",
          "step": 1
        },
        {
          "text": "상황에 맞는 브랜치 전략을 고른다",
          "step": 2
        }
      ],
      "hints": [
        "1단계 힌트: main은 언제든 출항(배포) 가능한 상태여야 합니다.",
        "2단계 힌트: 기능마다 브랜치를 나누면 한 기능의 문제가 다른 기능을 막지 않습니다.",
        "3단계 힌트: 기능별 브랜치 → PR 리뷰 → main 병합, 긴급 수정은 hotfix 브랜치로 처리합니다."
      ],
      "steps": [
        {
          "step": 1,
          "type": "dialogue",
          "speakerId": "pully",
          "short": "출항 전야",
          "text": "출항 일주일 전입니다. 세 명이 각자 기능을 만드는 중에 등대 좌표 버그까지 터졌습니다."
        },
        {
          "step": 2,
          "type": "decision",
          "speakerId": "pully",
          "short": "브랜치 전략",
          "prompt": "팀은 어떻게 작업을 나누는 것이 좋습니까?",
          "choices": [
            {
              "label": "main은 보호하고 기능별·hotfix 브랜치에서 작업한 뒤 PR 리뷰를 거쳐 병합한다",
              "tag": "기능 브랜치",
              "quality": "best",
              "delta": {
                "stability": 12,
                "collaboration": 12,
                "traceability": 10,
                "speed": -2
              },
              "xp": 130,
              "responseSpeakerId": "pully",
              "response": "좋습니다. main은 늘 출항 가능하고, 긴급 수정도 따로 빠르게 나갈 수 있습니다."
            },
            {
              "label": "develop 브랜치 하나에 모두 커밋하고 출항 직전에 main에 한 번에 병합한다",
              "tag": "한꺼번에 병합",
              "quality": "partial",
              "delta": {
                "stability": -2,
                "collaboration": 4,
                "traceability": 0,
                "speed": 2
              },
              "xp": 70,
              "responseSpeakerId": "pully",
              "response": "main은 지켰지만 한 기능의 문제가 전체 병합을 막고 충돌이 한꺼번에 몰립니다."
            },
            {
              "label": "모두 main에 직접 커밋하고 바로 push한다",
              "tag": "main 직행",
              "quality": "risky",
              "delta": {
                "stability": -14,
                "collaboration": -8,
                "traceability": -6,
                "speed": 8
              },
              "xp": 30,
              "responseSpeakerId": "pully",
              "response": "미완성 기능과 버그가 그대로 출항합니다. main에는 검토된 변경만 들어가야 합니다."
            }
          ]
        }
      ],
      "codex": {
        "keyTakeaway": "main은 항상 배포 가능하게 보호하고, 기능·긴급 수정은 별도 브랜치에서 리뷰 후 병합합니다.",
        "guideUrl": "/git/02_branch/index.html"
      },
      "territoryId": "04_branch_merge",
      "waveIndex": 2,
      "totalWaves": 7,
      "chapter": "분기 작전",
      "chapterIndex": 1
    },
    {
      "schemaVersion": 1,
      "id": "git-02-detached-head-debug",
      "planetKey": "earth",
      "realmKey": "git",
      "unit": "02_branch",
      "order": 3,
      "title": "이정표 없는 표류 — detached HEAD에서 커밋 구하기",
      "summary": "과거 커밋으로 이동해 작업한 커밋이 사라지기 전에 브랜치로 붙잡는 방법을 익힙니다.",
      "level": "beginner",
      "mode": "debug",
      "minutes": 8,
      "mentorId": "branca",
      "mascotId": "pully",
      "tags": [
        "detached HEAD",
        "git switch",
        "branch"
      ],
      "goals": [
        {
          "text": "detached HEAD 상태를 인식한다",
          "step": 1
        },
        {
          "text": "표류 커밋에 브랜치를 만들어 보존한다",
          "step": 2
        },
        {
          "text": "main으로 안전하게 돌아간다",
          "step": 3
        }
      ],
      "hints": [
        "1단계 힌트: 'HEAD detached at …'은 이정표(브랜치) 없이 특정 커밋 위에 서 있다는 뜻입니다.",
        "2단계 힌트: 다른 곳으로 이동하기 전에 지금 위치에 브랜치를 만들면 커밋이 보존됩니다.",
        "3단계 힌트: 커밋 후 git switch -c fix/lighthouse를 실행하고 그다음 git switch main으로 이동하세요."
      ],
      "steps": [
        {
          "step": 1,
          "type": "dialogue",
          "speakerId": "branca",
          "short": "표류 경보",
          "text": "과거 기록 3f2a1c9로 이동해 등대 좌표를 고치고 커밋했는데, 그 커밋에는 이정표가 없습니다. 이대로 떠나면 기록이 표류합니다."
        },
        {
          "step": 2,
          "type": "decision",
          "speakerId": "branca",
          "short": "구조 전략",
          "prompt": "main으로 돌아가기 전에 무엇을 해야 합니까?",
          "choices": [
            {
              "label": "현재 위치에 새 브랜치를 만들어 커밋을 붙잡은 뒤 main으로 이동한다",
              "tag": "브랜치로 보존",
              "quality": "best",
              "delta": {
                "stability": 12,
                "collaboration": 4,
                "traceability": 12,
                "speed": 0
              },
              "xp": 130,
              "responseSpeakerId": "branca",
              "response": "정확합니다. 브랜치가 커밋을 가리키는 한 기록은 사라지지 않습니다."
            },
            {
              "label": "커밋 해시를 메모해 두고 main으로 이동한다",
              "tag": "수동 보관",
              "quality": "partial",
              "delta": {
                "stability": 2,
                "collaboration": 0,
                "traceability": 4,
                "speed": 0
              },
              "xp": 60,
              "responseSpeakerId": "branca",
              "response": "reflog로 되찾을 수는 있지만 결국 브랜치를 만들어야 하고, 시간이 지나면 정리될 수 있습니다."
            },
            {
              "label": "그냥 main으로 이동한다",
              "tag": "기록 표류",
              "quality": "risky",
              "delta": {
                "stability": -12,
                "collaboration": -4,
                "traceability": -12,
                "speed": 2
              },
              "xp": 20,
              "responseSpeakerId": "branca",
              "response": "이정표 없는 커밋은 찾기 어렵고 가비지 컬렉션으로 사라질 수 있습니다."
            }
          ]
        },
        {
          "step": 3,
          "type": "debug",
          "speakerId": "branca",
          "short": "표류 커밋 구조 실습",
          "inputKind": "cli",
          "text": "아래 명령 순서를 고쳐, 등대 좌표 수정 커밋을 브랜치로 보존한 뒤 main으로 돌아가세요.",
          "starterCode": "git checkout 3f2a1c9\n# 등대 좌표 수정\ngit commit -am \"fix: lighthouse coords\"\ngit checkout main",
          "callout": {
            "kind": "warn",
            "text": "detached HEAD에서 만든 커밋은 브랜치가 가리키지 않으면 쉽게 잃어버립니다."
          }
        }
      ],
      "checks": [
        {
          "kind": "regex_present",
          "pattern": "git\\s+(switch\\s+(-c|--create)|checkout\\s+-b|branch)\\s+[\\w./-]+",
          "message": "표류 커밋을 붙잡을 새 브랜치를 만들어야 합니다."
        },
        {
          "kind": "command_sequence",
          "patterns": [
            "git\\s+commit\\b",
            "git\\s+(switch\\s+(-c|--create)|checkout\\s+-b|branch)\\s+[\\w./-]+",
            "git\\s+(switch|checkout)\\s+main\\b"
          ],
          "message": "커밋 → 브랜치 생성 → main 이동 순서여야 합니다."
        }
      ],
      "codex": {
        "keyTakeaway": "detached HEAD에서 만든 커밋은 다른 곳으로 이동하기 전에 git switch -c로 브랜치를 만들어 보존합니다.",
        "guideUrl": "/git/02_branch/index.html"
      },
      "territoryId": "04_branch_merge",
      "waveIndex": 3,
      "totalWaves": 7,
      "chapter": "분기 작전",
      "chapterIndex": 1,
      "checkpoint": true
    },
    {
      "schemaVersion": 1,
      "id": "git-03-conflict-quiz",
      "planetKey": "earth",
      "realmKey": "git",
      "unit": "03_merge",
      "order": 1,
      "title": "두 항로가 만나는 해협 — 병합 충돌 이해",
      "summary": "병합 충돌이 생기는 조건과 충돌 마커의 의미, 해결 후 절차를 확인합니다.",
      "level": "intermediate",
      "mode": "quiz",
      "minutes": 6,
      "mentorId": "pully",
      "mascotId": "pully",
      "tags": [
        "merge",
        "conflict",
        "충돌 마커"
      ],
      "goals": [
        {
          "text": "충돌이 발생하는 조건을 설명한다",
          "step": 1
        },
        {
          "text": "충돌 마커를 읽는다",
          "step": 2
        },
        {
          "text": "충돌 해결 후 절차를 안다",
          "step": 3
        }
      ],
      "hints": [
        "1단계 힌트: Git은 서로 다른 줄의 변경은 자동으로 합칩니다.",
        "2단계 힌트: <<<<<<< HEAD 부터 ======= 까지는 지금 서 있는 브랜치의 내용입니다.",
        "3단계 힌트: 마커를 지워 파일을 고친 뒤 git add로 해결을 표시하고 git commit으로 병합을 마칩니다."
      ],
      "steps": [
        {
          "step": 1,
          "type": "dialogue",
          "speakerId": "pully",
          "short": "해협 진입",
          "text": "두 탐사대가 같은 해도를 각자 고쳐 왔습니다. 같은 지점을 다르게 그렸다면 Git은 선장에게 판단을 맡깁니다."
        },
        {
          "step": 2,
          "type": "quiz",
          "speakerId": "pully",
          "short": "충돌 조건",
          "prompt": "병합 충돌이 발생하는 경우는?",
          "choices": [
            {
              "label": "두 브랜치가 같은 파일의 같은 부분을 서로 다르게 수정했을 때",
              "correct": true,
              "response": "맞습니다. 어느 쪽이 맞는지 Git이 판단할 수 없습니다."
            },
            {
              "label": "두 브랜치가 서로 다른 파일을 수정했을 때",
              "correct": false,
              "response": "서로 다른 파일은 자동으로 병합됩니다."
            },
            {
              "label": "한 브랜치에만 새 커밋이 있을 때",
              "correct": false,
              "response": "이 경우 fast-forward로 바로 병합됩니다."
            }
          ]
        },
        {
          "step": 3,
          "type": "quiz",
          "speakerId": "pully",
          "short": "마커 읽기",
          "prompt": "`<<<<<<< HEAD`와 `=======` 사이의 내용은?",
          "choices": [
            {
              "label": "현재 체크아웃한 브랜치의 내용",
              "correct": true,
              "response": "정확합니다. ======= 아래는 병합해 오는 브랜치의 내용입니다."
            },
            {
              "label": "병합해 오는 브랜치의 내용",
              "correct": false,
              "response": "그것은 ======= 와 >>>>>>> 사이입니다."
            },
            {
              "label": "두 브랜치의 공통 조상 내용",
              "correct": false,
              "response": "기본 마커에는 공통 조상이 표시되지 않습니다."
            }
          ]
        },
        {
          "step": 4,
          "type": "quiz",
          "speakerId": "pully",
          "short": "해결 절차",
          "prompt": "충돌 파일을 고친 뒤 해야 할 일은?",
          "choices": [
            {
              "label": "git add로 해결을 표시하고 git commit으로 병합을 마친다",
              "correct": true,
              "response": "맞습니다. git merge --continue도 같은 역할을 합니다."
            },
            {
              "label": "git push만 하면 자동으로 정리된다",
              "correct": false,
              "response": "병합 커밋이 만들어지지 않은 상태입니다."
            },
            {
              "label": "git reset --hard로 새로 시작한다",
              "correct": false,
              "response": "작업이 모두 사라집니다. 포기하려면 git merge --abort를 쓰세요."
            }
          ]
        }
      ],
      "codex": {
        "keyTakeaway": "충돌은 같은 부분을 다르게 고쳤을 때 생기며, 마커를 정리하고 add → commit으로 병합을 마칩니다.",
        "guideUrl": "/git/03_merge/index.html"
      },
      "territoryId": "04_branch_merge",
      "waveIndex": 4,
      "totalWaves": 7,
      "chapter": "병합 작전",
      "chapterIndex": 2
    },
    {
      "schemaVersion": 1,
      "id": "git-03-merge-vs-rebase-decision",
      "planetKey": "earth",
      "realmKey": "git",
      "unit": "03_merge",
      "order": 2,
      "title": "공동 해도의 원칙 — merge와 rebase 선택",
      "summary": "팀원과 공유하는 브랜치에 main 최신 변경을 반영할 때 이력을 해치지 않는 방법을 고릅니다.",
      "level": "intermediate",
      "mode": "decision",
      "minutes": 7,
      "mentorId": "pully",
      "mascotId": "pully",
      "tags": [
        "merge",
        "rebase",
        "force push"
      ],
      "goals": [
        {
          "text": "merge와 rebase가 이력에 미치는 차이를 설명한다",
          "step": 1
        },
        {
          "text": "공유 브랜치에서 안전한 방법을 고른다",
          "step": 2
        }
      ],
      "hints": [
        "1단계 힌트: rebase는 커밋을 새로 만들어 해시가 바뀝니다.",
        "2단계 힌트: 이미 다른 사람이 받아 간 커밋의 해시가 바뀌면 그 사람의 이력과 어긋납니다.",
        "3단계 힌트: 공유 브랜치에는 git merge main, 혼자 쓰는 로컬 브랜치에서만 rebase를 씁니다."
      ],
      "steps": [
        {
          "step": 1,
          "type": "dialogue",
          "speakerId": "pully",
          "short": "공동 해도",
          "text": "feature/dock 브랜치는 세 명이 함께 쓰고 있습니다. 그사이 main에 중요한 수정이 들어와 반영해야 합니다."
        },
        {
          "step": 2,
          "type": "decision",
          "speakerId": "pully",
          "short": "반영 방법",
          "prompt": "공유 중인 feature/dock에 main의 최신 변경을 어떻게 반영합니까?",
          "choices": [
            {
              "label": "feature/dock에서 git merge main으로 병합 커밋을 만든다",
              "tag": "이력 보존",
              "quality": "best",
              "delta": {
                "stability": 12,
                "collaboration": 12,
                "traceability": 8,
                "speed": -2
              },
              "xp": 130,
              "responseSpeakerId": "pully",
              "response": "좋습니다. 팀원이 받아 간 커밋이 그대로 유지되어 누구의 이력도 깨지지 않습니다."
            },
            {
              "label": "rebase 후 git push --force-with-lease로 올리고 팀에 공지한다",
              "tag": "조율된 재작성",
              "quality": "partial",
              "delta": {
                "stability": 2,
                "collaboration": -2,
                "traceability": 6,
                "speed": 2
              },
              "xp": 80,
              "responseSpeakerId": "pully",
              "response": "이력은 깔끔해지지만 팀원 모두 로컬 브랜치를 다시 맞춰야 합니다. 공유 브랜치에서는 신중히 쓰세요."
            },
            {
              "label": "rebase 후 공지 없이 git push --force로 덮어쓴다",
              "tag": "이력 파괴",
              "quality": "risky",
              "delta": {
                "stability": -14,
                "collaboration": -14,
                "traceability": -8,
                "speed": 4
              },
              "xp": 20,
              "responseSpeakerId": "pully",
              "response": "팀원의 커밋이 원격에서 사라질 수 있습니다. 공유 브랜치에 강제 푸시는 금물입니다."
            }
          ]
        }
      ],
      "codex": {
        "keyTakeaway": "이미 공유된 브랜치는 merge로 합치고, rebase는 아직 공유하지 않은 로컬 커밋에만 사용합니다.",
        "guideUrl": "/git/03_merge/index.html"
      },
      "territoryId": "04_branch_merge",
      "waveIndex": 5,
      "totalWaves": 7,
      "chapter": "병합 작전",
      "chapterIndex": 2
    },
    {
      "schemaVersion": 1,
      "id": "git-03-conflict-marker-debug",
      "planetKey": "earth",
      "realmKey": "git",
      "unit": "03_merge",
      "order": 3,
      "title": "해도 위의 겹친 선 — 충돌 마커 정리",
      "summary": "충돌 마커가 남은 파일을 의도에 맞게 정리해 병합을 완료할 수 있는 상태로 만듭니다.",
      "level": "intermediate",
      "mode": "debug",
      "minutes": 8,
      "mentorId": "branca",
      "mascotId": "pully",
      "tags": [
        "conflict",
        "충돌 해결",
        "merge"
      ],
      "goals": [
        {
          "text": "충돌 마커의 양쪽 내용을 비교한다",
          "step": 1
        },
        {
          "text": "의도에 맞는 내용만 남기고 마커를 제거한다",
          "step": 2
        }
      ],
      "hints": [
        "1단계 힌트: <<<<<<<, =======, >>>>>>> 줄은 모두 지워야 합니다.",
        "2단계 힌트: 부두 이름은 feature/dock 쪽 표기를 쓰고, DOCK_COUNT도 남겨야 합니다.",
        "3단계 힌트: 최종 파일은 const PORT_NAME = \"북극 Git 보관소 부두\"; 와 const DOCK_COUNT = 8; 두 줄입니다."
      ],
      "steps": [
        {
          "step": 1,
          "type": "dialogue",
          "speakerId": "branca",
          "short": "겹친 해도",
          "text": "main과 feature/dock이 같은 줄의 부두 이름을 다르게 적었습니다. 공식 명칭은 feature/dock 쪽 표기입니다."
        },
        {
          "step": 2,
          "type": "decision",
          "speakerId": "branca",
          "short": "해결 원칙",
          "prompt": "충돌 해결 시 올바른 태도는?",
          "choices": [
            {
              "label": "양쪽 의도를 확인해 필요한 내용을 합치고 마커를 지운다",
              "tag": "의도 확인",
              "quality": "best",
              "delta": {
                "stability": 12,
                "collaboration": 8,
                "traceability": 6,
                "speed": -2
              },
              "xp": 120,
              "responseSpeakerId": "branca",
              "response": "좋습니다. 충돌 해결은 기계적 선택이 아니라 의도 판단입니다."
            },
            {
              "label": "무조건 내 브랜치(HEAD) 내용만 남긴다",
              "tag": "일방 선택",
              "quality": "risky",
              "delta": {
                "stability": -8,
                "collaboration": -8,
                "traceability": -2,
                "speed": 4
              },
              "xp": 30,
              "responseSpeakerId": "branca",
              "response": "DOCK_COUNT처럼 상대가 추가한 내용까지 사라집니다."
            },
            {
              "label": "마커는 그대로 두고 일단 커밋한다",
              "tag": "마커 잔존",
              "quality": "risky",
              "delta": {
                "stability": -14,
                "collaboration": -6,
                "traceability": -4,
                "speed": 4
              },
              "xp": 10,
              "responseSpeakerId": "branca",
              "response": "마커가 코드에 남으면 빌드가 깨집니다."
            }
          ]
        },
        {
          "step": 3,
          "type": "debug",
          "speakerId": "branca",
          "short": "충돌 파일 정리",
          "inputKind": "file",
          "fileName": "src/port.js",
          "text": "src/port.js의 충돌을 정리하세요. 공식 부두 이름과 DOCK_COUNT를 모두 남기고 마커는 제거합니다.",
          "starterCode": "<<<<<<< HEAD\nconst PORT_NAME = \"북극 보관소 부두\";\n=======\nconst PORT_NAME = \"북극 Git 보관소 부두\";\nconst DOCK_COUNT = 8;\n>>>>>>> feature/dock",
          "callout": {
            "kind": "info",
            "text": "정리 후에는 git add src/port.js → git commit으로 병합을 마칩니다."
          }
        }
      ],
      "checks": [
        {
          "kind": "regex_absent",
          "pattern": "^(<{7}|={7}|>{7})",
          "message": "충돌 마커(<<<<<<<, =======, >>>>>>>)를 모두 제거해야 합니다."
        },
        {
          "kind": "regex_present",
          "pattern": "PORT_NAME\\s*=\\s*\\\"북극 Git 보관소 부두\\\"",
          "message": "공식 부두 이름(\"북극 Git 보관소 부두\")을 사용해야 합니다."
        },
        {
          "kind": "regex_absent",
          "pattern": "\\\"북극 보관소 부두\\\"",
          "message": "옛 부두 이름이 남아 있습니다."
        },
        {
          "kind": "regex_present",
          "pattern": "DOCK_COUNT\\s*=\\s*8",
          "message": "feature/dock에서 추가한 DOCK_COUNT = 8을 남겨야 합니다."
        }
      ],
      "codex": {
        "keyTakeaway": "충돌 해결은 양쪽 의도를 확인해 내용을 합치고 마커를 모두 지운 뒤 add → commit하는 과정입니다.",
        "guideUrl": "/git/03_merge/index.html"
      },
      "territoryId": "04_branch_merge",
      "waveIndex": 6,
      "totalWaves": 7,
      "chapter": "병합 작전",
      "chapterIndex": 2
    },
    {
      "schemaVersion": 1,
      "id": "git-03-feature-merge-build",
      "planetKey": "earth",
      "realmKey": "git",
      "unit": "03_merge",
      "order": 4,
      "title": "부두 증축 원정 — 기능 브랜치 개발부터 병합까지",
      "summary": "기능 브랜치 생성, 커밋, main 병합, 브랜치 정리까지 한 번의 흐름으로 직접 작성합니다.",
      "level": "intermediate",
      "mode": "build",
      "minutes": 10,
      "mentorId": "branca",
      "mascotId": "pully",
      "tags": [
        "branch",
        "merge",
        "종합 실습"
      ],
      "goals": [
        {
          "text": "기능 브랜치를 만들고 커밋한다",
          "step": 1
        },
        {
          "text": "main으로 돌아가 병합한다",
          "step": 2
        },
        {
          "text": "병합된 브랜치를 안전하게 삭제한다",
          "step": 3
        }
      ],
      "hints": [
        "1단계 힌트: 순서는 브랜치 생성 → add → commit → main 이동 → merge → 브랜치 삭제입니다.",
        "2단계 힌트: 병합이 끝난 브랜치는 git branch -d로 지웁니다. -D는 병합 여부를 확인하지 않습니다.",
        "3단계 힌트: git switch -c feature/dock → git add src/port.js → git commit -m \"feat: add dock\" → git switch main → git merge feature/dock → git branch -d feature/dock"
      ],
      "steps": [
        {
          "step": 1,
          "type": "dialogue",
          "speakerId": "branca",
          "short": "원정 명령",
          "text": "보관소 부두를 증축합니다. feature/dock 브랜치에서 src/port.js를 고친 뒤 main에 합치고 항로를 정리하세요."
        },
        {
          "step": 2,
          "type": "build",
          "speakerId": "branca",
          "short": "원정 명령 작성",
          "inputKind": "cli",
          "text": "main 브랜치에서 시작합니다. feature/dock 브랜치를 만들어 src/port.js 변경을 커밋하고, main에 병합한 뒤 feature/dock을 삭제하는 명령을 순서대로 작성하세요.",
          "starterCode": "# 현재 브랜치: main\n# 여기에 명령을 한 줄씩 작성하세요\n",
          "callout": {
            "kind": "info",
            "text": "커밋 메시지는 따옴표로 감싸 한 줄로 작성합니다."
          }
        }
      ],
      "checks": [
        {
          "kind": "command_sequence",
          "patterns": [
            "git\\s+(switch\\s+(-c|--create)|checkout\\s+-b)\\s+feature/dock\\b",
            "git\\s+add\\s+\\S+",
            "git\\s+commit\\s+(-\\w*m|--message)\\s*[\\\"'].+[\\\"']",
            "git\\s+(switch|checkout)\\s+main\\b",
            "git\\s+merge\\s+feature/dock\\b",
            "git\\s+branch\\s+(-d|--delete)\\s+feature/dock\\b"
          ],
          "message": "브랜치 생성 → add → commit → main 이동 → merge → 브랜치 삭제 순서를 지켜야 합니다."
        },
        {
          "kind": "regex_absent",
          "pattern": "git\\s+branch\\s+-D\\b",
          "message": "병합 확인 없이 지우는 -D 대신 -d를 사용하세요."
        },
        {
          "kind": "regex_absent",
          "pattern": "push\\s+(-f|--force)\\b",
          "message": "강제 푸시는 필요하지 않습니다."
        }
      ],
      "codex": {
        "keyTakeaway": "기능 브랜치 흐름은 생성 → 커밋 → main 병합 → git branch -d 정리로 마무리합니다.",
        "guideUrl": "/git/03_merge/index.html"
      },
      "territoryId": "04_branch_merge",
      "waveIndex": 7,
      "totalWaves": 7,
      "chapter": "병합 작전",
      "chapterIndex": 2
    }
  ],
  "05_github_remote": [
    {
      "schemaVersion": 1,
      "id": "git-04-remote-quiz",
      "planetKey": "earth",
      "realmKey": "git",
      "unit": "04_remote",
      "order": 1,
      "title": "원양 서고와의 교신 — fetch · pull · push",
      "summary": "원격 저장소와 기록을 주고받는 fetch·pull·push의 차이와 origin/main의 의미를 확인합니다.",
      "level": "intermediate",
      "mode": "quiz",
      "minutes": 6,
      "mentorId": "pully",
      "mascotId": "pully",
      "tags": [
        "remote",
        "fetch",
        "pull",
        "push"
      ],
      "goals": [
        {
          "text": "fetch와 pull의 차이를 설명한다",
          "step": 1
        },
        {
          "text": "원격 추적 브랜치를 이해한다",
          "step": 2
        },
        {
          "text": "push 거절 메시지의 의미를 안다",
          "step": 3
        }
      ],
      "hints": [
        "1단계 힌트: fetch는 '소식만 받아 오기', pull은 '받아 와서 내 항로에 합치기'입니다.",
        "2단계 힌트: origin/main은 마지막으로 교신했을 때 원격 main이 어디 있었는지 기억하는 표지입니다.",
        "3단계 힌트: push가 거절되면 원격에 내가 없는 커밋이 있다는 뜻이니 먼저 받아 와서 합쳐야 합니다."
      ],
      "steps": [
        {
          "step": 1,
          "type": "dialogue",
          "speakerId": "pully",
          "short": "원양 교신",
          "text": "보관소의 기록은 원양 서고(origin)와도 주고받아야 합니다. 교신 방법을 헷갈리면 동료의 기록을 덮어쓸 수 있습니다."
        },
        {
          "step": 2,
          "type": "quiz",
          "speakerId": "pully",
          "short": "fetch와 pull",
          "prompt": "`git fetch`와 `git pull`의 차이는?",
          "choices": [
            {
              "label": "fetch는 원격 기록만 받아 오고, pull은 받아 온 뒤 현재 브랜치에 합친다",
              "correct": true,
              "response": "맞습니다. pull = fetch + merge(또는 rebase)입니다."
            },
            {
              "label": "fetch는 업로드, pull은 다운로드다",
              "correct": false,
              "response": "업로드는 push입니다."
            },
            {
              "label": "둘은 완전히 같은 명령이다",
              "correct": false,
              "response": "fetch는 내 작업 브랜치를 바꾸지 않습니다."
            }
          ]
        },
        {
          "step": 3,
          "type": "quiz",
          "speakerId": "pully",
          "short": "원격 추적 브랜치",
          "prompt": "`origin/main`은 무엇입니까?",
          "choices": [
            {
              "label": "마지막 fetch 시점의 원격 main 위치를 기억하는 원격 추적 브랜치",
              "correct": true,
              "response": "정확합니다. fetch할 때마다 갱신됩니다."
            },
            {
              "label": "원격 서버에서 실시간으로 바뀌는 main",
              "correct": false,
              "response": "교신(fetch)하기 전에는 갱신되지 않습니다."
            },
            {
              "label": "내 로컬 main의 백업 복사본",
              "correct": false,
              "response": "원격 상태를 비추는 표지입니다."
            }
          ]
        },
        {
          "step": 4,
          "type": "quiz",
          "speakerId": "pully",
          "short": "push 거절",
          "prompt": "`! [rejected] main -> main (fetch first)`의 의미는?",
          "choices": [
            {
              "label": "원격에 내 로컬에 없는 커밋이 있어 먼저 받아 와 합쳐야 한다",
              "correct": true,
              "response": "맞습니다. 강제로 덮어쓰지 말고 pull 후 다시 push하세요."
            },
            {
              "label": "인터넷 연결이 끊겼다",
              "correct": false,
              "response": "연결 문제라면 다른 오류가 표시됩니다."
            },
            {
              "label": "push 권한이 없다",
              "correct": false,
              "response": "권한 문제는 403·permission denied로 나타납니다."
            }
          ]
        }
      ],
      "codex": {
        "keyTakeaway": "fetch는 받아 오기만, pull은 받아서 합치기이며, push가 거절되면 먼저 원격 변경을 합친 뒤 다시 push합니다.",
        "guideUrl": "/git/04_remote/index.html"
      },
      "territoryId": "05_github_remote",
      "waveIndex": 1,
      "totalWaves": 3
    },
    {
      "schemaVersion": 1,
      "id": "git-04-push-rejected-decision",
      "planetKey": "earth",
      "realmKey": "git",
      "unit": "04_remote",
      "order": 2,
      "title": "엇갈린 교신 — push 거절 대응 전략",
      "summary": "동료가 먼저 push해 내 push가 거절됐을 때 이력을 지키며 반영하는 방법을 고릅니다.",
      "level": "intermediate",
      "mode": "decision",
      "minutes": 6,
      "mentorId": "pully",
      "mascotId": "pully",
      "tags": [
        "push",
        "pull --rebase",
        "force push"
      ],
      "goals": [
        {
          "text": "push 거절의 원인을 진단한다",
          "step": 1
        },
        {
          "text": "동료의 기록을 지키는 대응을 고른다",
          "step": 2
        }
      ],
      "hints": [
        "1단계 힌트: 거절은 오류가 아니라 '동료 기록을 덮어쓰지 않도록' 막아 준 것입니다.",
        "2단계 힌트: 내 커밋이 아직 공유되지 않았다면 원격 위로 다시 쌓아도 됩니다.",
        "3단계 힌트: git pull --rebase origin main으로 내 커밋을 원격 위에 올린 뒤 git push origin main 하세요."
      ],
      "steps": [
        {
          "step": 1,
          "type": "dialogue",
          "speakerId": "pully",
          "short": "교신 거절",
          "text": "봉화 신호 기능을 커밋하고 push했지만 거절됐습니다. 그사이 동료가 main에 다른 기록을 올렸습니다."
        },
        {
          "step": 2,
          "type": "decision",
          "speakerId": "pully",
          "short": "대응 선택",
          "prompt": "가장 적절한 대응은 무엇입니까?",
          "choices": [
            {
              "label": "git pull --rebase로 원격 기록을 받아 내 커밋을 그 위에 올린 뒤 push한다",
              "tag": "동기화 후 push",
              "quality": "best",
              "delta": {
                "stability": 12,
                "collaboration": 12,
                "traceability": 10,
                "speed": 0
              },
              "xp": 130,
              "responseSpeakerId": "pully",
              "response": "좋습니다. 동료 기록은 그대로 두고 내 커밋만 위에 깔끔하게 올라갑니다."
            },
            {
              "label": "git pull(merge)로 병합 커밋을 만든 뒤 push한다",
              "tag": "병합 커밋",
              "quality": "partial",
              "delta": {
                "stability": 8,
                "collaboration": 8,
                "traceability": 2,
                "speed": 0
              },
              "xp": 90,
              "responseSpeakerId": "pully",
              "response": "안전하지만 이런 일이 잦으면 의미 없는 병합 커밋이 이력에 쌓입니다."
            },
            {
              "label": "git push --force로 원격을 내 로컬로 덮어쓴다",
              "tag": "동료 기록 삭제",
              "quality": "risky",
              "delta": {
                "stability": -14,
                "collaboration": -14,
                "traceability": -12,
                "speed": 6
              },
              "xp": 10,
              "responseSpeakerId": "pully",
              "response": "동료가 올린 커밋이 원격에서 사라집니다. 공유 브랜치 강제 푸시는 금물입니다."
            }
          ]
        }
      ],
      "codex": {
        "keyTakeaway": "push가 거절되면 강제로 덮지 말고, 원격 변경을 받아 합친(pull --rebase 또는 merge) 뒤 다시 push합니다.",
        "guideUrl": "/git/04_remote/index.html"
      },
      "territoryId": "05_github_remote",
      "waveIndex": 2,
      "totalWaves": 3
    },
    {
      "schemaVersion": 1,
      "id": "git-04-force-push-debug",
      "planetKey": "earth",
      "realmKey": "git",
      "unit": "04_remote",
      "order": 3,
      "title": "덮어쓰기 직전의 교신 — 강제 push 바로잡기",
      "summary": "거절된 push를 --force로 밀어붙이려는 명령을 진단하고 동기화 후 push하도록 고칩니다.",
      "level": "intermediate",
      "mode": "debug",
      "minutes": 8,
      "mentorId": "pully",
      "mascotId": "pully",
      "tags": [
        "push",
        "pull --rebase",
        "force push"
      ],
      "goals": [
        {
          "text": "강제 push의 위험을 진단한다",
          "step": 1
        },
        {
          "text": "원격 변경을 먼저 반영하는 명령으로 고친다",
          "step": 2
        },
        {
          "text": "안전하게 다시 push한다",
          "step": 3
        }
      ],
      "hints": [
        "1단계 힌트: 문제의 줄은 거절 직후의 git push --force입니다.",
        "2단계 힌트: push 전에 원격 기록을 받아 합치는 단계가 빠져 있습니다.",
        "3단계 힌트: git push --force 대신 git pull --rebase origin main → git push origin main으로 고치세요."
      ],
      "steps": [
        {
          "step": 1,
          "type": "dialogue",
          "speakerId": "pully",
          "short": "위험한 명령",
          "text": "신입 항해사가 거절된 push를 --force로 밀어붙이려 합니다. 실행되면 동료의 기록이 원양 서고에서 사라집니다."
        },
        {
          "step": 2,
          "type": "decision",
          "speakerId": "pully",
          "short": "진단",
          "prompt": "이 명령 흐름의 핵심 문제는?",
          "choices": [
            {
              "label": "원격 변경을 받아 오지 않고 --force로 덮어쓰는 것",
              "tag": "원인 정확",
              "quality": "best",
              "delta": {
                "stability": 10,
                "collaboration": 10,
                "traceability": 6,
                "speed": 0
              },
              "xp": 120,
              "responseSpeakerId": "pully",
              "response": "정확합니다. 받아서 합친 뒤 일반 push로 충분합니다."
            },
            {
              "label": "커밋 메시지 형식이 틀린 것",
              "tag": "핵심 아님",
              "quality": "risky",
              "delta": {
                "stability": -4,
                "collaboration": -2,
                "traceability": 0,
                "speed": 0
              },
              "xp": 30,
              "responseSpeakerId": "pully",
              "response": "메시지는 문제가 없습니다. 원격 기록을 덮어쓰는 것이 문제입니다."
            },
            {
              "label": "origin 대신 upstream을 써야 하는 것",
              "tag": "핵심 아님",
              "quality": "risky",
              "delta": {
                "stability": -4,
                "collaboration": -2,
                "traceability": 0,
                "speed": 0
              },
              "xp": 30,
              "responseSpeakerId": "pully",
              "response": "원격 이름은 올바릅니다."
            }
          ]
        },
        {
          "step": 3,
          "type": "debug",
          "speakerId": "pully",
          "short": "교신 명령 수정",
          "inputKind": "cli",
          "text": "강제 push 없이 동료의 기록을 반영한 뒤 내 커밋을 올리도록 명령을 고치세요.",
          "starterCode": "git commit -m \"feat: beacon signal\"\ngit push origin main\n# ! [rejected] main -> main (fetch first)\ngit push --force origin main",
          "callout": {
            "kind": "warn",
            "text": "--force와 -f는 원격 이력을 내 로컬 상태로 덮어씁니다."
          }
        }
      ],
      "checks": [
        {
          "kind": "regex_absent",
          "pattern": "git\\s+push\\b.*\\s(-f|--force(-with-lease)?)\\b",
          "message": "강제 push(-f, --force)를 사용하지 마세요."
        },
        {
          "kind": "regex_present",
          "pattern": "git\\s+pull\\b|git\\s+(rebase|merge)\\s+origin/main\\b",
          "message": "push 전에 원격 변경을 받아 합쳐야 합니다(git pull --rebase origin main)."
        },
        {
          "kind": "command_sequence",
          "patterns": [
            "git\\s+commit\\b",
            "git\\s+pull\\b|git\\s+(rebase|merge)\\s+origin/main\\b",
            "git\\s+push\\b"
          ],
          "message": "커밋 → 원격 변경 반영 → push 순서여야 합니다."
        }
      ],
      "codex": {
        "keyTakeaway": "거절된 push는 --force가 아니라 원격 변경을 먼저 반영(pull --rebase)한 뒤 일반 push로 해결합니다.",
        "guideUrl": "/git/04_remote/index.html"
      },
      "territoryId": "05_github_remote",
      "waveIndex": 3,
      "totalWaves": 3
    }
  ]
};

export const ALL_ENCOUNTERS = Object.values(TERRITORY_ENCOUNTERS).flat();

export const TOTAL_ENCOUNTER_COUNT = ALL_ENCOUNTERS.length;
