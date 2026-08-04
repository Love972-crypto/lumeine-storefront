import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { criticalStorefrontRoutes } from "./route-manifest";
import { assertMinimumTouchTargets, assertNoHorizontalOverflow } from "./qa-helpers";

test.describe("accessibility closure", () => {
  for (const route of criticalStorefrontRoutes) {
    test(`zero critical/serious axe violations: ${route}`, async ({ page }) => {
      await page.goto(route);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      const blocking = results.violations.filter(
        (violation) => violation.impact === "critical" || violation.impact === "serious",
      );
      expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([]);
    });
  }

  test("keyboard navigation exposes skip link and a visible focus indicator", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    const focused = page.locator(":focus");
    await expect(focused).toHaveText(/Skip to content/iu);
    const indicator = await focused.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        outlineStyle: style.outlineStyle,
        outlineWidth: style.outlineWidth,
        boxShadow: style.boxShadow,
      };
    });
    expect(
      indicator.outlineStyle !== "none" ||
        indicator.outlineWidth !== "0px" ||
        indicator.boxShadow !== "none",
    ).toBe(true);
  });

  test("mobile navigation traps focus and returns it to the opener", async ({ page }) => {
    await page.goto("/");
    const opener = page.getByRole("button", { name: "Open menu" });
    test.skip(!(await opener.isVisible()), "Mobile navigation is not used at this viewport");

    await opener.click();
    const dialog = page.getByRole("dialog", { name: "Navigation menu" });
    await expect(dialog).toBeVisible();
    for (let index = 0; index < 12; index += 1) {
      await page.keyboard.press("Tab");
      expect(await dialog.evaluate((node) => node.contains(document.activeElement))).toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
  });

  test("visible form controls meet 44px touch target minimum", async ({ page }) => {
    await page.goto("/shop");
    await assertMinimumTouchTargets(page, 44);
  });

  test("200% equivalent reflow has no horizontal page overflow", async ({ page }) => {
    const viewport = page.viewportSize();
    test.skip(!viewport || viewport.width < 1_280, "200% reflow is measured from a desktop layout viewport");
    if (!viewport) return;
    await page.goto("/shop");
    await page.setViewportSize({
      width: Math.floor(viewport.width / 2),
      height: viewport.height,
    });
    await assertNoHorizontalOverflow(page, 2);
  });
});
