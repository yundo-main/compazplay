import type { MergedRoadmapStep } from "./roadmap-types.ts";

export interface MapPoint {
  x: number;
  y: number;
}

export interface VoyagePortNode {
  step: MergedRoadmapStep;
  displayIndex: number;
  shortLabel: string;
  x: number;
  y: number;
  continent: "west" | "mid" | "east" | "atoll";
}

export interface VoyageRouteSegment {
  id: string;
  from: VoyagePortNode;
  to: VoyagePortNode;
  pathD: string;
  isBranch: boolean;
  state: "completed" | "active" | "upcoming";
}

export interface VoyageMapLayout {
  ports: VoyagePortNode[];
  routes: VoyageRouteSegment[];
  shipPort: VoyagePortNode | null;
  eastContinentActive: boolean;
  customAtollCenters: MapPoint[];
}

// Curated scenic maritime anchor points across West Continent -> Mid Island -> East Continent
const FOUR_STEP_ANCHORS: Array<MapPoint & { continent: "west" | "mid" | "east" }> = [
  { x: 132, y: 320, continent: "west" },
  { x: 278, y: 316, continent: "west" },
  { x: 386, y: 170, continent: "west" },
  { x: 552, y: 214, continent: "mid" },
];

const EXTENDED_ANCHORS: Array<MapPoint & { continent: "west" | "mid" | "east" }> = [
  { x: 112, y: 318, continent: "west" },
  { x: 184, y: 214, continent: "west" },
  { x: 278, y: 324, continent: "west" },
  { x: 326, y: 148, continent: "west" },
  { x: 422, y: 176, continent: "west" },
  { x: 548, y: 214, continent: "mid" },
  { x: 716, y: 186, continent: "east" },
  { x: 836, y: 158, continent: "east" },
  { x: 856, y: 264, continent: "east" },
  { x: 748, y: 294, continent: "east" },
  { x: 642, y: 342, continent: "mid" },
  { x: 558, y: 392, continent: "mid" },
];

const CUSTOM_ATOLL_ANCHORS: MapPoint[] = [
  { x: 364, y: 462 },
  { x: 520, y: 472 },
  { x: 224, y: 468 },
  { x: 668, y: 454 },
];

export function formatShortPortLabel(title: string, fallbackIndex: number): string {
  const cleaned = title
    .replace(/^\s*\d+\s*단계\s*[:·-]?\s*/u, "")
    .replace(/^\s*보충\s*[:·-]?\s*/u, "")
    .trim();
  const base = cleaned || `${fallbackIndex}단계 항구`;
  if (base.length <= 12) return base;
  return `${base.slice(0, 11).trim()}…`;
}

function buildCurvePath(from: MapPoint, to: MapPoint, bendSign: number, bendScale = 0.22): string {
  const mx = (from.x + to.x) / 2;
  const my = (from.y + to.y) / 2;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy) || 1;
  const nx = (-dy / dist) * Math.min(54, dist * bendScale) * bendSign;
  const ny = (dx / dist) * Math.min(54, dist * bendScale) * bendSign;
  const cx = Math.round(mx + nx);
  const cy = Math.round(my + ny);
  return `M ${Math.round(from.x)} ${Math.round(from.y)} Q ${cx} ${cy}, ${Math.round(to.x)} ${Math.round(to.y)}`;
}

function selectMainAnchors(count: number): Array<MapPoint & { continent: "west" | "mid" | "east" }> {
  if (count <= 0) return [];
  if (count <= 4) {
    return FOUR_STEP_ANCHORS.slice(0, count);
  }
  if (count <= EXTENDED_ANCHORS.length) {
    return EXTENDED_ANCHORS.slice(0, count);
  }

  // Fallback interpolation when a roadmap has more than 12 steps
  const result: Array<MapPoint & { continent: "west" | "mid" | "east" }> = [];
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const scaled = t * (EXTENDED_ANCHORS.length - 1);
    const lo = Math.floor(scaled);
    const hi = Math.min(EXTENDED_ANCHORS.length - 1, Math.ceil(scaled));
    const frac = scaled - lo;
    const a = EXTENDED_ANCHORS[lo];
    const b = EXTENDED_ANCHORS[hi];
    result.push({
      x: Math.round(a.x + (b.x - a.x) * frac),
      y: Math.round(a.y + (b.y - a.y) * frac),
      continent: frac < 0.5 ? a.continent : b.continent,
    });
  }
  return result;
}

export function buildVoyageMapLayout(steps: MergedRoadmapStep[]): VoyageMapLayout {
  const mainSteps = steps.filter((s) => !s.isCustom);
  const customSteps = steps.filter((s) => s.isCustom);

  const mainAnchors = selectMainAnchors(mainSteps.length);
  const mainPorts: VoyagePortNode[] = mainSteps.map((step, idx) => ({
    step,
    displayIndex: idx + 1,
    shortLabel: formatShortPortLabel(step.title, idx + 1),
    x: mainAnchors[idx].x,
    y: mainAnchors[idx].y,
    continent: mainAnchors[idx].continent,
  }));

  const customAtollCenters: MapPoint[] = [];
  const customPorts: VoyagePortNode[] = customSteps.map((step, idx) => {
    const anchor =
      CUSTOM_ATOLL_ANCHORS[idx] ?? {
        x: 240 + ((idx * 130) % 440),
        y: 470,
      };
    customAtollCenters.push(anchor);
    return {
      step,
      displayIndex: mainPorts.length + idx + 1,
      shortLabel: formatShortPortLabel(step.title, idx + 1),
      x: anchor.x,
      y: anchor.y,
      continent: "atoll",
    };
  });

  const routes: VoyageRouteSegment[] = [];

  for (let i = 0; i < mainPorts.length - 1; i++) {
    const from = mainPorts[i];
    const to = mainPorts[i + 1];
    const isCompleted =
      from.step.effectiveStatus === "completed" && to.step.effectiveStatus === "completed";
    const isActive =
      !isCompleted &&
      (to.step.effectiveStatus === "in_progress" ||
        (from.step.effectiveStatus === "completed" && to.step.effectiveStatus !== "completed"));

    routes.push({
      id: `route-${from.step.key}-${to.step.key}`,
      from,
      to,
      pathD: buildCurvePath(from, to, i % 2 === 0 ? 1 : -1),
      isBranch: false,
      state: isCompleted ? "completed" : isActive ? "active" : "upcoming",
    });
  }

  // Connect custom bonus islands to the closest main port
  for (const customPort of customPorts) {
    if (mainPorts.length === 0) break;
    let nearest = mainPorts[0];
    let bestDist = Infinity;
    for (const candidate of mainPorts) {
      const d = Math.hypot(candidate.x - customPort.x, candidate.y - customPort.y);
      if (d < bestDist) {
        bestDist = d;
        nearest = candidate;
      }
    }
    const state =
      customPort.step.effectiveStatus === "completed"
        ? "completed"
        : customPort.step.effectiveStatus === "in_progress"
          ? "active"
          : "upcoming";

    routes.push({
      id: `branch-${nearest.step.key}-${customPort.step.key}`,
      from: nearest,
      to: customPort,
      pathD: buildCurvePath(nearest, customPort, 1, 0.16),
      isBranch: true,
      state,
    });
  }

  const allPorts = [...mainPorts, ...customPorts];

  // Determine where the sailing ship is currently anchored
  const shipPort =
    mainPorts.find((p) => p.step.effectiveStatus === "in_progress") ??
    allPorts.find((p) => p.step.effectiveStatus === "in_progress") ??
    mainPorts.find((p) => p.step.effectiveStatus !== "completed") ??
    allPorts.find((p) => p.step.effectiveStatus !== "completed") ??
    mainPorts[mainPorts.length - 1] ??
    allPorts[allPorts.length - 1] ??
    null;

  const eastContinentActive = mainPorts.some((p) => p.continent === "east");

  return {
    ports: allPorts,
    routes,
    shipPort,
    eastContinentActive,
    customAtollCenters,
  };
}
