import test from "node:test";
import assert from "node:assert/strict";
import {
  HUB_GEO,
  REALM_GEO_SPECS,
  buildGlobePolygonPath,
  buildGreatCirclePoints,
  buildRobinsonOutlinePath,
  buildRobinsonPolygonPath,
  normalizeLon,
  projectOrthographic,
  projectRobinson,
  sampleGreatCircleProgress,
} from "../globe-projection.ts";

test("projectOrthographic places rotation center exactly at globe center (z = 1)", () => {
  const pt = projectOrthographic(30, 20, 30, 20, 500, 256, 220);
  assert.ok(Math.abs(pt.x - 500) < 0.01);
  assert.ok(Math.abs(pt.y - 256) < 0.01);
  assert.ok(Math.abs(pt.z - 1) < 0.001);
  assert.equal(pt.visible, true);

  // Antipodal point is on the back hemisphere (z = -1)
  const back = projectOrthographic(-150, -20, 30, 20, 500, 256, 220);
  assert.equal(back.visible, false);
  assert.ok(back.z < -0.99);
});

test("buildGlobePolygonPath clips continents smoothly and hides far-hemisphere realms", () => {
  // Looking at Prime Meridian (0, 0): Hyperia (28E, 28N) is visible; Agent (146E, -36S) is on back side
  const hyperiaPath = buildGlobePolygonPath(REALM_GEO_SPECS.hyperia.ring, 0, 0, 500, 256, 220);
  assert.ok(hyperiaPath && hyperiaPath.startsWith("M ") && hyperiaPath.endsWith(" Z"));

  const agentFromFront = buildGlobePolygonPath(REALM_GEO_SPECS.agent.ring, 0, 0, 500, 256, 220);
  assert.equal(agentFromFront, null);

  // Spin globe to Agent continent (138E, -26S): now Agent is cleanly visible!
  const agentFocused = buildGlobePolygonPath(REALM_GEO_SPECS.agent.ring, 138, -26, 500, 256, 220);
  assert.ok(agentFocused && agentFocused.startsWith("M ") && agentFocused.endsWith(" Z"));
});

test("projectRobinson & unfolded flat world map render all realms including Shellia (linux) cleanly", () => {
  const outline = buildRobinsonOutlinePath();
  assert.ok(outline.startsWith("M ") && outline.endsWith(" Z"));

  const eq = projectRobinson(0, 0);
  assert.equal(eq.x, 500);

  const northGit = buildRobinsonPolygonPath(REALM_GEO_SPECS.git.ring);
  const southPing9 = buildRobinsonPolygonPath(REALM_GEO_SPECS.network.ring);
  const shelliaLinux = buildRobinsonPolygonPath(REALM_GEO_SPECS.linux.ring);
  const shelliaGlobe = buildGlobePolygonPath(REALM_GEO_SPECS.linux.ring, 6, 8, 500, 256, 220);
  assert.ok(northGit.startsWith("M ") && southPing9.startsWith("M "));
  assert.ok(shelliaLinux.startsWith("M ") && shelliaLinux.endsWith(" Z"));
  assert.ok(shelliaGlobe && shelliaGlobe.startsWith("M ") && shelliaGlobe.endsWith(" Z"));
});

test("buildGreatCirclePoints interpolates cleanly from hub to Antarctica Ping9", () => {
  const pts = buildGreatCirclePoints(HUB_GEO, REALM_GEO_SPECS.network.port, 16);
  assert.equal(pts.length, 17);
  assert.ok(Math.abs(pts[0].lat - HUB_GEO.lat) < 0.01);
  assert.ok(Math.abs(pts[16].lat - REALM_GEO_SPECS.network.port.lat) < 0.01);

  const antProj = projectOrthographic(
    REALM_GEO_SPECS.network.center.lon,
    REALM_GEO_SPECS.network.center.lat,
    6,
    -6,
    500,
    256,
    216
  );
  assert.equal(antProj.visible, true);
  assert.ok(antProj.z >= 0.5);

  const gitProj = projectOrthographic(
    REALM_GEO_SPECS.git.center.lon,
    REALM_GEO_SPECS.git.center.lat,
    6,
    -6,
    500,
    256,
    216
  );
  assert.equal(gitProj.visible, true);
  assert.ok(gitProj.z >= 0.2);
});

test("normalizeLon wraps longitudes cleanly into (-180, 180]", () => {
  assert.equal(normalizeLon(190), -170);
  assert.equal(normalizeLon(-190), 170);
  assert.equal(normalizeLon(0), 0);
});

test("sampleGreatCircleProgress interpolates ship route and wake smoothly", () => {
  const pts = buildGreatCirclePoints(HUB_GEO, REALM_GEO_SPECS.linux.port, 20);
  const start = sampleGreatCircleProgress(pts, 0);
  const mid = sampleGreatCircleProgress(pts, 0.5);
  const end = sampleGreatCircleProgress(pts, 1);

  assert.ok(Math.abs(start.current.lon - HUB_GEO.lon) < 0.01);
  assert.ok(Math.abs(end.current.lon - REALM_GEO_SPECS.linux.port.lon) < 0.01);
  assert.ok(mid.traveled.length >= 11 && mid.traveled.length < end.traveled.length);
  assert.notEqual(mid.current.lon, mid.previous.lon);
});
