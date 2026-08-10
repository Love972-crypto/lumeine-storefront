"use client";

import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import {
  HERO_FLOW_CRITICAL_ERROR_EVENT,
  HERO_FLOW_CRITICAL_READY_EVENT,
  HERO_FLOW_FRAME_COUNT,
  HERO_FLOW_FRAMES_PER_CHAPTER,
  heroFlowFramePath,
  heroFlowFrameSource,
} from "@/lib/hero-flow";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
  ScrollTrigger.config({ ignoreMobileResize: true });
}

const frames = [
  {
    key: "thread",
    desktop: "/images/hero-flow-v1/frame-01-thread.webp",
    mobile: "/images/hero-flow-v1/frame-01-thread-mobile.webp",
  },
  {
    key: "needle",
    desktop: "/images/hero-flow-v1/frame-02-needle.webp",
    mobile: "/images/hero-flow-v1/frame-02-needle-mobile.webp",
  },
  {
    key: "stitch",
    desktop: "/images/hero-flow-v1/frame-03-stitch.webp",
    mobile: "/images/hero-flow-v1/frame-03-stitch-mobile.webp",
  },
  {
    key: "drape",
    desktop: "/images/hero-flow-v1/frame-04-drape.webp",
    mobile: "/images/hero-flow-v1/frame-04-drape-mobile.webp",
  },
  {
    key: "reveal",
    desktop: "/images/hero-flow-v1/frame-05-reveal.webp",
    mobile: "/images/hero-flow-v1/frame-05-reveal-mobile.webp",
  },
] as const;

export function ThreadRevealHero() {
  const root = useRef<HTMLElement>(null);
  const sticky = useRef<HTMLDivElement>(null);
  const flowCanvas = useRef<HTMLCanvasElement>(null);
  const flowFrameDrawer = useRef<(index: number) => void>(() => undefined);
  const flowCurrentFrame = useRef(0);

  useEffect(() => {
    let firstFrame: number | null = null;
    let secondFrame: number | null = null;
    let updateFrame: number | null = null;
    let orientationTimer: number | null = null;
    let cancelled = false;

    const refresh = () => {
      if (!cancelled) ScrollTrigger.refresh(true);
    };
    const scheduleRefresh = () => {
      if (firstFrame !== null) window.cancelAnimationFrame(firstFrame);
      if (secondFrame !== null) window.cancelAnimationFrame(secondFrame);

      firstFrame = window.requestAnimationFrame(() => {
        secondFrame = window.requestAnimationFrame(refresh);
      });
    };
    const handleOrientationChange = () => {
      if (orientationTimer !== null) window.clearTimeout(orientationTimer);
      orientationTimer = window.setTimeout(scheduleRefresh, 280);
    };
    const scheduleProgressUpdate = () => {
      if (updateFrame !== null) return;
      updateFrame = window.requestAnimationFrame(() => {
        updateFrame = null;
        ScrollTrigger.update();
      });
    };

    scheduleRefresh();
    document.fonts?.ready.then(scheduleRefresh).catch(() => undefined);
    window.addEventListener("load", scheduleRefresh);
    window.addEventListener("pageshow", scheduleRefresh);
    window.addEventListener("orientationchange", handleOrientationChange);
    // ScrollTrigger already owns the native scroll stream. A single touch-end
    // catch-up is enough for Safari momentum without duplicating every update.
    window.addEventListener("touchend", scheduleProgressUpdate, { passive: true });

    return () => {
      cancelled = true;
      if (firstFrame !== null) window.cancelAnimationFrame(firstFrame);
      if (secondFrame !== null) window.cancelAnimationFrame(secondFrame);
      if (updateFrame !== null) window.cancelAnimationFrame(updateFrame);
      if (orientationTimer !== null) window.clearTimeout(orientationTimer);
      window.removeEventListener("load", scheduleRefresh);
      window.removeEventListener("pageshow", scheduleRefresh);
      window.removeEventListener("orientationchange", handleOrientationChange);
      window.removeEventListener("touchend", scheduleProgressUpdate);
    };
  }, []);

  useEffect(() => {
    const canvas = flowCanvas.current;
    const section = root.current;
    const sequenceMotion = window.matchMedia(
      "(min-height: 540px) and (prefers-reduced-motion: no-preference)",
    );
    const reducedTransparency = window.matchMedia(
      "(prefers-reduced-transparency: reduce)",
    );
    const connection = (
      navigator as Navigator & {
        connection?: { effectiveType?: string; saveData?: boolean };
      }
    ).connection;
    const slowConnection = ["slow-2g", "2g"].includes(
      connection?.effectiveType ?? "",
    );

    if (
      !canvas ||
      !section ||
      !sequenceMotion.matches ||
      reducedTransparency.matches ||
      connection?.saveData ||
      slowConnection
    ) {
      return;
    }

    const compact = window.matchMedia("(max-width: 820px)").matches;
    const portrait = window.matchMedia("(orientation: portrait)").matches;
    const decodedFrameLimit = compact ? 10 : 20;
    const preloadRadius = compact ? 3 : 5;
    const criticalFrameCount = compact ? 4 : 6;
    const concurrentLoadLimit = compact ? 2 : 4;
    const loadedFrames: Array<HTMLImageElement | undefined> = new Array(
      HERO_FLOW_FRAME_COUNT,
    );
    const frameUse = new Array<number>(HERO_FLOW_FRAME_COUNT).fill(0);
    const loadingFrames = new Set<number>();
    const queuedFrames = new Set<number>();
    const failedFrames = new Set<number>();
    let frameQueue: number[] = [];
    let activeLoads = 0;
    let disposed = false;
    let drawFrameRequest: number | null = null;
    let resizeFrameRequest: number | null = null;
    let pendingFrame = 0;
    let useCounter = 0;
    let criticalReady = false;
    let boundaryWarmupTimer: number | null = null;
    let boundaryWarmupScheduled = false;
    const boundaryPrefetchLinks: HTMLLinkElement[] = [];
    const boundaryWarmupFrames = [
      88,
      92,
      95,
      96,
      100,
      104,
      184,
      188,
      191,
      192,
      196,
      200,
      280,
      287,
    ];

    const isLoaded = (
      image: HTMLImageElement | undefined,
    ): image is HTMLImageElement =>
      Boolean(image?.complete && image.naturalWidth > 0);

    const scheduleBoundaryWarmup = () => {
      if (boundaryWarmupScheduled || disposed) return;
      boundaryWarmupScheduled = true;
      boundaryWarmupTimer = window.setTimeout(() => {
        if (disposed) return;
        [...new Set(boundaryWarmupFrames.map(heroFlowFramePath))].forEach(
          (href) => {
            const link = document.createElement("link");
            link.rel = "prefetch";
            link.as = "image";
            link.href = href;
            document.head.append(link);
            boundaryPrefetchLinks.push(link);
          },
        );
        section.setAttribute(
          "data-flow-prefetch-count",
          String(boundaryPrefetchLinks.length),
        );
      }, 180);
    };

    const onPreludeComplete = () => scheduleBoundaryWarmup();

    const signalCriticalReady = () => {
      if (
        criticalReady ||
        !Array.from({ length: criticalFrameCount }, (_, index) => index).every(
          (index) => isLoaded(loadedFrames[index]),
        )
      ) {
        return;
      }

      criticalReady = true;
      section.setAttribute("data-flow-critical-ready", "true");
      section.dispatchEvent(
        new CustomEvent(HERO_FLOW_CRITICAL_READY_EVENT, {
          bubbles: true,
          detail: { count: criticalFrameCount },
        }),
      );
      if (
        ["active", "full", "short", "leaving"].includes(
          document.documentElement.dataset.brandPreludeState ?? "",
        )
      ) {
        window.addEventListener(
          "lumiere:brand-prelude-complete",
          onPreludeComplete,
          { once: true },
        );
      } else {
        scheduleBoundaryWarmup();
      }
    };

    const prepareContext = () => {
      // The 720p Flow source contains the real detail. A bounded backing store
      // keeps that detail crisp without manufacturing empty pixels or exhausting
      // iPhone memory at DPR 3.
      const pixelRatio = Math.min(
        window.devicePixelRatio || 1,
        compact ? 1.15 : 1.25,
      );
      const width = Math.max(1, Math.round(canvas.clientWidth * pixelRatio));
      const height = Math.max(1, Math.round(canvas.clientHeight * pixelRatio));

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      const context = canvas.getContext("2d", { alpha: false });
      if (!context) return null;
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";
      canvas.dataset.flowPixelRatio = pixelRatio.toFixed(2);
      return { context, height, width };
    };

    const drawCover = (
      context: CanvasRenderingContext2D,
      image: HTMLImageElement,
      index: number,
      width: number,
      height: number,
      alpha = 1,
    ) => {
      const chapter = Math.floor(index / HERO_FLOW_FRAMES_PER_CHAPTER);
      // The wide Flow masters remain untouched. On a portrait viewport we
      // art-direct the crop toward the embroidery/model instead of chopping
      // the subject with a generic 50/50 cover crop.
      let focalX = 0.5;
      if (portrait && compact) {
        if (index >= 84 && index <= 108) {
          focalX = 0.5 + ((index - 84) / 24) * 0.19;
        } else if (index > 108 && index < 180) {
          focalX = 0.69;
        } else if (index >= 180 && index <= 204) {
          focalX = 0.69 - ((index - 180) / 24) * 0.05;
        } else {
          focalX = [0.5, 0.69, 0.64][chapter] ?? 0.5;
        }
      }

      const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
      const drawWidth = image.naturalWidth * scale;
      const drawHeight = image.naturalHeight * scale;
      const x = (width - drawWidth) * focalX;
      const y = (height - drawHeight) / 2;

      context.globalAlpha = alpha;
      context.drawImage(image, x, y, drawWidth, drawHeight);
      context.globalAlpha = 1;
    };

    const evictDecodedFrames = (protectedFrames: Set<number>) => {
      const decoded = loadedFrames
        .map((image, index) => ({ image, index, used: frameUse[index] }))
        .filter(
          (entry): entry is { image: HTMLImageElement; index: number; used: number } =>
            isLoaded(entry.image),
        );

      if (decoded.length <= decodedFrameLimit) return;
      decoded
        .filter(({ index }) => !protectedFrames.has(index))
        .sort((left, right) => left.used - right.used)
        .slice(0, decoded.length - decodedFrameLimit)
        .forEach(({ image, index }) => {
          image.onload = null;
          image.onerror = null;
          image.removeAttribute("src");
          loadedFrames[index] = undefined;
          frameUse[index] = 0;
        });
    };

    const pumpFrameQueue = () => {
      if (disposed) return;
      while (activeLoads < concurrentLoadLimit && frameQueue.length > 0) {
        const index = frameQueue.shift();
        if (index === undefined) return;
        queuedFrames.delete(index);
        if (
          loadedFrames[index] ||
          loadingFrames.has(index) ||
          failedFrames.has(index)
        ) {
          continue;
        }

        const image = new window.Image();
        image.decoding = "async";
        image.fetchPriority = index < 3 ? "high" : "auto";
        loadingFrames.add(index);
        activeLoads += 1;
        image.onload = () => {
          if (disposed) return;
          const finalize = () => {
            activeLoads = Math.max(0, activeLoads - 1);
            if (disposed) return;
            loadingFrames.delete(index);
            loadedFrames[index] = image;
            frameUse[index] = ++useCounter;
            if (index === 0) {
              section.setAttribute("data-flow-sequence-ready", "true");
            }
            signalCriticalReady();
            const currentFloor = Math.floor(flowCurrentFrame.current);
            const currentCeil = Math.ceil(flowCurrentFrame.current);
            evictDecodedFrames(new Set([currentFloor, currentCeil]));
            if (Math.abs(index - flowCurrentFrame.current) <= 1) {
              flowFrameDrawer.current(flowCurrentFrame.current);
            }
            pumpFrameQueue();
          };

          // `load` already gives drawImage a usable source. Explicitly decoding
          // every neighbour created avoidable main-thread pressure in WebKit.
          finalize();
        };
        image.onerror = () => {
          activeLoads = Math.max(0, activeLoads - 1);
          loadingFrames.delete(index);
          failedFrames.add(index);
          if (!disposed) {
            section.setAttribute("data-flow-sequence-error", String(index));
            if (index < criticalFrameCount) {
              section.dispatchEvent(
                new CustomEvent(HERO_FLOW_CRITICAL_ERROR_EVENT, {
                  bubbles: true,
                  detail: { index },
                }),
              );
            }
          }
          pumpFrameQueue();
        };
        image.src = heroFlowFramePath(index);
      }
    };

    const loadFrame = (index: number, priority = false) => {
      if (
        index < 0 ||
        index >= HERO_FLOW_FRAME_COUNT ||
        loadedFrames[index] ||
        loadingFrames.has(index) ||
        queuedFrames.has(index) ||
        failedFrames.has(index)
      ) {
        return;
      }

      queuedFrames.add(index);
      if (priority) frameQueue.unshift(index);
      else frameQueue.push(index);
      pumpFrameQueue();
    };

    const primeFrameWindow = (requestedIndex: number) => {
      const center = Math.round(requestedIndex);
      // Drop stale queued work after a momentum jump. In-flight requests finish,
      // while the current target and its neighbours become the next decode work.
      frameQueue = frameQueue.filter(
        (index) => index === 0 || Math.abs(index - center) <= preloadRadius * 2,
      );
      queuedFrames.clear();
      frameQueue.forEach((index) => queuedFrames.add(index));
      loadFrame(center, true);
      for (let distance = 1; distance <= preloadRadius; distance += 1) {
        loadFrame(center + distance);
        loadFrame(center - distance);
      }
    };

    const renderFrame = (requestedIndex: number) => {
      const requested = Math.max(
        0,
        Math.min(HERO_FLOW_FRAME_COUNT - 1, requestedIndex),
      );
      const lowerIndex = Math.floor(requested);
      const upperIndex = Math.ceil(requested);
      const lower = loadedFrames[lowerIndex];
      const upper = loadedFrames[upperIndex];
      const prepared = prepareContext();
      if (!prepared) return;
      const { context, height, width } = prepared;

      let firstImage = lower;
      let firstIndex = lowerIndex;
      if (!isLoaded(firstImage)) {
        for (let distance = 1; distance <= preloadRadius * 2; distance += 1) {
          const before = loadedFrames[lowerIndex - distance];
          const after = loadedFrames[lowerIndex + distance];
          if (isLoaded(before)) {
            firstImage = before;
            firstIndex = lowerIndex - distance;
            break;
          }
          if (isLoaded(after)) {
            firstImage = after;
            firstIndex = lowerIndex + distance;
            break;
          }
        }
      }

      if (!isLoaded(firstImage)) return;
      frameUse[firstIndex] = ++useCounter;
      context.clearRect(0, 0, width, height);
      drawCover(context, firstImage, firstIndex, width, height);

      const blend = requested - lowerIndex;
      if (
        upperIndex !== lowerIndex &&
        blend > 0 &&
        isLoaded(upper)
      ) {
        frameUse[upperIndex] = ++useCounter;
        drawCover(context, upper, upperIndex, width, height, blend);
      }

      canvas.dataset.flowFrame = requested.toFixed(2);
      canvas.dataset.flowDrawnFrame = String(firstIndex);
      const source = heroFlowFrameSource(firstIndex);
      canvas.dataset.flowSourceChapter = String(source.chapterIndex + 1);
      canvas.dataset.flowSourceFrame = String(source.sourceFrame);
      canvas.dataset.flowSmoothing = context.imageSmoothingQuality;
    };

    const drawFrame = (requestedIndex: number) => {
      const requested = Math.max(
        0,
        Math.min(HERO_FLOW_FRAME_COUNT - 1, requestedIndex),
      );
      flowCurrentFrame.current = requested;
      pendingFrame = requested;
      // Expose the scroll playhead independently from the last decoded image.
      // This keeps QA/telemetry truthful even while a target frame is decoding.
      canvas.dataset.flowFrame = requested.toFixed(2);
      primeFrameWindow(requested);

      if (drawFrameRequest !== null) return;
      drawFrameRequest = window.requestAnimationFrame(() => {
        drawFrameRequest = null;
        renderFrame(pendingFrame);
      });
    };

    flowFrameDrawer.current = drawFrame;
    section.setAttribute("data-flow-device", compact ? "compact" : "wide");
    section.setAttribute("data-flow-cache-limit", String(decodedFrameLimit));
    section.setAttribute("data-flow-critical-count", String(criticalFrameCount));
    canvas.dataset.flowComposition = portrait && compact ? "portrait" : "wide";
    primeFrameWindow(0);

    const resizeObserver = new ResizeObserver(() => {
      if (resizeFrameRequest !== null) {
        window.cancelAnimationFrame(resizeFrameRequest);
      }
      resizeFrameRequest = window.requestAnimationFrame(() => {
        resizeFrameRequest = null;
        drawFrame(flowCurrentFrame.current);
      });
    });
    resizeObserver.observe(canvas);

    return () => {
      disposed = true;
      flowFrameDrawer.current = () => undefined;
      section.removeAttribute("data-flow-sequence-ready");
      section.removeAttribute("data-flow-sequence-error");
      section.removeAttribute("data-flow-critical-ready");
      section.removeAttribute("data-flow-critical-count");
      section.removeAttribute("data-flow-prefetch-count");
      section.removeAttribute("data-flow-device");
      section.removeAttribute("data-flow-cache-limit");
      resizeObserver.disconnect();
      window.removeEventListener(
        "lumiere:brand-prelude-complete",
        onPreludeComplete,
      );
      if (boundaryWarmupTimer !== null) {
        window.clearTimeout(boundaryWarmupTimer);
      }
      boundaryPrefetchLinks.forEach((link) => link.remove());
      if (drawFrameRequest !== null) window.cancelAnimationFrame(drawFrameRequest);
      if (resizeFrameRequest !== null) {
        window.cancelAnimationFrame(resizeFrameRequest);
      }
      loadedFrames.forEach((image) => {
        image?.removeAttribute("src");
      });
    };
  }, []);

  useGSAP(
    () => {
      const media = gsap.matchMedia();

      media.add("(prefers-reduced-motion: no-preference)", () => {
        const coarse = window.matchMedia("(pointer: coarse)").matches;
        const compact = window.matchMedia("(max-width: 820px)").matches;
        const incomingScale = compact ? 1.16 : 1.24;
        const incomingInset = compact ? "inset(100% 0% 0% 0%)" : "inset(0% 100% 0% 0%)";
        const scrollDistance = () =>
          `+=${Math.max(
            1,
            (root.current?.offsetHeight ?? 0) -
              (sticky.current?.offsetHeight ?? window.innerHeight),
          )}`;

        root.current?.setAttribute("data-motion-ready", "true");
        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: root.current,
            start: "top top",
            end: scrollDistance,
            // Distance creates the deliberate pace; this small catch-up only
            // smooths uneven wheel/touch events without hijacking native scroll.
            scrub: coarse ? 0.34 : 0.68,
            fastScrollEnd: false,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              if (self.progress >= 0.985) {
                root.current?.setAttribute("data-flow-complete", "true");
              } else {
                root.current?.removeAttribute("data-flow-complete");
              }
            },
          },
          defaults: { ease: "none" },
        });

        gsap.set("[data-film-frame]:not([data-film-frame='thread'])", {
          autoAlpha: 0,
          scale: incomingScale,
          clipPath: incomingInset,
        });
        gsap.set("[data-film-copy]:not([data-film-copy='opening'])", {
          autoAlpha: 0,
          y: 34,
        });
        gsap.set("[data-thread-segment]", { scaleX: 0 });
        gsap.set("[data-film-index]:not([data-film-index='01'])", { autoAlpha: 0 });
        gsap.set("[data-film-sweep]", { xPercent: -135, autoAlpha: compact ? 0.22 : 0.34 });

        const flowPlayhead = { frame: 0 };
        gsap.set("[data-flow-scrub]", {
          scale: compact ? 1.006 : 1.018,
          xPercent: 0,
          transformOrigin: "50% 50%",
        });

        const frameMoves = [
          { key: "thread", start: 0, duration: 0.3, scale: compact ? 1.18 : 1.28, x: -4, y: 1 },
          { key: "needle", start: 0.08, duration: 0.26, scale: compact ? 1.15 : 1.22, x: 4, y: -2 },
          { key: "stitch", start: 0.34, duration: 0.26, scale: compact ? 1.14 : 1.2, x: -4, y: 2 },
          { key: "drape", start: 0.64, duration: 0.22, scale: compact ? 1.1 : 1.15, x: 3, y: -1 },
          { key: "reveal", start: 0.86, duration: 0.14, scale: compact ? 1.06 : 1.1, x: -2, y: 1 },
        ] as const;

        frameMoves.forEach((move) => {
          gsap.set(
            `[data-film-frame='${move.key}'] .thread-film-picture--primary`,
            { scale: move.scale, xPercent: move.x, yPercent: move.y },
          );
        });

        timeline
          .fromTo(
            ".thread-film-frames",
            { scale: 1.07, xPercent: -2.2 },
            { scale: 0.99, xPercent: 2.2, duration: 1 },
            0,
          )
          .fromTo(
            ".thread-film-shade",
            { autoAlpha: 0.84 },
            { autoAlpha: 1, duration: 1 },
            0,
          )
          .fromTo(
            ".thread-film-grain",
            { rotation: 4.5, scale: 1 },
            { rotation: 9, scale: 1.035, duration: 1 },
            0,
          )
          .to(
            "[data-film-sweep]",
            { xPercent: 135, autoAlpha: compact ? 0.14 : 0.24, duration: 1 },
            0,
          );

        timeline
          .to(
            flowPlayhead,
            {
              frame: HERO_FLOW_FRAMES_PER_CHAPTER - 1,
              duration: 0.22,
              ease: "none",
              onUpdate: () => flowFrameDrawer.current(flowPlayhead.frame),
            },
            0.08,
          )
          .to(
            flowPlayhead,
            {
              frame: HERO_FLOW_FRAMES_PER_CHAPTER * 2 - 1,
              duration: 0.22,
              ease: "none",
              onUpdate: () => flowFrameDrawer.current(flowPlayhead.frame),
            },
            0.36,
          )
          .to(
            flowPlayhead,
            {
              frame: HERO_FLOW_FRAME_COUNT - 1,
              duration: 0.22,
              ease: "none",
              onUpdate: () => flowFrameDrawer.current(flowPlayhead.frame),
            },
            0.64,
          )
          .to(
            "[data-flow-scrub]",
            {
              scale: 1,
              xPercent: 0,
              duration: 0.86,
            },
            0,
          )
          .to(
            "[data-flow-scrub]",
            { autoAlpha: 0, duration: 0.07 },
            0.86,
          );

        frameMoves.forEach((move) => {
          timeline.to(
            `[data-film-frame='${move.key}'] .thread-film-picture--primary`,
            {
              scale: 1.01,
              xPercent: move.x * -0.32,
              yPercent: move.y * -0.2,
              duration: move.duration,
            },
            move.start,
          );
        });

        const moments = [
          { at: 0.08, from: "thread", to: "needle", copy: "draw", index: "02" },
          { at: 0.34, from: "needle", to: "stitch", copy: "bind", index: "03" },
          { at: 0.64, from: "stitch", to: "drape", copy: "drape", index: "04" },
          { at: 0.86, from: "drape", to: "reveal", copy: "become", index: "05" },
        ] as const;

        timeline.to(
          "[data-film-frame='thread']",
          { scale: 0.98, duration: 0.18 },
          0,
        );

        moments.forEach((moment, index) => {
          const previousCopy = index === 0 ? "opening" : moments[index - 1].copy;
          const previousIndex = index === 0 ? "01" : moments[index - 1].index;

          timeline
            .to(
              `[data-film-frame='${moment.from}']`,
              { autoAlpha: 0, scale: 0.9, duration: 0.055 },
              moment.at,
            )
            .fromTo(
              `[data-film-frame='${moment.to}']`,
              {
                autoAlpha: 0,
                scale: incomingScale,
                clipPath: incomingInset,
                xPercent: compact ? 0 : index % 2 === 0 ? 1.2 : -1.2,
              },
              {
                autoAlpha: 1,
                scale: 1,
                clipPath: "inset(0% 0% 0% 0%)",
                xPercent: 0,
                duration: 0.075,
              },
              moment.at,
            )
            .to(
              `[data-film-copy='${previousCopy}']`,
              { autoAlpha: 0, y: -28, duration: 0.035 },
              moment.at,
            )
            .fromTo(
              `[data-film-copy='${moment.copy}']`,
              { autoAlpha: 0, y: 34 },
              { autoAlpha: 1, y: 0, duration: 0.06 },
              moment.at + 0.02,
            )
            .to(
              `[data-film-index='${previousIndex}']`,
              { autoAlpha: 0, duration: 0.05 },
              moment.at,
            )
            .to(
              `[data-film-index='${moment.index}']`,
              { autoAlpha: 1, duration: 0.05 },
              moment.at + 0.03,
            )
            .to(
              `[data-thread-segment='${index + 1}']`,
              { scaleX: 1, duration: 0.08 },
              moment.at - 0.04,
            );
        });

        timeline.to(
          "[data-film-frame='reveal']",
          { scale: 1.015, duration: 0.14 },
          0.86,
        );

        let intro: gsap.core.Timeline | null = null;
        const waitForBrandPrelude = ["full", "short", "active", "leaving"].includes(
          document.documentElement.dataset.brandPreludeState ?? "",
        );
        const startHeroIntro = () => intro?.play();
        if (window.scrollY < 12) {
          intro = gsap.timeline({
            defaults: { ease: "power3.out" },
            paused: waitForBrandPrelude,
          });
          intro
            .fromTo(
              ".thread-film-copy-opening .eyebrow",
              { autoAlpha: 0, y: 18 },
              { autoAlpha: 1, y: 0, duration: 0.55 },
              0.12,
            )
            .fromTo(
              "#film-title",
              { autoAlpha: 0, y: 72, clipPath: "inset(0 0 100% 0)" },
              { autoAlpha: 1, y: 0, clipPath: "inset(0 0 0% 0)", duration: 1.05 },
              0.2,
            )
            .fromTo(
              ".thread-scroll-cue",
              { autoAlpha: 0, y: 16 },
              { autoAlpha: 1, y: 0, duration: 0.55 },
              0.88,
            )
            .fromTo(
              "[data-film-frame='thread'] .thread-film-picture--primary",
              { scale: compact ? 1.34 : 1.52, xPercent: -8, yPercent: 3 },
              { scale: compact ? 1.24 : 1.38, xPercent: -6, yPercent: 2, duration: 1.9, ease: "power2.out" },
              0,
            )
            .fromTo(
              ".living-thread",
              { autoAlpha: 0 },
              { autoAlpha: 1, duration: 0.9 },
              0.32,
            );
        }
        if (waitForBrandPrelude) {
          window.addEventListener(
            "lumiere:brand-prelude-complete",
            startHeroIntro,
            { once: true },
          );
        }

        return () => {
          window.removeEventListener(
            "lumiere:brand-prelude-complete",
            startHeroIntro,
          );
          intro?.kill();
          timeline.kill();
          root.current?.removeAttribute("data-motion-ready");
          root.current?.removeAttribute("data-flow-complete");
        };
      });

      return () => media.revert();
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      className="thread-film thread-film--flow"
      data-header-theme="dark"
      aria-labelledby="film-title"
    >
      <div ref={sticky} className="thread-film-sticky">
        <div className="thread-film-frames">
          {frames.map((frame, index) => {
            const preservesModel = frame.key === "drape" || frame.key === "reveal";

            return (
              <div
                className={`thread-film-frame ${
                  preservesModel ? "thread-film-frame--full-look" : ""
                }`}
                data-film-frame={frame.key}
                key={frame.key}
              >
                {preservesModel && (
                  <picture className="thread-film-picture thread-film-picture--backdrop">
                    <source media="(max-width: 820px)" srcSet={frame.mobile} />
                    <img
                      className="thread-film-frame-backdrop"
                      src={frame.desktop}
                      alt=""
                      aria-hidden="true"
                      loading="lazy"
                      fetchPriority="low"
                      decoding="async"
                    />
                  </picture>
                )}
                <picture className="thread-film-picture thread-film-picture--primary">
                  <source media="(max-width: 820px)" srcSet={frame.mobile} />
                  <img
                    className={preservesModel ? "thread-film-frame-model" : undefined}
                    src={frame.desktop}
                    alt={
                      index === frames.length - 1
                        ? "A LUMIÈRE woman wearing the finished ivory and midnight-plum atelier look"
                        : ""
                    }
                    aria-hidden={index === frames.length - 1 ? undefined : true}
                    loading={index === 0 ? "eager" : "lazy"}
                    fetchPriority={index === 0 ? "high" : undefined}
                    decoding="async"
                  />
                </picture>
              </div>
            );
          })}
        </div>

        <div className="thread-flow-scrub" data-flow-scrub aria-hidden="true">
          <canvas ref={flowCanvas} width={1280} height={720} />
        </div>

        <div className="thread-film-shade" aria-hidden="true" />
        <div className="thread-film-light-sweep" data-film-sweep aria-hidden="true" />
        <div className="thread-film-ambient" aria-hidden="true">
          {Array.from({ length: 7 }, (_, index) => (
            <i key={index} />
          ))}
        </div>
        <div className="thread-film-grain" aria-hidden="true" />

        <div className="living-thread" aria-hidden="true">
          <i data-thread-segment="1" />
          <i data-thread-segment="2" />
          <i data-thread-segment="3" />
          <i data-thread-segment="4" />
          <b />
        </div>

        <div className="thread-film-index" aria-hidden="true">
          {["01", "02", "03", "04", "05"].map((number) => (
            <span data-film-index={number} key={number}>
              {number}
            </span>
          ))}
          <small>/ 05</small>
        </div>

        <div className="thread-film-copy thread-film-copy-opening">
          <div className="thread-film-copy-motion" data-film-copy="opening">
            <p className="eyebrow">The making of light</p>
            <h1 id="film-title">Before she wears the light, she makes it.</h1>
            <span className="thread-scroll-cue">
              <ArrowDown aria-hidden="true" size={15} />
              Scroll into the thread
            </span>
          </div>
        </div>

        <div className="thread-film-copy">
          <div className="thread-film-copy-motion" data-film-copy="draw">
            <p className="eyebrow">01 / Draw</p>
            <h2>A single line becomes intention.</h2>
          </div>
        </div>

        <div className="thread-film-copy">
          <div className="thread-film-copy-motion" data-film-copy="bind">
            <p className="eyebrow">02 / Bind</p>
            <h2>Her hands teach light to stay.</h2>
          </div>
        </div>

        <div className="thread-film-copy">
          <div className="thread-film-copy-motion" data-film-copy="drape">
            <p className="eyebrow">03 / Drape</p>
            <h2>Cloth remembers every touch.</h2>
          </div>
        </div>

        <div className="thread-film-copy thread-film-copy-final">
          <div className="thread-film-copy-motion" data-film-copy="become">
            <p className="eyebrow">04 / Become</p>
            <h2>LUMIÈRE</h2>
            <p className="thread-film-tagline">Woven in light.</p>
            <Link className="light-button" href="/shop?sort=newest">
              Enter the collection <ArrowRight aria-hidden="true" size={15} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
