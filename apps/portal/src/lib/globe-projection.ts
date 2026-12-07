import type { RealmKey } from "./explorer-world.ts";

export interface GeoPoint {
  lon: number; // degrees [-180, 180]
  lat: number; // degrees [-90, 90]
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface ProjectedPoint {
  x: number;
  y: number;
  z: number; // > 0 means front hemisphere
  visible: boolean;
}

const DEG2RAD = Math.PI / 180;

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296 - 0.5;
  };
}

/** Deterministic fractal coastline subdivision in geographic (lon, lat) space. */
export function buildGeoFractalRing(
  anchors: Array<[number, number]>,
  seed: number,
  iterations = 2,
  roughness = 0.2
): GeoPoint[] {
  const rand = seededRand(seed);
  let pts: GeoPoint[] = anchors.map(([lon, lat]) => ({ lon, lat }));

  for (let iter = 0; iter < iterations; iter++) {
    const next: GeoPoint[] = [];
    const scale = roughness / Math.pow(1.75, iter);
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      next.push(a);
      const dLon = b.lon - a.lon;
      const dLat = b.lat - a.lat;
      const dist = Math.hypot(dLon, dLat);
      if (dist > 3.5) {
        const nx = -dLat / dist;
        const ny = dLon / dist;
        const offset = rand() * dist * scale;
        next.push({
          lon: (a.lon + b.lon) * 0.5 + nx * offset,
          lat: Math.max(-87, Math.min(87, (a.lat + b.lat) * 0.5 + ny * offset)),
        });
      }
    }
    pts = next;
  }

  return pts;
}

/** Rotates geographic (lon, lat) into viewer-centered 3D unit sphere space (z > 0 = facing viewer). */
export function geoToRotatedVec3(
  lon: number,
  lat: number,
  rotLon: number,
  rotLat: number
): Vec3 {
  const phi = lat * DEG2RAD;
  const dLam = (lon - rotLon) * DEG2RAD;
  const phi0 = rotLat * DEG2RAD;

  const cosPhi = Math.cos(phi);
  const sinPhi = Math.sin(phi);
  const x1 = cosPhi * Math.sin(dLam);
  const y1 = sinPhi;
  const z1 = cosPhi * Math.cos(dLam);

  const cosPhi0 = Math.cos(phi0);
  const sinPhi0 = Math.sin(phi0);

  return {
    x: x1,
    y: y1 * cosPhi0 - z1 * sinPhi0,
    z: y1 * sinPhi0 + z1 * cosPhi0,
  };
}

/** Orthographic projection of (lon, lat) onto a 2D SVG sphere centered at (cx, cy) with radius R. */
export function projectOrthographic(
  lon: number,
  lat: number,
  rotLon: number,
  rotLat: number,
  cx: number,
  cy: number,
  radius: number
): ProjectedPoint {
  const v = geoToRotatedVec3(lon, lat, rotLon, rotLat);
  return {
    x: cx + v.x * radius,
    y: cy - v.y * radius,
    z: v.z,
    visible: v.z >= 0,
  };
}

/**
 * Clips a closed geographic ring cleanly to the front hemisphere (z >= 0) of an orthographic globe
 * and returns an SVG path string (or null if completely on the back side).
 */
export function buildGlobePolygonPath(
  ring: GeoPoint[],
  rotLon: number,
  rotLat: number,
  cx: number,
  cy: number,
  radius: number
): string | null {
  const vecs = ring.map((p) => geoToRotatedVec3(p.lon, p.lat, rotLon, rotLat));
  const clipped: Vec3[] = [];

  for (let i = 0; i < vecs.length; i++) {
    const a = vecs[i];
    const b = vecs[(i + 1) % vecs.length];
    const aIn = a.z >= 0;
    const bIn = b.z >= 0;

    if (aIn) {
      clipped.push(a);
    }

    if (aIn !== bIn) {
      const denom = a.z - b.z;
      const t = denom === 0 ? 0.5 : a.z / denom;
      let ix = a.x + (b.x - a.x) * t;
      let iy = a.y + (b.y - a.y) * t;
      const len = Math.hypot(ix, iy) || 1;
      ix /= len;
      iy /= len;
      clipped.push({ x: ix, y: iy, z: 0 });
    }
  }

  if (clipped.length < 3) return null;

  // Insert smooth rim arc vertices whenever two consecutive vertices both sit on the limb (z === 0)
  const smooth: Vec3[] = [];
  for (let i = 0; i < clipped.length; i++) {
    const a = clipped[i];
    const b = clipped[(i + 1) % clipped.length];
    smooth.push(a);

    if (a.z === 0 && b.z === 0) {
      const angA = Math.atan2(a.y, a.x);
      const angB = Math.atan2(b.y, b.x);
      let diff = angB - angA;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const steps = Math.max(2, Math.ceil(Math.abs(diff) / 0.14));
      for (let s = 1; s < steps; s++) {
        const ang = angA + (diff * s) / steps;
        smooth.push({ x: Math.cos(ang), y: Math.sin(ang), z: 0 });
      }
    }
  }

  return (
    "M " +
    smooth
      .map((v) => `${(cx + v.x * radius).toFixed(1)} ${(cy - v.y * radius).toFixed(1)}`)
      .join(" L ") +
    " Z"
  );
}

/** Projects an open polyline (graticule or great-circle route) onto the front hemisphere of the globe. */
export function buildGlobePolylinePath(
  points: GeoPoint[],
  rotLon: number,
  rotLat: number,
  cx: number,
  cy: number,
  radius: number
): string | null {
  const segments: string[] = [];
  let current: string[] = [];

  for (let i = 0; i < points.length; i++) {
    const p = projectOrthographic(points[i].lon, points[i].lat, rotLon, rotLat, cx, cy, radius);
    if (p.z >= -0.02) {
      current.push(`${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
    } else if (current.length >= 2) {
      segments.push("M " + current.join(" L "));
      current = [];
    } else {
      current = [];
    }
  }
  if (current.length >= 2) {
    segments.push("M " + current.join(" L "));
  }
  return segments.length > 0 ? segments.join(" ") : null;
}

/** Computes intermediate great-circle waypoints between two geographic coordinates. */
export function buildGreatCirclePoints(
  from: GeoPoint,
  to: GeoPoint,
  steps = 20
): GeoPoint[] {
  const toVec = (p: GeoPoint): Vec3 => {
    const phi = p.lat * DEG2RAD;
    const lam = p.lon * DEG2RAD;
    return {
      x: Math.cos(phi) * Math.sin(lam),
      y: Math.sin(phi),
      z: Math.cos(phi) * Math.cos(lam),
    };
  };
  const a = toVec(from);
  const b = toVec(to);
  const dot = Math.max(-1, Math.min(1, a.x * b.x + a.y * b.y + a.z * b.z));
  const omega = Math.acos(dot);

  const pts: GeoPoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    let vx: number;
    let vy: number;
    let vz: number;
    if (omega < 0.0001) {
      vx = a.x;
      vy = a.y;
      vz = a.z;
    } else {
      const sinO = Math.sin(omega);
      const wA = Math.sin((1 - t) * omega) / sinO;
      const wB = Math.sin(t * omega) / sinO;
      vx = a.x * wA + b.x * wB;
      vy = a.y * wA + b.y * wB;
      vz = a.z * wA + b.z * wB;
    }
    const len = Math.hypot(vx, vy, vz) || 1;
    const lat = Math.asin(Math.max(-1, Math.min(1, vy / len))) / DEG2RAD;
    const lon = Math.atan2(vx / len, vz / len) / DEG2RAD;
    pts.push({ lon, lat });
  }
  return pts;
}

/**
 * Smooth pseudo-Robinson projection for the Unfolded Flat World Map (1000 x 562 canvas).
 * Keeps poles gracefully curved and avoids Mercator polar distortion.
 */
export function projectRobinson(
  lon: number,
  lat: number,
  cx = 500,
  cy = 282,
  halfW = 456,
  halfH = 238
): { x: number; y: number } {
  const clampedLat = Math.max(-88, Math.min(88, lat));
  const latNorm = clampedLat / 90;
  // Width tapers gently from 1.0 at equator to ~0.58 at poles (classic Robinson aesthetic)
  const widthFactor = 1 - 0.42 * Math.pow(Math.abs(latNorm), 1.85);
  const lonNorm = Math.max(-180, Math.min(180, lon)) / 180;
  return {
    x: cx + lonNorm * halfW * widthFactor,
    y: cy - latNorm * halfH,
  };
}

export function buildRobinsonPolygonPath(ring: GeoPoint[]): string {
  return (
    "M " +
    ring
      .map((p) => {
        const pt = projectRobinson(p.lon, p.lat);
        return `${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
      })
      .join(" L ") +
    " Z"
  );
}

export function buildRobinsonPolylinePath(points: GeoPoint[]): string {
  return (
    "M " +
    points
      .map((p) => {
        const pt = projectRobinson(p.lon, p.lat);
        return `${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
      })
      .join(" L ")
  );
}

/** Exact Robinson globe boundary outline path for clipping the unfolded flat world map. */
export function buildRobinsonOutlinePath(): string {
  const pts: Array<{ x: number; y: number }> = [];
  for (let lat = 88; lat >= -88; lat -= 8) {
    pts.push(projectRobinson(180, lat));
  }
  for (let lat = -88; lat <= 88; lat += 8) {
    pts.push(projectRobinson(-180, lat));
  }
  return "M " + pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" L ") + " Z";
}

export interface RealmGeoSpec {
  key: RealmKey;
  center: GeoPoint;
  port: GeoPoint;
  /** Target globe camera rotation (rotLon, rotLat) to smoothly center this realm. */
  focus: { rotLon: number; rotLat: number };
  ring: GeoPoint[];
  islets: GeoPoint[][];
}

export const HUB_GEO: GeoPoint = { lon: 0, lat: 2 };

export const REALM_GEO_SPECS: Record<RealmKey, RealmGeoSpec> = {
  git: {
    key: "git",
    center: { lon: 0, lat: 69 },
    port: { lon: 0, lat: 60 },
    focus: { rotLon: 0, rotLat: 52 },
    ring: buildGeoFractalRing(
      [
        [-58, 76],
        [-32, 83],
        [0, 85],
        [34, 83],
        [60, 76],
        [50, 65],
        [20, 62],
        [0, 64],
        [-22, 62],
        [-50, 66],
      ],
      909,
      2,
      0.16
    ),
    islets: [
      buildGeoFractalRing(
        [
          [-78, 72],
          [-66, 74],
          [-64, 68],
          [-76, 67],
        ],
        911,
        1,
        0.15
      ),
      buildGeoFractalRing(
        [
          [68, 73],
          [80, 72],
          [78, 67],
          [66, 68],
        ],
        912,
        1,
        0.15
      ),
    ],
  },
  network: {
    key: "network",
    center: { lon: 0, lat: -62 },
    port: { lon: 0, lat: -52 },
    focus: { rotLon: 0, rotLat: -52 },
    ring: buildGeoFractalRing(
      [
        [-72, -73],
        [-54, -58],
        [-22, -53],
        [22, -53],
        [54, -58],
        [72, -73],
        [46, -84],
        [0, -86],
        [-46, -84],
      ],
      999,
      2,
      0.16
    ),
    islets: [
      buildGeoFractalRing(
        [
          [-88, -64],
          [-74, -60],
          [-72, -68],
          [-86, -70],
        ],
        991,
        1,
        0.15
      ),
      buildGeoFractalRing(
        [
          [74, -60],
          [88, -64],
          [86, -70],
          [72, -68],
        ],
        992,
        1,
        0.15
      ),
    ],
  },
  linux: {
    key: "linux",
    center: { lon: -38, lat: -32 },
    port: { lon: -22, lat: -22 },
    focus: { rotLon: -32, rotLat: -24 },
    ring: buildGeoFractalRing(
      [
        [-58, -26],
        [-42, -19],
        [-24, -22],
        [-18, -33],
        [-26, -44],
        [-46, -45],
        [-60, -36],
      ],
      107,
      2,
      0.21
    ),
    islets: [
      buildGeoFractalRing(
        [
          [-68, -34],
          [-62, -32],
          [-62, -38],
          [-68, -39],
        ],
        108,
        1,
        0.14
      ),
    ],
  },
  crypto: {
    key: "crypto",
    center: { lon: 34, lat: -36 },
    port: { lon: 22, lat: -26 },
    focus: { rotLon: 28, rotLat: -28 },
    ring: buildGeoFractalRing(
      [
        [18, -32],
        [34, -26],
        [48, -32],
        [50, -44],
        [36, -50],
        [20, -44],
      ],
      401,
      2,
      0.2
    ),
    islets: [],
  },
  hyperia: {
    key: "hyperia",
    center: { lon: 28, lat: 28 },
    port: { lon: 18, lat: 19 },
    focus: { rotLon: 20, rotLat: 18 },
    ring: buildGeoFractalRing(
      [
        [10, 32],
        [24, 41],
        [42, 39],
        [48, 28],
        [42, 17],
        [24, 15],
        [10, 21],
      ],
      101,
      2,
      0.2
    ),
    islets: [],
  },
  componenta: {
    key: "componenta",
    center: { lon: 54, lat: 46 },
    port: { lon: 40, lat: 38 },
    focus: { rotLon: 46, rotLat: 38 },
    ring: buildGeoFractalRing(
      [
        [38, 48],
        [54, 56],
        [70, 50],
        [72, 38],
        [56, 34],
        [40, 38],
      ],
      402,
      2,
      0.2
    ),
    islets: [],
  },
  serva: {
    key: "serva",
    center: { lon: -44, lat: 6 },
    port: { lon: -26, lat: 6 },
    focus: { rotLon: -36, rotLat: 6 },
    ring: buildGeoFractalRing(
      [
        [-62, 12],
        [-46, 19],
        [-28, 16],
        [-22, 4],
        [-28, -10],
        [-48, -12],
        [-64, -2],
      ],
      103,
      2,
      0.22
    ),
    islets: [],
  },
  sweng: {
    key: "sweng",
    center: { lon: -88, lat: 36 },
    port: { lon: -66, lat: 26 },
    focus: { rotLon: -78, rotLat: 26 },
    ring: buildGeoFractalRing(
      [
        [-118, 42],
        [-98, 52],
        [-70, 50],
        [-58, 36],
        [-66, 22],
        [-88, 18],
        [-114, 26],
      ],
      201,
      2,
      0.22
    ),
    islets: [
      buildGeoFractalRing(
        [
          [-126, 30],
          [-120, 32],
          [-119, 26],
          [-125, 25],
        ],
        211,
        1,
        0.14
      ),
    ],
  },
  data: {
    key: "data",
    center: { lon: 88, lat: 36 },
    port: { lon: 68, lat: 26 },
    focus: { rotLon: 78, rotLat: 26 },
    ring: buildGeoFractalRing(
      [
        [62, 40],
        [82, 52],
        [108, 50],
        [120, 36],
        [112, 22],
        [88, 18],
        [64, 24],
      ],
      202,
      2,
      0.22
    ),
    islets: [
      buildGeoFractalRing(
        [
          [124, 30],
          [130, 32],
          [130, 26],
          [124, 25],
        ],
        212,
        1,
        0.14
      ),
    ],
  },
  ml: {
    key: "ml",
    center: { lon: 118, lat: -2 },
    port: { lon: 94, lat: -2 },
    focus: { rotLon: 110, rotLat: -2 },
    ring: buildGeoFractalRing(
      [
        [94, 8],
        [114, 15],
        [138, 12],
        [148, -2],
        [138, -16],
        [114, -18],
        [92, -10],
      ],
      203,
      2,
      0.22
    ),
    islets: [
      buildGeoFractalRing(
        [
          [152, -4],
          [158, -2],
          [158, -9],
          [152, -10],
        ],
        213,
        1,
        0.14
      ),
    ],
  },
  agent: {
    key: "agent",
    center: { lon: 146, lat: -36 },
    port: { lon: 124, lat: -28 },
    focus: { rotLon: 138, rotLat: -26 },
    ring: buildGeoFractalRing(
      [
        [120, -30],
        [142, -20],
        [166, -24],
        [174, -38],
        [162, -50],
        [138, -50],
        [118, -42],
      ],
      204,
      2,
      0.22
    ),
    islets: [
      buildGeoFractalRing(
        [
          [108, -36],
          [114, -34],
          [115, -40],
          [109, -41],
        ],
        214,
        1,
        0.14
      ),
    ],
  },
  virtualization: {
    key: "virtualization",
    center: { lon: -96, lat: -10 },
    port: { lon: -78, lat: -6 },
    focus: { rotLon: -92, rotLat: -8 },
    ring: buildGeoFractalRing(
      [
        [-114, -2],
        [-96, 6],
        [-78, 2],
        [-74, -12],
        [-86, -22],
        [-106, -22],
        [-116, -12],
      ],
      301,
      2,
      0.21
    ),
    islets: [
      buildGeoFractalRing(
        [
          [-124, -14],
          [-118, -12],
          [-118, -18],
          [-124, -19],
        ],
        311,
        1,
        0.14
      ),
    ],
  },
  docker: {
    key: "docker",
    center: { lon: -108, lat: -40 },
    port: { lon: -88, lat: -34 },
    focus: { rotLon: -104, rotLat: -34 },
    ring: buildGeoFractalRing(
      [
        [-128, -34],
        [-108, -28],
        [-88, -32],
        [-84, -44],
        [-98, -52],
        [-120, -50],
        [-130, -42],
      ],
      302,
      2,
      0.21
    ),
    islets: [
      buildGeoFractalRing(
        [
          [-136, -42],
          [-131, -40],
          [-131, -46],
          [-136, -47],
        ],
        312,
        1,
        0.14
      ),
    ],
  },
  cicd: {
    key: "cicd",
    center: { lon: -146, lat: 26 },
    port: { lon: -128, lat: 24 },
    focus: { rotLon: -140, rotLat: 22 },
    ring: buildGeoFractalRing(
      [
        [-166, 32],
        [-148, 40],
        [-130, 36],
        [-126, 22],
        [-138, 12],
        [-158, 14],
        [-168, 22],
      ],
      303,
      2,
      0.21
    ),
    islets: [
      buildGeoFractalRing(
        [
          [-174, 24],
          [-169, 26],
          [-169, 20],
          [-174, 19],
        ],
        313,
        1,
        0.14
      ),
    ],
  },
  kubernetes: {
    key: "kubernetes",
    center: { lon: -158, lat: -26 },
    port: { lon: -140, lat: -22 },
    focus: { rotLon: -152, rotLat: -22 },
    ring: buildGeoFractalRing(
      [
        [-174, -18],
        [-156, -12],
        [-138, -18],
        [-136, -32],
        [-148, -40],
        [-168, -38],
        [-176, -28],
      ],
      304,
      2,
      0.22
    ),
    islets: [
      buildGeoFractalRing(
        [
          [-132, -26],
          [-126, -24],
          [-126, -30],
          [-132, -31],
        ],
        314,
        1,
        0.14
      ),
    ],
  },
  cloud: {
    key: "cloud",
    center: { lon: 158, lat: 26 },
    port: { lon: 138, lat: 22 },
    focus: { rotLon: 152, rotLat: 22 },
    ring: buildGeoFractalRing(
      [
        [136, 32],
        [154, 42],
        [174, 36],
        [176, 20],
        [164, 12],
        [144, 14],
        [134, 22],
      ],
      305,
      2,
      0.21
    ),
    islets: [
      buildGeoFractalRing(
        [
          [126, 24],
          [132, 26],
          [132, 20],
          [126, 19],
        ],
        315,
        1,
        0.14
      ),
    ],
  },
};

export function normalizeLon(lon: number): number {
  let n = ((lon + 180) % 360 + 360) % 360 - 180;
  if (n === -180) n = 180;
  return n;
}

export interface SampledRoutePosition {
  current: GeoPoint;
  previous: GeoPoint;
  traveled: GeoPoint[];
}

/**
 * Samples a geographic polyline at normalized progress t in [0, 1],
 * returning the interpolated ship position, a slightly trailing point for heading,
 * and the traveled prefix polyline for rendering the glowing sailing wake.
 */
export function sampleGreatCircleProgress(
  points: GeoPoint[],
  rawProgress: number
): SampledRoutePosition {
  if (points.length === 0) {
    const origin: GeoPoint = { lon: 0, lat: 0 };
    return { current: origin, previous: origin, traveled: [] };
  }
  if (points.length === 1) {
    return { current: points[0], previous: points[0], traveled: [points[0]] };
  }

  const t = Math.max(0, Math.min(1, rawProgress));
  const lastIdx = points.length - 1;
  const scaled = t * lastIdx;
  const idx = Math.min(lastIdx - 1, Math.floor(scaled));
  const frac = scaled - idx;

  const interp = (a: GeoPoint, b: GeoPoint, f: number): GeoPoint => {
    let dLon = b.lon - a.lon;
    if (dLon > 180) dLon -= 360;
    if (dLon < -180) dLon += 360;
    return {
      lon: normalizeLon(a.lon + dLon * f),
      lat: a.lat + (b.lat - a.lat) * f,
    };
  };

  const current = interp(points[idx], points[idx + 1], frac);
  const prevT = Math.max(0, t - 0.04);
  const prevScaled = prevT * lastIdx;
  const prevIdx = Math.min(lastIdx - 1, Math.floor(prevScaled));
  const prevFrac = prevScaled - prevIdx;
  const previous =
    t <= 0.001
      ? points[0]
      : interp(points[prevIdx], points[prevIdx + 1], prevFrac);

  const traveled = [...points.slice(0, idx + 1), current];
  return { current, previous, traveled };
}

export interface WorldSeaGeoLabel {
  readonly id: string;
  readonly label: string;
  readonly sub: string;
  readonly lon: number;
  readonly lat: number;
  readonly primary?: boolean;
}

export const WORLD_SEA_GEO_LABELS: readonly WorldSeaGeoLabel[] = [
  { id: "binaria", label: "비나리아 대양", sub: "Binaria Ocean", lon: 4, lat: -12, primary: true },
  { id: "asciia", label: "아스키아 해", sub: "Asciia Sea · 프론트", lon: -8, lat: 46 },
  { id: "boolia", label: "불리아 해", sub: "Boolia Sea · 풀스택", lon: -84, lat: 24 },
  { id: "hexaris", label: "헥사리스 해", sub: "Hexaris Sea · 인프라", lon: -124, lat: -16 },
  { id: "langlia", label: "랑글리아 해", sub: "Langlia Sea · 데이터·AI", lon: 112, lat: 4 },
  { id: "secura", label: "시큐라 해", sub: "Secura Sea · 보안", lon: -14, lat: -38 },
  { id: "protocola", label: "프로토콜라 해협", sub: "Protocola Strait", lon: 6, lat: -52 },
] as const;
