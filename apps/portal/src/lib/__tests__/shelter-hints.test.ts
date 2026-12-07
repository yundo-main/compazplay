import test from "node:test";
import assert from "node:assert/strict";
import {
  SHELTER_HINTS,
  SHELTER_REALMS,
  buildShelterSummonUrl,
  filterShelterHints,
  getShelterRealmMeta,
  normalizeShelterRealm,
} from "../shelter-hints.ts";

test("normalizeShelterRealm maps domain aliases cleanly", () => {
  assert.equal(normalizeShelterRealm("network"), "ping9");
  assert.equal(normalizeShelterRealm("ping9"), "ping9");
  assert.equal(normalizeShelterRealm("shellia"), "linux");
  assert.equal(normalizeShelterRealm("sweng"), "sw");
  assert.equal(normalizeShelterRealm("metrica"), "data");
  assert.equal(normalizeShelterRealm("outskirts"), "nearfield");
  assert.equal(normalizeShelterRealm("unknown"), "all");
  assert.equal(normalizeShelterRealm(null), "all");
});

test("every Shelter realm has at least 3 progressive 3-step hints", () => {
  for (const realm of SHELTER_REALMS) {
    const cards = filterShelterHints({ realm: realm.id });
    assert.ok(
      cards.length >= 3,
      `Expected >=3 hints for ${realm.id}, found ${cards.length}`
    );
    for (const card of cards) {
      assert.equal(card.steps.length, 3);
      assert.ok(card.steps.every((s) => s.trim().length > 10));
    }
  }
});

test("filterShelterHints narrows by realm, symptom, and keyword query", () => {
  const dnsHits = filterShelterHints({ realm: "ping9", query: "nslookup" });
  assert.equal(dnsHits.length, 1);
  assert.equal(dnsHits[0].id, "p9-dns-vs-ip");

  const linuxPerm = filterShelterHints({ realm: "linux", symptom: "command", query: "chmod" });
  assert.equal(linuxPerm.length, 1);
  assert.equal(linuxPerm[0].id, "lx-permissions");

  const allCards = filterShelterHints({ realm: "all" });
  assert.equal(allCards.length, SHELTER_HINTS.length);
});

test("buildShelterSummonUrl produces clean relative and absolute summon links", () => {
  const rel = buildShelterSummonUrl({
    from: "nearfield",
    returnUrl: "/expedition/nearfield",
  });
  assert.equal(
    rel,
    "/shelter?from=nearfield&return=%2Fexpedition%2Fnearfield"
  );

  const abs = buildShelterSummonUrl({
    portalOrigin: "https://www.compazplay.com/",
    from: "ping9",
    returnUrl: "https://ping9.compazplay.com/#/lesson/1",
    topic: "dns",
  });
  assert.ok(abs.startsWith("https://www.compazplay.com/shelter?"));
  assert.ok(abs.includes("from=ping9"));
  assert.ok(abs.includes("topic=dns"));
  assert.equal(getShelterRealmMeta("ping9")?.name, "남극 Ping9 기지");
});
