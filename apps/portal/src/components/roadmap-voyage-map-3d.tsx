"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Anchor,
  ArrowUpRight,
  Calendar,
  Clock,
  Compass,
  MessageSquare,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
} from "lucide-react";
import {
  STEP_STATUS_LABELS,
  type MergedRoadmapStep,
  type StepStatus,
  type StudentRoadmapBundle,
} from "@/lib/roadmap-types";
import { buildVoyageMapLayout, type VoyagePortNode } from "@/lib/voyage-map-layout";

interface RoadmapVoyageMap3DProps {
  bundle: StudentRoadmapBundle;
  noteDrafts: Record<string, string>;
  onNoteDraftChange: (stepKey: string, value: string) => void;
  onSaveStep: (step: MergedRoadmapStep, nextStatus: StepStatus) => void;
  isPending: boolean;
}

interface Port3D {
  node: VoyagePortNode;
  wx: number;
  wz: number;
}

interface ProjectedPortHit {
  port: Port3D;
  baseSx: number;
  baseSy: number;
  topSx: number;
  topSy: number;
}

const STATUS_OPTIONS: StepStatus[] = ["todo", "in_progress", "completed", "blocked"];

const GRID_X = 56;
const GRID_Z = 38;
const WORLD_W = 20;
const WORLD_D = 13;

function svgToWorld(x: number, y: number): { wx: number; wz: number } {
  return {
    wx: ((x - 480) / 480) * 9.0,
    wz: ((y - 290) / 290) * 5.4,
  };
}

function gauss(x: number, z: number, cx: number, cz: number, rx: number, rz: number, amp: number) {
  const dx = (x - cx) / rx;
  const dz = (z - cz) / rz;
  return amp * Math.exp(-(dx * dx + dz * dz));
}

function pseudoNoise(x: number, z: number) {
  return (
    Math.sin(x * 1.15 + z * 0.72) * 0.45 +
    Math.cos(x * 0.65 - z * 1.35) * 0.35 +
    Math.sin(x * 2.3 - z * 1.9) * 0.2
  );
}

function mixRgb(
  c1: [number, number, number],
  c2: [number, number, number],
  t: number
): [number, number, number] {
  const k = Math.max(0, Math.min(1, t));
  return [c1[0] + (c2[0] - c1[0]) * k, c1[1] + (c2[1] - c1[1]) * k, c1[2] + (c2[2] - c1[2]) * k];
}

const CHART_THEMES = {
  light: {
    skyTop: "#ece3d0",
    skyBot: "#d9cbb3",
    seaDeep: [130, 166, 160] as [number, number, number],
    seaShallow: [179, 206, 198] as [number, number, number],
    beach: [232, 217, 185] as [number, number, number],
    plains: [222, 204, 165] as [number, number, number],
    highland: [192, 162, 118] as [number, number, number],
    peak: [246, 238, 222] as [number, number, number],
    fogLand: [195, 190, 178] as [number, number, number],
    fogPeak: [218, 214, 204] as [number, number, number],
    gridLine: "rgba(45, 106, 94, 0.14)",
    routeDone: "#2d6a5e",
    routeActive: "#b5792a",
    routeTodo: "rgba(96, 74, 48, 0.45)",
    labelBg: "rgba(251, 248, 241, 0.94)",
    labelBorder: "#c2ae8c",
    labelText: "#231911",
    brass: "#9a6b2f",
    brassBright: "#d6993f",
    patina: "#2d6a5e",
    danger: "#b54534",
    sunDir: [-0.55, 0.72, -0.42] as [number, number, number],
    ambient: 0.44,
  },
  dark: {
    skyTop: "#0e1515",
    skyBot: "#171f1e",
    seaDeep: [18, 38, 40] as [number, number, number],
    seaShallow: [34, 70, 68] as [number, number, number],
    beach: [68, 55, 40] as [number, number, number],
    plains: [58, 46, 33] as [number, number, number],
    highland: [86, 65, 42] as [number, number, number],
    peak: [158, 128, 88] as [number, number, number],
    fogLand: [42, 40, 38] as [number, number, number],
    fogPeak: [68, 64, 58] as [number, number, number],
    gridLine: "rgba(87, 169, 152, 0.12)",
    routeDone: "#57a998",
    routeActive: "#eab86c",
    routeTodo: "rgba(184, 165, 141, 0.35)",
    labelBg: "rgba(26, 20, 15, 0.92)",
    labelBorder: "#534231",
    labelText: "#f4ebdc",
    brass: "#d19f54",
    brassBright: "#f3c778",
    patina: "#57a998",
    danger: "#e26d5c",
    sunDir: [-0.48, 0.76, -0.44] as [number, number, number],
    ambient: 0.36,
  },
};

export function RoadmapVoyageMap3D({
  bundle,
  noteDrafts,
  onNoteDraftChange,
  onSaveStep,
  isPending,
}: RoadmapVoyageMap3DProps) {
  const layout = useMemo(() => buildVoyageMapLayout(bundle.steps), [bundle.steps]);
  const ports3D = useMemo<Port3D[]>(
    () =>
      layout.ports.map((node) => {
        const { wx, wz } = svgToWorld(node.x, node.y);
        return { node, wx, wz };
      }),
    [layout.ports]
  );

  const [chartMode, setChartMode] = useState<"light" | "dark">("light");
  const [reliefScale, setReliefScale] = useState<number>(1.2);
  const [selectedKey, setSelectedKey] = useState<string>(
    layout.shipPort?.step.key ?? layout.ports[0]?.step.key ?? ""
  );

  useEffect(() => {
    const exists = layout.ports.some((p) => p.step.key === selectedKey);
    if (!exists) {
      setSelectedKey(layout.shipPort?.step.key ?? layout.ports[0]?.step.key ?? "");
    }
  }, [layout, selectedKey]);

  const selectedPort =
    ports3D.find((p) => p.node.step.key === selectedKey) ??
    ports3D.find((p) => p.node.step.key === layout.shipPort?.step.key) ??
    ports3D[0] ??
    null;
  const selectedStep = selectedPort?.node.step ?? null;
  const draftNote = selectedStep
    ? noteDrafts[selectedStep.key] ?? selectedStep.studentNote ?? ""
    : "";

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const camRef = useRef({ yaw: -0.38, pitch: 0.72, zoom: 1.04 });
  const travelerRef = useRef({
    x: selectedPort?.wx ?? -5.5,
    z: selectedPort?.wz ?? 1.2,
    targetX: selectedPort?.wx ?? -5.5,
    targetZ: selectedPort?.wz ?? 1.2,
  });
  const wakesRef = useRef<Array<{ x: number; z: number; born: number }>>([]);
  const hitsRef = useRef<ProjectedPortHit[]>([]);
  const emblemRef = useRef<HTMLImageElement | null>(null);
  const stateRef = useRef({
    ports3D,
    routes: layout.routes,
    eastContinentActive: layout.eastContinentActive,
    selectedKey,
    chartMode,
    reliefScale,
  });

  stateRef.current = {
    ports3D,
    routes: layout.routes,
    eastContinentActive: layout.eastContinentActive,
    selectedKey,
    chartMode,
    reliefScale,
  };

  useEffect(() => {
    if (selectedPort) {
      travelerRef.current.targetX = selectedPort.wx;
      travelerRef.current.targetZ = selectedPort.wz;
    }
  }, [selectedPort]);

  useEffect(() => {
    const img = new window.Image();
    img.src = "/images/compaz-traveler-emblem.jpg";
    emblemRef.current = img;
  }, []);

  // Precompute heightfield grid whenever port layout changes
  const heightfield = useMemo(() => {
    const gx = new Float32Array(GRID_X + 1);
    const gz = new Float32Array(GRID_Z + 1);
    const bh = new Float32Array((GRID_X + 1) * (GRID_Z + 1));

    for (let ix = 0; ix <= GRID_X; ix++) gx[ix] = -WORLD_W / 2 + (ix / GRID_X) * WORLD_W;
    for (let iz = 0; iz <= GRID_Z; iz++) gz[iz] = -WORLD_D / 2 + (iz / GRID_Z) * WORLD_D;

    const evalHeight = (x: number, z: number) => {
      let h = -0.55;
      // West Continent
      h += gauss(x, z, -4.6, 0.2, 3.3, 3.1, 1.35);
      h += gauss(x, z, -2.0, -1.6, 2.3, 1.9, 1.1);
      h += gauss(x, z, -6.2, 1.7, 1.9, 1.6, 0.9);
      h += gauss(x, z, -5.0, -1.0, 1.05, 0.9, 1.38);
      h += gauss(x, z, -3.5, -2.0, 0.85, 0.8, 1.12);
      // Central Island
      h += gauss(x, z, 1.6, -0.9, 1.4, 1.2, 1.35);
      // East Continent
      h += gauss(x, z, 6.8, -0.5, 2.5, 2.7, 1.35);
      h += gauss(x, z, 7.6, -1.2, 1.1, 1.05, 1.35);
      // Ensure every dynamic port (including custom bonus atolls) sits on raised land
      for (const p of ports3D) {
        h += gauss(x, z, p.wx, p.wz, p.node.step.isCustom ? 0.95 : 1.05, 0.85, 0.72);
      }
      const n = pseudoNoise(x, z);
      h += n * (h > -0.15 ? 0.13 : 0.04);
      return h;
    };

    for (let iz = 0; iz <= GRID_Z; iz++) {
      for (let ix = 0; ix <= GRID_X; ix++) {
        bh[iz * (GRID_X + 1) + ix] = evalHeight(gx[ix], gz[iz]);
      }
    }

    return { gx, gz, bh, evalHeight };
  }, [ports3D]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let lastWakeMs = 0;

    function project(wx: number, wy: number, wz: number, width: number, height: number) {
      const { yaw, pitch, zoom } = camRef.current;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const rx = wx * cosY - wz * sinY;
      const rz = wx * sinY + wz * cosY;

      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);
      const ry = wy * cosP - rz * sinP;
      const depth = wy * sinP + rz * cosP + 21.5;

      const fov = Math.min(width, height) * 1.15 * zoom;
      const scale = fov / Math.max(4, depth);
      return {
        sx: width * 0.5 + rx * scale,
        sy: height * 0.54 - ry * scale,
        depth,
        scale,
      };
    }

    function render(nowMs: number) {
      if (!canvas || !ctx) return;
      const timeSec = nowMs * 0.001;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(320, Math.floor(rect.width));
      const height = Math.max(260, Math.floor(rect.height));

      if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const st = stateRef.current;
      const theme = st.chartMode === "dark" ? CHART_THEMES.dark : CHART_THEMES.light;

      // Smoothly glide traveler toward selected port
      const tr = travelerRef.current;
      const dxT = tr.targetX - tr.x;
      const dzT = tr.targetZ - tr.z;
      const distT = Math.hypot(dxT, dzT);
      if (distT > 0.02) {
        tr.x += dxT * 0.085;
        tr.z += dzT * 0.085;
        if (nowMs - lastWakeMs > 105) {
          wakesRef.current.push({ x: tr.x, z: tr.z, born: nowMs });
          lastWakeMs = nowMs;
        }
      } else {
        tr.x = tr.targetX;
        tr.z = tr.targetZ;
      }

      // Sky backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, theme.skyTop);
      bg.addColorStop(1, theme.skyBot);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      const cols = GRID_X + 1;
      const rows = GRID_Z + 1;
      const projX = new Float32Array(cols * rows);
      const projY = new Float32Array(cols * rows);
      const elevY = new Float32Array(cols * rows);

      for (let iz = 0; iz < rows; iz++) {
        const wz = heightfield.gz[iz];
        for (let ix = 0; ix < cols; ix++) {
          const idx = iz * cols + ix;
          const wx = heightfield.gx[ix];
          const raw = heightfield.bh[idx];
          const wy =
            raw <= 0
              ? Math.sin(wx * 0.85 + timeSec * 1.8) * 0.045 +
                Math.cos(wz * 1.1 - timeSec * 1.4) * 0.035
              : raw * st.reliefScale;
          elevY[idx] = wy;
          const p = project(wx, wy, wz, width, height);
          projX[idx] = p.sx;
          projY[idx] = p.sy;
        }
      }

      const { yaw, pitch } = camRef.current;
      const xStart = Math.sin(yaw) >= 0 ? GRID_X - 1 : 0;
      const xEnd = Math.sin(yaw) >= 0 ? -1 : GRID_X;
      const xStep = Math.sin(yaw) >= 0 ? -1 : 1;
      const zStart = Math.cos(yaw) >= 0 ? GRID_Z - 1 : 0;
      const zEnd = Math.cos(yaw) >= 0 ? -1 : GRID_Z;
      const zStep = Math.cos(yaw) >= 0 ? -1 : 1;

      const shade = (
        ax: number,
        ay: number,
        az: number,
        bx: number,
        by: number,
        bz: number,
        cx: number,
        cy: number,
        cz: number,
        rgb: [number, number, number],
        isWater: boolean
      ) => {
        const ux = bx - ax,
          uy = by - ay,
          uz = bz - az;
        const vx = cx - ax,
          vy = cy - ay,
          vz = cz - az;
        let nx = uy * vz - uz * vy;
        let ny = uz * vx - ux * vz;
        let nz = ux * vy - uy * vx;
        if (ny < 0) {
          nx = -nx;
          ny = -ny;
          nz = -nz;
        }
        const len = Math.hypot(nx, ny, nz) || 1;
        nx /= len;
        ny /= len;
        nz /= len;
        const dot = Math.max(
          0,
          nx * theme.sunDir[0] + ny * theme.sunDir[1] + nz * theme.sunDir[2]
        );
        const l = theme.ambient + (1 - theme.ambient) * dot + (isWater ? Math.pow(dot, 10) * 0.22 : 0);
        return `rgb(${Math.min(255, Math.round(rgb[0] * l))},${Math.min(255, Math.round(rgb[1] * l))},${Math.min(255, Math.round(rgb[2] * l))})`;
      };

      const cellRgb = (avgRaw: number, cx: number, cz: number): [number, number, number] => {
        if (avgRaw <= 0.01) {
          return mixRgb(theme.seaDeep, theme.seaShallow, (avgRaw + 0.45) / 0.46);
        }
        const isEastLocked = !st.eastContinentActive && cx > 4.2 && cz > -4.2 && cz < 3.6;
        if (isEastLocked) {
          return mixRgb(theme.fogLand, theme.fogPeak, Math.min(1, avgRaw / 1.4));
        }
        if (avgRaw < 0.28) return mixRgb(theme.beach, theme.plains, avgRaw / 0.28);
        if (avgRaw < 0.95) return mixRgb(theme.plains, theme.highland, (avgRaw - 0.28) / 0.67);
        return mixRgb(theme.highland, theme.peak, Math.min(1, (avgRaw - 0.95) / 0.85));
      };

      for (let iz = zStart; iz !== zEnd; iz += zStep) {
        for (let ix = xStart; ix !== xEnd; ix += xStep) {
          const i00 = iz * cols + ix;
          const i10 = iz * cols + (ix + 1);
          const i01 = (iz + 1) * cols + ix;
          const i11 = (iz + 1) * cols + (ix + 1);
          const cx = (heightfield.gx[ix] + heightfield.gx[ix + 1]) * 0.5;
          const cz = (heightfield.gz[iz] + heightfield.gz[iz + 1]) * 0.5;

          const raw1 = (heightfield.bh[i00] + heightfield.bh[i10] + heightfield.bh[i11]) / 3;
          const w1 = raw1 <= 0.01;
          const c1 = shade(
            heightfield.gx[ix],
            elevY[i00],
            heightfield.gz[iz],
            heightfield.gx[ix + 1],
            elevY[i10],
            heightfield.gz[iz],
            heightfield.gx[ix + 1],
            elevY[i11],
            heightfield.gz[iz + 1],
            cellRgb(raw1, cx, cz),
            w1
          );
          ctx.beginPath();
          ctx.moveTo(projX[i00], projY[i00]);
          ctx.lineTo(projX[i10], projY[i10]);
          ctx.lineTo(projX[i11], projY[i11]);
          ctx.closePath();
          ctx.fillStyle = c1;
          ctx.fill();
          ctx.strokeStyle = w1 ? theme.gridLine : c1;
          ctx.lineWidth = 0.6;
          ctx.stroke();

          const raw2 = (heightfield.bh[i00] + heightfield.bh[i11] + heightfield.bh[i01]) / 3;
          const w2 = raw2 <= 0.01;
          const c2 = shade(
            heightfield.gx[ix],
            elevY[i00],
            heightfield.gz[iz],
            heightfield.gx[ix + 1],
            elevY[i11],
            heightfield.gz[iz + 1],
            heightfield.gx[ix],
            elevY[i01],
            heightfield.gz[iz + 1],
            cellRgb(raw2, cx, cz),
            w2
          );
          ctx.beginPath();
          ctx.moveTo(projX[i00], projY[i00]);
          ctx.lineTo(projX[i11], projY[i11]);
          ctx.lineTo(projX[i01], projY[i01]);
          ctx.closePath();
          ctx.fillStyle = c2;
          ctx.fill();
          ctx.strokeStyle = w2 ? theme.gridLine : c2;
          ctx.lineWidth = 0.6;
          ctx.stroke();
        }
      }

      const surfY = (x: number, z: number) => {
        const raw = heightfield.evalHeight(x, z);
        if (raw <= 0) {
          return (
            Math.sin(x * 0.85 + timeSec * 1.8) * 0.045 +
            Math.cos(z * 1.1 - timeSec * 1.4) * 0.035
          );
        }
        return raw * st.reliefScale;
      };

      // Draw 3D sea routes
      const portByKey = new Map(st.ports3D.map((p) => [p.node.step.key, p]));
      for (const route of st.routes) {
        const pFrom = portByKey.get(route.from.step.key);
        const pTo = portByKey.get(route.to.step.key);
        if (!pFrom || !pTo) continue;

        const mx = (pFrom.wx + pTo.wx) * 0.5;
        const mz = (pFrom.wz + pTo.wz) * 0.5;
        const dx = pTo.wx - pFrom.wx;
        const dz = pTo.wz - pFrom.wz;
        const ctrlX = mx - dz * 0.2;
        const ctrlZ = mz + dx * 0.2;

        ctx.beginPath();
        const segs = 24;
        for (let s = 0; s <= segs; s++) {
          const t = s / segs;
          const u = 1 - t;
          const wx = u * u * pFrom.wx + 2 * u * t * ctrlX + t * t * pTo.wx;
          const wz = u * u * pFrom.wz + 2 * u * t * ctrlZ + t * t * pTo.wz;
          const wy = Math.max(0.14, surfY(wx, wz) + 0.14);
          const sp = project(wx, wy, wz, width, height);
          if (s === 0) ctx.moveTo(sp.sx, sp.sy);
          else ctx.lineTo(sp.sx, sp.sy);
        }
        ctx.strokeStyle =
          route.state === "completed"
            ? theme.routeDone
            : route.state === "active"
              ? theme.routeActive
              : theme.routeTodo;
        ctx.lineWidth = route.state === "completed" ? 3.5 : route.isBranch ? 2.2 : 2.8;
        ctx.setLineDash(route.state === "completed" ? [] : [7, 6]);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Wakes
      wakesRef.current = wakesRef.current.filter((w) => nowMs - w.born < 1100);
      for (const w of wakesRef.current) {
        const age = (nowMs - w.born) / 1100;
        const wy = Math.max(0.08, surfY(w.x, w.z) + 0.08);
        const sp = project(w.x, wy, w.z, width, height);
        const rx = (5 + age * 20) * (sp.scale / 34);
        const ry = rx * Math.max(0.32, Math.sin(pitch));
        ctx.beginPath();
        ctx.ellipse(sp.sx, sp.sy, rx, ry, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(251, 248, 241, ${(1 - age) * 0.7})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // 3D Port Beacons + Labels
      const hits: ProjectedPortHit[] = [];
      const sortedPorts = st.ports3D
        .map((port) => {
          const gy = Math.max(0.14, surfY(port.wx, port.wz));
          const base = project(port.wx, gy, port.wz, width, height);
          const top = project(port.wx, gy + 0.72, port.wz, width, height);
          return { port, base, top };
        })
        .sort((a, b) => b.base.depth - a.base.depth);

      for (const { port, base, top } of sortedPorts) {
        hits.push({
          port,
          baseSx: base.sx,
          baseSy: base.sy,
          topSx: top.sx,
          topSy: top.sy,
        });

        const isSel = port.node.step.key === st.selectedKey;
        const status = port.node.step.effectiveStatus;
        const isDone = status === "completed";
        const isWorking = status === "in_progress";
        const isBlocked = status === "blocked";

        const beaconColor = isDone
          ? theme.patina
          : isWorking
            ? theme.brassBright
            : isBlocked
              ? theme.danger
              : theme.brass;

        ctx.beginPath();
        ctx.moveTo(base.sx, base.sy);
        ctx.lineTo(top.sx, top.sy);
        ctx.strokeStyle = beaconColor;
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(base.sx, base.sy, 8, 4, 0, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(18, 12, 6, 0.28)";
        ctx.fill();

        ctx.beginPath();
        ctx.arc(top.sx, top.sy, isSel ? 9 : 7, 0, Math.PI * 2);
        ctx.fillStyle = isDone || isWorking || isBlocked ? beaconColor : theme.labelBg;
        ctx.fill();
        ctx.strokeStyle = isDone || isWorking || isBlocked ? "#fbf8f1" : theme.brass;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Label Pill
        ctx.font = `${isSel ? "700" : "600"} 12px Pretendard, -apple-system, sans-serif`;
        const label = port.node.shortLabel;
        const tw = ctx.measureText(label).width;
        const pw = tw + 16;
        const ph = 22;
        const px = base.sx - pw / 2;
        const py = base.sy + 8;

        ctx.fillStyle = theme.labelBg;
        ctx.strokeStyle = isSel ? theme.brass : theme.labelBorder;
        ctx.lineWidth = isSel ? 1.8 : 1;
        ctx.beginPath();
        ctx.roundRect(px, py, pw, ph, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = theme.labelText;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, base.sx, py + ph / 2 + 0.5);
      }
      hitsRef.current = hits;

      // Floating 시안 A Traveler Emblem Pin
      if (st.ports3D.length > 0) {
        const ty = Math.max(0.14, surfY(tr.x, tr.z));
        const tb = project(tr.x, ty, tr.z, width, height);
        const bob = Math.sin(timeSec * 3.1) * 4;
        const pinX = tb.sx;
        const pinY = tb.sy - 34 + bob;
        const rad = 20;

        ctx.beginPath();
        ctx.ellipse(tb.sx, tb.sy, 13, 5.5, 0, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(18, 12, 6, 0.34)";
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(pinX - 8, pinY + rad - 4);
        ctx.lineTo(pinX, tb.sy - 5 + bob * 0.4);
        ctx.lineTo(pinX + 8, pinY + rad - 4);
        ctx.closePath();
        ctx.fillStyle = theme.brassBright;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(pinX, pinY, rad + 3, 0, Math.PI * 2);
        ctx.fillStyle = theme.labelBg;
        ctx.fill();
        ctx.strokeStyle = theme.brassBright;
        ctx.lineWidth = 3;
        ctx.stroke();

        const img = emblemRef.current;
        if (img && img.complete && img.naturalWidth > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(pinX, pinY, rad, 0, Math.PI * 2);
          ctx.clip();
          const sz = rad * 2.24;
          ctx.drawImage(img, pinX - sz / 2, pinY - sz / 2, sz, sz);
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(render);
    }

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [heightfield]);

  // Drag orbit + click hit-testing
  const dragRef = useRef({ active: false, dist: 0, x: 0, y: 0 });

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    dragRef.current = { active: true, dist: 0, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    dragRef.current.x = e.clientX;
    dragRef.current.y = e.clientY;
    dragRef.current.dist += Math.hypot(dx, dy);
    camRef.current.yaw += dx * 0.0065;
    camRef.current.pitch = Math.max(0.36, Math.min(1.22, camRef.current.pitch + dy * 0.0055));
  }

  function handlePointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
    dragRef.current.active = false;
    if (dragRef.current.dist < 7 && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      let hit: Port3D | null = null;
      let best = 36;
      for (const item of hitsRef.current) {
        const d = Math.min(
          Math.hypot(mx - item.baseSx, my - item.baseSy),
          Math.hypot(mx - item.topSx, my - item.topSy)
        );
        if (d < best) {
          best = d;
          hit = item.port;
        }
      }
      if (hit) {
        setSelectedKey(hit.node.step.key);
      }
    }
  }

  function handleWheel(e: React.WheelEvent<HTMLCanvasElement>) {
    camRef.current.zoom = Math.max(0.74, Math.min(1.6, camRef.current.zoom - e.deltaY * 0.0007));
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left: 3D Terrain Viewport */}
      <section className="lg:col-span-8 rounded-3xl border border-[var(--border-strong)] bg-[var(--surface)] overflow-hidden shadow-sm">
        <div className="px-4 sm:px-5 py-3 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Compass className="w-4 h-4 text-[var(--primary)] shrink-0" />
            <span className="font-semibold">3D 입체 지형 항해도</span>
            <span className="hidden sm:inline text-[var(--fg-muted)]">
              · 드래그 회전 · 항구 클릭 이동
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--fg-muted)]">
              <span>높이</span>
              <input
                type="range"
                min="0.5"
                max="1.9"
                step="0.05"
                value={reliefScale}
                onChange={(e) => setReliefScale(Number(e.target.value))}
                className="w-16 accent-[var(--primary)]"
              />
            </label>

            <button
              type="button"
              onClick={() => {
                camRef.current = { yaw: -0.38, pitch: 0.72, zoom: 1.04 };
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--primary)] text-[11px] font-medium transition cursor-pointer"
              title="기본 시점 복구"
            >
              <RotateCcw className="w-3 h-3" />
              <span>정렬</span>
            </button>

            <button
              type="button"
              onClick={() => setChartMode((m) => (m === "light" ? "dark" : "light"))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--primary)] text-[11px] font-medium transition cursor-pointer"
            >
              {chartMode === "light" ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-[var(--primary)]" />
                  <span>양피지 낮</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-[var(--primary)]" />
                  <span>야간 등대</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="p-2.5 sm:p-3.5 bg-[var(--surface-subtle)]">
          <div className="relative w-full rounded-2xl overflow-hidden border-2 border-[var(--border-strong)]" style={{ aspectRatio: "16 / 10", minHeight: 340 }}>
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onWheel={handleWheel}
              className="w-full h-full block touch-none select-none cursor-grab active:cursor-grabbing"
            />
          </div>
        </div>
      </section>

      {/* Right: Ship's Log Detail Panel */}
      <aside className="lg:col-span-4 rounded-3xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 space-y-4 shadow-sm">
        {selectedStep && selectedPort ? (
          <>
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-[var(--border)]">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--fg-muted)]">
                  <Anchor className="w-3.5 h-3.5 text-[var(--primary)]" />
                  <span className="font-mono">
                    {selectedStep.isCustom
                      ? "개별 보충 섬"
                      : `PORT ${String(selectedPort.node.displayIndex).padStart(2, "0")}`}
                  </span>
                </div>
                <h2 className="font-display text-lg font-bold tracking-tight mt-1">
                  {selectedStep.title}
                </h2>
              </div>

              <span
                className="shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold"
                style={{
                  backgroundColor:
                    selectedStep.effectiveStatus === "completed"
                      ? "var(--patina-soft)"
                      : selectedStep.effectiveStatus === "blocked"
                        ? "rgba(159, 45, 36, 0.12)"
                        : "var(--brass-soft)",
                  color:
                    selectedStep.effectiveStatus === "completed"
                      ? "var(--patina)"
                      : selectedStep.effectiveStatus === "blocked"
                        ? "var(--danger)"
                        : "var(--primary)",
                }}
              >
                {STEP_STATUS_LABELS[selectedStep.effectiveStatus]}
              </span>
            </div>

            {selectedStep.description && (
              <p className="text-xs leading-relaxed text-[var(--fg-muted)]">
                {selectedStep.description}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2">
                <div className="text-[var(--fg-muted)] flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>예상 시간</span>
                </div>
                <div className="font-semibold mt-0.5">
                  {selectedStep.estimatedHours ? `약 ${selectedStep.estimatedHours}시간` : "자율 학습"}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2">
                <div className="text-[var(--fg-muted)] flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  <span>목표 기항일</span>
                </div>
                <div
                  className={`font-semibold font-mono mt-0.5 ${
                    selectedStep.isOverdue ? "text-[var(--danger)]" : ""
                  }`}
                >
                  {selectedStep.dueDate
                    ? `${selectedStep.dueDate}${selectedStep.isOverdue ? " (지연)" : ""}`
                    : "미지정"}
                </div>
              </div>
            </div>

            {selectedStep.href && (
              <a
                href={selectedStep.href}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-fg)] text-xs font-semibold transition"
              >
                <span>{selectedStep.hrefLabel ?? "학습 사이트 출항하기"}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            )}

            {selectedStep.linkedLessonId && (
              <div
                className="rounded-xl border border-[var(--patina)]/35 px-3 py-2.5 text-xs"
                style={{ backgroundColor: "var(--patina-soft)" }}
              >
                <div className="font-semibold text-[var(--patina)] flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {selectedStep.ping9Passed
                      ? "Ping9 실습 통과 자동 완료됨"
                      : "Ping9 실습 자동 연동 단계"}
                  </span>
                </div>
                <div className="text-[var(--fg-muted)] font-mono mt-0.5">
                  lesson: {selectedStep.linkedLessonId}
                </div>
              </div>
            )}

            {selectedStep.mentorFeedback && (
              <div
                className="rounded-xl border border-[var(--border-strong)] px-3 py-2.5 text-xs space-y-1"
                style={{ backgroundColor: "var(--brass-soft)" }}
              >
                <div className="font-semibold text-[var(--primary)] flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>항해사(강사) 피드백</span>
                </div>
                <p className="text-[var(--fg)] leading-relaxed whitespace-pre-wrap">
                  {selectedStep.mentorFeedback}
                </p>
              </div>
            )}

            <div className="space-y-2">
              <div className="text-xs font-semibold">진도 상태 변경</div>
              <div className="grid grid-cols-2 gap-1.5">
                {STATUS_OPTIONS.map((st) => {
                  const active = selectedStep.effectiveStatus === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      disabled={isPending}
                      onClick={() => onSaveStep(selectedStep, st)}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer disabled:opacity-50 ${
                        active
                          ? st === "completed"
                            ? "border-[var(--patina)] bg-[var(--patina)] text-[#fdfaf3]"
                            : st === "blocked"
                              ? "border-[var(--danger)] bg-[var(--danger)] text-[#fdfaf3]"
                              : "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-fg)]"
                          : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
                      }`}
                    >
                      {STEP_STATUS_LABELS[st]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="voyage3d-student-note" className="block text-xs font-semibold">
                나의 항해 메모
              </label>
              <textarea
                id="voyage3d-student-note"
                rows={2}
                value={draftNote}
                onChange={(e) => onNoteDraftChange(selectedStep.key, e.target.value)}
                placeholder="이 항구에서 배운 내용이나 막힌 점을 기록해 두세요..."
                className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs focus:outline-none focus:border-[var(--primary)]"
              />
              <button
                type="button"
                disabled={isPending}
                onClick={() => onSaveStep(selectedStep, selectedStep.status)}
                className="w-full py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] hover:border-[var(--primary)] text-xs font-semibold transition cursor-pointer disabled:opacity-50"
              >
                항해 메모 저장
              </button>
            </div>

            <div className="pt-3 border-t border-[var(--border)] space-y-1.5">
              <div className="text-xs font-semibold text-[var(--fg-muted)]">전체 기항지 이동</div>
              <div className="space-y-1 max-h-40 overflow-y-auto pr-0.5">
                {ports3D.map((p) => {
                  const isCurrent = p.node.step.key === selectedStep.key;
                  const st = p.node.step.effectiveStatus;
                  return (
                    <button
                      key={p.node.step.key}
                      type="button"
                      onClick={() => setSelectedKey(p.node.step.key)}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left text-xs transition cursor-pointer border ${
                        isCurrent
                          ? "border-[var(--primary)] bg-[var(--bg)] font-semibold"
                          : "border-transparent hover:bg-[var(--bg)]"
                      }`}
                    >
                      <span className="truncate flex items-center gap-1.5">
                        {p.node.step.isOverdue && (
                          <AlertTriangle className="w-3 h-3 text-[var(--danger)] shrink-0" />
                        )}
                        <span className="truncate">
                          {p.node.step.isCustom ? "[보충]" : `${p.node.displayIndex}.`}{" "}
                          {p.node.shortLabel}
                        </span>
                      </span>
                      <span
                        className="shrink-0 px-2 py-0.5 rounded-full text-[11px] font-medium"
                        style={{
                          backgroundColor:
                            st === "completed"
                              ? "var(--patina-soft)"
                              : st === "blocked"
                                ? "rgba(159, 45, 36, 0.12)"
                                : "var(--surface-subtle)",
                          color:
                            st === "completed"
                              ? "var(--patina)"
                              : st === "blocked"
                                ? "var(--danger)"
                                : "var(--fg-muted)",
                        }}
                      >
                        {STEP_STATUS_LABELS[st]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        ) : (
          <div className="py-10 text-center text-xs text-[var(--fg-muted)]">
            표시할 학습 단계가 아직 등록되지 않았습니다.
          </div>
        )}
      </aside>
    </div>
  );
}
