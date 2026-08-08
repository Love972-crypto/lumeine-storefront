import { expect, test, type Locator } from "@playwright/test";
import {
  assertNoHorizontalOverflow,
  observeBrowserIssues,
  waitForInteractivePage,
  waitForStoreHydration,
} from "./qa-helpers";

async function activate(control: Locator, hasTouch: boolean) {
  if (hasTouch) await control.tap();
  else await control.click();
}

test.describe("world-class commerce experience", () => {
  test("sitemap reflects the published API catalogue without indexing utility journeys", async ({ page }) => {
    const response = await page.request.get("/sitemap.xml");
    const xml = await response.text();
    expect(response.ok(), xml).toBeTruthy();
    expect(response.headers()["x-lumiere-sitemap-source"]).toBe("api");
    expect(xml).toContain("/product/noor-zari-straight-suit");
    expect(xml).toContain("/collections/suit-sets");
    for (const path of ["/search", "/wishlist", "/cart", "/checkout", "/order/success"]) {
      expect(xml).not.toContain(`<loc>${new URL(path, response.url()).toString()}</loc>`);
    }
  });

  test("predictive search is fast, accessible, and visually bounded", async ({ page }) => {
    const browser = observeBrowserIssues(page);
    await page.goto("/search");
    await waitForInteractivePage(page);
    await waitForStoreHydration(page);

    const search = page.getByRole("combobox", { name: "Search the LUMIÈRE wardrobe" });
    await search.fill("saree");
    await expect(search).toHaveAttribute("aria-expanded", "true");
    const suggestions = page.getByRole("listbox", { name: "Search suggestions" });
    await expect(suggestions).toBeVisible();
    await expect(suggestions.getByRole("option")).toHaveCount(5);
    await expect(suggestions.getByText("Sitara Champagne Tissue Saree")).toBeVisible();
    await expect.poll(() => page.locator(".catalogue-search-hero").evaluate(
      (element) => getComputedStyle(element).overflowY,
    )).toBe("visible");
    await suggestions.getByRole("option").last().scrollIntoViewIfNeeded();
    await expect(suggestions.getByRole("option").last()).toBeVisible();
    await search.fill("wine saree");
    await expect(suggestions.getByText("Nysa Wine Satin Saree")).toBeVisible();
    await search.press("ArrowDown");
    await expect(search).toHaveAttribute("aria-activedescendant", /.+-0$/u);
    await search.press("Escape");
    await expect(search).toHaveValue("wine saree");
    await expect(search).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByRole("listbox", { name: "Search suggestions" })).toHaveCount(0);
    await assertNoHorizontalOverflow(page);
    browser.assertClean();
  });

  test("Quick Add exposes live combination availability and preserves the exact selection", async ({ page }, testInfo) => {
    test.setTimeout(75_000);
    const browser = observeBrowserIssues(page);
    await page.route("**/v1/products/noor-zari-straight-suit", async (route) => {
      const response = await route.fetch();
      const payload = await response.json() as {
        data: {
          variants: Array<{
            size: string;
            colour: { name: string };
            availability: { inStock: boolean; availableQuantity?: number };
          }>;
        };
      };
      const unavailable = payload.data.variants.find(
        (variant) => variant.colour.name === "Wine" && variant.size === "XS",
      );
      if (unavailable) {
        unavailable.availability.inStock = false;
        unavailable.availability.availableQuantity = 0;
      }
      await route.fulfill({ response, json: payload });
    });

    await page.goto("/shop?q=noor");
    await waitForStoreHydration(page);
    const hasTouch = Boolean(testInfo.project.use.hasTouch);
    const trigger = page.getByRole("button", { name: "Quick add Noor Zari Straight Suit to Bag" });
    await activate(trigger, hasTouch);

    const panel = page.getByRole("group", {
      name: "Choose a colour and size for Noor Zari Straight Suit",
    });
    await expect(panel).toBeVisible();
    const wine = panel.getByRole("button", { name: "Wine", exact: true });
    await expect(wine).toBeEnabled();
    await activate(wine, hasTouch);
    await expect(
      panel.getByRole("button", { name: "XS unavailable in selected colour" }),
    ).toBeDisabled();

    await activate(panel.getByRole("button", { name: "S", exact: true }), hasTouch);
    const add = panel.getByRole("button", { name: "Add Wine, size S" });
    await expect(add).toBeEnabled();
    await activate(add, hasTouch);
    await expect(panel.getByText("Added to Bag")).toBeVisible();

    await page.goto("/cart");
    await waitForStoreHydration(page);
    await expect(page.locator(".cart-line-colour")).toContainText("Wine");
    await expect(page.locator(".cart-line-size select")).toHaveValue("S");
    await assertNoHorizontalOverflow(page);
    browser.assertClean();
  });

  test("an intentional catalogue route prioritizes products and reveals progressively", async ({ page }) => {
    const browser = observeBrowserIssues(page);
    await page.goto("/shop?sort=newest");
    await waitForStoreHydration(page);

    await expect(page.getByRole("heading", { name: "Your selection, without the detour." })).toBeVisible();
    await expect(page.locator(".catalogue-cinematic-reveal")).toHaveCount(0);
    await expect(page.locator(".product-card")).toHaveCount(16);
    const revealButton = page.getByRole("button", { name: "Reveal the next 16 pieces" });
    await revealButton.focus();
    await revealButton.press("Enter");
    await expect(page.locator(".product-card")).toHaveCount(32);
    await expect(page.getByText("32 of 48 pieces revealed")).toBeVisible();
    await assertNoHorizontalOverflow(page);
    browser.assertClean();
  });

  test("product confidence, detail crop, zoom, delivery, and merchant data work together", async ({ page }, testInfo) => {
    test.setTimeout(60_000);
    const browser = observeBrowserIssues(page);
    await page.goto("/product/noor-zari-straight-suit");
    await waitForStoreHydration(page);

    const views = page.getByLabel("Product views");
    await expect(views.getByRole("button")).toHaveCount(3);
    await expect(page.locator(".product-gallery")).toHaveClass(/is-site-visible/u);
    await page.waitForTimeout(1_000);
    const hasTouch = Boolean(testInfo.project.use.hasTouch);
    await activate(views.getByRole("button", { name: "Show Garment detail" }), hasTouch);
    await expect(page.locator(".product-main-model")).toHaveClass(/product-main-model--detail/u);

    const expandButton = page.getByRole("button", {
      name: "Open a larger view of Noor Zari Straight Suit",
    });
    await expandButton.focus();
    await activate(expandButton, hasTouch);
    const dialog = page.getByRole("dialog", { name: "Noor Zari Straight Suit, enlarged view" });
    await expect(dialog).toBeVisible();
    await activate(dialog.getByRole("button", { name: "Close enlarged view" }), hasTouch);
    await expect(dialog).not.toBeVisible();
    await expect(expandButton).toBeFocused();

    const delivery = page.locator(".delivery-estimator");
    await delivery.getByRole("textbox", { name: "Delivery PIN code" }).fill("110001");
    const deliveryButton = delivery.getByRole("button", { name: "Check", exact: true });
    await deliveryButton.evaluate((element) => element.scrollIntoView({ block: "center" }));
    await page.waitForTimeout(250);
    await activate(deliveryButton, hasTouch);
    await expect(delivery.getByRole("status")).toContainText("Estimated local delivery window");

    const confidence = page.getByRole("heading", { name: "Know the line before it arrives." });
    await confidence.scrollIntoViewIfNeeded();
    await expect(confidence).toBeVisible();

    const structuredData = await page.locator('script[type="application/ld+json"]').allTextContents();
    const productData = structuredData
      .map((value) => JSON.parse(value) as { "@type"?: string; offers?: unknown })
      .find((value) => value["@type"] === "Product");
    expect(productData).toBeTruthy();
    expect(productData?.offers).toBeUndefined();
    await assertNoHorizontalOverflow(page);
    browser.assertClean();
  });
});
