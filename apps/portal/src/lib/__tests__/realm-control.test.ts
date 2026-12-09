import test from "node:test";
import assert from "node:assert/strict";
import { REALM_ORDER } from "../explorer-world.ts";
import {
  resolveAllPlanetsWithManifest,
  resolvePlanetRealmsWithManifest,
} from "../planets-config.ts";
import {
  CONTROLLED_REALMS,
  DEFAULT_REALM_UNITS,
  buildEffectiveRealmRows,
  buildRealmManifestApiPayload,
  normalizeEffectiveRealmManifest,
  resolveNearfieldContent,
  type EffectiveRealmManifest,
} from "../realm-control.ts";

test("CONTROLLED_REALMS includes nearfield, shelter, python, sql, and all 16 world realms", () => {
  assert.equal(CONTROLLED_REALMS.length, 20);
  for (const hubKey of ["nearfield", "shelter", "python", "sql"]) {
    assert.ok(
      CONTROLLED_REALMS.some((r) => r.realmKey === hubKey),
      `Missing hub realmKey: ${hubKey}`,
    );
  }
  for (const realmKey of REALM_ORDER) {
    assert.ok(
      CONTROLLED_REALMS.some((r) => r.realmKey === realmKey),
      `Missing world realmKey: ${realmKey}`,
    );
  }
});

test("DEFAULT_REALM_UNITS provides chapters and missions for nearfield, linux, sweng, and data", () => {
  assert.equal(DEFAULT_REALM_UNITS.nearfield.length, 9);
  assert.equal(DEFAULT_REALM_UNITS.linux.length, 10);
  assert.equal(DEFAULT_REALM_UNITS.sweng.length, 6);
  assert.equal(DEFAULT_REALM_UNITS.data.length, 6);
});

test("resolveNearfieldContent applies visibility, notice banner, and custom Python missions", () => {
  const manifest: EffectiveRealmManifest = {
    is_admin: false,
    realms: [
      {
        realm_key: "nearfield",
        status: "open",
        access_policy: "all",
        display_name: null,
        subtitle: null,
        notice_banner: "금주 금요일까지 완료",
        direct_site_url: null,
        open_at: null,
        close_at: null,
        sort_order: 0,
        effective_accessible: true,
      },
    ],
    units: [
      {
        realm_key: "nearfield",
        unit_key: "spot:workshop",
        unit_type: "spot",
        title: "장인의 공방 터",
        summary: null,
        sort_order: 3,
        is_visible: false,
        access_policy: "hidden",
        payload: {},
        effective_visible: false,
      },
      {
        realm_key: "nearfield",
        unit_key: "pythonia:custom-1",
        unit_type: "mission",
        title: "미션 4 · 커스텀",
        summary: "42를 출력하세요",
        sort_order: 104,
        is_visible: true,
        access_policy: "inherit",
        payload: {
          shortLabel: "M4 커스텀",
          instruction: "42를 출력하세요",
          hint: "print(42)",
          starterCode: "# write here\n",
          solutionCode: "print(42)\n",
          expectedOutput: "42",
        },
        effective_visible: true,
      },
    ],
  };

  const resolved = resolveNearfieldContent(manifest);
  assert.equal(resolved.accessible, true);
  assert.equal(resolved.noticeBanner, "금주 금요일까지 완료");
  assert.equal(resolved.spots.some((s) => s.id === "workshop"), false);
  assert.equal(resolved.pythonMissions.length, 4);
  assert.equal(resolved.pythonMissions[3]?.expectedOutput, "42");
});

test("buildRealmManifestApiPayload falls back cleanly for all 20 controlled realms when manifest is null", () => {
  const fullPayload = buildRealmManifestApiPayload(null, null);
  assert.equal(fullPayload.ok, true);
  assert.equal(fullPayload.isAdmin, false);
  assert.equal(fullPayload.realmKey, null);
  assert.equal(fullPayload.realms.length, 20);
  assert.equal(fullPayload.manifest.realms.length, 20);
  assert.deepEqual(fullPayload.units, []);
  assert.deepEqual(fullPayload.hiddenUnitKeys, []);

  // Verify hub realms (nearfield, shelter, python, sql) and planned/open world realms
  const byKey = new Map(fullPayload.realms.map((r) => [r.realm_key, r]));
  assert.equal(byKey.get("python")?.status, "open");
  assert.equal(byKey.get("python")?.direct_site_url, "/python");
  assert.equal(byKey.get("python")?.effective_accessible, true);
  assert.equal(byKey.get("sql")?.status, "open");
  assert.equal(byKey.get("sql")?.direct_site_url, "/expedition/nearfield#tabula");
  assert.equal(byKey.get("sql")?.effective_accessible, true);
  assert.equal(byKey.get("crypto")?.status, "coming_soon");
  assert.equal(byKey.get("crypto")?.effective_accessible, false);

  // Single-realm fallback query preserves accurate defaultStatus for planned realms
  const cryptoPayload = buildRealmManifestApiPayload(null, "crypto");
  assert.equal(cryptoPayload.realmKey, "crypto");
  assert.equal(cryptoPayload.status, "coming_soon");
  assert.equal(cryptoPayload.accessible, false);
  assert.equal(cryptoPayload.realms.length, 1);

  const pythonPayload = buildRealmManifestApiPayload(null, "python");
  assert.equal(pythonPayload.status, "open");
  assert.equal(pythonPayload.accessible, true);
  assert.equal(pythonPayload.directSiteUrl, "/python");
});

test("Star Sea & 7 Planets manifest contract serializes overrides and branches admin vs user-mode (compaz_view_mode=user)", () => {
  const rawAdminRpc: EffectiveRealmManifest = {
    is_admin: true,
    realms: [
      {
        realm_key: "linux",
        status: "beta",
        access_policy: "class_only",
        display_name: "쉘리아 집중 훈련장",
        subtitle: "리눅스 권한·프로세스 심화",
        notice_banner: "3기 원정대 전용 베타 개방",
        direct_site_url: "https://linux-beta.compazplay.com",
        open_at: null,
        close_at: null,
        sort_order: 1,
        effective_accessible: true,
      },
      {
        realm_key: "sweng",
        status: "locked",
        access_policy: "all",
        display_name: null,
        subtitle: null,
        notice_banner: "커리큘럼 개정 점검 중",
        direct_site_url: null,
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
        sort_order: 3,
        effective_accessible: true,
      },
      {
        realm_key: "sql",
        status: "beta",
        access_policy: "approved",
        display_name: "타불라 SQL 실전 서고",
        subtitle: "JOIN·집계 쿼리 집중 실습",
        notice_banner: "승인 학생 베타 공개",
        direct_site_url: "/expedition/nearfield#tabula",
        open_at: null,
        close_at: null,
        sort_order: 4,
        effective_accessible: true,
      },
    ],
    units: [
      {
        realm_key: "linux",
        unit_key: "ch1",
        unit_type: "chapter",
        title: "CH 01 · 쉘 기초 (개정)",
        summary: "whoami, uname 실습",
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
        title: "CH 02 · 숨김 챕터",
        summary: null,
        sort_order: 2,
        is_visible: false,
        access_policy: "hidden",
        payload: {},
        effective_visible: false,
      },
    ],
  };

  // 1) Admin mode (is_admin=true): hidden continent remains visible to admin with isHidden=true
  const adminNormalized = normalizeEffectiveRealmManifest(rawAdminRpc, false);
  assert.equal(adminNormalized?.is_admin, true);

  const adminApiPayload = buildRealmManifestApiPayload(adminNormalized, null);
  assert.equal(adminApiPayload.isAdmin, true);
  assert.equal(adminApiPayload.realms.length, 20);
  assert.deepEqual(adminApiPayload.hiddenUnitKeys, ["ch2"]);

  const adminLinuxRow = adminApiPayload.realms.find((r) => r.realm_key === "linux");
  assert.equal(adminLinuxRow?.status, "beta");
  assert.equal(adminLinuxRow?.display_name, "쉘리아 집중 훈련장");
  assert.equal(adminLinuxRow?.subtitle, "리눅스 권한·프로세스 심화");
  assert.equal(adminLinuxRow?.notice_banner, "3기 원정대 전용 베타 개방");
  assert.equal(adminLinuxRow?.direct_site_url, "https://linux-beta.compazplay.com");

  const adminPlanets = resolveAllPlanetsWithManifest(adminApiPayload.manifest);
  assert.equal(adminPlanets.logica.isAdminView, true);
  assert.equal(adminPlanets.logica.isPlanetHidden, false);
  assert.equal(adminPlanets.logica.continents.length, 1);
  assert.equal(adminPlanets.logica.continents[0]?.isHidden, true);

  // 2) User mode (compaz_view_mode=user -> simulateUser=true):
  //    normalizeEffectiveRealmManifest guarantees is_admin=false even if raw payload had true.
  const userRpcSimulated: EffectiveRealmManifest = {
    ...rawAdminRpc,
    is_admin: true, // simulate stale/defensive check
    realms: rawAdminRpc.realms.map((r) => ({
      ...r,
      // Simulate RPC evaluating non-admin without class membership
      effective_accessible:
        r.realm_key === "linux"
          ? false // class_only & not a member
          : r.realm_key === "sweng"
            ? false // locked
            : r.realm_key === "data"
              ? false // hidden
              : true,
    })),
  };
  const userNormalized = normalizeEffectiveRealmManifest(userRpcSimulated, true);
  assert.equal(userNormalized?.is_admin, false);

  const userApiPayload = buildRealmManifestApiPayload(userNormalized, null);
  assert.equal(userApiPayload.isAdmin, false);

  const userLinuxApi = buildRealmManifestApiPayload(userNormalized, "linux");
  assert.equal(userLinuxApi.status, "beta");
  assert.equal(userLinuxApi.accessPolicy, "class_only");
  assert.equal(userLinuxApi.accessible, false);
  assert.equal(userLinuxApi.displayName, "쉘리아 집중 훈련장");
  assert.equal(userLinuxApi.subtitle, "리눅스 권한·프로세스 심화");
  assert.equal(userLinuxApi.noticeBanner, "3기 원정대 전용 베타 개방");
  assert.equal(userLinuxApi.directSiteUrl, "https://linux-beta.compazplay.com");
  assert.deepEqual(userLinuxApi.hiddenUnitKeys, ["ch2"]);

  const userSwengApi = buildRealmManifestApiPayload(userNormalized, "sweng");
  assert.equal(userSwengApi.status, "locked");
  assert.equal(userSwengApi.accessible, false);

  const userDataApi = buildRealmManifestApiPayload(userNormalized, "data");
  assert.equal(userDataApi.status, "hidden");
  assert.equal(userDataApi.accessible, false);

  // Star Sea & 7 Planets resolution in user mode:
  // - logica's sole continent `data` is hidden -> planet hidden
  // - secura's `linux` reflects class_only blocked (accessible=false) & ch2 unit hidden
  // - boolia's `sweng` reflects locked (accessible=false)
  const userPlanets = resolveAllPlanetsWithManifest(userApiPayload.manifest);
  assert.equal(userPlanets.logica.isAdminView, false);
  assert.equal(userPlanets.logica.isPlanetHidden, true);
  assert.equal(userPlanets.logica.continents.length, 0);

  const userSecura = resolvePlanetRealmsWithManifest("secura", userApiPayload.manifest);
  const linuxContinent = userSecura.continents.find((c) => c.realmKey === "linux");
  assert.equal(linuxContinent?.status, "beta");
  assert.equal(linuxContinent?.accessible, false);
  assert.equal(linuxContinent?.name, "쉘리아 집중 훈련장");
  assert.equal(linuxContinent?.units.some((u) => u.unitKey === "ch2"), false);
  assert.equal(
    linuxContinent?.units.find((u) => u.unitKey === "ch1")?.title,
    "CH 01 · 쉘 기초 (개정)",
  );

  const userBoolia = resolvePlanetRealmsWithManifest("boolia", userApiPayload.manifest);
  const swengContinent = userBoolia.continents.find((c) => c.realmKey === "sweng");
  assert.equal(swengContinent?.status, "locked");
  assert.equal(swengContinent?.accessible, false);
  assert.equal(swengContinent?.noticeBanner, "커리큘럼 개정 점검 중");

  // 3) Class member with class_only access granted gets accessible=true for linux
  const enrolledMemberRows = buildEffectiveRealmRows(
    {
      is_admin: false,
      realms: [
        {
          ...rawAdminRpc.realms[0]!,
          effective_accessible: true,
        },
      ],
      units: [],
    },
    "linux",
  );
  assert.equal(enrolledMemberRows[0]?.access_policy, "class_only");
  assert.equal(enrolledMemberRows[0]?.effective_accessible, true);
});
