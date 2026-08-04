import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { chromium } from "playwright";

const baseUrl = process.env.PLAYWRIGHT_STOREFRONT_URL ?? "http://127.0.0.1:3000";
const outputPath = path.join(
  process.cwd(),
  "docs",
  "evidence",
  "day10",
  "generated",
  "mobile-performance.json",
);
const thresholds = { lcp: 2_500, cls: 0.1, inp: 200 };

const median = (values) => {
  const ordered = [...values].sort((left, right) => left - right);
  return ordered[Math.floor(ordered.length / 2)];
};

async function run(browser, index) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 3,
    locale: "en-IN",
    timezoneId: "Asia/Kolkata",
    reducedMotion: "no-preference",
  });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 150,
    downloadThroughput: 200_000,
    uploadThroughput: 93_750,
    connectionType: "cellular4g",
  });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });

  await page.addInitScript(() => {
    window.__lumeineVitals = { lcp: 0, cls: 0, interactions: [] };
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          window.__lumeineVitals.lcp = entry.startTime;
        }
      }).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) window.__lumeineVitals.cls += entry.value;
        }
      }).observe({ type: "layout-shift", buffered: true });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.interactionId > 0) window.__lumeineVitals.interactions.push(entry.duration);
        }
      }).observe({ type: "event", buffered: true, durationThreshold: 16 });
    } catch (error) {
      window.__lumeineVitals.observerError = String(error);
    }
  });

  const startedAt = Date.now();
  const response = await page.goto(baseUrl, { waitUntil: "networkidle", timeout: 60_000 });
  if (!response?.ok()) throw new Error(`Performance run ${index} failed: HTTP ${response?.status()}`);
  await page.locator("html[data-store-hydrated='true']").waitFor({ state: "attached" });
  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(2_500);

  const menu = page.getByRole("button", { name: "Open menu" });
  await menu.click();
  const navigation = page.getByRole("dialog", { name: "Navigation menu" });
  await navigation.waitFor({ state: "visible" });
  await navigation.getByRole("button", { name: "Close menu" }).click();
  await navigation.waitFor({ state: "hidden" });
  await page.locator("[data-fashion-stage]").scrollIntoViewIfNeeded();
  await page.waitForTimeout(750);

  const vitals = await page.evaluate(() => ({
    lcp: window.__lumeineVitals.lcp,
    cls: window.__lumeineVitals.cls,
    inp: Math.max(0, ...window.__lumeineVitals.interactions),
    interactions: window.__lumeineVitals.interactions.length,
    observerError: window.__lumeineVitals.observerError ?? null,
  }));
  await context.close();
  if (vitals.observerError) throw new Error(`Performance observer failed: ${vitals.observerError}`);
  if (vitals.lcp <= 0 || vitals.interactions <= 0) {
    throw new Error(`Performance run ${index} did not capture complete LCP/INP data`);
  }
  return { run: index, elapsedMs: Date.now() - startedAt, ...vitals };
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const runs = [];
  try {
    for (let index = 1; index <= 3; index += 1) runs.push(await run(browser, index));
  } finally {
    await browser.close();
  }

  const medians = {
    lcp: median(runs.map((run) => run.lcp)),
    cls: median(runs.map((run) => run.cls)),
    inp: median(runs.map((run) => run.inp)),
  };
  const gates = {
    lcp: medians.lcp <= thresholds.lcp,
    cls: medians.cls <= thresholds.cls,
    inp: medians.inp <= thresholds.inp,
  };
  const report = {
    generatedAt: new Date().toISOString(),
    target: `${baseUrl}/`,
    profile: "390x844, touch, 4x CPU, emulated slow 4G",
    thresholds,
    runs,
    medians,
    gates,
    passed: Object.values(gates).every(Boolean),
  };
  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  if (!report.passed) process.exitCode = 1;
}

main().catch((error) => {
  process.stderr.write(`${error instanceof Error ? error.stack : String(error)}\n`);
  process.exitCode = 1;
});
