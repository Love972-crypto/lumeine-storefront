import { expect, test } from "@playwright/test";
import { products } from "../../lib/catalog";
import { filterCatalog } from "../../lib/catalog-filter";
import {
  assertNoHorizontalOverflow,
  clearPrototypeState,
  observeBrowserIssues,
  setPrototypeState,
  waitForStoreHydration,
} from "./qa-helpers";

const noor = products.find((product) => product.id === "lum-001")!;
const naira = products.find((product) => product.id === "lum-009")!;

test.describe("device-local storefront commerce", () => {
  test.beforeEach(async ({ page }) => {
    await clearPrototypeState(page);
  });

  test("wishlist survives reload and is rendered on its dedicated page", async ({ page }) => {
    const browser = observeBrowserIssues(page);
    await page.goto("/shop");
    await waitForStoreHydration(page);
    const save = page.getByRole("button", { name: `Save ${noor.name}` });
    await save.click();
    await expect(page.getByRole("button", { name: `Remove ${noor.name} from wishlist` }))
      .toHaveAttribute("aria-pressed", "true");
    await expect.poll(() => page.evaluate(() => localStorage.getItem("lumeine:wishlist:v1")))
      .toContain(noor.id);

    await page.reload();
    await expect(page.getByRole("button", { name: `Remove ${noor.name} from wishlist` }))
      .toHaveAttribute("aria-pressed", "true");
    await page.goto("/wishlist");
    await expect(page.getByTestId(`product-card-${noor.id}`)).toBeVisible();
    browser.assertClean();
  });

  test("quick add requires size, merges duplicate lines, and Bag edits persist", async ({ page }) => {
    const browser = observeBrowserIssues(page);
    await page.goto("/shop");
    await waitForStoreHydration(page);
    await page.getByRole("button", { name: `Quick add ${noor.name} to Bag` }).click();
    const chooser = page.getByRole("group", { name: `Choose a size for ${noor.name}` });
    await expect(chooser.getByRole("button", { name: "Choose a size" })).toBeDisabled();
    await chooser.getByRole("button", { name: "S", exact: true }).click();
    await chooser.getByRole("button", { name: "Add size S" }).click();
    await expect.poll(() => page.evaluate(() => localStorage.getItem("lumeine:cart:v1")))
      .toContain(noor.id);

    await page.goto("/cart");
    await expect(page.getByRole("heading", { name: "1 piece" })).toBeVisible();
    await page.getByRole("button", { name: `Increase ${noor.name} quantity` }).click();
    await expect(page.getByRole("heading", { name: "2 pieces" })).toBeVisible();
    await page.getByLabel(`Size for ${noor.name}`).selectOption("M");
    await expect.poll(async () => JSON.parse(
      (await page.evaluate(() => localStorage.getItem("lumeine:cart:v1"))) ?? "[]",
    )).toMatchObject([{ productId: noor.id, size: "M", quantity: 2 }]);
    await assertNoHorizontalOverflow(page);
    browser.assertClean();
  });

  test("shipping boundary is ₹149 below ₹2,999 and free at or above it", async ({ page }) => {
    await setPrototypeState(page, {
      cart: [{ productId: naira.id, colorId: naira.colors[0].id, size: "S", quantity: 1 }],
    });
    await page.goto("/cart");
    await waitForStoreHydration(page);
    const summary = page.locator(".cart-summary");
    await expect(summary.locator(".summary-total dd")).toHaveText("₹2,639");
    await expect(summary.locator("dl > div").filter({ hasText: "Delivery" }).locator("dd"))
      .toHaveText("₹149");

    await page.getByRole("button", { name: `Increase ${naira.name} quantity` }).click();
    await expect(summary.locator("dl > div").filter({ hasText: "Delivery" }).locator("dd"))
      .toHaveText("Complimentary");
    await expect(summary.locator(".summary-total dd")).toHaveText("₹4,980");
  });

  test("search and filters create deterministic catalogue URLs and results", async ({ page }) => {
    const browser = observeBrowserIssues(page);
    await page.goto("/search");
    await page.locator("input[name='q']").fill("saree");
    await page.locator("select[name='category']").selectOption("sarees");
    await page.locator("select[name='size']").selectOption("S");
    await page.getByRole("button", { name: /Apply selection/iu }).click();
    await expect(page).toHaveURL(/\/search\?.*q=saree/iu);
    await expect(page).toHaveURL(/category=sarees/iu);
    const expectedMatches = filterCatalog(
      { q: "saree", category: "sarees", size: "S" },
      products,
    );
    await expect(page.locator("[data-testid^='product-card-']"))
      .toHaveCount(expectedMatches.length);
    await expect(page.getByRole("heading", { name: `${expectedMatches.length} considered matches` }))
      .toBeVisible();
    browser.assertClean();
  });

  test("checkout validates details, stores only demo order data, and clears Bag", async ({ page }) => {
    const browser = observeBrowserIssues(page);
    await setPrototypeState(page, {
      cart: [{ productId: noor.id, colorId: noor.colors[0].id, size: "S", quantity: 1 }],
    });
    await page.goto("/checkout");
    await waitForStoreHydration(page);
    await expect(page.locator("input[type='text'][name*='card' i], input[name*='upi' i]"))
      .toHaveCount(0);

    await page.getByRole("button", { name: "Place demo order" }).click();
    await expect(page.locator("form :invalid")).not.toHaveCount(0);
    await expect(page).toHaveURL(/\/checkout$/u);

    await page.getByLabel("Email address").fill("proof@example.test");
    await page.getByLabel("First name").fill("Lumeine");
    await page.getByLabel("Last name").fill("Proof");
    await page.getByLabel("Phone number").fill("9876543210");
    await page.getByLabel("Street address").fill("21 Atelier Road");
    await page.getByLabel("City").fill("Chandigarh");
    await page.getByLabel("State").fill("Chandigarh");
    await page.getByLabel("PIN code").fill("160017");
    await page.getByRole("button", { name: "Place demo order" }).click();

    await expect(page).toHaveURL(/\/order\/success$/u);
    const stored = await page.evaluate(() => ({
      order: sessionStorage.getItem("lumeine:order:v1"),
      cart: localStorage.getItem("lumeine:cart:v1"),
    }));
    expect(JSON.parse(stored.order ?? "null")).toMatchObject({ itemCount: 1, total: 8990 });
    expect(JSON.parse(stored.cart ?? "null")).toEqual([]);
    expect(stored.order).not.toContain("proof@example.test");
    expect(stored.order).not.toContain("21 Atelier Road");
    browser.assertClean();
  });
});
