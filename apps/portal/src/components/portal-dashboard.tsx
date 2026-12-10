"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Award,
  BookOpen,
  Compass,
  Eye,
  Flag,
  Footprints,
  LampDesk,
  Map as MapIcon,
  Minimize2,
  Moon,
  Orbit,
  Play,
  RotateCcw,
  Sailboat,
  ScrollText,
  Settings,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  getCharactersByRealm,
  getGuildByRealm,
  type GuildKey,
  type StoryRealmKey,
} from "@compazplay/registry";
import { updateMyStepProgress } from "@/app/roadmap/actions";
import { CompassLogo } from "@/components/compass-logo";
import { LogoutConfirmButton } from "@/components/logout-confirm-button";
import { PortalIntroOverlay } from "@/components/portal-intro-overlay";
import { PortalLeftGlobe } from "@/components/portal-left-globe";
import {
  PortalQuickModals,
  type PortalModalKind,
} from "@/components/portal/portal-quick-modals";
import { RekcahVoyageModal } from "@/components/rekcah-voyage-modal";
import { StarSeaMap } from "@/components/star-sea-map";
import {
  isSfxMuted,
  playCompassClick,
  setSfxMuted,
} from "@/lib/audio/compaz-sfx";
import {
  EARTH_DOMAINS,
  GUILD_PLANET_ORDER,
  resolveAllPlanetsWithManifest,
  type EarthDomainConfig,
} from "@/lib/planets-config";
import type { VoyagePlanetKey } from "@/lib/voyage";
import {
  buildExplorerPreviewData,
  computeStudySummary,
  computeWorldRealmStates,
  EXPLORER_REALMS,
  matchBundleToRealmKey,
  REALM_ORDER,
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
import type { PortalSite } from "@/lib/portal-types";
import type {
  MergedRoadmapStep,
  StepStatus,
  StudentRoadmapBundle,
} from "@/lib/roadmap-types";
import type { EffectiveRealmManifest } from "@/lib/realm-control";
import { disableUserTestMode } from "@/lib/view-mode";
import { useAtlasZoomPan } from "@/hooks/use-atlas-zoom-pan";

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
  initialMapView?: MapViewMode;
}

type ModalKind = PortalModalKind;
type RightPanelTab = "open" | "realms";
type MapViewMode = "starsea" | "atlas2d";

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

const EARTH_TERRITORY_2D_LAYOUT: Record<
  Exclude<EarthDomainConfig["id"], "astrolabe-ring">,
  { readonly x: number; readonly y: number; readonly badge: string }
> = {
  "dawn-peninsula": { x: 33, y: 48, badge: "입문 4거점" },
  "scholar-archipelago": { x: 68, y: 44, badge: "Python · SQL" },
  "guild-continent": { x: 25, y: 65, badge: "길드 전당" },
  "expedition-plains": { x: 75, y: 66, badge: "집결소" },
  "sanctuary-isle": { x: 50, y: 72, badge: "마스터 인증" },
  "mercenary-harbor": { x: 28, y: 31, badge: "준비 중" },
};

const EARTH_SURROUNDING_DOMAINS = EARTH_DOMAINS.filter(
  (
    domain,
  ): domain is EarthDomainConfig & {
    id: Exclude<EarthDomainConfig["id"], "astrolabe-ring">;
  } => domain.id !== "astrolabe-ring",
);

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
    body: "지도·비지도 학습, 피처 엔지니어링, 교차검증과 모델 평가 파이프라인을 전략 대화형으로 탐험하는 랑글리아 행성의 머신러닝 고원입니다.",
  },
  agent: {
    headline: "오라클 그래프 성채 · LangChain · LangGraph AI 에이전트",
    body: "LangChain 프롬프트·도구 체인·RAG부터 LangGraph 상태 그래프 분기·순환·체크포인트·멀티 에이전트 협업까지 통합 구축하는 AI 최전선입니다. (아리아 직조사 예정)",
  },
};

const REALM_SHORT_LABEL_BY_KEY: Record<RealmKey, string> = Object.fromEntries(
  (Object.keys(REALM_MAP_COORDS) as RealmKey[]).map((k) => [k, REALM_MAP_COORDS[k].shortLabel]),
) as Record<RealmKey, string>;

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
  initialMapView,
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
  const [mapViewMode, setMapViewMode] = useState<MapViewMode>(initialMapView ?? "starsea");
  const [atlasEarthOnly, setAtlasEarthOnly] = useState(true);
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
  const [sfxMuted, setSfxMutedState] = useState(false);

  useEffect(() => {
    setNearfieldDoneCount(loadNearfieldState().completedSpots.length);
    setSfxMutedState(isSfxMuted());
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setDialogueVisible(false);
    }
    try {
      if (initialMapView) {
        setMapViewMode(initialMapView);
        window.localStorage.setItem(MAP_VIEW_STORAGE_KEY, initialMapView);
      } else {
        const savedView = window.localStorage.getItem(MAP_VIEW_STORAGE_KEY);
        if (savedView === "atlas2d") {
          setMapViewMode("atlas2d");
        } else if (savedView === "starsea" || savedView === "globe3d") {
          setMapViewMode("starsea");
          if (savedView === "globe3d") {
            window.localStorage.setItem(MAP_VIEW_STORAGE_KEY, "starsea");
          }
        }
      }
      const savedOpenOnly = window.localStorage.getItem(OPEN_ONLY_STORAGE_KEY);
      if (savedOpenOnly === "true") {
        setOpenOnlyMode(true);
      }
    } catch {
      // Ignore storage access errors
    }
  }, [initialMapView]);

  // Interactive Map Zoom & Pan (1.0x ~ 2.5x) — shared across Star Sea & Earth 2D Atlas
  const {
    viewportRef: mapViewportRef,
    zoom: mapZoom,
    pan: mapPan,
    isPanning,
    applyZoom,
    resetView: resetMapView,
    wasDragged: wasMapDragged,
    handlers: mapZoomPanHandlers,
  } = useAtlasZoomPan();

  const handleSetMapViewMode = useCallback(
    (mode: MapViewMode) => {
      setMapViewMode(mode);
      resetMapView();
      try {
        window.localStorage.setItem(MAP_VIEW_STORAGE_KEY, mode);
      } catch {
        // Ignore storage access errors
      }
    },
    [resetMapView],
  );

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

  const realmProgressByKey = useMemo(() => {
    const map: Partial<Record<RealmKey, number>> = {};
    for (const st of realmStates) {
      if (st.progressPercent > 0) {
        map[st.realm.key] = st.progressPercent;
      }
    }
    return map;
  }, [realmStates]);

  const allPlanetsResolved = useMemo(
    () => resolveAllPlanetsWithManifest(realmManifest, realmProgressByKey),
    [realmManifest, realmProgressByKey]
  );

  const visibleGuildPlanetTabs = useMemo(
    () =>
      GUILD_PLANET_ORDER.map((key) => allPlanetsResolved[key]).filter(
        (item) => !item.isPlanetHidden
      ),
    [allPlanetsResolved]
  );

  const activeSites = useMemo(() => sites.filter((s) => s.is_active), [sites]);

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

  const atlasDisplayedRealmStates = useMemo(
    () =>
      atlasEarthOnly
        ? realmStates.filter((st) => EARTH_ONLY_REALM_KEYS.has(st.realm.key))
        : displayedRealmStates,
    [atlasEarthOnly, displayedRealmStates, realmStates]
  );

  const displayedRealmKeySet = useMemo(
    () => new Set(atlasDisplayedRealmStates.map((st) => st.realm.key)),
    [atlasDisplayedRealmStates]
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

  const filteredRealmStates = useMemo(() => {
    if (selectedRegion === "all") return displayedRealmStates;
    return displayedRealmStates.filter(
      (st) => REALM_REGION_BY_KEY[st.realm.key] === selectedRegion
    );
  }, [displayedRealmStates, selectedRegion]);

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

  function handleToggleSfxMute() {
    const nextMuted = setSfxMuted(!sfxMuted);
    setSfxMutedState(nextMuted);
    if (!nextMuted) {
      playCompassClick();
    }
  }

  function handleSelectRealm(realmKey: RealmKey, openDialogue = true) {
    playCompassClick();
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
  const hasAssignedSteps = studySummary.totalAssignedSteps > 0;
  const nearfieldPct = Math.min(
    100,
    Math.round((nearfieldDoneCount / Math.max(1, NEARFIELD_SPOTS.length)) * 100)
  );
  const stepPct = hasAssignedSteps
    ? Math.min(100, Math.round((studySummary.totalCompletedSteps / totalSteps) * 100))
    : nearfieldPct;
  const openPct = Math.round((openRealmStates.length / REALM_ORDER.length) * 100);
  const stagePct = Math.min(100, studySummary.stageCertCount * 20);
  const offlinePct = Math.min(100, studySummary.offlineCertCount * 25);

  return (
    <main className="portal-slg-stage" aria-label="컴파즈 성해 지도 · 아스트롤라베 환성">
      {userTestMode && (
        <div
          role="status"
          className="fixed top-0 left-0 right-0 z-50 flex h-9 items-center justify-center gap-2.5 border-b border-amber-400/65 bg-[#1a130b]/96 px-3 text-xs font-semibold text-amber-200 shadow-[0_6px_20px_rgba(0,0,0,0.65)] backdrop-blur-md whitespace-nowrap overflow-x-auto"
        >
          <span className="inline-flex items-center gap-1.5 shrink-0">
            <Eye className="h-3.5 w-3.5 text-amber-400 shrink-0" />
            <span>사용자 모드 테스트 중 (일반 학생 시점)</span>
          </span>
          <button
            type="button"
            data-qa="ui-portal-17-exit-preview"
            onClick={() => {
              disableUserTestMode();
              window.location.assign("/admin");
            }}
            className="shrink-0 rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-bold text-[#1a130b] transition hover:bg-amber-300 cursor-pointer whitespace-nowrap"
          >
            관리자 모드로 복귀
          </button>
        </div>
      )}
      {/* 1. Full-Bleed Main World Canvas: Star Sea Atlas / 2D Earth Atlas */}
      {mapViewMode === "starsea" ? (
        <section
          className="absolute inset-0 overflow-hidden bg-[#0d1b24]"
          aria-label="컴파즈 성해 지도"
        >
          <div className="relative h-full w-full">
            <StarSeaMap
              selectedPlanetKey={selectedStarSeaPlanet}
              realmManifest={realmManifest}
              realmProgressByKey={realmProgressByKey}
              zoomPan={{
                viewportRef: mapViewportRef,
                zoom: mapZoom,
                pan: mapPan,
                isPanning,
                wasDragged: wasMapDragged,
                handlers: mapZoomPanHandlers,
              }}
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
              onOpenEarthMap={() => handleSetMapViewMode("atlas2d")}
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
      ) : (
      <section
        ref={mapViewportRef}
        {...mapZoomPanHandlers}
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
              height: "min(calc(100dvh - 56px), calc(98vw * 768 / 1376))",
              aspectRatio: "1376 / 768",
            }}
          >
            <img
              src="/images/portal-world-map-v2.webp"
              alt="compazplay 대항해 세계 지도"
              draggable={false}
              className="absolute inset-0 h-full w-full object-fill pointer-events-none"
            />
            <div className="portal-slg-grid pointer-events-none absolute inset-0" aria-hidden="true" />

            {/* Ocean Watermark Label (비나리아 대양 · 지구 공통 기초) */}
            <div className="pointer-events-none absolute inset-0 select-none" aria-hidden="true">
              {[{ label: "비나리아 대양", sub: "Binaria Ocean · 지구 공통 기초", x: 50, y: 29 }].map((sea) => (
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

              {/* Earth Territory Nautical Routes (Astrolabe -> 6 Surrounding Earth Domains) */}
              {atlasEarthOnly &&
                EARTH_SURROUNDING_DOMAINS.map((domain) => {
                const pos = EARTH_TERRITORY_2D_LAYOUT[domain.id];
                const sx = toMapSvgX(pos.x);
                const sy = toMapSvgY(pos.y);
                const mx = (ASTROLABE_CX + sx) / 2;
                const my = (ASTROLABE_CY + sy) / 2 - 14;
                const isPlanned = domain.status === "coming_soon" || !domain.href;
                return (
                  <path
                    key={`earth-route-${domain.id}`}
                    d={`M ${ASTROLABE_CX} ${ASTROLABE_CY} Q ${mx} ${my} ${sx} ${sy}`}
                    fill="none"
                    stroke={isPlanned ? "rgba(212, 166, 87, 0.28)" : "rgba(126, 227, 202, 0.45)"}
                    strokeWidth={isPlanned ? 1.2 : 1.7}
                    strokeDasharray={isPlanned ? "4 6" : "6 4"}
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                  />
                );
              })}

              {/* Hub Nautical Routes (Astrolabe -> Earth Polar Bases) */}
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
              data-qa="ui-earth-territory-astrolabe-ring"
              onClick={() => {
                if (wasMapDragged()) return;
                setActiveModal("hq");
              }}
              style={{
                left: "50%",
                top: "50%",
                transform: `translate(-50%, -50%) scale(${(1 / Math.pow(mapZoom, 0.55)).toFixed(3)})`,
              }}
              title="아스트롤라베 환성 · 세계의 중심 거점 (출항 부두 · 워프게이트)"
              className="absolute z-15 flex flex-col items-center gap-1 cursor-pointer group"
            >
              <span className="rounded-full p-0.5 border-2 border-[#f0c97a] bg-[#16100b]/92 shadow-[0_6px_18px_rgba(0,0,0,0.65)] transition group-hover:scale-105">
                <CompassLogo className="w-10 h-10" />
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[#d4a657]/60 bg-[#140f0b]/92 px-2.5 py-0.5 text-[11px] font-bold text-[#f0c97a] shadow-lg whitespace-nowrap">
                <span>아스트롤라베 환성</span>
                <span className="rounded bg-[#d4a657]/25 px-1 text-[9.5px] text-[#fff2c6]">중심 항구</span>
              </span>
            </button>

            {/* Orbiting Shelter Satellite Marker (성좌의 틈 · 이면 차원 궤도 위성) */}
            <Link
              href="/shelter"
              data-qa="ui-earth-territory-shelter"
              onClick={(e) => {
                if (wasMapDragged()) {
                  e.preventDefault();
                }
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
            </Link>

            {/* Earth 6 Surrounding Territories (06-earth.md SSOT) + Stone Warp Gate */}
            {atlasEarthOnly && (
              <>
                {EARTH_SURROUNDING_DOMAINS.map((domain) => {
                const pos = EARTH_TERRITORY_2D_LAYOUT[domain.id];
                const isPlanned = domain.status === "coming_soon" || !domain.href;
                const scaleStyle = {
                  left: `${pos.x}%`,
                  top: `${pos.y}%`,
                  transform: `translate(-50%, -50%) scale(${(1 / Math.pow(mapZoom, 0.55)).toFixed(3)})`,
                };
                const iconEl =
                  domain.id === "dawn-peninsula" ? (
                    <Footprints className="h-3.5 w-3.5" />
                  ) : domain.id === "scholar-archipelago" ? (
                    <BookOpen className="h-3.5 w-3.5" />
                  ) : domain.id === "guild-continent" ? (
                    <ScrollText className="h-3.5 w-3.5" />
                  ) : domain.id === "expedition-plains" ? (
                    <Flag className="h-3.5 w-3.5" />
                  ) : domain.id === "sanctuary-isle" ? (
                    <ShieldCheck className="h-3.5 w-3.5" />
                  ) : (
                    <Compass className="h-3.5 w-3.5 opacity-80" />
                  );

                if (isPlanned || !domain.href) {
                  return (
                    <button
                      key={domain.id}
                      type="button"
                      data-qa={`ui-earth-territory-${domain.id}`}
                      aria-disabled="true"
                      onClick={() => {
                        if (wasMapDragged()) return;
                        setFeedbackBanner(
                          `${domain.name} (${domain.facilities})는 추후 개방 예정입니다.`,
                        );
                      }}
                      style={scaleStyle}
                      title={`${domain.name} · ${domain.facilities} (준비 중)`}
                      className="absolute z-15 flex flex-col items-center gap-1 opacity-80 hover:opacity-100 cursor-not-allowed group"
                    >
                      <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-dashed border-[#c9a252]/65 bg-[#1a1510]/92 text-[#c9b798] shadow-lg">
                        {iconEl}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md border border-[#c9a252]/45 bg-[#14100c]/94 px-2 py-0.5 text-[10.5px] font-bold text-[#dfd2bc] shadow-lg whitespace-nowrap">
                        <span aria-hidden="true" className="text-[9.5px] text-[#c9a252]">
                          {domain.landformIcon}
                        </span>
                        <span>{domain.name}</span>
                        <span className="rounded bg-[#c9a252]/20 px-1 text-[8.5px] font-bold text-[#e6c47e]">
                          {pos.badge}
                        </span>
                      </span>
                    </button>
                  );
                }

                return (
                  <Link
                    key={domain.id}
                    href={domain.href}
                    data-qa={`ui-earth-territory-${domain.id}`}
                    onClick={(e) => {
                      if (wasMapDragged()) {
                        e.preventDefault();
                      }
                    }}
                    style={scaleStyle}
                    title={`${domain.name} (${domain.englishName}) · ${domain.facilities}`}
                    className="absolute z-15 flex flex-col items-center gap-1 group"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#7ee3ca] bg-[#13322c]/95 text-[#7ee3ca] shadow-lg transition group-hover:scale-105 group-hover:border-[#f0c97a]">
                      {iconEl}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md border border-[#7ee3ca]/65 bg-[#0e1917]/95 px-2 py-0.5 text-[10.5px] font-bold text-[#dffef6] shadow-lg whitespace-nowrap transition group-hover:border-[#f0c97a]">
                      <span aria-hidden="true" className="text-[9.5px] text-[#f0c97a]">
                        {domain.landformIcon}
                      </span>
                      <span>{domain.name}</span>
                      <span className="rounded bg-[#48a894]/30 px-1 text-[8.5px] font-bold text-[#9ee8d5]">
                        {pos.badge}
                      </span>
                    </span>
                  </Link>
                );
              })}

              <button
                type="button"
                data-qa="ui-earth-territory-warp-gate"
                onClick={() => {
                  if (wasMapDragged()) return;
                  setVoyagePlanetKey(null);
                  setVoyageModalOpen(true);
                }}
                style={{
                  left: "63%",
                  top: "57%",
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
                    if (wasMapDragged()) return;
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

      {/* Map View Mode Toggle (성해 지도 | 지구 지도 | 6대 행성 지도) */}
      <div
        className={`absolute left-1/2 ${
          userTestMode ? "top-[96px]" : "top-[60px]"
        } z-25 -translate-x-1/2 flex items-center justify-center px-2 max-w-[calc(100vw-24px)] pointer-events-none`}
        aria-label="성해 지도 · 지구 지도 · 행성별 지도 전환"
      >
        <div
          className="pointer-events-auto inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-xl border border-[#d4a657]/50 bg-[#120d0a]/92 p-1 shadow-[0_8px_24px_rgba(0,0,0,0.55)] backdrop-blur-md"
          role="group"
          aria-label="성해 지도 / 지구 지도 / 행성별 지도 전환"
        >
          <button
            type="button"
            onClick={() => handleSetMapViewMode("starsea")}
            aria-pressed={mapViewMode === "starsea"}
            className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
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
            onClick={() => handleSetMapViewMode("atlas2d")}
            aria-pressed={mapViewMode === "atlas2d"}
            className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
              mapViewMode === "atlas2d"
                ? "bg-[#d4a657]/28 text-[#fff3d2] border border-[#f0c97a]/70"
                : "text-[#b8a58b] hover:text-[#f5efe3] border border-transparent"
            }`}
          >
            <MapIcon className="h-3.5 w-3.5 text-[#f0c97a]" />
            <span>지구 지도</span>
          </button>

          <span
            className="mx-1 h-4 w-px shrink-0 bg-[#d4a657]/30"
            aria-hidden="true"
          />

          {visibleGuildPlanetTabs.map((item) => (
            <Link
              key={item.planet.key}
              href={`/planets/${item.planet.key}`}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-transparent px-2 py-1 text-[11px] font-semibold text-[#cbb89b] transition hover:border-[#d4a657]/45 hover:bg-[#d4a657]/12 hover:text-[#fff3d2] whitespace-nowrap"
              title={`${item.planet.name} (${item.planet.guildName}) 지도 열기`}
            >
              <span
                className="h-2 w-2 rounded-full shrink-0"
                style={{ backgroundColor: item.planet.palette.accent }}
              />
              <span>{item.planet.shortName}</span>
            </Link>
          ))}

          {mapViewMode === "atlas2d" && (
            <>
              <span
                className="mx-1 h-4 w-px shrink-0 bg-[#d4a657]/30"
                aria-hidden="true"
              />
              <button
                type="button"
                data-qa="ui-earth-map-scope-chip"
                aria-pressed={!atlasEarthOnly}
                onClick={() => setAtlasEarthOnly((v) => !v)}
                className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[10.5px] font-semibold transition cursor-pointer whitespace-nowrap ${
                  atlasEarthOnly
                    ? "border-[#7ee3ca]/55 bg-[#15322d] text-[#a7f2df] hover:border-[#7ee3ca]"
                    : "border-[#f0c97a]/65 bg-[#2a1f12] text-[#fff3d2] hover:border-[#f0c97a]"
                }`}
                title={
                  atlasEarthOnly
                    ? "지구 영지 7곳 · 남북 극지 표시 중 (클릭 시 전체 16대륙 확장)"
                    : "전체 16대륙 표시 중 (클릭 시 지구 영지 7곳 · 극지 중심으로 복귀)"
                }
              >
                <span>{atlasEarthOnly ? "지구 영지 · 극지" : "전체 16대륙"}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Map Zoom Controls (Bottom-Right above dock — available on both Star Sea & 2D Earth Atlas) */}
      <div
        data-qa="ui-portal-zoom-controls"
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
          aria-label="초기화"
          className="w-10 rounded-md py-0.5 text-center font-mono text-[10px] font-bold text-[#f0c97a] hover:bg-white/[0.08] cursor-pointer"
        >
          {mapZoom > 1 ? "초기화" : `${Math.round(mapZoom * 100)}%`}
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
            title="원래 화면으로 복귀 (100%)"
            aria-label="원래 화면으로 복귀"
            className="inline-flex h-7 w-8 items-center justify-center rounded-lg border border-[#48a894]/40 bg-[#245b50]/35 text-[#7ee3ca] transition hover:border-[#7ee3ca] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* 2. Top Commander & Explorer Metrics HUD Bar */}
      <header
        className={`absolute ${
          userTestMode ? "top-9" : "top-0"
        } left-0 right-0 z-30 flex flex-wrap items-center justify-between gap-2.5 border-b border-[#d4a657]/40 bg-gradient-to-b from-[#110c08]/95 to-[#18120d]/86 px-3.5 py-2 backdrop-blur-md`}
      >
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
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#d4a657]/45 bg-[#221a13]/90 py-0.5 pl-0.5 pr-3 transition hover:border-[#f0c97a]"
          >
            <CompassLogo className="w-8 h-8" />
            <span className="flex flex-col leading-tight">
              <span className="font-display text-[13px] font-bold text-[#f0c97a] whitespace-nowrap">컴파즈 (CompaZ)</span>
              <span className="text-[10px] text-[#b8a58b] whitespace-nowrap">컴파즈 성해 · 아스트롤라베 환성</span>
            </span>
          </Link>

          <div className="flex items-center gap-2 border-l border-[#d4a657]/25 pl-2.5 min-w-0">
            <span
              data-qa="ui-portal-hud-rank"
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#f0c97a]/55 bg-[#2a1f12]/90 px-2 py-0.5 text-[10.5px] font-bold text-[#f0c97a] whitespace-nowrap"
              title={`탐험가 등급: ${studySummary.currentLevel.title}`}
            >
              <Award className="h-3 w-3 text-[#f0c97a]" />
              <span>{studySummary.currentLevel.title}</span>
            </span>
            <span className="hidden md:inline font-mono text-[10px] text-[#d4a657] max-w-[150px] truncate">
              {userEmail}
            </span>
          </div>
        </div>

        {/* 4 Explorer Metrics (matching SLG Resource Strip) */}
        <div className="hidden lg:flex items-center gap-2" aria-label="탐험가 4대 지표">
          <div className="min-w-[88px] rounded-lg border border-[#d4a657]/25 bg-[#0e0a07]/70 px-2.5 py-1">
            <div className="flex items-center justify-between gap-2 text-[10px] whitespace-nowrap">
              <span className="text-[#b8a58b] font-semibold">열린 대륙</span>
              <span className="font-mono font-bold text-[#f5efe3] tabular-nums">
                {openRealmStates.length}/{REALM_ORDER.length}
              </span>
            </div>
            <div className="mt-1 h-1 w-full rounded-full bg-white/10 overflow-hidden">
              <div className="h-full rounded-full bg-[#48a894]" style={{ width: `${openPct}%` }} />
            </div>
          </div>

          <div className="min-w-[96px] rounded-lg border border-[#d4a657]/25 bg-[#0e0a07]/70 px-2.5 py-1">
            <div className="flex items-center justify-between gap-2 text-[10px] whitespace-nowrap">
              <span className="text-[#b8a58b] font-semibold">
                {hasAssignedSteps ? "완료 단계" : "완료 거점"}
              </span>
              <span className="font-mono font-bold text-[#f5efe3] tabular-nums">
                {hasAssignedSteps
                  ? `${studySummary.totalCompletedSteps}/${studySummary.totalAssignedSteps}`
                  : `${nearfieldDoneCount}/${NEARFIELD_SPOTS.length}`}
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
            data-qa="ui-portal-sfx-toggle"
            onClick={handleToggleSfxMute}
            aria-pressed={sfxMuted}
            aria-label={sfxMuted ? "효과음 켜기" : "효과음 끄기"}
            title={sfxMuted ? "효과음 음소거 해제" : "효과음 음소거"}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#d4a657]/35 bg-[#1e1712]/85 text-[#e6dac3] transition hover:border-[#f0c97a] hover:text-white cursor-pointer"
          >
            {sfxMuted ? (
              <VolumeX className="h-3.5 w-3.5 text-[#b09d85]" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-[#f0c97a]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setIntroOpen(true)}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#d4a657]/35 bg-[#1e1712]/85 px-2.5 py-1.5 text-[11px] font-semibold text-[#e6dac3] transition hover:border-[#f0c97a] hover:text-white cursor-pointer whitespace-nowrap"
            title="프롤로그 다시보기"
          >
            <Play className="h-3 w-3 text-[#f0c97a] shrink-0" />
            <span className="hidden sm:inline">프롤로그 다시보기</span>
          </button>
          <button
            type="button"
            data-qa="ui-portal-briefing-toggle"
            aria-expanded={dialogueVisible}
            onClick={() => setDialogueVisible((v) => !v)}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#d4a657]/35 bg-[#1e1712]/85 px-2.5 py-1.5 text-[11px] font-semibold text-[#e6dac3] transition hover:border-[#f0c97a] hover:text-white cursor-pointer whitespace-nowrap"
          >
            <span>{dialogueVisible ? "브리핑 접기" : "오리온 브리핑"}</span>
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

      {/* 2.5 Left Interactive 2D Astrolabe Mini-Atlas Widget (available on both Star Sea & Earth Atlas) */}
      <div
        className={
          userTestMode
            ? "pointer-events-none absolute inset-x-0 top-9 bottom-0 z-20 [&>*]:pointer-events-auto"
            : "contents"
        }
      >
        <PortalLeftGlobe
          realmStates={displayedRealmStates}
          selectedRealmKey={selectedRealmKey}
          selectedRegion={mapViewMode === "starsea" ? selectedRegion : "all"}
          earthOnly={mapViewMode === "atlas2d" && atlasEarthOnly}
          onSelectRealm={(key) => {
            handleSelectRealm(key, true);
            if (mapViewMode === "starsea") {
              const derivedRegion = REALM_REGION_BY_KEY[key];
              if (EARTH_ONLY_REALM_KEYS.has(key)) {
                setSelectedStarSeaPlanet("earth");
                setSelectedRegion("all");
              } else if (derivedRegion) {
                setSelectedStarSeaPlanet(derivedRegion);
                setSelectedRegion(derivedRegion);
              }
            }
          }}
          onOpenFullGlobe={() => setActiveModal("globe")}
          onOpenShelter={() => router.push("/shelter")}
          onOpenLanglia={() => router.push("/langlia")}
          onOpenStarSea={() => handleSetMapViewMode("starsea")}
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

      {/* 3. Right Tactical Panel (열린 대륙 / 16대 권역) */}
      {rightPanelOpen ? (
        <aside
          className={`hidden md:block absolute ${
            userTestMode ? "top-[98px]" : "top-[62px]"
          } right-3.5 z-20 w-[248px] overflow-hidden rounded-xl border border-[#d4a657]/40 bg-[#16110d]/90 shadow-2xl backdrop-blur-md`}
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
                바로가기 ({activeSites.length})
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
              aria-label="바로가기 및 권역 패널 접기"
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
                      쉘터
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
                href="/planets/langlia"
                className="flex items-center justify-between gap-2 rounded-lg border border-[#d4a657]/45 bg-gradient-to-r from-[#251a2b]/90 to-[#17121b]/90 px-2.5 py-2 text-left transition hover:border-[#e6b86a] hover:brightness-110"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Sparkles className="h-3.5 w-3.5 text-[#e6b86a] shrink-0" />
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-bold text-[#f5efe3]">
                      랑글리아 행성 · AI 길드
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
          className={`hidden md:block absolute ${
            userTestMode ? "top-[98px]" : "top-[62px]"
          } right-3.5 z-20`}
          aria-label="대륙 및 교육 사이트 바로가기 열기"
        >
          <button
            type="button"
            onClick={() => setRightPanelOpen(true)}
            className="inline-flex items-center gap-2 rounded-full border border-[#d4a657]/55 bg-[#16110d]/92 px-3 py-2 text-xs font-bold text-[#f0c97a] shadow-[0_10px_24px_rgba(0,0,0,0.6)] backdrop-blur-md transition hover:border-[#f0c97a] hover:bg-[#221912] cursor-pointer"
          >
            <Compass className="h-4 w-4 text-[#7ee3ca]" />
            <span>
              바로가기 ({activeSites.length}) · 권역 ({filteredRealmStates.length})
            </span>
          </button>
        </aside>
      )}

      {/* 4. Bottom-Left Transparent Navigator Portrait (오리온) + Collapsible Briefing Bar (Star Sea & Earth Atlas) */}
      {!dialogueVisible && (
        <div
          data-qa="ui-portal-orion-compact-bar"
          className="absolute left-0 right-0 bottom-[74px] z-20 flex justify-center px-3 pointer-events-none"
        >
          <div className="pointer-events-auto flex max-w-full items-center gap-2 rounded-full border border-[#d4a657]/50 bg-[#140f0b]/94 px-3 py-1.5 shadow-[0_10px_24px_rgba(0,0,0,0.65)] backdrop-blur-md">
            <span className="shrink-0 rounded border-l-2 border-[#f0c97a] bg-[#9a6b2f]/30 px-2 py-0.5 font-display text-xs font-bold text-[#f0c97a] whitespace-nowrap">
              오리온
            </span>
            <span className="truncate text-xs font-semibold text-[#fdf7ea] max-w-[160px] sm:max-w-[260px]">
              {selectedRealmState.realm.name} · {selectedRealmState.realm.subject}
            </span>
            <button
              type="button"
              onClick={() => setDialogueVisible(true)}
              className="shrink-0 rounded-full border border-[#f0c97a]/60 bg-[#2a1f12] px-2.5 py-0.5 text-[11px] font-bold text-[#f0c97a] transition hover:border-[#f0c97a] hover:bg-[#3a2a17] cursor-pointer whitespace-nowrap"
            >
              브리핑 펼치기
            </button>
          </div>
        </div>
      )}
      <section
        data-qa="ui-portal-orion-briefing"
        aria-hidden={!dialogueVisible}
        className={`absolute left-0 right-0 bottom-[70px] z-20 flex justify-center px-3 sm:px-5 pointer-events-none transition duration-200 ${
          dialogueVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
        }`}
        aria-label="오리온 브리핑"
      >
        <div className="relative w-full max-w-[1040px] flex items-end pointer-events-none">
          {/* Cutout Mentor Portrait overlapping dialogue box */}
          <div
            className="relative z-20 hidden sm:flex w-[240px] lg:w-[276px] h-[320px] lg:h-[364px] -mr-10 -mb-3 shrink-0 items-end justify-center pointer-events-none"
            aria-hidden="true"
          >
            <img
              src="/images/guide-orion.png"
              alt="오리온 쉘터 수석 안내관"
              className="h-full w-full object-contain object-bottom drop-shadow-[0_12px_24px_rgba(0,0,0,0.68)]"
              style={{
                WebkitMaskImage: "linear-gradient(to bottom, #000 82%, transparent 100%)",
                maskImage: "linear-gradient(to bottom, #000 82%, transparent 100%)",
              }}
            />
          </div>

          {/* Dark Semi-Transparent Briefing & Launch Box */}
          <div
            className={`relative z-10 flex-1 min-w-0 max-h-[42dvh] sm:max-h-none overflow-y-auto portal-slg-scroll rounded-xl border border-[#d4a657]/45 bg-gradient-to-r from-[#110c09]/95 via-[#18120d]/92 to-[#140f0b]/86 p-3.5 sm:py-4 sm:pr-5 sm:pl-14 shadow-[0_18px_44px_rgba(0,0,0,0.65)] backdrop-blur-md flex flex-col gap-2.5 ${
              dialogueVisible ? "pointer-events-auto" : "pointer-events-none"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded px-2.5 py-0.5 border-l-3 border-[#f0c97a] bg-[#9a6b2f]/30 font-display text-sm sm:text-base font-bold text-[#f0c97a] whitespace-nowrap">
                  오리온
                </span>
                <span className="text-[11.5px] text-[#b8a58b] whitespace-nowrap">쉘터 수석 안내관</span>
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
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2 pt-1.5 border-t border-[#d4a657]/20">
              <div className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
                {openRealmStates.map((st) => {
                  const active = selectedRealmKey === st.realm.key;
                  return (
                    <button
                      key={`pill-${st.realm.key}`}
                      type="button"
                      onClick={() => handleSelectRealm(st.realm.key, true)}
                      className={`shrink-0 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition cursor-pointer ${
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

              <div className="flex flex-nowrap sm:flex-wrap items-center gap-2 overflow-x-auto pb-0.5 sm:pb-0">
                <Link
                  href="/shelter"
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#f0c97a]/55 bg-[#2d2011]/92 px-3 py-1.5 text-xs font-semibold text-[#fff1cb] transition hover:border-[#f0c97a] whitespace-nowrap"
                >
                  <LampDesk className="h-3.5 w-3.5 text-[#f0c97a] shrink-0" />
                  <span>쉘터 힌트</span>
                </Link>

                <Link
                  href="/expedition/nearfield"
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#d4a657]/50 bg-[#2a1d11]/90 px-3 py-1.5 text-xs font-semibold text-[#f0c97a] transition hover:border-[#f0c97a] whitespace-nowrap"
                >
                  <Footprints className="h-3.5 w-3.5 shrink-0" />
                  <span>지구 탐사 ({nearfieldDoneCount}/{NEARFIELD_SPOTS.length})</span>
                </Link>

                <Link
                  href="/langlia"
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#d4a657]/45 bg-[#231928]/90 px-3 py-1.5 text-xs font-semibold text-[#f0d8a8] transition hover:border-[#f0c97a] whitespace-nowrap"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#e6b86a] shrink-0" />
                  <span>워프게이트 · 랑글리아</span>
                </Link>

                <Link
                  href="/guilds"
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#d4a657]/45 bg-[#231b12]/90 px-3 py-1.5 text-xs font-semibold text-[#f0c97a] transition hover:border-[#f0c97a] whitespace-nowrap"
                >
                  <ScrollText className="h-3.5 w-3.5 shrink-0" />
                  <span>길드 전당 · 장인 시험장</span>
                </Link>

                <Link
                  href="/sanctuary"
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#d4a657]/40 bg-[#231a12]/90 px-3 py-1.5 text-xs font-semibold text-[#f0c97a] transition hover:border-[#f0c97a] whitespace-nowrap"
                >
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  <span>생츄어리</span>
                </Link>

                <Link
                  href="/muster"
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#d4a657]/45 bg-[#251b11]/90 px-3 py-1.5 text-xs font-semibold text-[#f0c97a] transition hover:border-[#f0c97a] whitespace-nowrap"
                >
                  <Flag className="h-3.5 w-3.5 shrink-0" />
                  <span>집결소 · 원정대</span>
                </Link>

                {selectedRealmState.bundle && (
                  <button
                    type="button"
                    onClick={() => setActiveModal("roadmap")}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#d4a657]/45 bg-[#261c14] px-3 py-1.5 text-xs font-semibold text-[#f0c97a] transition hover:border-[#f0c97a] cursor-pointer whitespace-nowrap"
                  >
                    <MapIcon className="h-3.5 w-3.5 shrink-0" />
                    <span>로드맵 ({selectedRealmState.progressPercent}%)</span>
                  </button>
                )}

                {selectedRealmState.realm.key === "git" && selectedRealmState.realm.directSiteUrl && (
                  <Link
                    href="/north-pole"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#7ee3ca]/45 bg-[#132c2b]/85 px-3 py-1.5 text-xs font-semibold text-[#b5f8e5] transition hover:border-[#7ee3ca] whitespace-nowrap"
                  >
                    <Snowflake className="h-3.5 w-3.5 text-[#7ee3ca] shrink-0" />
                    <span>테스트 UI</span>
                  </Link>
                )}

                {selectedRealmState.realm.directSiteUrl ? (
                  <a
                    href={selectedRealmState.realm.directSiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#7ee3ca] bg-gradient-to-b from-[#327e6f] to-[#22584d] px-4 py-1.5 text-xs sm:text-[13px] font-bold text-[#fffaf0] shadow-md transition hover:brightness-110 whitespace-nowrap"
                  >
                    <span>
                      {selectedRealmState.realm.key === "git"
                        ? "북극 Git 보관소 입장"
                        : getRealmLaunchLabel(selectedRealmState.realm.key, selectedRealmState.realm.name)}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                  </a>
                ) : selectedRealmState.realm.key === "git" ? (
                  <Link
                    href="/north-pole"
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#7ee3ca] bg-gradient-to-b from-[#2f7c6c] to-[#1e5248] px-4 py-1.5 text-xs sm:text-[13px] font-bold text-[#fffaf0] shadow-md transition hover:brightness-110 whitespace-nowrap"
                  >
                    <Snowflake className="h-3.5 w-3.5 text-[#b5f8e5] shrink-0" />
                    <span>북극 테스트 UI 열기</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSetMapViewMode("starsea")}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#f0c97a] bg-gradient-to-b from-[#b8843b] to-[#8b5e24] px-4 py-1.5 text-xs sm:text-[13px] font-bold text-[#fffaf0] shadow-md transition hover:brightness-110 cursor-pointer whitespace-nowrap"
                  >
                    <Orbit className="h-3.5 w-3.5 shrink-0" />
                    <span>성해 지도에서 보기</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Bottom Strategy Action Dock */}
      <nav
        className="absolute left-0 right-0 bottom-0 z-30 flex items-end justify-center px-3 pb-2.5 pointer-events-none"
        aria-label="포털 전략 메뉴"
      >
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={() => setActiveModal("shelter")}
            title="이면 차원 쉘터 소환 (잠시 숨 고르기 · 3단계 힌트 · 나의 서재)"
            className="flex h-14 w-14 sm:h-[60px] sm:w-[60px] flex-col items-center justify-center rounded-full border-2 border-[#f0c97a] bg-gradient-to-b from-[#c99244] via-[#7c501d] to-[#3c240c] text-[#fff9eb] font-display text-xs sm:text-[13px] font-bold shadow-[0_8px_24px_rgba(0,0,0,0.65)] transition hover:-translate-y-0.5 hover:brightness-110 cursor-pointer shrink-0"
          >
            <Compass className="h-4 w-4 mb-0.5" />
            <span>쉘터</span>
          </button>

          <div className="flex max-w-[calc(100vw-136px)] items-center gap-1 overflow-x-auto rounded-xl border border-[#d4a657]/40 bg-[#120d0a]/94 p-1.5 shadow-[0_10px_28px_rgba(0,0,0,0.65)] backdrop-blur-md">
            <Link
              href="/expedition/nearfield"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#f0c97a]/45 bg-[#9a6b2f]/25 px-2.5 sm:px-3.5 py-2 text-xs sm:text-[13px] font-bold text-[#fff2cc] transition hover:border-[#f0c97a] hover:bg-[#9a6b2f]/40 whitespace-nowrap"
            >
              <Footprints className="h-3.5 w-3.5 text-[#f0c97a] shrink-0" />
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
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#7ee3ca]/45 bg-[#15322d]/85 px-2.5 sm:px-3.5 py-2 text-xs sm:text-[13px] font-bold text-[#d8fff5] transition hover:border-[#7ee3ca] hover:bg-[#1e463f] cursor-pointer whitespace-nowrap"
            >
              <Sailboat className="h-3.5 w-3.5 text-[#7ee3ca] shrink-0" />
              <span>리카호 출항</span>
            </button>

            <button
              type="button"
              onClick={() =>
                handleSetMapViewMode(mapViewMode === "starsea" ? "atlas2d" : "starsea")
              }
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#d4a657]/20 bg-white/[0.06] px-2.5 sm:px-3.5 py-2 text-xs sm:text-[13px] font-bold text-[#f5efe3] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/22 cursor-pointer whitespace-nowrap"
            >
              {mapViewMode === "starsea" ? (
                <>
                  <MapIcon className="h-3.5 w-3.5 text-[#f0c97a] shrink-0" />
                  <span>지구 지도</span>
                </>
              ) : (
                <>
                  <Orbit className="h-3.5 w-3.5 text-[#f0c97a] shrink-0" />
                  <span>성해 지도</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveModal("study")}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#d4a657]/20 bg-white/[0.06] px-2.5 sm:px-3.5 py-2 text-xs sm:text-[13px] font-bold text-[#f5efe3] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/22 cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#7ee3ca] shrink-0" />
              <span>나의 서재</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveModal("sites")}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#d4a657]/20 bg-white/[0.06] px-2.5 sm:px-3.5 py-2 text-xs sm:text-[13px] font-bold text-[#f5efe3] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/22 cursor-pointer whitespace-nowrap"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#7ee3ca] shrink-0" />
              <span>교육 사이트</span>
              <span className="hidden sm:inline rounded-full bg-[#48a894]/28 px-1.5 py-0.5 font-mono text-[10px] text-[#7ee3ca]">
                {activeSites.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveModal("ranking")}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#f0c97a]/35 bg-[#d4a657]/12 px-2.5 sm:px-3 py-2 text-xs sm:text-[13px] font-bold text-[#fff1cb] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/25 cursor-pointer whitespace-nowrap"
            >
              <Trophy className="h-3.5 w-3.5 text-[#f0c97a] shrink-0" />
              <span>랭킹</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveModal("guilds")}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#d4a657]/20 bg-white/[0.06] px-2.5 sm:px-3 py-2 text-xs sm:text-[13px] font-bold text-[#f5efe3] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/22 cursor-pointer whitespace-nowrap"
            >
              <ScrollText className="h-3.5 w-3.5 text-[#f0c97a] shrink-0" />
              <span>길드·등급</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveModal("roadmap")}
              className="hidden sm:inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#d4a657]/20 bg-white/[0.06] px-3 py-2 text-[13px] font-bold text-[#f5efe3] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/22 cursor-pointer whitespace-nowrap"
            >
              <Award className="h-3.5 w-3.5 text-[#f0c97a] shrink-0" />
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
      <PortalQuickModals
        activeModal={activeModal}
        onChangeModal={setActiveModal}
        onOpenVoyage={() => {
          setVoyagePlanetKey(null);
          setVoyageModalOpen(true);
        }}
        feedbackBanner={feedbackBanner}
        supabaseConfigured={supabaseConfigured}
        isPreviewMode={isPreviewMode}
        userEmail={userEmail}
        nearfieldDoneCount={nearfieldDoneCount}
        activeSites={activeSites}
        realmStates={realmStates}
        selectedRealmKey={selectedRealmKey}
        studySummary={studySummary}
        bundles={bundles}
        activeBundle={activeBundle}
        onSelectBundleId={setSelectedId}
        noteDrafts={noteDrafts}
        onNoteDraftChange={(key, value) =>
          setNoteDrafts((prev) => ({ ...prev, [key]: value }))
        }
        onSaveStep={handleSaveStep}
        isPending={isPending}
        onSelectRealm={handleSelectRealm}
        onEnterRealmDetail={handleEnterRealmDetail}
        onGrantLicense={handleGrantLicense}
        guildStyleByKey={GUILD_STYLE_BY_KEY}
        realmShortLabelByKey={REALM_SHORT_LABEL_BY_KEY}
      />
    </main>
  );
}
