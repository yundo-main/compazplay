export type StoryRealmKey =
  | "shelter"
  | "network"
  | "linux"
  | "crypto"
  | "sweng"
  | "serva"
  | "data"
  | "git"
  | "hyperia"
  | "componenta"
  | "virtualization"
  | "docker"
  | "cicd"
  | "kubernetes"
  | "cloud"
  | "python"
  | "sql"
  | "ml"
  | "agent";

export interface CompazCharacter {
  readonly id: string;
  readonly name: string;
  readonly englishName: string;
  readonly realmKey: StoryRealmKey;
  readonly realmName: string;
  readonly role: string;
  readonly specialty: string;
  readonly quote: string;
  readonly bio: string;
  readonly portraitPath: string;
  readonly accentColor: string;
}

export const COMPAZ_WORLD = {
  id: "compaz",
  name: "컴파즈",
  englishName: "CompaZ",
  fullTitle: "컴파즈 세계",
  tagline: "중세의 나침반과 현대의 기술 대륙이 하나의 바다로 이어진 탐험 세계",
} as const;

/** 아스트롤라베 환성 — 비나리아 대양 한가운데 세계의 중심 거점 */
export const COMPAZ_HQ = {
  id: "compaz-hq",
  worldName: "컴파즈",
  name: "아스트롤라베 환성",
  englishName: "Astrolabe Ring",
  shortLabel: "환성",
  badge: "RING",
  location: "비나리아 대양 중심",
  outerRingName: "아스트롤라베 환성",
  outerRingEnglishName: "Astrolabe Ring",
  services: ["길드 전당", "장인 시험장", "근교 답사", "생츄어리"],
  tagline: "비나리아 대양 한가운데에서 길드 전당·장인 시험장·근교 답사·생츄어리로 이어지는 세계의 중심 거점",
} as const;

/** 컴파즈 쉘터 — 지구본 궤도를 도는 위성(성좌의 틈) 안의 별도 공간 */
export const COMPAZ_HUB = {
  id: "compaz-shelter",
  worldName: "컴파즈",
  name: "컴파즈 쉘터",
  englishName: "CompaZ Shelter",
  outerRingName: "아스트롤라베 환성",
  outerRingEnglishName: "Astrolabe Ring",
  dimensionName: "성좌의 틈",
  dimensionEnglishName: "Astral Fold",
  bodyType: "moon",
  mapDisplay: "orbit",
  portalName: "귀환 포털",
  portalEnglishName: "Return Portal",
  shortLabel: "쉘터",
  badge: "SHELTER",
  subtitle: "컴파즈 세계 · 쉘터 위성 성좌의 틈",
  shelterPath: "/shelter",
  tagline: "지구본 궤도를 도는 위성 성좌의 틈 안의 안식처. 어디서든 귀환 포털을 열어 다녀오며 단계별 힌트를 얻고 재정비합니다",
} as const;

/** COMPAZ_HUB의 명시적 별칭 */
export const COMPAZ_SHELTER = COMPAZ_HUB;

/** 생츄어리 — 아스트롤라베 환성 안 최상위 인증 기관 (내부 지도) */
export const COMPAZ_SANCTUARY = {
  id: "compaz-sanctuary",
  name: "생츄어리",
  englishName: "Sanctuary",
  parentId: "compaz-hq",
  mapMode: "interior",
  tagline: "아스트롤라베 환성 안의 최상위 인증 기관. 들어서면 내부 지도로 전환되어 구역 사이를 이동합니다",
  zones: [
    { id: "master-chamber", name: "마스터 인증실", englishName: "Master Chamber", summary: "장인 인증 탐험가의 오프라인 마스터 인증" },
    { id: "hall-of-stars", name: "별의 회랑", englishName: "Hall of Stars", summary: "마스터 ★1 → ★2 → ★3 단계 심사" },
    { id: "grandmaster-hall", name: "그랜드마스터 전당", englishName: "Grandmaster Hall", summary: "★3 마스터 가운데 그랜드마스터 추대" },
  ],
} as const;

/** 근교 답사 — 아스트롤라베 환성에서 출발하는 도보 입문 (Python · SQL 포함) */
export const COMPAZ_NEARFIELD = {
  id: "nearfield",
  name: "근교 답사",
  englishName: "Nearfield Expedition",
  parentId: "compaz-hq",
  path: "/expedition/nearfield",
  reward: "초보 탐험가 증명서",
  sites: [
    { id: "compass-plaza", name: "나침반 광장", summary: "출발 집결지 · 탐험 기본기" },
    { id: "beacon-hill", name: "봉화 등대 언덕", summary: "미니 터미널 체험" },
    { id: "artisan-yard", name: "장인의 공방 터", summary: "설계 · 데이터 맛보기" },
    { id: "dawn-pier", name: "여명 출항 부두", summary: "성향 진단 · 길드 추천" },
    { id: "pythonia-workshop", name: "피토니아 공방", realmKey: "python", summary: "Python 기초" },
    { id: "tabula-archive", name: "타불라 서고", realmKey: "sql", summary: "SQL 기초" },
  ],
} as const;

export const COMPAZ_CHARACTERS: readonly CompazCharacter[] = [
  {
    id: "orion",
    name: "오리온",
    englishName: "Orion",
    realmKey: "shelter",
    realmName: "컴파즈 쉘터",
    role: "컴파즈 쉘터 수석 안내관",
    specialty: "초보 탐험가 온보딩 · 전 대륙 항로 안내 · 서재 기록 관리",
    quote: "첫 항해가 막막해도 괜찮습니다. 컴파즈 쉘터에서 나침반을 맞추고 한 걸음씩 출항해 봅시다.",
    bio: "이면 차원 성좌의 틈 속 컴파즈 쉘터를 지키는 따뜻한 선배 탐험가이자 수석 안내관. 초보 탐험가가 안전하게 기초를 다지고 원하는 기술 대륙으로 나아가도록 안내합니다.",
    portraitPath: "/images/guide-orion.png",
    accentColor: "#d4a657",
  },
  {
    id: "hangyeol",
    name: "한결",
    englishName: "Hangyeol",
    realmKey: "network",
    realmName: "남극 Ping9 기지",
    role: "남극 기지 통신 지휘관",
    specialty: "네트워크 토폴로지 · 라우팅/스위칭 · 방화벽/VPN · Cisco CLI",
    quote: "패킷은 거짓말하지 않습니다. 한 홉씩 신호를 따라가면 반드시 길이 열립니다.",
    bio: "남극 Ping9 기지의 6대 극지 통신 거점을 책임지는 현장 네트워크 교관. 기초 Ping부터 보안 요새와 Cisco CLI까지 단계별 실습을 이끕니다.",
    portraitPath: "/images/ping9-commander.png",
    accentColor: "#7bd3f6",
  },
  {
    id: "pingu",
    name: "핑구",
    englishName: "Pingu",
    realmKey: "network",
    realmName: "남극 Ping9 기지",
    role: "기지 마스코트 · 리카호 동행",
    specialty: "실습 응원 · 패킷 통과 신호 전달",
    quote: "삐약! ICMP 응답이 무사히 돌아왔어요!",
    bio: "한결 통신 대장의 어깨 위에서 작은 황동 나침반 배지를 달고 탐험가의 네트워크 실습을 함께 응원하는 꼬마 황제펭귄 파트너입니다. 지구 탐사를 마치면 북극의 풀리와 함께 리카호에 승선합니다.",
    portraitPath: "/images/mascots/mascot-pingu.png",
    accentColor: "#f0b84b",
  },
  {
    id: "pully",
    name: "풀리",
    englishName: "Pully",
    realmKey: "git",
    realmName: "북극 Git 보관소 · 빙하 서고",
    role: "보관소 마스코트 · 리카호 동행",
    specialty: "원격 동기화(pull) · 커밋 응원",
    quote: "영차! 원격 보관소에서 최신 기록 끌어왔어요!",
    bio: "브랑카 곁을 지키는 듬직하고 느긋한 꼬마 북극곰. 원격 보관소의 최신 기록을 작은 얼음 썰매에 실어 끌어오며, 지구 탐사를 마치면 남극의 핑구와 함께 리카호에 승선합니다.",
    portraitPath: "/images/mascots/mascot-pully.png",
    accentColor: "#d96b59",
  },
  {
    id: "archim",
    name: "아르킴",
    englishName: "Archim",
    realmKey: "sweng",
    realmName: "청사진 군도 · 본성",
    role: "수석 아키텍트 · 풀스택 길드장",
    specialty: "SW 공학 총괄 · 아키텍처 · 디자인 패턴",
    quote: "견고한 성채는 벽돌을 쌓기 전, 제도판 위의 청사진에서 이미 결정됩니다.",
    bio: "청사진 군도를 관리하는 풀스택 길드의 수장. 수많은 대규모 시스템 구축을 지휘하며 일정·예산·품질의 균형을 설계하는 베테랑 아키텍트입니다.",
    portraitPath: "/assets/mentor-archim.png",
    accentColor: "#d4a657",
  },
  {
    id: "sera",
    name: "세라",
    englishName: "Sera",
    realmKey: "sweng",
    realmName: "청사진 군도 · 요구사항 항구",
    role: "수석 요구사항 기록관 · BA",
    specialty: "요구사항 공학 · BRD/SRS · 변경 통제",
    quote: "모호한 문장 한 줄이 개발 후반에는 열 배의 재작업 비용으로 돌아옵니다.",
    bio: "의뢰인의 추상적인 바람을 측정 가능한 기능(FR)·비기능(NFR) 명세로 번역해내는 날카로운 분석가입니다.",
    portraitPath: "/assets/mentor-sera.png",
    accentColor: "#57a998",
  },
  {
    id: "marcus",
    name: "마르쿠스",
    englishName: "Marcus",
    realmKey: "sweng",
    realmName: "청사진 군도 · 공정의 조선소",
    role: "공정 항해사 · 애자일 함장",
    specialty: "SDLC · 애자일 스크럼 · 리스크·배포 전략",
    quote: "바다의 풍랑을 통제할 순 없지만, 짧은 항해와 빠른 회고로 돛의 각도는 바꿀 수 있습니다.",
    bio: "변화하는 시장의 파도 속에서 폭포수·나선형·애자일 중 최적의 개발 항로를 선택하는 현장 지휘관입니다.",
    portraitPath: "/assets/mentor-marcus.png",
    accentColor: "#c96f4b",
  },
  {
    id: "lin",
    name: "린",
    englishName: "Lin",
    realmKey: "sweng",
    realmName: "청사진 군도 · 제도의 천문대",
    role: "설계 제도사 · UML/QA 감찰관",
    specialty: "UML 2.5 · 객체지향 설계 · 테스트 자동화",
    quote: "좋은 다이어그램은 백 페이지의 구두 설명보다 정확하게 팀의 합의를 이끌어냅니다.",
    bio: "UML 2.5 정밀 도면과 테스트 피라미드 검증으로 시스템의 결함을 사전에 차단하는 설계·품질 전문가입니다.",
    portraitPath: "/assets/mentor-lin.png",
    accentColor: "#6fb3c9",
  },
  {
    id: "kepler",
    name: "케플러",
    englishName: "Kepler",
    realmKey: "data",
    realmName: "메트리카 평원 · 측량 본부",
    role: "수석 데이터 전략가 · 관측대장",
    specialty: "분석 설계 · 통계 직관 · 데이터 거버넌스",
    quote: "좋은 질문 없이 수집한 수백만 건의 로그는 통찰이 아니라 소음일 뿐입니다.",
    bio: "데이터·AI 길드 메트리카 평원 지부의 총사령관. 비즈니스 질문을 통계적 지표와 재현 가능한 분석 파이프라인으로 번역하는 수석 전략가입니다.",
    portraitPath: "/assets/mentor-kepler.png",
    accentColor: "#d4a657",
  },
  {
    id: "yuna",
    name: "유나",
    englishName: "Yuna",
    realmKey: "data",
    realmName: "메트리카 평원 · EDA 분지",
    role: "수석 탐색 분석관 · EDA 정찰대장",
    specialty: "NumPy · Pandas · EDA · 데이터 정제",
    quote: "평균 하나만 보고 결론 내리지 마세요. 분포와 결측치 속에 진짜 이야기가 숨어 있습니다.",
    bio: "원천 데이터의 결측치·이상치·왜도를 예리하게 포착해 신뢰할 수 있는 분석 데이터셋으로 다듬어내는 현장 분석가입니다.",
    portraitPath: "/assets/mentor-yuna.png",
    accentColor: "#57a998",
  },
  {
    id: "theo",
    name: "테오",
    englishName: "Theo",
    realmKey: "data",
    realmName: "메트리카 평원 · 가설 심판소",
    role: "수리 통계관 · 가설 심판관",
    specialty: "가설검정 · A/B 테스트 · 회귀분석 · 정규화",
    quote: "우연과 유의미한 차이를 가르는 것은 직감이 아니라 p-value와 검정력입니다.",
    bio: "t-검정, 카이제곱, 다중회귀와 다중공선성 진단으로 가설의 진위를 냉철하게 판정하는 수리 통계 전문가입니다.",
    portraitPath: "/assets/mentor-theo.png",
    accentColor: "#c96f4b",
  },
  {
    id: "clara",
    name: "클라라",
    englishName: "Clara",
    realmKey: "data",
    realmName: "메트리카 평원 · 대시보드 총사령부",
    role: "시각화 총괄 · 대시보드 제도사",
    specialty: "KPI 설계 · 데이터 시각화 · 의사결정 대시보드",
    quote: "최고의 대시보드는 차트를 많이 채운 화면이 아니라, 의사결정자가 5초 안에 행동을 정할 수 있는 화면입니다.",
    bio: "복잡한 통계 결과와 지표를 경영진과 실무자가 즉시 이해하고 행동할 수 있는 차트·대시보드로 설계하는 시각화 디렉터입니다.",
    portraitPath: "/assets/mentor-clara.png",
    accentColor: "#6fb3c9",
  },
  {
    id: "vern",
    name: "베른",
    englishName: "Vern",
    realmKey: "virtualization",
    realmName: "미러포지 계곡",
    role: "가상화 격벽 장인장",
    specialty: "하이퍼바이저 · 멀티 VM · 브리지 네트워크 · 스냅샷 복구",
    quote: "견고한 격벽 하나가 한 채의 대장간을 열 개의 안전한 작업실로 바꿉니다.",
    bio: "물리 호스트 위에 하이퍼바이저와 가상 네트워크를 정교하게 분할·복구하는 미러포지 계곡의 장인장입니다.",
    portraitPath: "/images/guide-orion.png",
    accentColor: "#a6896b",
  },
  {
    id: "doke",
    name: "도크",
    englishName: "Doke",
    realmKey: "docker",
    realmName: "컨테이너 자유항",
    role: "항만 하역감독관",
    specialty: "Dockerfile · 이미지 레이어 · 볼륨 · Docker Compose",
    quote: "어느 항구에 내려도 똑같이 굴러가게 봉인하는 것, 그게 규격 화물의 힘입니다.",
    bio: "실행 환경의 불일치를 끝내기 위해 모든 앱과 의존성을 컨테이너 규격으로 선적하는 자유항 감독관입니다.",
    portraitPath: "/docker/assets/mentor-doke.png",
    accentColor: "#53a4c9",
  },
  {
    id: "cog",
    name: "코그",
    englishName: "Cog",
    realmKey: "cicd",
    realmName: "톱니바퀴 조선소",
    role: "공정 자동화 기사",
    specialty: "CI/CD 파이프라인 · 자동 테스트 · 무중단 배포 · 롤백",
    quote: "손으로 반복하는 배포는 실수를 부르지만, 잘 맞물린 톱니는 새벽에도 흔들리지 않습니다.",
    bio: "커밋부터 테스트·빌드·카나리 배포와 즉시 롤백까지 자동화 수로를 설계하는 공정 기사입니다.",
    portraitPath: "/images/guide-orion.png",
    accentColor: "#d99b43",
  },
  {
    id: "helm",
    name: "헬름",
    englishName: "Helm",
    realmKey: "kubernetes",
    realmName: "헬름스피어 군도",
    role: "대함대 총조타수",
    specialty: "Kubernetes · Pod/Deployment · Ingress · Self-healing · HPA",
    quote: "배 한 척이 파도에 흔들려도 함대의 진형은 스스로 복구되어야 합니다.",
    bio: "수십 척의 컨테이너 선단을 오케스트레이션하고 장애 복구와 자동 확장을 지휘하는 대함대 총조타수입니다.",
    portraitPath: "/images/guide-orion.png",
    accentColor: "#5c92c9",
  },
  {
    id: "aera",
    name: "아에라",
    englishName: "Aera",
    realmKey: "cloud",
    realmName: "스트라투스 고원",
    role: "운해 측량총감",
    specialty: "클라우드 아키텍처 · Multi-AZ VPC · 최소권한 IAM · IaC",
    quote: "성채를 직접 쌓기 전에 구름 위 설계도 한 장으로 영지 전체를 재현할 수 있어야 합니다.",
    bio: "다중 리전·VPC·IAM 보안과 Terraform IaC를 총괄하는 스트라투스 고원의 측량총감입니다.",
    portraitPath: "/images/guide-orion.png",
    accentColor: "#78a6c4",
  },
  {
    id: "aria",
    name: "아리아",
    englishName: "Aria",
    realmKey: "agent",
    realmName: "오라클 그래프 성채",
    role: "에이전트 그래프 직조사",
    specialty: "LangChain · LangGraph · 도구 호출 · RAG · 멀티 에이전트 상태 그래프",
    quote: "단순한 문답을 넘어, 상태와 분기와 기억을 엮는 순간 에이전트는 스스로 항로를 찾습니다.",
    bio: "LangChain 체인과 LangGraph 상태 그래프·체크포인트·평가 하네스를 통합 설계하는 AI 최전선 직조사입니다.",
    portraitPath: "/images/guide-orion.png",
    accentColor: "#e06d58",
  },
  {
    id: "indenta",
    name: "인덴타",
    englishName: "Indenta",
    realmKey: "python",
    realmName: "근교 답사 · 피토니아 공방",
    role: "Python 공방 장인",
    specialty: "Python 기초 · 자료형 · 함수 · 반복 작업 자동화",
    quote: "들여쓰기 한 칸에도 뜻이 있어요. 가지런한 코드가 길을 잃지 않습니다.",
    bio: "다정하지만 정리 정돈에 엄격한 아스트롤라베 환성 근교 피토니아 공방의 장인. 눈금이 네 칸씩 새겨진 황동 자와 자동 태엽 공구로 Python 기초와 자동화 기법을 안내합니다.",
    portraitPath: "/python/assets/mentor-indenta.png",
    accentColor: "#d4a657",
  },
  {
    id: "gemmius",
    name: "제미우스",
    englishName: "Gemmius",
    realmKey: "ml",
    realmName: "그라디엔트 고원 · 보석 관측소",
    role: "다중 감각 관측사",
    specialty: "멀티모달 · 이미지/음성/텍스트 입력 · 임베딩",
    quote: "글만 보면 반만 본 거예요. 그림과 소리까지 함께 읽어야 전체가 보여요.",
    bio: "호기심 많고 쾌활한 그라디엔트 고원 보석 관측소의 관측사. 여러 빛깔 보석이 박힌 외눈 관측 렌즈로 멀티모달 입력과 임베딩을 분석합니다.",
    portraitPath: "/images/guide-orion.png",
    accentColor: "#7bd3f6",
  },
  {
    id: "qianwong",
    name: "치엔웡",
    englishName: "Qianwong",
    realmKey: "agent",
    realmName: "오라클 그래프 성채 · 문답 서고",
    role: "문답 서고의 현자",
    specialty: "프롬프트 설계 · 질의응답 · 다국어",
    quote: "좋은 답은 좋은 질문에서 나옵니다. 천 번 물어도 지치지 마세요.",
    bio: "온화하고 질문 많은 오라클 그래프 성채 문답 서고의 노학자. '천 가지 질문'이라는 이름처럼 질문이 빼곡히 적힌 두루마리로 프롬프트 설계와 질의응답을 이끕니다.",
    portraitPath: "/images/guide-orion.png",
    accentColor: "#d4a657",
  },
  {
    id: "clodi",
    name: "클로디",
    englishName: "Clodi",
    realmKey: "agent",
    realmName: "오라클 그래프 성채 · 기록실",
    role: "성채의 서기관",
    specialty: "긴 문서 이해 · 요약 · 컨텍스트 관리 · 정직한 답변",
    quote: "서두르지 않아도 괜찮아요. 끝까지 읽고, 정직하게 답하는 것이 먼저입니다.",
    bio: "차분하고 꼼꼼한 오라클 그래프 성채 기록실의 서기관. 긴 두루마리와 깃펜, 둥근 안경으로 방대한 문맥을 정리하고 정직한 추론을 안내합니다.",
    portraitPath: "/images/guide-orion.png",
    accentColor: "#c99a6b",
  },
  {
    id: "codes",
    name: "코데스",
    englishName: "Codes",
    realmKey: "agent",
    realmName: "랑글리아 항구 · 대장간",
    role: "코드 대장장이",
    specialty: "AI 코드 생성 · 코드 리뷰 · 자동화 에이전트",
    quote: "말로 설계도를 주세요. 쇠를 두드리듯 코드를 벼려 드리죠.",
    bio: "거침없고 손이 빠른 랑글리아 항구 대장간의 장인. 문자가 새겨진 대장간 망치로 AI 코드 생성과 코드 리뷰, 자동화 에이전트를 벼려냅니다.",
    portraitPath: "/images/guide-orion.png",
    accentColor: "#c96f4b",
  },
  {
    id: "llama",
    name: "라마",
    englishName: "Llama",
    realmKey: "agent",
    realmName: "랑글리아 항구",
    role: "행성 마스코트 · 리카호 마중 파트너",
    specialty: "토큰 운반 · 응원",
    quote: "짐은 가볍게, 토큰은 알뜰하게! 라마가 날라 줄게요.",
    bio: "느긋하고 순한 꼬마 라마. 등에 토큰 짐 바구니와 알록달록 털 술 장식을 달고 리카호가 도착하면 랑글리아 항구에서 핑구·풀리를 맞이합니다.",
    portraitPath: "/images/mascots/mascot-llama.png",
    accentColor: "#e06d58",
  },
  {
    id: "shelby",
    name: "쉘비",
    englishName: "Shelby",
    realmKey: "linux",
    realmName: "쉘리아 대륙 · 관문 성채",
    role: "행성 마스코트 · 리카호 마중 파트너",
    specialty: "방어 · 접근 통제 응원",
    quote: "천천히 가도 괜찮아요. 문단속은 꼼꼼하게!",
    bio: "신중하고 듬직한 꼬마 거북이. 자물쇠 문양이 새겨진 단단한 등껍질에 남색 목도리와 황동 방패 배지를 두르고 시큐라 행성에서 리카호를 맞이합니다.",
    portraitPath: "/images/mascots/mascot-shelby.png",
    accentColor: "#7bd3f6",
  },
  {
    id: "hexy",
    name: "헥시",
    englishName: "Hexy",
    realmKey: "kubernetes",
    realmName: "헬름스피어 군도",
    role: "행성 마스코트 · 리카호 마중 파트너",
    specialty: "구조물 조립 · 자원 배치 응원",
    quote: "한 칸씩 쌓으면 튼튼한 벌집이 돼요. 윙윙!",
    bio: "부지런하고 협동심 강한 꼬마 꿀벌. 육각형 벌집 모양 공구 가방과 호박색 목도리, 황동 육각 배지를 차고 헥사리스 행성에서 리카호를 맞이합니다.",
    portraitPath: "/images/mascots/mascot-hexy.png",
    accentColor: "#e6b86a",
  },
  {
    id: "styley",
    name: "스타일리",
    englishName: "Styley",
    realmKey: "hyperia",
    realmName: "히페리아 대륙 · 제도 공방",
    role: "행성 마스코트 · 리카호 마중 파트너",
    specialty: "화면 꾸미기 · 스타일 응원",
    quote: "색 하나만 바꿔도 화면이 확 달라져요!",
    bio: "감각 있고 장난기 많은 꼬마 카멜레온. 기분 따라 색이 바뀌는 피부에 무지개 목도리와 황동 팔레트 배지를 두르고 아스키아 행성에서 리카호를 맞이합니다.",
    portraitPath: "/images/mascots/mascot-styley.png",
    accentColor: "#8ad7f5",
  },
  {
    id: "stacky",
    name: "스태키",
    englishName: "Stacky",
    realmKey: "cicd",
    realmName: "톱니바퀴 조선소",
    role: "행성 마스코트 · 리카호 마중 파트너",
    specialty: "처음부터 끝까지 쌓아 올리기 응원",
    quote: "아래부터 차곡차곡! 통나무 하나도 허투루 안 쌓아요.",
    bio: "손재주 좋고 성실한 꼬마 비버. 등에 진 통나무 묶음과 초록 목도리, 황동 톱니 배지를 달고 불리아 행성에서 리카호를 맞이합니다.",
    portraitPath: "/images/mascots/mascot-stacky.png",
    accentColor: "#d4a657",
  },
  {
    id: "query",
    name: "쿼리",
    englishName: "Query",
    realmKey: "data",
    realmName: "메트리카 평원 · 측량 본부",
    role: "행성 마스코트 · 리카호 마중 파트너",
    specialty: "수집 · 분류 · 찾기 응원",
    quote: "모아 둔 도토리, 딱 필요한 것만 쏙 꺼내 올게요!",
    bio: "호기심 많고 정리 잘하는 꼬마 다람쥐. 종류별로 분류한 도토리 주머니와 보라 목도리, 황동 막대그래프 배지를 달고 로지카 행성에서 리카호를 맞이합니다.",
    portraitPath: "/images/mascots/mascot-query.png",
    accentColor: "#7ee3ca",
  },
] as const;

export type GuildKey = "infra" | "security" | "frontend" | "fullstack" | "data" | "ai";

export type PlanetKey =
  | "earth"
  | "secura"
  | "hexaris"
  | "asciia"
  | "boolia"
  | "logica"
  | "langlia";

export interface CompaZPlanetMeta {
  readonly key: PlanetKey;
  readonly name: string;
  readonly englishName: string;
  readonly etymology: string;
  readonly guildKey: GuildKey | null;
  readonly guildMaster: string | null;
  readonly mascotId?: string;
  readonly accentColor: string;
  readonly orbitAngle: number;
  readonly orbitRadius: number;
  readonly continentKeys: readonly string[];
  readonly description: string;
  readonly href: string;
}

/** 컴파즈 성해 — 지구(공통 기초) + 6대 길드 행성 (08-planets.md 정본) */
export const COMPAZ_PLANETS: readonly CompaZPlanetMeta[] = [
  {
    key: "earth",
    name: "지구",
    englishName: "Earth",
    etymology: "공통 기초 행성",
    guildKey: null,
    guildMaster: null,
    accentColor: "#f0c97a",
    orbitAngle: 0,
    orbitRadius: 0,
    continentKeys: ["git", "network"],
    description:
      "모든 탐험가가 처음 탐험하는 공통 기초 행성. 아스트롤라베 환성과 입문 거점, 피토니아 공방(Python), 타불라 서고(SQL), 북극 Git 보관소, 남극 Ping9 기지가 자리합니다.",
    href: "/expedition/nearfield",
  },
  {
    key: "secura",
    name: "시큐라 행성",
    englishName: "Secura",
    etymology: "Security (보안)",
    guildKey: "security",
    guildMaster: "사이퍼",
    mascotId: "shelby",
    accentColor: "#7bd3f6",
    orbitAngle: 35,
    orbitRadius: 0.34,
    continentKeys: ["linux", "crypto"],
    description:
      "보안 길드가 관리하는 철벽 요새 행성. 쉘리아 대륙과 크립토스 요새섬에서 리눅스 권한, 서버 하드닝, 암호화와 웹 보안 의뢰를 수행합니다.",
    href: "/planets/secura",
  },
  {
    key: "hexaris",
    name: "헥사리스 행성",
    englishName: "Hexaris",
    etymology: "Hexadecimal (16진수)",
    guildKey: "infra",
    guildMaster: "헬름",
    mascotId: "hexy",
    accentColor: "#e6b86a",
    orbitAngle: 95,
    orbitRadius: 0.39,
    continentKeys: ["virtualization", "docker", "kubernetes", "cloud"],
    description:
      "인프라 길드가 관리하는 항만·고원 행성. 미러포지 계곡, 컨테이너 자유항, 헬름스피어 군도, 스트라투스 고원에서 가상화·컨테이너·오케스트레이션·클라우드를 구축합니다.",
    href: "/planets/hexaris",
  },
  {
    key: "asciia",
    name: "아스키아 행성",
    englishName: "Asciia",
    etymology: "ASCII (문자 코드)",
    guildKey: "frontend",
    guildMaster: "마르카",
    mascotId: "styley",
    accentColor: "#8ad7f5",
    orbitAngle: 155,
    orbitRadius: 0.36,
    continentKeys: ["hyperia", "componenta"],
    description:
      "프론트엔드 길드가 관리하는 문자와 조형의 행성. 히페리아 대륙과 컴포넨타 군도에서 HTML/CSS/JS와 React 컴포넌트 아키텍처를 익힙니다.",
    href: "/planets/asciia",
  },
  {
    key: "boolia",
    name: "불리아 행성",
    englishName: "Boolia",
    etymology: "Boolean (참/거짓)",
    guildKey: "fullstack",
    guildMaster: "아르킴",
    mascotId: "stacky",
    accentColor: "#d4a657",
    orbitAngle: 215,
    orbitRadius: 0.4,
    continentKeys: ["sweng", "cicd", "serva"],
    description:
      "풀스택 길드가 관리하는 설계와 공정의 행성. 청사진 군도, 톱니바퀴 조선소, 세르바 대륙에서 요구사항 설계부터 서버·API 구현과 CI/CD 배포까지 관통합니다.",
    href: "/planets/boolia",
  },
  {
    key: "logica",
    name: "로지카 행성",
    englishName: "Logica",
    etymology: "Logic (논리)",
    guildKey: "data",
    guildMaster: "케플러",
    mascotId: "query",
    accentColor: "#7ee3ca",
    orbitAngle: 275,
    orbitRadius: 0.37,
    continentKeys: ["data"],
    description:
      "데이터 길드가 관리하는 관측과 추론의 행성. 메트리카 평원에서 EDA, 통계 분석, 가설검정, 회귀 모델과 의사결정 대시보드를 설계합니다.",
    href: "/planets/logica",
  },
  {
    key: "langlia",
    name: "랑글리아 행성",
    englishName: "Langlia",
    etymology: "Language (언어 모델)",
    guildKey: "ai",
    guildMaster: "아리아",
    mascotId: "llama",
    accentColor: "#e06d58",
    orbitAngle: 330,
    orbitRadius: 0.44,
    continentKeys: ["ml", "agent"],
    description:
      "AI 길드가 관리하는 언어와 지능의 행성. 그라디엔트 고원과 오라클 그래프 성채에서 머신러닝 모델과 LangChain·LangGraph 에이전트를 설계합니다.",
    href: "/langlia",
  },
] as const;

/** 리카호 — 행성 사이 별바다를 항해하는 범선 (12-voyage.md 정본) */
export const COMPAZ_SHIP = {
  name: "리카호",
  englishName: "Rekcah",
  companions: ["핑구", "풀리"] as const,
  description:
    "행성 사이 성간 항로를 항해하는 범선. Hacker를 거꾸로 쓴 이름으로, 지구 탐사를 마치면 남극의 핑구와 북극의 풀리가 함께 승선합니다.",
} as const;

/** 성간 항로 (프로토콜라) — 행성과 행성을 잇는 별바다 길 (08-planets.md 정본) */
export const COMPAZ_STAR_ROUTE = {
  key: "protocola",
  name: "성간 항로 (프로토콜라)",
  englishName: "Protocola Route",
  etymology: "Protocol (통신 규약)",
  description:
    "지구 워프게이트에서 6대 길드 행성으로 이어지는 별바다 길. 리카호가 아스트롤라베의 별자리 정렬을 따라 항해합니다.",
} as const;

export interface CompazGuild {
  readonly key: GuildKey;
  readonly name: string;
  readonly englishName: string;
  readonly planetKey: PlanetKey;
  readonly realmKeys: readonly StoryRealmKey[];
  readonly continentKeys: readonly StoryRealmKey[];
  readonly summary: string;
}

/** 6대 길드 — 길드별 관리 행성과 대륙 (03-guilds.md · 08-planets.md 정본) */
export const COMPAZ_GUILDS: readonly CompazGuild[] = [
  {
    key: "security",
    name: "보안 길드",
    englishName: "Security Guild",
    planetKey: "secura",
    realmKeys: ["linux", "crypto"],
    continentKeys: ["linux", "crypto"],
    summary: "시큐라 행성 — 리눅스 권한 · 서버 하드닝 · 암호화 · 웹 보안 의뢰",
  },
  {
    key: "infra",
    name: "인프라 길드",
    englishName: "Infra Guild",
    planetKey: "hexaris",
    realmKeys: ["virtualization", "docker", "kubernetes", "cloud"],
    continentKeys: ["virtualization", "docker", "kubernetes", "cloud"],
    summary: "헥사리스 행성 — 가상화 · 컨테이너 · 오케스트레이션 · 클라우드 구축 의뢰",
  },
  {
    key: "frontend",
    name: "프론트엔드 길드",
    englishName: "Frontend Guild",
    planetKey: "asciia",
    realmKeys: ["hyperia", "componenta"],
    continentKeys: ["hyperia", "componenta"],
    summary: "아스키아 행성 — HTML/CSS/JS · React 컴포넌트 의뢰",
  },
  {
    key: "fullstack",
    name: "풀스택 길드",
    englishName: "Full-stack Guild",
    planetKey: "boolia",
    realmKeys: ["sweng", "cicd", "serva"],
    continentKeys: ["sweng", "cicd", "serva"],
    summary: "불리아 행성 — 요구사항 → 설계 → 서버/API 구현 → CI/CD 배포 의뢰",
  },
  {
    key: "data",
    name: "데이터 길드",
    englishName: "Data Guild",
    planetKey: "logica",
    realmKeys: ["data"],
    continentKeys: ["data"],
    summary: "로지카 행성 — EDA · 통계 · 가설검정 · 회귀 · 대시보드 의뢰",
  },
  {
    key: "ai",
    name: "AI 길드",
    englishName: "AI Guild",
    planetKey: "langlia",
    realmKeys: ["ml", "agent"],
    continentKeys: ["ml", "agent"],
    summary: "랑글리아 행성 — ML 모델 · LangChain/LangGraph 에이전트 의뢰",
  },
] as const;

export interface ExplorationRank {
  readonly tier: number;
  readonly key: string;
  readonly name: string;
  readonly englishName: string;
  readonly condition: string;
}

/** 탐험 등급 (개인 · 1개) — 05-ranks.md 정본 */
export const EXPLORATION_RANKS: readonly ExplorationRank[] = [
  { tier: 1, key: "wanderer", name: "나그네", englishName: "Wanderer", condition: "쉘터에서 나침반 수령" },
  { tier: 2, key: "traveler", name: "여행자", englishName: "Traveler", condition: "근교 답사 완주" },
  { tier: 3, key: "explorer", name: "탐험가", englishName: "Explorer", condition: "기술 대륙 3곳 방문" },
  { tier: 4, key: "pioneer", name: "개척자", englishName: "Pioneer", condition: "해역 3곳 이상에서 의뢰 완료" },
  { tier: 5, key: "cartographer", name: "지도 제작자", englishName: "Cartographer", condition: "16대 대륙 모두 방문" },
] as const;

export type CertMode = "auto" | "guild" | "online" | "offline" | "stars" | "nomination";

export interface SanctuaryCertTier {
  readonly tier: number;
  readonly key: string;
  readonly name: string;
  readonly englishName: string;
  readonly mode: CertMode;
  readonly zoneId: string;
}

/** 길드 일반 인증 (아스트롤라베 환성 내 길드 전당 · 장인 시험장) */
export const GUILD_CERT_TIERS: readonly SanctuaryCertTier[] = [
  { tier: 1, key: "novice", name: "견습", englishName: "Novice", mode: "auto", zoneId: "guild-hall" },
  { tier: 2, key: "member", name: "정회원", englishName: "Member", mode: "guild", zoneId: "guild-hall" },
  { tier: 3, key: "artisan", name: "장인", englishName: "Artisan", mode: "online", zoneId: "artisan-trial" },
] as const;

/** 생츄어리 최상위 인증 등급 (장인 이상 응시) */
export const SANCTUARY_CERT_TIERS: readonly SanctuaryCertTier[] = [
  { tier: 1, key: "master-1", name: "마스터 ★1", englishName: "Master ★1", mode: "offline", zoneId: "master-chamber" },
  { tier: 2, key: "master-2", name: "마스터 ★2", englishName: "Master ★2", mode: "stars", zoneId: "hall-of-stars" },
  { tier: 3, key: "master-3", name: "마스터 ★3", englishName: "Master ★3", mode: "stars", zoneId: "hall-of-stars" },
  { tier: 4, key: "grandmaster", name: "그랜드마스터", englishName: "Grandmaster", mode: "nomination", zoneId: "grandmaster-hall" },
] as const;

export interface CompazSea {
  readonly key: string;
  readonly name: string;
  readonly englishName: string;
  readonly guildKey: GuildKey | null;
  readonly accentColor: string;
}

/** 08-seas.md 바다 체계 (비나리아 대양 + 5대 해역 + 프로토콜라 해협) */
export const COMPAZ_SEAS: readonly CompazSea[] = [
  { key: "binaria", name: "비나리아 대양", englishName: "Binaria Ocean", guildKey: null, accentColor: "#f0c97a" },
  { key: "secura", name: "시큐라 해", englishName: "Secura Sea", guildKey: "security", accentColor: "#7bd3f6" },
  { key: "hexaris", name: "헥사리스 해", englishName: "Hexaris Sea", guildKey: "infra", accentColor: "#e6b86a" },
  { key: "asciia", name: "아스키아 해", englishName: "Asciia Sea", guildKey: "frontend", accentColor: "#8ad7f5" },
  { key: "boolia", name: "불리아 해", englishName: "Boolia Sea", guildKey: "fullstack", accentColor: "#f0c97a" },
  { key: "logica", name: "로지카 해", englishName: "Logica Sea", guildKey: "data", accentColor: "#7ee3ca" },
  { key: "protocola", name: "프로토콜라 해협", englishName: "Protocola Strait", guildKey: null, accentColor: "#b8a58b" },
] as const;

/** 아스트롤라베 환성 지하 고대 천문 유적 워프게이트 (12-langlia.md 정본) */
export const COMPAZ_WARP_GATE = {
  id: "compaz-warp-gate",
  name: "워프게이트",
  englishName: "Warp Gate",
  path: "/langlia",
  location: "아스트롤라베 환성 지하 고대 천문 유적",
  tagline:
    "별자리 문양이 새겨진 고대 석조 관문. 랑글리아의 별자리를 맞추면 AI 길드의 별도 행성으로 열립니다.",
} as const;

/** AI 길드 관리 별도 행성 — 랑글리아 행성 (12-langlia.md 정본) */
export const COMPAZ_LANGLIA = {
  id: "langlia",
  name: "랑글리아 행성",
  englishName: "Langlia Planet",
  guildKey: "ai" as GuildKey,
  path: "/langlia",
  realmKeys: ["ml", "agent"] as readonly StoryRealmKey[],
} as const;

export function getPlanetByKey(key: PlanetKey): CompaZPlanetMeta | undefined {
  return COMPAZ_PLANETS.find((p) => p.key === key);
}

export function getPlanetByGuild(guildKey: GuildKey): CompaZPlanetMeta | undefined {
  return COMPAZ_PLANETS.find((p) => p.guildKey === guildKey);
}

export function getPlanetByContinent(continentKey: string): CompaZPlanetMeta | undefined {
  return COMPAZ_PLANETS.find((p) => p.continentKeys.includes(continentKey));
}

export function getGuildByKey(key: GuildKey): CompazGuild | undefined {
  return COMPAZ_GUILDS.find((g) => g.key === key);
}

export function getGuildByRealm(realmKey: StoryRealmKey): CompazGuild | undefined {
  return COMPAZ_GUILDS.find((g) => g.realmKeys.includes(realmKey));
}

export function getCharacterById(id: string): CompazCharacter | undefined {
  return COMPAZ_CHARACTERS.find((c) => c.id === id);
}

export function getCharactersByRealm(realmKey: StoryRealmKey): CompazCharacter[] {
  return COMPAZ_CHARACTERS.filter((c) => c.realmKey === realmKey);
}

export const DEFAULT_SUPABASE_URL = "https://sqyamqlvrhignebhtazb.supabase.co";
export const DEFAULT_SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_50UNM65oui_kMlOopjMjew_2zgVxRu-";
export const DEFAULT_PORTAL_URL = "https://www.compazplay.com";
export const DEFAULT_SHARED_COOKIE_DOMAIN = ".compazplay.com";

export type SiteCategory = "course" | "lab" | "docs" | "tool";
export type SiteVisibility = "public" | "authenticated" | "restricted";
export type SiteAuthMode = "link" | "supabase_sso";

export interface PortalSite {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  url: string;
  category: SiteCategory;
  badge: string | null;
  visibility: SiteVisibility;
  auth_mode: SiteAuthMode;
  sort_order: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export const BUILTIN_SSO_SITES: PortalSite[] = [
  {
    id: "builtin-ping9-edu",
    slug: "ping9-edu",
    title: "Ping9 Edu · 남극 기지",
    description:
      "통합 회원 계정으로 연결되는 남극 기지 네트워크 실습 교육 사이트입니다. 실습, 클래스 참여, 리더보드와 학습 콘텐츠를 이용하세요.",
    url: "https://ping9.compazplay.com",
    category: "course",
    badge: "MAIN",
    visibility: "authenticated",
    auth_mode: "supabase_sso",
    sort_order: 10,
    is_active: true,
  },
  {
    id: "builtin-linux",
    slug: "linux",
    title: "리눅스 쉘 실습 랩 · 쉘리아 대륙",
    description:
      "브라우저 가상 터미널과 프로세스·권한·네트워크 상태 시각화 시뮬레이터로 리눅스 실전을 익히는 실습 랩입니다.",
    url: "https://linux.compazplay.com",
    category: "lab",
    badge: null,
    visibility: "authenticated",
    auth_mode: "supabase_sso",
    sort_order: 20,
    is_active: true,
  },
  {
    id: "builtin-python-academy",
    slug: "python-academy",
    title: "피토니아 공방 · Python 아카데미",
    description:
      "변수·자료형, 컬렉션·제어문, 함수·파일·모듈, 예외·정규표현식, OOP 클래스, 종합 실전 프로젝트까지 전략 대화형으로 익히는 Python 아카데미입니다.",
    url: "https://www.compazplay.com/python",
    category: "course",
    badge: "Python",
    visibility: "authenticated",
    auth_mode: "supabase_sso",
    sort_order: 22,
    is_active: true,
  },
  {
    id: "builtin-git-academy",
    slug: "git-academy",
    title: "북극 Git 보관소 · Git 아카데미",
    description:
      "커밋, 브랜치 전략, 병합·충돌 해결, PR 협업과 원격 동기화까지 버전 관리·협업 실전을 전략 대화형으로 익히는 북극 Git 아카데미입니다.",
    url: "https://www.compazplay.com/git",
    category: "course",
    badge: "Git",
    visibility: "authenticated",
    auth_mode: "supabase_sso",
    sort_order: 25,
    is_active: true,
  },
  {
    id: "builtin-sw",
    slug: "sw",
    title: "SW 공학 아카데미 · 청사진 군도",
    description:
      "요구사항 정의(BRD·SRS), SDLC 개발 방법론, UML 2.5 다이어그램 설계를 인터랙티브하게 학습하는 SW 공학 가이드입니다.",
    url: "https://www.compazplay.com/sw",
    category: "docs",
    badge: null,
    visibility: "authenticated",
    auth_mode: "supabase_sso",
    sort_order: 30,
    is_active: true,
  },
  {
    id: "builtin-docker-academy",
    slug: "docker-academy",
    title: "컨테이너 자유항 · Docker 아카데미",
    description:
      "컨테이너 실행, Dockerfile 설계, 이미지 레이어 최적화, 볼륨 영속성, 브리지 네트워크, Docker Compose 스택까지 전략 대화형으로 익히는 Docker 아카데미입니다.",
    url: "https://www.compazplay.com/docker",
    category: "course",
    badge: "Docker",
    visibility: "authenticated",
    auth_mode: "supabase_sso",
    sort_order: 35,
    is_active: true,
  },
  {
    id: "builtin-data",
    slug: "data",
    title: "데이터 분석 아카데미 · 메트리카 평원",
    description:
      "EDA, 통계 기반 정제, 가설검정·A/B 테스트, 회귀 모델 구축, 의사결정 대시보드까지 전략 대화형으로 익히는 데이터 분석 아카데미입니다.",
    url: "https://www.compazplay.com/data",
    category: "course",
    badge: null,
    visibility: "authenticated",
    auth_mode: "supabase_sso",
    sort_order: 40,
    is_active: true,
  },
];

export const LEGACY_SITE_HOST_REDIRECTS: Record<string, string> = {
  "ping9-edu.vercel.app": "ping9.compazplay.com",
};

/**
 * 서브도메인에서 단일 포털 경로형(www.compazplay.com/<slug>)으로 통합된 정적 SLG 아카데미 매핑
 */
export const UNIFIED_STATIC_ACADEMY_HOSTS: Record<string, string> = {
  "git.compazplay.com": "/git",
  "sw.compazplay.com": "/sw",
  "data.compazplay.com": "/data",
  "python.compazplay.com": "/python",
  "docker.compazplay.com": "/docker",
};

/**
 * 이전 Vercel 임시 도메인(ping9-edu.vercel.app) 및 구 서브도메인(git/sw/data/python.compazplay.com)이
 * DB에 남아 있더라도 현재 운영 URL로 자동 정규화합니다.
 */
export function normalizePortalSiteUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const lowerHost = parsed.hostname.toLowerCase();

    const unifiedBasePath = UNIFIED_STATIC_ACADEMY_HOSTS[lowerHost];
    if (unifiedBasePath) {
      const subPath = parsed.pathname === "/" ? "" : parsed.pathname;
      const target = new URL(`${unifiedBasePath}${subPath}${parsed.search}${parsed.hash}`, DEFAULT_PORTAL_URL);
      const normalized = target.toString();
      return rawUrl.endsWith("/") && subPath.length > 0 ? normalized : normalized.replace(/\/$/, "");
    }

    const replacementHost = LEGACY_SITE_HOST_REDIRECTS[lowerHost];
    if (!replacementHost) return rawUrl;
    parsed.protocol = "https:";
    parsed.hostname = replacementHost;
    parsed.port = "";
    const normalized = parsed.toString();
    return rawUrl.endsWith("/") ? normalized : normalized.replace(/\/$/, "");
  } catch {
    return rawUrl;
  }
}

function extractHostKey(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.toLowerCase();
  } catch {
    return rawUrl.trim().toLowerCase();
  }
}

function extractSiteEndpointKey(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const cleanPath = parsed.pathname.replace(/\/+$/, "").toLowerCase();
    return `${parsed.hostname.toLowerCase()}${cleanPath}`;
  } catch {
    return rawUrl.trim().toLowerCase().replace(/\/+$/, "");
  }
}

function normalizePortalSiteTitle(slug: string, normalizedUrl: string, rawTitle: string): string {
  const title = rawTitle.trim();
  const isPing9 =
    slug.toLowerCase() === "ping9-edu" || extractHostKey(normalizedUrl) === "ping9.compazplay.com";
  if (isPing9 && title.length > 0 && !title.includes("남극")) {
    return `${title} · 남극 기지`;
  }
  return title;
}

/**
 * DB에 등록된 사이트와 코드 내장 SSO 사이트(ping9, linux, python-academy, git-academy, sw, data)를 합쳐 중복 없이 반환합니다.
 * DB에 같은 slug나 엔드포인트가 이미 있으면 DB 설정을 우선하되, 이전 임시/서브 도메인은 자동 정규화합니다.
 */
export function mergePortalSites(dbSites: PortalSite[]): PortalSite[] {
  const seenSlugs = new Set<string>();
  const seenEndpoints = new Set<string>();
  const merged: PortalSite[] = [];

  for (const site of dbSites) {
    const normalizedUrl = normalizePortalSiteUrl(site.url);
    const normalizedSite: PortalSite = {
      ...site,
      title: normalizePortalSiteTitle(site.slug, normalizedUrl, site.title),
      url: normalizedUrl,
    };
    seenSlugs.add(normalizedSite.slug.toLowerCase());
    seenEndpoints.add(extractSiteEndpointKey(normalizedSite.url));
    merged.push(normalizedSite);
  }

  for (const builtin of BUILTIN_SSO_SITES) {
    const slugKey = builtin.slug.toLowerCase();
    const endpointKey = extractSiteEndpointKey(builtin.url);
    if (seenSlugs.has(slugKey) || seenEndpoints.has(endpointKey)) {
      continue;
    }
    seenSlugs.add(slugKey);
    seenEndpoints.add(endpointKey);
    merged.push(builtin);
  }

  return merged.sort((a, b) => a.sort_order - b.sort_order);
}
