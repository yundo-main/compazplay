const NEARFIELD_STORAGE_KEY = "compazplay-nearfield-v1";
const NEARFIELD_SPOT_IDS = [
  "plaza",
  "beacon-hill",
  "workshop",
  "harbor",
  "pythonia",
  "tabula",
] as const;

function readLocalNearfieldProgress(): {
  completedSpots: string[];
  allDone: boolean;
} {
  if (typeof window === "undefined") {
    return { completedSpots: [], allDone: false };
  }
  try {
    const raw = window.localStorage.getItem(NEARFIELD_STORAGE_KEY);
    if (!raw) return { completedSpots: [], allDone: false };
    const parsed = JSON.parse(raw) as { completedSpots?: unknown };
    const completedSpots = Array.isArray(parsed.completedSpots)
      ? parsed.completedSpots.filter((v): v is string => typeof v === "string")
      : [];
    const allDone = NEARFIELD_SPOT_IDS.every((id) => completedSpots.includes(id));
    return { completedSpots, allDone };
  } catch {
    return { completedSpots: [], allDone: false };
  }
}

export type GuildHallKey =
  | "security"
  | "infra"
  | "frontend"
  | "fullstack"
  | "data"
  | "ai";

export type ExplorerRankKey =
  | "wanderer"
  | "traveler"
  | "explorer"
  | "pioneer"
  | "cartographer";

export type GuildRankKey = "apprentice" | "journeyman" | "artisan";

export type GuildQuestDifficulty = "basic" | "intermediate" | "advanced";

export type GuildQuestStatus = "accepted" | "completed";

export interface ExplorerRankMeta {
  readonly tier: 1 | 2 | 3 | 4 | 5;
  readonly key: ExplorerRankKey;
  readonly name: string;
  readonly englishName: string;
  readonly condition: string;
  readonly description: string;
}

export interface GuildRankMeta {
  readonly tier: 1 | 2 | 3;
  readonly key: GuildRankKey;
  readonly name: string;
  readonly englishName: string;
  readonly venue: string;
  readonly condition: string;
  readonly role: string;
}

export interface GuildDirectoryEntry {
  readonly key: GuildHallKey;
  readonly name: string;
  readonly englishName: string;
  readonly planetKey: string;
  readonly planetName: string;
  readonly planetHref: string;
  readonly guildMaster: string;
  readonly continents: string;
  readonly characters: string;
  readonly focus: string;
  readonly accentHex: string;
}

export interface GuildQuestItem {
  readonly slug: string;
  readonly guildKey: GuildHallKey;
  readonly title: string;
  readonly difficulty: GuildQuestDifficulty;
  readonly summary: string;
  readonly deliverable: string;
  readonly continentName: string;
}

export interface ArtisanExamQuestion {
  readonly id: string;
  readonly guildKey: GuildHallKey;
  readonly prompt: string;
  readonly choices: readonly [string, string, string, string];
  readonly correctIndex: 0 | 1 | 2 | 3;
  readonly explanation: string;
}

export interface ArtisanExamQuestionResult {
  readonly questionId: string;
  readonly selectedIndex: number | null;
  readonly correctIndex: 0 | 1 | 2 | 3;
  readonly isCorrect: boolean;
  readonly explanation: string;
}

export interface ArtisanExamGradeResult {
  readonly guildKey: GuildHallKey;
  readonly total: number;
  readonly correctCount: number;
  readonly scorePercent: number;
  readonly passed: boolean;
  readonly passingCount: number;
  readonly details: readonly ArtisanExamQuestionResult[];
}

export interface GuildMembershipRecord {
  readonly guildKey: GuildHallKey;
  readonly rank: GuildRankKey;
  readonly joinedAt: string;
  readonly artisanCertifiedAt: string | null;
  readonly examBestScore: number | null;
}

export interface GuildQuestProgressRecord {
  readonly slug: string;
  readonly guildKey: GuildHallKey;
  readonly status: GuildQuestStatus;
  readonly note: string;
  readonly evidenceUrl: string;
  readonly acceptedAt: string;
  readonly completedAt: string | null;
}

export interface GuildArtisanExamAttempt {
  readonly guildKey: GuildHallKey;
  readonly score: number;
  readonly total: number;
  readonly passed: boolean;
  readonly attemptedAt: string;
}

export interface GuildHallState {
  readonly explorerRank: ExplorerRankKey;
  readonly earthCertEarned: boolean;
  readonly earthCompletedSpots: string[];
  readonly memberships: Partial<Record<GuildHallKey, GuildMembershipRecord>>;
  readonly quests: Record<string, GuildQuestProgressRecord>;
  readonly examHistory: GuildArtisanExamAttempt[];
  readonly source: "supabase" | "local";
  readonly updatedAt: string | null;
}

export interface ComputeExplorerRankInput {
  readonly earthCertEarned: boolean;
  readonly completedGuildQuests: number;
  readonly artisanGuildsCount: number;
}

/** 05-ranks.md 정본 — 개인 탐험 등급 5단계 */
export const EXPLORER_RANKS: readonly ExplorerRankMeta[] = [
  {
    tier: 1,
    key: "wanderer",
    name: "나그네",
    englishName: "Wanderer",
    condition: "쉘터에서 나침반 수령",
    description: "아스트롤라베 환성에 첫발을 디딘 입문 탐험가입니다.",
  },
  {
    tier: 2,
    key: "traveler",
    name: "여행자",
    englishName: "Traveler",
    condition: "지구 탐사 완주 · 초보 탐험가 증명서 획득",
    description: "지구 근교 답사를 마치고 리카호로 출항할 자격을 얻었습니다.",
  },
  {
    tier: 3,
    key: "explorer",
    name: "탐험가",
    englishName: "Explorer",
    condition: "길드 실무 의뢰 2건 이상 완료",
    description: "여러 기술 대륙을 누비며 현장 의뢰를 수행하는 탐험가입니다.",
  },
  {
    tier: 4,
    key: "pioneer",
    name: "개척자",
    englishName: "Pioneer",
    condition: "길드 의뢰 4건 이상 완료 또는 장인 인증 1개 이상",
    description: "행성 간 실무 의뢰와 장인 검증을 돌파한 선구자입니다.",
  },
  {
    tier: 5,
    key: "cartographer",
    name: "지도 제작자",
    englishName: "Cartographer",
    condition: "장인 인증 3개 이상 및 길드 의뢰 6건 이상 완료",
    description: "성해의 항로와 6대 길드의 지식을 엮어 지도를 그리는 최고위 탐험가입니다.",
  },
] as const;

/** 03-guilds.md · 05-ranks.md 정본 — 길드 일반 인증 3단계 */
export const GUILD_RANKS: readonly GuildRankMeta[] = [
  {
    tier: 1,
    key: "apprentice",
    name: "견습",
    englishName: "Apprentice",
    venue: "길드 전당",
    condition: "길드 등록 시 자동 부여",
    role: "길드 입문 · 의뢰 게시판 열람 및 수락",
  },
  {
    tier: 2,
    key: "journeyman",
    name: "기능공",
    englishName: "Journeyman",
    venue: "길드 전당",
    condition: "소속 길드 의뢰 1건 이상 완료",
    role: "실무 능력 확인 · 장인 시험 응시 권장",
  },
  {
    tier: 3,
    key: "artisan",
    name: "장인",
    englishName: "Artisan",
    venue: "장인 시험장",
    condition: "길드별 5문항 (6대 길드 총 30문항 풀) · 80%(4/5) 이상 합격",
    role: "공식 길드 장인 · 후배 멘토 · 생츄어리 마스터 응시 자격",
  },
] as const;

/** 03-guilds.md 정본 — 6대 길드 디렉터리 */
export const GUILD_DIRECTORY: readonly GuildDirectoryEntry[] = [
  {
    key: "security",
    name: "보안 길드",
    englishName: "Security Guild",
    planetKey: "secura",
    planetName: "시큐라 행성",
    planetHref: "/planets/secura",
    guildMaster: "사이퍼",
    continents: "쉘리아 대륙 · 크립토스 요새섬",
    characters: "루트",
    focus: "리눅스 권한 · 서버 하드닝 · 암호화 · 웹 보안",
    accentHex: "#7bd3f6",
  },
  {
    key: "infra",
    name: "인프라 길드",
    englishName: "Infra Guild",
    planetKey: "hexaris",
    planetName: "헥사리스 행성",
    planetHref: "/planets/hexaris",
    guildMaster: "헬름",
    continents: "미러포지 계곡 · 컨테이너 자유항 · 헬름스피어 군도 · 스트라투스 고원",
    characters: "베른 · 도크 · 아에라",
    focus: "가상화 · 컨테이너 · 오케스트레이션 · 클라우드 구축",
    accentHex: "#e6b86a",
  },
  {
    key: "frontend",
    name: "프론트엔드 길드",
    englishName: "Frontend Guild",
    planetKey: "asciia",
    planetName: "아스키아 행성",
    planetHref: "/planets/asciia",
    guildMaster: "마르카",
    continents: "히페리아 대륙 · 컴포넨타 군도",
    characters: "킷",
    focus: "HTML/CSS/JS · React 컴포넌트 · 접근성",
    accentHex: "#8ad7f5",
  },
  {
    key: "fullstack",
    name: "풀스택 길드",
    englishName: "Full-stack Guild",
    planetKey: "boolia",
    planetName: "불리아 행성",
    planetHref: "/planets/boolia",
    guildMaster: "아르킴",
    continents: "청사진 군도 · 톱니바퀴 조선소 · 세르바 대륙",
    characters: "세라 · 마르쿠스 · 린 · 코그 · 포르타",
    focus: "요구사항 → 설계 → 서버/API 구현 → CI/CD 배포",
    accentHex: "#f0c97a",
  },
  {
    key: "data",
    name: "데이터 길드",
    englishName: "Data Guild",
    planetKey: "logica",
    planetName: "로지카 행성",
    planetHref: "/planets/logica",
    guildMaster: "케플러",
    continents: "메트리카 평원",
    characters: "유나 · 테오 · 클라라",
    focus: "EDA · 통계 · 가설검정 · 회귀 · 의사결정 대시보드",
    accentHex: "#7ee3ca",
  },
  {
    key: "ai",
    name: "AI 길드",
    englishName: "AI Guild",
    planetKey: "langlia",
    planetName: "랑글리아 행성",
    planetHref: "/langlia",
    guildMaster: "아리아",
    continents: "그라디엔트 고원 · 오라클 그래프 성채",
    characters: "데센 · 제미 · 치엔원 · 클로도 · 코데스 · 라마",
    focus: "ML 모델 · LangChain/LangGraph 에이전트",
    accentHex: "#e06d58",
  },
] as const;

/** 6대 길드별 실무 의뢰 2종 (총 12종) */
export const GUILD_QUEST_CATALOG: readonly GuildQuestItem[] = [
  // 보안 길드
  {
    slug: "security-linux-hardening",
    guildKey: "security",
    title: "리눅스 최소 권한 & SSH 요새화 점검",
    difficulty: "basic",
    summary:
      "운영 리눅스 서버에서 불필요한 root 원격 로그인을 차단하고, 서비스 계정에 최소 권한(chmod/chown/sudoers)을 부여하는 보안 하드닝 의뢰입니다.",
    deliverable: "sshd_config 변경 내역 및 권한 감사 체크리스트 메모",
    continentName: "쉘리아 대륙",
  },
  {
    slug: "security-web-crypto-audit",
    guildKey: "security",
    title: "비밀번호 해싱 & OWASP 웹 취약점 방어 보고서",
    difficulty: "intermediate",
    summary:
      "로그인·API 엔드포인트에서 SQL Injection, XSS, CSRF와 평문 비밀번호 저장 위험을 식별하고 Argon2/bcrypt 및 파라미터 바인딩 개선안을 작성합니다.",
    deliverable: "취약점 3종 재현 시나리오 및 방어 코드/정책 링크",
    continentName: "크립토스 요새섬",
  },
  // 인프라 길드
  {
    slug: "infra-docker-multistage",
    guildKey: "infra",
    title: "멀티스테이지 Dockerfile 경량화 & 네트워크 격리",
    difficulty: "basic",
    summary:
      "빌드 도구와 런타임 이미지를 분리해 컨테이너 이미지 크기를 줄이고, Docker Compose 내부 브리지 네트워크로 DB 포트를 외부와 격리합니다.",
    deliverable: "멀티스테이지 Dockerfile과 이미지 크기 비교 기록",
    continentName: "컨테이너 자유항",
  },
  {
    slug: "infra-k8s-zero-downtime",
    guildKey: "infra",
    title: "Kubernetes RollingUpdate & ReadinessProbe 구성",
    difficulty: "advanced",
    summary:
      "Deployment에 readinessProbe·livenessProbe와 maxUnavailable 정책을 설계해 신규 버전 배포 중 요청 유실 없는 무중단 전환을 검증합니다.",
    deliverable: "Deployment/Service 매니페스트 요약 및 롤아웃 점검 로그",
    continentName: "헬름스피어 군도",
  },
  // 프론트엔드 길드
  {
    slug: "frontend-semantic-a11y",
    guildKey: "frontend",
    title: "시맨틱 마크업 & 키보드 접근성 리팩터링",
    difficulty: "basic",
    summary:
      "div 중심 UI를 landmark(header/nav/main/section)와 button/label 구조로 재정비하고, 키보드 포커스 이동과 명도 대비 기준(WCAG AA)을 충족합니다.",
    deliverable: "접근성 개선 전후 비교 메모 또는 PR/데모 링크",
    continentName: "히페리아 대륙",
  },
  {
    slug: "frontend-react-state-architecture",
    guildKey: "frontend",
    title: "React 커스텀 훅 분리 & 낙관적 UI 상태 설계",
    difficulty: "intermediate",
    summary:
      "복잡한 폼·필터 상태를 커스텀 훅으로 분리하고, 서버 응답 대기 중 즉각 피드백과 실패 시 롤백이 동작하는 컴포넌트 구조를 구현합니다.",
    deliverable: "상태 흐름 다이어그램 및 컴포넌트 구현 링크",
    continentName: "컴포넨타 군도",
  },
  // 풀스택 길드
  {
    slug: "fullstack-srs-api-blueprint",
    guildKey: "fullstack",
    title: "요구사항 명세(SRS) & REST API 계약 설계",
    difficulty: "basic",
    summary:
      "핵심 사용자 시나리오에서 기능·비기능 요구사항을 도출하고, 요청/응답 스키마·오류 코드·인증 경계를 담은 API 명세서를 완성합니다.",
    deliverable: "요구사항 정의서 및 OpenAPI/엔드포인트 표 링크",
    continentName: "청사진 군도",
  },
  {
    slug: "fullstack-cicd-pipeline",
    guildKey: "fullstack",
    title: "테스트·타입체크 자동화 CI/CD 파이프라인 구축",
    difficulty: "intermediate",
    summary:
      "PR 단계에서 린트·타입체크·단위 테스트를 자동 검증하고, main 병합 시 프리뷰/프로덕션 배포와 롤백 기준이 작동하도록 파이프라인을 구성합니다.",
    deliverable: "워크플로 YAML 핵심 구조 및 실행 성공 증빙",
    continentName: "톱니바퀴 조선소",
  },
  // 데이터 길드
  {
    slug: "data-eda-quality-report",
    guildKey: "data",
    title: "결측치·이상치 정제 및 탐색적 데이터 분석(EDA)",
    difficulty: "basic",
    summary:
      "원본 데이터셋의 분포·결측 패턴·이상치를 진단하고, 도메인 근거에 기반한 전처리 기준과 핵심 변수 상관관계 인사이트를 정리합니다.",
    deliverable: "전처리 기준표와 핵심 시각화 인사이트 요약",
    continentName: "메트리카 평원",
  },
  {
    slug: "data-ab-hypothesis-dashboard",
    guildKey: "data",
    title: "A/B 테스트 가설검정 & KPI 의사결정 대시보드",
    difficulty: "intermediate",
    summary:
      "실험군·대조군 전환율 차이에 대한 귀무가설·유의수준·p-value를 해석하고, 경영진/팀이 바로 실행할 수 있는 핵심 KPI 대시보드 시안을 제출합니다.",
    deliverable: "가설검정 해석 메모 및 대시보드 스크린샷/링크",
    continentName: "메트리카 평원",
  },
  // AI 길드
  {
    slug: "ai-ml-evaluation-pipeline",
    guildKey: "ai",
    title: "교차 검증 & 불균형 데이터 분류 모델 개선",
    difficulty: "intermediate",
    summary:
      "정확도(Accuracy) 함정을 피하기 위해 Stratified K-Fold와 Precision/Recall/F1·PR-AUC 지표로 모델을 비교하고 피처 엔지니어링 효과를 검증합니다.",
    deliverable: "베이스라인 대비 지표 개선표 및 실험 기록",
    continentName: "그라디엔트 고원",
  },
  {
    slug: "ai-langgraph-tool-agent",
    guildKey: "ai",
    title: "LangGraph 상태 그래프 & 도구 호출 에이전트 설계",
    difficulty: "advanced",
    summary:
      "상태(State), 조건부 분기(Conditional Edge), 도구 호출 실패 재시도와 최대 반복 가드레일을 갖춘 실무형 AI 에이전트 워크플로를 설계합니다.",
    deliverable: "상태 전이 그래프 설계 메모 및 실행 트레이스 링크",
    continentName: "오라클 그래프 성채",
  },
] as const;

export const ARTISAN_EXAM_PASSING_SCORE = 4;
export const ARTISAN_EXAM_QUESTIONS_PER_GUILD = 5;

/** 6대 길드별 장인 온라인 인증 객관식 실무 문항 각 5문항 (총 30문항) */
export const ARTISAN_EXAM_BANK: readonly ArtisanExamQuestion[] = [
  // ================= 보안 길드 (5문항) =================
  {
    id: "sec-q1",
    guildKey: "security",
    prompt:
      "리눅스 서버에서 개인키 파일(~/.ssh/id_ed25519)의 권한이 너무 넓어 SSH 접속이 거부되었습니다. 가장 안전한 표준 권한 설정은 무엇입니까?",
    choices: ["chmod 777", "chmod 644", "chmod 600", "chmod 755"],
    correctIndex: 2,
    explanation:
      "SSH 개인키는 소유자만 읽기·쓰기가 가능하도록 600(-rw-------)으로 설정해야 다른 사용자나 그룹의 열람을 차단할 수 있습니다.",
  },
  {
    id: "sec-q2",
    guildKey: "security",
    prompt:
      "웹 애플리케이션에서 SQL Injection을 근본적으로 방어하는 가장 확실한 방법은 무엇입니까?",
    choices: [
      "사용자 입력에서 작은따옴표만 문자열 치환으로 제거한다",
      "Prepared Statement(파라미터 바인딩)를 사용해 쿼리 구조와 데이터를 분리한다",
      "프론트엔드 JavaScript 입력창 길이 제한만 적용한다",
      "에러 메시지를 숨기고 기존 문자열 결합 쿼리를 유지한다",
    ],
    correctIndex: 1,
    explanation:
      "Prepared Statement(파라미터 바인딩)는 SQL 구문과 사용자 데이터를 완전히 분리해 입력값이 SQL 명령으로 해석되는 것을 차단합니다.",
  },
  {
    id: "sec-q3",
    guildKey: "security",
    prompt:
      "사용자 비밀번호를 데이터베이스에 안전하게 보관할 때 권장되는 방식은 무엇입니까?",
    choices: [
      "SHA-256으로 솔트 없이 단일 해싱한다",
      "Base64로 인코딩해 저장한다",
      "사용자별 고유 솔트와 함께 Argon2id 또는 bcrypt 같은 느린 키 유도 함수를 사용한다",
      "고정 대칭키로 AES 암호화해 언제든 원문을 복호화할 수 있게 둔다",
    ],
    correctIndex: 2,
    explanation:
      "비밀번호는 복호화할 필요가 없으며, 레인보우 테이블과 무차별 대입 공격을 막기 위해 고유 솔트 + Argon2id/bcrypt를 사용해야 합니다.",
  },
  {
    id: "sec-q4",
    guildKey: "security",
    prompt:
      "세션 쿠키가 XSS 스크립트에 의해 탈취되거나 평문 HTTP 구간에서 노출되는 것을 줄이기 위해 반드시 함께 검토해야 할 쿠키 속성 조합은?",
    choices: [
      "HttpOnly + Secure + SameSite",
      "Domain=* + Max-Age=99999999",
      "Path=/api + NoStore",
      "Public + CrossOrigin",
    ],
    correctIndex: 0,
    explanation:
      "HttpOnly는 JS 접근을 차단하고, Secure는 HTTPS 전송만 허용하며, SameSite는 크로스 사이트 요청 위조(CSRF) 위험을 낮춥니다.",
  },
  {
    id: "sec-q5",
    guildKey: "security",
    prompt:
      "운영 리눅스 서버의 SSH 데몬(/etc/ssh/sshd_config) 하드닝 조치로 가장 적절한 조합은 무엇입니까?",
    choices: [
      "PermitRootLogin yes, PasswordAuthentication yes",
      "PermitRootLogin no, PasswordAuthentication no (키 기반 인증 사용)",
      "AllowUsers *, PermitEmptyPasswords yes",
      "Port 22 유지, 모든 계정에 비밀번호 없는 sudo 허용",
    ],
    correctIndex: 1,
    explanation:
      "root 직접 로그인을 비활성화하고 비밀번호 인증 대신 공개키 인증을 강제하면 무차별 대입(Brute-force) 공격 표면을 크게 줄일 수 있습니다.",
  },

  // ================= 인프라 길드 (5문항) =================
  {
    id: "inf-q1",
    guildKey: "infra",
    prompt:
      "Docker 멀티스테이지 빌드(Multi-stage build)를 사용하는 주된 이유로 가장 올바른 것은?",
    choices: [
      "컨테이너 내부에서 systemd를 자동 실행하기 위해",
      "빌드 시 필요한 컴파일러·의존성을 최종 런타임 이미지에서 제외해 용량과 공격 표면을 줄이기 위해",
      "호스트 커널 버전을 자동으로 업그레이드하기 위해",
      "Docker 볼륨 마운트를 생략하기 위해",
    ],
    correctIndex: 1,
    explanation:
      "멀티스테이지 빌드는 builder 스테이지의 산출물만 경량 런타임 이미지로 복사해 배포 속도와 보안을 동시에 개선합니다.",
  },
  {
    id: "inf-q2",
    guildKey: "infra",
    prompt:
      "Kubernetes에서 Pod가 실제로 트래픽을 처리할 준비가 되었는지 판단해 Service 엔드포인트 포함 여부를 결정하는 프로브는?",
    choices: ["livenessProbe", "readinessProbe", "metricsProbe", "auditProbe"],
    correctIndex: 1,
    explanation:
      "readinessProbe가 실패하면 Pod를 재시작하지 않고 Service 트래픽 라우팅 대상에서 제외해 장애 전파를 막습니다.",
  },
  {
    id: "inf-q3",
    guildKey: "infra",
    prompt:
      "컨테이너 애플리케이션의 설정(DB 주소, API 키 등)을 운영 환경별로 안전하게 분리하는 클라우드 네이티브 원칙은?",
    choices: [
      "환경마다 Dockerfile과 소스 코드를 별도 브랜치로 하드코딩한다",
      "동일한 불변 이미지를 빌드하고 환경 변수·Secret 저장소로 설정을 주입한다",
      "컨테이너 실행 후 SSH로 접속해 설정 파일을 수동 편집한다",
      "모든 비밀키를 Git 저장소 루트의 .env에 커밋한다",
    ],
    correctIndex: 1,
    explanation:
      "12-Factor App 원칙에 따라 빌드 산출물은 환경에 독립적으로 유지하고 설정과 비밀값은 런타임 외부에서 주입합니다.",
  },
  {
    id: "inf-q4",
    guildKey: "infra",
    prompt:
      "클라우드 VPC에서 데이터베이스 서버를 외부 인터넷에서 직접 접근할 수 없도록 배치하는 표준 네트워크 설계는?",
    choices: [
      "Public Subnet에 배치하고 0.0.0.0/0으로 DB 포트를 개방한다",
      "Private Subnet에 배치하고 애플리케이션 보안 그룹(Security Group)에서의 접근만 허용한다",
      "인터넷 게이트웨이에 DB를 직접 연결한다",
      "방화벽 규칙을 모두 제거해 지연 시간을 줄인다",
    ],
    correctIndex: 1,
    explanation:
      "DB는 Private Subnet에 격리하고 최소 권한 보안 그룹으로 애플리케이션 계층의 요청만 허용해야 합니다.",
  },
  {
    id: "inf-q5",
    guildKey: "infra",
    prompt:
      "IaC(Infrastructure as Code, 예: Terraform)를 도입했을 때 얻는 핵심 운영 이점은 무엇입니까?",
    choices: [
      "콘솔 클릭만으로 즉흥적인 수동 변경을 늘릴 수 있다",
      "인프라 구성을 코드로 버전 관리·리뷰·재현해 환경 간 구성 드리프트를 줄인다",
      "클라우드 비용이 자동으로 0원이 된다",
      "모니터링과 백업이 더 이상 필요 없어진다",
    ],
    correctIndex: 1,
    explanation:
      "IaC는 인프라 상태를 선언적 코드로 관리해 동일한 환경을 반복 구축하고 변경 이력을 Git으로 추적할 수 있게 합니다.",
  },

  // ================= 프론트엔드 길드 (5문항) =================
  {
    id: "fe-q1",
    guildKey: "frontend",
    prompt:
      "클릭 시 모달을 여는 동작을 구현할 때 시맨틱 HTML과 키보드 접근성 측면에서 가장 올바른 요소 선택은?",
    choices: [
      "<div onClick={openModal}>열기</div>",
      "<span onClick={openModal}>열기</span>",
      "<button type=\"button\" onClick={openModal}>열기</button>",
      "<a href=\"#\" onClick={openModal}>열기</a>",
    ],
    correctIndex: 2,
    explanation:
      "페이지 이동이 아닌 UI 동작에는 <button type=\"button\">을 사용해야 기본 포커스, Enter/Space 키 동작, 스크린리더 역할이 보장됩니다.",
  },
  {
    id: "fe-q2",
    guildKey: "frontend",
    prompt:
      "React에서 리스트를 렌더링할 때 배열 인덱스(index)를 key로 사용하면 문제가 발생하는 대표적인 경우는?",
    choices: [
      "항목이 정적이며 순서가 절대 바뀌지 않는 읽기 전용 메뉴",
      "항목이 중간에 추가·삭제되거나 정렬 순서가 바뀌고 각 항목이 내부 상태(input 등)를 가질 때",
      "리스트 길이가 3개 이하인 단순 아이콘 목록",
      "key를 아예 쓰지 않고 문자열만 렌더링할 때",
    ],
    correctIndex: 1,
    explanation:
      "순서가 바뀌거나 항목이 삽입·삭제될 때 인덱스를 key로 쓰면 React가 잘못된 DOM/컴포넌트 인스턴스를 재사용해 상태가 꼬입니다.",
  },
  {
    id: "fe-q3",
    guildKey: "frontend",
    prompt:
      "웹 성능 지표 중 페이지의 주요 콘텐츠가 화면에 표시되기까지 걸리는 시간을 측정하는 Core Web Vitals 지표는?",
    choices: ["LCP (Largest Contentful Paint)", "CLS (Cumulative Layout Shift)", "CORS", "TTFB만 해당"],
    correctIndex: 0,
    explanation:
      "LCP는 뷰포트 내 가장 큰 텍스트 블록이나 이미지가 렌더링되는 시점을 측정해 사용자가 체감하는 로딩 속도를 평가합니다.",
  },
  {
    id: "fe-q4",
    guildKey: "frontend",
    prompt:
      "React에서 useEffect 내부에 setInterval이나 window 이벤트 리스너를 등록했을 때 반드시 cleanup 함수를 반환해야 하는 이유는?",
    choices: [
      "JSX 문법 오류를 피하기 위해",
      "컴포넌트 언마운트·재실행 시 중복 리스너 누적과 메모리 누수를 방지하기 위해",
      "CSS 애니메이션을 활성화하기 위해",
      "SSR에서 자동으로 localStorage를 동기화하기 위해",
    ],
    correctIndex: 1,
    explanation:
      "정리(cleanup) 함수가 없으면 이전 구독과 타이머가 남아 메모리 누수와 의도치 않은 중복 상태 업데이트가 발생합니다.",
  },
  {
    id: "fe-q5",
    guildKey: "frontend",
    prompt:
      "CSS 레이아웃에서 이미지 로딩 전후에 화면이 덜컥 밀리는 현상(CLS)을 예방하는 가장 효과적인 방법은?",
    choices: [
      "이미지에 width/height 또는 aspect-ratio를 명시해 공간을 미리 확보한다",
      "모든 이미지를 position: fixed로 배치한다",
      "이미지를 항상 display: none으로 숨겼다가 3초 뒤 표시한다",
      "폰트 크기를 0px로 설정한다",
    ],
    correctIndex: 0,
    explanation:
      "브라우저가 이미지 다운로드 전에 레이아웃 크기를 계산할 수 있도록 width/height 또는 aspect-ratio를 지정하면 레이아웃 이동을 방지할 수 있습니다.",
  },

  // ================= 풀스택 길드 (5문항) =================
  {
    id: "fs-q1",
    guildKey: "fullstack",
    prompt:
      "REST API 설계에서 멱등성(Idempotency)이 보장되어야 하는 HTTP 메서드 조합으로 올바른 것은?",
    choices: ["POST, PATCH", "GET, PUT, DELETE", "POST, CONNECT", "OPTIONS만 해당"],
    correctIndex: 1,
    explanation:
      "GET, PUT, DELETE는 같은 요청을 여러 번 수행해도 서버 리소스의 최종 상태가 동일하게 유지되는 멱등성을 가져야 합니다.",
  },
  {
    id: "fs-q2",
    guildKey: "fullstack",
    prompt:
      "관계형 DB에서 주문 생성과 재고 차감을 함께 처리할 때 중간 오류 시 둘 다 원복되도록 보장하는 핵심 메커니즘은?",
    choices: [
      "클라이언트 setTimeout 재시도",
      "ACID 트랜잭션(BEGIN ~ COMMIT / ROLLBACK)",
      "브라우저 localStorage 캐시",
      "JSON 직렬화 압축",
    ],
    correctIndex: 1,
    explanation:
      "트랜잭션의 원자성(Atomicity)은 연관된 쓰기 작업을 하나의 단위로 묶어 부분 반영으로 인한 데이터 불일치를 막습니다.",
  },
  {
    id: "fs-q3",
    guildKey: "fullstack",
    prompt:
      "요구사항 정의 단계에서 비기능 요구사항(Non-Functional Requirement)에 해당하는 항목은 무엇입니까?",
    choices: [
      "사용자는 이메일로 로그인할 수 있다",
      "관리자는 공지사항을 등록할 수 있다",
      "API 95퍼센타일 응답 시간은 300ms 이내여야 하며 동시 접속 1,000명을 견뎌야 한다",
      "학생은 과제 파일을 업로드할 수 있다",
    ],
    correctIndex: 2,
    explanation:
      "성능, 보안, 가용성, 확장성 같은 품질 속성은 시스템이 '어떻게' 동작해야 하는지를 규정하는 비기능 요구사항입니다.",
  },
  {
    id: "fs-q4",
    guildKey: "fullstack",
    prompt:
      "운영 중인 DB 스키마를 무중단으로 변경할 때 가장 안전한 마이그레이션 원칙은 무엇입니까?",
    choices: [
      "사용 중인 컬럼을 즉시 DROP하고 새 컬럼을 추가한다",
      "비파괴 확장(Additive: 새 컬럼·테이블 추가) 후 앱 배포를 먼저 완료하고, 점진적으로 정리한다",
      "전체 테이블을 TRUNCATE한 뒤 재생성한다",
      "RLS를 끄고 클라이언트에서 직접 ALTER TABLE을 호출한다",
    ],
    correctIndex: 1,
    explanation:
      "Expand-and-Contract(비파괴 확장 우선) 패턴을 쓰면 구버전과 신버전 애플리케이션이 공존하는 배포 순간에도 서비스 장애를 막을 수 있습니다.",
  },
  {
    id: "fs-q5",
    guildKey: "fullstack",
    prompt:
      "CI/CD 파이프라인에서 Pull Request 머지 전에 자동 실행하는 품질 게이트로 가장 적절한 구성은?",
    choices: [
      "프로덕션 DB 초기화 스크립트 실행",
      "정적 타입체크 · 린트 · 단위 테스트 · 프로덕션 빌드 검증",
      "수동 스크린샷 첨부만으로 모든 테스트 생략",
      "배포 완료 후에만 컴파일 오류 확인",
    ],
    correctIndex: 1,
    explanation:
      "병합 전 타입체크·테스트·빌드를 자동화하면 결함이 메인 브랜치와 운영 환경으로 유입되는 것을 초기에 차단할 수 있습니다.",
  },

  // ================= 데이터 길드 (5문항) =================
  {
    id: "da-q1",
    guildKey: "data",
    prompt:
      "극단적인 이상치(Outlier)가 많이 포함된 소득 분포 데이터의 대표값을 설명할 때 평균(Mean)보다 더 강건한(Robust) 지표는?",
    choices: ["중앙값(Median)과 사분위범위(IQR)", "최댓값(Max)", "단순 합계(Sum)", "범위(Max - Min)"],
    correctIndex: 0,
    explanation:
      "평균은 소수의 극단값에 크게 흔들리지만 중앙값과 IQR은 순위 기반 통계량이어서 이상치의 영향을 훨씬 덜 받습니다.",
  },
  {
    id: "da-q2",
    guildKey: "data",
    prompt:
      "A/B 테스트에서 유의수준 α = 0.05일 때 p-value = 0.012가 나왔습니다. 통계적으로 가장 올바른 해석은?",
    choices: [
      "신규 시안이 무조건 98.8% 매출 상승을 보장한다",
      "귀무가설(차이 없음)이 참일 때 이 정도 이상의 차이가 우연히 관측될 확률이 1.2%이므로 귀무가설을 기각할 근거가 있다",
      "표본 수가 부족하므로 항상 실험을 무효화해야 한다",
      "두 집단의 평균이 완전히 동일하다는 뜻이다",
    ],
    correctIndex: 1,
    explanation:
      "p-value는 귀무가설 하에서 관측치 이상의 극단적 결과가 나올 확률이며, α보다 작으면 통계적으로 유의한 차이가 있다고 판단합니다.",
  },
  {
    id: "da-q3",
    guildKey: "data",
    prompt:
      "SQL에서 집계 함수(COUNT, SUM 등)로 그룹화한 결과에 조건을 걸어 필터링할 때 사용하는 절은?",
    choices: ["WHERE", "HAVING", "ORDER BY", "DISTINCT"],
    correctIndex: 1,
    explanation:
      "WHERE는 그룹화 이전 개별 행을 필터링하고, HAVING은 GROUP BY 이후 집계된 그룹 결과에 조건을 적용합니다.",
  },
  {
    id: "da-q4",
    guildKey: "data",
    prompt:
      "상관관계 분석에서 두 변수 간 피어슨 상관계수가 r = 0.85로 높게 나왔을 때 분석가가 가장 주의해야 할 점은?",
    choices: [
      "상관관계가 높다고 해서 곧바로 인과관계(Causation)를 의미하지 않으며 교란 변수를 점검해야 한다",
      "r = 0.85이면 두 변수는 음의 관계를 가진다",
      "선형 회귀를 절대 사용할 수 없다",
      "결측치가 전혀 없다는 증거다",
    ],
    correctIndex: 0,
    explanation:
      "높은 상관관계는 제3의 교란 변수(Confounder)나 우연에 의해 나타날 수 있으므로 인과 추론에는 실험 설계나 통제 변수가 필요합니다.",
  },
  {
    id: "da-q5",
    guildKey: "data",
    prompt:
      "경영 의사결정 대시보드를 설계할 때 가장 바람직한 원칙은 무엇입니까?",
    choices: [
      "가능한 모든 원본 로그 테이블과 30개 차트를 한 화면에 채운다",
      "핵심 KPI와 비교 기준(목표/전기간 대비)을 상단에 배치하고, 원인 탐색을 위한 드릴다운 구조를 제공한다",
      "축 단위와 기간 표기를 생략해 화면을 단순화한다",
      "실시간 새로고침만 넣으면 데이터 정합성 검증은 불필요하다",
    ],
    correctIndex: 1,
    explanation:
      "좋은 의사결정 대시보드는 핵심 지표와 기준선으로 상태를 즉시 파악하고, 이상 징후의 원인을 단계적으로 추적할 수 있어야 합니다.",
  },

  // ================= AI 길드 (5문항) =================
  {
    id: "ai-q1",
    guildKey: "ai",
    prompt:
      "전체 거래 중 사기 거래 비율이 0.5%인 극심한 클래스 불균형 분류 문제에서 모델 성능을 평가할 때 가장 부적절한 단일 지표는?",
    choices: ["PR-AUC", "F1-Score", "Recall(재현율) & Precision(정밀도)", "단순 Accuracy(정확도)"],
    correctIndex: 3,
    explanation:
      "모든 거래를 정상으로 예측해도 Accuracy는 99.5%가 나오므로, 불균형 문제에서는 Precision/Recall/F1과 PR-AUC를 함께 봐야 합니다.",
  },
  {
    id: "ai-q2",
    guildKey: "ai",
    prompt:
      "머신러닝 파이프라인에서 데이터 누수(Data Leakage)를 방지하기 위한 올바른 전처리 순서는?",
    choices: [
      "전체 데이터에 스케일러(StandardScaler)를 fit한 뒤 train/test로 분할한다",
      "train/test를 먼저 분할하고, 학습(train) 데이터에만 fit한 전처리기를 검증·테스트 데이터에 transform한다",
      "타깃 레이블 컬럼을 입력 피처에 그대로 복사한다",
      "테스트 데이터를 학습 에포크마다 함께 학습시킨다",
    ],
    correctIndex: 1,
    explanation:
      "테스트 데이터의 통계량(평균·표준편차 등)이 학습 과정에 섞이면 평가 점수가 과대 추정되므로 반드시 분할 후 train에만 fit해야 합니다.",
  },
  {
    id: "ai-q3",
    guildKey: "ai",
    prompt:
      "RAG(Retrieval-Augmented Generation) 시스템에서 LLM의 환각(Hallucination)을 줄이기 위한 실무 전략으로 가장 효과적인 것은?",
    choices: [
      "temperature를 2.0으로 최대한 높인다",
      "검색된 근거 문서 청크와 출처를 컨텍스트에 제공하고, 근거가 없으면 모른다고 답하도록 프롬프트와 평가를 설계한다",
      "문서 청크를 무작위로 섞어 관련 없는 문단도 전부 넣는다",
      "시스템 프롬프트를 완전히 비워 둔다",
    ],
    correctIndex: 1,
    explanation:
      "정확한 검색(Retrieval) + 근거 기반 답변 제약(Grounding) + 출처 표기를 결합해야 환각을 실효적으로 줄일 수 있습니다.",
  },
  {
    id: "ai-q4",
    guildKey: "ai",
    prompt:
      "LangGraph 기반 Tool-Calling 에이전트를 운영 환경에 배포할 때 무한 루프와 비용 폭주를 막기 위해 필수적으로 설계해야 하는 요소는?",
    choices: [
      "최대 스텝(recursion_limit) · 타임아웃 · 도구 오류 폴백 및 종료 조건(END edge)",
      "도구 실행 예외를 모두 무시하고 동일 프롬프트를 무한 재시도",
      "모든 도구에 DB 삭제 권한을 기본 부여",
      "상태(State) 기록과 로그를 완전히 비활성화",
    ],
    correctIndex: 0,
    explanation:
      "에이전트 그래프에는 명시적 종료 분기, 최대 반복 횟수 제한, 도구 실패 복구 경로가 있어야 안전하게 운영할 수 있습니다.",
  },
  {
    id: "ai-q5",
    guildKey: "ai",
    prompt:
      "학습 데이터에서는 손실(Loss)이 매우 낮지만 검증 데이터에서는 손실이 계속 증가하는 현상과 그 대응책으로 올바른 것은?",
    choices: [
      "과소적합(Underfitting) — 정규화를 제거하고 모델을 더 크게 만든다",
      "과적합(Overfitting) — 데이터 증강, 정규화(Dropout/Weight Decay), 조기 종료(Early Stopping)를 적용한다",
      "데이터 정제 완료 — 추가 조치 없이 바로 배포한다",
      "학습률 0 설정 — 가중치 갱신을 중단한다",
    ],
    correctIndex: 1,
    explanation:
      "학습 성능만 높고 검증 성능이 악화되는 것은 과적합 신호이며, 정규화·조기 종료·교차 검증·데이터 보강으로 일반화 성능을 회복합니다.",
  },
] as const;

const STORAGE_KEY = "compazplay-guild-hall-v1";

export const EMPTY_GUILD_HALL_STATE: GuildHallState = {
  explorerRank: "wanderer",
  earthCertEarned: false,
  earthCompletedSpots: [],
  memberships: {},
  quests: {},
  examHistory: [],
  source: "local",
  updatedAt: null,
};

const VALID_GUILD_KEYS = new Set<string>(GUILD_DIRECTORY.map((g) => g.key));

export function isGuildHallKey(value: unknown): value is GuildHallKey {
  return typeof value === "string" && VALID_GUILD_KEYS.has(value);
}

export function getGuildDirectoryEntry(guildKey: GuildHallKey): GuildDirectoryEntry {
  return GUILD_DIRECTORY.find((g) => g.key === guildKey) ?? GUILD_DIRECTORY[0]!;
}

export function getExplorerRankMeta(rank: ExplorerRankKey): ExplorerRankMeta {
  return EXPLORER_RANKS.find((r) => r.key === rank) ?? EXPLORER_RANKS[0]!;
}

export function getGuildRankMeta(rank: GuildRankKey): GuildRankMeta {
  return GUILD_RANKS.find((r) => r.key === rank) ?? GUILD_RANKS[0]!;
}

export function getGuildQuestsByGuild(guildKey: GuildHallKey): GuildQuestItem[] {
  return GUILD_QUEST_CATALOG.filter((q) => q.guildKey === guildKey);
}

export function getArtisanExamQuestions(guildKey: GuildHallKey): ArtisanExamQuestion[] {
  return ARTISAN_EXAM_BANK.filter((q) => q.guildKey === guildKey);
}

/**
 * 5단계 탐험 등급 산정 순수 함수
 * - 지도 제작자 (cartographer): 장인 인증 3개 이상 & 길드 의뢰 6건 이상 완료
 * - 개척자 (pioneer): 장인 인증 1개 이상 또는 길드 의뢰 4건 이상 완료
 * - 탐험가 (explorer): 길드 의뢰 2건 이상 완료
 * - 여행자 (traveler): 지구 탐사 완주(초보 탐험가 증명서 획득) 또는 길드 의뢰 1건 이상 완료
 * - 나그네 (wanderer): 기본 등급
 */
export function computeExplorerRank(input: ComputeExplorerRankInput): ExplorerRankKey {
  const completedQuests = Math.max(0, Math.floor(input.completedGuildQuests));
  const artisanGuilds = Math.max(0, Math.floor(input.artisanGuildsCount));

  if (artisanGuilds >= 3 && completedQuests >= 6) {
    return "cartographer";
  }
  if (artisanGuilds >= 1 || completedQuests >= 4) {
    return "pioneer";
  }
  if (completedQuests >= 2) {
    return "explorer";
  }
  if (input.earthCertEarned || completedQuests >= 1) {
    return "traveler";
  }
  return "wanderer";
}

/**
 * 6대 길드 장인 온라인 인증 채점 순수 함수 (4/5 = 80% 이상 합격)
 */
export function gradeArtisanExam(
  guildKey: GuildHallKey,
  answers: readonly (number | null | undefined)[] | Record<string, number | null | undefined>,
): ArtisanExamGradeResult {
  const questions = getArtisanExamQuestions(guildKey);
  const details: ArtisanExamQuestionResult[] = questions.map((question, index) => {
    const raw = Array.isArray(answers)
      ? answers[index]
      : (answers as Record<string, number | null | undefined>)[question.id];
    const selectedIndex =
      typeof raw === "number" && Number.isInteger(raw) && raw >= 0 && raw < question.choices.length
        ? raw
        : null;
    const isCorrect = selectedIndex === question.correctIndex;
    return {
      questionId: question.id,
      selectedIndex,
      correctIndex: question.correctIndex,
      isCorrect,
      explanation: question.explanation,
    };
  });

  const total = questions.length;
  const correctCount = details.filter((d) => d.isCorrect).length;
  const scorePercent = total > 0 ? Math.round((correctCount / total) * 100) : 0;
  const passingCount = Math.min(ARTISAN_EXAM_PASSING_SCORE, total);
  const passed = total > 0 && correctCount >= passingCount;

  return {
    guildKey,
    total,
    correctCount,
    scorePercent,
    passed,
    passingCount,
    details,
  };
}

function rankOrder(rank: GuildRankKey): number {
  if (rank === "artisan") return 3;
  if (rank === "journeyman") return 2;
  return 1;
}

function higherGuildRank(a: GuildRankKey | undefined, b: GuildRankKey): GuildRankKey {
  if (!a) return b;
  return rankOrder(a) >= rankOrder(b) ? a : b;
}

export function summarizeGuildHallState(state: GuildHallState) {
  const membershipList = Object.values(state.memberships).filter(
    (m): m is GuildMembershipRecord => Boolean(m),
  );
  const registeredGuildsCount = membershipList.length;
  const artisanGuildsCount = membershipList.filter((m) => m.rank === "artisan").length;
  const journeymanOrAboveCount = membershipList.filter(
    (m) => m.rank === "journeyman" || m.rank === "artisan",
  ).length;
  const questList = Object.values(state.quests);
  const acceptedGuildQuests = questList.filter((q) => q.status === "accepted").length;
  const completedGuildQuests = questList.filter((q) => q.status === "completed").length;

  return {
    registeredGuildsCount,
    artisanGuildsCount,
    journeymanOrAboveCount,
    acceptedGuildQuests,
    completedGuildQuests,
  };
}

function recomputeStateRank(state: GuildHallState): GuildHallState {
  const summary = summarizeGuildHallState(state);
  const explorerRank = computeExplorerRank({
    earthCertEarned: state.earthCertEarned,
    completedGuildQuests: summary.completedGuildQuests,
    artisanGuildsCount: summary.artisanGuildsCount,
  });
  return {
    ...state,
    explorerRank,
  };
}

export function loadLocalGuildHallState(): GuildHallState {
  if (typeof window === "undefined") {
    return EMPTY_GUILD_HALL_STATE;
  }

  const nearfield = readLocalNearfieldProgress();
  const nearfieldAllDone = nearfield.allDone;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return recomputeStateRank({
        ...EMPTY_GUILD_HALL_STATE,
        earthCompletedSpots: [...nearfield.completedSpots],
        earthCertEarned: nearfieldAllDone,
        source: "local",
      });
    }
    const parsed = JSON.parse(raw) as Partial<GuildHallState>;
    const earthSpots = Array.from(
      new Set([
        ...(Array.isArray(parsed.earthCompletedSpots) ? parsed.earthCompletedSpots : []),
        ...nearfield.completedSpots,
      ]),
    );
    const earthCertEarned = Boolean(parsed.earthCertEarned) || nearfieldAllDone;
    return recomputeStateRank({
      explorerRank: parsed.explorerRank ?? "wanderer",
      earthCertEarned,
      earthCompletedSpots: earthSpots,
      memberships: parsed.memberships ?? {},
      quests: parsed.quests ?? {},
      examHistory: Array.isArray(parsed.examHistory) ? parsed.examHistory : [],
      source: "local",
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : null,
    });
  } catch {
    return recomputeStateRank({
      ...EMPTY_GUILD_HALL_STATE,
      earthCompletedSpots: [...nearfield.completedSpots],
      earthCertEarned: nearfieldAllDone,
      source: "local",
    });
  }
}

export function saveLocalGuildHallState(state: GuildHallState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // 스토리지 제한 환경 무시
  }
}

function normalizeGuildRank(raw: unknown): GuildRankKey {
  if (raw === "artisan" || raw === "journeyman" || raw === "apprentice") {
    return raw;
  }
  return "apprentice";
}

function normalizeRemoteGuildHallState(
  payload: Record<string, unknown>,
  localFallback: GuildHallState,
): GuildHallState {
  const memberships: Partial<Record<GuildHallKey, GuildMembershipRecord>> = {
    ...localFallback.memberships,
  };
  const rawMemberships = Array.isArray(payload.memberships)
    ? payload.memberships
    : Array.isArray(payload.guild_memberships)
      ? payload.guild_memberships
      : [];

  for (const row of rawMemberships) {
    if (!row || typeof row !== "object") continue;
    const rec = row as Record<string, unknown>;
    const gk = rec.guild_key ?? rec.guildKey;
    if (!isGuildHallKey(gk)) continue;
    const rank = normalizeGuildRank(rec.guild_rank ?? rec.rank);
    const prev = memberships[gk];
    memberships[gk] = {
      guildKey: gk,
      rank: higherGuildRank(prev?.rank, rank),
      joinedAt:
        typeof rec.joined_at === "string"
          ? rec.joined_at
          : typeof rec.created_at === "string"
            ? rec.created_at
            : prev?.joinedAt ?? new Date().toISOString(),
      artisanCertifiedAt:
        typeof rec.artisan_certified_at === "string"
          ? rec.artisan_certified_at
          : prev?.artisanCertifiedAt ?? null,
      examBestScore:
        typeof rec.exam_best_score === "number"
          ? Math.max(rec.exam_best_score, prev?.examBestScore ?? 0)
          : prev?.examBestScore ?? null,
    };
  }

  const quests: Record<string, GuildQuestProgressRecord> = { ...localFallback.quests };
  const rawQuests = Array.isArray(payload.quests)
    ? payload.quests
    : Array.isArray(payload.guild_quests)
      ? payload.guild_quests
      : [];

  for (const row of rawQuests) {
    if (!row || typeof row !== "object") continue;
    const rec = row as Record<string, unknown>;
    const slug = typeof rec.quest_slug === "string"
      ? rec.quest_slug
      : typeof rec.slug === "string"
        ? rec.slug
        : null;
    const gk = rec.guild_key ?? rec.guildKey;
    if (!slug || !isGuildHallKey(gk)) continue;
    const status: GuildQuestStatus =
      rec.status === "completed" ? "completed" : "accepted";
    const prev = quests[slug];
    quests[slug] = {
      slug,
      guildKey: gk,
      status: prev?.status === "completed" ? "completed" : status,
      note:
        typeof rec.submission_note === "string"
          ? rec.submission_note
          : typeof rec.note === "string"
            ? rec.note
            : typeof rec.evidence_note === "string"
              ? rec.evidence_note
              : prev?.note ?? "",
      evidenceUrl:
        typeof rec.evidence_url === "string"
          ? rec.evidence_url
          : prev?.evidenceUrl ?? "",
      acceptedAt:
        typeof rec.accepted_at === "string"
          ? rec.accepted_at
          : typeof rec.created_at === "string"
            ? rec.created_at
            : prev?.acceptedAt ?? new Date().toISOString(),
      completedAt:
        typeof rec.completed_at === "string"
          ? rec.completed_at
          : prev?.completedAt ?? null,
    };
  }

  const examHistory: GuildArtisanExamAttempt[] = [...localFallback.examHistory];
  const rawExams = Array.isArray(payload.exam_attempts)
    ? payload.exam_attempts
    : Array.isArray(payload.examHistory)
      ? payload.examHistory
      : [];
  for (const row of rawExams) {
    if (!row || typeof row !== "object") continue;
    const rec = row as Record<string, unknown>;
    const gk = rec.guild_key ?? rec.guildKey;
    if (!isGuildHallKey(gk)) continue;
    const attemptedAt =
      typeof rec.attempted_at === "string"
        ? rec.attempted_at
        : typeof rec.created_at === "string"
          ? rec.created_at
          : new Date().toISOString();
    if (examHistory.some((e) => e.guildKey === gk && e.attemptedAt === attemptedAt)) {
      continue;
    }
    examHistory.push({
      guildKey: gk,
      score: typeof rec.score === "number" ? rec.score : 0,
      total:
        typeof rec.total_questions === "number"
          ? rec.total_questions
          : typeof rec.total === "number"
            ? rec.total
            : ARTISAN_EXAM_QUESTIONS_PER_GUILD,
      passed: Boolean(rec.passed),
      attemptedAt,
    });
  }

  // Compute best exam score per guild from exam_attempts
  for (const attempt of examHistory) {
    const existing = memberships[attempt.guildKey];
    if (existing) {
      memberships[attempt.guildKey] = {
        ...existing,
        examBestScore: Math.max(existing.examBestScore ?? 0, attempt.score),
        artisanCertifiedAt:
          attempt.passed && !existing.artisanCertifiedAt
            ? attempt.attemptedAt
            : existing.artisanCertifiedAt,
      };
    }
  }

  const rankObj =
    payload.explorer_rank_row && typeof payload.explorer_rank_row === "object"
      ? (payload.explorer_rank_row as Record<string, unknown>)
      : payload.rank_profile && typeof payload.rank_profile === "object"
        ? (payload.rank_profile as Record<string, unknown>)
        : payload;

  const remoteSpots = Array.isArray(rankObj.earth_completed_spots)
    ? (rankObj.earth_completed_spots as unknown[]).filter(
        (v): v is string => typeof v === "string",
      )
    : [];
  const earthCompletedSpots = Array.from(
    new Set([...localFallback.earthCompletedSpots, ...remoteSpots]),
  );
  const earthCertEarned =
    Boolean(rankObj.earth_certificate_earned_at) ||
    Boolean(rankObj.earth_cert_earned) ||
    localFallback.earthCertEarned;

  return recomputeStateRank({
    explorerRank: localFallback.explorerRank,
    earthCertEarned,
    earthCompletedSpots,
    memberships,
    quests,
    examHistory: examHistory.slice(0, 30),
    source: "supabase",
    updatedAt: new Date().toISOString(),
  });
}

function isBrowserSupabaseAvailable(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

async function getAuthenticatedBrowserClient() {
  if (!isBrowserSupabaseAvailable()) return null;
  try {
    const mod = await import("./supabase/client");
    const supabase = mod.createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;
    return supabase;
  } catch {
    return null;
  }
}

/**
 * RPC 1: `get_my_guild_hall_state` 조회 (미설정/비로그인/미적용 시 localStorage Fallback-First)
 */
export async function fetchMyGuildHallState(): Promise<GuildHallState> {
  const localState = loadLocalGuildHallState();
  const supabase = await getAuthenticatedBrowserClient();
  if (!supabase) {
    return localState;
  }

  try {
    const { data, error } = await supabase.rpc("get_my_guild_hall_state");
    if (error || !data || typeof data !== "object") {
      return localState;
    }
    const merged = normalizeRemoteGuildHallState(
      data as Record<string, unknown>,
      localState,
    );
    saveLocalGuildHallState(merged);
    return merged;
  } catch {
    return localState;
  }
}

/**
 * RPC 2: `register_guild_membership` — 길드 등록 (견습 자동 부여)
 */
export async function registerGuildMembership(guildKey: GuildHallKey): Promise<{
  readonly ok: boolean;
  readonly persisted: "supabase" | "local";
  readonly state: GuildHallState;
  readonly message: string;
}> {
  const now = new Date().toISOString();
  const current = loadLocalGuildHallState();
  const existing = current.memberships[guildKey];
  const guild = getGuildDirectoryEntry(guildKey);

  const nextMembership: GuildMembershipRecord = existing ?? {
    guildKey,
    rank: "apprentice",
    joinedAt: now,
    artisanCertifiedAt: null,
    examBestScore: null,
  };

  let nextState = recomputeStateRank({
    ...current,
    memberships: {
      ...current.memberships,
      [guildKey]: nextMembership,
    },
    updatedAt: now,
  });
  saveLocalGuildHallState(nextState);

  let persisted: "supabase" | "local" = "local";
  const supabase = await getAuthenticatedBrowserClient();
  if (supabase) {
    try {
      const { error } = await supabase.rpc("register_guild_membership", {
        p_guild_key: guildKey,
      });
      if (!error) {
        persisted = "supabase";
        nextState = { ...nextState, source: "supabase" };
        saveLocalGuildHallState(nextState);
      }
    } catch {
      // Fallback-First: 로컬 상태 유지
    }
  }

  return {
    ok: true,
    persisted,
    state: nextState,
    message: existing
      ? `이미 「${guild.name}」에 등록되어 있습니다.`
      : `「${guild.name}」에 등록되었습니다. 견습(Apprentice) 등급이 부여되었습니다.`,
  };
}

export interface UpsertGuildQuestInput {
  readonly guildKey: GuildHallKey;
  readonly questSlug: string;
  readonly status: GuildQuestStatus;
  readonly note?: string;
  readonly evidenceUrl?: string;
}

/**
 * RPC 3: `upsert_guild_quest` — 길드 의뢰 수락/완료 제출 (완료 시 기능공 자동 승급)
 */
export async function upsertGuildQuest(input: UpsertGuildQuestInput): Promise<{
  readonly ok: boolean;
  readonly persisted: "supabase" | "local";
  readonly promotedToJourneyman: boolean;
  readonly state: GuildHallState;
  readonly message: string;
}> {
  const now = new Date().toISOString();
  const current = loadLocalGuildHallState();
  const prevQuest = current.quests[input.questSlug];
  const prevMembership = current.memberships[input.guildKey];
  const guild = getGuildDirectoryEntry(input.guildKey);

  const nextQuest: GuildQuestProgressRecord = {
    slug: input.questSlug,
    guildKey: input.guildKey,
    status: input.status,
    note: (input.note ?? prevQuest?.note ?? "").trim(),
    evidenceUrl: (input.evidenceUrl ?? prevQuest?.evidenceUrl ?? "").trim(),
    acceptedAt: prevQuest?.acceptedAt ?? now,
    completedAt:
      input.status === "completed" ? prevQuest?.completedAt ?? now : prevQuest?.completedAt ?? null,
  };

  const baseMembership: GuildMembershipRecord = prevMembership ?? {
    guildKey: input.guildKey,
    rank: "apprentice",
    joinedAt: now,
    artisanCertifiedAt: null,
    examBestScore: null,
  };

  const promotedToJourneyman =
    input.status === "completed" && baseMembership.rank === "apprentice";

  const nextMembership: GuildMembershipRecord = promotedToJourneyman
    ? { ...baseMembership, rank: "journeyman" }
    : baseMembership;

  let nextState = recomputeStateRank({
    ...current,
    memberships: {
      ...current.memberships,
      [input.guildKey]: nextMembership,
    },
    quests: {
      ...current.quests,
      [input.questSlug]: nextQuest,
    },
    updatedAt: now,
  });
  saveLocalGuildHallState(nextState);

  let persisted: "supabase" | "local" = "local";
  const supabase = await getAuthenticatedBrowserClient();
  if (supabase) {
    try {
      const { error } = await supabase.rpc("upsert_guild_quest", {
        p_guild_key: input.guildKey,
        p_quest_slug: input.questSlug,
        p_status: input.status,
        p_submission_note: nextQuest.note,
        p_evidence_url: nextQuest.evidenceUrl,
      });
      if (!error) {
        persisted = "supabase";
        nextState = { ...nextState, source: "supabase" };
        saveLocalGuildHallState(nextState);
      }
    } catch {
      // Fallback-First: 로컬 상태 유지
    }
  }

  const message =
    input.status === "completed"
      ? promotedToJourneyman
        ? `의뢰를 완료했습니다! 「${guild.name}」 기능공(Journeyman)으로 자동 승급되었습니다.`
        : `의뢰 완료 기록을 저장했습니다.`
      : `길드 의뢰를 수락했습니다. 풀이 메모와 증빙 링크를 정리해 제출해 보세요.`;

  return {
    ok: true,
    persisted,
    promotedToJourneyman,
    state: nextState,
    message,
  };
}

/**
 * RPC 4: `submit_artisan_exam` — 장인 시험 채점 및 합격 시 장인(Artisan) 공식 인증
 */
export async function submitArtisanExam(
  guildKey: GuildHallKey,
  answers: readonly (number | null | undefined)[] | Record<string, number | null | undefined>,
): Promise<{
  readonly ok: boolean;
  readonly persisted: "supabase" | "local";
  readonly grade: ArtisanExamGradeResult;
  readonly state: GuildHallState;
  readonly message: string;
}> {
  const now = new Date().toISOString();
  const grade = gradeArtisanExam(guildKey, answers);
  const current = loadLocalGuildHallState();
  const prevMembership = current.memberships[guildKey];
  const guild = getGuildDirectoryEntry(guildKey);

  const baseMembership: GuildMembershipRecord = prevMembership ?? {
    guildKey,
    rank: "apprentice",
    joinedAt: now,
    artisanCertifiedAt: null,
    examBestScore: null,
  };

  const nextMembership: GuildMembershipRecord = {
    ...baseMembership,
    rank: grade.passed ? "artisan" : baseMembership.rank,
    artisanCertifiedAt: grade.passed
      ? baseMembership.artisanCertifiedAt ?? now
      : baseMembership.artisanCertifiedAt,
    examBestScore: Math.max(baseMembership.examBestScore ?? 0, grade.correctCount),
  };

  const attempt: GuildArtisanExamAttempt = {
    guildKey,
    score: grade.correctCount,
    total: grade.total,
    passed: grade.passed,
    attemptedAt: now,
  };

  let nextState = recomputeStateRank({
    ...current,
    memberships: {
      ...current.memberships,
      [guildKey]: nextMembership,
    },
    examHistory: [attempt, ...current.examHistory].slice(0, 30),
    updatedAt: now,
  });
  saveLocalGuildHallState(nextState);

  let persisted: "supabase" | "local" = "local";
  const supabase = await getAuthenticatedBrowserClient();
  if (supabase) {
    try {
      const { error } = await supabase.rpc("submit_artisan_exam", {
        p_guild_key: guildKey,
        p_score: grade.correctCount,
        p_total: grade.total,
        p_passed: grade.passed,
        p_answers: answers,
      });
      if (!error) {
        persisted = "supabase";
        nextState = { ...nextState, source: "supabase" };
        saveLocalGuildHallState(nextState);
      }
    } catch {
      // Fallback-First: 로컬 상태 유지
    }
  }

  const message = grade.passed
    ? `축하합니다! ${grade.correctCount}/${grade.total} (${grade.scorePercent}%)로 합격하여 「${guild.name}」 장인(Artisan) 인증을 획득했습니다.`
    : `${grade.correctCount}/${grade.total} (${grade.scorePercent}%) — 합격 기준(${grade.passingCount}/${grade.total}, 80%)에 미달했습니다. 해설을 확인하고 다시 도전해 보세요.`;

  return {
    ok: true,
    persisted,
    grade,
    state: nextState,
    message,
  };
}

/**
 * RPC 5: `sync_explorer_rank` — 지구 탐사 거점 완료 및 초보 탐험가 증명서 획득 영속화
 */
export async function syncExplorerRank(
  completedSpotIds: readonly string[],
  earthCertEarned: boolean,
): Promise<{
  readonly ok: boolean;
  readonly persisted: "supabase" | "local";
  readonly state: GuildHallState;
}> {
  const now = new Date().toISOString();
  const current = loadLocalGuildHallState();
  const mergedSpots = Array.from(
    new Set([...current.earthCompletedSpots, ...completedSpotIds]),
  );
  const nextCert = current.earthCertEarned || earthCertEarned;

  let nextState = recomputeStateRank({
    ...current,
    earthCompletedSpots: mergedSpots,
    earthCertEarned: nextCert,
    updatedAt: now,
  });
  saveLocalGuildHallState(nextState);

  let persisted: "supabase" | "local" = "local";
  const supabase = await getAuthenticatedBrowserClient();
  if (supabase) {
    try {
      const { error } = await supabase.rpc("sync_explorer_rank", {
        p_earth_spots: mergedSpots,
        p_cert_earned: nextCert,
      });
      if (!error) {
        persisted = "supabase";
        nextState = { ...nextState, source: "supabase" };
        saveLocalGuildHallState(nextState);
      }
    } catch {
      // Fallback-First: 로컬 상태 유지
    }
  }

  return {
    ok: true,
    persisted,
    state: nextState,
  };
}
