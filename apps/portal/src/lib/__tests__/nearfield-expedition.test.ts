import test from "node:test";
import assert from "node:assert/strict";
import {
  CONTINENT_RECOMMENDATIONS,
  evaluatePythonMission,
  NEARFIELD_SPOTS,
  PYTHONIA_MISSIONS,
  runNearfieldTerminalCommand,
} from "../nearfield-expedition.ts";

test("NEARFIELD_SPOTS defines 5 overland novice checkpoints including Pythonia with valid map coordinates", () => {
  assert.equal(NEARFIELD_SPOTS.length, 5);
  assert.ok(NEARFIELD_SPOTS.some((spot) => spot.id === "pythonia"));
  for (const spot of NEARFIELD_SPOTS) {
    assert.ok(spot.x > 5 && spot.x < 95);
    assert.ok(spot.y > 5 && spot.y < 95);
  }
});

test("evaluatePythonMission grades Pythonia missions accurately", () => {
  assert.equal(PYTHONIA_MISSIONS.length, 3);
  assert.equal(evaluatePythonMission("m1-hello", "Welcome to CompaZ\n", true).passed, true);
  assert.equal(evaluatePythonMission("m1-hello", "Hello\n", true).passed, false);
  assert.equal(evaluatePythonMission("m2-sum", "54\n", true).passed, true);
  assert.equal(evaluatePythonMission("m3-filter", "[12, 14, 13, 15]\n", true).passed, true);
  assert.equal(evaluatePythonMission("m3-filter", "[12, 14, 13, 15]\n", false).passed, false);
});

test("runNearfieldTerminalCommand responds cleanly to ping, ls, cat, pwd, and unknown commands", () => {
  const ping = runNearfieldTerminalCommand("ping 192.168.1.1");
  assert.equal(ping.kind, "ping");
  assert.match(ping.output.join("\n"), /icmp_seq=1/);

  const ls = runNearfieldTerminalCommand("ls");
  assert.equal(ls.kind, "ls");
  assert.match(ls.output.join(" "), /note\.txt/);

  const cat = runNearfieldTerminalCommand("cat note.txt");
  assert.equal(cat.kind, "cat");

  const unknown = runNearfieldTerminalCommand("foobar");
  assert.equal(unknown.kind, "unknown");
});

test("CONTINENT_RECOMMENDATIONS maps all 4 open compazplay academies", () => {
  assert.equal(CONTINENT_RECOMMENDATIONS.network.url, "https://ping9.compazplay.com");
  assert.equal(CONTINENT_RECOMMENDATIONS.linux.url, "https://linux.compazplay.com");
  assert.equal(CONTINENT_RECOMMENDATIONS.sweng.url, "https://sw.compazplay.com");
  assert.equal(CONTINENT_RECOMMENDATIONS.data.url, "https://data.compazplay.com");
});
