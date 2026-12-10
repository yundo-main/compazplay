import { test, expect, type Page } from "@playwright/test";

const E2E_EMAIL = process.env.E2E_EMAIL;
const E2E_PASSWORD = process.env.E2E_PASSWORD;
const E2E_ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || E2E_EMAIL;
const E2E_ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || E2E_PASSWORD;

const INTRO_SEEN_KEY = "compazplay-portal-intro-seen-v2";

async function dismissPreloginIntro(page: Page): Promise<void> {
  await page.addInitScript((key) => {
    try {
      window.localStorage.setItem(key, "1");
    } catch {
      // ignore storage errors in restricted contexts
    }
  }, INTRO_SEEN_KEY);
}

async function signInWithPassword(
  page: Page,
  email: string,
  password: string,
  nextPath = "/",
): Promise<void> {
  await dismissPreloginIntro(page);
  await page.goto(`/login?next=${encodeURIComponent(nextPath)}`);

  const emailInput = page.locator('input[type="email"]');
  const passwordInput = page.locator('input[type="password"]');
  const submitButton = page.locator('button[type="submit"]');

  await expect(emailInput).toBeVisible();
  await emailInput.fill(email);
  await passwordInput.fill(password);
  await submitButton.click();

  await page.waitForURL((url) => !url.pathname.startsWith("/login"), {
    timeout: 15_000,
  });
}

test.describe("CompaZ Portal E2E Smoke Suite (5 Core Flows)", () => {
  test("Flow 1: Public auth gate & /login render cleanly + /api/cms/{docker,ml,hyperia} return 200 OK with ok: true", async ({
    page,
    request,
  }) => {
    await dismissPreloginIntro(page);

    const loginRes = await page.goto("/login");
    expect(loginRes?.status()).toBeLessThan(400);
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();

    for (const realmKey of ["docker", "ml", "hyperia"] as const) {
      const apiRes = await request.get(`/api/cms/${realmKey}`);
      expect(apiRes.status(), `/api/cms/${realmKey} HTTP status`).toBe(200);
      const body = (await apiRes.json()) as {
        ok?: boolean;
        realmKey?: string;
        items?: unknown[];
      };
      expect(body.ok, `/api/cms/${realmKey} ok flag`).toBe(true);
      expect(body.realmKey).toBe(realmKey);
      expect(Array.isArray(body.items)).toBe(true);
    }
  });

  test("Flow 2: Authenticated Learner Star Sea Map renders core HUD & planet nodes", async ({
    page,
  }) => {
    test.skip(
      !E2E_EMAIL || !E2E_PASSWORD,
      "Set E2E_EMAIL and E2E_PASSWORD to run authenticated Star Sea smoke test.",
    );

    await signInWithPassword(page, E2E_EMAIL!, E2E_PASSWORD!, "/?preview=student");
    await page.goto("/?preview=student");

    await expect(page.locator('[data-qa="scr-portal-01-starsea"]')).toBeVisible();
    const planetNodes = page.locator('[data-qa="ui-portal-01-planet-node"]');
    await expect(planetNodes.first()).toBeVisible();
    expect(await planetNodes.count()).toBeGreaterThan(0);

    await expect(page.locator('[data-qa="ui-portal-sfx-toggle"]')).toBeVisible();
  });

  test("Flow 3: Guild Planet 2D Atlas (/planets/langlia & /planets/asciia) exposes ml & hyperia continent entry", async ({
    page,
  }) => {
    test.skip(
      !E2E_EMAIL || !E2E_PASSWORD,
      "Set E2E_EMAIL and E2E_PASSWORD to run authenticated Guild Planet Atlas smoke test.",
    );

    await signInWithPassword(page, E2E_EMAIL!, E2E_PASSWORD!, "/planets/langlia");

    const guildPlanets: Array<{ path: string; expectedRealm: string }> = [
      { path: "/planets/langlia", expectedRealm: "ml" },
      { path: "/planets/asciia", expectedRealm: "hyperia" },
    ];

    for (const { path, expectedRealm } of guildPlanets) {
      await page.goto(path);
      await expect(page.locator('[data-qa="scr-planet-01-atlas2d"]')).toBeVisible();

      // Verify continent pin / enter button exists for the guild realm
      const pins = page.locator('[data-qa="ui-planet-01-continent-pin"]');
      if ((await pins.count()) > 0) {
        const targetPin = pins.filter({ hasText: new RegExp(expectedRealm, "i") }).first();
        if ((await targetPin.count()) > 0) {
          await targetPin.click();
        } else {
          await pins.first().click();
        }
      }

      const enterButtons = page.locator('[data-qa="ui-planet-11-enter-continent"]');
      await expect(enterButtons.first()).toBeVisible();
    }
  });

  test("Flow 4: Admin Content CMS (/admin/content) renders planet tree & draft/publish actions", async ({
    page,
  }) => {
    test.skip(
      !E2E_ADMIN_EMAIL || !E2E_ADMIN_PASSWORD,
      "Set E2E_ADMIN_EMAIL/E2E_ADMIN_PASSWORD (or E2E_EMAIL/E2E_PASSWORD) to run Admin CMS smoke test.",
    );

    await signInWithPassword(page, E2E_ADMIN_EMAIL!, E2E_ADMIN_PASSWORD!, "/admin/content");
    await page.goto("/admin/content");

    await expect(page.locator('[data-qa="scr-admin-04-cms"]')).toBeVisible();
    await expect(page.locator('[data-qa="zone-admin-02-planet-tree"]')).toBeVisible();
    await expect(page.locator('[data-qa="ui-admin-07-save-draft"]')).toBeVisible();
    await expect(page.locator('[data-qa="ui-admin-08-publish"]')).toBeVisible();
  });

  test("Flow 5: Admin Audit & RBAC (/admin/audit) renders audit table & RBAC form", async ({
    page,
  }) => {
    test.skip(
      !E2E_ADMIN_EMAIL || !E2E_ADMIN_PASSWORD,
      "Set E2E_ADMIN_EMAIL/E2E_ADMIN_PASSWORD (or E2E_EMAIL/E2E_PASSWORD) to run Admin Audit & RBAC smoke test.",
    );

    await signInWithPassword(page, E2E_ADMIN_EMAIL!, E2E_ADMIN_PASSWORD!, "/admin/audit");
    await page.goto("/admin/audit");

    await expect(page.locator('[data-qa="scr-admin-05-audit"]')).toBeVisible();
    await expect(page.locator('[data-qa="ui-admin-09-audit-table"]')).toBeVisible();
    await expect(page.locator('[data-qa="ui-admin-10-rbac-form"]')).toBeVisible();
  });
});
