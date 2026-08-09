"use client";

import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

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

const FLOW_CHAPTERS = [
  "flow-01-thread-to-stitch",
  "flow-02-stitch-to-drape",
  "flow-03-drape-to-reveal",
] as const;
const FLOW_SOURCE_FRAMES_PER_CHAPTER = 96;
const FLOW_FRAMES_PER_CHAPTER = 48;
const FLOW_FRAME_COUNT = FLOW_CHAPTERS.length * FLOW_FRAMES_PER_CHAPTER;
const FLOW_FRAME_PATH = (index: number) => {
  const chapter = FLOW_CHAPTERS[Math.floor(index / FLOW_FRAMES_PER_CHAPTER)];
  const chapterProgress =
    (index % FLOW_FRAMES_PER_CHAPTER) / (FLOW_FRAMES_PER_CHAPTER - 1);
  const frame =
    Math.round(chapterProgress * (FLOW_SOURCE_FRAMES_PER_CHAPTER - 1)) + 1;
  return `/images/hero-flow-v2/${chapter}/frame-${String(frame).padStart(3, "0")}.webp`;
};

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
    const desktopMotion = window.matchMedia(
      "(min-width: 1024px) and (min-height: 650px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    );
    const reducedTransparency = window.matchMedia(
      "(prefers-reduced-transparency: reduce)",
    );
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection;

    if (
      !canvas ||
      !section ||
      !desktopMotion.matches ||
      reducedTransparency.matches ||
      connection?.saveData
    ) {
      return;
    }

    const loadedFrames: Array<HTMLImageElement | undefined> = new Array(
      FLOW_FRAME_COUNT,
    );
    const failedFrames = new Set<number>();
    let disposed = false;
    let preloadTimer: number | null = null;
    let nextFrameToPreload = 1;

    const isLoaded = (
      image: HTMLImageElement | undefined,
    ): image is HTMLImageElement =>
      Boolean(image?.complete && image.naturalWidth > 0);

    const drawCover = (image: HTMLImageElement, index: number) => {
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.25);
      const width = Math.max(1, Math.round(canvas.clientWidth * pixelRatio));
      const height = Math.max(1, Math.round(canvas.clientHeight * pixelRatio));

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      const context = canvas.getContext("2d", { alpha: false });
      if (!context) return;

      const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
      const drawWidth = image.naturalWidth * scale;
      const drawHeight = image.naturalHeight * scale;
      const x = (width - drawWidth) / 2;
      const y = (height - drawHeight) / 2;

      context.clearRect(0, 0, width, height);
      context.drawImage(image, x, y, drawWidth, drawHeight);
      canvas.dataset.flowFrame = String(index);
    };

    const loadFrame = (index: number) => {
      if (
        index < 0 ||
        index >= FLOW_FRAME_COUNT ||
        loadedFrames[index] ||
        failedFrames.has(index)
      ) {
        return;
      }

      const image = new window.Image();
      image.decoding = "async";
      image.onload = () => {
        if (disposed) return;
        if (index === 0) section.setAttribute("data-flow-sequence-ready", "true");
        if (index === flowCurrentFrame.current) drawCover(image, index);
      };
      image.onerror = () => {
        loadedFrames[index] = undefined;
        failedFrames.add(index);
        if (!disposed) {
          section.setAttribute("data-flow-sequence-error", String(index));
        }
      };
      image.src = FLOW_FRAME_PATH(index);
      loadedFrames[index] = image;
    };

    const drawFrame = (requestedIndex: number) => {
      const index = Math.max(
        0,
        Math.min(FLOW_FRAME_COUNT - 1, Math.round(requestedIndex)),
      );
      flowCurrentFrame.current = index;
      loadFrame(index);

      let image = loadedFrames[index];
      let drawableIndex = index;
      if (!isLoaded(image)) {
        for (let distance = 1; distance < FLOW_FRAME_COUNT; distance += 1) {
          const before = loadedFrames[index - distance];
          const after = loadedFrames[index + distance];
          if (isLoaded(before)) {
            image = before;
            drawableIndex = index - distance;
            break;
          }
          if (isLoaded(after)) {
            image = after;
            drawableIndex = index + distance;
            break;
          }
        }
      }

      if (isLoaded(image)) drawCover(image, drawableIndex);
    };

    flowFrameDrawer.current = drawFrame;
    loadFrame(0);

    const preloadBatch = () => {
      if (disposed) return;
      for (let batchIndex = 0; batchIndex < 6; batchIndex += 1) {
        if (nextFrameToPreload >= FLOW_FRAME_COUNT) return;
        loadFrame(nextFrameToPreload);
        nextFrameToPreload += 1;
      }
      preloadTimer = window.setTimeout(preloadBatch, 90);
    };
    const startPreload = () => {
      preloadTimer = window.setTimeout(preloadBatch, 650);
    };
    const handleResize = () => drawFrame(flowCurrentFrame.current);

    if (document.readyState === "complete") startPreload();
    else window.addEventListener("load", startPreload, { once: true });
    window.addEventListener("resize", handleResize, { passive: true });

    return () => {
      disposed = true;
      flowFrameDrawer.current = () => undefined;
      section.removeAttribute("data-flow-sequence-ready");
      section.removeAttribute("data-flow-sequence-error");
      if (preloadTimer !== null) window.clearTimeout(preloadTimer);
      window.removeEventListener("load", startPreload);
      window.removeEventListener("resize", handleResize);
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
            // A short catch-up on touch absorbs uneven momentum-scroll events
            // without making the garment reveal feel detached from the finger.
            scrub: coarse ? 0.24 : 0.45,
            invalidateOnRefresh: true,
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
        if (!compact) {
          gsap.set("[data-flow-scrub]", {
            scale: 1.1,
            xPercent: -2.5,
            transformOrigin: "50% 50%",
          });
        }

        const frameMoves = [
          { key: "thread", start: 0, duration: 0.19, scale: compact ? 1.24 : 1.38, x: -6, y: 2 },
          { key: "needle", start: 0.08, duration: 0.2, scale: compact ? 1.2 : 1.28, x: 5, y: -2 },
          { key: "stitch", start: 0.3, duration: 0.2, scale: compact ? 1.19 : 1.26, x: -5, y: 3 },
          { key: "drape", start: 0.52, duration: 0.2, scale: compact ? 1.14 : 1.2, x: 4, y: -2 },
          { key: "reveal", start: 0.74, duration: 0.26, scale: compact ? 1.12 : 1.18, x: -3, y: 2 },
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

        if (!compact) {
          timeline
            .to(
              flowPlayhead,
              {
                frame: FLOW_FRAMES_PER_CHAPTER - 1,
                duration: 0.3,
                ease: "none",
                onUpdate: () => flowFrameDrawer.current(flowPlayhead.frame),
              },
              0,
            )
            .to(
              flowPlayhead,
              {
                frame: FLOW_FRAMES_PER_CHAPTER * 2 - 1,
                duration: 0.22,
                ease: "none",
                onUpdate: () => flowFrameDrawer.current(flowPlayhead.frame),
              },
              0.3,
            )
            .to(
              flowPlayhead,
              {
                frame: FLOW_FRAME_COUNT - 1,
                duration: 0.22,
                ease: "none",
                onUpdate: () => flowFrameDrawer.current(flowPlayhead.frame),
              },
              0.52,
            )
            .to(
              "[data-flow-scrub]",
              {
                scale: 1,
                xPercent: 0,
                duration: 0.74,
              },
              0,
            )
            .to(
              "[data-flow-scrub]",
              { autoAlpha: 0, duration: 0.17 },
              0.74,
            );
        }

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
          { at: 0.3, from: "needle", to: "stitch", copy: "bind", index: "03" },
          { at: 0.52, from: "stitch", to: "drape", copy: "drape", index: "04" },
          { at: 0.74, from: "drape", to: "reveal", copy: "become", index: "05" },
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
              { autoAlpha: 0, scale: 0.86, duration: 0.13 },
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
                duration: 0.17,
              },
              moment.at,
            )
            .to(
              `[data-film-copy='${previousCopy}']`,
              { autoAlpha: 0, y: -28, duration: 0.09 },
              moment.at,
            )
            .fromTo(
              `[data-film-copy='${moment.copy}']`,
              { autoAlpha: 0, y: 34 },
              { autoAlpha: 1, y: 0, duration: 0.14 },
              moment.at + 0.04,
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
              { scaleX: 1, duration: 0.17 },
              moment.at - 0.04,
            );
        });

        timeline.to(
          "[data-film-frame='reveal']",
          { scale: 1.025, duration: 0.22 },
          0.78,
        );

        let intro: gsap.core.Timeline | null = null;
        if (window.scrollY < 12) {
          intro = gsap.timeline({ defaults: { ease: "power3.out" } });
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

        return () => {
          intro?.kill();
          timeline.kill();
          root.current?.removeAttribute("data-motion-ready");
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
          <div className="thread-flow-scrub" data-flow-scrub aria-hidden="true">
            <canvas ref={flowCanvas} width={1280} height={720} />
          </div>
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
