import test from "node:test";
import assert from "node:assert/strict";
import { REALM_ORDER, type RealmKey } from "../explorer-world.ts";
import type { EffectiveRealmManifest } from "../realm-control.ts";
import {
  CONTINENT_PLANET_BY_REALM_KEY,
  EARTH_DOMAINS,
  GUILD_PLANET_ORDER,
  PLANETS_CONFIG,
  PLANETS_LIST,
  PLANET_MASCOTS,
  PLANET_ORDER,
  getPlanetCharacterById,
  getPlanetConfig,
  getPlanetKeyForRealm,
  isGuildPlanetKey,
  isValidPlanetKey,
  resolveAllPlanetsWithManifest,
  resolvePlanetContinents,
  resolvePlanetRealmsWithManifest,
  type PlanetKey,
} from "../planets-config.ts";

test("7 planets SSOT order, type guards, and unified /planets/[planetKey] routes", () => {
  const expected: PlanetKey[] = [
    "earth",
    "secura",
    "hexaris",
    "asciia",
    "boolia",
    "logica",
    "langlia",
  ];
  assert.deepEqual(PLANET_ORDER, expected);
  assert.equal(PLANETS_LIST.length, 7);
  assert.equal(GUILD_PLANET_ORDER.length, 6);

  for (const key of expected) {
    assert.equal(isValidPlanetKey(key), true);
    assert.equal(getPlanetConfig(key)?.key, key);
    assert.equal(PLANETS_CONFIG[key].routePath, `/planets/${key}`);
  }

  assert.equal(isValidPlanetKey("mars"), false);
  assert.equal(isValidPlanetKey(null), false);
  assert.equal(isValidPlanetKey(undefined), false);
  assert.equal(getPlanetConfig("unknown"), null);

  assert.equal(isGuildPlanetKey("earth"), false);
  assert.equal(isGuildPlanetKey("langlia"), true);
  assert.equal(isGuildPlanetKey("secura"), true);
});

test("16 technical continents match storyboard SSOT across Earth (2) + 6 Guild Planets (14)", () => {
  const allContinents = PLANETS_LIST.flatMap((p) => p.continents);
  assert.equal(allContinents.length, 16);

  const realmKeys = new Set<RealmKey>(allContinents.map((c) => c.realmKey));
  assert.equal(realmKeys.size, 16);
  for (const realmKey of REALM_ORDER) {
    assert.ok(realmKeys.has(realmKey), `Missing realmKey in PLANETS_CONFIG: ${realmKey}`);
    const planetKey = getPlanetKeyForRealm(realmKey);
    assert.equal(CONTINENT_PLANET_BY_REALM_KEY[realmKey], planetKey);
    assert.ok(
      PLANETS_CONFIG[planetKey].continents.some((c) => c.realmKey === realmKey),
      `Realm ${realmKey} not found under planet ${planetKey}`,
    );
  }

  // Verify SSOT landform corrections from 02-landforms.md
  const byKey = new Map(allContinents.map((c) => [c.realmKey, c]));
  assert.equal(byKey.get("virtualization")?.landform, "continent");
  assert.equal(byKey.get("virtualization")?.landformLabel, "대륙");
  assert.equal(byKey.get("virtualization")?.travelVerb, "내륙 답사하기");

  assert.equal(byKey.get("cicd")?.landform, "island");
  assert.equal(byKey.get("cicd")?.landformLabel, "섬");
  assert.equal(byKey.get("cicd")?.travelVerb, "상륙 · 출항하기");

  assert.equal(byKey.get("git")?.landform, "polar");
  assert.equal(byKey.get("git")?.travelVerb, "쇄빙 원정하기");
  assert.equal(byKey.get("network")?.landform, "polar");
  assert.equal(byKey.get("ml")?.landform, "highland");
  assert.equal(byKey.get("ml")?.travelVerb, "고원 등정하기");
  assert.equal(byKey.get("agent")?.landform, "newworld");
  assert.equal(byKey.get("agent")?.travelVerb, "신대륙 개척하기");

  // Every continent must have at least 3 curriculum units and valid lead character
  for (const c of allContinents) {
    assert.ok(c.curriculumUnits.length >= 3, `${c.realmKey} needs curriculum units`);
    assert.ok(
      getPlanetCharacterById(c.planetKey, c.leadCharacterId),
      `${c.realmKey} lead character ${c.leadCharacterId} missing on ${c.planetKey}`,
    );
  }
});

test("Earth defines 7 official domains including Scholar Archipelago (Pythonia + Tabula) and inactive Mercenary Harbor", () => {
  assert.equal(EARTH_DOMAINS.length, 7);
  assert.deepEqual(
    EARTH_DOMAINS.map((d) => d.id),
    [
      "astrolabe-ring",
      "dawn-peninsula",
      "scholar-archipelago",
      "guild-continent",
      "expedition-plains",
      "sanctuary-isle",
      "mercenary-harbor",
    ],
  );

  const scholar = EARTH_DOMAINS.find((d) => d.id === "scholar-archipelago");
  assert.ok(scholar?.subLinks);
  assert.deepEqual(
    scholar.subLinks.map((s) => s.id),
    ["pythonia", "tabula"],
  );
  assert.equal(scholar.subLinks[0]?.href, "/python");
  assert.equal(scholar.subLinks[1]?.href, "/expedition/nearfield#tabula");

  const mercenary = EARTH_DOMAINS.find((d) => d.id === "mercenary-harbor");
  assert.equal(mercenary?.status, "coming_soon");
  assert.equal(mercenary?.href, null);
});

test("8 partner mascots and full Langlia character roster match 07-characters.md & 12-voyage.md", () => {
  assert.equal(PLANET_MASCOTS.length, 8);
  assert.deepEqual(
    PLANET_MASCOTS.map((m) => m.id),
    ["pingu", "pully", "shelby", "hexy", "styley", "stacky", "query", "llama"],
  );

  assert.deepEqual(
    PLANETS_CONFIG.earth.mascots.map((m) => m.id),
    ["pingu", "pully"],
  );
  for (const guildPlanet of GUILD_PLANET_ORDER) {
    assert.equal(PLANETS_CONFIG[guildPlanet].mascots.length, 1);
    assert.ok(PLANETS_CONFIG[guildPlanet].constellation);
    assert.ok(PLANETS_CONFIG[guildPlanet].constellation!.stars.length >= 4);
  }

  // Langlia must include all 6 characters per SPEC-004 & 07-characters.md (BUG-17)
  assert.deepEqual(
    PLANETS_CONFIG.langlia.characters.map((c) => c.id),
    ["aria", "descen", "gemmius", "qianwong", "clodi", "codes"],
  );
  assert.deepEqual(
    PLANETS_CONFIG.langlia.characters.map((c) => c.name),
    ["아리아", "데센", "제미우스", "치엔웡", "클로디", "코데스"],
  );
  assert.equal(PLANETS_CONFIG.langlia.mascots[0]?.id, "llama");
});

test("resolveAllPlanetsWithManifest falls back cleanly when manifest is null", () => {
  const resolved = resolveAllPlanetsWithManifest(null);

  assert.equal(resolved.earth.openCount, 2);
  assert.equal(resolved.earth.totalCount, 2);
  assert.equal(resolved.secura.openCount, 1);
  assert.equal(resolved.secura.totalCount, 2);
  assert.equal(resolved.hexaris.openCount, 1);
  assert.equal(resolved.hexaris.totalCount, 4);
  assert.equal(resolved.asciia.openCount, 1);
  assert.equal(resolved.boolia.openCount, 1);
  assert.equal(resolved.logica.openCount, 1);
  assert.equal(resolved.langlia.openCount, 1);

  const totalOpen = PLANET_ORDER.reduce((sum, key) => sum + resolved[key].openCount, 0);
  assert.equal(totalOpen, 8);
  assert.equal(resolved.secura.isAdminView, false);
  assert.equal(resolved.logica.isPlanetHidden, false);

  // Verify all 6 Guildmasters define real transparent portrait paths
  const expectedPortraits: Record<string, string> = {
    secura: "/images/mentors/mentor-cipher.png",
    hexaris: "/images/mentors/mentor-helm.png",
    asciia: "/images/mentors/mentor-marka.png",
    boolia: "/images/mentors/mentor-archim.png",
    logica: "/images/mentors/mentor-kepler.png",
    langlia: "/images/mentors/mentor-aria.png",
  };
  for (const key of GUILD_PLANET_ORDER) {
    const planet = PLANETS_CONFIG[key];
    const gm = planet.characters.find((c) => c.id === planet.guildMasterId);
    assert.equal(gm?.image, expectedPortraits[key], `${key} guildmaster portrait mismatch`);
  }
});

test("resolvePlanetRealmsWithManifest applies admin overrides (hidden, locked, beta, display_name, URL, notice, units)", () => {
  const userManifest: EffectiveRealmManifest = {
    is_admin: false,
    realms: [
      {
        realm_key: "linux",
        status: "locked",
        access_policy: "class_only",
        display_name: "쉘리아 보안 특훈",
        subtitle: "지정 반 전용 리눅스 실습",
        notice_banner: "3기 원정대 전용 점검 중입니다.",
        direct_site_url: "https://linux-beta.compazplay.com",
        open_at: null,
        close_at: null,
        sort_order: 1,
        effective_accessible: false,
      },
      {
        realm_key: "crypto",
        status: "beta",
        access_policy: "all",
        display_name: null,
        subtitle: null,
        notice_banner: "암호 요새 베타 개방!",
        direct_site_url: "/crypto",
        open_at: null,
        close_at: null,
        sort_order: 2,
        effective_accessible: true,
      },
      {
        realm_key: "data",
        status: "hidden",
        access_policy: "admin_only",
        display_name: null,
        subtitle: null,
        notice_banner: null,
        direct_site_url: null,
        open_at: null,
        close_at: null,
        sort_order: 1,
        effective_accessible: false,
      },
    ],
    units: [
      {
        realm_key: "linux",
        unit_key: "ch1",
        unit_type: "chapter",
        title: "CH 01 · 쉘 기초 (개정판)",
        summary: "whoami, uname 집중 실습",
        sort_order: 1,
        is_visible: true,
        access_policy: "inherit",
        payload: {},
        effective_visible: true,
      },
      {
        realm_key: "linux",
        unit_key: "ch2",
        unit_type: "chapter",
        title: "숨김 챕터",
        summary: null,
        sort_order: 2,
        is_visible: false,
        access_policy: "hidden",
        payload: {},
        effective_visible: false,
      },
      {
        realm_key: "linux",
        unit_key: "bonus-hardening",
        unit_type: "mission",
        title: "보너스 · SSH 키 하드닝",
        summary: "비밀번호 로그인 차단 실습",
        sort_order: 99,
        is_visible: true,
        access_policy: "all",
        payload: {},
        effective_visible: true,
      },
    ],
  };

  // Secura: linux locked + renamed + custom URL + units merged, crypto beta + accessible
  const securaUser = resolvePlanetRealmsWithManifest("secura", userManifest, {
    linux: 65,
  });
  assert.equal(securaUser.totalCount, 2);
  assert.equal(securaUser.openCount, 1); // crypto (beta) is open, linux is locked
  const linux = securaUser.continents.find((c) => c.realmKey === "linux");
  const crypto = securaUser.continents.find((c) => c.realmKey === "crypto");
  assert.equal(linux?.status, "locked");
  assert.equal(linux?.accessible, false);
  assert.equal(linux?.name, "쉘리아 보안 특훈");
  assert.equal(linux?.subject, "지정 반 전용 리눅스 실습");
  assert.equal(linux?.noticeBanner, "3기 원정대 전용 점검 중입니다.");
  assert.equal(linux?.href, "https://linux-beta.compazplay.com");
  assert.equal(linux?.external, true);
  assert.equal(linux?.progressPercent, 65);
  assert.equal(linux?.units.some((u) => u.unitKey === "ch2"), false);
  assert.equal(
    linux?.units.find((u) => u.unitKey === "ch1")?.title,
    "CH 01 · 쉘 기초 (개정판)",
  );
  assert.equal(
    linux?.units.some((u) => u.unitKey === "bonus-hardening"),
    true,
  );

  assert.equal(crypto?.status, "beta");
  assert.equal(crypto?.accessible, true);
  assert.equal(crypto?.href, "/crypto");
  assert.equal(crypto?.external, false);
  assert.equal(crypto?.noticeBanner, "암호 요새 베타 개방!");

  // Logica: sole continent `data` hidden -> hidden for non-admin, visible with isHidden for admin
  const logicaUser = resolvePlanetRealmsWithManifest("logica", userManifest);
  assert.equal(logicaUser.continents.length, 0);
  assert.equal(logicaUser.isPlanetHidden, true);
  assert.equal(resolvePlanetContinents("logica", userManifest).length, 0);

  const adminManifest: EffectiveRealmManifest = {
    ...userManifest,
    is_admin: true,
  };
  const logicaAdmin = resolvePlanetRealmsWithManifest("logica", adminManifest);
  assert.equal(logicaAdmin.isAdminView, true);
  assert.equal(logicaAdmin.isPlanetHidden, false);
  assert.equal(logicaAdmin.continents.length, 1);
  assert.equal(logicaAdmin.continents[0]?.isHidden, true);
  assert.equal(logicaAdmin.openCount, 0);
});

test("all 7 planets define atlas2d metadata and continents have valid 2D atlas coordinates (10~90)", () => {
  const assertInRange = (val: number, min: number, max: number, label: string) => {
    assert.ok(
      Number.isFinite(val) && val >= min && val <= max,
      `${label} (${val}) must be within [${min}, ${max}]`,
    );
  };

  for (const planet of PLANETS_LIST) {
    const { atlas2d } = planet;
    assert.ok(atlas2d, `${planet.key} missing atlas2d`);

    if (planet.isEarth) {
      assert.equal(atlas2d.mapImage, "/images/portal-world-map-v2.webp");
    } else {
      assert.equal(atlas2d.mapImage, `/images/planets/planet-map-${planet.key}.webp`);
    }

    assertInRange(atlas2d.harborPos.x, 10, 90, `${planet.key}.harborPos.x`);
    assertInRange(atlas2d.harborPos.y, 10, 90, `${planet.key}.harborPos.y`);
    assertInRange(atlas2d.warpGatePos.x, 10, 90, `${planet.key}.warpGatePos.x`);
    assertInRange(atlas2d.warpGatePos.y, 10, 90, `${planet.key}.warpGatePos.y`);

    assert.ok(atlas2d.oceanLabel.label.trim().length > 0, `${planet.key}.oceanLabel.label empty`);
    assert.ok(atlas2d.oceanLabel.sub.trim().length > 0, `${planet.key}.oceanLabel.sub empty`);
    assertInRange(atlas2d.oceanLabel.x, 10, 90, `${planet.key}.oceanLabel.x`);
    assertInRange(atlas2d.oceanLabel.y, 10, 90, `${planet.key}.oceanLabel.y`);

    for (const c of planet.continents) {
      assertInRange(c.atlasX, 10, 90, `${planet.key}.${c.realmKey}.atlasX`);
      assertInRange(c.atlasY, 10, 90, `${planet.key}.${c.realmKey}.atlasY`);
      if (!planet.isEarth) {
        assertInRange(c.atlasX, 22, 76, `${planet.key}.${c.realmKey}.atlasX safe area`);
        assertInRange(c.atlasY, 22, 64, `${planet.key}.${c.realmKey}.atlasY safe area`);
      }
    }

    const resolved = resolvePlanetRealmsWithManifest(planet.key, null);
    for (const rc of resolved.continents) {
      const src = planet.continents.find((c) => c.realmKey === rc.realmKey);
      assert.equal(rc.atlasX, src?.atlasX);
      assert.equal(rc.atlasY, src?.atlasY);
    }
  }
});
