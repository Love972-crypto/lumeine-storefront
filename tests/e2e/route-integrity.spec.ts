import { expect, test } from "@playwright/test";
import { collections, products } from "../../lib/catalog";
import {
  adminRoutes,
  expectedRouteCounts,
  storefrontRoutes,
} from "./route-manifest";
import {
  assertHttpResourcesHealthy,
  assertImagesHealthy,
  assertNoHorizontalOverflow,
  observeBrowserIssues,
  waitForInteractivePage,
  waitForStoreHydration,
} from "./qa-helpers";

test.describe("canonical route manifest", () => {
  test("local metadata resolves to a reachable HTTP social image", async ({ page, request }) => {
    await page.goto("/");
    const expectedImageUrl = new URL("/og.png", page.url()).toString();
    await expect(page.locator("meta[property='og:image']"))
      .toHaveAttribute("content", expectedImageUrl);
    expect(expectedImageUrl).toMatch(/^http:\/\/(?:127\.0\.0\.1|localhost):\d+\/og\.png$/u);

    const imageResponse = await request.get(expectedImageUrl);
    expect(imageResponse.status()).toBe(200);
    expect(imageResponse.headers()["content-type"]).toMatch(/^image\//u);
  });

  test("has the frozen Day 1–10 route counts and no duplicate paths", async () => {
    expect(products).toHaveLength(expectedRouteCounts.products);
    expect(collections).toHaveLength(expectedRouteCounts.collections);
    expect(storefrontRoutes).toHaveLength(expectedRouteCounts.storefront);
    expect(adminRoutes).toHaveLength(expectedRouteCounts.admin);
    expect(new Set(storefrontRoutes.map((route) => route.path)).size).toBe(
      expectedRouteCounts.storefront,
    );
  });

  for (const route of storefrontRoutes) {
    test(`${route.kind}: ${route.path}`, async ({ page, request }) => {
      const browser = observeBrowserIssues(page);
      const response = await page.goto(route.path, { waitUntil: "domcontentloaded" });

      expect(response, `No document response for ${route.path}`).not.toBeNull();
      expect(response?.status(), route.path).toBeLessThan(400);
      await waitForInteractivePage(page);
      await waitForStoreHydration(page);
      await expect(page.locator("main")).toBeVisible();
      await expect(page).toHaveTitle(/LUMEINE/iu);
      await assertNoHorizontalOverflow(page);
      await assertImagesHealthy(page, request);
      browser.assertClean();
    });
  }

  test("every rendered internal link resolves without a 4xx/5xx", async ({ page, request }) => {
    // Six source pages plus their server-rendered query variants take ~49s on a cold
    // local vinext server. Keep the probes exhaustive while giving this one matrix
    // check a measured ceiling above the global 45s interaction budget.
    test.setTimeout(75_000);
    const discovered = new Set<string>();

    for (const route of ["/", "/shop", "/story", "/help", "/cart", "/wishlist"]) {
      const response = await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(response?.status(), route).toBeLessThan(400);
      await waitForInteractivePage(page);
      await waitForStoreHydration(page);
      const storefrontOrigin = new URL(page.url()).origin;
      const links = await page.locator("a[href]").evaluateAll((anchors) =>
        anchors.map((anchor) => (anchor as HTMLAnchorElement).href),
      );
      for (const href of links) {
        const url = new URL(href);
        if (url.origin === storefrontOrigin) discovered.add(`${url.pathname}${url.search}`);
      }
    }

    const canonicalPaths = new Set(storefrontRoutes.map((route) => route.path));
    const unknownPaths = [...discovered]
      .map((href) => new URL(href, page.url()).pathname)
      .filter((path) => !canonicalPaths.has(path));
    expect([...new Set(unknownPaths)].sort()).toEqual([]);

    const queryVariants = [...discovered]
      .filter((href) => new URL(href, page.url()).search.length > 0)
      .sort();
    await assertHttpResourcesHealthy(request, queryVariants, {
      concurrency: 3,
    });
  });
});

test.describe("admin route integrity", () => {
  for (const route of adminRoutes) {
    test(`admin: ${route}`, async ({ page }) => {
      const browser = observeBrowserIssues(page);
      const response = await page.goto(`http://127.0.0.1:3001${route}`, {
        waitUntil: "domcontentloaded",
      });
      expect(response?.status(), route).toBeLessThan(400);
      await waitForInteractivePage(page);
      await expect(page.locator("main")).toBeVisible();
      await assertNoHorizontalOverflow(page);
      browser.assertClean();
    });
  }
});
