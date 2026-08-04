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

  test("back/forward cache journey preserves wishlist state", async ({ page }) => {
    await page.goto("/shop");
    await waitForStoreHydration(page);
    const save = page.getByRole("button", { name: /^Save /u }).first();
    await expect(save).toBeEnabled();
    await save.click();
    const wishlistLink = await visibleWishlistLink(page);
    await wishlistLink.click();
    await expect(page).toHaveURL(/\/wishlist$/u);
    await page.goBack();
    await waitForStoreHydration(page);
    await expect(page.getByRole("button", { name: /^Remove .* from wishlist$/u }).first())
      .toHaveAttribute("aria-pressed", "true");
  });

  test("already-hydrated offline navigation stays safe and announces recovery", async ({
    page,
    context,
  }) => {
    const browser = observeBrowserIssues(page);
    await page.goto("/shop");
    await waitForStoreHydration(page);
    await page.locator("img").evaluateAll((nodes) => {
      nodes.forEach((node) => {
        (node as HTMLImageElement).loading = "eager";
      });
    });
    await expect.poll(() => page.locator("img").evaluateAll((nodes) =>
      nodes.every((node) => {
        const image = node as HTMLImageElement;
        return image.complete && image.naturalWidth > 0;
      }),
    )).toBe(true);
    await page.waitForLoadState("networkidle");
    const wishlistLink = await visibleWishlistLink(page);
    await context.setOffline(true);
    try {
      await wishlistLink.click();
      await expect(page).toHaveURL(/\/shop$/u);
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
