import { expect, test } from "@playwright/test";
import {
  assertNoHorizontalOverflow,
  observeBrowserIssues,
  waitForStoreHydration,
} from "./qa-helpers";

async function scrollWithin(page: import("@playwright/test").Page, selector: string, progress: number) {
  const target = await page.locator(selector).evaluate((node, ratio) => {
    const element = node as HTMLElement;
    const sticky = element.querySelector<HTMLElement>(
      ".thread-film-sticky, .fashion-stage-sticky",
    );
    const sectionTop = element.getBoundingClientRect().top + window.scrollY;
    const distance = Math.max(
      1,
      element.offsetHeight - (sticky?.offsetHeight ?? window.innerHeight),
    );
    const requestedScroll = sectionTop + distance * Number(ratio);
    const maxScroll = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight,
    );
    const nextScroll = Math.min(maxScroll, Math.max(0, requestedScroll));

    // WebKit applies the document's smooth-scroll rule even to some
    // programmatic "instant" calls. Disable it for the test step so each GSAP
    // checkpoint receives the same deterministic native scroll position.
    document.documentElement.style.scrollBehavior = "auto";
    document.body.style.scrollBehavior = "auto";
    window.scrollTo(0, nextScroll);
    return nextScroll;
  }, progress);
  await expect
    .poll(
      () => page.evaluate((expected) => Math.abs(window.scrollY - expected), target),
      { timeout: 5_000 },
    )
    .toBeLessThanOrEqual(1);
  await page.waitForTimeout(600);
}

async function dominantThreadFrame(page: import("@playwright/test").Page) {
  return page.locator(".thread-film [data-film-frame]").evaluateAll((nodes) => {
    const ranked = nodes
      .map((node) => ({
        key: node.getAttribute("data-film-frame") ?? "unknown",
        opacity: Number.parseFloat(getComputedStyle(node).opacity || "1"),
      }))
      .sort((left, right) => right.opacity - left.opacity);
    return ranked[0]?.key ?? "unknown";
  });
}

test.describe("homepage cinematic choreography", () => {
  test("Thread 01→05 reaches the complete-garment reveal while scrolling", async ({
    page,
  }, testInfo) => {
    const browser = observeBrowserIssues(page);
    await page.goto("/");
    await waitForStoreHydration(page);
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
        visibleFrames.push(await dominantThreadFrame(page));
      }
      await expect
        .poll(() => dominantThreadFrame(page), { timeout: 5_000 })
        .toBe("reveal");
      visibleFrames[visibleFrames.length - 1] = await dominantThreadFrame(page);
      expect(visibleFrames[0]).toBe("thread");
      expect(visibleFrames.at(-1)).toBe("reveal");
      expect(new Set(visibleFrames).size).toBeGreaterThanOrEqual(4);
    }

    await assertNoHorizontalOverflow(page);

    await page.goto("/story");
    await waitForStoreHydration(page);
    const story = page.locator(".story-hero--maison[data-site-parallax]");
    const header = page.locator(".site-header");
    await expect(story).toBeVisible();
    await expect(header).toHaveClass(/is-over-home-hero/u);
    await expect(header).toHaveCSS("color", "rgb(247, 242, 233)");
    if (testInfo.project.use.contextOptions?.reducedMotion === "reduce") {
      await expect(story).not.toHaveAttribute("data-site-parallax-active", "");
      await expect(story.locator("[data-site-hero-copy]")).toHaveCSS(
        "transform",
        "none",
      );
    } else {
      await expect(story).toHaveAttribute("data-site-parallax-active", "");
      await story.evaluate((node) => {
        document.documentElement.style.scrollBehavior = "auto";
        window.scrollTo(0, (node as HTMLElement).offsetHeight * 0.45);
      });
      await expect
        .poll(() => story.evaluate((node) =>
          Number(
            getComputedStyle(node).getPropertyValue("--site-parallax-progress") || "0",
          ),
        ))
        .toBeGreaterThan(0.1);
    }
    await assertNoHorizontalOverflow(page);
    browser.assertClean();
  });

  test("Fashion Stage 01→06 responds to scroll and keyboard controls", async ({ page }, testInfo) => {
    const browser = observeBrowserIssues(page);
    await page.goto("/");
    await waitForStoreHydration(page);
    const stage = page.locator("[data-fashion-stage]");
    await stage.evaluate((node) => {
      document.documentElement.style.scrollBehavior = "auto";
      (node as HTMLElement).scrollIntoView({ block: "start", behavior: "auto" });
    });
    await expect.poll(() => stage.evaluate((node) => node.getBoundingClientRect().top), {
      timeout: 5_000,
    }).toBeLessThanOrEqual(1);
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

    const supportsPointerMotion = await page.evaluate(() =>
      matchMedia(
        "(min-width: 961px) and (min-height: 641px) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
      ).matches,
    );
    const expectsPointerMotion = /^(?:chrome|firefox)-1440x900$/u.test(
      testInfo.project.name,
    );
    expect(supportsPointerMotion).toBe(expectsPointerMotion);
    if (expectsPointerMotion) {
      const sticky = stage.locator(".fashion-stage-sticky");
      const parallax = stage.locator("[data-fashion-stage-parallax]");
      const bounds = await sticky.boundingBox();
      expect(bounds).not.toBeNull();
      const beforeTransform = await parallax.evaluate(
        (node) => getComputedStyle(node).transform,
      );
      await page.mouse.move(
        (bounds?.x ?? 0) + (bounds?.width ?? 0) * 0.78,
        (bounds?.y ?? 0) + (bounds?.height ?? 0) * 0.25,
      );
      await expect
        .poll(() => stage.evaluate((node) =>
          Math.abs(
            Number.parseFloat(
              getComputedStyle(node).getPropertyValue("--fashion-stage-pointer-x") || "0",
            ),
          ),
        ))
        .toBeGreaterThan(0.2);
      await expect
        .poll(() => parallax.evaluate((node) => getComputedStyle(node).transform))
        .not.toBe(beforeTransform);
      await assertNoHorizontalOverflow(page);
    }

    await stage.focus();
    const before = Number(await stage.getAttribute("data-active-index"));
    await page.keyboard.press("ArrowRight");
    await expect(stage).toHaveAttribute("data-active-index", String((before + 1) % 6));
    if (expectsPointerMotion) {
      await expect
        .poll(() => stage.evaluate((node) =>
          Math.abs(
            Number.parseFloat(
              getComputedStyle(node).getPropertyValue("--fashion-stage-pointer-x") || "0",
            ),
          ),
        ))
        .toBeGreaterThan(0.2);
      await expect
        .poll(() => stage.locator("[data-fashion-stage-parallax]").evaluate(
          (node) => getComputedStyle(node).transform,
        ))
        .not.toBe("none");

      await page.setViewportSize({ width: 800, height: 900 });
      await expect(stage).toHaveAttribute("data-motion-layout", "compact");
      await page.setViewportSize({ width: 1440, height: 900 });
      await expect(stage).toHaveAttribute("data-motion-layout", "spatial");
    }
    browser.assertClean();
  });

  test("cinematic skip link lands beyond the pinned stage", async ({ page }) => {
    const browser = observeBrowserIssues(page);
    await page.goto("/");
    await waitForStoreHydration(page);
    const skip = page.getByRole("link", { name: "Skip cinematic showcase" });
    await skip.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#fashion-stage-end$/u);
    const target = page.locator("#fashion-stage-end");
    await expect(target).toBeFocused();
    expect(
      await target.evaluate((node) => {
        const top = node.getBoundingClientRect().top;
        return top >= -2 && top <= window.innerHeight + 2;
      }),
    ).toBe(true);
    browser.assertClean();
  });
});
