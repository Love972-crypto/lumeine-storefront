import { expect, test } from "@playwright/test";
import { assertNoHorizontalOverflow, observeBrowserIssues } from "./qa-helpers";

async function scrollWithin(page: import("@playwright/test").Page, selector: string, progress: number) {
  await page.locator(selector).evaluate((node, ratio) => {
    const element = node as HTMLElement;
    const distance = Math.max(1, element.offsetHeight - window.innerHeight);
    window.scrollTo({ top: element.offsetTop + distance * Number(ratio), behavior: "instant" });
  }, progress);
  await page.waitForTimeout(550);
}

test.describe("homepage cinematic choreography", () => {
  test("Thread 01→05 reaches the complete-garment reveal while scrolling", async ({
    page,
  }, testInfo) => {
    const browser = observeBrowserIssues(page);
    await page.goto("/");
    const film = page.locator(".thread-film");
    await expect(film).toBeVisible();
    await expect(film.locator("[data-film-frame]")).toHaveCount(5);
    await expect(film.locator("[data-film-index]")).toHaveCount(5);

    if (testInfo.project.use.contextOptions?.reducedMotion === "reduce") {
      await expect(film.locator("[data-film-frame='reveal']")).toBeVisible();
      await expect(film.locator("[data-film-copy='become']")).toBeVisible();
    } else {
      await expect(film).toHaveAttribute("data-motion-ready", "true");
      const visibleFrames: string[] = [];
      for (const progress of [0, 0.2, 0.4, 0.6, 0.84, 1]) {
        await scrollWithin(page, ".thread-film", progress);
        visibleFrames.push(await film.locator("[data-film-frame]").evaluateAll((nodes) => {
          const ranked = nodes.map((node) => ({
            key: node.getAttribute("data-film-frame") ?? "unknown",
            opacity: Number.parseFloat(getComputedStyle(node).opacity || "1"),
          })).sort((left, right) => right.opacity - left.opacity);
          return ranked[0]?.key ?? "unknown";
        }));
      }
      expect(visibleFrames[0]).toBe("thread");
      expect(visibleFrames.at(-1)).toBe("reveal");
      expect(new Set(visibleFrames).size).toBeGreaterThanOrEqual(4);
    }

    await assertNoHorizontalOverflow(page);
    browser.assertClean();
  });

  test("Fashion Stage 01→06 responds to scroll and keyboard controls", async ({ page }, testInfo) => {
    const browser = observeBrowserIssues(page);
    await page.goto("/");
    const stage = page.locator("[data-fashion-stage]");
    await stage.scrollIntoViewIfNeeded();
    await expect(stage).toBeVisible();
    await expect(stage.locator("[data-fashion-stage-orbit-item]")).toHaveCount(6);

    if (testInfo.project.use.contextOptions?.reducedMotion !== "reduce") {
      await expect(stage).toHaveAttribute("data-motion-ready", "true");
      await scrollWithin(page, "[data-fashion-stage]", 0);
      await expect(stage).toHaveAttribute("data-active-index", "0");
      await scrollWithin(page, "[data-fashion-stage]", 1);
      await expect(stage).toHaveAttribute("data-active-index", "5");
    } else {
      await expect(stage).toHaveAttribute("data-reduced-motion", "true");
      await expect(stage.locator("[data-fashion-stage-model-image]")).toBeVisible();
    }

    await stage.focus();
    const before = Number(await stage.getAttribute("data-active-index"));
    await page.keyboard.press("ArrowRight");
    await expect(stage).toHaveAttribute("data-active-index", String((before + 1) % 6));
    browser.assertClean();
  });

  test("cinematic skip link lands beyond the pinned stage", async ({ page }) => {
    await page.goto("/");
    const skip = page.getByRole("link", { name: "Skip cinematic showcase" });
    await skip.scrollIntoViewIfNeeded();
    await skip.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#fashion-stage-end$/u);
  });
});
