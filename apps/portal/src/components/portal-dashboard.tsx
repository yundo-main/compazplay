"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Eye,
  Flag,
  Footprints,
  Globe2,
  LampDesk,
  Map as MapIcon,
  Minimize2,
  Moon,
  Orbit,
  Play,
  RotateCcw,
  Sailboat,
  ScrollText,
  Search,
  Settings,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Trophy,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  COMPAZ_GUILDS,
  COMPAZ_HQ,
  COMPAZ_NEARFIELD,
  COMPAZ_SANCTUARY,
  COMPAZ_SHELTER,
  COMPAZ_WARP_GATE,
  EXPLORATION_RANKS,
  GUILD_CERT_TIERS,
  SANCTUARY_CERT_TIERS,
  getCharactersByRealm,
  getGuildByRealm,
  type GuildKey,
  type StoryRealmKey,
} from "@compazplay/registry";
import { RankingBoard } from "@/components/ranking-board";
import { updateMyStepProgress } from "@/app/roadmap/actions";
import { CompassLogo } from "@/components/compass-logo";
import { ExplorerStudyView } from "@/components/explorer-study-view";
import { LogoutConfirmButton } from "@/components/logout-confirm-button";
import { PortalIntroOverlay } from "@/components/portal-intro-overlay";
import { PortalLeftGlobe } from "@/components/portal-left-globe";
import { PortalMainGlobe } from "@/components/portal-main-globe";
import { RekcahVoyageModal } from "@/components/rekcah-voyage-modal";
import { RoadmapVoyageMap } from "@/components/roadmap-voyage-map";
import { RoadmapWorldMap } from "@/components/roadmap-world-map";
import { StarSeaMap } from "@/components/star-sea-map";
import type { VoyagePlanetKey } from "@/lib/voyage";
import {
  buildExplorerPreviewData,
  computeStudySummary,
  computeWorldRealmStates,
  EXPLORER_REALMS,
  matchBundleToRealmKey,
  REALM_ORDER,
  REALM_REGIONS,
  REALM_REGION_BY_KEY,
  REALM_LANDFORM_BY_KEY,
  getRealmLandform,
  type PortalCertification,
  type RealmKey,
  type RealmLandform,
  type RealmRegionId,
} from "@/lib/explorer-world";
import {
  loadNearfieldState,
  NEARFIELD_SPOTS,
} from "@/lib/nearfield-expedition";
import {
  AUTH_MODE_LABELS,
  CATEGORY_LABELS,
  VISIBILITY_LABELS,
  type PortalSite,
  type SiteCategory,
} from "@/lib/portal-types";
import {
  STEP_STATUS_LABELS,
  type MergedRoadmapStep,
  type StepStatus,
  type StudentRoadmapBundle,
} from "@/lib/roadmap-types";
import type { EffectiveRealmManifest } from "@/lib/realm-control";
import { disableUserTestMode } from "@/lib/view-mode";

interface PortalDashboardProps {
  sites: PortalSite[];
  initialBundles: StudentRoadmapBundle[];
  initialCertifications?: PortalCertification[];
  realmManifest?: EffectiveRealmManifest | null;
  userEmail: string;
  isAdmin: boolean;
  isTeacher?: boolean;
  userTestMode?: boolean;
  supabaseConfigured: boolean;
}

type ModalKind = null | "hq" | "shelter" | "guilds" | "ranking" | "globe" | "study" | "sites" | "roadmap";
type RightPanelTab = "open" | "realms";
type MapViewMode = "starsea" | "globe3d" | "atlas2d";

function getRealmLaunchLabel(realmKey: RealmKey, realmName: string): string {
  return `${realmName} ${getRealmLandform(realmKey).travelVerb}`;
}

function getLandformCaption(realmKey: RealmKey): string {
  const assign = REALM_LANDFORM_BY_KEY[realmKey];
  const meta = getRealmLandform(realmKey);
  if (assign.parent) {
    return `${meta.icon} ${EXPLORER_REALMS[assign.parent].name} 부속 ${meta.label}`;
  }
  return `${meta.icon} ${meta.label}`;
}

function getLandformRingSizeClass(landform: RealmLandform): string {
  switch (landform) {
    case "continent":
    case "polar":
      return "h-7 w-7";
    case "archipelago":
    case "highland":
    case "newworld":
      return "h-6 w-6";
    case "island":
    case "peninsula":
      return "h-5 w-5";
  }
}

function getLandformSilhouetteRadii(landform: RealmLandform): { rx: number; ry: number } {
  switch (landform) {
    case "continent":
    case "polar":
      return { rx: 46, ry: 27 };
    case "archipelago":
    case "highland":
    case "newworld":
      return { rx: 38, ry: 23 };
    case "island":
    case "peninsula":
      return { rx: 30, ry: 19 };
  }
}

const WORLD_MAP_WIDTH = 1376;
const WORLD_MAP_HEIGHT = 768;
const ASTROLABE_CX = 50 * (WORLD_MAP_WIDTH / 100);
const ASTROLABE_CY = 50 * (WORLD_MAP_HEIGHT / 100);

function toMapSvgX(pctX: number): number {
  return (pctX * WORLD_MAP_WIDTH) / 100;
}

function toMapSvgY(pctY: number): number {
  return (pctY * WORLD_MAP_HEIGHT) / 100;
}

// Astral Fold (성좌의 틈) Celestial Orbit Geometry — Upper-Right Elliptical Arc
const CELESTIAL_ORBIT_P0 = { x: 160, y: 235 };
const CELESTIAL_ORBIT_PC = { x: 785, y: -72 };
const CELESTIAL_ORBIT_P1 = { x: 1376, y: 168 };
const CELESTIAL_SATELLITE_T = 0.62;

function evalCelestialOrbitPoint(t: number): { x: number; y: number } {
  const u = 1 - t;
  return {
    x:
      u * u * CELESTIAL_ORBIT_P0.x +
      2 * u * t * CELESTIAL_ORBIT_PC.x +
      t * t * CELESTIAL_ORBIT_P1.x,
    y:
      u * u * CELESTIAL_ORBIT_P0.y +
      2 * u * t * CELESTIAL_ORBIT_PC.y +
      t * t * CELESTIAL_ORBIT_P1.y,
  };
}

function evalCelestialOrbitTangent(t: number): { dx: number; dy: number } {
  const u = 1 - t;
  return {
    dx:
      2 * u * (CELESTIAL_ORBIT_PC.x - CELESTIAL_ORBIT_P0.x) +
      2 * t * (CELESTIAL_ORBIT_P1.x - CELESTIAL_ORBIT_PC.x),
    dy:
      2 * u * (CELESTIAL_ORBIT_PC.y - CELESTIAL_ORBIT_P0.y) +
      2 * t * (CELESTIAL_ORBIT_P1.y - CELESTIAL_ORBIT_PC.y),
  };
}

const CELESTIAL_SATELLITE_SVG = evalCelestialOrbitPoint(CELESTIAL_SATELLITE_T);
const CELESTIAL_SATELLITE_PCT = {
  x: (CELESTIAL_SATELLITE_SVG.x / WORLD_MAP_WIDTH) * 100,
  y: (CELESTIAL_SATELLITE_SVG.y / WORLD_MAP_HEIGHT) * 100,
};

const CELESTIAL_ORBIT_TICKS = Array.from({ length: 23 }, (_, idx) => {
  const t = 0.08 + idx * 0.038;
  const pt = evalCelestialOrbitPoint(t);
  const tan = evalCelestialOrbitTangent(t);
  const len = Math.hypot(tan.dx, tan.dy) || 1;
  const nx = -tan.dy / len;
  const ny = tan.dx / len;
  const isMajor = idx % 4 === 0;
  const halfLen = isMajor ? 7.5 : 3.6;
  return {
    key: `orbit-tick-${idx}`,
    x1: pt.x - nx * halfLen,
    y1: pt.y - ny * halfLen,
    x2: pt.x + nx * halfLen,
    y2: pt.y + ny * halfLen,
    isMajor,
  };
});

const CELESTIAL_STAR_POINTS = [
  { t: 0.19, offset: -16, r: 1.7, opacity: 0.72 },
  { t: 0.31, offset: 14, r: 1.4, opacity: 0.6 },
  { t: 0.44, offset: -18, r: 2.0, opacity: 0.85 },
  { t: 0.53, offset: 16, r: 1.5, opacity: 0.68 },
  { t: 0.71, offset: -17, r: 1.9, opacity: 0.88 },
  { t: 0.81, offset: 15, r: 1.5, opacity: 0.7 },
  { t: 0.9, offset: -14, r: 1.4, opacity: 0.56 },
].map((star, idx) => {
  const pt = evalCelestialOrbitPoint(star.t);
  const tan = evalCelestialOrbitTangent(star.t);
  const len = Math.hypot(tan.dx, tan.dy) || 1;
  const nx = -tan.dy / len;
  const ny = tan.dx / len;
  return {
    key: `orbit-star-${idx}`,
    cx: pt.x + nx * star.offset,
    cy: pt.y + ny * star.offset,
    r: star.r,
    opacity: star.opacity,
  };
});

const INTRO_SEEN_KEY = "compazplay-portal-intro-seen-v2";
const MAP_VIEW_STORAGE_KEY = "compaz_map_view_mode_v2";
const OPEN_ONLY_STORAGE_KEY = "compazplay-portal-open-only-v1";
const EARTH_ONLY_REALM_KEYS = new Set<RealmKey>(["git", "network"]);

const REALM_MAP_COORDS: Record<RealmKey, { x: number; y: number; shortLabel: string }> = {
  git: { x: 50, y: 11, shortLabel: "북극 Git" },
  network: { x: 50, y: 89, shortLabel: "남극 Ping9" },
  cloud: { x: 9, y: 15, shortLabel: "스트라투스 클라우드" },
  sweng: { x: 16, y: 19, shortLabel: "청사진 군도" },
  cicd: { x: 26, y: 19, shortLabel: "톱니바퀴 CI/CD" },
  serva: { x: 20, y: 27, shortLabel: "세르바 서버" },
  linux: { x: 12, y: 47, shortLabel: "쉘리아 리눅스" },
  virtualization: { x: 16, y: 61, shortLabel: "미러포지 가상화" },
  docker: { x: 21, y: 80, shortLabel: "컨테이너 Docker" },
  kubernetes: { x: 31, y: 77, shortLabel: "헬름스피어 K8s" },
  hyperia: { x: 66, y: 26, shortLabel: "히페리아 웹" },
  data: { x: 78, y: 20, shortLabel: "메트리카 데이터" },
  componenta: { x: 87, y: 25, shortLabel: "컴포넨타 React" },
  ml: { x: 83, y: 49, shortLabel: "그라디엔트 ML" },
  agent: { x: 92, y: 52, shortLabel: "오라클 LangGraph" },
  crypto: { x: 75, y: 80, shortLabel: "크립토스 보안" },
};

const GUILD_STYLE_BY_KEY: Record<GuildKey, { shortLabel: string; color: string }> = {
  infra: { shortLabel: "인프라", color: "#e6b86a" },
  security: { shortLabel: "보안", color: "#7bd3f6" },
  frontend: { shortLabel: "프론트", color: "#8ad7f5" },
  fullstack: { shortLabel: "풀스택", color: "#f0c97a" },
  data: { shortLabel: "데이터", color: "#7ee3ca" },
  ai: { shortLabel: "AI", color: "#e6b86a" },
};

const NEARFIELD_RING_BADGES = [
  { id: "compass", label: "나침반 광장", dx: -7.5, dy: -5.5 },
  { id: "beacon", label: "봉화 등대 언덕", dx: 7.5, dy: -5.5 },
  { id: "workshop", label: "장인의 공방 터", dx: -7.5, dy: 6.0 },
  { id: "harbor", label: "여명 출항 부두", dx: 7.5, dy: 6.0 },
  { id: "pythonia", label: "피토니아 공방 (Python)", dx: 0, dy: 9.5 },
] as const;

const REALM_SHORT_LABELS: Record<RealmKey, string> = Object.fromEntries(
  (Object.keys(REALM_MAP_COORDS) as RealmKey[]).map((k) => [k, REALM_MAP_COORDS[k].shortLabel])
) as Record<RealmKey, string>;

const REALM_BRIEFINGS: Record<RealmKey, { headline: string; body: string }> = {
  network: {
    headline: "남극 Ping9 기지 · 네트워크 패킷 실전 연구소",
    body: "가상 라우터·스위치·방화벽 토폴로지를 직접 연결하고 패킷 흐름을 눈으로 확인하는 네트워크 실습 대륙입니다. 지금 바로 출항해 실전 과제를 수행해 보세요.",
  },
  linux: {
    headline: "쉘리아 대륙 · 리눅스 쉘 실습 랩",
    body: "브라우저 속 가상 리눅스 터미널에서 파일시스템·권한·프로세스·네트워크 명령어를 10개 거점 항로로 단계별 실습할 수 있습니다.",
  },
  sweng: {
    headline: "청사진 군도 · SW 공학 전략 아카데미 (불리아 행성)",
    body: "풀스택 길드 전략가 4인과 대화·의사결정을 거치며 요구사항(SRS), SDLC, UML 2.5, 디자인 패턴, QA 배포까지 정복하는 대화형 SW 공학 군도입니다.",
  },
  crypto: {
    headline: "크립토스 요새섬 · 웹 보안 · 암호화 (시큐라 행성)",
    body: "인증·암호화·웹 보안 취약점 점검과 침투 방어 실전을 익히는 시큐라 행성의 요새섬입니다. (수비대장 배정 예정)",
  },
  hyperia: {
    headline: "히페리아 대륙 · HTML · CSS · JavaScript (아스키아 행성)",
    body: "웹 표준 시맨틱 마크업, 레이아웃 스타일링, JavaScript DOM·비동기 인터랙션을 다지는 아스키아 행성의 기초 대륙입니다.",
  },
  componenta: {
    headline: "컴포넨타 군도 · React 컴포넌트 · 상태 관리 (아스키아 행성)",
    body: "모듈형 React 컴포넌트 설계와 상태 관리·SPA 아키텍처를 섬마다 상륙하며 익히는 프론트엔드 군도입니다.",
  },
  serva: {
    headline: "세르바 대륙 · 서버 · REST API · DB 연동 (불리아 행성)",
    body: "백엔드 서버 관문 설계, RESTful API, 데이터베이스 연동과 트랜잭션을 다루는 풀스택 길드의 서버 대륙입니다.",
  },
  data: {
    headline: "메트리카 평원 · 데이터 분석 전략 아카데미",
    body: "관측 길드 멘토 4인과 함께 EDA, 통계 정제, 가설검정·A/B 테스트, 회귀 모델링, 의사결정 대시보드 6단계 실습을 진행하는 데이터 분석 대륙입니다.",
  },
  git: {
    headline: "북극 Git 보관소 · 버전 관리 기초 권역",
    body: "저장소 초기화부터 브랜치 분기·병합, PR 협업, 충돌 해결까지 개발 협업의 핵심 항로를 익히는 북극 권역입니다.",
  },
  virtualization: {
    headline: "미러포지 계곡 · 가상화 · 하이퍼바이저 권역",
    body: "하나의 물리 호스트를 황동 거울 격벽(하이퍼바이저)으로 분할해 멀티 VM·브리지 네트워크·스냅샷 복구를 익히는 서남 내륙 협곡입니다. (베른 장인장 예정)",
  },
  docker: {
    headline: "컨테이너 자유항 · Docker 규격 패키징 권역",
    body: "Dockerfile 레이어 최적화, 볼륨·포트 매핑, Docker Compose 멀티 컨테이너 구성을 규격 화물선 선적처럼 익히는 남서 자유항입니다. (도크 감독관 예정)",
  },
  cicd: {
    headline: "톱니바퀴 조선소 · CI/CD 자동화 파이프라인 권역",
    body: "코드 커밋부터 자동 테스트·이미지 빌드·무중단 배포(Blue-Green/Canary)·즉시 롤백까지 시계태엽처럼 맞물리는 공정 공방입니다. (코그 기사 예정)",
  },
  kubernetes: {
    headline: "헬름스피어 군도 · Kubernetes 대함대 오케스트레이션",
    body: "Pod·Deployment·Service·Ingress, Self-healing과 HPA 오토스케일링으로 수십 척의 컨테이너 선단을 지휘하는 원양 해역입니다. (헬름 조타수 예정)",
  },
  cloud: {
    headline: "스트라투스 고원 · 클라우드 · VPC · IAM · IaC",
    body: "구름 위 다중 리전·AZ 위에 VPC 네트워크, 최소권한 IAM, 스토리지, Terraform IaC로 탄력적 인프라를 설계하는 고원입니다. (아에라 총감 예정)",
  },
  ml: {
    headline: "그라디엔트 고원 · 머신러닝 심화 대륙",
    body: "지도·비지도 학습, 피처 엔지니어링, 교차검증과 모델 평가 파이프라인을 탐험하는 동부 고원입니다. 곧 정식 출항이 열립니다.",
  },
  agent: {
    headline: "오라클 그래프 성채 · LangChain · LangGraph AI 에이전트",
    body: "LangChain 프롬프트·도구 체인·RAG부터 LangGraph 상태 그래프 분기·순환·체크포인트·멀티 에이전트 협업까지 통합 구축하는 AI 최전선입니다. (아리아 직조사 예정)",
  },
};

const CATEGORY_TABS: Array<{ value: "all" | SiteCategory; label: string }> = [
  { value: "all", label: "전체" },
  { value: "course", label: "정규 과정" },
  { value: "lab", label: "실습 랩" },
  { value: "docs", label: "문서 · 가이드" },
  { value: "tool", label: "학습 도구" },
];

export function PortalDashboard({
  sites,
  initialBundles,
  initialCertifications = [],
  realmManifest = null,
  userEmail,
  isAdmin,
  isTeacher = false,
  userTestMode = false,
  supabaseConfigured,
}: PortalDashboardProps) {
  const router = useRouter();
  const previewSeed = useMemo(() => buildExplorerPreviewData(), []);
  const isPreviewMode = !supabaseConfigured;

  const [bundles, setBundles] = useState<StudentRoadmapBundle[]>(
    !supabaseConfigured ? previewSeed.bundles : initialBundles
  );
  const [certifications] = useState<PortalCertification[]>(
    !supabaseConfigured ? previewSeed.certifications : initialCertifications
  );
  const [licensedRealms, setLicensedRealms] = useState<Set<RealmKey>>(() => new Set());
  const [selectedId, setSelectedId] = useState<string>(
    (!supabaseConfigured ? previewSeed.bundles : initialBundles)[0]?.assignment.id ?? ""
  );
  const [selectedRealmKey, setSelectedRealmKey] = useState<RealmKey>("network");
  const [selectedRegion, setSelectedRegion] = useState<RealmRegionId>("all");
  const [mapViewMode, setMapViewMode] = useState<MapViewMode>("starsea");
  const [earthOnlyMode, setEarthOnlyMode] = useState<boolean>(true);
  const [openOnlyMode, setOpenOnlyMode] = useState(false);
  const [rightTab, setRightTab] = useState<RightPanelTab>("open");
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [dialogueVisible, setDialogueVisible] = useState(true);
  const [activeModal, setActiveModal] = useState<ModalKind>(null);
  const [introOpen, setIntroOpen] = useState(false);
  const [voyageModalOpen, setVoyageModalOpen] = useState(false);
  const [voyagePlanetKey, setVoyagePlanetKey] = useState<VoyagePlanetKey | null>(null);
  const [selectedStarSeaPlanet, setSelectedStarSeaPlanet] = useState<string>("earth");
  const [nearfieldDoneCount, setNearfieldDoneCount] = useState(0);

  useEffect(() => {
    setNearfieldDoneCount(loadNearfieldState().completedSpots.length);
    try {
      const savedView = window.localStorage.getItem(MAP_VIEW_STORAGE_KEY);
      if (savedView === "atlas2d" || savedView === "globe3d" || savedView === "starsea") {
        setMapViewMode(savedView);
      }
      const savedOpenOnly = window.localStorage.getItem(OPEN_ONLY_STORAGE_KEY);
      if (savedOpenOnly === "true") {
        setOpenOnlyMode(true);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const handleSetMapViewMode = useCallback((mode: MapViewMode) => {
    setMapViewMode(mode);
    try {
      window.localStorage.setItem(MAP_VIEW_STORAGE_KEY, mode);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const handleSetOpenOnlyMode = useCallback((openOnly: boolean) => {
    setOpenOnlyMode(openOnly);
    try {
      window.localStorage.setItem(OPEN_ONLY_STORAGE_KEY, openOnly ? "true" : "false");
    } catch {
      // Ignore storage access errors
    }
  }, []);

  // Interactive Map Zoom & Pan (1.0x ~ 2.5x)
  const [mapZoom, setMapZoom] = useState(1);
  const [mapPan, setMapPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const mapViewportRef = useRef<HTMLElement | null>(null);
  const panDragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  }>({ active: false, startX: 0, startY: 0, origX: 0, origY: 0, moved: false });

  const clampPan = useCallback((x: number, y: number, zoom: number) => {
    if (zoom <= 1) return { x: 0, y: 0 };
    const rect = mapViewportRef.current?.getBoundingClientRect();
    const w = rect?.width ?? 1280;
    const h = rect?.height ?? 800;
    const maxX = (w * (zoom - 1)) / 2;
    const maxY = (h * (zoom - 1)) / 2;
    return {
      x: Math.max(-maxX, Math.min(maxX, x)),
      y: Math.max(-maxY, Math.min(maxY, y)),
    };
  }, []);

  const applyZoom = useCallback(
    (nextRawZoom: number, focalClientX?: number, focalClientY?: number) => {
      const nextZoom = Math.round(Math.max(1, Math.min(2.5, nextRawZoom)) * 100) / 100;
      setMapZoom((prevZoom) => {
        if (nextZoom <= 1) {
          setMapPan({ x: 0, y: 0 });
          return 1;
        }
        const rect = mapViewportRef.current?.getBoundingClientRect();
        if (rect && focalClientX !== undefined && focalClientY !== undefined) {
          const cx = focalClientX - rect.left - rect.width / 2;
          const cy = focalClientY - rect.top - rect.height / 2;
          setMapPan((prevPan) => {
            const nx = cx - ((cx - prevPan.x) / prevZoom) * nextZoom;
            const ny = cy - ((cy - prevPan.y) / prevZoom) * nextZoom;
            return clampPan(nx, ny, nextZoom);
          });
        } else {
          setMapPan((prevPan) => {
            const ratio = nextZoom / prevZoom;
            return clampPan(prevPan.x * ratio, prevPan.y * ratio, nextZoom);
          });
        }
        return nextZoom;
      });
    },
    [clampPan]
  );

  const resetMapView = useCallback(() => {
    setMapZoom(1);
    setMapPan({ x: 0, y: 0 });
  }, []);

  const handleMapWheel = useCallback(
    (e: React.WheelEvent<HTMLElement>) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
      applyZoom(mapZoom * factor, e.clientX, e.clientY);
    },
    [applyZoom, mapZoom]
  );

  const handleMapPointerDown = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (e.button !== 0 || mapZoom <= 1) return;
      panDragRef.current = {
        active: true,
        startX: e.clientX,
        startY: e.clientY,
        origX: mapPan.x,
        origY: mapPan.y,
        moved: false,
      };
    },
    [mapPan.x, mapPan.y, mapZoom]
  );

  const handleMapPointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (!panDragRef.current.active) return;
      const dx = e.clientX - panDragRef.current.startX;
      const dy = e.clientY - panDragRef.current.startY;
      if (!panDragRef.current.moved) {
        if (Math.hypot(dx, dy) <= 5) return;
        panDragRef.current.moved = true;
        setIsPanning(true);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
      setMapPan(clampPan(panDragRef.current.origX + dx, panDragRef.current.origY + dy, mapZoom));
    },
    [clampPan, mapZoom]
  );

  const handleMapPointerUp = useCallback((e: React.PointerEvent<HTMLElement>) => {
    if (!panDragRef.current.active) return;
    panDragRef.current.active = false;
    setIsPanning(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    window.setTimeout(() => {
      panDragRef.current.moved = false;
    }, 0);
  }, []);

  // Site Directory Filters (inside modal)
  const [selectedCategory, setSelectedCategory] = useState<"all" | SiteCategory>("all");
  const [query, setQuery] = useState("");
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // First-visit opening intro check
  useEffect(() => {
    try {
      const seen = window.localStorage.getItem(INTRO_SEEN_KEY);
      if (!seen) {
        setIntroOpen(true);
      }
    } catch {
      // ignore storage restrictions
    }
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    function onKeyDown(ev: KeyboardEvent) {
      if (ev.key === "Escape" && activeModal !== null) {
        setActiveModal(null);
        return;
      }
      if (activeModal !== null || introOpen || voyageModalOpen) return;
      const target = ev.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      if (ev.key === "+" || ev.key === "=") {
        applyZoom(mapZoom + 0.25);
      } else if (ev.key === "-") {
        applyZoom(mapZoom - 0.25);
      } else if (ev.key === "0") {
        resetMapView();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeModal, introOpen, voyageModalOpen, applyZoom, mapZoom, resetMapView]);

  const activeBundle =
    bundles.find((b) => b.assignment.id === selectedId) ?? bundles[0] ?? null;

  const realmConfigByKey = useMemo(() => {
    const map = new Map<string, EffectiveRealmManifest["realms"][number]>();
    for (const row of realmManifest?.realms ?? []) {
      map.set(row.realm_key, row);
    }
    return map;
  }, [realmManifest]);

  const realmStates = useMemo(() => {
    const base = computeWorldRealmStates(bundles, certifications, licensedRealms);
    if (realmConfigByKey.size === 0) return base;
    return base
      .filter((st) => {
        const cfg = realmConfigByKey.get(st.realm.key);
        if (!cfg) return true;
        return !(cfg.status === "hidden" && !cfg.effective_accessible);
      })
      .map((st) => {
        const cfg = realmConfigByKey.get(st.realm.key);
        if (!cfg) return st;
        const accessible =
          cfg.effective_accessible ?? (cfg.status === "open" || cfg.status === "beta");
        return {
          ...st,
          realm: {
            ...st.realm,
            name: cfg.display_name || st.realm.name,
            subject: cfg.subtitle || st.realm.subject,
            directSiteUrl: accessible
              ? cfg.direct_site_url || st.realm.directSiteUrl
              : undefined,
          },
        };
      });
  }, [bundles, certifications, licensedRealms, realmConfigByKey]);

  const studySummary = useMemo(
    () => computeStudySummary(bundles, certifications, licensedRealms),
    [bundles, certifications, licensedRealms]
  );

  const activeSites = useMemo(() => sites.filter((s) => s.is_active), [sites]);

  const filteredSites = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activeSites.filter((site) => {
      const matchesCategory = selectedCategory === "all" || site.category === selectedCategory;
      const matchesQuery =
        q.length === 0 ||
        site.title.toLowerCase().includes(q) ||
        (site.description ?? "").toLowerCase().includes(q) ||
        site.slug.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [activeSites, selectedCategory, query]);

  const openRealmStates = useMemo(
    () =>
      realmStates.filter((st) => {
        if (Boolean(st.realm.directSiteUrl)) return true;
        const realmCfg = realmConfigByKey.get(st.realm.key);
        if (!realmCfg) return false;
        const accessible =
          realmCfg.effective_accessible ??
          (realmCfg.status === "open" || realmCfg.status === "beta");
        return accessible && (realmCfg.status === "open" || realmCfg.status === "beta");
      }),
    [realmStates, realmConfigByKey]
  );

  const displayedRealmStates = useMemo(() => {
    if (!openOnlyMode) return realmStates;
    return openRealmStates.length > 0 ? openRealmStates : realmStates;
  }, [openOnlyMode, openRealmStates, realmStates]);

  const atlasDisplayedRealmStates = useMemo(() => {
    if (!earthOnlyMode) return displayedRealmStates;
    return realmStates.filter((st) => EARTH_ONLY_REALM_KEYS.has(st.realm.key));
  }, [earthOnlyMode, displayedRealmStates, realmStates]);

  const displayedRealmKeySet = useMemo(
    () => new Set(atlasDisplayedRealmStates.map((st) => st.realm.key)),
    [atlasDisplayedRealmStates]
  );

  const handleToggleEarthOnlyMode = useCallback(
    (nextEarthOnly: boolean) => {
      setEarthOnlyMode(nextEarthOnly);
      if (nextEarthOnly) {
        setSelectedRegion("all");
        if (!EARTH_ONLY_REALM_KEYS.has(selectedRealmKey)) {
          setSelectedRealmKey("network");
        }
      }
    },
    [selectedRealmKey]
  );

  useEffect(() => {
    if (!openOnlyMode) return;
    if (
      displayedRealmStates.length > 0 &&
      !displayedRealmStates.some((st) => st.realm.key === selectedRealmKey)
    ) {
      setSelectedRealmKey(displayedRealmStates[0].realm.key);
    }
  }, [openOnlyMode, displayedRealmStates, selectedRealmKey]);

  const regionCounts = useMemo(() => {
    const counts: Record<RealmRegionId, number> = {
      all: displayedRealmStates.length,
      secura: 0,
      hexaris: 0,
      asciia: 0,
      boolia: 0,
      logica: 0,
      langlia: 0,
    };
    for (const st of displayedRealmStates) {
      counts[REALM_REGION_BY_KEY[st.realm.key]] += 1;
    }
    return counts;
  }, [displayedRealmStates]);

  const filteredRealmStates = useMemo(() => {
    if (selectedRegion === "all") return displayedRealmStates;
    return displayedRealmStates.filter(
      (st) => REALM_REGION_BY_KEY[st.realm.key] === selectedRegion
    );
  }, [displayedRealmStates, selectedRegion]);

  const focusMapPoint = useCallback(
    (pctX: number, pctY: number, zoom: number) => {
      if (zoom <= 1.01) {
        setMapZoom(1);
        setMapPan({ x: 0, y: 0 });
        return;
      }
      const rect = mapViewportRef.current?.getBoundingClientRect();
      const w = rect?.width ?? 1280;
      const h = rect?.height ?? 800;
      const clampedZoom = Math.max(1, Math.min(2.5, Number(zoom.toFixed(2))));
      const rawX = ((50 - pctX) / 100) * w * clampedZoom;
      const rawY = ((50 - pctY) / 100) * h * clampedZoom;
      setMapZoom(clampedZoom);
      setMapPan(clampPan(rawX, rawY, clampedZoom));
    },
    [clampPan]
  );

  function handleSelectRegion(regionId: RealmRegionId) {
    setSelectedRegion(regionId);
    const meta = REALM_REGIONS.find((r) => r.id === regionId);
    if (meta && mapViewMode === "atlas2d") {
      focusMapPoint(meta.mapFocus.x, meta.mapFocus.y, meta.mapFocus.zoom);
    }
    if (regionId !== "all" && REALM_REGION_BY_KEY[selectedRealmKey] !== regionId) {
      const firstInRegion = realmStates.find(
        (st) => REALM_REGION_BY_KEY[st.realm.key] === regionId
      );
      if (firstInRegion) {
        handleSelectRealm(firstInRegion.realm.key, false);
      }
    }
  }

  function handleSwitchTo2D(targetRealm?: RealmKey) {
    const key = targetRealm ?? selectedRealmKey;
    handleSelectRealm(key, true);
    handleSetMapViewMode("atlas2d");
    const pt = REALM_MAP_COORDS[key];
    if (pt) {
      window.setTimeout(() => {
        focusMapPoint(pt.x, pt.y, 1.55);
      }, 40);
    }
  }

  const selectedRealmState =
    realmStates.find((r) => r.realm.key === selectedRealmKey) ?? realmStates[0];
  const selectedBriefing = REALM_BRIEFINGS[selectedRealmKey];
  const selectedRealmCharacters = useMemo(
    () => getCharactersByRealm(selectedRealmKey as StoryRealmKey),
    [selectedRealmKey]
  );
  const selectedRealmGuild = useMemo(
    () => getGuildByRealm(selectedRealmKey as StoryRealmKey),
    [selectedRealmKey]
  );

  const selectedRealmResources = useMemo(() => {
    const units = realmManifest?.units ?? [];
    return units
      .filter((u) => {
        if (u.realm_key !== selectedRealmKey) return false;
        if (!(u.effective_visible ?? u.is_visible)) return false;
        if (u.unit_type !== "guide" && u.unit_type !== "chapter") return false;
        const payload = u.payload ?? {};
        const hasUrl =
          typeof payload.resourceUrl === "string" && payload.resourceUrl.trim().length > 0;
        const hasBody =
          typeof payload.body === "string" && payload.body.trim().length > 0;
        return hasUrl || hasBody;
      })
      .sort((a, b) => a.sort_order - b.sort_order);
  }, [realmManifest, selectedRealmKey]);

  const primarySite = activeSites[0] ?? null;
  const openLaunchUrl =
    selectedRealmState.realm.directSiteUrl ?? primarySite?.url ?? "https://ping9.compazplay.com";

  function handleCompleteIntro() {
    setIntroOpen(false);
    try {
      window.localStorage.setItem(INTRO_SEEN_KEY, "1");
    } catch {
      // ignore
    }
  }

  function handleSelectRealm(realmKey: RealmKey, openDialogue = true) {
    setSelectedRealmKey(realmKey);
    if (openDialogue) setDialogueVisible(true);
    const matching = bundles.find((b) => matchBundleToRealmKey(b) === realmKey);
    if (matching) {
      setSelectedId(matching.assignment.id);
    }
  }

  function handleEnterRealmDetail(realmKey: RealmKey) {
    handleSelectRealm(realmKey, false);
    const matching = bundles.find((b) => matchBundleToRealmKey(b) === realmKey);
    if (matching) {
      setActiveModal("roadmap");
    } else {
      const directUrl =
        realmStates.find((st) => st.realm.key === realmKey)?.realm.directSiteUrl;
      if (directUrl && typeof window !== "undefined") {
        window.open(directUrl, "_blank", "noopener,noreferrer");
      }
    }
  }

  function handleGrantLicense(realmKey: RealmKey) {
    setLicensedRealms((prev) => {
      const next = new Set(prev);
      next.add(realmKey);
      return next;
    });
    setFeedbackBanner(
      `${EXPLORER_REALMS[realmKey].stageCertTitle} 인증이 반영되었습니다. 나의 서재에서 확인해 보세요.`
    );
  }

  function applyLocalUpdate(
    assignmentId: string,
    stepKey: string,
    status: StepStatus,
    note: string
  ) {
    setBundles((prev) =>
      prev.map((bundle) => {
        if (bundle.assignment.id !== assignmentId) return bundle;
        const nextSteps: MergedRoadmapStep[] = bundle.steps.map((step) => {
          if (step.key !== stepKey) return step;
          const effectiveStatus: StepStatus = step.ping9Passed ? "completed" : status;
          return {
            ...step,
            status,
            effectiveStatus,
            isOverdue: effectiveStatus === "completed" ? false : step.isOverdue,
            studentNote: note || null,
            completedAt:
              effectiveStatus === "completed"
                ? step.completedAt ?? new Date().toISOString()
                : null,
          };
        });
        const total = nextSteps.length;
        const completed = nextSteps.filter((s) => s.effectiveStatus === "completed").length;
        const inProgress = nextSteps.filter((s) => s.effectiveStatus === "in_progress").length;
        const blocked = nextSteps.filter((s) => s.effectiveStatus === "blocked").length;
        const overdue = nextSteps.filter((s) => s.isOverdue).length;
        const nextStep = nextSteps.find((s) => s.effectiveStatus !== "completed") ?? null;
        return {
          ...bundle,
          steps: nextSteps,
          stats: {
            total,
            completed,
            inProgress,
            blocked,
            overdue,
            percent: total > 0 ? Math.round((completed / total) * 100) : 0,
            nextStep,
          },
        };
      })
    );
  }

  function handleSaveStep(step: MergedRoadmapStep, nextStatus: StepStatus) {
    if (!activeBundle) return;
    const note = noteDrafts[step.key] ?? step.studentNote ?? "";
    setFeedbackBanner(null);

    applyLocalUpdate(activeBundle.assignment.id, step.key, nextStatus, note);

    if (isPreviewMode) {
      setFeedbackBanner("미리보기 모드에 탐험 기록이 반영되었습니다.");
      return;
    }

    startTransition(async () => {
      const res = await updateMyStepProgress({
        studentRoadmapId: activeBundle.assignment.id,
        stepId: step.stepId,
        progressId: step.progressId,
        status: nextStatus,
        studentNote: note,
      });
      setFeedbackBanner(res.message);
    });
  }

  const totalSteps = studySummary.totalAssignedSteps || 1;
  const stepPct = Math.min(100, Math.round((studySummary.totalCompletedSteps / totalSteps) * 100));
  const openPct = Math.round((openRealmStates.length / REALM_ORDER.length) * 100);
  const stagePct = Math.min(100, studySummary.stageCertCount * 20);
  const offlinePct = Math.min(100, studySummary.offlineCertCount * 25);

  return (
    <main className="portal-slg-stage" aria-label="컴파즈 성해 지도 · 아스트롤라베 환성">
      {userTestMode && (
        <div
          role="status"
          className="fixed top-2 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 rounded-full border border-amber-400/70 bg-[#1a130b]/95 px-3.5 py-1.5 text-xs font-semibold text-amber-200 shadow-[0_8px_28px_rgba(0,0,0,0.65)] backdrop-blur-md whitespace-nowrap"
        >
          <span className="inline-flex items-center gap-1.5">
            <Eye className="h-3.5 w-3.5 text-amber-400 shrink-0" />
            <span>사용자 모드 테스트 중 (일반 학생 시점)</span>
          </span>
          <button
            type="button"
            onClick={() => {
              disableUserTestMode();
              window.location.assign("/admin");
            }}
            className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-bold text-[#1a130b] transition hover:bg-amber-300 cursor-pointer"
          >
            관리자 모드로 복귀
          </button>
        </div>
      )}
      {/* 1. Full-Bleed Main World Canvas: Star Sea Map / 3D Globe / 2D Strategic Atlas */}
      {mapViewMode === "starsea" ? (
        <section
          className="absolute inset-0 overflow-y-auto bg-[#0a0f14] pt-[112px] pb-[88px] px-3 sm:px-6 flex flex-col items-center"
          aria-label="컴파즈 성해 지도"
        >
          <div className="w-full max-w-5xl my-auto">
            <StarSeaMap
              selectedPlanetKey={selectedStarSeaPlanet}
              onSelectPlanet={(planetKey) => {
                setSelectedStarSeaPlanet(planetKey);
                if (planetKey === "earth") {
                  setSelectedRegion("all");
                  handleSelectRealm("network", false);
                } else if (
                  planetKey === "secura" ||
                  planetKey === "hexaris" ||
                  planetKey === "asciia" ||
                  planetKey === "boolia" ||
                  planetKey === "logica" ||
                  planetKey === "langlia"
                ) {
                  setSelectedRegion(planetKey);
                  const firstInPlanet = realmStates.find(
                    (st) => REALM_REGION_BY_KEY[st.realm.key] === planetKey
                  );
                  if (firstInPlanet) {
                    handleSelectRealm(firstInPlanet.realm.key, false);
                  }
                }
              }}
              onOpenShelter={() => router.push("/shelter")}
              onOpenEarthGlobe={() => handleSetMapViewMode("globe3d")}
              onOpenVoyage={(planetKey) => {
                const validKeys: readonly string[] = [
                  "secura",
                  "hexaris",
                  "asciia",
                  "boolia",
                  "logica",
                  "langlia",
                ];
                setVoyagePlanetKey(
                  planetKey && validKeys.includes(planetKey)
                    ? (planetKey as VoyagePlanetKey)
                    : null
                );
                setVoyageModalOpen(true);
              }}
            />
          </div>
        </section>
      ) : mapViewMode === "globe3d" ? (
        <section
          className="absolute inset-0 overflow-hidden bg-[#0a0d12]"
          aria-label="compazplay 지구 3D 지구본"
        >
          <PortalMainGlobe
            realmStates={displayedRealmStates}
            selectedRealmKey={selectedRealmKey}
            selectedRegion={earthOnlyMode ? "all" : selectedRegion}
            shortLabels={REALM_SHORT_LABELS}
            earthOnly={earthOnlyMode}
            onSelectRealm={(key) => handleSelectRealm(key, true)}
            onOpenAstrolabe={() => setActiveModal("hq")}
            onOpenShelter={() => router.push("/shelter")}
            onOpenLanglia={() => router.push("/langlia")}
            onOpenStarSea={() => handleSetMapViewMode("starsea")}
            onOpenVoyage={() => {
              setVoyagePlanetKey(null);
              setVoyageModalOpen(true);
            }}
            onSwitchTo2D={handleSwitchTo2D}
          />
        </section>
      ) : (
      <section
        ref={mapViewportRef}
        onWheel={handleMapWheel}
        onPointerDown={handleMapPointerDown}
        onPointerMove={handleMapPointerMove}
        onPointerUp={handleMapPointerUp}
        onPointerCancel={handleMapPointerUp}
        onDoubleClick={(e) => {
          if ((e.target as HTMLElement).closest("button")) return;
          if (mapZoom > 1.15) resetMapView();
          else applyZoom(1.75, e.clientX, e.clientY);
        }}
        className={`absolute inset-0 overflow-hidden bg-[#122021] touch-none select-none ${
          mapZoom > 1 ? (isPanning ? "cursor-grabbing" : "cursor-grab") : ""
        }`}
        aria-label="compazplay 세계 지도"
      >
        <div
          className={`absolute inset-0 flex items-center justify-center ${isPanning ? "" : "transition-transform duration-200 ease-out"}`}
          style={{
            transform: `translate3d(${mapPan.x}px, ${mapPan.y}px, 0) scale(${mapZoom})`,
            transformOrigin: "center center",
          }}
        >
          {/* Single Centered 1376/768 Aspect-Locked Stage (keeps full illustrated frame & all 16 realms visible without viewport cropping) */}
          <div
            className="relative shrink-0 shadow-[0_18px_60px_rgba(0,0,0,0.65)] ring-1 ring-[#d4a657]/30"
            style={{
              width: "min(98vw, calc((100dvh - 56px) * 1376 / 768))",
              aspectRatio: "1376 / 768",
            }}
          >
            <img
              src="/images/portal-world-map-v2.jpg"
              alt="compazplay 대항해 세계 지도"
              draggable={false}
              className="absolute inset-0 h-full w-full object-fill pointer-events-none"
            />
            <div className="portal-slg-grid pointer-events-none absolute inset-0" aria-hidden="true" />

            {/* Ocean Watermark Labels (비나리아 대양 · Earth-Only / 6대 길드 행성 해역 · Full 16) */}
            <div className="pointer-events-none absolute inset-0 select-none" aria-hidden="true">
              {(earthOnlyMode
                ? [{ label: "비나리아 대양", sub: "Binaria Ocean · 지구 공통 기초", x: 50, y: 63 }]
                : [
                    { label: "비나리아 대양", sub: "Binaria Ocean", x: 50, y: 62 },
                    { label: "아스키아 권역", sub: "Asciia · 프론트", x: 60, y: 15 },
                    { label: "불리아 권역", sub: "Boolia · 풀스택", x: 35, y: 33 },
                    { label: "헥사리스 권역", sub: "Hexaris · 인프라", x: 33, y: 66 },
                    { label: "로지카 권역", sub: "Logica · 데이터", x: 72, y: 38 },
                    { label: "시큐라 권역", sub: "Secura · 보안", x: 62, y: 86 },
                    { label: "프로토콜라 항로", sub: "Protocola Route", x: 50, y: 71 },
                  ]
              ).map((sea) => (
                <div
                  key={sea.label}
                  style={{ left: `${sea.x}%`, top: `${sea.y}%`, transform: "translate(-50%, -50%)" }}
                  className="absolute text-center opacity-55"
                >
                  <div className="font-display text-[11px] sm:text-xs font-bold tracking-[0.18em] text-[#f0c97a]/80 drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
                    {sea.label}
                  </div>
                  <div className="font-mono text-[8.5px] tracking-wider text-[#d9c8ae]/65">
                    {sea.sub}
                  </div>
                </div>
              ))}
            </div>

            {/* Nautical Routes, Prerequisite Paths, Peninsula Overland Connectors & Central 8-Direction Astrolabe Ring Overlay */}
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full"
              viewBox="0 0 1376 768"
              preserveAspectRatio="xMidYMid meet"
              aria-hidden="true"
            >
              {/* 8-Way Stone Arch Spokes & Astrolabe True Concentric Rings (cx=688, cy=384) */}
              <circle
                cx={ASTROLABE_CX}
                cy={ASTROLABE_CY}
                r={56}
                fill="none"
                stroke="rgba(240, 201, 122, 0.34)"
                strokeWidth={2.2}
                strokeDasharray="10 7"
                vectorEffect="non-scaling-stroke"
              />
              <circle
                cx={ASTROLABE_CX}
                cy={ASTROLABE_CY}
                r={88}
                fill="none"
                stroke="rgba(212, 166, 87, 0.22)"
                strokeWidth={1.8}
                vectorEffect="non-scaling-stroke"
              />
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                return (
                  <line
                    key={`spoke-${deg}`}
                    x1={ASTROLABE_CX + Math.cos(rad) * 28}
                    y1={ASTROLABE_CY + Math.sin(rad) * 28}
                    x2={ASTROLABE_CX + Math.cos(rad) * 94}
                    y2={ASTROLABE_CY + Math.sin(rad) * 94}
                    stroke="rgba(240, 201, 122, 0.26)"
                    strokeWidth={1.6}
                    vectorEffect="non-scaling-stroke"
                  />
                );
              })}

              {/* Hub Nautical Routes (Astrolabe -> Displayed Realms) */}
              {atlasDisplayedRealmStates.map((st) => {
                const key = st.realm.key;
                const pt = REALM_MAP_COORDS[key];
                const sx = toMapSvgX(pt.x);
                const sy = toMapSvgY(pt.y);
                const isOpen = Boolean(st.realm.directSiteUrl);
                const isAssigned = Boolean(st.bundle);
                const inRegion =
                  selectedRegion === "all" || REALM_REGION_BY_KEY[key] === selectedRegion;
                const mx = (ASTROLABE_CX + sx) / 2;
                const my = (ASTROLABE_CY + sy) / 2 - 20;
                return (
                  <path
                    key={`route-${key}`}
                    d={`M ${ASTROLABE_CX} ${ASTROLABE_CY} Q ${mx} ${my} ${sx} ${sy}`}
                    opacity={inRegion ? (isOpen || isAssigned ? 1 : 0.6) : 0.14}
                    stroke={isAssigned && !isOpen ? "#f0c97a" : undefined}
                    strokeDasharray={isAssigned && !isOpen ? "none" : undefined}
                    className={isOpen ? "portal-slg-route portal-slg-route-open" : "portal-slg-route"}
                  />
                );
              })}

              {/* Inter-Continent Prerequisite Routes (st.realm.prereqs) */}
              {atlasDisplayedRealmStates.map((st) => {
                const targetKey = st.realm.key;
                const targetPt = REALM_MAP_COORDS[targetKey];
                const parentKey = REALM_LANDFORM_BY_KEY[targetKey].parent;
                return st.realm.prereqs.map((prereqKey) => {
                  if (parentKey === prereqKey) return null;
                  if (!displayedRealmKeySet.has(prereqKey)) return null;
                  const sourcePt = REALM_MAP_COORDS[prereqKey];
                  if (!sourcePt) return null;
                  const x1 = toMapSvgX(sourcePt.x);
                  const y1 = toMapSvgY(sourcePt.y);
                  const x2 = toMapSvgX(targetPt.x);
                  const y2 = toMapSvgY(targetPt.y);
                  const dx = x2 - x1;
                  const dy = y2 - y1;
                  const dist = Math.hypot(dx, dy) || 1;
                  const curveOffset = Math.min(34, dist * 0.14);
                  const cx = (x1 + x2) / 2 - (dy / dist) * curveOffset;
                  const cy = (y1 + y2) / 2 + (dx / dist) * curveOffset;
                  const isHighlighted =
                    selectedRealmKey === targetKey || selectedRealmKey === prereqKey;
                  const inRegion =
                    selectedRegion === "all" ||
                    REALM_REGION_BY_KEY[targetKey] === selectedRegion ||
                    REALM_REGION_BY_KEY[prereqKey] === selectedRegion;
                  return (
                    <path
                      key={`prereq-${prereqKey}-${targetKey}`}
                      d={`M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`}
                      fill="none"
                      stroke={isHighlighted ? "#f0c97a" : "rgba(212, 166, 87, 0.34)"}
                      strokeWidth={isHighlighted ? 2.6 : 1.3}
                      strokeDasharray={isHighlighted ? "none" : "4 6"}
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                      opacity={isHighlighted ? 0.96 : inRegion ? 0.55 : 0.1}
                      style={
                        isHighlighted
                          ? { filter: "drop-shadow(0 0 6px rgba(240, 201, 122, 0.72))" }
                          : undefined
                      }
                    />
                  );
                });
              })}

              {/* Peninsula Overland Connectors (e.g., virtualization <-> linux) */}
              {atlasDisplayedRealmStates.map((st) => {
                const key = st.realm.key;
                const landformAssign = REALM_LANDFORM_BY_KEY[key];
                if (landformAssign.landform !== "peninsula" || !landformAssign.parent) return null;
                const parentKey = landformAssign.parent;
                if (!displayedRealmKeySet.has(parentKey)) return null;
                const pt = REALM_MAP_COORDS[key];
                const parentPt = REALM_MAP_COORDS[parentKey];
                if (!parentPt) return null;
                const x1 = toMapSvgX(parentPt.x);
                const y1 = toMapSvgY(parentPt.y);
                const x2 = toMapSvgX(pt.x);
                const y2 = toMapSvgY(pt.y);
                const isHighlighted =
                  selectedRealmKey === key || selectedRealmKey === parentKey;
                const inRegion =
                  selectedRegion === "all" ||
                  REALM_REGION_BY_KEY[key] === selectedRegion ||
                  REALM_REGION_BY_KEY[parentKey] === selectedRegion;
                return (
                  <line
                    key={`peninsula-${parentKey}-${key}`}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={isHighlighted ? "#f0c97a" : "#e29d47"}
                    strokeWidth={isHighlighted ? 3.8 : 3.0}
                    strokeDasharray="8 5"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                    opacity={isHighlighted ? 1 : inRegion ? 0.85 : 0.22}
                    style={{
                      filter: isHighlighted
                        ? "drop-shadow(0 0 7px rgba(240, 201, 122, 0.85))"
                        : "drop-shadow(0 0 4px rgba(226, 157, 71, 0.45))",
                    }}
                  />
                );
              })}

              {/* Planned / Unopen Continent Coastal Silhouette Halos */}
              {atlasDisplayedRealmStates.map((st, idx) => {
                const key = st.realm.key;
                const isOpen = Boolean(st.realm.directSiteUrl);
                if (isOpen) return null;
                const pt = REALM_MAP_COORDS[key];
                const sx = toMapSvgX(pt.x);
                const sy = toMapSvgY(pt.y);
                const landformId = getRealmLandform(key).id;
                const { rx, ry } = getLandformSilhouetteRadii(landformId);
                const tiltDeg = ((idx * 17) % 25) - 12;
                const isSelected = selectedRealmKey === key;
                const inRegion =
                  selectedRegion === "all" || REALM_REGION_BY_KEY[key] === selectedRegion;
                return (
                  <g
                    key={`silhouette-${key}`}
                    transform={`translate(${sx} ${sy}) rotate(${tiltDeg})`}
                    opacity={inRegion ? (isSelected ? 1 : 0.88) : 0.16}
                  >
                    <ellipse
                      cx={0}
                      cy={0}
                      rx={rx}
                      ry={ry}
                      fill={isSelected ? "rgba(240, 201, 122, 0.14)" : "rgba(240, 201, 122, 0.08)"}
                      stroke={isSelected ? "rgba(255, 242, 198, 0.7)" : "rgba(240, 201, 122, 0.36)"}
                      strokeWidth={isSelected ? 1.8 : 1.3}
                      strokeDasharray="5 4"
                      vectorEffect="non-scaling-stroke"
                    />
                    <ellipse
                      cx={0}
                      cy={0}
                      rx={rx * 0.72}
                      ry={ry * 0.68}
                      fill="none"
                      stroke="rgba(240, 201, 122, 0.22)"
                      strokeWidth={1}
                      strokeDasharray="2 4"
                      vectorEffect="non-scaling-stroke"
                    />
                  </g>
                );
              })}

              {/* Astral Fold (성좌의 틈) Celestial Orbit Arc — Antique Armillary Sphere Layer */}
              <defs>
                <linearGradient id="celestial-orbit-grad" x1="12%" y1="30%" x2="100%" y2="20%">
                  <stop offset="0%" stopColor="#f0c97a" stopOpacity="0.06" />
                  <stop offset="28%" stopColor="#f0c97a" stopOpacity="0.46" />
                  <stop offset="62%" stopColor="#fff3cc" stopOpacity="0.95" />
                  <stop offset="86%" stopColor="#f0c97a" stopOpacity="0.52" />
                  <stop offset="100%" stopColor="#f0c97a" stopOpacity="0.08" />
                </linearGradient>
                <linearGradient id="celestial-orbit-rail-grad" x1="12%" y1="32%" x2="100%" y2="22%">
                  <stop offset="0%" stopColor="#f0c97a" stopOpacity="0.03" />
                  <stop offset="35%" stopColor="#f0c97a" stopOpacity="0.28" />
                  <stop offset="62%" stopColor="#fff3cc" stopOpacity="0.62" />
                  <stop offset="100%" stopColor="#f0c97a" stopOpacity="0.04" />
                </linearGradient>
                <radialGradient id="celestial-satellite-halo" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#fff3cc" stopOpacity="0.34" />
                  <stop offset="52%" stopColor="#f0c97a" stopOpacity="0.1" />
                  <stop offset="100%" stopColor="#0e1526" stopOpacity="0" />
                </radialGradient>
              </defs>

              <g aria-hidden="true">
                {/* Soft celestial glow behind the orbiting satellite */}
                <circle
                  cx={CELESTIAL_SATELLITE_SVG.x}
                  cy={CELESTIAL_SATELLITE_SVG.y}
                  r={64}
                  fill="url(#celestial-satellite-halo)"
                />

                {/* Outer fine hairline celestial arc */}
                <path
                  d={`M ${CELESTIAL_ORBIT_P0.x - 4} ${CELESTIAL_ORBIT_P0.y - 7} Q ${CELESTIAL_ORBIT_PC.x} ${CELESTIAL_ORBIT_PC.y - 7} ${CELESTIAL_ORBIT_P1.x} ${CELESTIAL_ORBIT_P1.y - 7}`}
                  fill="none"
                  stroke="url(#celestial-orbit-rail-grad)"
                  strokeWidth={1}
                  strokeDasharray="2 7"
                  vectorEffect="non-scaling-stroke"
                />

                {/* Primary moonlight-brass elliptical orbit arc */}
                <path
                  d={`M ${CELESTIAL_ORBIT_P0.x} ${CELESTIAL_ORBIT_P0.y} Q ${CELESTIAL_ORBIT_PC.x} ${CELESTIAL_ORBIT_PC.y} ${CELESTIAL_ORBIT_P1.x} ${CELESTIAL_ORBIT_P1.y}`}
                  fill="none"
                  stroke="url(#celestial-orbit-grad)"
                  strokeWidth={1.75}
                  strokeDasharray="8 5 2 5"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                  style={{ filter: "drop-shadow(0 0 5px rgba(255, 243, 204, 0.42))" }}
                />

                {/* Parallel inner companion orbit rail */}
                <path
                  d={`M ${CELESTIAL_ORBIT_P0.x + 5} ${CELESTIAL_ORBIT_P0.y + 9} Q ${CELESTIAL_ORBIT_PC.x} ${CELESTIAL_ORBIT_PC.y + 10} ${CELESTIAL_ORBIT_P1.x} ${CELESTIAL_ORBIT_P1.y + 9}`}
                  fill="none"
                  stroke="url(#celestial-orbit-rail-grad)"
                  strokeWidth={1.1}
                  strokeDasharray="3 6"
                  vectorEffect="non-scaling-stroke"
                />

                {/* Astronomical degree ticks perpendicular to the orbit curve */}
                {CELESTIAL_ORBIT_TICKS.map((tick) => (
                  <line
                    key={tick.key}
                    x1={tick.x1}
                    y1={tick.y1}
                    x2={tick.x2}
                    y2={tick.y2}
                    stroke={tick.isMajor ? "rgba(255, 243, 204, 0.72)" : "rgba(240, 201, 122, 0.36)"}
                    strokeWidth={tick.isMajor ? 1.25 : 0.9}
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                  />
                ))}

                {/* Subtle celestial starlight dots along the orbital corridor */}
                {CELESTIAL_STAR_POINTS.map((star) => (
                  <g key={star.key} opacity={star.opacity}>
                    <circle cx={star.cx} cy={star.cy} r={star.r} fill="#fff3cc" />
                    {star.r >= 1.8 && (
                      <>
                        <line
                          x1={star.cx - 4.5}
                          y1={star.cy}
                          x2={star.cx + 4.5}
                          y2={star.cy}
                          stroke="#fff3cc"
                          strokeWidth={0.75}
                          opacity={0.75}
                        />
                        <line
                          x1={star.cx}
                          y1={star.cy - 4.5}
                          x2={star.cx}
                          y2={star.cy + 4.5}
                          stroke="#fff3cc"
                          strokeWidth={0.75}
                          opacity={0.75}
                        />
                      </>
                    )}
                  </g>
                ))}
              </g>
            </svg>

            {/* Central CompaZ HQ (Astrolabe Ring Center) Marker */}
            <button
              type="button"
              onClick={() => {
                if (panDragRef.current.moved) return;
                setActiveModal("hq");
              }}
              style={{
                left: "50%",
                top: "50%",
                transform: `translate(-50%, -50%) scale(${(1 / Math.pow(mapZoom, 0.55)).toFixed(3)})`,
              }}
              title="아스트롤라베 환성 · 세계의 중심 거점 (길드 전당 · 생츄어리 · 지구 탐사)"
              className="absolute z-10 flex flex-col items-center gap-1 cursor-pointer group"
            >
              <span className="rounded-full p-0.5 border-2 border-[#f0c97a] bg-[#16100b]/92 shadow-[0_6px_18px_rgba(0,0,0,0.65)] transition group-hover:scale-105">
                <CompassLogo className="w-10 h-10" />
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[#d4a657]/60 bg-[#140f0b]/92 px-2.5 py-0.5 text-[11px] font-bold text-[#f0c97a] shadow-lg whitespace-nowrap">
                <span>아스트롤라베 환성</span>
                <span className="rounded bg-[#d4a657]/25 px-1 text-[9.5px] text-[#fff2c6]">중심 거점 · 생츄어리</span>
              </span>
            </button>

            {/* Orbiting Shelter Satellite Marker (성좌의 틈 · 이면 차원 궤도 위성) */}
            <button
              type="button"
              onClick={() => {
                if (panDragRef.current.moved) return;
                setActiveModal("shelter");
              }}
              style={{
                left: `${CELESTIAL_SATELLITE_PCT.x.toFixed(2)}%`,
                top: `${CELESTIAL_SATELLITE_PCT.y.toFixed(2)}%`,
                transform: `translate(-50%, -50%) scale(${(1 / Math.pow(mapZoom, 0.55)).toFixed(3)})`,
              }}
              aria-label="성좌의 틈 · 이면 차원 궤도 위성 (쉘터) 열기"
              title="성좌의 틈 · 이면 차원 궤도 위성 (지구본 궤도를 도는 달 · 3단계 힌트 · 나의 서재)"
              className="absolute z-20 cursor-pointer group rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#fff3cc]/85"
            >
              <span className="compaz-satellite-float relative flex flex-col items-center">
                {/* Celestial Armillary Medallion (centered directly on the celestial orbit curve) */}
                <span className="relative flex h-14 w-14 items-center justify-center transition-transform duration-300 group-hover:scale-110">
                  {/* Tilted Antique Brass Armillary Double Orbit Rings */}
                  <svg
                    className="pointer-events-none absolute -inset-2 h-[calc(100%+16px)] w-[calc(100%+16px)] overflow-visible"
                    viewBox="0 0 72 72"
                    aria-hidden="true"
                  >
                    <g transform="rotate(-24 36 36)">
                      <ellipse
                        cx="36"
                        cy="36"
                        rx="33"
                        ry="12.5"
                        fill="none"
                        stroke="#f0c97a"
                        strokeWidth="1.35"
                        strokeOpacity="0.88"
                      />
                      <ellipse
                        cx="36"
                        cy="36"
                        rx="28.5"
                        ry="9.5"
                        fill="none"
                        stroke="#fff3cc"
                        strokeWidth="0.85"
                        strokeDasharray="2 3"
                        strokeOpacity="0.6"
                      />
                    </g>
                    <g transform="rotate(18 36 36)">
                      <ellipse
                        cx="36"
                        cy="36"
                        rx="29"
                        ry="10.5"
                        fill="none"
                        stroke="#d4a657"
                        strokeWidth="0.95"
                        strokeDasharray="4 3"
                        strokeOpacity="0.65"
                      />
                    </g>
                    {/* Slowly orbiting tiny brass celestial node */}
                    <g className="compaz-armillary-orbit">
                      <circle cx="36" cy="5.5" r="2.1" fill="#fff3cc" />
                      <circle cx="36" cy="5.5" r="3.6" fill="#f0c97a" fillOpacity="0.28" />
                    </g>
                  </svg>

                  {/* Surrounding Small Stars (✦) */}
                  <span
                    aria-hidden="true"
                    className="compaz-star-twinkle pointer-events-none absolute -top-1.5 -left-2 text-[9px] leading-none text-[#fff3cc] drop-shadow-[0_0_5px_rgba(255,243,204,0.85)]"
                  >
                    ✦
                  </span>
                  <span
                    aria-hidden="true"
                    style={{ animationDelay: "1.1s" }}
                    className="compaz-star-twinkle pointer-events-none absolute -top-0.5 -right-2.5 text-[7.5px] leading-none text-[#f0c97a] drop-shadow-[0_0_4px_rgba(240,201,122,0.8)]"
                  >
                    ✦
                  </span>
                  <span
                    aria-hidden="true"
                    style={{ animationDelay: "2.1s" }}
                    className="compaz-star-twinkle pointer-events-none absolute bottom-0 -left-2.5 text-[7px] leading-none text-[#f0c97a]/90"
                  >
                    ✦
                  </span>

                  {/* Deep Midnight Celestial Sphere Disc */}
                  <span
                    className="relative flex h-11 w-11 items-center justify-center rounded-full border border-[#f0c97a]/85 bg-[#0e1526] shadow-[0_12px_26px_rgba(5,9,18,0.82),0_0_24px_rgba(255,243,204,0.34)]"
                    style={{
                      backgroundImage:
                        "radial-gradient(circle at 32% 28%, rgba(255, 243, 204, 0.24), rgba(14, 21, 38, 0.96) 66%)",
                    }}
                  >
                    {/* Glowing Crescent Moon Core */}
                    <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#fff3cc] bg-gradient-to-br from-[#fff9e2] via-[#f0c97a] to-[#a6762e] shadow-[0_0_16px_rgba(255,243,204,0.85)]">
                      <Moon className="h-4 w-4 text-[#0e1526] fill-[#0e1526]/15" />
                    </span>
                  </span>
                </span>

                {/* Celestial Ribbon / Capsule Badge (differentiated from rectangular continent plates) */}
                <span className="absolute top-full left-1/2 mt-1.5 -translate-x-1/2 flex flex-col items-center rounded-full border border-[#f0c97a]/80 bg-gradient-to-b from-[#131d35]/96 to-[#0b1120]/96 px-3 py-1 shadow-[0_10px_24px_rgba(5,9,18,0.85),0_0_14px_rgba(240,201,122,0.22)] ring-1 ring-[#fff3cc]/20 whitespace-nowrap transition-colors group-hover:border-[#fff3cc]">
                  <span className="text-[8.5px] font-semibold tracking-[0.12em] text-[#f0c97a]/90 leading-none">
                    ✦ 이면 차원 · 궤도 위성
                  </span>
                  <span className="mt-0.5 inline-flex items-center gap-1.5 leading-tight">
                    <span className="font-display text-[11px] font-bold tracking-tight text-[#fff8e1]">
                      성좌의 틈
                    </span>
                    <span className="rounded-full border border-[#f0c97a]/55 bg-[#f0c97a]/18 px-1.5 py-0 text-[9px] font-bold text-[#ffeab3]">
                      쉘터
                    </span>
                  </span>
                </span>
              </span>
            </button>

            {/* Earth-Only Quick Landmarks on 2D Atlas: 지구 탐사 (피토니아·타불라) & 앞바다 석조 워프게이트 */}
            {earthOnlyMode && (
              <>
                <Link
                  href="/expedition/nearfield"
                  style={{
                    left: "34%",
                    top: "50%",
                    transform: `translate(-50%, -50%) scale(${(1 / Math.pow(mapZoom, 0.55)).toFixed(3)})`,
                  }}
                  title="지구 탐사 · 입문 거점 · 피토니아 공방(Python) · 타불라 서고(SQL)"
                  className="absolute z-15 flex flex-col items-center gap-1 group"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#7ee3ca] bg-[#13322c]/95 text-[#7ee3ca] shadow-lg transition group-hover:scale-105">
                    <Footprints className="h-4 w-4" />
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#7ee3ca]/65 bg-[#0e1917]/95 px-2 py-0.5 text-[10.5px] font-bold text-[#dffef6] shadow-lg whitespace-nowrap">
                    <span>지구 탐사</span>
                    <span className="text-[9px] text-[#9ee8d5]">피토니아 · 타불라</span>
                  </span>
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    if (panDragRef.current.moved) return;
                    setVoyagePlanetKey(null);
                    setVoyageModalOpen(true);
                  }}
                  style={{
                    left: "66%",
                    top: "50%",
                    transform: `translate(-50%, -50%) scale(${(1 / Math.pow(mapZoom, 0.55)).toFixed(3)})`,
                  }}
                  title="환성 앞바다 고대 석조 워프게이트 · 리카호 출항 및 6대 길드 행성 이동"
                  className="absolute z-15 flex flex-col items-center gap-1 cursor-pointer group"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#f0c97a] bg-[#21180f]/95 text-[#f0c97a] shadow-lg transition group-hover:scale-105">
                    <Orbit className="h-4 w-4" />
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#f0c97a]/70 bg-[#140f0b]/95 px-2 py-0.5 text-[10.5px] font-bold text-[#fff3d2] shadow-lg whitespace-nowrap">
                    <span>석조 워프게이트</span>
                    <span className="text-[9px] text-[#f0c97a]">리카호 출항</span>
                  </span>
                </button>
              </>
            )}

            {/* Zoom-In Stage 1 Earth Expedition 5-Spot Badges around Astrolabe Ring */}
            {mapZoom >= 1.35 &&
              NEARFIELD_RING_BADGES.map((spot) => (
                <Link
                  key={spot.id}
                  href="/expedition/nearfield"
                  style={{
                    left: `${50 + spot.dx}%`,
                    top: `${50 + spot.dy}%`,
                    transform: `translate(-50%, -50%) scale(${(1 / Math.pow(mapZoom, 0.55)).toFixed(3)})`,
                  }}
                  className="absolute z-10 inline-flex items-center gap-1 rounded-full border border-[#48a894]/70 bg-[#102622]/92 px-2 py-0.5 text-[9.5px] font-semibold text-[#9af0da] shadow-md transition hover:border-[#7ee3ca] hover:bg-[#163630] whitespace-nowrap"
                >
                  <Footprints className="h-2.5 w-2.5 text-[#7ee3ca]" />
                  <span>{spot.label}</span>
                </Link>
              ))}

            {/* Realm Territory Markers */}
            {atlasDisplayedRealmStates.map((st) => {
              const pt = REALM_MAP_COORDS[st.realm.key];
              const isOpen = Boolean(st.realm.directSiteUrl);
              const isSelected = selectedRealmKey === st.realm.key;
              const inRegion =
                selectedRegion === "all" || REALM_REGION_BY_KEY[st.realm.key] === selectedRegion;
              const markerScale = (1 / Math.pow(mapZoom, 0.55)).toFixed(3);
              const landformMeta = getRealmLandform(st.realm.key);
              const ringSizeClass = getLandformRingSizeClass(landformMeta.id);
              const realmCfg = realmConfigByKey.get(st.realm.key);
              const cfgAccessible = realmCfg
                ? (realmCfg.effective_accessible ??
                  (realmCfg.status === "open" || realmCfg.status === "beta"))
                : isOpen;
              const isBeta = realmCfg?.status === "beta" && cfgAccessible;
              const isLocked = realmCfg?.status === "locked" && !cfgAccessible;
              const isNorthPoleTestUi =
                st.realm.key === "git" && !isOpen && !isLocked;
              const badgeLabel = isBeta
                ? "베타"
                : isLocked
                  ? "잠금"
                  : isOpen || (realmCfg?.status === "open" && cfgAccessible)
                    ? "입장"
                    : isNorthPoleTestUi
                      ? "테스트 UI"
                      : st.bundle
                        ? `${st.progressPercent}%`
                        : "예정";
              const badgeClassName = isBeta
                ? "bg-[#e29d47]/28 text-[#ffe3a8] border border-[#f0c97a]/35"
                : isLocked
                  ? "bg-[#631812]/75 text-[#e8a89e] border border-[#9f2d24]/45"
                  : isOpen || (realmCfg?.status === "open" && cfgAccessible)
                    ? "bg-[#48a894]/30 text-[#7ee3ca] border border-[#7ee3ca]/25"
                    : isNorthPoleTestUi
                      ? "bg-[#2f7c6c]/45 text-[#b5f8e5] border border-[#7ee3ca]/55"
                      : st.bundle
                        ? "bg-[#e29d47]/28 text-[#ffe3a8] border border-[#f0c97a]/25"
                        : "bg-[#d4a657]/18 text-[#d4a657] border border-[#d4a657]/20";
              return (
                <button
                  key={st.realm.key}
                  type="button"
                  onClick={() => {
                    if (panDragRef.current.moved) return;
                    handleSelectRealm(st.realm.key, true);
                  }}
                  style={{
                    left: `${pt.x}%`,
                    top: `${pt.y}%`,
                    transform: `translate(-50%, -50%) scale(${markerScale})`,
                  }}
                  aria-label={`${st.realm.name} (${landformMeta.label} · ${st.realm.subject}) 선택`}
                  title={`${getLandformCaption(st.realm.key)} · ${st.realm.subject}`}
                  className={`absolute flex flex-col items-center gap-0.5 cursor-pointer transition-opacity hover:brightness-110 ${
                    isSelected ? "z-20" : "z-10"
                  } ${inRegion ? "opacity-100" : "opacity-25 hover:opacity-80"}`}
                >
                  <span
                    className={`portal-slg-tile ${
                      isSelected
                        ? "portal-slg-tile-active"
                        : isOpen && !isLocked
                          ? "portal-slg-tile-open"
                          : ""
                    }`}
                  >
                    <span
                      className={`relative z-10 flex ${ringSizeClass} items-center justify-center rounded-full border-2 text-[9.5px] font-mono font-extrabold tabular-nums shadow-lg ${
                        isLocked
                          ? "border-[#9f2d24]/80 bg-[#231210]/92 text-[#d99b91]"
                          : isBeta
                            ? "border-[#e29d47] bg-[#241b0f]/95 text-[#ffe3a8]"
                            : isOpen
                              ? "border-[#7ee3ca] bg-[#153932]/95 text-[#7ee3ca]"
                              : "border-[#d4a657]/75 bg-[#18120d]/92 text-[#f0c97a]"
                      }`}
                    >
                      {isOpen ? (
                        <Compass className="h-3.5 w-3.5" />
                      ) : st.bundle ? (
                        `${st.progressPercent}%`
                      ) : (
                        <MapIcon className="h-3 w-3 opacity-80" />
                      )}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#f0c97a]/65 bg-[#0e0a07]/95 px-1.5 py-0.5 shadow-[0_6px_18px_rgba(0,0,0,0.8)] whitespace-nowrap">
                    {(isSelected || mapZoom >= 1.35) &&
                      getGuildByRealm(st.realm.key as StoryRealmKey) && (
                        <span className="rounded bg-[#d4a657]/16 px-1 py-0 text-[8.5px] font-bold text-[#e6c47e]">
                          {
                            GUILD_STYLE_BY_KEY[
                              getGuildByRealm(st.realm.key as StoryRealmKey)!.key
                            ].shortLabel
                          }
                        </span>
                      )}
                    <span
                      className="text-[9.5px] leading-none text-[#e6c47e]/85"
                      aria-hidden="true"
                      title={landformMeta.label}
                    >
                      {landformMeta.icon}
                    </span>
                    <span className="font-display text-[10.5px] sm:text-[11px] font-bold tracking-tight text-[#fffdf6]">
                      {st.realm.name}
                    </span>
                    {(isSelected || mapZoom >= 1.25) &&
                      getCharactersByRealm(st.realm.key as StoryRealmKey).length > 0 && (
                        <span className="text-[9px] text-[#cbb89b]">
                          · {getCharactersByRealm(st.realm.key as StoryRealmKey)[0].name}
                        </span>
                      )}
                    <span className={`rounded px-1 py-0 text-[8.5px] font-extrabold tabular-nums ${badgeClassName}`}>
                      {badgeLabel}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="portal-slg-vignette pointer-events-none absolute inset-0" aria-hidden="true" />
      </section>
      )}

      {/* Map View Mode Toggle (성해 지도 ⇄ 지구 3D ⇄ 지구 2D) + 지구만 보기/전체 16대륙 토글 + 6대 길드 행성 권역 필터 */}
      <div
        className="absolute left-1/2 top-[60px] z-25 -translate-x-1/2 flex flex-wrap items-center justify-center gap-1.5 px-2 max-w-[calc(100vw-24px)] pointer-events-none"
        aria-label="지도 뷰 모드 및 권역 필터"
      >
        <div
          className="pointer-events-auto inline-flex items-center rounded-xl border border-[#d4a657]/50 bg-[#120d0a]/92 p-1 shadow-[0_8px_24px_rgba(0,0,0,0.55)] backdrop-blur-md"
          role="group"
          aria-label="성해 지도 / 지구 3D / 지구 2D 전환"
        >
          <button
            type="button"
            onClick={() => handleSetMapViewMode("starsea")}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
              mapViewMode === "starsea"
                ? "bg-[#d4a657]/28 text-[#fff3d2] border border-[#f0c97a]/70"
                : "text-[#b8a58b] hover:text-[#f5efe3] border border-transparent"
            }`}
          >
            <Orbit className="h-3.5 w-3.5 text-[#f0c97a]" />
            <span>성해 지도</span>
          </button>
          <button
            type="button"
            onClick={() => handleSetMapViewMode("globe3d")}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
              mapViewMode === "globe3d"
                ? "bg-[#48a894]/30 text-[#dffff7] border border-[#7ee3ca]/70"
                : "text-[#b8a58b] hover:text-[#f5efe3] border border-transparent"
            }`}
          >
            <Globe2 className="h-3.5 w-3.5 text-[#7ee3ca]" />
            <span>지구 3D</span>
          </button>
          <button
            type="button"
            onClick={() => handleSetMapViewMode("atlas2d")}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
              mapViewMode === "atlas2d"
                ? "bg-[#d4a657]/28 text-[#fff3d2] border border-[#f0c97a]/70"
                : "text-[#b8a58b] hover:text-[#f5efe3] border border-transparent"
            }`}
          >
            <MapIcon className="h-3.5 w-3.5 text-[#f0c97a]" />
            <span>지구 2D</span>
          </button>
        </div>

        {mapViewMode !== "starsea" && (
        <div
          className="pointer-events-auto inline-flex items-center rounded-xl border border-[#d4a657]/50 bg-[#120d0a]/92 p-1 shadow-[0_8px_24px_rgba(0,0,0,0.55)] backdrop-blur-md"
          role="group"
          aria-label="지구만 보기 / 전체 16대륙 보기 전환"
        >
          <button
            type="button"
            onClick={() => handleToggleEarthOnlyMode(true)}
            aria-pressed={earthOnlyMode}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
              earthOnlyMode
                ? "bg-[#48a894]/30 text-[#dffff7] border border-[#7ee3ca]/70"
                : "text-[#b8a58b] hover:text-[#f5efe3] border border-transparent"
            }`}
          >
            <Globe2 className="h-3.5 w-3.5 text-[#7ee3ca]" />
            <span>지구만 보기</span>
          </button>
          <button
            type="button"
            onClick={() => handleToggleEarthOnlyMode(false)}
            aria-pressed={!earthOnlyMode}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
              !earthOnlyMode
                ? "bg-[#d4a657]/28 text-[#fff3d2] border border-[#f0c97a]/70"
                : "text-[#b8a58b] hover:text-[#f5efe3] border border-transparent"
            }`}
          >
            <Compass className="h-3.5 w-3.5 text-[#f0c97a]" />
            <span>전체 16대륙 보기</span>
          </button>
        </div>
        )}

        {mapViewMode !== "starsea" && !earthOnlyMode && (
        <div
          className="pointer-events-auto inline-flex items-center rounded-xl border border-[#d4a657]/50 bg-[#120d0a]/92 p-1 shadow-[0_8px_24px_rgba(0,0,0,0.55)] backdrop-blur-md"
          role="group"
          aria-label="전체 권역 / 열린 대륙 전환"
        >
          <button
            type="button"
            onClick={() => handleSetOpenOnlyMode(false)}
            aria-pressed={!openOnlyMode}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer whitespace-nowrap tabular-nums ${
              !openOnlyMode
                ? "bg-[#d4a657]/28 text-[#fff3d2] border border-[#f0c97a]/70"
                : "text-[#b8a58b] hover:text-[#f5efe3] border border-transparent"
            }`}
          >
            <Compass className="h-3.5 w-3.5 text-[#f0c97a]" />
            <span>전체 권역 ({realmStates.length})</span>
          </button>
          <button
            type="button"
            onClick={() => handleSetOpenOnlyMode(true)}
            aria-pressed={openOnlyMode}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer whitespace-nowrap tabular-nums ${
              openOnlyMode
                ? "bg-[#48a894]/30 text-[#dffff7] border border-[#7ee3ca]/70"
                : "text-[#b8a58b] hover:text-[#f5efe3] border border-transparent"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-[#7ee3ca]" />
            <span>열린 대륙 ({openRealmStates.length})</span>
          </button>
        </div>
        )}

        {mapViewMode !== "starsea" && !earthOnlyMode && (
        <div
          className="pointer-events-auto inline-flex items-center gap-1 rounded-xl border border-[#d4a657]/38 bg-[#120d0a]/90 p-1 shadow-[0_8px_24px_rgba(0,0,0,0.5)] backdrop-blur-md"
          role="group"
          aria-label="6대 길드 행성 권역 필터"
        >
          {REALM_REGIONS.map((region) => {
            const active = selectedRegion === region.id;
            return (
              <button
                key={region.id}
                type="button"
                onClick={() => handleSelectRegion(region.id)}
                title={region.description}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
                  active
                    ? "border border-[#f0c97a]/65 bg-[#d4a657]/24 text-[#fff4d6]"
                    : "border border-transparent text-[#cbb99e] hover:bg-white/[0.06] hover:text-[#f5efe3]"
                }`}
              >
                {region.id !== "all" && (
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: region.accentColor }}
                  />
                )}
                <span>{region.shortLabel}</span>
                <span className="font-mono text-[9.5px] opacity-80">
                  {regionCounts[region.id]}
                </span>
              </button>
            );
          })}
        </div>
        )}
      </div>

      {/* Map Zoom Controls (Bottom-Right above dock — shown in 2D Atlas mode) */}
      {mapViewMode === "atlas2d" && (
      <div
        className="absolute right-3.5 bottom-[78px] z-30 flex flex-col items-center gap-1 rounded-xl border border-[#d4a657]/45 bg-[#140f0b]/92 p-1.5 shadow-[0_10px_24px_rgba(0,0,0,0.6)] backdrop-blur-md"
        role="group"
        aria-label="지도 확대 축소"
      >
        <button
          type="button"
          onClick={() => applyZoom(mapZoom + 0.25)}
          disabled={mapZoom >= 2.5}
          title="지도 확대 (+)"
          aria-label="지도 확대"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#d4a657]/25 bg-white/[0.05] text-[#f5efe3] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/20 disabled:opacity-40 cursor-pointer"
        >
          <ZoomIn className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={resetMapView}
          title="지도 배율 100% 초기화 (0)"
          aria-label="지도 배율 초기화"
          className="w-10 rounded-md py-0.5 text-center font-mono text-[10px] font-bold text-[#f0c97a] hover:bg-white/[0.08] cursor-pointer"
        >
          {Math.round(mapZoom * 100)}%
        </button>
        <button
          type="button"
          onClick={() => applyZoom(mapZoom - 0.25)}
          disabled={mapZoom <= 1}
          title="지도 축소 (-)"
          aria-label="지도 축소"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#d4a657]/25 bg-white/[0.05] text-[#f5efe3] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/20 disabled:opacity-40 cursor-pointer"
        >
          <ZoomOut className="h-4 w-4" />
        </button>
        {mapZoom > 1 && (
          <button
            type="button"
            onClick={resetMapView}
            title="원래 화면으로 복귀"
            aria-label="원래 화면으로 복귀"
            className="inline-flex h-7 w-8 items-center justify-center rounded-lg border border-[#48a894]/40 bg-[#245b50]/35 text-[#7ee3ca] transition hover:border-[#7ee3ca] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      )}

      {/* 2. Top Commander & Explorer Metrics HUD Bar */}
      <header className="absolute top-0 left-0 right-0 z-30 flex flex-wrap items-center justify-between gap-2.5 border-b border-[#d4a657]/40 bg-gradient-to-b from-[#110c08]/95 to-[#18120d]/86 px-3.5 py-2 backdrop-blur-md">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href="/"
            onClick={() => {
              setActiveModal(null);
              setDialogueVisible(true);
              setSelectedRealmKey("network");
              setSelectedStarSeaPlanet("earth");
              handleSetMapViewMode("starsea");
            }}
            title="compazplay 메인 지도실로 돌아가기"
            aria-label="compazplay 메인 지도실로 돌아가기"
            className="inline-flex items-center gap-2 rounded-full border border-[#d4a657]/45 bg-[#221a13]/90 py-0.5 pl-0.5 pr-3 transition hover:border-[#f0c97a]"
          >
            <CompassLogo className="w-8 h-8" />
            <span className="flex flex-col leading-tight">
              <span className="font-display text-[13px] font-bold text-[#f0c97a]">컴파즈 (CompaZ)</span>
              <span className="text-[10px] text-[#b8a58b]">컴파즈 성해 · 아스트롤라베 환성</span>
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-2.5 border-l border-[#d4a657]/25 pl-2.5">
            <div className="flex flex-col leading-tight">
              <strong className="text-xs text-[#f5efe3]">{studySummary.currentLevel.title}</strong>
              <span className="font-mono text-[10px] text-[#d4a657] max-w-[150px] truncate">
                {userEmail}
              </span>
            </div>
          </div>
        </div>

        {/* 4 Explorer Metrics (matching SLG Resource Strip) */}
        <div className="hidden lg:flex items-center gap-2" aria-label="탐험가 4대 지표">
          <div className="min-w-[88px] rounded-lg border border-[#d4a657]/25 bg-[#0e0a07]/70 px-2.5 py-1">
            <div className="flex items-center justify-between gap-2 text-[10px]">
              <span className="text-[#b8a58b] font-semibold">열린 대륙</span>
              <span className="font-mono font-bold text-[#f5efe3] tabular-nums">
                {openRealmStates.length}/{REALM_ORDER.length}
              </span>
            </div>
            <div className="mt-1 h-1 w-full rounded-full bg-white/10 overflow-hidden">
              <div className="h-full rounded-full bg-[#48a894]" style={{ width: `${openPct}%` }} />
            </div>
          </div>

          <div className="min-w-[88px] rounded-lg border border-[#d4a657]/25 bg-[#0e0a07]/70 px-2.5 py-1">
            <div className="flex items-center justify-between gap-2 text-[10px]">
              <span className="text-[#b8a58b] font-semibold">완료 단계</span>
              <span className="font-mono font-bold text-[#f5efe3] tabular-nums">
                {studySummary.totalCompletedSteps}/{studySummary.totalAssignedSteps || 0}
              </span>
            </div>
            <div className="mt-1 h-1 w-full rounded-full bg-white/10 overflow-hidden">
              <div className="h-full rounded-full bg-[#d4a657]" style={{ width: `${stepPct}%` }} />
            </div>
          </div>

          <div className="min-w-[84px] rounded-lg border border-[#d4a657]/25 bg-[#0e0a07]/70 px-2.5 py-1">
            <div className="flex items-center justify-between gap-2 text-[10px]">
              <span className="text-[#b8a58b] font-semibold">단계 인증</span>
              <span className="font-mono font-bold text-[#f5efe3] tabular-nums">
                {studySummary.stageCertCount}건
              </span>
            </div>
            <div className="mt-1 h-1 w-full rounded-full bg-white/10 overflow-hidden">
              <div className="h-full rounded-full bg-[#e29d47]" style={{ width: `${stagePct}%` }} />
            </div>
          </div>

          <div className="min-w-[84px] rounded-lg border border-[#d4a657]/25 bg-[#0e0a07]/70 px-2.5 py-1">
            <div className="flex items-center justify-between gap-2 text-[10px]">
              <span className="text-[#b8a58b] font-semibold">공인 인증</span>
              <span className="font-mono font-bold text-[#f5efe3] tabular-nums">
                {studySummary.offlineCertCount}건
              </span>
            </div>
            <div className="mt-1 h-1 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#6db8d4]"
                style={{ width: `${offlinePct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Right HUD Controls */}
        <div className="flex items-center gap-1.5">
          {(isAdmin || isTeacher) && (
            <>
              <Link
                href="/admin/trainees"
                className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-[#48a894]/55 bg-[#15312c]/90 px-2.5 py-1.5 text-[11px] font-semibold text-[#7ee3ca] transition hover:border-[#7ee3ca]"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>교육생 관제</span>
              </Link>
              <Link
                href="/admin/roadmaps"
                className="hidden lg:inline-flex items-center gap-1 rounded-lg border border-[#d4a657]/40 bg-[#221912]/90 px-2.5 py-1.5 text-[11px] font-semibold text-[#f0c97a] transition hover:border-[#f0c97a]"
              >
                <Settings className="h-3.5 w-3.5" />
                <span>로드맵 관리</span>
              </Link>
            </>
          )}
          {isAdmin && (
            <Link
              href="/admin"
              className="hidden md:inline-flex items-center gap-1 rounded-lg border border-[#d4a657]/35 bg-[#1e1712]/85 px-2.5 py-1.5 text-[11px] font-semibold text-[#e6dac3] transition hover:border-[#f0c97a]"
            >
              <span>사이트 관리</span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => setIntroOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#d4a657]/35 bg-[#1e1712]/85 px-2.5 py-1.5 text-[11px] font-semibold text-[#e6dac3] transition hover:border-[#f0c97a] hover:text-white cursor-pointer"
            title="시작 인트로 다시 보기"
          >
            <Play className="h-3 w-3 text-[#f0c97a]" />
            <span className="hidden sm:inline">인트로</span>
          </button>
          <button
            type="button"
            onClick={() => setDialogueVisible((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#d4a657]/35 bg-[#1e1712]/85 px-2.5 py-1.5 text-[11px] font-semibold text-[#e6dac3] transition hover:border-[#f0c97a] hover:text-white cursor-pointer"
          >
            <span>{dialogueVisible ? "지도 크게 보기" : "브리핑 열기"}</span>
          </button>
          {supabaseConfigured ? (
            <LogoutConfirmButton
              variant="slg-icon"
              hasUnsavedChanges={Object.keys(noteDrafts).length > 0}
              onBeforeLogout={async () => {
                if (isPreviewMode || Object.keys(noteDrafts).length === 0) return;
                for (const bundle of bundles) {
                  for (const step of bundle.steps) {
                    const draft = noteDrafts[step.key];
                    if (draft === undefined || draft === (step.studentNote ?? "")) continue;
                    await updateMyStepProgress({
                      studentRoadmapId: bundle.assignment.id,
                      stepId: step.stepId,
                      progressId: step.progressId,
                      status: step.effectiveStatus,
                      studentNote: draft,
                    });
                  }
                }
              }}
            />
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center rounded-lg border border-[#d4a657]/35 bg-[#1e1712]/85 px-2.5 py-1.5 text-[11px] font-semibold text-[#e6dac3]"
            >
              로그인
            </Link>
          )}
        </div>
      </header>

      {/* 2.5 Left Interactive 3D Globe Widget (shown alongside 2D Atlas; clicking expand switches to 3D Globe view) */}
      {mapViewMode === "atlas2d" && (
        <PortalLeftGlobe
          realmStates={displayedRealmStates}
          selectedRealmKey={selectedRealmKey}
          selectedRegion={earthOnlyMode ? "all" : selectedRegion}
          earthOnly={earthOnlyMode}
          onSelectRealm={(key) => handleSelectRealm(key, true)}
          onOpenFullGlobe={() => handleSetMapViewMode("globe3d")}
          onOpenShelter={() => router.push("/shelter")}
          onOpenLanglia={() => router.push("/langlia")}
          onOpenStarSea={() => handleSetMapViewMode("starsea")}
        />
      )}

      {/* 3. Right Tactical Panel (열린 대륙 / 16대 권역) */}
      {rightPanelOpen ? (
        <aside
          className="hidden md:block absolute top-[62px] right-3.5 z-20 w-[248px] overflow-hidden rounded-xl border border-[#d4a657]/40 bg-[#16110d]/90 shadow-2xl backdrop-blur-md"
          aria-label="대륙 및 교육 사이트 바로가기"
        >
          <div className="flex items-center border-b border-[#d4a657]/35 bg-[#0e0a07]/60">
            <div className="grid flex-1 grid-cols-2">
              <button
                type="button"
                onClick={() => setRightTab("open")}
                className={`py-2 text-xs font-bold transition cursor-pointer ${
                  rightTab === "open"
                    ? "bg-[#d4a657]/18 text-[#f0c97a] shadow-[inset_0_-2px_0_#f0c97a]"
                    : "text-[#b8a58b] hover:text-[#f5efe3]"
                }`}
              >
                열린 대륙 ({activeSites.length})
              </button>
              <button
                type="button"
                onClick={() => setRightTab("realms")}
                className={`py-2 text-xs font-bold transition cursor-pointer ${
                  rightTab === "realms"
                    ? "bg-[#d4a657]/18 text-[#f0c97a] shadow-[inset_0_-2px_0_#f0c97a]"
                    : "text-[#b8a58b] hover:text-[#f5efe3]"
                }`}
              >
                권역 ({filteredRealmStates.length})
              </button>
            </div>
            <button
              type="button"
              onClick={() => setRightPanelOpen(false)}
              title="패널 접기"
              aria-label="열린 대륙 및 권역 패널 접기"
              className="mx-1.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[#d4a657]/30 bg-white/[0.04] text-[#b8a58b] transition hover:border-[#f0c97a] hover:text-white cursor-pointer"
            >
              <Minimize2 className="h-2.5 w-2.5" />
            </button>
          </div>

        <div className="portal-slg-scroll max-h-[268px] overflow-y-auto p-2 flex flex-col gap-1.5">
          {rightTab === "open" && (
            <>
              <Link
                href="/shelter"
                className="flex items-center justify-between gap-2 rounded-lg border border-[#f0c97a]/55 bg-gradient-to-r from-[#2c1f11]/90 to-[#1a130c]/90 px-2.5 py-2 text-left transition hover:border-[#f0c97a] hover:brightness-110"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <LampDesk className="h-3.5 w-3.5 text-[#f0c97a] shrink-0" />
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-bold text-[#fff3d2]">
                      컴파즈 쉘터
                    </span>
                    <span className="block truncate text-[10px] text-[#cbb695]">
                      별도 차원 · 쉼터 &amp; 3단계 힌트
                    </span>
                  </span>
                </span>
                <span className="shrink-0 rounded bg-[#d4a657]/25 px-1.5 py-0.5 text-[10px] font-bold text-[#f0c97a]">
                  힌트실 →
                </span>
              </Link>
              <Link
                href="/langlia"
                className="flex items-center justify-between gap-2 rounded-lg border border-[#d4a657]/45 bg-gradient-to-r from-[#251a2b]/90 to-[#17121b]/90 px-2.5 py-2 text-left transition hover:border-[#e6b86a] hover:brightness-110"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Sparkles className="h-3.5 w-3.5 text-[#e6b86a] shrink-0" />
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-bold text-[#f5efe3]">
                      워프게이트 · 랑글리아
                    </span>
                    <span className="block truncate text-[10px] text-[#cbb695]">
                      AI 길드 행성 · ML &amp; LangGraph
                    </span>
                  </span>
                </span>
                <span className="shrink-0 rounded bg-[#d4a657]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#f0c97a]">
                  관문 →
                </span>
              </Link>
              <Link
                href="/guilds"
                className="flex items-center justify-between gap-2 rounded-lg border border-[#d4a657]/45 bg-gradient-to-r from-[#241b12]/90 to-[#15181c]/90 px-2.5 py-2 text-left transition hover:border-[#f0c97a] hover:brightness-110"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <ScrollText className="h-3.5 w-3.5 text-[#f0c97a] shrink-0" />
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-bold text-[#f5efe3]">
                      길드 전당 · 장인 시험장
                    </span>
                    <span className="block truncate text-[10px] text-[#cbb695]">
                      6대 길드 등록 · 실무 의뢰 · 장인 인증
                    </span>
                  </span>
                </span>
                <span className="shrink-0 rounded bg-[#d4a657]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#f0c97a]">
                  전당 →
                </span>
              </Link>
              <Link
                href="/sanctuary"
                className="flex items-center justify-between gap-2 rounded-lg border border-[#d4a657]/40 bg-gradient-to-r from-[#221a12]/90 to-[#16110c]/90 px-2.5 py-2 text-left transition hover:border-[#f0c97a] hover:brightness-110"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#f0c97a] shrink-0" />
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-bold text-[#f5efe3]">
                      생츄어리
                    </span>
                    <span className="block truncate text-[10px] text-[#cbb695]">
                      최상위 인증 · 마스터 &amp; 그랜드마스터
                    </span>
                  </span>
                </span>
                <span className="shrink-0 rounded bg-[#d4a657]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#f0c97a]">
                  입장 →
                </span>
              </Link>
              <Link
                href="/muster"
                className="flex items-center justify-between gap-2 rounded-lg border border-[#d4a657]/40 bg-gradient-to-r from-[#241b11]/90 to-[#16110c]/90 px-2.5 py-2 text-left transition hover:border-[#f0c97a] hover:brightness-110"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Flag className="h-3.5 w-3.5 text-[#f0c97a] shrink-0" />
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-bold text-[#f5efe3]">
                      집결소 · 원정대
                    </span>
                    <span className="block truncate text-[10px] text-[#cbb695]">
                      집결 코드 합류 · 원정대 깃발 &amp; 일지
                    </span>
                  </span>
                </span>
                <span className="shrink-0 rounded bg-[#d4a657]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#f0c97a]">
                  집결 →
                </span>
              </Link>
              <Link
                href="/north-pole"
                className="flex items-center justify-between gap-2 rounded-lg border border-[#7ee3ca]/50 bg-gradient-to-r from-[#132c2b]/90 to-[#141a1a]/90 px-2.5 py-2 text-left transition hover:border-[#7ee3ca] hover:brightness-110"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Snowflake className="h-3.5 w-3.5 text-[#7ee3ca] shrink-0" />
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-bold text-[#e6fff7]">
                      북극 Git 보관소 · 테스트 UI
                    </span>
                    <span className="block truncate text-[10px] text-[#9ecbc1]">
                      지구 북극 · 빙하 항로 시뮬레이터
                    </span>
                  </span>
                </span>
                <span className="shrink-0 rounded border border-[#7ee3ca]/45 bg-[#2f7c6c]/45 px-1.5 py-0.5 text-[10px] font-bold text-[#b5f8e5]">
                  테스트 UI →
                </span>
              </Link>
            </>
          )}
          {rightTab === "open"
            ? activeSites.map((site) => {
                let host = site.url;
                try {
                  host = new URL(site.url).hostname;
                } catch {
                  host = site.url;
                }
                return (
                  <a
                    key={site.id}
                    href={site.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#48a894]/30 bg-white/[0.03] px-2.5 py-2 text-left transition hover:border-[#7ee3ca] hover:bg-[#245b50]/25"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="h-2 w-2 rounded-full bg-[#7ee3ca] shadow-[0_0_8px_#48a894] shrink-0" />
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-bold text-[#f5efe3]">
                          {site.title}
                        </span>
                        <span className="block truncate font-mono text-[10px] text-[#b8a58b]">
                          {host}
                        </span>
                      </span>
                    </span>
                    <span className="shrink-0 rounded bg-[#48a894]/25 px-1.5 py-0.5 text-[10px] font-bold text-[#7ee3ca]">
                      입장 ↗
                    </span>
                  </a>
                );
              })
            : filteredRealmStates.map((st) => {
                const isOpen = Boolean(st.realm.directSiteUrl);
                const isActive = selectedRealmKey === st.realm.key;
                return (
                  <button
                    key={st.realm.key}
                    type="button"
                    onClick={() => handleSelectRealm(st.realm.key, true)}
                    className={`w-full flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left transition cursor-pointer ${
                      isActive
                        ? "border-[#f0c97a] bg-[#d4a657]/18"
                        : "border-[#d4a657]/18 bg-white/[0.03] hover:border-[#d4a657]/60"
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className={`h-2 w-2 rounded-full shrink-0 ${
                          isOpen ? "bg-[#7ee3ca]" : "bg-[#d4a657]"
                        }`}
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-bold text-[#f5efe3]">
                          {st.realm.name}
                        </span>
                        <span className="block truncate text-[10px] text-[#b8a58b]">
                          <span className="mr-1 rounded bg-[#d4a657]/16 px-1 text-[9.5px] font-bold text-[#f0c97a]">
                            {getRealmLandform(st.realm.key).icon} {getRealmLandform(st.realm.key).label}
                          </span>
                          {st.realm.subject}
                        </span>
                      </span>
                    </span>
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        isOpen
                          ? "bg-[#48a894]/25 text-[#7ee3ca]"
                          : "bg-[#d4a657]/18 text-[#f0c97a]"
                      }`}
                    >
                      {isOpen ? "열림" : st.bundle ? `${st.progressPercent}%` : "예정"}
                    </span>
                  </button>
                );
              })}
        </div>
      </aside>
      ) : (
        <aside
          className="hidden md:block absolute top-[62px] right-3.5 z-20"
          aria-label="대륙 및 교육 사이트 바로가기 열기"
        >
          <button
            type="button"
            onClick={() => setRightPanelOpen(true)}
            className="inline-flex items-center gap-2 rounded-full border border-[#d4a657]/55 bg-[#16110d]/92 px-3 py-2 text-xs font-bold text-[#f0c97a] shadow-[0_10px_24px_rgba(0,0,0,0.6)] backdrop-blur-md transition hover:border-[#f0c97a] hover:bg-[#221912] cursor-pointer"
          >
            <Compass className="h-4 w-4 text-[#7ee3ca]" />
            <span>
              열린 대륙 ({activeSites.length}) · 권역 ({filteredRealmStates.length})
            </span>
          </button>
        </aside>
      )}

      {/* 4. Bottom-Left Transparent Navigator Portrait (오리온) + Dark Dialogue Box */}
      {mapViewMode !== "starsea" && (
      <section
        className={`absolute left-0 right-0 bottom-[70px] z-20 flex justify-center px-3 sm:px-5 pointer-events-none transition duration-200 ${
          dialogueVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
        }`}
        aria-label="총괄 항해관 브리핑"
      >
        <div className="relative w-full max-w-[1040px] flex items-end pointer-events-none">
          {/* Cutout Mentor Portrait overlapping dialogue box */}
          <div
            className="relative z-20 hidden sm:flex w-[240px] lg:w-[276px] h-[320px] lg:h-[364px] -mr-10 -mb-3 shrink-0 items-end justify-center pointer-events-none"
            aria-hidden="true"
          >
            <img
              src="/images/guide-orion.png"
              alt="오리온 컴파즈 쉘터 수석 안내관"
              className="h-full w-full object-contain object-bottom drop-shadow-[0_12px_24px_rgba(0,0,0,0.68)]"
              style={{
                WebkitMaskImage: "linear-gradient(to bottom, #000 82%, transparent 100%)",
                maskImage: "linear-gradient(to bottom, #000 82%, transparent 100%)",
              }}
            />
          </div>

          {/* Dark Semi-Transparent Briefing & Launch Box */}
          <div
            className={`relative z-10 flex-1 min-w-0 rounded-xl border border-[#d4a657]/45 bg-gradient-to-r from-[#110c09]/95 via-[#18120d]/92 to-[#140f0b]/86 p-4 sm:py-4 sm:pr-5 sm:pl-14 shadow-[0_18px_44px_rgba(0,0,0,0.65)] backdrop-blur-md flex flex-col gap-2.5 ${
              dialogueVisible ? "pointer-events-auto" : "pointer-events-none"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded px-2.5 py-0.5 border-l-3 border-[#f0c97a] bg-[#9a6b2f]/30 font-display text-sm sm:text-base font-bold text-[#f0c97a]">
                  오리온
                </span>
                <span className="text-[11.5px] text-[#b8a58b]">컴파즈 쉘터 수석 안내관</span>
              </div>

              <div className="flex items-center gap-1.5">
                {selectedRealmGuild && (
                  <span
                    className="rounded border px-2 py-0.5 text-[10.5px] font-bold"
                    style={{
                      borderColor: `${GUILD_STYLE_BY_KEY[selectedRealmGuild.key].color}66`,
                      backgroundColor: `${GUILD_STYLE_BY_KEY[selectedRealmGuild.key].color}22`,
                      color: GUILD_STYLE_BY_KEY[selectedRealmGuild.key].color,
                    }}
                  >
                    {selectedRealmGuild.name}
                  </span>
                )}
                <span className="rounded border border-[#d4a657]/25 bg-white/[0.06] px-2 py-0.5 font-mono text-[11px] text-[#e6dac3]">
                  {selectedRealmState.realm.name} · {selectedRealmState.realm.subject}
                </span>
                <span
                  title={getRealmLandform(selectedRealmState.realm.key).meaning}
                  className="rounded border border-[#f0c97a]/40 bg-[#d4a657]/16 px-2 py-0.5 text-[11px] font-bold text-[#f0c97a]"
                >
                  {getLandformCaption(selectedRealmState.realm.key)}
                </span>
                <button
                  type="button"
                  onClick={() => setDialogueVisible(false)}
                  title="브리핑 잠시 접기"
                  aria-label="브리핑 잠시 접기"
                  className="inline-flex h-6 w-6 items-center justify-center rounded border border-[#d4a657]/30 bg-white/[0.04] text-xs text-[#b8a58b] hover:border-[#f0c97a] hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div>
              <h1 className="font-display text-base sm:text-lg font-bold text-[#fdf7ea]">
                {selectedBriefing.headline}
              </h1>
              <p className="mt-1 text-xs sm:text-[14px] leading-relaxed text-[#e6dac3]">
                {selectedBriefing.body}
              </p>
              {selectedRealmCharacters.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-[#d4a657]/25 bg-white/[0.03] px-2.5 py-1.5 text-[11.5px]">
                  <span className="font-bold text-[#f0c97a]">현지 멘토</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {selectedRealmCharacters.map((ch) => (
                      <span
                        key={ch.id}
                        className="inline-flex items-center gap-1 rounded border border-[#d4a657]/30 bg-[#1f160f]/90 px-1.5 py-0.5 text-[10.5px] font-semibold text-[#fdf2d6]"
                        title={`${ch.role} — ${ch.specialty}`}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: ch.accentColor }}
                        />
                        <span>{ch.name}</span>
                        <span className="text-[#b8a58b]">({ch.role})</span>
                      </span>
                    ))}
                  </div>
                  <span className="text-[#cbb695] italic">
                    “{selectedRealmCharacters[0].quote}”
                  </span>
                </div>
              )}
              {selectedRealmResources.length > 0 && (
                <div className="mt-2 rounded-lg border border-[#7ee3ca]/30 bg-[#0e1a17]/80 px-2.5 py-2 text-[11.5px]">
                  <div className="flex items-center gap-1.5 font-bold text-[#7ee3ca] mb-1.5">
                    <BookOpen className="h-3.5 w-3.5 shrink-0" />
                    <span>관리자 등록 학습 자료 ({selectedRealmResources.length})</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 max-h-[68px] overflow-y-auto portal-slg-scroll">
                    {selectedRealmResources.map((u) => {
                      const payload = u.payload ?? {};
                      const rawUrl =
                        typeof payload.resourceUrl === "string"
                          ? payload.resourceUrl.trim()
                          : "";
                      const isSafeInternal =
                        rawUrl.startsWith("/") && !rawUrl.startsWith("//");
                      const isSafeExternal = /^https?:\/\//i.test(rawUrl);
                      const rawLabel =
                        typeof payload.resourceLabel === "string" &&
                        payload.resourceLabel.trim()
                          ? payload.resourceLabel.trim()
                          : "";
                      const bodySnippet =
                        typeof payload.body === "string" && payload.body.trim()
                          ? payload.body.trim()
                          : u.summary ?? "";
                      const chipLabel = rawLabel ? `${u.title} · ${rawLabel}` : u.title;

                      if (isSafeInternal) {
                        return (
                          <Link
                            key={u.unit_key}
                            href={rawUrl}
                            title={bodySnippet || u.title}
                            className="inline-flex items-center gap-1 rounded-md border border-[#7ee3ca]/40 bg-[#1c3932]/75 px-2 py-0.5 text-[11px] font-semibold text-[#d9fbf2] transition hover:border-[#7ee3ca] hover:bg-[#245b50]"
                          >
                            <span className="truncate max-w-[220px]">{chipLabel}</span>
                            <ArrowUpRight className="h-3 w-3 shrink-0 text-[#7ee3ca]" />
                          </Link>
                        );
                      }
                      if (isSafeExternal) {
                        return (
                          <a
                            key={u.unit_key}
                            href={rawUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={bodySnippet || u.title}
                            className="inline-flex items-center gap-1 rounded-md border border-[#7ee3ca]/40 bg-[#1c3932]/75 px-2 py-0.5 text-[11px] font-semibold text-[#d9fbf2] transition hover:border-[#7ee3ca] hover:bg-[#245b50]"
                          >
                            <span className="truncate max-w-[220px]">{chipLabel}</span>
                            <ArrowUpRight className="h-3 w-3 shrink-0 text-[#7ee3ca]" />
                          </a>
                        );
                      }
                      return (
                        <span
                          key={u.unit_key}
                          title={bodySnippet}
                          className="inline-flex items-center gap-1.5 rounded-md border border-[#d4a657]/30 bg-[#1d150e]/85 px-2 py-0.5 text-[11px] text-[#e6dac3]"
                        >
                          <strong className="font-semibold text-[#f0c97a] shrink-0">
                            {u.title}
                          </strong>
                          {bodySnippet && (
                            <span className="truncate max-w-[240px] text-[#cbb695]">
                              {bodySnippet}
                            </span>
                          )}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Quick open continent pills + Action CTAs */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1 border-t border-[#d4a657]/20">
              <div className="flex flex-wrap items-center gap-1.5">
                {openRealmStates.map((st) => {
                  const active = selectedRealmKey === st.realm.key;
                  return (
                    <button
                      key={`pill-${st.realm.key}`}
                      type="button"
                      onClick={() => handleSelectRealm(st.realm.key, true)}
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition cursor-pointer ${
                        active
                          ? "border-[#7ee3ca] bg-[#245b50]/45 text-[#7ee3ca]"
                          : "border-[#d4a657]/30 bg-white/[0.04] text-[#d6c6ae] hover:border-[#f0c97a]"
                      }`}
                    >
                      {REALM_MAP_COORDS[st.realm.key].shortLabel}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href="/shelter"
                  className="inline-flex items-center gap-1 rounded-lg border border-[#f0c97a]/55 bg-[#2d2011]/92 px-3 py-1.5 text-xs font-semibold text-[#fff1cb] transition hover:border-[#f0c97a]"
                >
                  <LampDesk className="h-3.5 w-3.5 text-[#f0c97a]" />
                  <span>쉘터 힌트</span>
                </Link>

                <Link
                  href="/expedition/nearfield"
                  className="inline-flex items-center gap-1 rounded-lg border border-[#d4a657]/50 bg-[#2a1d11]/90 px-3 py-1.5 text-xs font-semibold text-[#f0c97a] transition hover:border-[#f0c97a]"
                >
                  <Footprints className="h-3.5 w-3.5" />
                  <span>지구 탐사 ({nearfieldDoneCount}/{NEARFIELD_SPOTS.length})</span>
                </Link>

                <Link
                  href="/langlia"
                  className="inline-flex items-center gap-1 rounded-lg border border-[#d4a657]/45 bg-[#231928]/90 px-3 py-1.5 text-xs font-semibold text-[#f0d8a8] transition hover:border-[#f0c97a]"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#e6b86a]" />
                  <span>워프게이트 · 랑글리아</span>
                </Link>

                <Link
                  href="/guilds"
                  className="inline-flex items-center gap-1 rounded-lg border border-[#d4a657]/45 bg-[#231b12]/90 px-3 py-1.5 text-xs font-semibold text-[#f0c97a] transition hover:border-[#f0c97a]"
                >
                  <ScrollText className="h-3.5 w-3.5" />
                  <span>길드 전당 · 장인 시험장</span>
                </Link>

                <Link
                  href="/sanctuary"
                  className="inline-flex items-center gap-1 rounded-lg border border-[#d4a657]/40 bg-[#231a12]/90 px-3 py-1.5 text-xs font-semibold text-[#f0c97a] transition hover:border-[#f0c97a]"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>생츄어리</span>
                </Link>

                <Link
                  href="/muster"
                  className="inline-flex items-center gap-1 rounded-lg border border-[#d4a657]/45 bg-[#251b11]/90 px-3 py-1.5 text-xs font-semibold text-[#f0c97a] transition hover:border-[#f0c97a]"
                >
                  <Flag className="h-3.5 w-3.5" />
                  <span>집결소 · 원정대</span>
                </Link>

                {selectedRealmState.bundle && (
                  <button
                    type="button"
                    onClick={() => setActiveModal("roadmap")}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#d4a657]/45 bg-[#261c14] px-3 py-1.5 text-xs font-semibold text-[#f0c97a] transition hover:border-[#f0c97a] cursor-pointer"
                  >
                    <MapIcon className="h-3.5 w-3.5" />
                    <span>로드맵 ({selectedRealmState.progressPercent}%)</span>
                  </button>
                )}

                {selectedRealmState.realm.key === "git" && selectedRealmState.realm.directSiteUrl && (
                  <Link
                    href="/north-pole"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#7ee3ca]/45 bg-[#132c2b]/85 px-3 py-1.5 text-xs font-semibold text-[#b5f8e5] transition hover:border-[#7ee3ca]"
                  >
                    <Snowflake className="h-3.5 w-3.5 text-[#7ee3ca]" />
                    <span>테스트 UI</span>
                  </Link>
                )}

                {selectedRealmState.realm.directSiteUrl ? (
                  <a
                    href={selectedRealmState.realm.directSiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#7ee3ca] bg-gradient-to-b from-[#327e6f] to-[#22584d] px-4 py-1.5 text-xs sm:text-[13px] font-bold text-[#fffaf0] shadow-md transition hover:brightness-110"
                  >
                    <span>
                      {selectedRealmState.realm.key === "git"
                        ? "북극 Git 보관소 입장"
                        : getRealmLaunchLabel(selectedRealmState.realm.key, selectedRealmState.realm.name)}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                ) : selectedRealmState.realm.key === "git" ? (
                  <Link
                    href="/north-pole"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#7ee3ca] bg-gradient-to-b from-[#2f7c6c] to-[#1e5248] px-4 py-1.5 text-xs sm:text-[13px] font-bold text-[#fffaf0] shadow-md transition hover:brightness-110"
                  >
                    <Snowflake className="h-3.5 w-3.5 text-[#b5f8e5]" />
                    <span>북극 테스트 UI 열기</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      mapViewMode === "globe3d"
                        ? handleSwitchTo2D(selectedRealmKey)
                        : handleSetMapViewMode("globe3d")
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#f0c97a] bg-gradient-to-b from-[#b8843b] to-[#8b5e24] px-4 py-1.5 text-xs sm:text-[13px] font-bold text-[#fffaf0] shadow-md transition hover:brightness-110 cursor-pointer"
                  >
                    {mapViewMode === "globe3d" ? (
                      <>
                        <MapIcon className="h-3.5 w-3.5" />
                        <span>2D 고지도로 확대 보기</span>
                      </>
                    ) : (
                      <>
                        <Globe2 className="h-3.5 w-3.5" />
                        <span>3D 지구본으로 보기</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
      )}

      {/* 5. Bottom Strategy Action Dock */}
      <nav
        className="absolute left-0 right-0 bottom-0 z-30 flex items-end justify-center px-3 pb-2.5 pointer-events-none"
        aria-label="포털 전략 메뉴"
      >
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={() => setActiveModal("shelter")}
            title="별도 차원 컴파즈 쉘터 소환 (잠시 숨 고르기 · 3단계 힌트 · 나의 서재)"
            className="flex h-14 w-14 sm:h-[60px] sm:w-[60px] flex-col items-center justify-center rounded-full border-2 border-[#f0c97a] bg-gradient-to-b from-[#c99244] via-[#7c501d] to-[#3c240c] text-[#fff9eb] font-display text-xs sm:text-[13px] font-bold shadow-[0_8px_24px_rgba(0,0,0,0.65)] transition hover:-translate-y-0.5 hover:brightness-110 cursor-pointer shrink-0"
          >
            <Compass className="h-4 w-4 mb-0.5" />
            <span>쉘터</span>
          </button>

          <div className="flex items-center gap-1 rounded-xl border border-[#d4a657]/40 bg-[#120d0a]/94 p-1.5 shadow-[0_10px_28px_rgba(0,0,0,0.65)] backdrop-blur-md">
            <Link
              href="/expedition/nearfield"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#f0c97a]/45 bg-[#9a6b2f]/25 px-2.5 sm:px-3.5 py-2 text-xs sm:text-[13px] font-bold text-[#fff2cc] transition hover:border-[#f0c97a] hover:bg-[#9a6b2f]/40 whitespace-nowrap"
            >
              <Footprints className="h-3.5 w-3.5 text-[#f0c97a]" />
              <span>지구 탐사</span>
              <span className="hidden sm:inline rounded-full bg-[#48a894]/30 px-1.5 py-0.5 font-mono text-[10px] text-[#7ee3ca]">
                {nearfieldDoneCount}/{NEARFIELD_SPOTS.length}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => {
                const regionAsPlanet =
                  selectedRegion !== "all" ? (selectedRegion as VoyagePlanetKey) : null;
                setVoyagePlanetKey(regionAsPlanet);
                setVoyageModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#7ee3ca]/45 bg-[#15322d]/85 px-2.5 sm:px-3.5 py-2 text-xs sm:text-[13px] font-bold text-[#d8fff5] transition hover:border-[#7ee3ca] hover:bg-[#1e463f] cursor-pointer whitespace-nowrap"
            >
              <Sailboat className="h-3.5 w-3.5 text-[#7ee3ca]" />
              <span>리카호 출항</span>
            </button>

            <button
              type="button"
              onClick={() =>
                handleSetMapViewMode(
                  mapViewMode === "starsea"
                    ? "globe3d"
                    : mapViewMode === "globe3d"
                      ? "atlas2d"
                      : "starsea"
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/20 bg-white/[0.06] px-2.5 sm:px-3.5 py-2 text-xs sm:text-[13px] font-bold text-[#f5efe3] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/22 cursor-pointer whitespace-nowrap"
            >
              {mapViewMode === "starsea" ? (
                <>
                  <Globe2 className="h-3.5 w-3.5 text-[#7ee3ca]" />
                  <span>지구 3D</span>
                </>
              ) : mapViewMode === "globe3d" ? (
                <>
                  <MapIcon className="h-3.5 w-3.5 text-[#f0c97a]" />
                  <span>지구 2D</span>
                </>
              ) : (
                <>
                  <Orbit className="h-3.5 w-3.5 text-[#f0c97a]" />
                  <span>성해 지도</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveModal("study")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/20 bg-white/[0.06] px-2.5 sm:px-3.5 py-2 text-xs sm:text-[13px] font-bold text-[#f5efe3] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/22 cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#7ee3ca]" />
              <span>나의 서재</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveModal("sites")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/20 bg-white/[0.06] px-2.5 sm:px-3.5 py-2 text-xs sm:text-[13px] font-bold text-[#f5efe3] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/22 cursor-pointer whitespace-nowrap"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#7ee3ca]" />
              <span>교육 사이트</span>
              <span className="hidden sm:inline rounded-full bg-[#48a894]/28 px-1.5 py-0.5 font-mono text-[10px] text-[#7ee3ca]">
                {activeSites.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveModal("ranking")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#f0c97a]/35 bg-[#d4a657]/12 px-2.5 sm:px-3 py-2 text-xs sm:text-[13px] font-bold text-[#fff1cb] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/25 cursor-pointer whitespace-nowrap"
            >
              <Trophy className="h-3.5 w-3.5 text-[#f0c97a]" />
              <span>랭킹</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveModal("guilds")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/20 bg-white/[0.06] px-2.5 sm:px-3 py-2 text-xs sm:text-[13px] font-bold text-[#f5efe3] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/22 cursor-pointer whitespace-nowrap"
            >
              <ScrollText className="h-3.5 w-3.5 text-[#f0c97a]" />
              <span>길드·등급</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveModal("roadmap")}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/20 bg-white/[0.06] px-3 py-2 text-[13px] font-bold text-[#f5efe3] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/22 cursor-pointer whitespace-nowrap"
            >
              <Award className="h-3.5 w-3.5 text-[#f0c97a]" />
              <span>로드맵</span>
            </button>
          </div>

          <a
            href={openLaunchUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="선택한 대륙으로 바로 출항"
            className="flex h-14 w-14 sm:h-[60px] sm:w-[60px] flex-col items-center justify-center rounded-full border-2 border-[#7ee3ca] bg-gradient-to-b from-[#429d8b] via-[#1e574c] to-[#10322b] text-[#fff9eb] font-display text-xs sm:text-[13px] font-bold shadow-[0_8px_24px_rgba(0,0,0,0.65)] transition hover:-translate-y-0.5 hover:brightness-110 shrink-0"
          >
            <Sparkles className="h-4 w-4 mb-0.5" />
            <span>출항</span>
          </a>
        </div>
      </nav>

      {/* Opening Story Intro Overlay */}
      <PortalIntroOverlay
        open={introOpen}
        userEmail={userEmail}
        openRealmCount={openRealmStates.length}
        onComplete={handleCompleteIntro}
      />

      {/* Rekcah Star Sea Voyage Modal (리카호 출항) */}
      <RekcahVoyageModal
        open={voyageModalOpen}
        onClose={() => setVoyageModalOpen(false)}
        initialPlanetKey={voyagePlanetKey}
      />

      {/* Modals: 3D Globe / Explorer Study / Education Sites / Roadmap Detail */}
      {activeModal !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a0705]/78 p-3 sm:p-5 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={(ev) => {
            if (ev.target === ev.currentTarget) setActiveModal(null);
          }}
        >
          <div className="flex max-h-[90dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[#d4a657]/60 bg-[var(--bg)] text-[var(--fg)] shadow-2xl">
            <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <CompassLogo className="w-7 h-7" />
                <h2 className="font-display text-base sm:text-lg font-bold">
                  {activeModal === "hq" && `${COMPAZ_HQ.name} · ${COMPAZ_SANCTUARY.name} & 지구 탐사`}
                  {activeModal === "shelter" && `${COMPAZ_SHELTER.dimensionName} · ${COMPAZ_SHELTER.name}`}
                  {activeModal === "ranking" && "컴파즈 개인별 · 6대 길드별 종합 랭킹"}
                  {activeModal === "guilds" && "6대 길드 행성 · 탐험 & 길드 & 생츄어리 인증 등급"}
                  {activeModal === "globe" && "지구 3D 지구본 · 컴파즈 성해"}
                  {activeModal === "study" && "나의 서재 · 성장 기록 및 공인인증"}
                  {activeModal === "sites" && `연결된 교육 사이트 (${activeSites.length})`}
                  {activeModal === "roadmap" && "대륙 탐사 로드맵 & 단계 기록"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 py-1 text-xs font-semibold hover:border-[var(--primary)] cursor-pointer"
              >
                <span>닫기</span>
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="portal-slg-scroll flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
              {feedbackBanner && (
                <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[var(--patina)] shrink-0" />
                  <span>{feedbackBanner}</span>
                </div>
              )}

              {activeModal === "ranking" && (
                <RankingBoard supabaseConfigured={supabaseConfigured} />
              )}

              {activeModal === "guilds" && (
                <div className="space-y-5">
                  <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                    컴파즈 세계에는 학습 순서(Act)가 없습니다. 탐험가는 원하는 <strong>6대 길드(직업군)</strong>에 등록해 관리 대륙의 의뢰를 자유롭게 수행하며, 다른 길드의 대륙도 언제든 방문할 수 있습니다.
                  </p>

                  <div className="space-y-3">
                    {COMPAZ_GUILDS.map((guild) => {
                      const guildStyle = GUILD_STYLE_BY_KEY[guild.key];
                      const characters = guild.realmKeys.flatMap((rk) =>
                        getCharactersByRealm(rk)
                      );
                      return (
                        <div
                          key={guild.key}
                          className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 space-y-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: guildStyle.color }}
                              />
                              <h3 className="font-display text-sm sm:text-base font-bold">
                                {guild.name}
                              </h3>
                              <span className="font-mono text-[11px] text-[var(--fg-muted)]">
                                {guild.englishName}
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {guild.realmKeys.map((rk) => (
                                <button
                                  key={rk}
                                  type="button"
                                  onClick={() => {
                                    handleSelectRealm(rk as RealmKey, true);
                                    setActiveModal(null);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[11px] font-bold hover:border-[var(--primary)] hover:text-[var(--primary)] cursor-pointer"
                                >
                                  <Compass className="h-3 w-3" />
                                  <span>{REALM_MAP_COORDS[rk as RealmKey]?.shortLabel ?? rk}</span>
                                </button>
                              ))}
                            </div>
                          </div>

                          <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                            {guild.summary}
                          </p>

                          {characters.length > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                              {characters.map((ch) => (
                                <div
                                  key={ch.id}
                                  className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-xs space-y-1"
                                >
                                  <div className="flex items-center gap-1.5">
                                    <span
                                      className="h-2 w-2 rounded-full"
                                      style={{ backgroundColor: ch.accentColor }}
                                    />
                                    <strong>{ch.name}</strong>
                                    <span className="text-[11px] text-[var(--fg-muted)]">· {ch.role}</span>
                                  </div>
                                  <p className="text-[11px] text-[var(--fg-muted)] leading-snug">{ch.bio}</p>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-[11px] text-[var(--fg-muted)] italic">
                              담당 길드 멘토 배정 예정
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 space-y-2">
                      <h4 className="font-display text-sm font-bold">탐험 등급 (개인 · 5단계)</h4>
                      <div className="flex flex-wrap gap-1.5">
                        {EXPLORATION_RANKS.map((r) => (
                          <span
                            key={r.key}
                            className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs"
                            title={r.condition}
                          >
                            <strong>{r.tier}. {r.name}</strong>
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 space-y-2">
                      <h4 className="font-display text-sm font-bold">길드 인증 (일반 · 3단계)</h4>
                      <div className="flex flex-wrap gap-1.5">
                        {GUILD_CERT_TIERS.map((t) => (
                          <span
                            key={t.key}
                            className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs"
                            title={`${t.englishName} (${t.mode})`}
                          >
                            <strong>{t.name}</strong>
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 space-y-2">
                      <h4 className="font-display text-sm font-bold">생츄어리 인증 (최상위)</h4>
                      <div className="flex flex-wrap gap-1.5">
                        {SANCTUARY_CERT_TIERS.map((t) => (
                          <span
                            key={t.key}
                            className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs"
                            title={`${t.englishName} (${t.mode})`}
                          >
                            <strong>{t.name}</strong>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeModal === "hq" && (
                <div className="space-y-5">
                  <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                    {COMPAZ_HQ.tagline}
                  </p>

                  {/* 생츄어리 (아스트롤라베 환성 내부 지도) */}
                  <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#d4a657]/18 px-2.5 py-0.5 text-[11px] font-bold text-[var(--primary)]">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>{COMPAZ_SANCTUARY.englishName} · 아스트롤라베 환성 내부 구역</span>
                        </span>
                        <h3 className="mt-1.5 font-display text-base font-bold">{COMPAZ_SANCTUARY.name}</h3>
                        <p className="text-xs text-[var(--fg-muted)]">{COMPAZ_SANCTUARY.tagline}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href="/sanctuary"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/60 bg-[#d4a657]/15 px-3 py-1.5 text-xs font-bold text-[var(--primary)] hover:bg-[#d4a657]/25 transition"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>생츄어리 입장</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                        <Link
                          href="/guilds"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/60 bg-[#d4a657]/15 px-3 py-1.5 text-xs font-bold text-[var(--primary)] hover:bg-[#d4a657]/25 transition"
                        >
                          <ScrollText className="h-3.5 w-3.5" />
                          <span>길드 전당 · 장인 시험장</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {COMPAZ_SANCTUARY.zones.map((zone) => (
                        <button
                          key={zone.id}
                          type="button"
                          onClick={() => setActiveModal("study")}
                          className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3 text-left text-xs hover:border-[var(--primary)] transition cursor-pointer"
                        >
                          <div className="font-bold text-[var(--fg)]">{zone.name}</div>
                          <p className="mt-1 text-[11px] text-[var(--fg-muted)]">{zone.summary}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 아스트롤라베 길드 전당 · 장인 시험장 */}
                  <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 sm:p-5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#d4a657]/15 px-2.5 py-0.5 text-[11px] font-bold text-[var(--primary)]">
                          <ScrollText className="h-3.5 w-3.5" />
                          <span>Guild Hall &amp; Artisan Trial · 6대 길드</span>
                        </span>
                        <h3 className="mt-1.5 font-display text-base font-bold">
                          길드 전당 · 장인 시험장
                        </h3>
                        <p className="text-xs text-[var(--fg-muted)]">
                          6대 길드 등록(견습), 실무 의뢰 완수(기능공), 온라인 장인 시험(80% 이상 합격 시 장인 인증)과 5단계 개인 탐험 등급을 관리합니다.
                        </p>
                      </div>
                      <Link
                        href="/guilds"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/60 bg-[#d4a657]/15 px-3 py-1.5 text-xs font-bold text-[var(--primary)] hover:bg-[#d4a657]/25 transition"
                      >
                        <ScrollText className="h-3.5 w-3.5" />
                        <span>길드 전당 입장</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>

                  {/* 아스트롤라베 집결소 (원정대 · 반) */}
                  <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 sm:p-5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#d4a657]/15 px-2.5 py-0.5 text-[11px] font-bold text-[var(--primary)]">
                          <Flag className="h-3.5 w-3.5" />
                          <span>Muster Hall · 아스트롤라베 환성 원정대 집결소</span>
                        </span>
                        <h3 className="mt-1.5 font-display text-base font-bold">
                          아스트롤라베 집결소 · 원정대
                        </h3>
                        <p className="text-xs text-[var(--fg-muted)]">
                          원정대장(강사)이 발급한 집결 코드로 공식 학습 원정대(반)에 합류하고 원정대 깃발·공동 목표 문장을 확인합니다.
                        </p>
                      </div>
                      <Link
                        href="/muster"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/60 bg-[#d4a657]/15 px-3 py-1.5 text-xs font-bold text-[var(--primary)] hover:bg-[#d4a657]/25 transition"
                      >
                        <Flag className="h-3.5 w-3.5" />
                        <span>집결소 입장</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>

                  {/* 워프게이트 · 랑글리아 행성 (아스트롤라베 환성 지하 고대 천문 유적) */}
                  <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 sm:p-5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#d4a657]/15 px-2.5 py-0.5 text-[11px] font-bold text-[var(--primary)]">
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>{COMPAZ_WARP_GATE.englishName} · {COMPAZ_WARP_GATE.location}</span>
                        </span>
                        <h3 className="mt-1.5 font-display text-base font-bold">
                          {COMPAZ_WARP_GATE.name} · 랑글리아 행성 (AI 길드)
                        </h3>
                        <p className="text-xs text-[var(--fg-muted)]">{COMPAZ_WARP_GATE.tagline}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveModal(null);
                            setVoyagePlanetKey(null);
                            setVoyageModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--patina)] bg-[var(--patina-soft)] px-3 py-1.5 text-xs font-bold text-[var(--patina)] hover:brightness-110 transition cursor-pointer"
                        >
                          <Sailboat className="h-3.5 w-3.5" />
                          <span>리카호 출항</span>
                        </button>
                        <Link
                          href={COMPAZ_WARP_GATE.path}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/60 bg-[#d4a657]/15 px-3 py-1.5 text-xs font-bold text-[var(--primary)] hover:bg-[#d4a657]/25 transition"
                        >
                          <span>워프게이트 이동</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>

                  {/* 지구 탐사 (환성 출발 공통 기초 구역) */}
                  <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--patina-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--patina)]">
                          <Footprints className="h-3.5 w-3.5" />
                          <span>지구 탐사 ({nearfieldDoneCount}/{NEARFIELD_SPOTS.length})</span>
                        </span>
                        <h3 className="mt-1.5 font-display text-base font-bold">아스트롤라베 환성 · 지구 탐사 입문</h3>
                      </div>
                      <Link
                        href="/expedition/nearfield"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/60 bg-[#d4a657]/15 px-3 py-1.5 text-xs font-bold text-[var(--primary)] hover:bg-[#d4a657]/25 transition"
                      >
                        <span>지구 탐사 출발하기</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {COMPAZ_NEARFIELD.sites.map((spot) => (
                        <Link
                          key={spot.id}
                          href="/expedition/nearfield"
                          className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2.5 text-xs hover:border-[var(--primary)] transition"
                        >
                          <div className="font-bold">{spot.name}</div>
                          <p className="mt-1 text-[11px] text-[var(--fg-muted)]">{spot.summary}</p>
                        </Link>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#d4a657]/35 bg-[var(--surface-subtle)] px-4 py-3 text-xs">
                    <span className="text-[var(--fg-muted)]">
                      공부 중 잠시 숨을 고르거나 3단계 힌트가 필요하다면 궤도를 도는 <strong>{COMPAZ_SHELTER.dimensionName} ({COMPAZ_SHELTER.name})</strong> 로 {COMPAZ_SHELTER.portalName}을 여세요.
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveModal("shelter")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/60 bg-[#d4a657]/15 px-3 py-1.5 font-bold text-[var(--primary)] hover:bg-[#d4a657]/25 cursor-pointer"
                    >
                      <LampDesk className="h-3.5 w-3.5" />
                      <span>쉘터 위성 소환</span>
                    </button>
                  </div>
                </div>
              )}

              {activeModal === "shelter" && (
                <div className="space-y-4">
                  <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                    컴파즈 성해 밖 <strong>이면 차원</strong>에 떠 있는 <strong>컴파즈 쉘터</strong>입니다.
                    공부 중 막히거나 지칠 때 귀환 포털로 소환해 잠시 숨을 고르고 <strong>3단계 힌트</strong>를 얻거나, 지구 중앙 <strong>아스트롤라베 환성</strong>의 지구 탐사·나의 서재로 이동할 수 있습니다.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <Link
                      href="/shelter"
                      className="rounded-2xl border-2 border-[var(--primary)] bg-[var(--surface)] p-5 flex flex-col justify-between gap-3 hover:shadow-md transition"
                    >
                      <div className="space-y-1.5">
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--primary)]/15 px-2.5 py-0.5 text-[11px] font-bold text-[var(--primary)]">
                          <LampDesk className="h-3.5 w-3.5" />
                          <span>포털 소환 · 3단계 힌트실</span>
                        </div>
                        <h3 className="font-display text-lg font-bold">컴파즈 쉘터 힌트실</h3>
                        <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                          Ping9·리눅스·SW·데이터·지구 탐사 중 막혔을 때 정답 스포일러 없이 1→2→3단계 실마리를 확인하고 바로 복귀합니다.
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--primary)]">
                        <span>컴파즈 쉘터 입장</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </Link>

                    <Link
                      href="/expedition/nearfield"
                      className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 flex flex-col justify-between gap-3 hover:border-[var(--primary)] hover:shadow-md transition"
                    >
                      <div className="space-y-1.5">
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--patina-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--patina)]">
                          <Footprints className="h-3.5 w-3.5" />
                          <span>지구 공통 기초 입문 ({nearfieldDoneCount}/{NEARFIELD_SPOTS.length})</span>
                        </div>
                        <h3 className="font-display text-lg font-bold">지구 탐사 떠나기</h3>
                        <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                          나침반 광장, 봉화 등대 언덕(미니 터미널), 장인의 공방 터, 여명 출항 부두, 피토니아 공방·타불라 서고에서 공통 기초를 체험해 보세요.
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--primary)]">
                        <span>지구 탐사 지도로 이동</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </Link>

                    <button
                      type="button"
                      onClick={() => setActiveModal("study")}
                      className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 text-left flex flex-col justify-between gap-3 hover:border-[var(--primary)] transition cursor-pointer"
                    >
                      <div className="space-y-1.5">
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--fg-muted)]">
                          <BookOpen className="h-3.5 w-3.5" />
                          <span>탐험 수첩 · 공인 인증</span>
                        </div>
                        <h3 className="font-display text-lg font-bold">나의 서재 열기</h3>
                        <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                          탐험가 등급({studySummary.currentLevel.title}), 완료한 단계({studySummary.totalCompletedSteps}개), 획득한 인증서를 한곳에서 확인합니다.
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--primary)]">
                        <span>나의 서재 보기 →</span>
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {activeModal === "globe" && (
                <RoadmapWorldMap
                  realmStates={realmStates}
                  activeRealmKey={selectedRealmKey}
                  studyLevelTitle={studySummary.currentLevel.title}
                  offlineCertCount={studySummary.offlineCertCount}
                  onSelectRealm={(key) => handleSelectRealm(key, false)}
                  onEnterRealmDetail={handleEnterRealmDetail}
                  onOpenStudy={() => setActiveModal("study")}
                  onGrantLicense={handleGrantLicense}
                />
              )}

              {activeModal === "study" && (
                <ExplorerStudyView
                  summary={studySummary}
                  userEmail={userEmail}
                  isPreviewMode={isPreviewMode}
                  onEnterRealm={handleEnterRealmDetail}
                  onBackToWorld={() => setActiveModal("globe")}
                />
              )}

              {activeModal === "sites" && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {CATEGORY_TABS.map((tab) => {
                        const active = selectedCategory === tab.value;
                        return (
                          <button
                            key={tab.value}
                            type="button"
                            onClick={() => setSelectedCategory(tab.value)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer ${
                              active
                                ? "bg-[var(--primary)] text-[var(--primary-fg)] font-semibold"
                                : "border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:border-[var(--primary)]"
                            }`}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="relative w-full sm:w-64">
                      <Search className="w-4 h-4 text-[var(--fg-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="교육 사이트 검색..."
                        className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs focus:outline-none focus:border-[var(--primary)]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredSites.map((site) => {
                      const isIntegrated = site.auth_mode === "supabase_sso";
                      return (
                        <article
                          key={site.id}
                          className="group rounded-2xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--primary)] p-5 flex flex-col justify-between gap-4 transition"
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[var(--surface-subtle)] text-[var(--fg-muted)] border border-[var(--border)]">
                                  {CATEGORY_LABELS[site.category]}
                                </span>
                                {site.badge && site.badge.trim().toUpperCase() !== "SSO" && (
                                  <span
                                    className="px-2.5 py-0.5 rounded-full text-xs font-semibold"
                                    style={{
                                      backgroundColor: "var(--brass-soft)",
                                      color: "var(--primary)",
                                    }}
                                  >
                                    {site.badge}
                                  </span>
                                )}
                              </div>
                              <span className="px-2 py-0.5 rounded-md border border-[var(--border)] text-xs text-[var(--fg-muted)] shrink-0">
                                {VISIBILITY_LABELS[site.visibility]}
                              </span>
                            </div>

                            <div>
                              <h3 className="font-display text-base font-bold group-hover:text-[var(--primary)] transition">
                                {site.title}
                              </h3>
                              <p className="text-xs text-[var(--fg-muted)] mt-1 leading-relaxed">
                                {site.description || site.url}
                              </p>
                              <div className="mt-2 font-mono text-[11px] text-[var(--fg-muted)] truncate">
                                {site.url.replace(/^https?:\/\//, "")}
                              </div>
                            </div>
                          </div>

                          <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center gap-1.5 text-xs ${
                                isIntegrated
                                  ? "text-[var(--patina)] font-semibold"
                                  : "text-[var(--fg-muted)]"
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isIntegrated ? "bg-[var(--patina)]" : "bg-[var(--fg-muted)]"
                                }`}
                              />
                              {AUTH_MODE_LABELS[site.auth_mode]}
                            </span>

                            <a
                              href={site.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] group-hover:bg-[var(--primary)] group-hover:text-[var(--primary-fg)] text-xs font-semibold transition"
                            >
                              <span>바로 이동</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeModal === "roadmap" && activeBundle && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {bundles.map((b) => (
                        <button
                          key={b.assignment.id}
                          type="button"
                          onClick={() => setSelectedId(b.assignment.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                            b.assignment.id === activeBundle.assignment.id
                              ? "bg-[var(--primary)] text-[var(--primary-fg)]"
                              : "border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)]"
                          }`}
                        >
                          {b.roadmap.title} ({b.stats.percent}%)
                        </button>
                      ))}
                    </div>
                    <Link
                      href="/roadmap"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--primary)] hover:underline"
                    >
                      <span>전체 로드맵 페이지 열기</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  <RoadmapVoyageMap
                    bundle={activeBundle}
                    noteDrafts={noteDrafts}
                    onNoteDraftChange={(key, value) =>
                      setNoteDrafts((prev) => ({ ...prev, [key]: value }))
                    }
                    onSaveStep={handleSaveStep}
                    isPending={isPending}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {activeBundle.steps.map((step) => (
                      <div
                        key={step.key}
                        className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold">{step.title}</span>
                          <span className="inline-flex items-center gap-1 text-[11px] text-[var(--fg-muted)]">
                            <Clock className="w-3 h-3" />
                            {STEP_STATUS_LABELS[step.effectiveStatus]}
                          </span>
                        </div>
                        {step.description && (
                          <p className="text-xs text-[var(--fg-muted)]">{step.description}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
