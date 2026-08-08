import { expect, test, type Page } from "@playwright/test";
import { products } from "../../lib/catalog";
import { filterCatalog } from "../../lib/catalog-filter";
import {
  assertNoHorizontalOverflow,
  observeBrowserIssues,
  waitForStoreHydration,
} from "./qa-helpers";

const noor = products.find((product) => product.id === "lum-001")!;
const naira = products.find((product) => product.id === "lum-009")!;
const apiUrl = process.env.PLAYWRIGHT_API_URL ?? "http://127.0.0.1:4000";
const inr = (value: number) => new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
}).format(value);

type CartSnapshot = {
  itemCount: number;
  subtotalPaise: number;
  items: Array<{ productSlug: string; size: string; quantity: number }>;
};

async function apiCart(page: Page): Promise<CartSnapshot> {
  return page.evaluate(async (configuredApiUrl) => {
    const response = await fetch(
      `${configuredApiUrl}/v1/cart`,
      { credentials: "include", cache: "no-store" },
    );
    if (!response.ok) throw new Error(`Cart API returned ${response.status}`);
    return (await response.json()).data;
  }, apiUrl);
}

async function addFromShop(
  page: Page,
  product: (typeof products)[number],
  size = "S",
): Promise<void> {
  await page.goto("/shop");
  await waitForStoreHydration(page);
  await page.getByRole("button", { name: `Quick add ${product.name} to Bag` }).click();
  const chooser = page.getByRole("group", {
    name: `Choose a colour and size for ${product.name}`,
  });
  const colourName = product.colors[0].name;
  await chooser.getByRole("button", { name: colourName, exact: true }).click();
  await chooser.getByRole("button", { name: size, exact: true }).click();
  await chooser.getByRole("button", { name: `Add ${colourName}, size ${size}`, exact: true }).click();
  await expect.poll(async () => (await apiCart(page)).itemCount).toBeGreaterThan(0);
}

test.describe("API-backed storefront commerce", () => {
  test("wishlist survives reload and is rendered on its dedicated page", async ({ page }) => {
    const browser = observeBrowserIssues(page);
    await page.goto("/shop");
    await waitForStoreHydration(page);
    const save = page.getByRole("button", { name: `Save ${noor.name}` });
    await save.click();
    await expect(page.getByRole("button", { name: `Remove ${noor.name} from wishlist` }))
      .toHaveAttribute("aria-pressed", "true");
    await expect.poll(() => page.evaluate(() => localStorage.getItem("lumeine:wishlist:v1")))
      .toBeNull();

    await page.reload();
    await waitForStoreHydration(page);
    await expect(page.getByRole("button", { name: `Remove ${noor.name} from wishlist` }))
      .toHaveAttribute("aria-pressed", "true");
    await page.goto("/wishlist");
    await waitForStoreHydration(page);
    await expect(page.getByRole("listitem", { name: noor.name })).toBeVisible();
    browser.assertClean();
  });

  test("quick add requires size, merges duplicate lines, and Bag edits persist", async ({ page }) => {
    const browser = observeBrowserIssues(page);
    await page.goto("/shop");
    await waitForStoreHydration(page);
    await page.getByRole("button", { name: `Quick add ${noor.name} to Bag` }).click();
    const chooser = page.getByRole("group", {
      name: `Choose a colour and size for ${noor.name}`,
    });
    const noorColour = noor.colors[0].name;
    await expect(
      chooser.getByRole("button", { name: "Choose an available size", exact: true }),
    ).toBeDisabled();
    await chooser.getByRole("button", { name: noorColour, exact: true }).click();
    await chooser.getByRole("button", { name: "S", exact: true }).click();
    await chooser.getByRole("button", {
      name: `Add ${noorColour}, size S`,
      exact: true,
    }).click();
    await expect.poll(async () => (await apiCart(page)).items).toMatchObject([
      { productSlug: noor.slug, size: "S", quantity: 1 },
    ]);

    await addFromShop(page, noor, "S");
    await expect.poll(async () => (await apiCart(page)).items).toMatchObject([
      { productSlug: noor.slug, size: "S", quantity: 2 },
    ]);

    await page.goto("/cart");
    await waitForStoreHydration(page);
    await expect(page.getByRole("heading", { name: "2 pieces" })).toBeVisible();
    await page.getByLabel(`Size for ${noor.name}`).selectOption("M");
    await expect.poll(async () => (await apiCart(page)).items).toMatchObject([
      { productSlug: noor.slug, size: "M", quantity: 2 },
    ]);
    await page.reload();
    await waitForStoreHydration(page);
    await expect(page.getByRole("heading", { name: "2 pieces" })).toBeVisible();
    await assertNoHorizontalOverflow(page);
    browser.assertClean();
  });

  test("shipping boundary is ₹149 below ₹2,999 and free at or above it", async ({ page }) => {
    await addFromShop(page, naira, "S");
    await page.goto("/cart");
    await waitForStoreHydration(page);
    const summary = page.locator(".cart-summary");
    await expect(summary.locator(".summary-total dd")).toHaveText(inr(2_639));
    await expect(summary.locator("dl > div").filter({ hasText: "Delivery" }).locator("dd"))
      .toHaveText(inr(149));

    await page.getByRole("button", { name: `Increase ${naira.name} quantity` }).click();
    await expect(summary.locator("dl > div").filter({ hasText: "Delivery" }).locator("dd"))
      .toHaveText("Complimentary");
    await expect(summary.locator(".summary-total dd")).toHaveText(inr(4_980));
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

  test("checkout validates details, stores only a safe order reference, and clears COD Bag", async ({ page }) => {
    const browser = observeBrowserIssues(page);
    await addFromShop(page, noor, "S");
    await page.goto("/checkout");
    await waitForStoreHydration(page);
    await expect(page.locator("input[type='text'][name*='card' i], input[name*='upi' i]"))
      .toHaveCount(0);

    await page.getByRole("button", { name: "Review server total" }).click();
    await expect(page.locator("form :invalid")).not.toHaveCount(0);
    await expect(page).toHaveURL(/\/checkout$/u);

    await page.getByLabel("Email address").fill("proof@example.test");
    await page.getByLabel("First name").fill("Lumière");
    await page.getByLabel("Last name").fill("Proof");
    await page.getByLabel("Phone number").fill("9876543210");
    await page.getByLabel("Street address").fill("21 Atelier Road");
    await page.getByLabel("City").fill("Chandigarh");
    await page.getByLabel("State").fill("Chandigarh");
    await page.getByLabel("PIN code").fill("160017");
    await page.getByRole("checkbox", { name: /local technical test order/iu }).check();
    await page.getByRole("button", { name: "Review server total" }).click();
    await expect(page.getByRole("button", { name: "Confirm reviewed order" })).toBeVisible();
    await page.getByRole("button", { name: "Confirm reviewed order" }).click();

    await expect(page).toHaveURL(/\/order\/success\?order=LM-\d{4}-\d{6,12}$/u);
    const stored = await page.evaluate(() => ({
      order: sessionStorage.getItem("lumeine:order:v1"),
      cart: localStorage.getItem("lumeine:cart:v1"),
    }));
    expect(JSON.parse(stored.order ?? "null")).toMatchObject({
      itemCount: 1,
      totalPaise: 899_000,
      paymentMethod: "cod",
      orderStatus: "confirmed",
    });
    expect(stored.cart).toBeNull();
    expect((await apiCart(page)).items).toEqual([]);
    expect(stored.order).not.toContain("proof@example.test");
    expect(stored.order).not.toContain("21 Atelier Road");
    browser.assertClean();
  });
});
