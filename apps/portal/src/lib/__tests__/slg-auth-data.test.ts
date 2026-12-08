import test from "node:test";
import assert from "node:assert/strict";
import {
  formatNextDestinationLabel,
  resolveNextPathRealm,
  SLG_GATE_REALMS,
  SLG_GATE_ROUTES,
} from "../slg-auth-data.ts";

test("SLG_GATE_REALMS defines 6 nodes clear of the top-right tactical panel", () => {
  assert.equal(SLG_GATE_REALMS.length, 6);
  const ids = new Set(SLG_GATE_REALMS.map((r) => r.id));
  assert.equal(ids.size, 6);

  for (const realm of SLG_GATE_REALMS) {
    assert.ok(realm.x > 5 && realm.x < 95, `x out of bounds for ${realm.id}`);
    assert.ok(realm.y > 10 && realm.y < 60, `y out of bounds for ${realm.id}`);
    // Enforce compazplay-strategy-slg-ui checklist: avoid x >= 80% && y <= 44%
    assert.ok(
      !(realm.x >= 80 && realm.y <= 44),
      `Realm ${realm.id} overlaps top-right tactical panel (${realm.x}%, ${realm.y}%)`,
    );
  }

  for (const [fromId, toId] of SLG_GATE_ROUTES) {
    assert.ok(ids.has(fromId), `Unknown route source ${fromId}`);
    assert.ok(ids.has(toId), `Unknown route target ${toId}`);
  }
});

test("resolveNextPathRealm and formatNextDestinationLabel resolve SSO targets", () => {
  assert.equal(resolveNextPathRealm("https://ping9.compazplay.com/lab").id, "ping9");
  assert.equal(resolveNextPathRealm("https://linux.compazplay.com/").id, "linux");
  assert.equal(resolveNextPathRealm("/sw").id, "sw");
  assert.equal(resolveNextPathRealm("https://sw.compazplay.com/").id, "sw");
  assert.equal(resolveNextPathRealm("/data").id, "data");
  assert.equal(resolveNextPathRealm("https://data.compazplay.com/").id, "data");
  assert.equal(resolveNextPathRealm("/git").id, "git");
  assert.equal(resolveNextPathRealm("/roadmap").id, "git");
  assert.equal(resolveNextPathRealm("/").id, "portal");

  assert.equal(formatNextDestinationLabel("/"), "컴파즈 세계 지도");
  assert.equal(formatNextDestinationLabel("https://ping9.compazplay.com/"), "남극 Ping9 기지");
  assert.equal(formatNextDestinationLabel("/git"), "북극 Git 보관소 (Git)");
  assert.equal(formatNextDestinationLabel("/sw"), "청사진 군도 (SW 공학)");
  assert.equal(formatNextDestinationLabel("/data"), "메트리카 평원 (데이터)");
  assert.equal(formatNextDestinationLabel("/roadmap"), "나의 지평선 · 로드맵");
});
