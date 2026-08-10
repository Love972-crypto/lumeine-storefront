import { expect, test, type Page } from "@playwright/test";
import {
  observeBrowserIssues,
  waitForStoreHydration,
} from "./qa-helpers";

const PRELUDE_SESSION_KEY = "lumiere:intro:v1:hero-flow-v2";
const HERO_FLOW_URL_PART = "/images/hero-flow-v2/";

type PreludeTelemetry = {
  complete?: number;
  critical?: number;
  reason?: string;
};

async function installPreludeTelemetry(page: Page) {
  await page.addInitScript(() => {
    const telemetry: PreludeTelemetry = {};
    (
      window as Window & { __lumierePreludeTelemetry?: PreludeTelemetry }
    ).__lumierePreludeTelemetry = telemetry;

    window.addEventListener("lumiere:hero-critical-ready", () => {
      telemetry.critical = performance.now();
    });
    window.addEventListener("lumiere:brand-prelude-complete", (event) => {
      telemetry.complete = performance.now();
      telemetry.reason = (event as CustomEvent<{ reason?: string }>).detail?.reason;
    });
  });
}

async function preludeTelemetry(page: Page) {
  return page.evaluate(
    () =>
      (
        window as Window & { __lumierePreludeTelemetry?: PreludeTelemetry }
      ).__lumierePreludeTelemetry ?? {},
  );
}

async function skipPreludeForSession(page: Page) {
  await page.addInitScript((key) => {
    window.sessionStorage.setItem(key, "1");
  }, PRELUDE_SESSION_KEY);
}

async function scrollWithin(page: Page, selector: string, progress: number) {
  const target = await page.locator(selector).evaluate((node, ratio) => {
    const element = node as HTMLElement;
    const sticky = element.querySelector<HTMLElement>(".thread-film-sticky");
    const sectionTop = element.getBoundingClientRect().top + window.scrollY;
    const distance = Math.max(
      1,
      element.offsetHeight - (sticky?.offsetHeight ?? window.innerHeight),
    );
    const nextScroll = Math.min(
      document.documentElement.scrollHeight - window.innerHeight,
      Math.max(0, sectionTop + distance * Number(ratio)),
    );

    document.documentElement.style.scrollBehavior = "auto";
    document.body.style.scrollBehavior = "auto";
    window.scrollTo(0, nextScroll);
    return nextScroll;
  }, progress);

  await expect
    .poll(() => page.evaluate((expected) => Math.abs(scrollY - expected), target))
    .toBeLessThanOrEqual(1);
}

test.describe("LUMIÈRE opening prelude", () => {
  test("cold home readies the critical hero before it exits, unlocks, and skips a same-session reload", async ({
    page,
  }) => {
    const browser = observeBrowserIssues(page);
    const flowRequests: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes(HERO_FLOW_URL_PART)) {
        flowRequests.push(request.url());
      }
    });
    await installPreludeTelemetry(page);

    await page.goto("/", { waitUntil: "domcontentloaded" });
    const root = page.locator("html");
    const prelude = page.locator("[data-brand-prelude]");
    const film = page.locator(".thread-film--flow");

    await expect(prelude).toBeVisible({ timeout: 1_000 });
    await expect(root).toHaveAttribute(
      "data-brand-prelude-state",
      /^(?:full|active)$/u,
    );
    await expect
      .poll(
        () =>
          prelude.locator(".brand-prelude__wordmark span").evaluateAll((letters) =>
            letters.every(
              (letter) => Number.parseFloat(getComputedStyle(letter).opacity) > 0.7,
            ),
          ),
        { timeout: 1_300 },
      )
      .toBe(true);
    await expect(film).toHaveAttribute("data-flow-critical-ready", "true", {
      timeout: 10_000,
    });

    const criticalCount = Number(
      (await film.getAttribute("data-flow-critical-count")) ?? "0",
    );
    expect(criticalCount).toBeGreaterThan(0);
    const requestedCriticalFrames = new Set(
      flowRequests
        .map((url) =>
          /flow-01-thread-to-stitch\/frame-(\d{3})\.webp/u.exec(url),
        )
        .filter((match): match is RegExpExecArray => Boolean(match))
        .map((match) => Number(match[1]))
        .filter((frame) => frame >= 1 && frame <= criticalCount),
    );
    expect(requestedCriticalFrames.size).toBe(criticalCount);

    await expect(prelude).toHaveCount(0, { timeout: 4_000 });
    await expect(root).toHaveAttribute("data-brand-prelude-state", "seen");
    const unlocked = await page.evaluate(() => ({
      inert: [...document.querySelectorAll<HTMLElement>(
        ".site-header, #main-content, .site-footer",
      )].some((element) => element.inert),
      overflow: getComputedStyle(document.documentElement).overflow,
      session: window.sessionStorage.getItem(
        "lumiere:intro:v1:hero-flow-v2",
      ),
    }));
    expect(unlocked.inert).toBe(false);
    expect(unlocked.overflow).not.toBe("hidden");
    expect(unlocked.session).toBe("1");

    const telemetry = await preludeTelemetry(page);
    expect(telemetry.critical).toBeDefined();
    expect(telemetry.complete).toBeDefined();
    expect(telemetry.critical ?? Number.POSITIVE_INFINITY).toBeLessThanOrEqual(
      telemetry.complete ?? Number.NEGATIVE_INFINITY,
    );
    expect(["ready", "degraded"]).toContain(telemetry.reason);

    await page.reload({ waitUntil: "domcontentloaded" });
    await waitForStoreHydration(page);
    await expect(root).toHaveAttribute("data-brand-prelude-state", "skip");
    await expect(page.locator("[data-brand-prelude]")).toBeHidden();
    browser.assertClean();
  });

  test("a direct shop visit never blocks behind the home prelude", async ({
    page,
  }) => {
    const browser = observeBrowserIssues(page);
    await page.goto("/shop", { waitUntil: "domcontentloaded" });
    await waitForStoreHydration(page);

    await expect(page.locator("html")).toHaveAttribute(
      "data-brand-prelude-state",
      "skip",
    );
    await expect(page.locator("[data-brand-prelude]")).toHaveCount(0);
    expect(
      await page.evaluate(() => getComputedStyle(document.documentElement).overflow),
    ).not.toBe("hidden");
    browser.assertClean();
  });

  test("reduced motion uses a quick static exit and makes no Flow sequence request", async ({
    page,
  }) => {
    const browser = observeBrowserIssues(page);
    const flowRequests: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes(HERO_FLOW_URL_PART)) {
        flowRequests.push(request.url());
      }
    });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await installPreludeTelemetry(page);

    await page.goto("/", { waitUntil: "domcontentloaded" });
    const root = page.locator("html");
    const prelude = page.locator("[data-brand-prelude]");
    const film = page.locator(".thread-film--flow");
    await expect(root).toHaveAttribute(
      "data-brand-prelude-state",
      /^(?:short|active|leaving|seen)$/u,
    );
    await expect(prelude).toHaveCount(0, { timeout: 1_800 });
    await expect(root).toHaveAttribute("data-brand-prelude-state", "seen");
    await expect(film).not.toHaveAttribute("data-flow-sequence-ready", "true");
    await expect(film.locator("[data-flow-scrub] canvas")).toBeHidden();
    expect(await page.evaluate(() => performance.now())).toBeLessThan(2_500);
    expect(flowRequests).toEqual([]);

    const telemetry = await preludeTelemetry(page);
    expect(telemetry.critical).toBeUndefined();
    expect(telemetry.reason).toBe("policy-skip");
    browser.assertClean();
  });

  test("short landscape stays static and fail-fast", async ({ page }) => {
    const browser = observeBrowserIssues(page);
    const flowRequests: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes(HERO_FLOW_URL_PART)) {
        flowRequests.push(request.url());
      }
    });
    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto("/", { waitUntil: "domcontentloaded" });

    const root = page.locator("html");
    await expect(root).toHaveAttribute(
      "data-brand-prelude-state",
      /^(?:short|active|leaving|seen)$/u,
    );
    await expect(page.locator("[data-brand-prelude]")).toBeHidden({
      timeout: 1_800,
    });
    await expect(root).toHaveAttribute("data-brand-prelude-state", "seen");
    await expect(page.locator(".thread-film--flow")).not.toHaveAttribute(
      "data-flow-sequence-ready",
      "true",
    );
    expect(flowRequests).toEqual([]);
    expect(
      await page.evaluate(() => getComputedStyle(document.documentElement).overflow),
    ).not.toBe("hidden");
    browser.assertClean();
  });

  test("Flow 03 starts at the continuous veil frame and never requests source frames 001-011", async ({
    page,
  }) => {
    const browser = observeBrowserIssues(page);
    const flow03Frames: number[] = [];
    page.on("request", (request) => {
      const match =
        /\/images\/hero-flow-v2\/flow-03-drape-to-reveal\/frame-(\d{3})\.webp/u.exec(
          request.url(),
        );
      if (match) flow03Frames.push(Number(match[1]));
    });
    await skipPreludeForSession(page);
    await page.goto("/");
    await waitForStoreHydration(page);

    const supportsSequence = await page.evaluate(() =>
      matchMedia(
        "(min-height: 540px) and (prefers-reduced-motion: no-preference)",
      ).matches,
    );
    test.skip(!supportsSequence, "The compact static policy intentionally skips Flow");

    const film = page.locator(".thread-film--flow");
    const canvas = film.locator("[data-flow-scrub] canvas");
    await expect(film).toHaveAttribute("data-motion-ready", "true");
    await expect(film).toHaveAttribute("data-flow-sequence-ready", "true", {
      timeout: 10_000,
    });

    await scrollWithin(page, ".thread-film--flow", 0.75);
    await expect
      .poll(async () => Number(await canvas.getAttribute("data-flow-frame")), {
        timeout: 7_500,
      })
      .toBeGreaterThanOrEqual(192);
    await expect(canvas).toHaveAttribute("data-flow-source-chapter", "3", {
      timeout: 7_500,
    });
    await expect
      .poll(async () =>
        Number(await canvas.getAttribute("data-flow-source-frame")),
      )
      .toBeGreaterThanOrEqual(12);

    expect(flow03Frames.length).toBeGreaterThan(0);
    expect(Math.min(...flow03Frames)).toBeGreaterThanOrEqual(12);
    expect(flow03Frames.filter((frame) => frame <= 11)).toEqual([]);
    browser.assertClean();
  });
});
