"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Check,
  Compass,
  Copy,
  Eye,
  EyeOff,
  Footprints,
  KeyRound,
  LampDesk,
  Map,
  RotateCcw,
  Search,
  Sparkles,
  Terminal,
} from "lucide-react";
import { CompassLogo } from "@/components/compass-logo";
import type { RealmUnitRow } from "@/lib/realm-control";
import {
  SHELTER_HINTS,
  SHELTER_REALMS,
  SHELTER_SYMPTOMS,
  type ShelterHintCard,
  type ShelterRealmId,
  type ShelterRealmMeta,
} from "@/lib/shelter-hints";

type ExtendedShelterRealmId =
  | ShelterRealmId
  | "docker"
  | "git"
  | "python"
  | "ml"
  | "hyperia";

interface ExtendedShelterRealmMeta extends Omit<ShelterRealmMeta, "id"> {
  id: Exclude<ExtendedShelterRealmId, "all">;
}

interface ExtendedShelterHintCard extends Omit<ShelterHintCard, "realm"> {
  realm: Exclude<ExtendedShelterRealmId, "all">;
}

const EXTRA_SHELTER_REALMS: readonly ExtendedShelterRealmMeta[] = [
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

const ALL_SHELTER_REALMS: readonly ExtendedShelterRealmMeta[] = [
  ...SHELTER_REALMS.map((realm): ExtendedShelterRealmMeta =>
    realm.id === "nearfield"
      ? {
          ...realm,
          name: "지구 탐사 (공통 기초)",
          shortName: "지구 탐사",
          mentorRole: "쉘터 수석 안내관",
          summary: "초보 탐험가가 첫 발을 떼는 지구 공통 기초 6개 도보 탐사 코스",
        }
      : realm,
  ),
  ...EXTRA_SHELTER_REALMS,
];

const EXTRA_SHELTER_HINTS: readonly ExtendedShelterHintCard[] = [
  // ── 컨테이너 자유항 (docker) ─────────────────────────────────────────────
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
    badge: "로그 · 볼륨 · Compose",
    title: "컨테이너가 바로 종료되거나 재시작 시 데이터가 사라질 때",
    question: "실행하자마자 `Exited` 상태가 되거나 저장한 파일이 날아가요.",
    symptomTags: ["command", "design"],
    keywords: ["docker", "logs", "volume", "-v", "compose", "exited", "dockerfile", "레이어"],
    steps: [
      "컨테이너는 메인 프로세스(PID 1)가 끝나면 즉시 종료되며, 내부 파일시스템은 삭제 시 함께 사라집니다.",
      "종료 원인은 `docker ps -a`로 ID를 찾은 뒤 `docker logs <컨테이너ID>`로 표준 에러를 읽으면 바로 드러납니다.",
      "DB·업로드 파일처럼 유지할 데이터는 반드시 `-v <호스트경로>:<컨테이너경로>`(또는 Named Volume)로 마운트하세요.",
    ],
    quickCommand: "docker ps -a  →  docker logs <컨테이너ID>",
    mentorName: "헬름 & 포트",
    mentorNote: "컨테이너는 언제든 갈아끼우는 선박이고, 데이터는 육지 창고(Volume)에 보관한다고 기억하세요.",
  },

  // ── 북극 Git 보관소 (git) ────────────────────────────────────────────────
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
    keywords: ["git", "branch", "merge", "conflict", "충돌", "switch", "restore", "reset"],
    steps: [
      "충돌은 오류가 아니라 '두 브랜치가 같은 줄을 다르게 고쳤으니 사람이 최종안을 골라달라'는 안내입니다.",
      "`<<<<<<< HEAD`와 `=======` 사이가 현재 브랜치 내용, `=======`와 `>>>>>>>` 사이가 가져온 브랜치 내용입니다.",
      "원하는 코드만 남기고 세 표시줄을 모두 지운 뒤, `git add <충돌파일>` → `git commit`으로 병합을 마무리하세요.",
    ],
    quickCommand: "git switch -c feat/lab  →  git merge main",
    mentorName: "풀리 (Pully)",
    mentorNote: "충돌 표시(`<<<`, `===`, `>>>`)를 하나라도 남기면 문법 오류가 나니 꼭 전부 지워주세요.",
  },

  // ── 피토니아 공방 (python) ───────────────────────────────────────────────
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

  // ── 그라디엔트 고원 (ml) ─────────────────────────────────────────────────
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

  // ── 히페리아 대륙 (hyperia) ──────────────────────────────────────────────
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
];

const ALL_SHELTER_HINTS: readonly ExtendedShelterHintCard[] = [
  ...SHELTER_HINTS,
  ...EXTRA_SHELTER_HINTS,
];

function normalizeExtendedShelterRealm(raw: string | null | undefined): ExtendedShelterRealmId | null {
  const value = (raw ?? "").trim().toLowerCase();
  if (!value) return null;
  if (value === "all") return "all";
  if (value === "nearfield" || value === "earth" || value === "plaza" || value === "beacon") {
    return "nearfield";
  }
  if (value === "ping9" || value === "network" || value === "antarctica") return "ping9";
  if (value === "linux" || value === "shellia" || value === "terminal") return "linux";
  if (value === "sw" || value === "sweng" || value === "blueprint") return "sw";
  if (value === "data" || value === "metrica" || value === "analytics") return "data";
  if (value === "docker" || value === "container" || value === "freeport") return "docker";
  if (value === "git" || value === "arctic" || value === "pully") return "git";
  if (value === "python" || value === "pythonia" || value === "pyodide") return "python";
  if (value === "ml" || value === "gradient" || value === "machine-learning") return "ml";
  if (value === "hyperia" || value === "web" || value === "frontend" || value === "html") {
    return "hyperia";
  }
  return null;
}

function inferRealmFromReturnUrl(returnUrl: string | null): ExtendedShelterRealmId | null {
  if (!returnUrl) return null;
  const path = returnUrl.trim().toLowerCase();
  if (path.startsWith("/docker")) return "docker";
  if (path.startsWith("/git")) return "git";
  if (path.startsWith("/python")) return "python";
  if (path.startsWith("/ml")) return "ml";
  if (path.startsWith("/hyperia")) return "hyperia";
  if (path.startsWith("/sw")) return "sw";
  if (path.startsWith("/data")) return "data";
  if (path.startsWith("/expedition/nearfield")) return "nearfield";
  return null;
}

function getExtendedRealmMeta(realm: ExtendedShelterRealmId): ExtendedShelterRealmMeta | null {
  if (realm === "all") return null;
  return ALL_SHELTER_REALMS.find((item) => item.id === realm) ?? null;
}

function filterExtendedShelterHints(options: {
  realm: ExtendedShelterRealmId;
  symptom: string | null;
  query: string;
}): ExtendedShelterHintCard[] {
  const symptom = options.symptom?.trim().toLowerCase() ?? "";
  const query = options.query.trim().toLowerCase();

  return ALL_SHELTER_HINTS.filter((card) => {
    if (options.realm !== "all" && card.realm !== options.realm) {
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

interface CompazShelterClientProps {
  userEmail: string;
  initialRealm: ShelterRealmId;
  summonedFromRealm: ShelterRealmId;
  initialQuery: string;
  returnUrl: string | null;
  customUnits?: readonly RealmUnitRow[];
}

const STEP_LABELS = [
  { level: 1, title: "1단계 · 방향 잡기", tone: "text-[#f0c97a] border-[#d4a657]/45 bg-[#d4a657]/14" },
  { level: 2, title: "2단계 · 핵심 원리", tone: "text-[#7ee3ca] border-[#48a894]/45 bg-[#48a894]/14" },
  { level: 3, title: "3단계 · 결정적 실마리", tone: "text-[#f5c27a] border-[#e29d47]/45 bg-[#e29d47]/16" },
] as const;

export function CompazShelterClient({
  userEmail,
  initialRealm,
  summonedFromRealm,
  initialQuery,
  returnUrl,
  customUnits = [],
}: CompazShelterClientProps) {
  const inferredFromReturn =
    initialRealm === "all" ? inferRealmFromReturnUrl(returnUrl) : null;
  const resolvedInitialRealm: ExtendedShelterRealmId =
    inferredFromReturn ?? initialRealm;

  const [selectedRealm, setSelectedRealm] =
    useState<ExtendedShelterRealmId>(resolvedInitialRealm);
  const [detectedSummonRealm, setDetectedSummonRealm] =
    useState<ExtendedShelterRealmId>(
      summonedFromRealm === "all" && inferredFromReturn
        ? inferredFromReturn
        : summonedFromRealm,
    );
  const [selectedSymptom, setSelectedSymptom] = useState<string>("");
  const [query, setQuery] = useState<string>(initialQuery);
  const [revealedLevels, setRevealedLevels] = useState<Record<string, number>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const rawFrom = new URLSearchParams(window.location.search).get("from");
    const parsedFrom = normalizeExtendedShelterRealm(rawFrom);
    if (parsedFrom && parsedFrom !== "all") {
      setSelectedRealm(parsedFrom);
      setDetectedSummonRealm(parsedFrom);
    }
  }, []);

  const summonedMeta = getExtendedRealmMeta(detectedSummonRealm);
  const activeRealmMeta = getExtendedRealmMeta(selectedRealm);

  const filteredHints = useMemo(
    () =>
      filterExtendedShelterHints({
        realm: selectedRealm,
        symptom: selectedSymptom || null,
        query,
      }),
    [selectedRealm, selectedSymptom, query],
  );

  const adminGuides = useMemo(() => {
    return customUnits
      .filter((u) => u.unit_type === "guide" && (u.effective_visible ?? u.is_visible))
      .sort((a, b) => a.sort_order - b.sort_order);
  }, [customUnits]);

  const realmCounts = useMemo(() => {
    const map: Record<ExtendedShelterRealmId, number> = {
      all: ALL_SHELTER_HINTS.length,
      nearfield: 0,
      ping9: 0,
      linux: 0,
      sw: 0,
      data: 0,
      docker: 0,
      git: 0,
      python: 0,
      ml: 0,
      hyperia: 0,
    };
    for (const card of ALL_SHELTER_HINTS) {
      map[card.realm] += 1;
    }
    return map;
  }, []);

  function getCardRevealLevel(cardId: string): number {
    return revealedLevels[cardId] ?? 1;
  }

  function revealNextStep(cardId: string) {
    setRevealedLevels((prev) => {
      const current = prev[cardId] ?? 1;
      return { ...prev, [cardId]: Math.min(3, current + 1) };
    });
  }

  function toggleAllSteps(cardId: string) {
    setRevealedLevels((prev) => {
      const current = prev[cardId] ?? 1;
      return { ...prev, [cardId]: current >= 3 ? 1 : 3 };
    });
  }

  async function handleCopyCommand(card: ExtendedShelterHintCard) {
    if (!card.quickCommand) return;
    try {
      await navigator.clipboard.writeText(card.quickCommand);
      setCopiedId(card.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === card.id ? null : prev));
      }, 1800);
    } catch {
      // Clipboard API unavailable in restricted context
    }
  }

  function handleReturnToExpedition() {
    if (!returnUrl) return;
    // 다른 대륙 탭에서 소환(새 탭)된 경우, 기존 탐험 탭의 실습 상태를 유지한 채 돌아가기 위해 창 닫기 시도 후 폴백 이동
    if (typeof window !== "undefined" && window.opener && !window.opener.closed) {
      try {
        window.opener.focus();
        window.close();
        return;
      } catch {
        // Cross-origin opener focus/close blocked — fall back to direct navigation
      }
    }
    window.location.assign(returnUrl);
  }

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden bg-[#122021] text-[#f5efe3]">
      {/* Background Nautical Atlas Atmosphere (2D World Map Unified) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-30"
        style={{
          backgroundImage: "url('/images/portal-world-map-v2.webp')",
          backgroundSize: "cover",
          backgroundPosition: "center",
          filter: "saturate(0.9) brightness(0.75) blur(1px)",
        }}
      />
      <div
        aria-hidden="true"
        className="portal-slg-grid pointer-events-none fixed inset-0 z-0 opacity-75"
      />
      <div
        aria-hidden="true"
        className="portal-slg-vignette pointer-events-none fixed inset-0 z-0"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(circle at 50% 0%, rgba(212,166,87,0.14), transparent 48%), linear-gradient(180deg, rgba(16,25,26,0.72) 0%, rgba(16,13,10,0.88) 55%, rgba(13,10,8,0.95) 100%)",
        }}
      />

      {/* Top Navigation HUD (Unified with 2D World Map & Nearfield SLG HUD) */}
      <header className="sticky top-0 z-30 border-b border-[#d4a657]/40 bg-gradient-to-b from-[#110c08]/95 to-[#18120d]/88 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              href="/"
              title="컴파즈 세계 지도로 돌아가기"
              className="inline-flex items-center gap-2 rounded-full border border-[#d4a657]/45 bg-[#221a13]/90 py-0.5 pl-0.5 pr-3 transition hover:border-[#f0c97a]"
            >
              <CompassLogo className="h-8 w-8" />
              <span className="flex flex-col leading-tight">
                <span className="font-display text-[13px] font-bold text-[#f0c97a]">
                  쉘터
                </span>
                <span className="text-[10px] text-[#7ee3ca]">
                  성좌의 틈 · 3단계 힌트 서재
                </span>
              </span>
            </Link>

            <span className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-[#d4a657]/30 bg-[#1e1712]/85 px-2.5 py-1 font-mono text-[11px] text-[#e6dac3]">
              <Compass className="h-3.5 w-3.5 text-[#f0c97a]" />
              <span className="max-w-[180px] truncate">{userEmail}</span>
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {returnUrl && (
              <button
                type="button"
                onClick={handleReturnToExpedition}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#f0c97a] bg-gradient-to-b from-[#d4a657] to-[#8a5d22] px-3 py-1.5 text-xs font-bold text-[#140e08] shadow-[0_6px_20px_rgba(212,166,87,0.3)] transition hover:brightness-110 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>
                  {summonedMeta ? `${summonedMeta.shortName}로 복귀` : "탐험지로 복귀"}
                </span>
              </button>
            )}
            <Link
              href="/expedition/nearfield"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/40 bg-[#2a1f14]/85 px-2.5 py-1.5 text-xs font-semibold text-[#f5e3ba] transition hover:border-[#f0c97a] hover:bg-[#3a2a19]"
            >
              <Footprints className="h-3.5 w-3.5 text-[#f0c97a]" />
              <span>지구 탐사</span>
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#48a894]/55 bg-[#16342e]/90 px-2.5 py-1.5 text-xs font-bold text-[#7ee3ca] transition hover:border-[#7ee3ca] hover:bg-[#1c423a]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>세계 지도</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        {/* Summon Context Banner when invoked mid-expedition */}
        {summonedMeta && (
          <section className="relative flex flex-col gap-3 overflow-hidden rounded-xl border border-[#d4a657]/40 bg-gradient-to-br from-[#18120d]/94 via-[#140f0b]/92 to-[#101819]/90 p-4 shadow-[0_14px_36px_rgba(0,0,0,0.58)] backdrop-blur-md sm:flex-row sm:items-center sm:justify-between">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#f0c97a]/85 to-transparent"
            />
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#f0c97a]/50 bg-[#d4a657]/18 text-[#f0c97a]">
                <Sparkles className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] font-bold tracking-wider uppercase text-[#f0c97a]">
                  PORTAL SUMMON · 탐험 중 쉘터 소환됨
                </p>
                <h2 className="mt-0.5 font-display text-base font-bold text-[#f5efe3] sm:text-lg">
                  <span style={{ color: summonedMeta.accentColor }}>
                    {summonedMeta.name}
                  </span>
                  에서 힌트를 찾으러 오셨군요.
                </h2>
                <p className="mt-0.5 text-xs text-[#b8a58b]">
                  아래 단계별 힌트를 확인하고 준비되면 버튼 하나로 직전 탐험지로 돌아가실 수 있습니다.
                </p>
              </div>
            </div>

            {returnUrl && (
              <button
                type="button"
                onClick={handleReturnToExpedition}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[#f0c97a]/70 bg-[#d4a657]/20 px-4 py-2.5 text-xs font-bold text-[#f5efe3] transition hover:bg-[#d4a657]/35 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{summonedMeta.shortName}로 바로 복귀</span>
              </button>
            )}
          </section>
        )}

        {/* Sanctuary Hero + Orion Guide + Search */}
        <section className="relative grid gap-4 overflow-hidden rounded-xl border border-[#d4a657]/40 bg-gradient-to-br from-[#18120d]/94 via-[#140f0b]/92 to-[#101819]/90 p-5 shadow-[0_14px_36px_rgba(0,0,0,0.58)] backdrop-blur-md lg:grid-cols-[1.25fr_0.95fr]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#d4a657]/80 to-transparent"
          />
          <div className="flex flex-col justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#d4a657]/45 bg-[#d4a657]/14 px-2.5 py-0.5 text-[11px] font-bold text-[#f0c97a]">
                <LampDesk className="h-3.5 w-3.5" />
                <span>COMPAZ SHELTER · 성좌의 틈 관측 서재</span>
              </div>
              <h1 className="mt-2.5 font-display text-2xl font-bold tracking-tight text-[#f5efe3] sm:text-3xl">
                탐험 중 막혔을 때 소환하는{" "}
                <span className="text-[#f0c97a]">쉘터</span>
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#e6dac3]">
                정답을 바로 스포일러하지 않고{" "}
                <strong className="text-[#f5efe3]">1단계 방향 → 2단계 핵심 원리 → 3단계 결정적 실마리</strong>{" "}
                순서로 필요한 만큼만 힌트를 열어볼 수 있습니다.
              </p>
            </div>

            {/* Search Input */}
            <div className="space-y-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#b8a58b]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="막힌 명령어·증상 검색 (예: docker, git, python, flex, ping, DNS, chmod...)"
                  className="w-full rounded-xl border border-[#d4a657]/40 bg-[#0e0a07]/85 py-2.5 pl-10 pr-20 text-sm text-[#f5efe3] placeholder:text-[#8f7c64] focus:border-[#f0c97a] focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md border border-[#d4a657]/35 bg-[#221a13]/90 px-2 py-1 text-[11px] text-[#e6dac3] hover:border-[#f0c97a] hover:bg-[#2d2218] cursor-pointer"
                  >
                    지우기
                  </button>
                )}
              </div>

              {/* Symptom Quick Chips */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] font-semibold text-[#b8a58b]">
                  상황별 빠른 찾기:
                </span>
                {SHELTER_SYMPTOMS.map((chip) => {
                  const active = selectedSymptom === chip.id;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() =>
                        setSelectedSymptom((prev) => (prev === chip.id ? "" : chip.id))
                      }
                      title={chip.description}
                      className={
                        active
                          ? "rounded-full border border-[#f0c97a] bg-[#d4a657]/25 px-2.5 py-1 text-[11.5px] font-bold text-[#f5efe3] transition cursor-pointer"
                          : "rounded-full border border-[#d4a657]/30 bg-[#1b140e]/85 px-2.5 py-1 text-[11.5px] font-medium text-[#e6dac3] transition hover:border-[#d4a657]/60 hover:bg-[#261c13] cursor-pointer"
                      }
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Orion Chief Guide Card */}
          <div className="relative flex items-end gap-3 overflow-hidden rounded-xl border border-[#d4a657]/40 bg-gradient-to-br from-[#211811]/95 via-[#17110c]/94 to-[#101819]/92 p-4 shadow-[inset_0_1px_0_rgba(240,201,122,0.12)]">
            <img
              src="/images/guide-orion.png"
              alt="오리온 쉘터 수석 안내관"
              className="h-36 w-28 shrink-0 object-contain object-bottom drop-shadow-[0_12px_24px_rgba(0,0,0,0.78)] sm:h-40 sm:w-32"
              style={{
                WebkitMaskImage: "linear-gradient(to bottom, #000 84%, transparent 100%)",
                maskImage: "linear-gradient(to bottom, #000 84%, transparent 100%)",
              }}
            />
            <div className="flex flex-col justify-between gap-2 pb-1">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="rounded border border-[#d4a657]/35 bg-[#d4a657]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#f0c97a]">
                    수석 안내관
                  </span>
                  <strong className="font-display text-sm text-[#f5efe3]">
                    오리온 (Orion)
                  </strong>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#e6dac3]">
                  {activeRealmMeta
                    ? `“${activeRealmMeta.name}에서 잠시 숨을 고르러 오셨군요. ${activeRealmMeta.mentorName} 교관이 남겨둔 힌트 두루마리를 단계별로 펼쳐 보세요.”`
                    : "“탐험 중 막히는 것은 자연스러운 일입니다. 쉘터에서 방향 힌트 하나만 얻어 다시 현장으로 돌아가면 실력이 가장 빠르게 자랍니다.”"}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                <span className="rounded-md border border-[#d4a657]/35 bg-[#0e0a07]/70 px-2 py-0.5 text-[10.5px] tabular-nums text-[#e6dac3]">
                  총 {ALL_SHELTER_HINTS.length}개 현장 힌트
                </span>
                <span className="rounded-md border border-[#48a894]/45 bg-[#16342e]/85 px-2 py-0.5 text-[10.5px] text-[#7ee3ca]">
                  3단계 스포일러 보호
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Realm Selector Tabs */}
        <section aria-label="대륙별 힌트 서가 선택" className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedRealm("all")}
            className={
              selectedRealm === "all"
                ? "inline-flex items-center gap-2 rounded-xl border border-[#f0c97a] bg-[#d4a657]/25 px-3.5 py-2 text-xs font-bold text-[#f5efe3] shadow-sm transition cursor-pointer"
                : "inline-flex items-center gap-2 rounded-xl border border-[#d4a657]/35 bg-[#16110d]/90 px-3.5 py-2 text-xs font-semibold text-[#e6dac3] transition hover:border-[#f0c97a]/65 hover:text-[#f5efe3] cursor-pointer"
            }
          >
            <span>전체 서가</span>
            <span className="rounded-full bg-[#0e0a07]/75 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[#f0c97a]">
              {realmCounts.all}
            </span>
          </button>

          {ALL_SHELTER_REALMS.map((realm) => {
            const active = selectedRealm === realm.id;
            return (
              <button
                key={realm.id}
                type="button"
                onClick={() => setSelectedRealm(realm.id)}
                className={
                  active
                    ? "inline-flex items-center gap-2 rounded-xl border border-[#f0c97a] bg-[#d4a657]/25 px-3.5 py-2 text-xs font-bold text-[#f5efe3] shadow-sm transition cursor-pointer"
                    : "inline-flex items-center gap-2 rounded-xl border border-[#d4a657]/35 bg-[#16110d]/90 px-3.5 py-2 text-xs font-semibold text-[#e6dac3] transition hover:border-[#f0c97a]/65 hover:text-[#f5efe3] cursor-pointer"
                }
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: realm.accentColor }}
                />
                <span>{realm.shortName}</span>
                <span className="rounded-full bg-[#0e0a07]/75 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[#e6dac3]">
                  {realmCounts[realm.id]}
                </span>
              </button>
            );
          })}
        </section>

        {/* Active Realm Header Bar */}
        {activeRealmMeta && (
          <div className="relative flex flex-col gap-2 overflow-hidden rounded-xl border border-[#d4a657]/40 bg-gradient-to-br from-[#18120d]/94 via-[#140f0b]/92 to-[#101819]/90 px-4 py-3 shadow-[0_14px_36px_rgba(0,0,0,0.48)] backdrop-blur-md sm:flex-row sm:items-center sm:justify-between">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#d4a657]/75 to-transparent"
            />
            <div className="flex items-center gap-2.5">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: activeRealmMeta.accentColor }}
              />
              <div>
                <strong className="text-sm text-[#f5efe3]">
                  {activeRealmMeta.name}
                </strong>
                <span className="ml-2 text-xs text-[#b8a58b]">
                  {activeRealmMeta.summary}
                </span>
              </div>
            </div>
            {activeRealmMeta.directUrl.startsWith("/") ? (
              <Link
                href={activeRealmMeta.directUrl}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#d4a657]/45 bg-[#d4a657]/15 px-3 py-1.5 text-xs font-bold text-[#f0c97a] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/25"
              >
                <span>{activeRealmMeta.shortName} 바로가기</span>
              </Link>
            ) : (
              <a
                href={activeRealmMeta.directUrl}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#d4a657]/45 bg-[#d4a657]/15 px-3 py-1.5 text-xs font-bold text-[#f0c97a] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/25"
              >
                <span>{activeRealmMeta.shortName} 바로가기 ↗</span>
              </a>
            )}
          </div>
        )}

        {/* Hint Cards Grid */}
        {filteredHints.length === 0 ? (
          <div className="relative overflow-hidden rounded-xl border border-[#d4a657]/40 bg-gradient-to-br from-[#18120d]/94 via-[#140f0b]/92 to-[#101819]/90 p-10 text-center shadow-[0_14px_36px_rgba(0,0,0,0.58)] backdrop-blur-md">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#d4a657]/75 to-transparent"
            />
            <p className="font-display text-base font-bold text-[#f0c97a]">
              조건에 맞는 힌트 두루마리를 찾지 못했습니다.
            </p>
            <p className="mt-1.5 text-xs text-[#b8a58b]">
              검색어를 짧게 줄이거나 대륙 필터를 ‘전체 서가’로 넓혀서 다시 살펴보세요.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedRealm("all");
                setSelectedSymptom("");
                setQuery("");
              }}
              className="mt-4 rounded-lg border border-[#d4a657]/50 bg-[#d4a657]/18 px-3.5 py-2 text-xs font-bold text-[#f5efe3] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/30 cursor-pointer"
            >
              필터 초기화
            </button>
          </div>
        ) : (
          <section
            aria-label="단계별 힌트 두루마리"
            className="grid gap-4 md:grid-cols-2"
          >
            {filteredHints.map((card) => {
              const meta = getExtendedRealmMeta(card.realm);
              const level = getCardRevealLevel(card.id);
              const allOpen = level >= 3;

              return (
                <article
                  key={card.id}
                  className="relative flex flex-col justify-between gap-4 overflow-hidden rounded-xl border border-[#d4a657]/40 bg-gradient-to-br from-[#18120d]/94 via-[#140f0b]/92 to-[#101819]/90 p-5 shadow-[0_14px_36px_rgba(0,0,0,0.58)] backdrop-blur-md transition hover:border-[#f0c97a]/70"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#d4a657]/75 to-transparent"
                  />
                  <div className="space-y-3">
                    {/* Card Header */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {meta && (
                          <span
                            className="rounded-md border px-2 py-0.5 text-[10.5px] font-bold"
                            style={{
                              borderColor: `${meta.accentColor}55`,
                              backgroundColor: `${meta.accentColor}16`,
                              color: meta.accentColor,
                            }}
                          >
                            {meta.shortName}
                          </span>
                        )}
                        <span className="rounded-md border border-[#d4a657]/28 bg-[#221a13]/80 px-2 py-0.5 text-[10.5px] font-semibold text-[#e6dac3]">
                          {card.badge}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleAllSteps(card.id)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#d4a657]/30 bg-[#1e1712]/85 px-2 py-1 text-[10.5px] font-semibold text-[#e6dac3] transition hover:border-[#f0c97a] hover:text-[#f5efe3] cursor-pointer"
                      >
                        {allOpen ? (
                          <>
                            <EyeOff className="h-3 w-3" />
                            <span>접기</span>
                          </>
                        ) : (
                          <>
                            <Eye className="h-3 w-3" />
                            <span>전체 열기</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div>
                      <h3 className="font-display text-base font-bold leading-snug text-[#f5efe3]">
                        {card.title}
                      </h3>
                      <p className="mt-1 text-xs text-[#b8a58b]">
                        Q. {card.question}
                      </p>
                    </div>

                    {/* 3 Progressive Steps */}
                    <div className="space-y-2 pt-1">
                      {STEP_LABELS.map((stepMeta, idx) => {
                        const isRevealed = level >= stepMeta.level;
                        return (
                          <div
                            key={stepMeta.level}
                            className={
                              isRevealed
                                ? "rounded-xl border border-[#d4a657]/28 bg-[#0e0a07]/85 p-3"
                                : "rounded-xl border border-dashed border-[#d4a657]/22 bg-[#0e0a07]/45 px-3 py-2.5"
                            }
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10.5px] font-bold ${stepMeta.tone}`}
                              >
                                <KeyRound className="h-3 w-3" />
                                <span>{stepMeta.title}</span>
                              </span>
                              {!isRevealed && stepMeta.level === level + 1 && (
                                <button
                                  type="button"
                                  onClick={() => revealNextStep(card.id)}
                                  className="rounded-md border border-[#d4a657]/45 bg-[#d4a657]/18 px-2.5 py-0.5 text-[11px] font-bold text-[#f5efe3] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/32 cursor-pointer"
                                >
                                  힌트 열기
                                </button>
                              )}
                            </div>

                            {isRevealed ? (
                              <p className="mt-2 text-xs leading-relaxed text-[#e6dac3]">
                                {card.steps[idx]}
                              </p>
                            ) : (
                              <p className="mt-1.5 text-[11px] text-[#8d7a63]">
                                {stepMeta.level === level + 1
                                  ? "필요할 때 버튼을 눌러 다음 단계 실마리를 확인해 보세요."
                                  : "이전 단계 힌트를 먼저 확인하면 열 수 있습니다."}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Quick Command & Mentor Note when Step 3 unlocked */}
                    {level >= 3 && card.quickCommand && (
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-[#48a894]/45 bg-[#0e1f1c]/90 px-3 py-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Terminal className="h-3.5 w-3.5 shrink-0 text-[#7ee3ca]" />
                          <code className="truncate font-mono text-[11.5px] text-[#7ee3ca]">
                            {card.quickCommand}
                          </code>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopyCommand(card)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#48a894]/50 bg-[#16342e]/90 px-2 py-1 text-[10.5px] font-semibold text-[#7ee3ca] transition hover:border-[#7ee3ca] hover:bg-[#1c423a] cursor-pointer"
                        >
                          {copiedId === card.id ? (
                            <>
                              <Check className="h-3 w-3" />
                              <span>복사됨</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              <span>복사</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Mentor Footnote */}
                  <div className="flex items-center justify-between gap-2 border-t border-[#d4a657]/22 pt-3 text-[11.5px]">
                    <p className="text-[#b8a58b]">
                      <strong className="text-[#f0c97a]">{card.mentorName}</strong>:{" "}
                      “{card.mentorNote}”
                    </p>
                    {level < 3 && (
                      <button
                        type="button"
                        onClick={() => revealNextStep(card.id)}
                        className="shrink-0 rounded-lg border border-[#d4a657]/45 bg-[#d4a657]/15 px-2.5 py-1 text-[11px] font-bold text-[#f0c97a] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/28 cursor-pointer"
                      >
                        {level + 1}단계 보기
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {/* Admin-Authored Shelter Hints & Guides (from portal_realm_units) */}
        {adminGuides.length > 0 && (
          <section
            aria-label="관리자 추가 힌트 및 안내"
            className="space-y-4 border-t border-[#d4a657]/30 pt-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#48a894]/55 bg-[#16342e]/90 text-[#7ee3ca]">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="font-display text-lg font-bold text-[#f5efe3]">
                    관리자 추가 힌트 · 안내
                  </h2>
                  <p className="text-xs text-[#b8a58b]">
                    운영진이 현재 학습 과정에 맞춰 등록한 보충 힌트와 참고 자료입니다.
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-[#48a894]/50 bg-[#16342e]/90 px-2.5 py-0.5 font-mono text-[11px] font-bold tabular-nums text-[#7ee3ca]">
                {adminGuides.length}건
              </span>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {adminGuides.map((unit) => {
                const payload = unit.payload ?? {};
                const bodyText =
                  typeof payload.body === "string" ? payload.body.trim() : "";
                const rawUrl =
                  typeof payload.resourceUrl === "string"
                    ? payload.resourceUrl.trim()
                    : "";
                const isSafeInternal =
                  rawUrl.startsWith("/") && !rawUrl.startsWith("//");
                const isSafeExternal = /^https?:\/\//i.test(rawUrl);
                const resourceLabel =
                  typeof payload.resourceLabel === "string" &&
                  payload.resourceLabel.trim()
                    ? payload.resourceLabel.trim()
                    : "참고 자료 열기";
                const rawSteps = Array.isArray(payload.steps)
                  ? payload.steps.map((s) => (typeof s === "string" ? s.trim() : ""))
                  : [];
                const hasSteps = rawSteps.some((s) => s.length > 0);
                const cardKey = `custom:${unit.unit_key}`;
                const level = getCardRevealLevel(cardKey);

                return (
                  <article
                    key={unit.unit_key}
                    className="relative flex flex-col justify-between gap-3 overflow-hidden rounded-xl border border-[#d4a657]/40 bg-gradient-to-br from-[#18120d]/94 via-[#140f0b]/92 to-[#101819]/90 p-5 shadow-[0_14px_36px_rgba(0,0,0,0.58)] backdrop-blur-md"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#7ee3ca]/75 to-transparent"
                    />
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <span className="inline-flex items-center gap-1 rounded-md border border-[#48a894]/50 bg-[#16342e]/85 px-2 py-0.5 text-[10.5px] font-bold text-[#7ee3ca]">
                          <BookOpen className="h-3 w-3" />
                          <span>추가 안내</span>
                        </span>
                        {hasSteps && (
                          <button
                            type="button"
                            onClick={() => toggleAllSteps(cardKey)}
                            className="inline-flex items-center gap-1 rounded-md border border-[#d4a657]/30 bg-[#1e1712]/85 px-2 py-0.5 text-[10.5px] font-semibold text-[#e6dac3] transition hover:border-[#f0c97a] hover:text-[#f5efe3] cursor-pointer"
                          >
                            {level >= 3 ? (
                              <>
                                <EyeOff className="h-3 w-3" />
                                <span>접기</span>
                              </>
                            ) : (
                              <>
                                <Eye className="h-3 w-3" />
                                <span>전체 열기</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>

                      <div>
                        <h3 className="font-display text-base font-bold leading-snug text-[#f5efe3]">
                          {unit.title}
                        </h3>
                        {unit.summary && (
                          <p className="mt-1 text-xs text-[#b8a58b]">{unit.summary}</p>
                        )}
                      </div>

                      {bodyText && (
                        <p className="whitespace-pre-line rounded-xl border border-[#d4a657]/25 bg-[#0e0a07]/85 p-3 text-xs leading-relaxed text-[#e6dac3]">
                          {bodyText}
                        </p>
                      )}

                      {hasSteps && (
                        <div className="space-y-2 pt-1">
                          {STEP_LABELS.map((stepMeta, idx) => {
                            const stepText = rawSteps[idx] ?? "";
                            if (!stepText) return null;
                            const isRevealed = level >= stepMeta.level;
                            return (
                              <div
                                key={stepMeta.level}
                                className={
                                  isRevealed
                                    ? "rounded-xl border border-[#d4a657]/28 bg-[#0e0a07]/85 p-3"
                                    : "rounded-xl border border-dashed border-[#d4a657]/22 bg-[#0e0a07]/45 px-3 py-2.5"
                                }
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10.5px] font-bold ${stepMeta.tone}`}
                                  >
                                    <KeyRound className="h-3 w-3" />
                                    <span>{stepMeta.title}</span>
                                  </span>
                                  {!isRevealed && stepMeta.level === level + 1 && (
                                    <button
                                      type="button"
                                      onClick={() => revealNextStep(cardKey)}
                                      className="rounded-md border border-[#d4a657]/45 bg-[#d4a657]/18 px-2.5 py-0.5 text-[11px] font-bold text-[#f5efe3] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/32 cursor-pointer"
                                    >
                                      힌트 열기
                                    </button>
                                  )}
                                </div>
                                {isRevealed ? (
                                  <p className="mt-2 text-xs leading-relaxed text-[#e6dac3]">
                                    {stepText}
                                  </p>
                                ) : (
                                  <p className="mt-1.5 text-[11px] text-[#8d7a63]">
                                    {stepMeta.level === level + 1
                                      ? "필요할 때 버튼을 눌러 다음 단계 실마리를 확인해 보세요."
                                      : "이전 단계 힌트를 먼저 확인하면 열 수 있습니다."}
                                  </p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {(isSafeInternal || isSafeExternal || (hasSteps && level < 3)) && (
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#d4a657]/22 pt-3">
                        {isSafeInternal ? (
                          <Link
                            href={rawUrl}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#48a894]/55 bg-[#16342e]/90 px-3 py-1.5 text-xs font-bold text-[#7ee3ca] transition hover:border-[#7ee3ca] hover:bg-[#1c423a]"
                          >
                            <span>{resourceLabel}</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
                        ) : isSafeExternal ? (
                          <a
                            href={rawUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-[#48a894]/55 bg-[#16342e]/90 px-3 py-1.5 text-xs font-bold text-[#7ee3ca] transition hover:border-[#7ee3ca] hover:bg-[#1c423a]"
                          >
                            <span>{resourceLabel}</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </a>
                        ) : (
                          <span />
                        )}

                        {hasSteps && level < 3 && (
                          <button
                            type="button"
                            onClick={() => revealNextStep(cardKey)}
                            className="shrink-0 rounded-lg border border-[#d4a657]/45 bg-[#d4a657]/15 px-2.5 py-1 text-[11px] font-bold text-[#f0c97a] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/28 cursor-pointer"
                          >
                            {level + 1}단계 보기
                          </button>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Basecamp Services Footer Cards */}
        <section
          aria-label="쉘터 정비 시설"
          className="grid gap-3 border-t border-[#d4a657]/30 pt-5 sm:grid-cols-3"
        >
          <Link
            href="/expedition/nearfield"
            className="group relative flex items-start gap-3 overflow-hidden rounded-xl border border-[#d4a657]/40 bg-gradient-to-br from-[#18120d]/94 via-[#140f0b]/92 to-[#101819]/90 p-4 shadow-[0_14px_36px_rgba(0,0,0,0.48)] backdrop-blur-md transition hover:border-[#f0c97a]/75"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#d4a657]/70 to-transparent"
            />
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#d4a657]/45 bg-[#d4a657]/16 text-[#f0c97a]">
              <Footprints className="h-4 w-4" />
            </span>
            <div>
              <strong className="text-sm text-[#f5efe3] group-hover:text-[#f0c97a]">
                1단계 지구 탐사
              </strong>
              <p className="mt-0.5 text-xs text-[#b8a58b]">
                지구 공통 기초 6개 거점을 걸으며 터미널·파이썬·SQL·설계 워밍업
              </p>
            </div>
          </Link>

          <Link
            href="/roadmap"
            className="group relative flex items-start gap-3 overflow-hidden rounded-xl border border-[#d4a657]/40 bg-gradient-to-br from-[#18120d]/94 via-[#140f0b]/92 to-[#101819]/90 p-4 shadow-[0_14px_36px_rgba(0,0,0,0.48)] backdrop-blur-md transition hover:border-[#7ee3ca]/75"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#7ee3ca]/70 to-transparent"
            />
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#48a894]/50 bg-[#16342e]/85 text-[#7ee3ca]">
              <BookOpen className="h-4 w-4" />
            </span>
            <div>
              <strong className="text-sm text-[#f5efe3] group-hover:text-[#7ee3ca]">
                나의 서재 · 기록실
              </strong>
              <p className="mt-0.5 text-xs text-[#b8a58b]">
                내 탐험 레벨, 배정된 로드맵, 수료 인장 확인
              </p>
            </div>
          </Link>

          <Link
            href="/"
            className="group relative flex items-start gap-3 overflow-hidden rounded-xl border border-[#d4a657]/40 bg-gradient-to-br from-[#18120d]/94 via-[#140f0b]/92 to-[#101819]/90 p-4 shadow-[0_14px_36px_rgba(0,0,0,0.48)] backdrop-blur-md transition hover:border-[#f0c97a]/75"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#d4a657]/70 to-transparent"
            />
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#d4a657]/45 bg-[#221a13]/90 text-[#f0c97a]">
              <Map className="h-4 w-4" />
            </span>
            <div>
              <strong className="text-sm text-[#f5efe3] group-hover:text-[#f0c97a]">
                컴파즈 대륙 지도실
              </strong>
              <p className="mt-0.5 text-xs text-[#b8a58b]">
                아스트롤라베 환성과 9대 육상·해상 원정지 전체 보기
              </p>
            </div>
          </Link>
        </section>
      </main>
    </div>
  );
}
