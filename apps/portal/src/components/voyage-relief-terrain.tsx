import type { MapPoint } from "@/lib/voyage-map-layout";

interface VoyageReliefTerrainProps {
  roadmapSlug: string;
  eastContinentActive: boolean;
  customAtollCenters: MapPoint[];
  isAntarctica?: boolean;
  continentTitle?: string;
}

interface PeakSpec {
  cx: number;
  baseY: number;
  w: number;
  h: number;
  snow?: boolean;
}

const WEST_PEAKS: PeakSpec[] = [
  { cx: 142, baseY: 196, w: 46, h: 42 },
  { cx: 176, baseY: 192, w: 64, h: 62, snow: true },
  { cx: 212, baseY: 198, w: 48, h: 40 },
  { cx: 162, baseY: 204, w: 38, h: 28 },
  { cx: 294, baseY: 152, w: 54, h: 48, snow: true },
  { cx: 326, baseY: 158, w: 42, h: 34 },
  { cx: 274, baseY: 160, w: 34, h: 26 },
];

const EAST_PEAKS: PeakSpec[] = [
  { cx: 774, baseY: 164, w: 58, h: 52, snow: true },
  { cx: 812, baseY: 170, w: 46, h: 38 },
  { cx: 846, baseY: 176, w: 38, h: 32 },
  { cx: 744, baseY: 172, w: 34, h: 28 },
];

const FOREST_CLUSTERS: Array<[number, number, number]> = [
  // [x, y, scale]
  [104, 240, 1.0],
  [116, 248, 0.9],
  [96, 252, 0.85],
  [128, 256, 0.95],
  [112, 260, 0.85],
  [148, 224, 0.85],
  [160, 229, 0.9],
  [244, 222, 0.95],
  [256, 228, 1.05],
  [268, 222, 0.9],
  [250, 236, 0.85],
  [280, 234, 0.85],
  [336, 198, 0.95],
  [348, 206, 1.0],
  [360, 200, 0.85],
  [418, 144, 0.95],
  [430, 150, 1.0],
  [442, 144, 0.85],
  [424, 158, 0.8],
  [254, 344, 0.85],
  [242, 350, 0.9],
];

function SculptedPeak({ peak }: { peak: PeakSpec }) {
  const { cx, baseY, w, h, snow } = peak;
  const half = w / 2;
  const topY = baseY - h;
  const ridgeMidX = cx + w * 0.04;
  const ridgeMidY = baseY - h * 0.44;
  const leftSpurX = cx - half * 0.42;
  const rightSpurX = cx + half * 0.46;

  return (
    <g>
      <ellipse
        cx={cx + 5}
        cy={baseY + 2}
        rx={half * 0.92}
        ry={Math.max(4, h * 0.14)}
        fill="#1a120a"
        opacity="0.14"
      />
      <polygon
        points={`${cx - half},${baseY} ${cx},${topY} ${ridgeMidX},${ridgeMidY} ${cx + 2},${baseY}`}
        style={{ fill: "var(--mtn-lit)", stroke: "var(--land-stroke)" }}
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <polygon
        points={`${cx - half * 0.72},${baseY} ${leftSpurX},${baseY - h * 0.45} ${cx - half * 0.12},${baseY}`}
        style={{ fill: "var(--land-top)" }}
        opacity="0.45"
      />
      <polygon
        points={`${cx},${topY} ${cx + half},${baseY} ${cx + 2},${baseY} ${ridgeMidX},${ridgeMidY}`}
        style={{ fill: "var(--mtn-shadow)", stroke: "var(--land-stroke)" }}
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <polygon
        points={`${cx},${topY} ${rightSpurX},${baseY - h * 0.34} ${cx + half * 0.78},${baseY} ${cx + half},${baseY}`}
        fill="#1a120a"
        opacity="0.16"
      />
      <line
        x1={cx + w * 0.11}
        y1={baseY - h * 0.62}
        x2={cx + w * 0.24}
        y2={baseY - h * 0.22}
        style={{ stroke: "var(--ink-main)" }}
        strokeOpacity="0.22"
        strokeWidth="0.7"
      />
      <line
        x1={cx + w * 0.19}
        y1={baseY - h * 0.46}
        x2={cx + w * 0.34}
        y2={baseY - h * 0.12}
        style={{ stroke: "var(--ink-main)" }}
        strokeOpacity="0.2"
        strokeWidth="0.65"
      />
      {snow && (
        <>
          <polygon
            points={`${cx - w * 0.14},${topY + h * 0.32} ${cx},${topY} ${cx + w * 0.02},${topY + h * 0.28} ${cx - w * 0.06},${topY + h * 0.24}`}
            fill="#fffaf0"
            opacity="0.86"
          />
          <polygon
            points={`${cx},${topY} ${cx + w * 0.14},${topY + h * 0.3} ${cx + w * 0.07},${topY + h * 0.23} ${cx + w * 0.02},${topY + h * 0.28}`}
            fill="#e6dcc6"
            opacity="0.58"
          />
        </>
      )}
    </g>
  );
}

function LayeredPine({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <ellipse cx="3" cy="3.2" rx="6.5" ry="2.6" fill="#1a120a" opacity="0.2" />
      <rect x="-1" y="0" width="2" height="3.2" style={{ fill: "var(--land-cliff-dark)" }} />
      <polygon points="0,-9 -6.5,1 0,1" style={{ fill: "var(--tree-lit)" }} />
      <polygon points="0,-9 6.5,1 0,1" style={{ fill: "var(--tree-shadow)" }} />
      <polygon points="0,-15 -4.8,-5 0,-5" style={{ fill: "var(--tree-lit)" }} />
      <polygon points="0,-15 4.8,-5 0,-5" style={{ fill: "var(--tree-shadow)" }} />
    </g>
  );
}

export function VoyageReliefTerrain({
  roadmapSlug,
  eastContinentActive,
  customAtollCenters,
  isAntarctica = false,
  continentTitle,
}: VoyageReliefTerrainProps) {
  const landFill = isAntarctica ? "url(#compazIceLandGrad)" : "url(#compazLandGrad)";
  const landStroke = isAntarctica ? "var(--ice-stroke)" : "var(--land-stroke)";
  const rippleStroke = isAntarctica ? "var(--ice-ripple)" : "var(--coast-ripple)";
  const westPath =
    "M 55 155 C 72 86, 152 60, 232 76 C 288 88, 326 62, 396 74 C 468 86, 514 134, 488 186 C 466 226, 405 215, 372 248 C 340 280, 355 344, 304 374 C 242 408, 154 398, 102 356 C 48 312, 36 226, 55 155 Z";
  const midPath =
    "M 484 196 C 510 166, 578 164, 608 192 C 632 216, 616 266, 570 278 C 520 292, 464 252, 484 196 Z";
  const eastPath =
    "M 676 112 C 722 72, 826 68, 892 104 C 938 130, 940 226, 904 294 C 874 352, 796 364, 740 332 C 692 304, 650 246, 658 184 C 662 152, 662 126, 676 112 Z";

  return (
    <>
      {/* 3. WEST CONTINENT — Clean 2D Cartographic Land + High-Precision 2.5D Landmarks */}
      <g>
        {/* Fine Antique Bathymetry Ripples (Flat 2D Map Style) */}
        <path d={westPath} fill="none" style={{ stroke: rippleStroke }} strokeWidth="18" opacity="0.24" />
        <path d={westPath} fill="none" style={{ stroke: rippleStroke }} strokeWidth="8" opacity="0.45" />

        {/* Clean 2D Parchment / Glacial Landmass */}
        <path
          d={westPath}
          fill={landFill}
          style={{ stroke: landStroke }}
          strokeWidth="2.1"
          filter="url(#compazLandShadow)"
        />
        {/* Subtle Antique Inner Coastline Line */}
        <path
          d={westPath}
          fill="none"
          style={{ stroke: "var(--land-stroke)" }}
          strokeWidth="0.8"
          strokeOpacity="0.28"
          strokeDasharray="4 4"
        />

        {/* Gentle 2D Topographic Contour Lines */}
        <path
          d="M 88 168 C 106 116, 174 98, 244 108 C 304 116, 344 94, 404 110 C 446 122, 454 164, 422 192 C 390 218, 344 206, 322 246 C 304 278, 294 316, 242 332 C 180 348, 120 320, 94 268 C 78 234, 78 196, 88 168 Z"
          fill="none"
          style={{ stroke: "var(--land-stroke)" }}
          strokeOpacity="0.24"
          strokeWidth="1"
        />
        <path
          d="M 130 176 C 150 142, 212 134, 262 144 C 306 154, 338 140, 358 158 C 372 170, 348 192, 312 200 C 268 210, 218 216, 174 210 C 140 206, 120 194, 130 176 Z"
          style={{ fill: "var(--land-mid)", stroke: "var(--land-stroke)" }}
          fillOpacity="0.28"
          strokeOpacity="0.22"
          strokeDasharray="3 4"
          strokeWidth="0.9"
        />

        {/* River System: Main Stream + Tributary + Delta + Stone Arch Bridge */}
        <g aria-label="강과 석조 아치교">
          {/* River Bank Shadow */}
          <path
            d="M 224 196 C 242 224, 206 246, 216 278 C 224 306, 200 330, 198 370"
            fill="none"
            style={{ stroke: "var(--land-stroke)" }}
            strokeOpacity="0.35"
            strokeWidth="6.4"
            strokeLinecap="round"
          />
          {/* Main River Water */}
          <path
            d="M 224 196 C 242 224, 206 246, 216 278 C 224 306, 200 330, 198 370"
            fill="none"
            style={{ stroke: "var(--river-stroke)" }}
            strokeWidth="4.4"
            strokeLinecap="round"
          />
          {/* Tributary from Northern Peaks */}
          <path
            d="M 288 158 C 276 184, 250 202, 228 220"
            fill="none"
            style={{ stroke: "var(--river-stroke)" }}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* Delta Split */}
          <path
            d="M 204 348 C 216 360, 218 372, 222 384"
            fill="none"
            style={{ stroke: "var(--river-stroke)" }}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* Sparkling River Highlight */}
          <path
            d="M 224 196 C 242 224, 206 246, 216 278 C 224 306, 200 330, 198 370"
            fill="none"
            style={{ stroke: "var(--foam-stroke)" }}
            strokeWidth="1.2"
            strokeDasharray="4 7"
            strokeLinecap="round"
          />
          {/* Dotted Inland Explorer Road */}
          <path
            d="M 142 308 Q 186 286, 214 282 T 274 306"
            fill="none"
            style={{ stroke: "var(--land-cliff)" }}
            strokeWidth="1.6"
            strokeDasharray="3 4"
            opacity="0.72"
          />
          {/* Stone Arch Bridge over River at (215, 282) */}
          <g transform="translate(215, 282) rotate(-12)">
            <ellipse cx="1" cy="4" rx="10" ry="3.2" fill="#1a120a" opacity="0.22" />
            <path
              d="M -9,3 L -9,-3 Q 0,-7 9,-3 L 9,3 L 5,3 Q 0,-1 -5,3 Z"
              style={{ fill: "var(--mtn-lit)", stroke: "var(--land-stroke)" }}
              strokeWidth="0.95"
            />
          </g>
        </g>

        {/* Sculpted Multi-Ridge Alpine Peaks */}
        <g aria-label="정밀 입체 산맥">
          {WEST_PEAKS.map((peak, i) => (
            <SculptedPeak key={`wp-${i}`} peak={peak} />
          ))}
        </g>

        {/* Layered Pine Forest Clusters */}
        <g aria-label="2단 입체 숲 군락">
          {FOREST_CLUSTERS.map(([x, y, s], i) => (
            <LayeredPine key={`pine-${i}`} x={x} y={y} scale={s} />
          ))}
        </g>

        {/* ARCHITECTURAL LANDMARK 1: Detailed Striped Lighthouse + Wooden Pier (West Harbor) */}
        <g transform="translate(86, 296)" aria-label="핑 등대항 등대 및 선착장">
          {/* Sweeping Golden Light Beam */}
          <polygon points="4,-32 94,-52 94,-10" fill="url(#compazLighthouseBeam)" />
          {/* Wooden Jetty extending into harbor */}
          <g transform="translate(14, 16) rotate(18)">
            <rect x="0" y="0" width="22" height="5" rx="1" style={{ fill: "var(--land-cliff)", stroke: "var(--ink-main)" }} strokeWidth="0.7" />
            <line x1="6" y1="0" x2="6" y2="5" style={{ stroke: "var(--ink-main)" }} strokeWidth="0.6" opacity="0.5" />
            <line x1="12" y1="0" x2="12" y2="5" style={{ stroke: "var(--ink-main)" }} strokeWidth="0.6" opacity="0.5" />
            <line x1="18" y1="0" x2="18" y2="5" style={{ stroke: "var(--ink-main)" }} strokeWidth="0.6" opacity="0.5" />
          </g>
          {/* Cast Shadow */}
          <ellipse cx="6" cy="5" rx="14" ry="4.6" fill="#1a120a" opacity="0.26" />
          {/* Stone Plinth */}
          <polygon points="-9,5 -7,-1 7,-1 9,5" style={{ fill: "var(--land-cliff)", stroke: "var(--land-stroke)" }} strokeWidth="0.9" />
          {/* Tapered Lighthouse Tower */}
          <polygon points="-6,-1 -3.8,-27 3.8,-27 6,-1" style={{ fill: "var(--mtn-lit)", stroke: "var(--land-stroke)" }} strokeWidth="1" />
          {/* Red/Brass Decorative Bands */}
          <polygon points="-5.2,-9 -4.7,-14 4.7,-14 5.2,-9" style={{ fill: "var(--chart-danger)" }} opacity="0.78" />
          <polygon points="-4.4,-19 -4,-23 4,-23 4.4,-19" style={{ fill: "var(--chart-danger)" }} opacity="0.78" />
          {/* Right-side Shading */}
          <polygon points="0,-27 3.8,-27 6,-1 0,-1" fill="#1a120a" opacity="0.22" />
          {/* Gallery Balcony */}
          <rect x="-5.8" y="-29" width="11.6" height="2.4" rx="0.8" style={{ fill: "var(--land-cliff-dark)" }} />
          {/* Glowing Lantern Room */}
          <rect x="-3.8" y="-34.5" width="7.6" height="5.5" style={{ fill: "var(--brass-bright)", stroke: "var(--land-stroke)" }} strokeWidth="0.9" />
          <circle cx="0" cy="-31.8" r="2.2" fill="#fffaf0" />
          {/* Cupola Roof & Spire */}
          <polygon points="-5,-34.5 0,-40 5,-34.5" style={{ fill: "var(--chart-danger)", stroke: "var(--land-stroke)" }} strokeWidth="0.8" />
        </g>

        {/* ARCHITECTURAL LANDMARK 2: Coastal Stone Bastion & Signal Tower (Cape Subnet) */}
        <g transform="translate(306, 286)" aria-label="서브넷 곶 석조 망루">
          <ellipse cx="4" cy="4" rx="14" ry="4.5" fill="#1a120a" opacity="0.22" />
          {/* Main Stone House */}
          <polygon points="-10,3 -10,-7 4,-7 4,3" style={{ fill: "var(--mtn-lit)", stroke: "var(--land-stroke)" }} strokeWidth="0.9" />
          <polygon points="-11,-7 -3,-13 5,-7" style={{ fill: "var(--brass)", stroke: "var(--land-stroke)" }} strokeWidth="0.85" />
          {/* Signal Tower */}
          <rect x="2" y="-17" width="8" height="20" style={{ fill: "var(--mtn-lit)", stroke: "var(--land-stroke)" }} strokeWidth="0.9" />
          <rect x="6" y="-17" width="4" height="20" fill="#1a120a" opacity="0.2" />
          <polygon points="1,-17 6,-23 11,-17" style={{ fill: "var(--chart-patina)", stroke: "var(--land-stroke)" }} strokeWidth="0.8" />
        </g>

        {/* ARCHITECTURAL LANDMARK 3: Cartographer's Guild Observatory (North Harbor) */}
        <g transform="translate(422, 186)" aria-label="ARP 교역항 천문대">
          <ellipse cx="3" cy="4" rx="13" ry="4.2" fill="#1a120a" opacity="0.22" />
          <rect x="-9" y="-6" width="18" height="9" rx="1" style={{ fill: "var(--mtn-lit)", stroke: "var(--land-stroke)" }} strokeWidth="0.9" />
          <rect x="0" y="-6" width="9" height="9" fill="#1a120a" opacity="0.18" />
          {/* Patina Copper Observatory Dome */}
          <path d="M -8,-6 A 8,8 0 0 1 8,-6 Z" style={{ fill: "var(--chart-patina)", stroke: "var(--land-stroke)" }} strokeWidth="0.9" />
          <line x1="0" y1="-14" x2="0" y2="-19" style={{ stroke: "var(--brass)" }} strokeWidth="1.2" />
          <circle cx="0" cy="-19.5" r="1.4" style={{ fill: "var(--brass-bright)" }} />
        </g>

        {/* Continent Calligraphy */}
        <text
          x="194"
          y="102"
          fontSize="14"
          fontWeight="700"
          className="font-display"
          style={{ fill: "var(--ink-main)" }}
        >
          {continentTitle ?? (isAntarctica ? "남극 Ping9 기지" : "탐험 대륙")}
        </text>
        <text x="194" y="119" fontSize="12" style={{ fill: "var(--ink-muted)" }}>
          {roadmapSlug}
        </text>
      </g>

      {/* 4. CENTRAL STRAIT ISLAND — Clean 2D Land + Sculpted Peak + Trees */}
      <g>
        <path d={midPath} fill="none" style={{ stroke: rippleStroke }} strokeWidth="15" opacity="0.24" />
        <path d={midPath} fill="none" style={{ stroke: rippleStroke }} strokeWidth="7" opacity="0.46" />
        <path
          d={midPath}
          fill={landFill}
          style={{ stroke: landStroke }}
          strokeWidth="2"
          filter="url(#compazLandShadow)"
        />

        {/* Subtle 2D Contour */}
        <path
          d="M 502 204 C 522 182, 570 180, 592 200 C 608 216, 594 248, 560 256 C 524 264, 490 236, 502 204 Z"
          fill="none"
          style={{ stroke: "var(--land-stroke)" }}
          strokeOpacity="0.24"
          strokeWidth="0.9"
        />

        {/* Sculpted Volcanic Island Peak */}
        <SculptedPeak peak={{ cx: 528, baseY: 226, w: 46, h: 42, snow: true }} />
        <SculptedPeak peak={{ cx: 556, baseY: 230, w: 30, h: 24 }} />
        <LayeredPine x={582} y={232} scale={0.95} />
        <LayeredPine x={592} y={238} scale={0.85} />
        <LayeredPine x={500} y={234} scale={0.85} />

        <text
          x="548"
          y="268"
          textAnchor="middle"
          fontSize="12"
          fontWeight="600"
          style={{ fill: "var(--ink-muted)" }}
        >
          {isAntarctica ? "빙산 군도" : "해협 제도"}
        </text>
      </g>

      {/* 5. EAST FRONTIER CONTINENT — Clean 2D Land + Jagged Peaks + Multi-Tower Citadel */}
      <g>
        <path
          d={eastPath}
          fill="none"
          style={{ stroke: "var(--coast-ripple)" }}
          strokeWidth="16"
          opacity={eastContinentActive ? "0.24" : "0.16"}
        />
        <path
          d={eastPath}
          fill="none"
          style={{ stroke: "var(--coast-ripple)" }}
          strokeWidth="7"
          opacity={eastContinentActive ? "0.46" : "0.3"}
        />
        <path
          d={eastPath}
          fill={eastContinentActive ? landFill : "var(--land-fog)"}
          style={{
            stroke: eastContinentActive ? landStroke : "var(--land-fog-stroke)",
          }}
          strokeWidth={eastContinentActive ? "2.1" : "1.8"}
          strokeDasharray={eastContinentActive ? undefined : "6 4"}
          filter="url(#compazLandShadow)"
        />

        {/* Eastern Peaks & Multi-Tower Citadel */}
        <g opacity={eastContinentActive ? "0.96" : "0.55"}>
          {EAST_PEAKS.map((peak, i) => (
            <SculptedPeak key={`ep-${i}`} peak={peak} />
          ))}
          <LayeredPine x={720} y={262} scale={0.9} />
          <LayeredPine x={732} y={270} scale={0.85} />
          <LayeredPine x={872} y={224} scale={0.9} />

          {/* Multi-Tower Frontier Citadel */}
          <g transform="translate(838, 272)" aria-label="동쪽 대륙 성채">
            <ellipse cx="4" cy="5" rx="22" ry="6" fill="#1a120a" opacity="0.24" />
            {/* Curtain Wall */}
            <rect x="-18" y="-10" width="36" height="13" style={{ fill: "var(--mtn-lit)", stroke: "var(--land-stroke)" }} strokeWidth="0.95" />
            <rect x="0" y="-10" width="18" height="13" fill="#1a120a" opacity="0.2" />
            {/* Left & Right Corner Turrets */}
            <rect x="-21" y="-18" width="8" height="21" style={{ fill: "var(--mtn-lit)", stroke: "var(--land-stroke)" }} strokeWidth="0.9" />
            <polygon points="-22,-18 -17,-25 -12,-18" style={{ fill: "var(--chart-patina)", stroke: "var(--land-stroke)" }} strokeWidth="0.8" />
            <rect x="13" y="-18" width="8" height="21" style={{ fill: "var(--mtn-shadow)", stroke: "var(--land-stroke)" }} strokeWidth="0.9" />
            <polygon points="12,-18 17,-25 22,-18" style={{ fill: "var(--chart-patina)", stroke: "var(--land-stroke)" }} strokeWidth="0.8" />
            {/* Central Keep */}
            <rect x="-7" y="-24" width="14" height="27" style={{ fill: "var(--mtn-lit)", stroke: "var(--land-stroke)" }} strokeWidth="0.95" />
            <rect x="0" y="-24" width="7" height="27" fill="#1a120a" opacity="0.22" />
            {/* Arched Gate */}
            <path d="M -3,3 L -3,-3 A 3,3 0 0 1 3,-3 L 3,3 Z" style={{ fill: "var(--ink-main)" }} opacity="0.7" />
            {/* Spire & Brass Pennant */}
            <polygon points="-8,-24 0,-32 8,-24" style={{ fill: "var(--brass)", stroke: "var(--land-stroke)" }} strokeWidth="0.85" />
            <line x1="0" y1="-32" x2="0" y2="-42" style={{ stroke: "var(--land-stroke)" }} strokeWidth="1.2" />
            <polygon points="0,-42 11,-38.5 0,-35" style={{ fill: "var(--brass-bright)" }} />
          </g>
        </g>

        {!eastContinentActive && (
          <>
            <path d={eastPath} fill="url(#compazFogHatch)" />
            <text
              x="792"
              y="206"
              textAnchor="middle"
              fontSize="14"
              fontWeight="700"
              className="font-display"
              style={{ fill: "var(--ink-muted)" }}
            >
              미개척 대륙
            </text>
            <text
              x="792"
              y="226"
              textAnchor="middle"
              fontSize="12"
              style={{ fill: "var(--ink-muted)" }}
            >
              다음 심화 권역
            </text>
          </>
        )}
      </g>

      {/* DECORATIVE SEA DETAILS: Reef Rock Clusters + Ambient Distant Tall Ship */}
      <g opacity="0.86" aria-label="해상 암초 및 배경 범선">
        {/* Sea Reef 1 */}
        <g transform="translate(446, 368)">
          <ellipse cx="2" cy="5" rx="18" ry="6" style={{ fill: "var(--foam-stroke)" }} opacity="0.55" />
          <polygon points="-12,4 -4,-11 2,4" style={{ fill: "var(--mtn-lit)", stroke: "var(--land-stroke)" }} strokeWidth="0.9" />
          <polygon points="-4,-11 9,4 2,4" style={{ fill: "var(--mtn-shadow)", stroke: "var(--land-stroke)" }} strokeWidth="0.9" />
          <polygon points="5,5 10,-4 15,5" style={{ fill: "var(--mtn-shadow)", stroke: "var(--land-stroke)" }} strokeWidth="0.8" />
        </g>
        {/* Sea Reef 2 */}
        <g transform="translate(658, 386)">
          <ellipse cx="1" cy="4" rx="14" ry="5" style={{ fill: "var(--foam-stroke)" }} opacity="0.48" />
          <polygon points="-9,3 -2,-8 2,3" style={{ fill: "var(--mtn-lit)", stroke: "var(--land-stroke)" }} strokeWidth="0.85" />
          <polygon points="-2,-8 7,3 2,3" style={{ fill: "var(--mtn-shadow)", stroke: "var(--land-stroke)" }} strokeWidth="0.85" />
        </g>
        {/* Tiny Ambient Sailing Ship in Deep Sea */}
        <g transform="translate(632, 314)" opacity="0.72">
          <ellipse cx="0" cy="9" rx="13" ry="3.2" style={{ fill: "var(--foam-stroke)" }} opacity="0.45" />
          <path d="M -9,5 L 10,5 L 7,9 L -6,9 Z" style={{ fill: "var(--land-cliff-dark)" }} />
          <line x1="0" y1="5" x2="0" y2="-10" style={{ stroke: "var(--ink-main)" }} strokeWidth="1.1" />
          <path d="M 0,-9 Q 9,-3 7,3 L 0,3 Z" style={{ fill: "var(--badge-bg)", stroke: "var(--land-stroke)" }} strokeWidth="0.8" />
          <path d="M -1,-6 Q -6,-2 -5,3 L -1,3 Z" style={{ fill: "var(--land-fill)", stroke: "var(--land-stroke)" }} strokeWidth="0.75" />
        </g>
      </g>

      {/* 6. SOUTHERN MENTOR CUSTOM BONUS ATOLLS — Clean 2D Island + Peak & Pine */}
      {customAtollCenters.map((center, idx) => (
        <g key={`atoll-${idx}`} transform={`translate(${center.x}, ${center.y})`}>
          <ellipse cx="0" cy="0" rx="60" ry="39" fill="none" style={{ stroke: "var(--coast-ripple)" }} strokeWidth="10" opacity="0.32" />
          <ellipse
            cx="0"
            cy="0"
            rx="52"
            ry="32"
            fill="url(#compazLandGrad)"
            style={{ stroke: "var(--brass)" }}
            strokeWidth="1.8"
            strokeDasharray="5 3"
            filter="url(#compazLandShadow)"
          />
          <SculptedPeak peak={{ cx: -22, baseY: 4, w: 22, h: 18 }} />
          <LayeredPine x={26} y={4} scale={0.85} />
          <text
            x="0"
            y="49"
            textAnchor="middle"
            fontSize="12"
            fontWeight="600"
            style={{ fill: "var(--brass)" }}
          >
            강사 보충 섬
          </text>
        </g>
      ))}
    </>
  );
}
