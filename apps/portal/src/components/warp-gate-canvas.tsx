"use client";

import { useEffect, useRef } from "react";

export interface WarpGateCanvasProps {
  mode: "warp" | "departure";
  /** 목적지 행성 천문 포인트 컬러 (기본: 앤틱 골드 #f0c97a) */
  accentColor?: string;
  className?: string;
}

interface RgbColor {
  r: number;
  g: number;
  b: number;
}

interface WarpParticle {
  angle: number;
  progress: number;
  speed: number;
  lengthFactor: number;
  width: number;
  paletteSlot: 0 | 1 | 2 | 3;
}

interface DepartureMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  swayAmp: number;
  swayFreq: number;
  alphaBase: number;
  paletteSlot: 0 | 1 | 2;
}

const DEFAULT_ACCENT: RgbColor = { r: 240, g: 201, b: 122 }; // #f0c97a
const PARCHMENT: RgbColor = { r: 244, g: 235, b: 217 }; // #f4ebd9
const ANTIQUE_GOLD: RgbColor = { r: 240, g: 201, b: 122 }; // #f0c97a
const ANTIQUE_BRASS: RgbColor = { r: 212, g: 166, b: 87 }; // #d4a657
const DEEP_BRASS: RgbColor = { r: 201, g: 162, b: 82 }; // #c9a252

const WARP_PARTICLE_COUNT = 110;
const DEPARTURE_MOTE_COUNT = 45;
const WARP_PULSE_PERIOD_SEC = 2.8;
const MAX_DPR = 2;

function parseHexToRgb(hex: string | undefined): RgbColor {
  if (!hex) return DEFAULT_ACCENT;
  const cleaned = hex.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return {
      r: Number.parseInt(cleaned.slice(0, 2), 16),
      g: Number.parseInt(cleaned.slice(2, 4), 16),
      b: Number.parseInt(cleaned.slice(4, 6), 16),
    };
  }
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return {
      r: Number.parseInt(cleaned[0]! + cleaned[0]!, 16),
      g: Number.parseInt(cleaned[1]! + cleaned[1]!, 16),
      b: Number.parseInt(cleaned[2]! + cleaned[2]!, 16),
    };
  }
  return DEFAULT_ACCENT;
}

function rgba(color: RgbColor, alpha: number): string {
  const clamped = Math.max(0, Math.min(1, alpha));
  return `rgba(${color.r}, ${color.g}, ${color.b}, ${clamped.toFixed(3)})`;
}

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function createWarpParticles(): WarpParticle[] {
  const rand = createSeededRandom(20260417);
  const particles: WarpParticle[] = [];
  for (let i = 0; i < WARP_PARTICLE_COUNT; i++) {
    const slotRoll = rand();
    const paletteSlot: 0 | 1 | 2 | 3 =
      slotRoll < 0.34 ? 0 : slotRoll < 0.64 ? 1 : slotRoll < 0.84 ? 2 : 3;
    particles.push({
      angle: rand() * Math.PI * 2,
      progress: rand(),
      speed: 0.36 + rand() * 0.42,
      lengthFactor: 0.075 + rand() * 0.095,
      width: 0.9 + rand() * 1.25,
      paletteSlot,
    });
  }
  return particles;
}

function createDepartureMotes(): DepartureMote[] {
  const rand = createSeededRandom(19870519);
  const motes: DepartureMote[] = [];
  for (let i = 0; i < DEPARTURE_MOTE_COUNT; i++) {
    const slotRoll = rand();
    const paletteSlot: 0 | 1 | 2 =
      slotRoll < 0.42 ? 0 : slotRoll < 0.78 ? 1 : 2;
    motes.push({
      x: rand(),
      y: rand(),
      vx: 0.018 + rand() * 0.026,
      vy: -(0.014 + rand() * 0.022),
      radius: 1.0 + rand() * 1.85,
      phase: rand() * Math.PI * 2,
      swayAmp: 0.008 + rand() * 0.014,
      swayFreq: 0.7 + rand() * 0.9,
      alphaBase: 0.28 + rand() * 0.46,
      paletteSlot,
    });
  }
  return motes;
}

function drawStarDot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
  stroke: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.45);
  ctx.lineTo(r * 0.45, -r * 0.45);
  ctx.lineTo(r * 1.45, 0);
  ctx.lineTo(r * 0.45, r * 0.45);
  ctx.lineTo(0, r * 1.45);
  ctx.lineTo(-r * 0.45, r * 0.45);
  ctx.lineTo(-r * 1.45, 0);
  ctx.lineTo(-r * 0.45, -r * 0.45);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 0.6;
  ctx.stroke();
  ctx.restore();
}

function drawWaterReflections(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  elapsed: number,
  centerX: number,
  accent: RgbColor,
  intensity: number,
): void {
  const waterTop = h * 0.7;
  const waterHeight = h - waterTop;
  if (waterHeight <= 4) return;

  ctx.save();

  // Warm golden gate reflection pool on the ocean surface beneath the ship
  const poolGrad = ctx.createRadialGradient(
    centerX,
    waterTop + waterHeight * 0.25,
    4,
    centerX,
    waterTop + waterHeight * 0.52,
    w * 0.42,
  );
  poolGrad.addColorStop(0, rgba(ANTIQUE_GOLD, intensity * 0.44));
  poolGrad.addColorStop(0.45, rgba(accent, intensity * 0.24));
  poolGrad.addColorStop(1, rgba(DEEP_BRASS, 0));
  ctx.fillStyle = poolGrad;
  ctx.fillRect(0, waterTop, w, waterHeight);

  const bandCount = 16;
  ctx.lineCap = "round";

  for (let i = 0; i < bandCount; i++) {
    const depth = (i + 0.5) / bandCount; // 0 = horizon, 1 = bottom
    const y = waterTop + depth * waterHeight;
    const spread = w * (0.14 + depth * 0.38);
    const waveShift =
      Math.sin(elapsed * (1.55 + depth * 1.1) + i * 1.47) * (7 + depth * 14);
    const shimmer = 0.62 + 0.38 * Math.sin(elapsed * 2.5 + i * 2.13);
    const alpha = intensity * (1 - depth * 0.48) * shimmer;

    const x1 = centerX - spread + waveShift;
    const x2 = centerX + spread + waveShift;
    const grad = ctx.createLinearGradient(x1, y, x2, y);
    const primaryColor = i % 3 === 0 ? accent : ANTIQUE_GOLD;
    grad.addColorStop(0, rgba(DEEP_BRASS, 0));
    grad.addColorStop(0.26, rgba(ANTIQUE_BRASS, alpha * 0.6));
    grad.addColorStop(0.5, rgba(primaryColor, alpha));
    grad.addColorStop(0.74, rgba(ANTIQUE_BRASS, alpha * 0.6));
    grad.addColorStop(1, rgba(DEEP_BRASS, 0));

    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.15 + depth * 1.55;
    ctx.beginPath();
    const steps = 14;
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const px = x1 + (x2 - x1) * u;
      const py =
        y +
        Math.sin(u * Math.PI * 3.5 + elapsed * 2.6 + i * 0.8) *
          (1.0 + depth * 1.7);
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  ctx.restore();
}

function drawShipWakeTrails(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  elapsed: number,
  centerX: number,
  accent: RgbColor,
  intensity: number,
  speedScale: number,
): void {
  const originY = h * 0.78;
  const wakeDepth = h - originY + 10;
  if (wakeDepth <= 6) return;

  ctx.save();
  ctx.lineCap = "round";

  // 1) Central trailing golden-foam slipstream directly behind the keel
  const slipGrad = ctx.createLinearGradient(centerX, originY, centerX, h);
  slipGrad.addColorStop(0, rgba(PARCHMENT, intensity * 0.24));
  slipGrad.addColorStop(0.45, rgba(ANTIQUE_GOLD, intensity * 0.16));
  slipGrad.addColorStop(1, rgba(ANTIQUE_BRASS, 0));
  ctx.fillStyle = slipGrad;
  ctx.beginPath();
  ctx.moveTo(centerX - w * 0.045, originY);
  ctx.lineTo(centerX + w * 0.045, originY);
  ctx.lineTo(centerX + w * 0.2, h + 4);
  ctx.lineTo(centerX - w * 0.2, h + 4);
  ctx.closePath();
  ctx.fill();

  // 2) Dual V-shaped foaming wake arms splitting port (-1) and starboard (+1)
  const layers = [
    { spreadFactor: 0.27, offset: 0.0, width: 2.6, color: PARCHMENT, alpha: 0.58 },
    { spreadFactor: 0.34, offset: 0.35, width: 1.9, color: ANTIQUE_GOLD, alpha: 0.44 },
    { spreadFactor: 0.42, offset: 0.7, width: 1.35, color: accent, alpha: 0.3 },
  ] as const;

  for (const side of [-1, 1] as const) {
    for (let lIdx = 0; lIdx < layers.length; lIdx++) {
      const layer = layers[lIdx]!;
      const startX = centerX + side * (w * 0.055 + lIdx * 4);
      const endX = centerX + side * (w * layer.spreadFactor);

      const wakeGrad = ctx.createLinearGradient(startX, originY, endX, h + 6);
      wakeGrad.addColorStop(0, rgba(layer.color, intensity * layer.alpha * 0.9));
      wakeGrad.addColorStop(0.55, rgba(layer.color, intensity * layer.alpha * 0.55));
      wakeGrad.addColorStop(1, rgba(layer.color, 0));

      ctx.strokeStyle = wakeGrad;
      ctx.lineWidth = layer.width;
      ctx.beginPath();
      const segs = 16;
      for (let s = 0; s <= segs; s++) {
        const u = s / segs;
        const curve = Math.pow(u, 1.15);
        const ripple =
          Math.sin(u * Math.PI * 4.5 - elapsed * (4.2 * speedScale) + layer.offset * 6) *
          (1.6 + u * 4.8);
        const px = startX + (endX - startX) * curve + side * ripple * 0.55;
        const py = originY + wakeDepth * u + ripple * 0.28;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // 3) Streaming seafoam wave crests rushing backward along the V-wake
    const crestCount = 7;
    for (let c = 0; c < crestCount; c++) {
      const phase = ((elapsed * 0.68 * speedScale) + c / crestCount) % 1;
      const eased = Math.pow(phase, 1.2);
      const crestX =
        centerX + side * (w * 0.06 + eased * w * 0.31);
      const crestY = originY + eased * wakeDepth;
      const crestLen = 7 + eased * 18;
      const crestAlpha =
        intensity * Math.sin(phase * Math.PI) * 0.68;

      if (crestAlpha <= 0.01) continue;
      ctx.strokeStyle = rgba(
        c % 2 === 0 ? PARCHMENT : ANTIQUE_GOLD,
        crestAlpha,
      );
      ctx.lineWidth = 1.2 + eased * 1.5;
      ctx.beginPath();
      ctx.moveTo(crestX - side * crestLen * 0.35, crestY - crestLen * 0.16);
      ctx.quadraticCurveTo(
        crestX + side * crestLen * 0.2,
        crestY + 1.5,
        crestX + side * crestLen * 0.65,
        crestY + crestLen * 0.24,
      );
      ctx.stroke();
    }
  }

  ctx.restore();
}

function renderWarpFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  elapsed: number,
  dt: number,
  particles: WarpParticle[],
  accent: RgbColor,
  advanceParticles: boolean,
): void {
  ctx.clearRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.44;
  const baseR = Math.max(44, Math.min(w * 0.22, h * 0.33));
  const maxDist = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) * 1.04;

  // 1) Subtle Destination Astronomical Halo inside the Stone Gate
  const haloGrad = ctx.createRadialGradient(
    cx,
    cy,
    baseR * 0.22,
    cx,
    cy,
    baseR * 1.25,
  );
  haloGrad.addColorStop(0, rgba(PARCHMENT, 0.14));
  haloGrad.addColorStop(0.42, rgba(accent, 0.18));
  haloGrad.addColorStop(0.76, rgba(ANTIQUE_BRASS, 0.09));
  haloGrad.addColorStop(1, rgba(ANTIQUE_BRASS, 0));
  ctx.fillStyle = haloGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, baseR * 1.25, 0, Math.PI * 2);
  ctx.fill();

  // 2) Perspective Forward Warp Tunnel Rings (antique gold & accent depth waves)
  for (let waveIdx = 0; waveIdx < 3; waveIdx++) {
    const phase =
      ((elapsed / (WARP_PULSE_PERIOD_SEC * 0.85)) + waveIdx / 3) % 1;
    const eased = Math.pow(phase, 1.9);
    const pulseR = baseR * 0.36 + eased * (maxDist * 0.72 - baseR * 0.36);
    const pulseAlpha =
      Math.sin(phase * Math.PI) * (waveIdx === 0 ? 0.42 : 0.25);
    if (pulseAlpha > 0.005) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, pulseR, 0, Math.PI * 2);
      ctx.strokeStyle = rgba(
        waveIdx === 1 ? accent : ANTIQUE_GOLD,
        pulseAlpha,
      );
      ctx.lineWidth = 1.1 + eased * 1.6;
      ctx.stroke();
      ctx.restore();
    }
  }

  // 3) Radial Golden Stardust Warp Streams (~110 accelerating tunnel particles)
  const palette: readonly RgbColor[] = [
    PARCHMENT,
    ANTIQUE_GOLD,
    ANTIQUE_BRASS,
    accent,
  ];
  const rStart = baseR * 0.22;

  ctx.save();
  ctx.lineCap = "round";
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i]!;
    if (advanceParticles) {
      p.progress += p.speed * dt;
      if (p.progress >= 1) {
        p.progress -= 1;
      }
    }

    const t = p.progress;
    const easedNow = Math.pow(t, 2.25);
    const tailT = Math.max(0, t - p.lengthFactor * (0.55 + t * 1.15));
    const easedTail = Math.pow(tailT, 2.25);

    const rNow = rStart + easedNow * (maxDist - rStart);
    const rTail = rStart + easedTail * (maxDist - rStart);

    const cosA = Math.cos(p.angle);
    const sinA = Math.sin(p.angle);

    const x1 = cx + cosA * rTail;
    const y1 = cy + sinA * rTail;
    const x2 = cx + cosA * rNow;
    const y2 = cy + sinA * rNow;

    // Fade in gently near gate core, stay vivid through mid-tunnel, fade softly near edges
    const fadeIn = Math.min(1, t / 0.14);
    const fadeOut = Math.min(1, (1 - t) / 0.18);
    const alpha = fadeIn * fadeOut * 0.84;
    if (alpha <= 0.01) continue;

    const color = palette[p.paletteSlot] ?? ANTIQUE_GOLD;

    const streakGrad = ctx.createLinearGradient(x1, y1, x2, y2);
    streakGrad.addColorStop(0, rgba(color, 0));
    streakGrad.addColorStop(0.58, rgba(color, alpha * 0.7));
    streakGrad.addColorStop(1, rgba(PARCHMENT, Math.min(0.95, alpha * 1.2)));

    ctx.strokeStyle = streakGrad;
    ctx.lineWidth = p.width * (0.65 + t * 0.95);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Fine gold-leaf star tip
    ctx.fillStyle = rgba(PARCHMENT, alpha * 0.92);
    ctx.beginPath();
    ctx.arc(x2, y2, p.width * (0.55 + t * 0.3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 4) Dual Rotating Brass Armillary Rings
  // 4a) Outer Ring — Clockwise slow rotation, 24 engraved ticks + 8-point stars
  const outerR = baseR * 1.04;
  const outerAngle = elapsed * 0.14;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(outerAngle);

  // Outer brass bezel double line
  ctx.beginPath();
  ctx.arc(0, 0, outerR, 0, Math.PI * 2);
  ctx.strokeStyle = rgba(DEEP_BRASS, 0.62);
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, outerR - 4.5, 0, Math.PI * 2);
  ctx.strokeStyle = rgba(ANTIQUE_GOLD, 0.32);
  ctx.lineWidth = 0.85;
  ctx.stroke();

  // 24 engraved astronomical ticks
  for (let i = 0; i < 24; i++) {
    const theta = (i / 24) * Math.PI * 2;
    const isMajor = i % 3 === 0;
    const innerTick = outerR - (isMajor ? 10.5 : 6.5);
    const outerTick = outerR + (isMajor ? 2.5 : 0.5);
    ctx.beginPath();
    ctx.moveTo(Math.cos(theta) * innerTick, Math.sin(theta) * innerTick);
    ctx.lineTo(Math.cos(theta) * outerTick, Math.sin(theta) * outerTick);
    ctx.strokeStyle = isMajor
      ? rgba(ANTIQUE_GOLD, 0.78)
      : rgba(DEEP_BRASS, 0.45);
    ctx.lineWidth = isMajor ? 1.35 : 0.85;
    ctx.stroke();

    // 8 cardinal/intercardinal star points
    if (isMajor) {
      const starR = outerR + 7.5;
      drawStarDot(
        ctx,
        Math.cos(theta) * starR,
        Math.sin(theta) * starR,
        2.5,
        rgba(PARCHMENT, 0.86),
        rgba(ANTIQUE_BRASS, 0.72),
      );
    }
  }
  ctx.restore();

  // 4b) Inner Ring — Counter-clockwise rotation, dashed orbit + accent astronomical halo
  const innerR = baseR * 0.76;
  const innerAngle = -elapsed * 0.22;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(innerAngle);

  // Subtle accent ring glow (soft stroke, no harsh neon)
  ctx.beginPath();
  ctx.arc(0, 0, innerR, 0, Math.PI * 2);
  ctx.strokeStyle = rgba(accent, 0.26);
  ctx.lineWidth = 4.5;
  ctx.stroke();

  // Dashed antique brass orbital track
  ctx.beginPath();
  ctx.setLineDash([5, 5]);
  ctx.arc(0, 0, innerR, 0, Math.PI * 2);
  ctx.strokeStyle = rgba(ANTIQUE_GOLD, 0.66);
  ctx.lineWidth = 1.25;
  ctx.stroke();
  ctx.setLineDash([]);

  // 4 planetary orbital nodes on inner ring
  for (let i = 0; i < 4; i++) {
    const theta = (i / 4) * Math.PI * 2;
    const nx = Math.cos(theta) * innerR;
    const ny = Math.sin(theta) * innerR;
    ctx.beginPath();
    ctx.arc(nx, ny, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = rgba(PARCHMENT, 0.9);
    ctx.fill();
    ctx.strokeStyle = rgba(accent, 0.85);
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }
  ctx.restore();

  // 5) Lower Ocean Golden Ripple Reflections & V-Shaped Ship Wake Trails
  drawWaterReflections(ctx, w, h, elapsed, cx, accent, 0.44);
  drawShipWakeTrails(ctx, w, h, elapsed, cx, accent, 0.88, 1.15);
}

function renderDepartureFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  elapsed: number,
  dt: number,
  motes: DepartureMote[],
  accent: RgbColor,
  advanceMotes: boolean,
): void {
  ctx.clearRect(0, 0, w, h);

  // 1) Subtle Dawn Warmth & Pier Lantern Glow (zero neon, warm parchment & brass)
  const dawnPulse = 0.88 + 0.12 * Math.sin(elapsed * 0.9);
  const dawnX = w * 0.76;
  const dawnY = h * 0.26;
  const dawnR = Math.max(w, h) * 0.36;
  const dawnGrad = ctx.createRadialGradient(dawnX, dawnY, 4, dawnX, dawnY, dawnR);
  dawnGrad.addColorStop(0, rgba(PARCHMENT, 0.14 * dawnPulse));
  dawnGrad.addColorStop(0.38, rgba(ANTIQUE_GOLD, 0.11 * dawnPulse));
  dawnGrad.addColorStop(1, rgba(ANTIQUE_BRASS, 0));
  ctx.fillStyle = dawnGrad;
  ctx.beginPath();
  ctx.arc(dawnX, dawnY, dawnR, 0, Math.PI * 2);
  ctx.fill();

  const lanternPulse = 0.82 + 0.18 * Math.sin(elapsed * 1.7 + 0.8);
  const lanternX = w * 0.22;
  const lanternY = h * 0.56;
  const lanternR = Math.min(w, h) * 0.26;
  const lanternGrad = ctx.createRadialGradient(
    lanternX,
    lanternY,
    2,
    lanternX,
    lanternY,
    lanternR,
  );
  lanternGrad.addColorStop(0, rgba(ANTIQUE_GOLD, 0.16 * lanternPulse));
  lanternGrad.addColorStop(0.5, rgba(ANTIQUE_BRASS, 0.06 * lanternPulse));
  lanternGrad.addColorStop(1, rgba(ANTIQUE_BRASS, 0));
  ctx.fillStyle = lanternGrad;
  ctx.beginPath();
  ctx.arc(lanternX, lanternY, lanternR, 0, Math.PI * 2);
  ctx.fill();

  // 2) Dawn Sunlight Gold-Leaf Motes (~45 particles drifting gently upper-right)
  const palette: readonly RgbColor[] = [PARCHMENT, ANTIQUE_GOLD, ANTIQUE_BRASS];
  ctx.save();
  for (let i = 0; i < motes.length; i++) {
    const m = motes[i]!;
    if (advanceMotes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.x > 1.06) m.x -= 1.12;
      if (m.y < -0.06) m.y += 1.12;
    }

    const swayX = Math.sin(elapsed * m.swayFreq + m.phase) * m.swayAmp;
    const swayY = Math.cos(elapsed * (m.swayFreq * 0.8) + m.phase) * (m.swayAmp * 0.65);
    const px = (m.x + swayX) * w;
    const py = (m.y + swayY) * h;

    const twinkle = 0.55 + 0.45 * Math.sin(elapsed * 1.8 + m.phase);
    const alpha = m.alphaBase * twinkle;
    const color = palette[m.paletteSlot] ?? ANTIQUE_GOLD;

    // Soft outer gold-dust halo
    const moteGrad = ctx.createRadialGradient(
      px,
      py,
      0,
      px,
      py,
      m.radius * 3.1,
    );
    moteGrad.addColorStop(0, rgba(PARCHMENT, alpha));
    moteGrad.addColorStop(0.45, rgba(color, alpha * 0.55));
    moteGrad.addColorStop(1, rgba(color, 0));

    ctx.fillStyle = moteGrad;
    ctx.beginPath();
    ctx.arc(px, py, m.radius * 3.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 3) Lower Dawn Harbor Water Ripple Reflections & Gentle Sailing Wake
  drawWaterReflections(ctx, w, h, elapsed, w * 0.54, accent, 0.28);
  drawShipWakeTrails(ctx, w, h, elapsed, w * 0.5, accent, 0.46, 0.72);
}

export function WarpGateCanvas({
  mode,
  accentColor = "#f0c97a",
  className = "",
}: WarpGateCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const accent = parseHexToRgb(accentColor);
    const warpParticles = mode === "warp" ? createWarpParticles() : [];
    const departureMotes = mode === "departure" ? createDepartureMotes() : [];

    const reducedMotionQuery =
      typeof window !== "undefined" && typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;
    const prefersReducedMotion = Boolean(reducedMotionQuery?.matches);

    let width = 0;
    let height = 0;
    let rafId = 0;
    let lastTimestamp = 0;
    let elapsed = prefersReducedMotion ? 1.4 : 0;

    const drawStatic = () => {
      if (width <= 0 || height <= 0) return;
      if (mode === "warp") {
        renderWarpFrame(ctx, width, height, elapsed, 0, warpParticles, accent, false);
      } else {
        renderDepartureFrame(
          ctx,
          width,
          height,
          elapsed,
          0,
          departureMotes,
          accent,
          false,
        );
      }
    };

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect();
      const nextW = Math.max(1, Math.round(rect.width));
      const nextH = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);

      width = nextW;
      height = nextH;

      const targetPixelW = Math.round(nextW * dpr);
      const targetPixelH = Math.round(nextH * dpr);
      if (canvas.width !== targetPixelW || canvas.height !== targetPixelH) {
        canvas.width = targetPixelW;
        canvas.height = targetPixelH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (prefersReducedMotion) {
        drawStatic();
      }
    };

    syncSize();

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            syncSize();
          })
        : null;
    resizeObserver?.observe(canvas);

    if (prefersReducedMotion) {
      drawStatic();
      return () => {
        resizeObserver?.disconnect();
      };
    }

    const tick = (now: number) => {
      if (lastTimestamp === 0) {
        lastTimestamp = now;
      }
      const rawDt = (now - lastTimestamp) / 1000;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      lastTimestamp = now;
      elapsed += dt;

      if (width > 0 && height > 0) {
        if (mode === "warp") {
          renderWarpFrame(
            ctx,
            width,
            height,
            elapsed,
            dt,
            warpParticles,
            accent,
            true,
          );
        } else {
          renderDepartureFrame(
            ctx,
            width,
            height,
            elapsed,
            dt,
            departureMotes,
            accent,
            true,
          );
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
      resizeObserver?.disconnect();
    };
  }, [mode, accentColor]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none block h-full w-full ${className}`}
    />
  );
}
