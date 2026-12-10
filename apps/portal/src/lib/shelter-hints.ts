export type ShelterRealmId =
  | "all"
  | "nearfield"
  | "ping9"
  | "linux"
  | "sw"
  | "data"
  | "docker"
  | "git"
  | "python"
  | "ml"
  | "hyperia";

export interface ShelterRealmMeta {
  id: Exclude<ShelterRealmId, "all">;
  name: string;
  shortName: string;
  terrain: "land" | "sea";
  mentorName: string;
  mentorRole: string;
  accentColor: string;
  directUrl: string;
  summary: string;
}

export interface ShelterSymptomChip {
  id: string;
  label: string;
  description: string;
}

export interface ShelterHintCard {
  id: string;
  realm: Exclude<ShelterRealmId, "all">;
  badge: string;
  title: string;
  question: string;
  symptomTags: string[];
  keywords: string[];
  steps: [string, string, string];
  quickCommand?: string;
  mentorName: string;
  mentorNote: string;
}

export const SHELTER_REALMS: readonly ShelterRealmMeta[] = [
  {
    id: "nearfield",
    name: "지구 탐사 (공통 기초)",
    shortName: "지구 탐사",
    terrain: "land",
    mentorName: "오리온",
    mentorRole: "쉘터 수석 안내관",
    accentColor: "#f0c97a",
    directUrl: "/expedition/nearfield",
    summary: "초보 탐험가가 첫 발을 떼는 지구 공통 기초 6개 도보 탐사 코스",
  },
  {
    id: "ping9",
    name: "남극 Ping9 기지",
    shortName: "남극 Ping9",
    terrain: "sea",
    mentorName: "한결 & 핑구",
    mentorRole: "남극 기지 통신 지휘관",
    accentColor: "#5dbda8",
    directUrl: "https://ping9.compazplay.com",
    summary: "IP, 서브넷, 라우팅, DNS, 방화벽까지 패킷의 길을 따라가는 네트워크 실습 기지",
  },
  {
    id: "linux",
    name: "쉘리아 대륙",
    shortName: "리눅스 쉘리아",
    terrain: "land",
    mentorName: "오리온 · 쉘리아 정찰대",
    mentorRole: "내륙 터미널 안내",
    accentColor: "#7ee3ca",
    directUrl: "https://linux.compazplay.com",
    summary: "터미널 명령어로 파일·권한·파이프·프로세스를 다루는 육상 내륙 대륙",
  },
  {
    id: "sw",
    name: "청사진 군도",
    shortName: "청사진 SW",
    terrain: "sea",
    mentorName: "아르킴 & 세라",
    mentorRole: "수석 아키텍트 · 기록관",
    accentColor: "#e6b86a",
    directUrl: "/sw",
    summary: "요구사항·아키텍처·품질·운영 의사결정을 지휘하는 소프트웨어 공학 군도",
  },
  {
    id: "data",
    name: "메트리카 평원",
    shortName: "메트리카 데이터",
    terrain: "land",
    mentorName: "테오 & 클라라",
    mentorRole: "통계관 · 데이터 지도제작자",
    accentColor: "#a8d88a",
    directUrl: "/data",
    summary: "정제·지표·통계·실험 설계로 근거 있는 결정을 내리는 데이터 분석 평원",
  },
  {
    id: "docker",
    name: "컨테이너 자유항",
    shortName: "컨테이너 자유항",
    terrain: "sea",
    mentorName: "헬름 & 포트",
    mentorRole: "인프라 길드장 · 항만 감독관",
    accentColor: "#6db8d4",
    directUrl: "/docker",
    summary: "이미지·컨테이너·포트 매핑·볼륨·Compose로 이식 가능한 실행 환경을 꾸리는 자유항",
  },
  {
    id: "git",
    name: "북극 Git 보관소",
    shortName: "북극 Git",
    terrain: "land",
    mentorName: "풀리 (Pully)",
    mentorRole: "북극 버전 기록관",
    accentColor: "#8ecae6",
    directUrl: "/git",
    summary: "Working Tree·Staging·Commit·Branch·Merge로 코드 변경 이력을 보존하는 북극 거점",
  },
  {
    id: "python",
    name: "피토니아 공방",
    shortName: "피토니아 Python",
    terrain: "land",
    mentorName: "인덴타 (Indenta)",
    mentorRole: "피토니아 수석 장인",
    accentColor: "#e8c468",
    directUrl: "/python",
    summary: "변수·컬렉션·함수·예외·객체지향까지 브라우저에서 바로 실행하며 익히는 Python 공방",
  },
  {
    id: "ml",
    name: "그라디엔트 고원",
    shortName: "그라디엔트 ML",
    terrain: "land",
    mentorName: "아리아 & 벡터",
    mentorRole: "AI 길드장 · 최적화 안내관",
    accentColor: "#9cc99b",
    directUrl: "/ml",
    summary: "데이터 분할·손실 함수·경사하강법·교차 검증·과적합 방지를 익히는 머신러닝 고원",
  },
  {
    id: "hyperia",
    name: "히페리아 대륙",
    shortName: "히페리아 웹",
    terrain: "land",
    mentorName: "마르카 (Marka)",
    mentorRole: "프론트엔드 길드장",
    accentColor: "#e29d47",
    directUrl: "/hyperia",
    summary: "시맨틱 HTML·반응형 CSS(Flexbox/Grid)·모던 JS DOM 이벤트를 익히는 웹 표준 대륙",
  },
] as const;

export const SHELTER_SYMPTOMS: readonly ShelterSymptomChip[] = [
  {
    id: "command",
    label: "명령어가 안 먹혀요",
    description: "터미널 입력·옵션·경로 오류 해결",
  },
  {
    id: "network",
    label: "연결·응답이 안 돼요",
    description: "IP, 게이트웨이, DNS, 방화벽 진단",
  },
  {
    id: "start",
    label: "어디서 시작할지 막막해요",
    description: "초보 탐험 첫 순서와 쉘터 안내",
  },
  {
    id: "design",
    label: "설계 선택이 헷갈려요",
    description: "요구사항·구조·트레이드오프 판단",
  },
  {
    id: "metric",
    label: "지표·수치 해석이 어려워요",
    description: "이상치·상관/인과·실험 검증",
  },
] as const;

export const SHELTER_HINTS: readonly ShelterHintCard[] = [
  // ── 1. 지구 탐사 (nearfield) ─────────────────────────────────────────────
  {
    id: "nf-world-structure",
    realm: "nearfield",
    badge: "01 나침반 광장",
    title: "컴파즈 성해 · 지구 탐사 · 쉘터의 관계",
    question: "나침반 광장 오리엔테이션 퀴즈에서 세계관 명칭이 헷갈려요.",
    symptomTags: ["start"],
    keywords: ["컴파즈", "지구", "탐사", "쉘터", "성좌의 틈", "퀴즈", "나침반"],
    steps: [
      "가장 바깥 큰 무대(컴파즈 성해) → 공통 기초를 닦는 출발 행성(지구 탐사) → 이면 차원 안전 거점(쉘터) 순서로 떠올려 보세요.",
      "지구 탐사(공통 기초)에서 워밍업을 마친 뒤, 리카호를 타고 워프게이트를 지나 6대 길드 행성으로 항해합니다.",
      "탐험 중 막히면 언제든 이면 차원 성좌의 틈 '쉘터'를 소환해 3단계 힌트를 확인하고 직전 탐험지로 복귀할 수 있습니다.",
    ],
    mentorName: "오리온",
    mentorNote: "지도에서 방향을 잃으면 언제든 이면 차원 성좌의 틈 쉘터로 소환해 숨을 고르면 됩니다.",
  },
  {
    id: "nf-beacon-terminal",
    realm: "nearfield",
    badge: "02 봉화 등대 언덕",
    title: "봉화 등대 미니 터미널 3대 명령어",
    question: "봉화 등대 언덕에서 어떤 명령어를 입력해야 통과되나요?",
    symptomTags: ["command", "network", "start"],
    keywords: ["ping", "ls", "cat", "note.txt", "봉화", "터미널", "근교"],
    steps: [
      "먼저 내 발밑에 어떤 파일이 있는지 목록을 보고, 신호를 보낸 뒤, 발견한 문서를 읽어보세요.",
      "목록 조회는 `ls`, 신호 왕복 확인은 `ping`, 파일 내용 읽기는 `cat <파일명>`입니다.",
      "`ping`, `ls`, `cat note.txt` 세 가지를 순서 상관없이 한 번씩 실행하면 봉화 등대 언덕이 완료됩니다.",
    ],
    quickCommand: "ls  →  ping  →  cat note.txt",
    mentorName: "오리온",
    mentorNote: "대소문자 구분이 중요합니다. 소문자로 천천히 입력해 보세요.",
  },
  {
    id: "nf-workshop-pier",
    realm: "nearfield",
    badge: "03 공방 터 · 04 여명 부두",
    title: "장인의 공방 터 & 첫 대륙 고르기",
    question: "설계·데이터 문제와 첫 원정 대륙 선택 기준이 궁금해요.",
    symptomTags: ["start", "design", "metric"],
    keywords: ["공방", "여명", "부두", "면허증", "추천", "대륙"],
    steps: [
      "SW 설계에서는 '처음부터 거대한 기능을 한 번에'보다 변경에 안전한 명확한 요구사항·분리가 우선입니다.",
      "데이터 해석에서는 극단값(이상치) 하나에 휘둘리지 않는 대표값(중앙값 등)과 원 데이터 확인이 핵심입니다.",
      "4곳을 모두 마치면 초보 탐험가 면허증이 발급되며, 성향에 따라 Ping9·쉘리아·청사진·메트리카 중 첫 원정지를 바로 열 수 있습니다.",
    ],
    mentorName: "오리온",
    mentorNote: "어디부터 가든 틀린 길은 없습니다. 가장 흥미로운 대륙부터 첫 발을 디뎌보세요.",
  },

  // ── 2. 남극 Ping9 기지 (ping9) ───────────────────────────────────────────
  {
    id: "p9-ping-fail",
    realm: "ping9",
    badge: "통신 진단",
    title: "ping 응답이 없거나 Request Timed Out이 뜰 때",
    question: "목적지 장비로 ping을 보냈는데 응답이 돌아오지 않아요.",
    symptomTags: ["network", "command"],
    keywords: ["ping", "timeout", "icmp", "응답", "패킷", "통신", "남극"],
    steps: [
      "항상 '나 자신 → 같은 네트워크의 게이트웨이 → 원격 목적지' 순서로 가까운 곳부터 끊긴 지점을 좁혀야 합니다.",
      "1) 내 IP와 서브넷 마스크가 같은 대역인지, 2) 기본 게이트웨이(Default Gateway)가 설정됐는지 먼저 점검하세요.",
      "`ip addr` 또는 `ifconfig`로 내 대역을 확인한 뒤 게이트웨이 IP에 먼저 `ping`을 보내 응답 여부를 비교해 보세요.",
    ],
    quickCommand: "ping <게이트웨이IP>  →  traceroute <목적지IP>",
    mentorName: "한결 & 핑구",
    mentorNote: "패킷은 거짓말하지 않습니다. 한 홉씩 신호가 멈춘 지점을 찾으면 원인이 바로 보입니다.",
  },
  {
    id: "p9-subnet-mask",
    realm: "ping9",
    badge: "IP · 서브넷",
    title: "CIDR(/24, /26)과 같은 네트워크 대역 판별하기",
    question: "두 IP가 같은 네트워크인지, 라우터를 거쳐야 하는지 계산이 헷갈려요.",
    symptomTags: ["network"],
    keywords: ["cidr", "서브넷", "subnet", "24", "26", "브로드캐스트", "네트워크", "ip"],
    steps: [
      "`/N`은 앞쪽 N비트가 '네트워크 주소(동네 이름)', 나머지 `32 - N`비트가 '호스트 번호(집 번지)'라는 뜻입니다.",
      "자주 나오는 블록 크기: `/24 = 256개`, `/25 = 128개`, `/26 = 64개`, `/27 = 32개`, `/28 = 16개` (실사용 호스트는 네트워크·브로드캐스트 2개 제외).",
      "두 IP의 네트워크 주소가 다르면 스위치가 아니라 반드시 게이트웨이(라우터)를 통해 넘어가야 합니다.",
    ],
    quickCommand: "호스트 수 = 2^(32 - prefix) - 2",
    mentorName: "한결 & 핑구",
    mentorNote: "블록 크기로 0부터 끊어 적어보면 2진수 변환 없이도 10초 안에 대역이 나뉩니다.",
  },
  {
    id: "p9-dns-vs-ip",
    realm: "ping9",
    badge: "DNS · 이름 풀이",
    title: "IP로는 되는데 도메인 이름으로 접속이 안 될 때",
    question: "IP 주소 ping은 성공하는데 도메인 주소로는 연결이 실패해요.",
    symptomTags: ["network"],
    keywords: ["dns", "nslookup", "dig", "도메인", "이름", "resolv"],
    steps: [
      "IP 통신이 된다면 물리 연결과 라우팅은 정상입니다. '이름을 IP로 바꿔주는 단계(DNS)'만 의심하세요.",
      "DNS 서버 주소 설정(`/etc/resolv.conf` 또는 네트워크 설정)과 DNS 포트(UDP/TCP 53)가 열려 있는지 확인하세요.",
      "`nslookup <도메인>` 또는 `dig <도메인>`으로 어느 DNS 서버가 응답하거나 거부하는지 직접 확인할 수 있습니다.",
    ],
    quickCommand: "nslookup example.com",
    mentorName: "한결 & 핑구",
    mentorNote: "IP 성공 + 도메인 실패 = 거의 99% DNS 설정 또는 53번 포트 문제입니다.",
  },
  {
    id: "p9-firewall-acl",
    realm: "ping9",
    badge: "보안 요새 · ACL",
    title: "방화벽·ACL 규칙이 의도와 다르게 차단될 때",
    question: "허용 규칙을 넣었는데도 여전히 패킷이 막혀요.",
    symptomTags: ["network", "command"],
    keywords: ["방화벽", "acl", "포트", "차단", "allow", "deny", "cisco", "vpn"],
    steps: [
      "방화벽과 ACL은 위에서 아래로 '처음 일치하는 규칙(First Match)'을 적용하고 즉시 검사를 종료합니다.",
      "상단에 넓은 `deny any`가 있거나, 요청(Inbound)은 열었는데 응답(Outbound/Established) 경로가 막히지 않았는지 점검하세요.",
      "특정 예외 허용 규칙은 항상 넓은 차단 규칙보다 위에 배치하고, 적용 방향(`in`/`out`)과 포트 번호(HTTP 80, HTTPS 443, SSH 22)를 다시 확인하세요.",
    ],
    quickCommand: "구체적 permit 규칙을 상단에 → 기본 deny는 최하단에",
    mentorName: "한결 & 핑구",
    mentorNote: "규칙 내용보다 '순서'와 '방향(in/out)'에서 실수가 가장 자주 발생합니다.",
  },

  // ── 3. 쉘리아 대륙 (linux) ───────────────────────────────────────────────
  {
    id: "lx-navigation",
    realm: "linux",
    badge: "경로 탐색",
    title: "현재 위치 파악과 숨김 파일 찾기",
    question: "목표 파일이 안 보이거나 `No such file or directory` 오류가 나요.",
    symptomTags: ["command", "start"],
    keywords: ["pwd", "ls", "cd", "숨김", "경로", "절대경로", "상대경로", "리눅스"],
    steps: [
      "리눅스 오류의 절반은 '내가 지금 어느 폴더에 서 있는지' 착각해서 생깁니다. 먼저 `pwd`로 현재 위치를 확인하세요.",
      "점(`.`)으로 시작하는 숨김 파일은 일반 `ls`에 보이지 않습니다. `ls -la`로 숨김 파일과 권한까지 함께 보세요.",
      "경로 맨 앞 `/`는 최상위 루트부터 시작하는 절대 경로, `/`가 없으면 현재 폴더 기준 상대 경로입니다.",
    ],
    quickCommand: "pwd && ls -la",
    mentorName: "오리온 · 쉘리아 정찰대",
    mentorNote: "길을 잃으면 `cd ~`로 홈으로 돌아오거나 `pwd`로 발밑부터 확인하는 습관이 최고입니다.",
  },
  {
    id: "lx-search-filter",
    realm: "linux",
    badge: "검색 · 파이프",
    title: "긴 파일·폴더 속에서 원하는 단서만 빠르게 찾기",
    question: "로그가 너무 길거나 하위 폴더가 많아서 목표 문자열을 못 찾겠어요.",
    symptomTags: ["command"],
    keywords: ["grep", "find", "pipe", "파이프", "로그", "검색", "wc"],
    steps: [
      "'파일 이름'을 찾을 때는 `find`, '파일 안의 글자'를 찾을 때는 `grep`을 씁니다.",
      "대소문자를 무시하려면 `grep -i`, 하위 폴더 전체를 뒤지려면 `grep -rn`을 활용하세요.",
      "앞 명령의 결과를 뒤 명령으로 넘길 때는 파이프(`|`)를 연결합니다. 예: `cat app.log | grep ERROR | wc -l`",
    ],
    quickCommand: 'grep -rn "KEYWORD" .   /   find . -name "*.conf"',
    mentorName: "오리온 · 쉘리아 정찰대",
    mentorNote: "작은 명령어 두 개를 `|`로 이으면 복잡한 탐색도 한 줄로 끝납니다.",
  },
  {
    id: "lx-permissions",
    realm: "linux",
    badge: "권한 · 실행",
    title: "`Permission denied`가 뜰 때 권한(rwx) 해석하기",
    question: "스크립트를 실행하거나 파일을 수정하려는데 권한이 거부돼요.",
    symptomTags: ["command"],
    keywords: ["chmod", "permission", "denied", "rwx", "755", "644", "실행"],
    steps: [
      "`ls -l` 맨 앞 10글자는 `[종류][소유자 rwx][그룹 rwx][기타 rwx]`를 뜻합니다.",
      "숫자 권한은 읽기 `r=4`, 쓰기 `w=2`, 실행 `x=1`의 합입니다. (예: `7=rwx`, `5=r-x`, `4=r--`)",
      "스크립트 실행 권한을 주려면 `chmod +x script.sh`를 실행한 뒤 `./script.sh`로 호출해 보세요.",
    ],
    quickCommand: "chmod +x script.sh && ./script.sh",
    mentorName: "오리온 · 쉘리아 정찰대",
    mentorNote: "실행 권한 `x`가 빠졌는지, 현재 디렉터리 `./`를 붙였는지 두 가지만 먼저 확인하세요.",
  },
  {
    id: "lx-redirect-process",
    realm: "linux",
    badge: "리다이렉션 · 프로세스",
    title: "출력 저장(`>` vs `>>`)과 실행 중인 프로세스 확인",
    question: "파일에 결과를 덧붙여야 하는데 기존 내용이 사라지거나 프로세스를 못 찾겠어요.",
    symptomTags: ["command"],
    keywords: [">", ">>", "ps", "kill", "프로세스", "저장", "리다이렉션"],
    steps: [
      "`>`는 파일을 처음부터 새로 덮어쓰고, `>>`는 기존 내용 맨 끝에 이어 붙입니다(Append).",
      "표준 에러까지 함께 보거나 저장할 때는 `2>&1`을 뒤에 붙입니다.",
      "실행 중인 작업의 PID를 찾을 때는 `ps aux | grep <이름>`으로 확인하고, 필요 시 `kill <PID>`로 종료합니다.",
    ],
    quickCommand: 'echo "done" >> log.txt   /   ps aux | grep worker',
    mentorName: "오리온 · 쉘리아 정찰대",
    mentorNote: "기존 기록을 보존해야 하는 미션에서는 반드시 `>` 대신 `>>`를 쓰세요.",
  },

  // ── 4. 청사진 군도 (sw) ──────────────────────────────────────────────────
  {
    id: "sw-req-scope",
    realm: "sw",
    badge: "요구사항 공학",
    title: "기능 요구사항(FR)과 비기능 요구사항(NFR) 구분하기",
    question: "의뢰인의 요구 중 무엇을 먼저 명세하고 범위를 통제해야 하나요?",
    symptomTags: ["design"],
    keywords: ["요구사항", "fr", "nfr", "srs", "범위", "변경", "청사진"],
    steps: [
      "'시스템이 무엇을 하는가(로그인, 결제)'는 FR, '얼마나 빠르고 안전하게 하는가(응답 200ms, 99.9% 가용성)'는 NFR입니다.",
      "모호한 표현('빠르게', '편하게')은 반드시 측정 가능한 숫자와 수용 기준(Acceptance Criteria)으로 바꿔야 합니다.",
      "일정·예산이 고정된 상태에서 추가 요구가 들어오면 무조건 수락하지 말고, 영향도 분석 후 우선순위 재조정(Trade-off)을 선택하세요.",
    ],
    mentorName: "세라",
    mentorNote: "애매한 문장 하나를 그대로 넘기면 구현과 테스트 단계에서 열 배의 비용이 듭니다.",
  },
  {
    id: "sw-coupling-cohesion",
    realm: "sw",
    badge: "아키텍처 설계",
    title: "낮은 결합도 · 높은 응집도 판단 기준",
    question: "모듈 구조 선택지에서 어떤 설계가 유지보수에 유리한지 헷갈려요.",
    symptomTags: ["design"],
    keywords: ["결합도", "응집도", "아키텍처", "모듈", "의존성", "계층", "인터페이스"],
    steps: [
      "한 기능을 고칠 때 여러 파일·팀을 동시에 수정해야 한다면 결합도(Coupling)가 너무 높은 상태입니다.",
      "서로 관련 있는 책임만 한 모듈에 모으고(높은 응집도), 외부 모듈과는 명확한 인터페이스(계약)로만 소통하게 나누세요.",
      "단기 속도만 보고 모든 로직을 한 곳에 몰아넣는 선택지는 후반부 변경·장애 시점의 품질 지표를 급격히 깎습니다.",
    ],
    mentorName: "아르킴",
    mentorNote: "좋은 설계는 '오늘 빨리 만드는 구조'가 아니라 '내일 안전하게 바꿀 수 있는 구조'입니다.",
  },
  {
    id: "sw-testing-incident",
    realm: "sw",
    badge: "테스트 · 운영 복구",
    title: "품질 검증과 장애 대응의 우선순위",
    question: "배포 직전 버그나 운영 장애 시나리오에서 어떤 결정을 내려야 하나요?",
    symptomTags: ["design"],
    keywords: ["테스트", "장애", "롤백", "배포", "회귀", "리팩터링", "품질"],
    steps: [
      "운영 장애가 발생하면 '완벽한 원인 분석'보다 '사용자 영향 차단(롤백·우회·격리)'이 먼저입니다.",
      "복구 이후에는 비난이 아닌 재발 방지(회귀 테스트 추가, 모니터링 알람, 체크리스트 보완)로 이어져야 점수가 오릅니다.",
      "테스트 피라미드에서는 빠른 단위 테스트를 넓게 깔고 핵심 사용자 흐름만 통합·E2E로 검증하는 균형이 안정적입니다.",
    ],
    mentorName: "아르킴 & 세라",
    mentorNote: "먼저 불을 끄고(복구), 그다음 불이 난 원인을 막는(회귀 테스트) 순서를 기억하세요.",
  },

  // ── 5. 메트리카 평원 (data) ──────────────────────────────────────────────
  {
    id: "dt-mean-median",
    realm: "data",
    badge: "기술통계 · 이상치",
    title: "평균의 함정과 중앙값·분포 먼저 보기",
    question: "평균 수치가 좋아 보이는데 실제 체감과 다른 시나리오가 나와요.",
    symptomTags: ["metric"],
    keywords: ["평균", "중앙값", "이상치", "분포", "결측치", "왜도", "메트리카"],
    steps: [
      "매출·체류시간·응답속도처럼 한쪽으로 치우친 데이터에서는 극소수 극단값(이상치)이 평균을 크게 끌어올립니다.",
      "요약 숫자 하나만 보지 말고 중앙값(Median), 사분위수(IQR), p95/p99 백분위수를 함께 확인하세요.",
      "결측치나 이상치는 무조건 삭제하지 말고, 수집 오류인지 진짜 VIP/특이 사건인지 원인을 먼저 판별해야 합니다.",
    ],
    mentorName: "테오",
    mentorNote: "평균은 전체를 요약하지만, 진실은 종종 분포의 꼬리(이상치)에 숨어 있습니다.",
  },
  {
    id: "dt-corr-cause",
    realm: "data",
    badge: "상관 vs 인과",
    title: "같이 움직이는 두 지표가 원인-결과인지 검증하기",
    question: "두 지표의 상관계수가 높게 나왔는데 바로 원인으로 결론 내려도 될까요?",
    symptomTags: ["metric", "design"],
    keywords: ["상관", "인과", "교란변수", "심슨", "ab", "실험", "유의수준"],
    steps: [
      "두 지표가 함께 오르내려도 제3의 요인(계절, 프로모션, 사용자 집단 차이 — 교란변수) 때문일 수 있습니다.",
      "집단별 비율이 전체 합산과 반대로 뒤집히는 심슨의 역설을 막으려면 핵심 세그먼트(신규/기존, 기기 등)로 쪼개서 보세요.",
      "인과를 입증하려면 무작위 대조 실험(A/B 테스트)에서 충분한 표본 크기와 사전 설정된 기준을 채운 뒤 판단해야 합니다.",
    ],
    mentorName: "테오 & 클라라",
    mentorNote: "'함께 변했다'는 좋은 가설의 출발점일 뿐, 곧바로 인과의 증거가 되지는 않습니다.",
  },
  {
    id: "dt-funnel-retention",
    realm: "data",
    badge: "퍼널 · 리텐션",
    title: "지표가 떨어졌을 때 원인을 단계별로 분해하기",
    question: "전환율이나 리텐션이 하락했을 때 무엇부터 확인해야 하나요?",
    symptomTags: ["metric"],
    keywords: ["퍼널", "전환율", "리텐션", "코호트", "세그먼트", "분해"],
    steps: [
      "전체 전환율이 떨어졌다면 '유입 → 첫 행동 → 핵심 가치 도달 → 재방문' 퍼널 중 정확히 어느 계단에서 이탈이 커졌는지 찾으세요.",
      "특정 시점에 가입한 집단(코호트)만 떨어졌는지, 전체 기존 사용자까지 떨어졌는지 비교하면 유입 품질 vs 제품 이슈가 갈립니다.",
      "가장 이탈 폭이 크고 개선 레버리지가 명확한 병목 한 곳을 먼저 겨냥하는 것이 가장 효율적입니다.",
    ],
    mentorName: "클라라",
    mentorNote: "큰 숫자 하나를 쪼개어 보는 순간, 막연한 불안이 구체적인 액션으로 바뀝니다.",
  },

  // ── 6. 컨테이너 자유항 (docker) ──────────────────────────────────────────
  {
    id: "docker-port-bind",
    realm: "docker",
    badge: "포트 매핑 · 실행",
    title: "컨테이너는 실행 중인데 브라우저에서 접속이 안 될 때",
    question: "`docker run`으로 웹 서버를 띄웠는데 localhost에서 열리지 않아요.",
    symptomTags: ["network", "command"],
    keywords: ["docker", "run", "포트", "port", "-p", "nginx", "컨테이너", "접속"],
    steps: [
      "컨테이너 내부의 네트워크는 호스트(내 PC)와 격리되어 있어, 외부 문을 열어주는 포트 바인딩 옵션이 필요합니다.",
      "`-p <호스트포트>:<컨테이너포트>` 순서를 확인하세요. 앞쪽이 내 브라우저에서 입력할 포트, 뒤쪽이 컨테이너 안 서버가 듣는 포트입니다.",
      "`docker ps`의 `PORTS` 컬럼에 `0.0.0.0:8080->80/tcp`처럼 매핑이 표시되는지 확인하고, 없다면 `-p 8080:80` 옵션으로 다시 실행하세요.",
    ],
    quickCommand: "docker run -d -p 8080:80 --name web nginx",
    mentorName: "헬름 & 포트",
    mentorNote: "항구 선착장 번호(호스트 포트)와 배 안 출입구(컨테이너 포트)를 혼동하지 않는 것이 첫걸음입니다.",
  },
  {
    id: "docker-volume-logs",
    realm: "docker",
    badge: "로그 · 볼륨 · 영속성",
    title: "컨테이너가 바로 종료되거나 재시작 시 데이터가 사라질 때",
    question: "실행하자마자 `Exited` 상태가 되거나 저장한 파일이 날아가요.",
    symptomTags: ["command", "design"],
    keywords: ["docker", "logs", "volume", "-v", "exited", "종료", "데이터", "마운트"],
    steps: [
      "컨테이너는 메인 프로세스(PID 1)가 끝나면 즉시 종료되며, 내부 파일시스템은 삭제 시 함께 사라집니다.",
      "종료 원인은 `docker ps -a`로 ID를 찾은 뒤 `docker logs <컨테이너ID>`로 표준 에러를 읽으면 바로 드러납니다.",
      "DB·업로드 파일처럼 유지할 데이터는 반드시 `-v <호스트경로>:<컨테이너경로>`(또는 Named Volume)로 마운트하세요.",
    ],
    quickCommand: "docker ps -a  →  docker logs <컨테이너ID>",
    mentorName: "헬름 & 포트",
    mentorNote: "컨테이너는 언제든 갈아끼우는 선박이고, 데이터는 육지 창고(Volume)에 보관한다고 기억하세요.",
  },
  {
    id: "docker-image-compose",
    realm: "docker",
    badge: "Dockerfile · Compose 네트워크",
    title: "코드를 고쳤는데 반영이 안 되거나 Compose 서비스끼리 통신이 안 될 때",
    question: "`docker compose up`을 다시 실행해도 이전 코드가 돌거나 DB 호스트를 못 찾아요.",
    symptomTags: ["network", "design", "command"],
    keywords: ["docker", "compose", "dockerfile", "build", "cache", "네트워크", "localhost", "서비스명"],
    steps: [
      "Compose 안에서는 각 컨테이너가 별도 네트워크 노드로 동작하므로, 다른 컨테이너를 부를 때 `localhost`가 아니라 `compose.yml`의 서비스 이름(예: `db:5432`)을 써야 합니다.",
      "`Dockerfile`이나 의존성 파일이 바뀌었다면 단순 `docker compose up` 대신 `--build` 옵션으로 이미지를 다시 구워야 변경이 반영됩니다.",
      "빌드 속도를 높이려면 `COPY package.json` → `RUN npm install`을 먼저 두고, 자주 바뀌는 소스 `COPY . .`를 아래에 배치해 레이어 캐시를 살리세요.",
    ],
    quickCommand: "docker compose up -d --build",
    mentorName: "헬름 & 포트",
    mentorNote: "컨테이너 안에서 `localhost`는 '내 배 안'을 뜻합니다. 옆 배를 부를 땐 항상 Compose 서비스 이름을 부르세요.",
  },

  // ── 7. 북극 Git 보관소 (git) ─────────────────────────────────────────────
  {
    id: "git-stage-commit",
    realm: "git",
    badge: "스테이징 · 커밋",
    title: "파일을 수정했는데 `git commit`에 반영되지 않을 때",
    question: "코드를 고치고 커밋했는데 `nothing to commit`이 뜨거나 변경이 빠졌어요.",
    symptomTags: ["command", "start"],
    keywords: ["git", "add", "commit", "status", "staging", "스테이징", "북극"],
    steps: [
      "Git은 `작업 디렉터리(Working Tree) → 스테이징 영역(Index) → 저장소(Commit)` 3단계를 거칩니다.",
      "`git status`를 먼저 실행해 수정한 파일이 빨간색(Unstaged)인지 초록색(Staged)인지 눈으로 확인하세요.",
      "`git add <파일명>`(또는 `git add .`)으로 스테이징에 올린 뒤 `git commit -m \"변경 요약\"`을 실행하면 기록됩니다.",
    ],
    quickCommand: "git status  →  git add .  →  git commit -m 'feat: update'",
    mentorName: "풀리 (Pully)",
    mentorNote: "막힐 때마다 `git status`를 한 번만 쳐도 지금 어느 단계에 있는지 90%가 해결됩니다.",
  },
  {
    id: "git-branch-merge",
    realm: "git",
    badge: "브랜치 · 병합 충돌",
    title: "브랜치 병합(Merge) 충돌이 났거나 안전하게 되돌리고 싶을 때",
    question: "`CONFLICT` 메시지와 `<<<<<<< HEAD` 표시가 파일에 생겼어요.",
    symptomTags: ["command", "design"],
    keywords: ["git", "branch", "merge", "conflict", "충돌", "switch", "병합"],
    steps: [
      "충돌은 오류가 아니라 '두 브랜치가 같은 줄을 다르게 고쳤으니 사람이 최종안을 골라달라'는 안내입니다.",
      "`<<<<<<< HEAD`와 `=======` 사이가 현재 브랜치 내용, `=======`와 `>>>>>>>` 사이가 가져온 브랜치 내용입니다.",
      "원하는 코드만 남기고 세 표시줄을 모두 지운 뒤, `git add <충돌파일>` → `git commit`으로 병합을 마무리하세요.",
    ],
    quickCommand: "git switch -c feat/lab  →  git merge main",
    mentorName: "풀리 (Pully)",
    mentorNote: "충돌 표시(`<<<`, `===`, `>>>`)를 하나라도 남기면 문법 오류가 나니 꼭 전부 지워주세요.",
  },
  {
    id: "git-undo-remote",
    realm: "git",
    badge: "되돌리기 · 원격 Push",
    title: "잘못된 커밋을 안전하게 취소하거나 `git push`가 거절될 때",
    question: "이미 push한 커밋을 되돌려야 하거나 `rejected (fetch first)` 오류가 떠요.",
    symptomTags: ["command", "network"],
    keywords: ["git", "revert", "reset", "restore", "push", "pull", "rebase", "rejected", "원격"],
    steps: [
      "아직 커밋 전 수정만 버릴 때는 `git restore <파일>`, 이미 원격에 공유된 커밋을 취소할 때는 이력을 지우지 않는 `git revert <커밋해시>`가 안전합니다.",
      "`git push`가 `rejected`로 막히는 이유는 원격 저장소에 내 로컬에 없는 새 커밋이 먼저 올라가 있기 때문입니다.",
      "강제 푸시(`--force`) 대신 `git pull --rebase origin main`으로 원격 변경을 먼저 합친 뒤 다시 `git push`하세요.",
    ],
    quickCommand: "git pull --rebase origin main  →  git push",
    mentorName: "풀리 (Pully)",
    mentorNote: "혼자 쓰는 로컬 커밋은 `reset`, 팀과 공유한 원격 커밋은 `revert`로 되돌리는 것이 북극 보관소의 철칙입니다.",
  },

  // ── 8. 피토니아 공방 (python) ────────────────────────────────────────────
  {
    id: "python-indent-type",
    realm: "python",
    badge: "들여쓰기 · 자료형",
    title: "`IndentationError` 또는 `TypeError`가 발생할 때",
    question: "코드는 맞는 것 같은데 들여쓰기 오류나 문자열+숫자 오류가 떠요.",
    symptomTags: ["command", "start"],
    keywords: ["python", "indentation", "typeerror", "int", "str", "파이썬", "피토니아", "print"],
    steps: [
      "Python은 중괄호 `{}` 대신 들여쓰기(스페이스 4칸)로 코드 블록을 구분하며, 문자열(`'10'`)과 숫자(`10`)를 자동 형변환하지 않습니다.",
      "`if`, `for`, `def` 줄 끝에 콜론(`:`)이 있는지, 같은 블록 내 스페이스 칸 수가 동일한지 먼저 확인하세요.",
      "값의 타입이 헷갈릴 때는 `print(type(x), repr(x))`로 실제 자료형을 출력하고, `int()`·`str()`로 명시 변환하세요.",
    ],
    quickCommand: "print(type(value), repr(value))",
    mentorName: "인덴타 (Indenta)",
    mentorNote: "에러 메시지의 마지막 줄(오류 종류)과 줄 번호만 침착하게 읽어도 원인이 절반은 보입니다.",
  },
  {
    id: "python-dict-list",
    realm: "python",
    badge: "컬렉션 · 예외 안전",
    title: "딕셔너리 `KeyError`나 리스트 인덱스 오류를 안전하게 다루기",
    question: "없는 키를 조회하거나 반복문에서 범위를 벗어나 프로그램이 멈춰요.",
    symptomTags: ["command", "design"],
    keywords: ["python", "dict", "list", "keyerror", "indexerror", "get", "enumerate", "반복문"],
    steps: [
      "대괄호 조회 `d[key]`는 키가 없으면 즉시 `KeyError`를 일으키지만, `.get()` 메서드는 기본값을 안전하게 돌려줍니다.",
      "리스트를 순회할 때 `range(len(arr))` 대신 `for idx, item in enumerate(arr):`를 쓰면 인덱스 초과 실수를 크게 줄일 수 있습니다.",
      "빈 리스트나 누락 키 가능성이 있다면 `scores.get('name', 0)`과 `if items:` 가드를 습관화하세요.",
    ],
    quickCommand: "scores.get('explorer', 0)",
    mentorName: "인덴타 (Indenta)",
    mentorNote: "우아한 파이썬 코드는 예외가 터지기 전에 `.get()`과 `enumerate()`로 길을 안전하게 깔아둡니다.",
  },
  {
    id: "python-func-scope",
    realm: "python",
    badge: "함수 · 반환값 · 복사",
    title: "함수 결과가 `None`으로 나오거나 리스트 복사 시 원본까지 바뀔 때",
    question: "분명 계산을 했는데 변수에 `None`이 들어가고, 복사한 리스트를 고치면 원본도 바뀌어요.",
    symptomTags: ["design", "command"],
    keywords: ["python", "def", "return", "none", "copy", "list", "함수", "참조", "복사"],
    steps: [
      "함수 안에서 `print()`만 호출하고 `return`을 적지 않으면 Python 함수는 자동으로 `None`을 반환합니다.",
      "`b = a`처럼 리스트를 단순 대입하면 새 리스트가 아니라 같은 메모리 주소를 가리키는 별명(참조)이 만들어집니다.",
      "결과를 다른 계산에 넘길 때는 반드시 `return result`를 쓰고, 리스트를 독립 복사할 때는 `a.copy()` 또는 `a[:]`를 사용하세요.",
    ],
    quickCommand: "copied = original.copy()  # 원본과 독립된 새 리스트",
    mentorName: "인덴타 (Indenta)",
    mentorNote: "`print()`는 화면에 보여주는 창이고, `return`은 다음 공정으로 부품을 넘기는 컨베이어 벨트입니다.",
  },

  // ── 9. 그라디엔트 고원 (ml) ──────────────────────────────────────────────
  {
    id: "ml-overfit-split",
    realm: "ml",
    badge: "과적합 · 검증 분할",
    title: "훈련 점수는 99%인데 테스트 점수가 낮을 때 (과적합)",
    question: "학습 데이터에서는 완벽한데 새로운 데이터 예측 성능이 떨어져요.",
    symptomTags: ["metric", "design"],
    keywords: ["ml", "과적합", "overfitting", "train_test_split", "교차검증", "머신러닝", "그라디엔트"],
    steps: [
      "모델이 일반 규칙을 배운 것이 아니라 훈련 데이터의 노이즈까지 통째로 외워버린 '과적합(Overfitting)' 상태입니다.",
      "전처리(스케일러·인코더)를 `fit()`할 때 테스트 데이터가 섞이지 않았는지(데이터 누수)와 검증 분할이 분리됐는지 점검하세요.",
      "트리 깊이를 제한하거나 정규화(L2/Dropout)를 적용하고, K-Fold 교차 검증 점수로 일반화 성능을 비교하세요.",
    ],
    quickCommand: "train_test_split(X, y, test_size=0.2, random_state=42)",
    mentorName: "아리아 & 벡터",
    mentorNote: "시험지(테스트셋)는 최종 평가 전까지 금고에 봉인해 두어야 진짜 실력을 잴 수 있습니다.",
  },
  {
    id: "ml-gradient-scale",
    realm: "ml",
    badge: "경사하강법 · 스케일링",
    title: "손실(Loss)이 줄지 않거나 발산(NaN)할 때",
    question: "학습을 돌려도 오차가 제자리이거나 숫자가 폭발해요.",
    symptomTags: ["metric", "start"],
    keywords: ["ml", "loss", "learning rate", "학습률", "스케일링", "scaler", "경사하강법", "nan"],
    steps: [
      "학습률(Learning Rate)이 너무 크면 최적점을 건너뛰어 발산하고, 피처 단위 차이가 크면 경사하강법이 지그재그로 느려집니다.",
      "입력 피처의 범위가 `0~1`과 `0~100,000`처럼 섞여 있다면 먼저 표준화(`StandardScaler`)로 눈금을 맞추세요.",
      "학습률을 `0.1 → 0.01 → 0.001`처럼 1/10 단위로 낮춰보며 초반 몇 에폭의 Loss 곡선이 안정적으로 내려가는지 확인하세요.",
    ],
    quickCommand: "scaler = StandardScaler(); X_tr = scaler.fit_transform(X_train)",
    mentorName: "아리아 & 벡터",
    mentorNote: "산에서 내려올 때 보폭(학습률)이 너무 크면 계곡을 넘어 반대편 절벽으로 튀어 오릅니다.",
  },
  {
    id: "ml-metric-imbalance",
    realm: "ml",
    badge: "평가지표 · 불균형",
    title: "정확도(Accuracy)는 98%인데 정작 이상 탐지가 실패할 때",
    question: "사기·고장 탐지 모델의 정확도가 매우 높은데 실제 장애를 하나도 못 잡아요.",
    symptomTags: ["metric"],
    keywords: ["ml", "accuracy", "precision", "recall", "f1", "불균형", "혼동행렬", "정확도"],
    steps: [
      "정상이 98%, 이상이 2%인 데이터에서는 무조건 '정상'만 찍어도 정확도가 98%가 되는 '정확도의 함정'이 생깁니다.",
      "혼동행렬(Confusion Matrix)을 열어 정밀도(Precision), 재현율(Recall), 그리고 둘의 조화평균인 F1-Score를 함께 보세요.",
      "놓치면 큰일 나는 질병·장애 탐지는 Recall을 우선으로, 오탐 비용이 큰 스팸 필터는 Precision을 기준으로 임계값(Threshold)을 조정하세요.",
    ],
    quickCommand: "classification_report(y_test, y_pred)",
    mentorName: "아리아 & 벡터",
    mentorNote: "불균형 데이터에서 정확도는 나침반이 아니라 착시 거울입니다. 항상 F1과 Recall을 함께 확인하세요.",
  },

  // ── 10. 히페리아 대륙 (hyperia) ──────────────────────────────────────────
  {
    id: "hyperia-flex-layout",
    realm: "hyperia",
    badge: "CSS · Flexbox / Grid",
    title: "요소가 가로로 나란히 안 서거나 정렬이 어긋날 때",
    question: "카드나 버튼 배치가 깨지고 세로 중앙 정렬이 안 맞아요.",
    symptomTags: ["design", "start"],
    keywords: ["css", "flex", "flexbox", "grid", "정렬", "레이아웃", "html", "히페리아", "box-sizing"],
    steps: [
      "정렬 속성(`justify-content`, `align-items`)은 자식 요소가 아니라 반드시 부모 컨테이너(`display: flex`)에 선언해야 동작합니다.",
      "주축(가로) 정렬은 `justify-content`, 교차축(세로) 정렬은 `align-items`, 자식 간격은 `gap`으로 제어하세요.",
      "너비 계산이 padding/border 때문에 넘친다면 `box-sizing: border-box;`와 `min-w-0`을 함께 확인해 보세요.",
    ],
    quickCommand: "display: flex; align-items: center; justify-content: space-between; gap: 1rem;",
    mentorName: "마르카 (Marka)",
    mentorNote: "정렬이 안 될 때는 자식보다 '부모 컨테이너에 display: flex가 걸려 있는지'부터 확인하세요.",
  },
  {
    id: "hyperia-dom-event",
    realm: "hyperia",
    badge: "JS · DOM · 이벤트",
    title: "버튼 클릭 이벤트나 DOM 요소 선택이 동작하지 않을 때",
    question: "`querySelector`가 `null`을 반환하거나 클릭 핸들러가 실행되지 않아요.",
    symptomTags: ["command", "design"],
    keywords: ["js", "javascript", "dom", "event", "queryselector", "click", "async", "fetch", "히페리아"],
    steps: [
      "선택자 오타(`#id` vs `.class`)이거나, HTML이 아직 파싱되기 전에 `<script>`가 먼저 실행된 경우가 가장 흔합니다.",
      "`<script defer ...>`를 사용하거나 `DOMContentLoaded` 안에서 요소를 찾고, `console.log(el)`로 `null` 여부를 즉시 확인하세요.",
      "비동기 통신(`fetch`) 후 화면이 안 바뀐다면 `await res.json()` 누락 여부와 `try/catch` 에러 로그를 함께 점검하세요.",
    ],
    quickCommand: "document.querySelector('#submit-btn')?.addEventListener('click', handleClick);",
    mentorName: "마르카 (Marka)",
    mentorNote: "DOM이 안 잡힐 때는 선택자 문법과 스크립트 실행 시점(`defer`) 두 가지를 가장 먼저 점검합니다.",
  },
  {
    id: "hyperia-semantic-responsive",
    realm: "hyperia",
    badge: "반응형 · 모바일 뷰포트",
    title: "모바일 화면에서 가로 스크롤이 생기거나 글자가 너무 작을 때",
    question: "PC에서는 괜찮은데 390px 모바일 화면에서 레이아웃이 옆으로 삐져나가요.",
    symptomTags: ["design"],
    keywords: ["html", "css", "responsive", "반응형", "viewport", "모바일", "media", "overflow"],
    steps: [
      "HTML `<head>`에 `<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">`가 빠져 있으면 모바일이 PC 화면을 축소해 보여줍니다.",
      "고정 픽셀 너비(`width: 600px`)나 큰 이미지가 화면을 밀어내는지 확인하고, `max-width: 100%`와 `flex-wrap: wrap`을 적용하세요.",
      "모바일 우선(Mobile-First)으로 기본 1열을 잡은 뒤 `@media (min-width: 768px)`에서 다단 그리드로 확장하면 깨짐이 크게 줄어듭니다.",
    ],
    quickCommand: "img { max-width: 100%; height: auto; display: block; }",
    mentorName: "마르카 (Marka)",
    mentorNote: "가로 스크롤이 생길 때는 개발자 도구에서 고정 `width`를 가진 요소 하나만 찾아도 바로 해결됩니다.",
  },
] as const;

export function normalizeShelterRealm(
  raw: string | null | undefined
): ShelterRealmId {
  if (!raw) return "all";
  const value = raw.trim().toLowerCase();
  if (value === "all") return "all";
  if (
    value === "nearfield" ||
    value === "outskirts" ||
    value === "practice" ||
    value === "earth" ||
    value === "plaza" ||
    value === "beacon"
  ) {
    return "nearfield";
  }
  if (value === "ping9" || value === "network" || value === "antarctica") {
    return "ping9";
  }
  if (value === "linux" || value === "shellia" || value === "terminal") {
    return "linux";
  }
  if (value === "sw" || value === "sweng" || value === "blueprint") {
    return "sw";
  }
  if (value === "data" || value === "metrica" || value === "analytics") {
    return "data";
  }
  if (value === "docker" || value === "container" || value === "freeport") {
    return "docker";
  }
  if (value === "git" || value === "arctic" || value === "pully") {
    return "git";
  }
  if (value === "python" || value === "pythonia" || value === "pyodide") {
    return "python";
  }
  if (value === "ml" || value === "gradient" || value === "machine-learning") {
    return "ml";
  }
  if (
    value === "hyperia" ||
    value === "web" ||
    value === "frontend" ||
    value === "html"
  ) {
    return "hyperia";
  }
  return "all";
}

export function getShelterRealmMeta(
  realm: ShelterRealmId
): ShelterRealmMeta | null {
  if (realm === "all") return null;
  return SHELTER_REALMS.find((item) => item.id === realm) ?? null;
}

export function filterShelterHints(options: {
  realm?: ShelterRealmId;
  symptom?: string | null;
  query?: string | null;
}): ShelterHintCard[] {
  const realm = options.realm ?? "all";
  const symptom = options.symptom?.trim().toLowerCase() ?? "";
  const query = options.query?.trim().toLowerCase() ?? "";

  return SHELTER_HINTS.filter((card) => {
    if (realm !== "all" && card.realm !== realm) {
      return false;
    }
    if (symptom && !card.symptomTags.includes(symptom)) {
      return false;
    }
    if (!query) {
      return true;
    }
    const haystack = [
      card.title,
      card.badge,
      card.question,
      card.quickCommand ?? "",
      card.mentorName,
      card.mentorNote,
      ...card.keywords,
      ...card.steps,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(query);
  });
}

export function buildShelterSummonUrl(options: {
  from?: Exclude<ShelterRealmId, "all">;
  returnUrl?: string;
  topic?: string;
  portalOrigin?: string;
}): string {
  const base = (options.portalOrigin ?? "").replace(/\/+$/, "");
  const params = new URLSearchParams();
  if (options.from) params.set("from", options.from);
  if (options.returnUrl) params.set("return", options.returnUrl);
  if (options.topic) params.set("topic", options.topic);
  const qs = params.toString();
  return `${base}/shelter${qs ? `?${qs}` : ""}`;
}
