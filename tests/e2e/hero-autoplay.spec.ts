import { expect, test, type Page } from "@playwright/test";
import {
  assertNoHorizontalOverflow,
  observeBrowserIssues,
  waitForStoreHydration,
} from "./qa-helpers";

const HERO_AUTOPLAY_SESSION_KEY = "lumiere:hero-autoplay:v1";
const HERO_AUTOPLAY_URL_PART = "/videos/hero-autoplay-v1/";
const HERO_FLOW_URL_PART = "/images/hero-flow-v2/";

const CUE_BOUNDARIES = [
  { cue: "opening", seconds: 0 },
  { cue: "draw", seconds: 1.2 },
  { cue: "bind", seconds: 4.5 },
  { cue: "drape", seconds: 9 },
  { cue: "become", seconds: 13.5 },
] as const;

type CueSample = {
  cue: string;
  mediaTime: number;
  progress: number;
  playback: string;
};

type CueTelemetry = {
  samples: CueSample[];
};

async function installCueTelemetry(page: Page) {
  await page.addInitScript(() => {
    const telemetry: CueTelemetry = { samples: [] };
    (
      window as Window & { __lumiereHeroCueTelemetry?: CueTelemetry }
    ).__lumiereHeroCueTelemetry = telemetry;

    let previousCue = "";
    window.addEventListener("lumiere:hero-cue-change", (event) => {
      const detail = (event as CustomEvent<{
        cue: string;
        mediaTime: number;
        progress: number;
      }>).detail;
      if (!detail?.cue || detail.cue === previousCue) return;
      previousCue = detail.cue;
      const film = document.querySelector<HTMLElement>(".thread-film--flow");
      telemetry.samples.push({
        cue: detail.cue,
        mediaTime: detail.mediaTime,
        progress: detail.progress,
        playback: film?.dataset.heroPlayback ?? "",
      });
    });

    const sample = () => {
      const film = document.querySelector<HTMLElement>(".thread-film--flow");
      if (!film) return;
      const cue = film.dataset.heroCue ?? "";
      if (!cue || cue === previousCue) return;
      previousCue = cue;
      const video = film.querySelector<HTMLVideoElement>(
        "[data-hero-autoplay-media]",
      );
      telemetry.samples.push({
        cue,
        mediaTime: video?.currentTime ?? 0,
        progress: Number(film.dataset.autoplayProgress ?? "0"),
        playback: film.dataset.heroPlayback ?? "",
      });
    };

    const start = () => {
      sample();
      new MutationObserver(sample).observe(document.documentElement, {
        attributeFilter: [
          "data-autoplay-progress",
          "data-hero-cue",
          "data-hero-playback",
        ],
        attributes: true,
        childList: true,
        subtree: true,
      });
    };

    if (document.documentElement) start();
    else window.addEventListener("DOMContentLoaded", start, { once: true });
  });
}

async function cueTelemetry(page: Page) {
  return page.evaluate(
    () =>
      (
        window as Window & { __lumiereHeroCueTelemetry?: CueTelemetry }
      ).__lumiereHeroCueTelemetry ?? { samples: [] },
  );
}

async function waitForHeroPrelude(page: Page) {
  // Media playback tests can run under trace/video pressure after the dedicated
  // prelude contract has already verified its own timing budget. Keep this
  // integration wait bounded without turning infrastructure latency into a
  // false autoplay failure.
  await expect(page.locator("[data-brand-prelude]")).toBeHidden({
    timeout: 7_000,
  });
  await expect(page.locator("html")).not.toHaveAttribute(
    "data-brand-prelude-state",
    /^(?:active|full|leaving|short)$/u,
    { timeout: 7_000 },
  );
}

async function waitForAutoplay(page: Page) {
  const film = page.locator(".thread-film--flow");
  await expect(film).toHaveAttribute(
    "data-hero-playback",
    /^(?:autoplay|blocked)$/u,
    { timeout: 10_000 },
  );
  if ((await film.getAttribute("data-hero-playback")) === "blocked") {
    await film.locator("[data-hero-control='play']").click();
    await expect(film).toHaveAttribute("data-hero-playback", "autoplay");
  }
  return film;
}

async function expectMinimumControlSize(page: Page, selector: string) {
  const dimensions = await page.locator(selector).evaluate((node) => {
    const rect = node.getBoundingClientRect();
    return { width: rect.width, height: rect.height };
  });
  expect(dimensions.width).toBeGreaterThanOrEqual(44);
  expect(dimensions.height).toBeGreaterThanOrEqual(44);
}

async function scrollWithin(page: Page, selector: string, progress: number) {
  const target = await page.locator(selector).evaluate((node, ratio) => {
    const section = node as HTMLElement;
    const sticky = section.querySelector<HTMLElement>(".thread-film-sticky");
    const sectionTop = section.getBoundingClientRect().top + scrollY;
    const distance = Math.max(
      1,
      section.offsetHeight - (sticky?.offsetHeight ?? innerHeight),
    );
    const nextScroll = Math.max(
      0,
      Math.min(
        document.documentElement.scrollHeight - innerHeight,
        sectionTop + distance * Number(ratio),
      ),
    );
    document.documentElement.style.scrollBehavior = "auto";
    document.body.style.scrollBehavior = "auto";
    scrollTo(0, nextScroll);
    // Playwright WebKit can update scrollY without emitting the asynchronous
    // window scroll event that ScrollTrigger observes. Dispatching the same
    // event keeps this programmatic QA probe equivalent to a real touch scroll.
    window.dispatchEvent(new Event("scroll"));
    return nextScroll;
  }, progress);

  await expect
    .poll(() => page.evaluate((expected) => Math.abs(scrollY - expected), target))
    .toBeLessThanOrEqual(1);
  await page.waitForTimeout(250);
  await expect
    .poll(
      async () =>
        Math.abs(
          Number(
            await page.locator(selector).getAttribute("data-autoplay-progress"),
          ) - progress,
        ),
      { timeout: 3_000 },
    )
    .toBeLessThanOrEqual(0.015);
}

function expectedLegacyFrame(progress: number) {
  if (progress < 0.3) return (progress / 0.3) * 95;
  if (progress < 0.6) return 96 + ((progress - 0.3) / 0.3) * 95;
  if (progress < 0.9) return 192 + ((progress - 0.6) / 0.3) * 95;
  return 287;
}

async function playAutoplayToProgress(page: Page, progress: number) {
  const film = page.locator(".thread-film--flow");
  const video = film.locator("[data-hero-autoplay-media]");
  await video.evaluate(async (node, target) => {
    const media = node as HTMLVideoElement;
    const targetTime = Number(target) * 15;
    await new Promise<void>((resolve, reject) => {
      const originalPlaybackRate = media.playbackRate;
      let slowedForCapture = false;
      let frameCallback: number | null = null;
      let animationFrame: number | null = null;
      const timeout = window.setTimeout(() => {
        cleanup();
        reject(new Error(`Timed out playing hero media to ${targetTime}s`));
      }, Math.max(5_000, (targetTime - media.currentTime + 18) * 1_000));
      const cleanup = () => {
        media.playbackRate = originalPlaybackRate;
        window.clearTimeout(timeout);
        if (frameCallback !== null && media.cancelVideoFrameCallback) {
          media.cancelVideoFrameCallback(frameCallback);
        }
        if (animationFrame !== null) {
          window.cancelAnimationFrame(animationFrame);
        }
        media.removeEventListener("error", onError);
      };
      const onError = () => {
        cleanup();
        reject(new Error("Hero media failed during natural target playback"));
      };
      const sample = () => {
        frameCallback = null;
        animationFrame = null;
        const captureLead = targetTime >= 12 ? 1.2 : 0.8;
        if (!slowedForCapture && media.currentTime >= targetTime - captureLead) {
          // Trace/video recording can pause WebKit's UI callbacks while media
          // keeps advancing. Slow only the final capture window so the probe
          // can freeze the intended 20/55/90% point without synthetic seeking.
          media.playbackRate = targetTime >= 12 ? 0.1 : 0.25;
          slowedForCapture = true;
        }
        if (media.currentTime >= targetTime) {
          media.pause();
          cleanup();
          resolve();
          return;
        }
        if (media.ended) {
          cleanup();
          reject(new Error("Hero media ended before the target timestamp"));
          return;
        }
        // Use the UI clock here. WebKit exposes requestVideoFrameCallback but
        // can delay it substantially while Playwright records mobile video.
        animationFrame = window.requestAnimationFrame(sample);
      };
      media.addEventListener("error", onError, { once: true });
      sample();
    });
  }, progress);
  const actualProgress = await video.evaluate(
    (node) => (node as HTMLVideoElement).currentTime / 15,
  );
  // Mobile WebKit can deliver its rendered-frame callback a few frames late
  // under trace/video recording pressure. Handoff correctness is compared
  // against this real captured media point, not an invented target timestamp.
  expect(Math.abs(actualProgress - progress)).toBeLessThanOrEqual(0.035);
  await expect
    .poll(
      async () =>
        Math.abs(
          Number(await film.getAttribute("data-autoplay-progress")) -
            actualProgress,
        ),
      { timeout: 5_000 },
    )
    .toBeLessThanOrEqual(0.01);
}

async function dispatchDirectionalTouch(page: Page) {
  await page.evaluate(() => {
    const point = (clientY: number) => ({
      clientX: innerWidth / 2,
      clientY,
      identifier: 1,
      pageX: innerWidth / 2,
      pageY: clientY,
      screenX: innerWidth / 2,
      screenY: clientY,
      target: document.body,
    });
    const dispatch = (type: string, touches: ReturnType<typeof point>[]) => {
      const event = new Event(type, { bubbles: true, cancelable: true });
      Object.defineProperty(event, "touches", { value: touches });
      Object.defineProperty(event, "changedTouches", { value: touches });
      document.body.dispatchEvent(event);
    };
    dispatch("touchstart", [point(300)]);
    dispatch("touchmove", [point(288)]);
  });
}

test.describe("LUMIÈRE 15-second autoplay hero", () => {
  test("media time drives all five cues, completes once, and replays without the prelude", async ({
    page,
  }, testInfo) => {
    test.skip(
      !["chrome-1440x900", "webkit-390x844-touch"].includes(
        testInfo.project.name,
      ),
      "Real-time media/copy drift is sampled on desktop Chrome and mobile WebKit",
    );
    test.setTimeout(70_000);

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
    await installCueTelemetry(page);

    await page.goto("/");
    await waitForStoreHydration(page);
    await waitForHeroPrelude(page);
    const film = await waitForAutoplay(page);
    const video = film.locator("[data-hero-autoplay-media]");
    expect(
      await video.evaluate((node) => {
        const media = node as HTMLVideoElement;
        return {
          loop: media.loop,
          muted: media.muted,
          playsInline: media.playsInline,
        };
      }),
    ).toEqual({ loop: false, muted: true, playsInline: true });
    await expect(film.locator("[data-hero-control='pause']")).toBeVisible();
    await expect(film.locator("[data-hero-control='skip']")).toBeVisible();
    await expectMinimumControlSize(page, "[data-hero-control='pause']");
    await expectMinimumControlSize(page, "[data-hero-control='skip']");

    await expect
      .poll(() =>
        video.evaluate((node) => (node as HTMLVideoElement).currentTime),
      )
      .toBeGreaterThanOrEqual(1.3);
    const paintedMedia = await film.evaluate((node) => {
      const media = node.querySelector<HTMLVideoElement>(
        "[data-hero-autoplay-media]",
      );
      const scrub = node.querySelector<HTMLElement>("[data-flow-scrub]");
      if (!media || !scrub || media.videoWidth < 1 || media.videoHeight < 1) {
        return null;
      }

      const sample = document.createElement("canvas");
      sample.width = 48;
      sample.height = 48;
      const context = sample.getContext("2d");
      if (!context) return null;
      context.drawImage(media, 0, 0, sample.width, sample.height);
      const pixels = context.getImageData(
        0,
        0,
        sample.width,
        sample.height,
      ).data;
      let illuminatedPixels = 0;
      let luminanceTotal = 0;
      for (let index = 0; index < pixels.length; index += 4) {
        const luminance =
          pixels[index] * 0.2126 +
          pixels[index + 1] * 0.7152 +
          pixels[index + 2] * 0.0722;
        luminanceTotal += luminance;
        if (luminance >= 24) illuminatedPixels += 1;
      }

      const scrubStyle = getComputedStyle(scrub);
      return {
        averageLuminance: luminanceTotal / (pixels.length / 4),
        illuminatedRatio: illuminatedPixels / (pixels.length / 4),
        scrubVisibility: scrubStyle.visibility,
      };
    });
    expect(paintedMedia).not.toBeNull();
    expect(paintedMedia?.averageLuminance).toBeGreaterThan(8);
    expect(paintedMedia?.illuminatedRatio).toBeGreaterThan(0.02);
    expect(paintedMedia?.scrubVisibility).toBe("hidden");

    await expect(film).toHaveAttribute("data-hero-playback", "complete", {
      // The asset itself is exactly 15 seconds. Windows WebKit's retained
      // trace/video recorder can throttle media wall time without changing
      // the media-time choreography, so leave headroom for that fixture only.
      timeout: 30_000,
    });
    await expect
      .poll(async () => Number(await film.getAttribute("data-autoplay-progress")))
      .toBeGreaterThanOrEqual(0.999);
    await expect(film).toHaveAttribute("data-hero-cue", "become");
    await expect(film.locator("[data-film-copy='become']")).toBeVisible();
    await expect(film.locator("[data-hero-control='replay']")).toBeVisible();
    await expectMinimumControlSize(page, "[data-hero-control='replay']");
    const selectedMedia = await video.evaluate(
      (node) => (node as HTMLVideoElement).currentSrc,
    );
    expect(selectedMedia).toContain(HERO_AUTOPLAY_URL_PART);
    if (testInfo.project.name.includes("webkit")) {
      expect(selectedMedia).toMatch(/\.mp4(?:$|\?)/u);
    }
    expect(
      flowRequests,
      "A complete autoplay must issue zero legacy WebP frame requests",
    ).toEqual([]);

    const telemetry = await cueTelemetry(page);
    // WebKit's retained-video fixture can hold its main thread for one extra
    // 24fps scheduling quantum. The production timeline still reads the exact
    // media clock; this bounded allowance covers recorder overhead only.
    const cueDriftBudget = testInfo.project.name.includes("webkit") ? 0.2 : 0.15;
    for (const boundary of CUE_BOUNDARIES) {
      const sample = telemetry.samples.find(({ cue }) => cue === boundary.cue);
      expect(sample, `Missing ${boundary.cue} cue sample`).toBeDefined();
      expect(
        Math.abs((sample?.mediaTime ?? Number.POSITIVE_INFINITY) - boundary.seconds),
        `${boundary.cue} cue drifted from ${boundary.seconds}s: ${JSON.stringify(sample)}`,
      ).toBeLessThanOrEqual(cueDriftBudget);
    }

    autoplayRequests.length = 0;
    await page.reload({ waitUntil: "domcontentloaded" });
    await waitForStoreHydration(page);
    await waitForHeroPrelude(page);
    await expect(film).toHaveAttribute("data-hero-playback", "complete");
    await expect(film.locator("[data-hero-control='replay']")).toBeVisible();
    expect(autoplayRequests).toEqual([]);
    expect(
      await page.evaluate((key) => sessionStorage.getItem(key), HERO_AUTOPLAY_SESSION_KEY),
    ).not.toBeNull();

    const replay = film.locator("[data-hero-control='replay']");
    await replay.focus();
    await replay.press("Enter");
    await expect(film).toHaveAttribute("data-hero-playback", "autoplay");
    await expect(page.locator("[data-brand-prelude]")).toHaveCount(0);
    await expect
      .poll(async () => Number(await film.getAttribute("data-autoplay-progress")))
      .toBeLessThan(0.1);
    await assertNoHorizontalOverflow(page);
    browser.assertClean();
  });

  test("Pause freezes media and copy; Play, Skip, and Replay preserve explicit intent", async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "chrome-1440x900",
      "Control-state timing is covered once in desktop Chrome",
    );
    const browser = observeBrowserIssues(page);
    await page.goto("/");
    await waitForStoreHydration(page);
    await waitForHeroPrelude(page);
    const film = await waitForAutoplay(page);
    await expect
      .poll(async () => Number(await film.getAttribute("data-autoplay-progress")))
      .toBeGreaterThan(0.02);

    await film.locator("[data-hero-control='pause']").click();
    await expect(film).toHaveAttribute("data-hero-playback", "paused");
    await expect(film.locator("[data-hero-control='play']")).toBeFocused();
    const frozen = await film.evaluate((node) => ({
      cue: (node as HTMLElement).dataset.heroCue,
      progress: Number((node as HTMLElement).dataset.autoplayProgress ?? "0"),
      time: node.querySelector<HTMLVideoElement>(
        "[data-hero-autoplay-media]",
      )?.currentTime ?? 0,
    }));
    await page.waitForTimeout(500);
    const afterWait = await film.evaluate((node) => ({
      cue: (node as HTMLElement).dataset.heroCue,
      progress: Number((node as HTMLElement).dataset.autoplayProgress ?? "0"),
      time: node.querySelector<HTMLVideoElement>(
        "[data-hero-autoplay-media]",
      )?.currentTime ?? 0,
    }));
    expect(afterWait.cue).toBe(frozen.cue);
    expect(Math.abs(afterWait.progress - frozen.progress)).toBeLessThan(0.005);
    expect(Math.abs(afterWait.time - frozen.time)).toBeLessThan(0.05);

    await film.locator("[data-hero-control='play']").click();
    await expect(film).toHaveAttribute("data-hero-playback", "autoplay");
    await expect(film.locator("[data-hero-control='pause']")).toBeFocused();
    await film.locator("[data-hero-control='skip']").click();
    await expect(film).toHaveAttribute("data-hero-playback", "complete");
    await expect(film.locator("[data-hero-control='replay']")).toBeFocused();
    await film.locator("[data-hero-control='replay']").click();
    await expect(film).toHaveAttribute("data-hero-playback", "autoplay");
    await expect(film.locator("[data-hero-control='pause']")).toBeFocused();
    browser.assertClean();
  });

  const handoffCases = [
    {
      progress: 0.2,
      project: "chrome-1440x900",
      input: "keyboard",
      maximumIntentionalAdvance: 0.06,
      reverse: 0.15,
      forward: 0.25,
    },
    {
      progress: 0.55,
      project: "chrome-1440x900",
      input: "wheel",
      maximumIntentionalAdvance: 0.01,
      reverse: 0.5,
      forward: 0.58,
    },
    {
      progress: 0.9,
      project: "webkit-390x844-touch",
      input: "touch",
      maximumIntentionalAdvance: 0.015,
      reverse: 0.8,
      forward: 0.88,
    },
  ] as const;

  for (const handoff of handoffCases) {
    test(`${handoff.input} handoff at ${Math.round(handoff.progress * 100)}% preserves its visual point and scrubs both ways`, async ({
      page,
    }, testInfo) => {
      test.skip(
        testInfo.project.name !== handoff.project,
        `${handoff.input} handoff belongs to ${handoff.project}`,
      );
      if (handoff.input === "touch") test.setTimeout(60_000);
      const browser = observeBrowserIssues(page);
      const flowRequests: string[] = [];
      page.on("request", (request) => {
        if (request.url().includes(HERO_FLOW_URL_PART)) {
          flowRequests.push(request.url());
        }
      });
      await page.goto("/");
      await waitForStoreHydration(page);
      await waitForHeroPrelude(page);
      const film = await waitForAutoplay(page);
      await playAutoplayToProgress(page, handoff.progress);
      const before = {
        cue: await film.getAttribute("data-hero-cue"),
        progress: Number(await film.getAttribute("data-autoplay-progress")),
      };
      expect(flowRequests).toEqual([]);

      if (handoff.input === "keyboard") {
        await page.keyboard.press("ArrowDown");
      } else if (handoff.input === "wheel") {
        await page.mouse.wheel(0, 2);
      } else {
        await dispatchDirectionalTouch(page);
      }

      await expect(film).toHaveAttribute("data-hero-playback", "scroll", {
        timeout: 10_000,
      });
      const canvas = film.locator("[data-flow-scrub] canvas");
      await expect(film).toHaveAttribute("data-flow-sequence-ready", "true", {
        timeout: 10_000,
      });
      await expect(canvas).toBeVisible();
      const scrubSurface = film.locator("[data-flow-scrub]");
      expect(
        await scrubSurface.evaluate((node) => Number(getComputedStyle(node).opacity)),
      ).toBeGreaterThan(0.1);
      const after = {
        cue: await film.getAttribute("data-hero-cue"),
        frame: Number(await canvas.getAttribute("data-flow-frame")),
        progress: Number(await film.getAttribute("data-autoplay-progress")),
      };
      expect(after.cue).toBe(before.cue);
      expect(after.progress).toBeGreaterThanOrEqual(before.progress - 0.01);
      expect(after.progress - before.progress).toBeLessThanOrEqual(
        handoff.maximumIntentionalAdvance,
      );
      expect(
        Math.abs(after.frame - expectedLegacyFrame(after.progress)),
      ).toBeLessThanOrEqual(3);
      expect(flowRequests.length).toBeGreaterThan(0);

      await scrollWithin(page, ".thread-film--flow", handoff.reverse);
      const reverseFrame = Number(await canvas.getAttribute("data-flow-frame"));
      await expect(scrubSurface).toBeVisible();
      expect(
        await scrubSurface.evaluate((node) => Number(getComputedStyle(node).opacity)),
      ).toBeGreaterThan(0.1);
      await scrollWithin(page, ".thread-film--flow", handoff.forward);
      const forwardFrame = Number(await canvas.getAttribute("data-flow-frame"));
      expect(forwardFrame).toBeGreaterThan(reverseFrame);
      await assertNoHorizontalOverflow(page);
      browser.assertClean();
    });
  }

  test("an autoplay rejection exposes Play and explicit playback recovers", async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "chrome-1440x900",
      "Autoplay rejection is injected once in desktop Chrome",
    );
    await page.addInitScript(() => {
      const nativePlay = HTMLMediaElement.prototype.play;
      let rejectNextPlay = true;
      HTMLMediaElement.prototype.play = function playWithOneRejection() {
        if (rejectNextPlay) {
          rejectNextPlay = false;
          return Promise.reject(
            new DOMException("Autoplay rejected by test policy", "NotAllowedError"),
          );
        }
        return nativePlay.call(this);
      };
    });
    const browser = observeBrowserIssues(page);
    await page.goto("/");
    await waitForStoreHydration(page);
    await waitForHeroPrelude(page);
    const film = page.locator(".thread-film--flow");
    await expect(film).toHaveAttribute("data-hero-playback", "blocked");
    await expect(film.locator("[data-hero-control='play']")).toBeVisible();
    await film.locator("[data-hero-control='play']").click();
    await expect(film).toHaveAttribute("data-hero-playback", "autoplay");
    browser.assertClean();
  });

  for (const policy of [
    { label: "Save-Data", saveData: true, effectiveType: "4g" },
    { label: "2G", saveData: false, effectiveType: "2g" },
  ] as const) {
    test(`${policy.label} policy makes zero autoplay or frame requests`, async ({
      page,
    }, testInfo) => {
      test.skip(
        testInfo.project.name !== "chromium-1366x768",
        "Network policy is injected once in Chromium",
      );
      await page.addInitScript((connection) => {
        Object.defineProperty(navigator, "connection", {
          configurable: true,
          value: {
            ...connection,
            addEventListener() {},
            removeEventListener() {},
          },
        });
      }, policy);
      const browser = observeBrowserIssues(page);
      const mediaRequests: string[] = [];
      page.on("request", (request) => {
        if (
          request.url().includes(HERO_AUTOPLAY_URL_PART) ||
          request.url().includes(HERO_FLOW_URL_PART)
        ) {
          mediaRequests.push(request.url());
        }
      });
      await page.goto("/");
      await waitForStoreHydration(page);
      await waitForHeroPrelude(page);
      const film = page.locator(".thread-film--flow");
      await expect(film).toHaveAttribute("data-hero-playback", "static");
      await expect(film).toHaveAttribute("data-hero-cue", "become");
      await expect(film.locator("[data-film-copy='become']")).toBeVisible();
      expect(mediaRequests).toEqual([]);
      browser.assertClean();
    });
  }

  test("missing media fails closed and never starts as a late surprise", async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "chrome-1440x900",
      "Media failure injection is covered once in desktop Chrome",
    );
    await page.route(`**${HERO_AUTOPLAY_URL_PART}*`, async (route) => {
      await route.fulfill({ status: 404, contentType: "text/plain", body: "missing" });
    });
    const browser = observeBrowserIssues(page, {
      allowConsole: (_message, url) => url.includes(HERO_AUTOPLAY_URL_PART),
      allowHttp: (status, url) =>
        status === 404 && url.includes(HERO_AUTOPLAY_URL_PART),
    });
    const flowRequests: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes(HERO_FLOW_URL_PART)) {
        flowRequests.push(request.url());
      }
    });
    await page.goto("/");
    await waitForStoreHydration(page);
    await waitForHeroPrelude(page);
    const film = page.locator(".thread-film--flow");
    await expect(film).toHaveAttribute("data-hero-playback", "error", {
      timeout: 10_000,
    });
    await expect(film).toHaveAttribute("data-hero-cue", "become");
    await expect(film.locator("[data-film-copy='become']")).toBeVisible();
    await page.waitForTimeout(3_200);
    await expect(film).toHaveAttribute("data-hero-playback", "error");
    expect(flowRequests).toEqual([]);
    browser.assertClean();
  });
});
