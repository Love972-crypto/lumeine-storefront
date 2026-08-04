import { expect, test } from "@playwright/test";
import {
  assertNoHorizontalOverflow,
  observeBrowserIssues,
  waitForInteractivePage,
  waitForStoreHydration,
} from "./qa-helpers";

const criticalRoutes = ["/", "/shop", "/collections/dresses", "/wishlist", "/cart", "/checkout"];

async function visibleWishlistLink(page: import("@playwright/test").Page) {
  const desktopLink = page.getByRole("link", { name: "Wishlist" }).first();
  if (await desktopLink.isVisible()) return desktopLink;

  await page.getByRole("button", { name: "Open menu" }).click();
  const navigation = page.getByRole("dialog", { name: "Navigation menu" });
  await expect(navigation).toBeVisible();
  return navigation.getByRole("link", { name: "Wishlist" });
}

test.describe("declared viewport smoke matrix", () => {
  for (const route of criticalRoutes) {
    test(`${route} reflows without clipped page chrome`, async ({ page }) => {
      await page.goto(route);
      await waitForInteractivePage(page);
      await expect(page.locator("main")).toBeVisible();
      await assertNoHorizontalOverflow(page);

      const viewport = page.viewportSize();
      expect(viewport?.width).toBeGreaterThanOrEqual(320);
      await expect(page.getByRole("link", { name: "LUMEINE home" })).toBeVisible();
      await expect(page.getByRole("link", { name: /Bag with/iu })).toBeVisible();
    });
  }

  test("back/forward journey preserves state and Chrome/Edge prove native BFCache", async ({
    page,
  }) => {
    const nativeBfcacheProject = /^(?:chrome|edge)-/u.test(test.info().project.name);
    if (!nativeBfcacheProject) {
      test.info().annotations.push({
        type: "native-bfcache-boundary",
        description:
          "This automation project proves history-state fallback; native persisted restoration is system Chrome/Edge-proven and physical Safari remains manual.",
      });
    }
    await page.addInitScript(() => {
      const events: Array<{ persisted: boolean; pathname: string }> = [];
      Reflect.set(globalThis, "__lumeinePageShowEvents", events);
      window.addEventListener("pageshow", (event) => {
        events.push({ persisted: event.persisted, pathname: window.location.pathname });
      });
    });
    await page.goto("/shop");
    await waitForStoreHydration(page);
    const save = page.getByRole("button", { name: /^Save /u }).first();
    await expect(save).toBeEnabled();
    await save.click();
    await page.goto("/wishlist");
    await waitForStoreHydration(page);
    // A BFCache restore has no new `load` event; wait for navigation commit.
    await page.goBack({ waitUntil: "commit" });
    await waitForStoreHydration(page);
    const restorationSnapshot = () => page.evaluate(() => {
      const events = Reflect.get(globalThis, "__lumeinePageShowEvents") as
        | Array<{ persisted: boolean; pathname: string }>
        | undefined;
      const navigation = performance.getEntriesByType("navigation").at(-1);
      return {
        event: events?.at(-1),
        notRestoredReasons: navigation ? Reflect.get(navigation, "notRestoredReasons") : null,
      };
    });
    await expect.poll(restorationSnapshot).toMatchObject({
      event: {
        pathname: "/shop",
        ...(nativeBfcacheProject ? { persisted: true } : {}),
      },
    });
    await expect(page.getByRole("button", { name: /^Remove .* from wishlist$/u }).first())
      .toHaveAttribute("aria-pressed", "true");
    await page.goForward({ waitUntil: "commit" });
    await waitForStoreHydration(page);
    await expect(page).toHaveURL(/\/wishlist$/u);
    await expect.poll(restorationSnapshot).toMatchObject({
      event: {
        pathname: "/wishlist",
        ...(nativeBfcacheProject ? { persisted: true } : {}),
      },
    });
    await expect(page.getByRole("button", { name: /^Remove .* from wishlist$/u }).first())
      .toBeVisible();
  });

  test("actual Link back/forward journey preserves Wishlist state", async ({ page }) => {
    await page.goto("/shop");
    await waitForStoreHydration(page);
    const save = page.getByRole("button", { name: /^Save /u }).first();
    await expect(save).toBeEnabled();
    await save.click();

    const wishlistLink = await visibleWishlistLink(page);
    await Promise.all([
      page.waitForURL(/\/wishlist$/u, { timeout: 20_000 }),
      wishlistLink.click(),
    ]);
    await waitForStoreHydration(page);
    await expect(page.getByRole("button", { name: /^Remove .* from wishlist$/u }).first())
      .toBeVisible();

    await Promise.all([
      page.waitForURL(/\/shop$/u),
      page.evaluate(() => window.history.back()),
    ]);
    await waitForStoreHydration(page);
    await expect(page.getByRole("button", { name: /^Remove .* from wishlist$/u }).first())
      .toHaveAttribute("aria-pressed", "true");

    await Promise.all([
      page.waitForURL(/\/wishlist$/u),
      page.evaluate(() => window.history.forward()),
    ]);
    await waitForStoreHydration(page);
    await expect(page.getByRole("button", { name: /^Remove .* from wishlist$/u }).first())
      .toBeVisible();
  });

  test("already-hydrated offline navigation stays safe and announces recovery", async ({
    page,
    context,
  }) => {
    const browser = observeBrowserIssues(page);
    await page.goto("/shop");
    await waitForStoreHydration(page);
    await page.waitForLoadState("networkidle");
    const visibleLeadImage = page.locator("main img:visible").first();
    await expect(visibleLeadImage).toBeVisible();
    await expect.poll(() => visibleLeadImage.evaluate((node) => {
      const image = node as HTMLImageElement;
      return image.complete && image.naturalWidth > 0;
    })).toBe(true);
    const wishlistLink = await visibleWishlistLink(page);
    const navigationDialog = page.getByRole("dialog", { name: "Navigation menu" });
    const mobileMenuWasOpen = await navigationDialog.isVisible();
    await context.setOffline(true);
    try {
      await wishlistLink.focus();
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(/\/shop$/u);
      if (mobileMenuWasOpen) await expect(navigationDialog).toBeHidden();
      await expect(page.locator(".offline-navigation-notice")).toContainText(
        "reconnect before opening another page",
      );
      await expect(page.locator("main")).toBeVisible();
      browser.assertClean();
    } finally {
      await context.setOffline(false);
    }
  });
});
