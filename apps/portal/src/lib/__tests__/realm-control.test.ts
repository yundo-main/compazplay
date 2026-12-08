import test from "node:test";
import assert from "node:assert/strict";
import {
  CONTROLLED_REALMS,
  DEFAULT_REALM_UNITS,
  resolveNearfieldContent,
  type EffectiveRealmManifest,
} from "../realm-control.ts";

test("CONTROLLED_REALMS includes nearfield, shelter, and all 16 world realms", () => {
  assert.equal(CONTROLLED_REALMS.length, 18);
  assert.ok(CONTROLLED_REALMS.some((r) => r.realmKey === "nearfield"));
  assert.ok(CONTROLLED_REALMS.some((r) => r.realmKey === "network"));
  assert.ok(CONTROLLED_REALMS.some((r) => r.realmKey === "linux"));
  assert.ok(CONTROLLED_REALMS.some((r) => r.realmKey === "sweng"));
  assert.ok(CONTROLLED_REALMS.some((r) => r.realmKey === "data"));
});

test("DEFAULT_REALM_UNITS provides chapters and missions for nearfield, linux, sweng, and data", () => {
  assert.equal(DEFAULT_REALM_UNITS.nearfield.length, 8);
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
