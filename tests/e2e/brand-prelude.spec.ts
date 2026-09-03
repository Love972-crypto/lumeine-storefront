import { expect, test, type Page } from "@playwright/test";
import {
  observeBrowserIssues,
  waitForStoreHydration,
} from "./qa-helpers";

const PRELUDE_SESSION_KEY = "lumiere:intro:v1:hero-flow-v2";
const HERO_AUTOPLAY_SESSION_KEY = "lumiere:hero-autoplay:v1";
const HERO_AUTOPLAY_URL_PART = "/videos/hero-autoplay-v1/";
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
  }, testInfo) => {
    test.skip(
      testInfo.project.name.includes("reduced-motion"),
      "The reduced-motion project correctly uses the dedicated static-policy contract",
    );
    const browser = observeBrowserIssues(page);
    const autoplayRequests: string[] = [];
    const flowRequests: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes(HERO_AUTOPLAY_URL_PART)) {
        autoplayRequests.push(request.url());
      }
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
    const autoplayMedia = film.locator("[data-hero-autoplay-media]");
    await expect(autoplayMedia).toHaveCount(1);
    const mediaState = await autoplayMedia.evaluate((node) => {
      const media = node as HTMLVideoElement;
      return { currentSrc: media.currentSrc, readyState: media.readyState };
    });
    expect(mediaState.currentSrc).toContain(HERO_AUTOPLAY_URL_PART);
    expect(mediaState.readyState).toBeGreaterThanOrEqual(3);
    // A warm WebKit cache may satisfy the selected source without emitting a
    // new page request. Readiness/currentSrc are the delivery contract; this
    // cap still proves we never fetch both formats.
    expect(
      new Set(autoplayRequests.map((url) => new URL(url).pathname)).size,
    ).toBeLessThanOrEqual(1);
    expect(flowRequests, "Prelude must not preload the 288-frame scrub sequence").toEqual([]);

    await expect(prelude).toHaveCount(0, { timeout: 3_000 });
    await expect(root).toHaveAttribute("data-brand-prelude-state", "seen");
    const unlocked = await page.evaluate((autoplayKey) => ({
      inert: [...document.querySelectorAll<HTMLElement>(
        ".site-header, #main-content, .site-footer",
      )].some((element) => element.inert),
      overflow: getComputedStyle(document.documentElement).overflow,
      session: window.sessionStorage.getItem(
        "lumiere:intro:v1:hero-flow-v2",
      ),
      autoplaySession: window.sessionStorage.getItem(
        autoplayKey,
      ),
    }), HERO_AUTOPLAY_SESSION_KEY);
    expect(unlocked.inert).toBe(false);
    expect(unlocked.overflow).not.toBe("hidden");
    expect(unlocked.session).toBe("1");
    expect(unlocked.autoplaySession).not.toBeNull();

    const telemetry = await preludeTelemetry(page);
    expect(telemetry.critical).toBeDefined();
    expect(telemetry.complete).toBeDefined();
    expect(
      telemetry.complete ?? Number.POSITIVE_INFINITY,
      "The dedicated prelude contract must complete within its 3s budget",
    ).toBeLessThanOrEqual(3_000);
    expect(telemetry.critical ?? Number.POSITIVE_INFINITY).toBeLessThanOrEqual(
      telemetry.complete ?? Number.NEGATIVE_INFINITY,
    );
    expect(["ready", "degraded"]).toContain(telemetry.reason);

    autoplayRequests.length = 0;
    await page.reload({ waitUntil: "domcontentloaded" });
    await waitForStoreHydration(page);
    await expect(root).toHaveAttribute("data-brand-prelude-state", "skip");
    await expect(page.locator("[data-brand-prelude]")).toBeHidden();
    await expect(film).toHaveAttribute("data-hero-playback", "complete");
    await expect(film.locator("[data-hero-control='replay']")).toBeVisible();
    expect(
      autoplayRequests,
      "Once-per-tab return must render the final look without loading video again",
    ).toEqual([]);
    expect(flowRequests, "Same-tab final look must not load scrub frames").toEqual([]);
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
    const autoplayRequests: string[] = [];
    const flowRequests: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes(HERO_AUTOPLAY_URL_PART)) {
        autoplayRequests.push(request.url());
      }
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
    await expect(film).toHaveAttribute("data-hero-playback", "static");
    await expect(film).toHaveAttribute("data-hero-cue", "become");
    expect(await page.evaluate(() => performance.now())).toBeLessThan(2_500);
    expect(autoplayRequests).toEqual([]);
    expect(flowRequests).toEqual([]);

    const telemetry = await preludeTelemetry(page);
    expect(telemetry.critical).toBeUndefined();
    expect(telemetry.reason).toBe("policy-skip");
    browser.assertClean();
  });

  test("short landscape stays static and fail-fast", async ({ page }) => {
    const browser = observeBrowserIssues(page);
    const autoplayRequests: string[] = [];
    const flowRequests: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes(HERO_AUTOPLAY_URL_PART)) {
        autoplayRequests.push(request.url());
      }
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
    const film = page.locator(".thread-film--flow");
    await expect(film).not.toHaveAttribute(
      "data-flow-sequence-ready",
      "true",
    );
    await expect(film).toHaveAttribute("data-hero-playback", "static");
    await expect(film).toHaveAttribute("data-hero-cue", "become");
    expect(autoplayRequests).toEqual([]);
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
    await expect(film).toHaveAttribute(
      "data-hero-playback",
      /^(?:autoplay|blocked)$/u,
      { timeout: 10_000 },
    );
    if ((await film.getAttribute("data-hero-playback")) === "blocked") {
      await film.locator("[data-hero-control='play']").click();
      await expect(film).toHaveAttribute("data-hero-playback", "autoplay");
    }

    const video = film.locator("[data-hero-autoplay-media]");
    await expect
      .poll(
        () => video.evaluate((node) => (node as HTMLVideoElement).currentTime),
        { timeout: 15_000 },
      )
      .toBeGreaterThanOrEqual(11.1);
    await expect
      .poll(async () => Number(await film.getAttribute("data-autoplay-progress")))
      .toBeGreaterThanOrEqual(0.74);
    expect(flow03Frames).toEqual([]);

    await page.keyboard.press("ArrowDown");
    await expect(film).toHaveAttribute("data-hero-playback", "scroll", {
      timeout: 10_000,
    });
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
