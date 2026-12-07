export type ShelterRealmId =
  | "all"
  | "nearfield"
  | "ping9"
  | "linux"
  | "sw"
  | "data";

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
    name: "근교 답사 (환성 외곽)",
    shortName: "근교 답사",
    terrain: "land",
    mentorName: "오리온",
    mentorRole: "컴파즈 쉘터 수석 안내관",
    accentColor: "#f0c97a",
    directUrl: "/expedition/nearfield",
    summary: "초보 탐험가가 첫 발을 떼는 아스트롤라베 환성 바깥 4곳의 도보 연습 코스",
  },
  {
    id: "ping9",
    name: "남극 Ping9 기지",
    shortName: "남극 Ping9",
    terrain: "sea",
    mentorName: "한결 & 핑구",
    mentorRole: "남극 기지 통신 지휘관",
    accentColor: "#7bd3f6",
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
    directUrl: "https://sw.compazplay.com",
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
    directUrl: "https://data.compazplay.com",
    summary: "정제·지표·통계·실험 설계로 근거 있는 결정을 내리는 데이터 분석 평원",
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
  // ── 1. 근교 답사 (nearfield) ─────────────────────────────────────────────
  {
    id: "nf-world-structure",
    realm: "nearfield",
    badge: "01 나침반 광장",
    title: "컴파즈 세계 · 환성 · 쉘터의 관계",
    question: "나침반 광장 오리엔테이션 퀴즈에서 명칭이 헷갈려요.",
    symptomTags: ["start"],
    keywords: ["컴파즈", "아스트롤라베", "환성", "쉘터", "퀴즈", "나침반"],
    steps: [
      "가장 바깥 큰 무대(세계 전체) → 중앙을 감싼 8방위 고리 성채 → 그 안쪽 안전 거점 순서로 떠올려 보세요.",
      "세계 이름은 '컴파즈', 중앙을 감싼 원형 성채는 '아스트롤라베 환성', 초보 탐험가가 쉬고 힌트를 얻는 거점은 '컴파즈 쉘터'입니다.",
      "지형에 따라 육상 대륙은 도보·내륙 답사로, 원거리 군도·극지 기지는 출항·상륙으로 이어집니다.",
    ],
    mentorName: "오리온",
    mentorNote: "지도에서 방향을 잃으면 언제든 중앙의 컴파즈 쉘터로 소환해 숨을 고르면 됩니다.",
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
] as const;

export function normalizeShelterRealm(
  raw: string | null | undefined
): ShelterRealmId {
  if (!raw) return "all";
  const value = raw.trim().toLowerCase();
  if (value === "all") return "all";
  if (value === "nearfield" || value === "outskirts" || value === "practice") {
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
