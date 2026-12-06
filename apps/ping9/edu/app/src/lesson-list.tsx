// 커리큘럼 목록 — 단원 탭으로 나눈 레슨 카드. 진도(통과 배지·단원 진행률)를 보여 준다 (E3.3, E6.14)
// 탭은 전체 + N1–N12 전부다. 레슨이 없는 단원은 탭을 흐리게 하고 패널에 "준비 중"을 띄운다.

import { listLessonClasses, listTeachingClasses, setLessonClass, type EduClass, type LessonClassRow } from "./classes";
import type { EduSession } from "./auth";
import type { Lesson } from "@ping9/edu-core";
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import walkA from "@ping9/editor/assets/penguin/walk-a-blue.png";
import walkB from "@ping9/editor/assets/penguin/walk-b-blue.png";
import { TopologyThumb } from "./topology-thumb";

const TopologyThumb3D = lazy(() => import("./topology-thumb-3d").then((module) => ({ default: module.TopologyThumb3D })));

export const LEVEL_LABELS: Record<string, string> = {
  beginner: "초급",
  intermediate: "중급",
  advanced: "고급",
  expert: "심화",
};

/** 단원 id → 보이는 이름. 커리큘럼은 dev-plan의 N1–N12다 */
export const UNIT_TITLES: Record<string, string> = {
  "n1-basics": "N1 네트워크 기초",
  "n2-arp": "N2 ARP와 MAC 주소",
  "n3-vlan": "N3 스위치와 VLAN",
  "n4-l3switch": "N4 L3 스위치",
  "n5-subnet": "N5 IP 주소와 서브넷",
  "n6-routing": "N6 라우팅 기초",
  "n7-rip": "N7 동적 라우팅",
  "n8-services": "N8 네트워크 서비스",
  "n9-lb": "N9 로드밸런싱",
  "n10-nat": "N10 NAT",
  "n11-firewall": "N11 방화벽",
  "n12-vpn": "N12 VPN",
  // 네트워크 계층 트랙 — 별도 메뉴(계층 공부)로 보인다 (E6.61)
  "os-layers": "L1 왜 계층인가",
  "os-physical": "L2 물리 계층",
  "os-datalink": "L3 데이터링크 계층",
  "os-network": "L4 네트워크 계층",
  "os-transport": "L5 전송 계층",
  "os-upper": "L6 세션·표현·응용",
  "os-encap": "L7 캡슐화 여행",
  // 응용 프로토콜 트랙 — 단원 탭에 안 뜨고 프로토콜 태그로만 묶인다 (E6.70)
  "p1-app": "P1 응용 프로토콜",
};

/** 계층 트랙 레슨에 달린 태그 — 문제 검색의 그룹·칩이 이 값을 기준으로 가른다 (E6.65) */
export const LAYER_TAG = "네트워크 모델";

/** Cisco IOS CLI로 설정하는 레슨에 달린 태그 — Cisco 트랙·문제 검색 그룹이 이 값으로 묶는다.
 *  프로토콜 트랙엔 넣지 않는다 — 심화 단원이 protoLessons 필터로 빠져 반쪽짜리 모음이 되므로 (E6.112) */
export const CISCO_TAG = "Cisco";

/** 계층 트랙의 단원 순서 — 모험 지도(UNIT_ORDER)에는 넣지 않고 별도 섹션에서 쓴다 */
export const LAYER_ORDER = ["os-layers", "os-physical", "os-datalink", "os-network", "os-transport", "os-upper", "os-encap"];

/** IP 주소 과정의 레슨 순서 — 단원이 아니라 레슨 id 기준의 별도 묶음.
 *  같은 레슨이 일반 트랙에도 그대로 남아 있다 (E6.73, E6.76) */
export const IP_ORDER = ["n1-classful-masks", "n5-subnet-split", "n5-subnet-quad", "n5-vlsm-lans", "n5-supernet-summary", "q1-ipclass-basics", "q1-ipclass-advanced"];

/** 심화 과정의 단원 순서 — 일반 지도에도 남긴 채 별도 묶음으로도 보여 준다 (E6.71, E6.76) */
export const ADV_ORDER = ["n9-lb", "n11-firewall", "n12-vpn", "n10-nat"];

/** 단계별(난이도) 트랙의 레벨 순서 — 레슨의 level 값과 같아야 한다 (E6.91) */
export const LEVEL_ORDER = ["beginner", "intermediate", "advanced", "expert"];

/** 프로토콜 트랙의 그룹 순서 — 레슨의 tags 값과 같아야 한다 (E6.69) */
export const PROTOCOL_ORDER = ["ICMP", "ARP", "IP/서브넷", "VLAN", "라우팅", "RIP", "NAT", "DNS", "HTTP", "SSL/TLS", "FTP", "SSH", "DHCP", "로드밸런싱", "방화벽", "VPN·IPsec"];

/** 일반(N-) 트랙 단원 id 순서 — 탭 나열·모험 지도 기준. UNIT_TITLES엔 계층(os-*)·
 *  응용 프로토콜(p-*) 단원도 섞여 있으니 n-*만 남겨야 안 새어 나간다 (E6.68, E6.70) */
// 일반 트랙은 N1~N12 전부 — 심화·IP 주소 과정은 같은 레슨의 별도 묶음일 뿐 빼지 않는다 (E6.76)
export const UNIT_ORDER = Object.keys(UNIT_TITLES).filter((unit) => unit.startsWith("n"));

/** 학습 경로의 단원 나열 — 지도·이어서 학습·다음 레슨이 같은 순서를 쓴다 (E6.138) */
const PATH_UNIT_ORDER = [...UNIT_ORDER, ...LAYER_ORDER, "p1-app"];
const PATH_UNIT_RANK = new Map(PATH_UNIT_ORDER.map((unit, index) => [unit, index]));

/** 단계별 학습 경로 — 난이도(초→중→고→심) → 단원 → 순번.
 *  모험 지도의 노드 순서와 같고, "다음 레슨"·"이어서 학습"도 이 경로를 따라야
 *  초급 완주 뒤에 이미 푼 초급으로 되돌아가지 않는다 (E6.138) */
export function lessonPath(lessons: readonly Lesson[]): Lesson[] {
  return [...lessons].sort((a, b) =>
    LEVEL_ORDER.indexOf(a.level ?? "expert") - LEVEL_ORDER.indexOf(b.level ?? "expert")
    || (PATH_UNIT_RANK.get(a.unit) ?? 99) - (PATH_UNIT_RANK.get(b.unit) ?? 99)
    || a.order - b.order);
}

/** 지도 위의 깃발 — 출발·목표 표지 (E6.49). dir=-1이면 깃발이 왼쪽을 향한다 */
function FlagMark({ at, kind, label }: {
  readonly at: { readonly x: number; readonly y: number; readonly dir?: number };
  readonly kind: "start" | "goal" | "level";
  readonly label: string;
}) {
  const dir = at.dir ?? 1;
  return (
    <g className={`edu-flag ${kind}`} transform={`translate(${at.x} ${at.y - 14})`}>
      <g transform={`scale(${dir} 1)`}>
        <line className="pole" x1="0" y1="4" x2="0" y2="-26" />
        <path className="cloth" d="M0 -26 L15 -20.5 L0 -15 Z" />
      </g>
      <text className="tag" y="-33" textAnchor="middle">{label}</text>
    </g>
  );
}

/** 지도를 가로지르는 강 — 물결선이 흐르는 애니메이션 (E6.50) */
function River({ w, y }: { readonly w: number; readonly y: number }) {
  return (
    <g className="edu-river">
      <path className="water"
        d={`M -4 ${y - 15} Q ${w * 0.25} ${y - 30} ${w * 0.5} ${y - 15} T ${w + 4} ${y - 15} L ${w + 4} ${y + 15} Q ${w * 0.75} ${y + 30} ${w * 0.5} ${y + 15} T -4 ${y + 15} Z`} />
      <path className="flow" d={`M ${w * 0.1} ${y} Q ${w * 0.3} ${y - 8} ${w * 0.5} ${y} T ${w * 0.9} ${y}`} />
      <path className="flow b" d={`M ${w * 0.15} ${y + 7} Q ${w * 0.4} ${y + 1} ${w * 0.6} ${y + 7} T ${w * 0.95} ${y + 7}`} />
    </g>
  );
}

/** 강을 건너는 나무 아치교 — 길이 지나가는 자리에 놓인다 (E6.50) */
function Bridge({ x, y }: { readonly x: number; readonly y: number }) {
  // 아치형 데크·난간 곡선 위의 정확한 y를 구해 기둥을 두 곡선 사이에 세운다
  const arcY = (px: number, endY: number, ctrlY: number) => {
    const t = (px + 44) / 88;
    return endY * ((1 - t) ** 2 + t ** 2) + 2 * ctrlY * t * (1 - t);
  };
  return (
    <g className="edu-bridge" transform={`translate(${x} ${y})`}>
      <path className="deck" d="M -44 12 Q 0 -18 44 12" />
      <path className="rail" d="M -44 4 Q 0 -26 44 4" />
      {[-32, -16, 0, 16, 32].map((px) => (
        <line key={px} className="post" x1={px} y1={arcY(px, 12, -18)} x2={px} y2={arcY(px, 4, -26)} />
      ))}
    </g>
  );
}

/** 지도 가장자리의 지형 — 빙산·이글루·눈 언덕·백곰 (E6.50, 북극 컨셉 E6.51) */
function MapDeco({ kind, x, y }: { readonly kind: "iceberg" | "igloo" | "hill" | "bear"; readonly x: number; readonly y: number }) {
  return (
    <g className={`edu-deco ${kind}`} transform={`translate(${x} ${y})`}>
      {kind === "iceberg" && (
        <>
          <path className="ice" d="M -36 6 L -20 -26 L -8 -12 L 6 -38 L 20 -16 L 34 6 Z" />
          <path className="facet" d="M -20 -26 L -12 -8 L -8 -12 Z" />
          <path className="facet" d="M 6 -38 L 12 -18 L 20 -16 Z" />
          <path className="facet" d="M 6 -38 L 0 -22 L -8 -12 L 6 -20 Z" opacity=".55" />
        </>
      )}
      {kind === "igloo" && (
        <>
          <path className="dome" d="M -26 6 A 26 22 0 0 1 26 6 Z" />
          <path className="brick" d="M -25 -3 Q 0 -8 25 -3" />
          <path className="brick" d="M -17 -12 Q 0 -16 17 -12" />
          <path className="brick" d="M 0 -22 V -16 M -12 -3 V -8 M 12 -3 V -8 M -21 1 V -3 M 21 1 V -3" />
          <path className="door" d="M -11 6 A 11 10 0 0 1 11 6 Z" />
        </>
      )}
      {kind === "hill" && <path className="mound" d="M -30 6 Q 0 -16 30 6 Z" />}
      {kind === "bear" && (
        <>
          <rect className="fur" x="-17" y="-8" width="6" height="10" rx="3" />
          <rect className="fur" x="1" y="-8" width="6" height="10" rx="3" />
          <ellipse className="fur" cx="-5" cy="-15" rx="18" ry="11" />
          <circle className="fur" cx="13" cy="-24" r="8.5" />
          <ellipse className="fur" cx="21" cy="-20" rx="4.5" ry="3.2" />
          <circle className="fur" cx="-25" cy="-17" r="3.6" />
          <circle className="fur" cx="8" cy="-31" r="3" />
          <circle className="fur" cx="17" cy="-32" r="3" />
          <circle className="eye" cx="14.5" cy="-26" r="1.4" />
          <circle className="nose" cx="25" cy="-20" r="1.8" />
        </>
      )}
    </g>
  );
}

/** 느리게 떠다니는 구름 (E6.50) */
function Cloud({ x, y, slow }: { readonly x: number; readonly y: number; readonly slow?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={`edu-cloud${slow ? " slow" : ""}`}>
        <ellipse cx="0" cy="0" rx="15" ry="7" />
        <ellipse cx="11" cy="-5" rx="10" ry="6" />
        <ellipse cx="-11" cy="-4" rx="9" ry="5" />
      </g>
    </g>
  );
}

export function LessonCard({ lesson, done, onPick }: {
  readonly lesson: Lesson;
  readonly done: boolean;
  readonly onPick: (lesson: Lesson) => void;
}) {
  return (
    <button className={`edu-card${done ? " done" : ""}`} onClick={() => onPick(lesson)} type="button">
      <Suspense fallback={<TopologyThumb document={lesson.startDocument} />}>
        <TopologyThumb3D document={lesson.startDocument} />
      </Suspense>
      <b>{lesson.title}{done && <i className="edu-done">완료</i>}</b>
      <span>{lesson.summary}</span>
      <span>
        {lesson.tags?.map((tag) => <i key={tag} className="edu-level lvl-tag">{tag}</i>)}
        {lesson.mode === "debug" && <i className="edu-level lvl-debug">오류 찾기</i>}
        {lesson.level !== undefined && <i className={`edu-level lvl-${lesson.level}`}>{LEVEL_LABELS[lesson.level] ?? lesson.level}</i>}
        {lesson.minutes !== undefined && `~${lesson.minutes}분 · `}
        {lesson.startDocument === undefined
          ? `문항 ${lesson.steps.filter((step) => step.quiz !== undefined).length}개`
          : `목표 ${lesson.checks!.length}개 · 단계 ${lesson.steps.length}개`}
      </span>
    </button>
  );
}

/** 교사의 "레슨이 표시될 반" 선택 제어 (E6.74) — 없으면 카드에 반 선택이 안 뜬다 */
export interface ClassCtl {
  readonly classes: readonly { readonly id: string; readonly name: string }[];
  readonly selectedOf: (lessonId: string) => ReadonlySet<string>;
  readonly onToggle: (lessonId: string, classId: string) => void;
  /** 테이블 없음·토글 실패 같은 안내 — 있으면 메뉴에 표시한다 */
  readonly note?: string;
}

/** 카드 아래 펼치는 반 체크박스 — 행이 없으면 전체 공개 */
function ClassPick({ lessonId, ctl }: { readonly lessonId: string; readonly ctl: ClassCtl }) {
  const sel = ctl.selectedOf(lessonId);
  return (
    <details className="edu-classpick">
      <summary>{sel.size === 0 ? "반: 전체 공개" : `반 ${sel.size}개에만`}</summary>
      <div className="edu-classpick-menu">
        {ctl.classes.map((cls) => (
          <button key={cls.id} type="button" className={`edu-pick edu-pick-chip${sel.has(cls.id) ? " on" : ""}`}
            onClick={() => ctl.onToggle(lessonId, cls.id)}>
            <i className="edu-pick-mark">{sel.has(cls.id) ? "✓" : "·"}</i>
            <span>{cls.name}</span>
          </button>
        ))}
        {ctl.classes.length === 0 && <i className="edu-note">맡은 반이 없어요</i>}
        {ctl.note !== undefined && <i className="edu-note edu-note-err">{ctl.note}</i>}
      </div>
    </details>
  );
}

export function LessonList({ lessons, passed, onPick, focusUnit, classCtl, defaultTrack }: {
  readonly lessons: readonly Lesson[];
  readonly passed: ReadonlyMap<string, string>;
  readonly onPick: (lesson: Lesson) => void;
  readonly defaultTrack?: "all" | "general" | "layers" | "protocols" | "advanced" | "ipaddr" | "levels" | "cisco" | "search";
  readonly classCtl?: ClassCtl;
  /** 외부에서 특정 단원 팝업을 여는 신호 — nonce가 바뀔 때마다 그 단원으로 스크롤 + 팝업 (E6.29) */
  readonly focusUnit?: { readonly unit: string; readonly nonce: number };
}) {
  // 최상단 트랙 탭 — 전체 / 단계별(난이도 모험 지도) / 네트워크 모델 / 프로토콜 / IP 주소 / 심화 (E6.101)
  const [track, setTrack] = useState<"all" | "general" | "layers" | "protocols" | "advanced" | "ipaddr" | "levels" | "cisco" | "search">(defaultTrack ?? "all");
  // 검색 트랙 — 교사 문제 검색(E6.64)을 레슨 목록에 병합 (E6.120): 제목·요약·단원·태그 대상 + 단계 필터
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState<string | undefined>(undefined);
  const [openUnit, setOpenUnit] = useState<string | null>(null);
  // 단계 노출 토글 — 꺼진 단계는 지도 노드·섹션에서 빠진다 (E6.104)
  const [levelOff, setLevelOff] = useState<ReadonlySet<string>>(new Set());
  const isLevelOn = (level: string) => !levelOff.has(level);
  const toggleLevel = (level: string) => setLevelOff((prev) => {
    const next = new Set(prev);
    if (next.has(level)) next.delete(level); else next.add(level);
    return next;
  });
  const flowRef = useRef<HTMLDivElement | null>(null);
  // 오솔길 경로 + 각 웨이포인트(단원 점)의 실제 좌표 (E6.50)
  const [trail, setTrail] = useState<{ readonly d: string; readonly w: number; readonly dots: readonly { x: number; y: number }[] } | null>(null);

  // 외부 포커스 요청 — 전체 탭으로 돌려 해당 단원 팝업을 열고 노드로 스크롤한다
  useEffect(() => {
    if (focusUnit === undefined) return;
    if (focusUnit.unit.startsWith("os-")) {
      setTrack("layers");
      return;
    }
    // 단원의 첫 미완료 레슨(없으면 첫 레슨) 노드로 스크롤 + 팝업
    const target = mapNodes.find((lesson) => lesson.unit === focusUnit.unit && !passed.has(lesson.id))
      ?? mapNodes.find((lesson) => lesson.unit === focusUnit.unit);
    if (target === undefined) return;
    setTrack("levels");
    setOpenUnit(target.id);
    requestAnimationFrame(() => {
      flowRef.current?.querySelector(`[data-node="${target.id}"]`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }, [focusUnit]);

  // 오솔길 로드맵 — 각 단원 점의 실제 위치를 재서, 점들을 직접 지나는 부드러운 스플라인으로 잇는다 (E6.26, E6.50)
  useLayoutEffect(() => {
    const box = flowRef.current;
    if (box === null || track !== "levels") {
      if (trail !== null) setTrail(null);
      return;
    }
    const update = () => {
      const rect = box.getBoundingClientRect();
      const dots = [...box.querySelectorAll<HTMLElement>(".edu-flow-dot")].map((dot) => {
        const r = dot.getBoundingClientRect();
        return { x: r.left - rect.left + r.width / 2, y: r.top - rect.top + r.height / 2 };
      });
      if (dots.length < 2) { setTrail(null); return; }
      // 웨이포인트를 지나는 오솔길 — 각 점에서 수평으로 들어가고 나가는 S자 곡선
      let d = `M ${dots[0]!.x} ${dots[0]!.y}`;
      for (let i = 1; i < dots.length; i++) {
        const a = dots[i - 1]!, b = dots[i]!;
        const dx = (b.x - a.x) * 0.5;
        d += ` C ${a.x + dx} ${a.y} ${b.x - dx} ${b.y} ${b.x} ${b.y}`;
      }
      setTrail({ d, w: rect.width, dots });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(box);
    for (const node of box.querySelectorAll(".edu-flow-node")) observer.observe(node);
    return () => observer.disconnect();
    // track  deps 「일반」 (E6.90)
  }, [track, lessons, passed]);

  // IP 주소 트랙은 단원이 아니라 IP_ORDER의 레슨 id 목록이 콘텐츠다.
  // "전체" 트랙은 모든 단원을 순서대로 나열한다 — N-·os-·p- 단원 전부 (E6.76)
  // 프로토콜 트랙은 심화 과정 레슨을 뺀다 — LB·방화벽·VPN·NAT은 심화 탭의 콘텐츠다 (E6.97)
  const protoLessons = lessons.filter((lesson) => !ADV_ORDER.includes(lesson.unit));
  const trackOrder = track === "all" ? PATH_UNIT_ORDER : track === "general" ? UNIT_ORDER : track === "layers" ? LAYER_ORDER : track === "advanced" ? ADV_ORDER
    : track === "protocols" ? PROTOCOL_ORDER.filter((tag) => protoLessons.some((lesson) => (lesson.tags ?? []).includes(tag)))
    : track === "levels" ? LEVEL_ORDER
    : track === "cisco" ? UNIT_ORDER.filter((unit) => lessons.some((lesson) => lesson.unit === unit && (lesson.tags ?? []).includes(CISCO_TAG))) : [];
  const ipLessons = IP_ORDER.map((id) => lessons.find((lesson) => lesson.id === id)).filter((lesson): lesson is Lesson => lesson !== undefined);
  // Cisco 트랙 — 태그로 모으되 단원 섹션은 유지한다. 심화 필터를 쓰지 않아 n10·n12까지 전부 나온다 (E6.112)
  const ciscoLessons = lessons.filter((lesson) => (lesson.tags ?? []).includes(CISCO_TAG));
  const advLessons = lessons.filter((lesson) => ADV_ORDER.includes(lesson.unit));
  // 검색 결과는 태그별 그룹 — 태그 없는 레슨은 "일반" (문제 검색과 같은 규칙, E6.65·E6.66)
  const query_ = query.trim().toLowerCase();
  const searchHits = (query_ === "" ? lessons : lessons.filter((lesson) =>
    [lesson.title, lesson.summary ?? "", UNIT_TITLES[lesson.unit] ?? lesson.unit, ...(lesson.tags ?? [])]
      .some((field) => field.toLowerCase().includes(query_))))
    .filter((lesson) => level === undefined || lesson.level === level);
  const searchTags = [...new Set(searchHits.flatMap((lesson) => lesson.tags ?? []))].sort();
  const searchGroups = [
    { title: "일반", hits: searchHits.filter((lesson) => (lesson.tags ?? []).length === 0) },
    ...searchTags.map((tag) => ({ title: tag, hits: searchHits.filter((lesson) => (lesson.tags ?? []).includes(tag)) })),
  ];
  // 프로토콜 트랙은 단원이 아니라 태그로 묶는다
  const groupLessons = (key: string): Lesson[] =>
    track === "protocols" ? protoLessons.filter((lesson) => (lesson.tags ?? []).includes(key))
    : track === "levels" ? lessons.filter((lesson) => lesson.level === key)
    : track === "cisco" ? (units.get(key) ?? []).filter((lesson) => (lesson.tags ?? []).includes(CISCO_TAG))
    : (units.get(key) ?? []);
  const units = new Map<string, Lesson[]>();
  for (const lesson of lessons) {
    const unit = units.get(lesson.unit) ?? [];
    unit.push(lesson);
    units.set(lesson.unit, unit);
  }
  // 단계별 지도 — 레슨을 난이도(초급→심화)→단원→순번으로 늘어놓는다 (E6.101)
  const LEVEL_SHORT: Record<string, string> = { beginner: "초", intermediate: "중", advanced: "고", expert: "심" };
  const mapNodes = lessonPath(lessons).filter((lesson) => isLevelOn(lesson.level ?? "expert"));
  // 노드 라벨 — 난이도 이니셜 + 그 단계 안의 순번 (초1, 중2, 고3, 심4)
  const nodeLabels = new Map<string, string>();
  {
    const seq = new Map<string, number>();
    for (const lesson of mapNodes) {
      const lv = lesson.level ?? "expert";
      const n = (seq.get(lv) ?? 0) + 1;
      seq.set(lv, n);
      nodeLabels.set(lesson.id, `${LEVEL_SHORT[lv] ?? ""}${n}`);
    }
  }
  // 아직 안 끝낸 첫 노드가 "지금 하는 곳" (E6.49)
  const currentNode = mapNodes.find((lesson) => !passed.has(lesson.id));
  const walkedPct = currentNode === undefined ? 100 : (mapNodes.indexOf(currentNode) / (mapNodes.length - 1)) * 100;
  // 단계 전환 지점 — 각 난이도의 첫 노드에 깃발 (초급은 출발 깃발이 대신한다)
  const levelStarts = LEVEL_ORDER.slice(1)
    .map((level) => ({ level, idx: mapNodes.findIndex((lesson) => (lesson.level ?? "expert") === level) }))
    .filter((entry) => entry.idx >= 0);
  // 강이 길을 가로지르는 지점 — 가운데쯤 두 웨이포인트 사이 (E6.50)
  const riverFrom = trail !== null && trail.dots.length >= 4 ? Math.floor(trail.dots.length / 2) - 1 : -1;
  const riverY = riverFrom >= 0 ? (trail!.dots[riverFrom]!.y + trail!.dots[riverFrom + 1]!.y) / 2 : 0;
  const bridgeX = riverFrom >= 0 ? (trail!.dots[riverFrom]!.x + trail!.dots[riverFrom + 1]!.x) / 2 : 0;
  // 노드의 가로 위치와 차선 높이 — 규칙적인 격자가 아니라 들쭉날쭉한 지도처럼 (E6.50)
  const LANE_XL = [-30, -15, -33, -24, -13, -29];
  const LANE_XR = [32, 36, 17, 31, 35, 26];
  const LANE_H = [66, 80, 62, 86, 68, 78, 62, 82, 66, 76, 64, 74];
  const DECO_KINDS = ["iceberg", "igloo", "hill", "bear", "iceberg", "igloo"] as const;

  const unitGrid = (list: Lesson[]) => {
    const sorted = [...list].sort((a, b) => a.order - b.order);
    return (
      <div className="edu-grid">
        {sorted.map((lesson) => (
          <div key={lesson.id} className="edu-cardcell">
            <LessonCard lesson={lesson} done={passed.has(lesson.id)} onPick={onPick} />
            {classCtl !== undefined && <ClassPick lessonId={lesson.id} ctl={classCtl} />}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="edu-units">
      <div className="edu-tabs edu-track-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={track === "all"}
          className={`edu-tab edu-tab-track${track === "all" ? " on" : ""}`}
          onClick={() => { setTrack("all"); setOpenUnit(null); }}>
          전체
        </button>
        <button type="button" role="tab" aria-selected={track === "general"}
          className={`edu-tab edu-tab-track${track === "general" ? " on" : ""}`}
          onClick={() => { setTrack("general"); setOpenUnit(null); }}>
          일반
        </button>
        <button type="button" role="tab" aria-selected={track === "levels"}
          className={`edu-tab edu-tab-track${track === "levels" ? " on" : ""}`}
          onClick={() => { setTrack("levels"); setOpenUnit(null); }}>
          단계별
        </button>
        <button type="button" role="tab" aria-selected={track === "layers"}
          className={`edu-tab edu-tab-track${track === "layers" ? " on" : ""}`}
          onClick={() => { setTrack("layers"); setOpenUnit(null); }}>
          네트워크 모델
        </button>
        <button type="button" role="tab" aria-selected={track === "protocols"}
          className={`edu-tab edu-tab-track${track === "protocols" ? " on" : ""}`}
          onClick={() => { setTrack("protocols"); setOpenUnit(null); }}>
          프로토콜
        </button>
        <button type="button" role="tab" aria-selected={track === "ipaddr"}
          className={`edu-tab edu-tab-track${track === "ipaddr" ? " on" : ""}`}
          onClick={() => { setTrack("ipaddr"); setOpenUnit(null); }}>
          IP 주소
        </button>
        {advLessons.length > 0 && (
          <button type="button" role="tab" aria-selected={track === "advanced"}
            className={`edu-tab edu-tab-track${track === "advanced" ? " on" : ""}`}
            onClick={() => { setTrack("advanced"); setOpenUnit(null); }}>
            심화
          </button>
        )}
        {ciscoLessons.length > 0 && (
          <button type="button" role="tab" aria-selected={track === "cisco"}
            className={`edu-tab edu-tab-track${track === "cisco" ? " on" : ""}`}
            onClick={() => { setTrack("cisco"); setOpenUnit(null); }}>
            Cisco
          </button>
        )}
        <button type="button" role="tab" aria-selected={track === "search"}
          className={`edu-tab edu-tab-track${track === "search" ? " on" : ""}`}
          onClick={() => { setTrack("search"); setOpenUnit(null); }}>
          검색
        </button>
      </div>
      {track === "ipaddr" ? (
        <>
          <div className="edu-progress-overall">
            <span>IP 주소 과정 <b>{ipLessons.filter((lesson) => passed.has(lesson.id)).length} / {ipLessons.length}</b> 레슨</span>
            <div className="edu-bar"><i style={{ width: `${ipLessons.length === 0 ? 0 : (ipLessons.filter((lesson) => passed.has(lesson.id)).length / ipLessons.length) * 100}%` }} /></div>
          </div>
          {unitGrid(ipLessons)}
        </>
      ) : track === "levels" ? (
        <>
          <div className="edu-progress-overall">
            <span>단계별 진도 <b>{mapNodes.filter((lesson) => passed.has(lesson.id)).length} / {mapNodes.length}</b> 레슨</span>
            <div className="edu-bar"><i style={{ width: `${mapNodes.length === 0 ? 0 : (mapNodes.filter((lesson) => passed.has(lesson.id)).length / mapNodes.length) * 100}%` }} /></div>
          </div>
          <div className="edu-level-toggles">
            {LEVEL_ORDER.map((level) => (
              <button key={level} type="button" className={`edu-pick edu-pick-chip${isLevelOn(level) ? " on" : ""}`}
                onClick={() => toggleLevel(level)}>
                <i className="edu-pick-mark">{isLevelOn(level) ? "✓" : "·"}</i>{LEVEL_LABELS[level] ?? level}
              </button>
            ))}
          </div>
          {/* 모험 지도 — 초급→중급→고급→심화 순으로 레슨이 구불구불한 눈길을 따라 흐른다.
              단계 전환엔 깃발, 점을 누르면 그 레슨 팝업 (E6.101) */}
          <div className="edu-flow" ref={flowRef}>
            <svg className="edu-flow-compass" viewBox="0 0 44 44" aria-hidden="true">
              <circle className="rose" cx="22" cy="22" r="19" />
              <path className="needle-n" d="M22 8 L26.5 22 L17.5 22 Z" />
              <path className="needle-s" d="M22 36 L17.5 22 L26.5 22 Z" />
              <circle className="pin" cx="22" cy="22" r="2.6" />
              <text className="tag" x="22" y="15" textAnchor="middle">N</text>
            </svg>
            <svg className="edu-flow-curve" aria-hidden="true">
              {trail !== null && riverFrom >= 0 && <River w={trail.w} y={riverY} />}
              <path className="road-edge" d={trail?.d ?? ""} />
              <path className="road" d={trail?.d ?? ""} />
              <path className="road-dash" d={trail?.d ?? ""} />
              {walkedPct > 0 && (
                <>
                  <path className="road-edge walked" d={trail?.d ?? ""} pathLength={100} strokeDasharray={`${walkedPct} 100`} />
                  <path className="road walked" d={trail?.d ?? ""} pathLength={100} strokeDasharray={`${walkedPct} 100`} />
                  <path className="road-dash walked" d={trail?.d ?? ""} pathLength={100} strokeDasharray={`${walkedPct} 100`} />
                </>
              )}
              {trail !== null && riverFrom >= 0 && <Bridge x={bridgeX} y={riverY} />}
              {trail !== null && trail.dots.map((dot, i) => {
                // 지형 장식 — 점과 반대편 가장자리에 놓고, 강 양옆 차선은 비워 둔다
                if (!(i % 4 === 0 || i % 4 === 3) || i === riverFrom || i === riverFrom + 1) return null;
                const dx = i % 2 === 0 ? trail.w * 0.92 : trail.w * 0.08;
                return <MapDeco key={i} kind={DECO_KINDS[Math.floor(i / 2) % DECO_KINDS.length]!} x={dx} y={dot.y} />;
              })}
              {trail !== null && <FlagMark at={trail.dots[0]!} kind="start" label="출발" />}
              {trail !== null && levelStarts.map(({ level, idx }) => (
                <FlagMark key={level} at={trail.dots[idx]!} kind="level" label={LEVEL_LABELS[level] ?? level} />
              ))}
              {trail !== null && <FlagMark at={trail.dots[trail.dots.length - 1]!} kind="goal" label="목표" />}
              {trail !== null && <Cloud x={trail.w * 0.16} y={trail.dots[0]!.y - 34} />}
              {trail !== null && <Cloud x={trail.w * 0.7} y={trail.dots[0]!.y - 18} slow />}
            </svg>
            {mapNodes.map((lesson, index) => {
                const done = passed.has(lesson.id);
                const state = done ? "done" : "open";
                const isCurrent = lesson.id === currentNode?.id;
                const side = index % 2 === 0 ? "dl" : "dr";
                const x = side === "dl" ? LANE_XL[Math.floor(index / 2) % LANE_XL.length]! : LANE_XR[Math.floor(index / 2) % LANE_XR.length]!;
                const pop = openUnit === lesson.id;
                return (
                  <div key={lesson.id} data-node={lesson.id}
                    className={`edu-flow-node ${side}${pop ? " open" : ""}`}
                    style={{ "--fx": `${x}%` } as CSSProperties}>
                    <div className="edu-flow-lane" style={{ "--lh": `${LANE_H[index % LANE_H.length]!}px` } as CSSProperties}>
                      {isCurrent && (
                        <svg className="edu-flow-ring" viewBox="0 0 64 64" aria-hidden="true">
                          <circle className="track" cx="32" cy="32" r="27" />
                          <circle className="fill" cx="32" cy="32" r="27" pathLength={100}
                            transform="rotate(-90 32 32)" strokeDasharray="0 100" />
                        </svg>
                      )}
                      <button type="button" aria-expanded={pop}
                        title={`${LEVEL_LABELS[lesson.level ?? ""] ?? ""} · ${lesson.title}`}
                        className={`edu-flow-dot ${state}${isCurrent ? " current" : ""}${index === 0 || index === mapNodes.length - 1 || levelStarts.some((entry) => entry.idx === index) ? " landmark" : ""}`}
                        onClick={() => setOpenUnit(pop ? null : lesson.id)}>
                        {isCurrent && (
                          <span className="edu-flow-penguin" aria-hidden="true">
                            <img src={walkA} alt="" />
                            <img className="b" src={walkB} alt="" />
                          </span>
                        )}
                        {nodeLabels.get(lesson.id)}
                      </button>
                    </div>
                    {pop && (
                      <>
                        <button type="button" className="edu-flow-pop-back" aria-label="닫기"
                          onClick={() => setOpenUnit(null)} />
                        <div className={`edu-card edu-flow-pop ${state}`}>
                          <div className="edu-unit-head">
                            <h2>{lesson.title}</h2>
                            <span className="edu-unit-progress">{done ? "완료" : (LEVEL_LABELS[lesson.level ?? ""] ?? "")}</span>
                          </div>
                          {lesson.summary !== undefined && <p className="edu-flow-empty">{lesson.summary}</p>}
                          <div className="edu-flow-lessons">
                            <button type="button" className="edu-flow-lesson" onClick={() => onPick(lesson)}>
                              <i className={`edu-mark${done ? " done" : ""}`}>{done ? "✓" : "·"}</i>
                              <span>{done ? "다시 풀기" : "레슨 시작"}</span>
                              {lesson.minutes !== undefined && <em>~{lesson.minutes}분</em>}
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
          </div>
          {LEVEL_ORDER.filter(isLevelOn).map((level) => {
            const list = groupLessons(level).slice().sort((a, b) => a.order - b.order);
            const doneCount = list.filter((lesson) => passed.has(lesson.id)).length;
            return (
              <section key={level} className="edu-unit">
                <div className="edu-unit-head">
                  <h2>{LEVEL_LABELS[level] ?? level}</h2>
                  <span className="edu-unit-progress">{list.length === 0 ? "준비 중" : `${doneCount} / ${list.length} 완료`}</span>
                </div>
                {unitGrid(list)}
              </section>
            );
          })}
        </>
      ) : track === "search" ? (
        <>
          <section className="edu-card">
            <input placeholder="제목·요약·단원으로 검색 (예: 라우터, DNS, VPN)" value={query}
              onChange={(event) => setQuery(event.target.value)} />
            <label className="edu-sub edu-pick-level">
              단계{" "}
              <select value={level ?? ""} onChange={(event) => setLevel(event.target.value || undefined)}>
                <option value="">전체</option>
                {LEVEL_ORDER.map((lv) => <option key={lv} value={lv}>{LEVEL_LABELS[lv] ?? lv}</option>)}
              </select>
            </label>
            <p className="edu-note">{searchHits.length}개 문제</p>
          </section>
          {searchGroups.map((group) => (
            <section key={group.title} className="edu-unit">
              <div className="edu-unit-head">
                <h2>{group.title}</h2>
                <span className="edu-unit-progress">{group.hits.length}개</span>
              </div>
              {group.hits.length === 0 ? <p className="edu-note">검색 결과가 없어요</p> : unitGrid(group.hits)}
            </section>
          ))}
        </>
      ) : (
        <>
        {track === "cisco" && (
          <div className="edu-progress-overall">
            <span>Cisco 장비 과정 <b>{ciscoLessons.filter((lesson) => passed.has(lesson.id)).length} / {ciscoLessons.length}</b> 레슨</span>
            <div className="edu-bar"><i style={{ width: `${ciscoLessons.length === 0 ? 0 : (ciscoLessons.filter((lesson) => passed.has(lesson.id)).length / ciscoLessons.length) * 100}%` }} /></div>
          </div>
        )}
        {trackOrder.map((unit) => {
          const list = groupLessons(unit).slice().sort((a, b) => a.order - b.order);
          const done = list.filter((lesson) => passed.has(lesson.id)).length;
          return (
            <section key={unit} className="edu-unit">
              <div className="edu-unit-head">
                <h2>{UNIT_TITLES[unit] ?? LEVEL_LABELS[unit] ?? unit}</h2>
                <span className="edu-unit-progress">{list.length === 0 ? "준비 중" : `${done} / ${list.length} 완료`}</span>
              </div>
              {unitGrid(list)}
            </section>
          );
        })}
        </>
      )}
    </div>
  );
}

/** 교사·관리자의 레슨 목록 — 카드 아래에 "표시될 반" 선택이 붙는다 (E6.74) */
export function TeacherLessonList({ session, lessons, passed, onPick }: {
  readonly session: EduSession;
  readonly lessons: readonly Lesson[];
  readonly passed: ReadonlyMap<string, string>;
  readonly onPick: (lesson: Lesson) => void;
}) {
  const [classes, setClasses] = useState<EduClass[]>([]);
  const [rows, setRows] = useState<LessonClassRow[]>([]);
  const [note, setNote] = useState<string | undefined>(undefined);

  // 표시 반 관리는 관리자 전용 (E6.82) — 교사·학생에겐 선택 UI를 숨긴다
  const canManage = session.role === "admin";
  useEffect(() => {
    if (!canManage) return;
    void listTeachingClasses(session).then(setClasses);
    void listLessonClasses().then((list) => {
      if (list === null) setNote("lesson_classes 테이블이 없어요 — edu/db/lesson-classes.sql을 실행해 주세요");
      else setRows(list);
    });
  }, [session, canManage]);

  const selectedOf = (lessonId: string) =>
    new Set(rows.filter((row) => row.lessonId === lessonId).map((row) => row.classId));

  const onToggle = (lessonId: string, classId: string) => {
    const on = !selectedOf(lessonId).has(classId);
    setRows((prev) => on
      ? [...prev, { lessonId, classId }]
      : prev.filter((row) => !(row.lessonId === lessonId && row.classId === classId)));
    void setLessonClass(lessonId, classId, on).then((err) => {
      // 실패하면 낙관적 반영을 되돌리고 사유를 보여 준다
      if (err !== null) { setNote(`저장 실패: ${err}`); setRows((prev) => on
        ? prev.filter((row) => !(row.lessonId === lessonId && row.classId === classId))
        : [...prev, { lessonId, classId }]); }
      else setNote(undefined);
    });
  };

  return <LessonList lessons={lessons} passed={passed} onPick={onPick}
    classCtl={canManage ? { classes, selectedOf, onToggle, note } : undefined} />;
}
