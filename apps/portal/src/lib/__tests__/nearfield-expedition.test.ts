import test from "node:test";
import assert from "node:assert/strict";
import {
  CONTINENT_RECOMMENDATIONS,
  evaluatePythonMission,
  NEARFIELD_SPOTS,
  PYTHONIA_MISSIONS,
  runNearfieldTerminalCommand,
} from "../nearfield-expedition.ts";
import {
  evaluateTabulaMission,
  runTabulaSql,
  TABULA_SQL_MISSIONS,
} from "../tabula-sql.ts";

test("NEARFIELD_SPOTS defines 6 overland novice checkpoints including Pythonia and Tabula with valid map coordinates", () => {
  assert.equal(NEARFIELD_SPOTS.length, 6);
  assert.ok(NEARFIELD_SPOTS.some((spot) => spot.id === "pythonia"));
  assert.ok(NEARFIELD_SPOTS.some((spot) => spot.id === "tabula"));
  const tabula = NEARFIELD_SPOTS.find((spot) => spot.id === "tabula");
  const dawnPier = NEARFIELD_SPOTS.find((spot) => spot.id === "dawn-pier");
  assert.equal(tabula?.order, 5);
  assert.equal(dawnPier?.order, 6);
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
  assert.equal(CONTINENT_RECOMMENDATIONS.sweng.url, "/sw");
  assert.equal(CONTINENT_RECOMMENDATIONS.data.url, "/data");
});

test("runTabulaSql and evaluateTabulaMission grade all 3 Tabula SQL missions accurately", () => {
  assert.equal(TABULA_SQL_MISSIONS.length, 3);

  // Mission 1: SELECT * FROM realms WHERE status = 'open';
  const m1Pass = runTabulaSql("SELECT * FROM realms WHERE status = 'open';");
  assert.equal(m1Pass.ok, true);
  assert.equal(m1Pass.rows.length, 5);
  assert.equal(evaluateTabulaMission("s1-select", m1Pass).passed, true);

  const m1Fail = runTabulaSql("SELECT * FROM realms;");
  assert.equal(evaluateTabulaMission("s1-select", m1Fail).passed, false);

  // Mission 2: SELECT name, xp FROM explorers WHERE xp >= 500 ORDER BY xp DESC;
  const m2Pass = runTabulaSql(
    "select name, xp from explorers where xp >= 500 order by xp desc",
  );
  assert.equal(m2Pass.ok, true);
  assert.equal(m2Pass.rows.length, 4);
  assert.equal(m2Pass.rows[0]?.name, "아르킴");
  assert.equal(evaluateTabulaMission("s2-where", m2Pass).passed, true);

  const m2WrongOrder = runTabulaSql(
    "SELECT name, xp FROM explorers WHERE xp >= 500 ORDER BY xp ASC;",
  );
  assert.equal(evaluateTabulaMission("s2-where", m2WrongOrder).passed, false);

  // Mission 3: SELECT guild, COUNT(*) FROM explorers GROUP BY guild;
  const m3Pass = runTabulaSql(
    "SELECT guild, COUNT(*) AS cnt FROM explorers GROUP BY guild;",
  );
  assert.equal(m3Pass.ok, true);
  assert.equal(m3Pass.rows.length, 5);
  assert.equal(evaluateTabulaMission("s3-group", m3Pass).passed, true);

  // Additional SQL features: AVG, AND, LIMIT
  const avgRes = runTabulaSql(
    "SELECT guild, AVG(xp) AS avg_xp FROM explorers WHERE level > 3 AND xp != 420 GROUP BY guild ORDER BY avg_xp DESC LIMIT 2;",
  );
  assert.equal(avgRes.ok, true);
  assert.equal(avgRes.rows.length, 2);
});

test("runTabulaSql reports clean errors for invalid SQL syntax, unknown tables, and non-SELECT statements", () => {
  const empty = runTabulaSql("   ");
  assert.equal(empty.ok, false);
  assert.ok(empty.error);

  const drop = runTabulaSql("DROP TABLE explorers;");
  assert.equal(drop.ok, false);
  assert.match(drop.error ?? "", /SELECT/);

  const badTable = runTabulaSql("SELECT * FROM unknown_table;");
  assert.equal(badTable.ok, false);
  assert.match(badTable.error ?? "", /unknown_table/);

  const badCol = runTabulaSql("SELECT nonexistent FROM explorers;");
  assert.equal(badCol.ok, false);
  assert.match(badCol.error ?? "", /nonexistent/);

  const badSyntax = runTabulaSql("SELECT * explorers");
  assert.equal(badSyntax.ok, false);
  assert.equal(evaluateTabulaMission("s1-select", badSyntax).passed, false);
});
