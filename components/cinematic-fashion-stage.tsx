"use client";

import Link from "next/link";
import {
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
  ScrollTrigger.config({ ignoreMobileResize: true });
}

type FashionLook = {
  slug: string;
  name: string;
  category: string;
  chapter: string;
  price: number;
  image: string;
  width: number;
  height: number;
  description: string;
  palette: {
    accent: string;
    glow: string;
    surface: string;
    text: string;
  };
};

type FashionStageStyle = CSSProperties & {
  "--fashion-stage-accent": string;
  "--fashion-stage-glow": string;
  "--fashion-stage-surface": string;
  "--fashion-stage-text": string;
  "--fashion-stage-progress": string;
};

type OrbitItemStyle = CSSProperties & {
  "--fashion-stage-orbit-index": string;
  "--fashion-stage-orbit-offset": string;
  "--fashion-stage-orbit-distance": string;
};

const looks: FashionLook[] = [
  {
    slug: "astra-opal-sculpted-mini",
    name: "Astra Opal Sculpted Mini",
    category: "The Gen Z Edit",
    chapter: "Future light",
    price: 9990,
    image: "/images/products-v4/39-astra-opal-sculpted-mini.webp",
    width: 864,
    height: 1821,
    description:
      "Opalescent satin catches every colour in the room, carved into a sharp after-dark silhouette.",
    palette: {
      accent: "#BBDCF0",
      glow: "#759FBD",
      surface: "#101820",
      text: "#F7F2E9",
    },
  },
  {
    slug: "flux-low-rise-denim-set",
    name: "Flux Low-Rise Denim Set",
    category: "The Gen Z Edit",
    chapter: "Indigo velocity",
    price: 9990,
    image: "/images/products-v4/47-flux-low-rise-denim-set.webp",
    width: 1003,
    height: 1568,
    description:
      "Washed charcoal denim returns to a low rise through a fitted vest and an extra-long bootcut.",
    palette: {
      accent: "#8EA2B7",
      glow: "#354D68",
      surface: "#0E151D",
      text: "#F1F5F7",
    },
  },
  {
    slug: "raahi-pistachio-palazzo-suit",
    name: "Raahi Pistachio Palazzo Suit",
    category: "The Festive Atelier",
    chapter: "Quiet opulence",
    price: 15990,
    image: "/images/products-v2/32-raahi-wine-anarkali.webp?v=2",
    width: 941,
    height: 1672,
    description:
      "Muted pistachio meets wine botanicals, scattered butis, and an organza dupatta made to move.",
    palette: {
      accent: "#BBC19C",
      glow: "#6D7552",
      surface: "#11150E",
      text: "#F7F4E8",
    },
  },
  {
    slug: "rouge-opera-draped-mini",
    name: "Rouge Opera Draped Mini",
    category: "The Gen Z Edit",
    chapter: "Red movement",
    price: 8490,
    image: "/images/products-v4/41-rouge-opera-draped-mini.webp",
    width: 864,
    height: 1821,
    description:
      "Opera-red satin falls from one shoulder in a single dramatic gesture, finished with a sculpted rose.",
    palette: {
      accent: "#E05A68",
      glow: "#8B1E2D",
      surface: "#1B090E",
      text: "#FFF1EA",
    },
  },
  {
    slug: "dynasty-oversized-power-suit",
    name: "Dynasty Oversized Power Suit",
    category: "The Gen Z Edit",
    chapter: "New authority",
    price: 17990,
    image: "/images/products-v4/46-dynasty-oversized-power-suit.webp",
    width: 1003,
    height: 1568,
    description:
      "A maximal plum shoulder meets an extra-wide leg, balancing presence with deliberate ease.",
    palette: {
      accent: "#C893A8",
      glow: "#6B2F45",
      surface: "#170F16",
      text: "#F7F2E9",
    },
  },
  {
    slug: "nysa-wine-satin-saree",
    name: "Nysa Wine Satin Saree",
    category: "Indian After Dark",
    chapter: "Liquid wine",
    price: 12990,
    image: "/images/products-v3/36-nysa-wine-satin-saree.webp",
    width: 1024,
    height: 1820,
    description:
      "Deep-wine satin takes the saree into evening with a liquid line and no unnecessary ornament.",
    palette: {
      accent: "#C7758B",
      glow: "#6B2F45",
      surface: "#190B11",
      text: "#FFF1F0",
    },
  },
];

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const motionQuery = "(prefers-reduced-motion: no-preference)";

const compactLayoutQuery = "(max-width: 960px), (max-height: 640px)";

const pointerMotionQuery =
  "(min-width: 961px) and (min-height: 641px) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

function wrapIndex(index: number) {
  return (index + looks.length) % looks.length;
}

function getOrbitOffset(index: number, activeIndex: number) {
  const forward = (index - activeIndex + looks.length) % looks.length;
  return forward > looks.length / 2 ? forward - looks.length : forward;
}

function usePrefersReducedMotion() {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setReducedMotion(query.matches);

    updatePreference();
    query.addEventListener("change", updatePreference);

    return () => query.removeEventListener("change", updatePreference);
  }, []);

  return reducedMotion;
}

export function CinematicFashionStage() {
  const root = useRef<HTMLElement>(null);
  const stickyStage = useRef<HTMLDivElement>(null);
  const modelShell = useRef<HTMLDivElement>(null);
  const parallaxLayer = useRef<HTMLDivElement>(null);
  const modelImage = useRef<HTMLImageElement>(null);
  const backdropImage = useRef<HTMLImageElement>(null);
  const orbit = useRef<HTMLOListElement>(null);
  const details = useRef<HTMLDivElement>(null);
  const pointerFrame = useRef<number | null>(null);
  const transitionDirection = useRef(1);
  const [activeIndex, setActiveIndex] = useState(0);
  const reducedMotion = usePrefersReducedMotion();

  const activeLook = looks[activeIndex];

  const selectLook = useCallback(
    (nextIndex: number) => {
      const normalizedIndex = wrapIndex(nextIndex);
      if (normalizedIndex === activeIndex) return;

      const offset = getOrbitOffset(normalizedIndex, activeIndex);
      transitionDirection.current = offset < 0 ? -1 : 1;
      setActiveIndex(normalizedIndex);
    },
    [activeIndex],
  );

  const showPrevious = useCallback(() => {
    transitionDirection.current = -1;
    setActiveIndex((current) => wrapIndex(current - 1));
  }, []);

  const showNext = useCallback(() => {
    transitionDirection.current = 1;
    setActiveIndex((current) => wrapIndex(current + 1));
  }, []);

  useGSAP(
    () => {
      const media = gsap.matchMedia();

      media.add(motionQuery, () => {
        const compact = window.matchMedia(compactLayoutQuery).matches;
        const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
        const scrollDistance = () =>
          `+=${Math.max(
            1,
            (root.current?.offsetHeight ?? 0) -
              (stickyStage.current?.offsetHeight ?? window.innerHeight),
          )}`;
        let scrollIndex = activeIndex;
        root.current?.setAttribute("data-motion-ready", "true");
        root.current?.setAttribute(
          "data-motion-layout",
          compact ? "compact" : "spatial",
        );

        const stageTrigger = ScrollTrigger.create({
          trigger: root.current,
          start: "top top",
          end: scrollDistance,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const nextIndex = Math.min(
              looks.length - 1,
              Math.floor(self.progress * looks.length),
            );
            root.current?.style.setProperty(
              "--fashion-stage-scroll",
              self.progress.toFixed(4),
            );

            if (nextIndex === scrollIndex) return;
            transitionDirection.current = nextIndex < scrollIndex ? -1 : 1;
            scrollIndex = nextIndex;
            setActiveIndex(nextIndex);
          },
        });

        const modelTween = gsap.fromTo(
          modelShell.current,
          {
            rotation: compact ? -0.55 : -1.5,
            scale: compact ? 0.975 : 0.94,
            yPercent: compact ? 2.5 : 4,
          },
          {
            rotation: compact ? 0.55 : 1.5,
            scale: compact ? 1.02 : 1.045,
            yPercent: compact ? -2.5 : -3,
            ease: "none",
            scrollTrigger: {
              trigger: root.current,
              start: "top top",
              end: scrollDistance,
              scrub: coarsePointer ? true : compact ? 0.35 : 0.65,
              invalidateOnRefresh: true,
            },
          },
        );

        const orbitTween = compact
          ? null
          : gsap.fromTo(
              orbit.current,
              { rotation: -3, scale: 0.96 },
              {
                rotation: 3,
                scale: 1.025,
                ease: "none",
                scrollTrigger: {
                  trigger: root.current,
                  start: "top top",
                  end: scrollDistance,
                  scrub: 0.8,
                  invalidateOnRefresh: true,
                },
              },
            );

        const compactTimeline = compact
          ? gsap.timeline({
              scrollTrigger: {
                trigger: root.current,
                start: "top top",
                end: scrollDistance,
                scrub: coarsePointer ? true : 0.45,
                invalidateOnRefresh: true,
              },
              defaults: { ease: "none" },
            })
          : null;

        if (compactTimeline) {
          const backdropShell = root.current?.querySelector<HTMLElement>(
            ".fashion-stage-backdrop",
          );
          const auroraShapes = root.current
            ? Array.from(
                root.current.querySelectorAll<HTMLElement>(
                  ".fashion-stage-aurora i",
                ),
              )
            : [];

          if (backdropShell) {
            compactTimeline.fromTo(
              backdropShell,
              { xPercent: -1.6, scale: 1.025 },
              { xPercent: 1.6, scale: 1, duration: 1 },
              0,
            );
          }

          compactTimeline
            .fromTo(
              details.current,
              { y: 12 },
              { y: -10, duration: 1 },
              0,
            )
            .fromTo(
              auroraShapes,
              {
                xPercent: (index) => (index % 2 === 0 ? -5 : 4),
                yPercent: (index) => (index % 2 === 0 ? 3 : -4),
              },
              {
                xPercent: (index) => (index % 2 === 0 ? 5 : -4),
                yPercent: (index) => (index % 2 === 0 ? -3 : 4),
                duration: 1,
                stagger: 0.02,
              },
              0,
            );
        }

        return () => {
          stageTrigger.kill();
          modelTween.kill();
          orbitTween?.kill();
          compactTimeline?.kill();
          root.current?.removeAttribute("data-motion-ready");
          root.current?.removeAttribute("data-motion-layout");
          root.current?.style.removeProperty("--fashion-stage-scroll");
        };
      });

      media.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set([modelShell.current, parallaxLayer.current, orbit.current], {
          clearProps: "transform",
        });
      });

      return () => media.revert();
    },
    { scope: root },
  );

  useGSAP(
    () => {
      const media = gsap.matchMedia();

      media.add("(prefers-reduced-motion: no-preference)", () => {
        const direction = transitionDirection.current;
        const copyElements = details.current
          ? Array.from(
              details.current.querySelectorAll("[data-fashion-stage-copy]"),
            )
          : [];
        const timeline = gsap.timeline();

        timeline
          .fromTo(
            backdropImage.current,
            { autoAlpha: 0.25, scale: 1.2 },
            {
              autoAlpha: 0.8,
              scale: 1.12,
              duration: 1.05,
              ease: "power2.out",
            },
            0,
          )
          .fromTo(
            modelImage.current,
            {
              autoAlpha: 0,
              xPercent: direction * 7,
              rotation: direction * 1.2,
              scale: 0.94,
            },
            {
              autoAlpha: 1,
              xPercent: 0,
              rotation: 0,
              scale: 1,
              duration: 0.85,
              ease: "power3.out",
            },
            0.06,
          )
          .fromTo(
            copyElements,
            { autoAlpha: 0, y: 22 },
            {
              autoAlpha: 1,
              y: 0,
              duration: 0.62,
              stagger: 0.055,
              ease: "power3.out",
            },
            0.17,
          );

        return () => timeline.kill();
      });

      media.add("(prefers-reduced-motion: reduce)", () => {
        const copyElements = details.current
          ? Array.from(
              details.current.querySelectorAll("[data-fashion-stage-copy]"),
            )
          : [];

        gsap.set(
          [
            backdropImage.current,
            modelImage.current,
            ...copyElements,
          ],
          { clearProps: "all" },
        );
      });

      return () => media.revert();
    },
    {
      scope: root,
      dependencies: [activeIndex],
      revertOnUpdate: true,
    },
  );

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      showPrevious();
    }

    if (event.key === "ArrowRight") {
      event.preventDefault();
      showNext();
    }
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    if (
      reducedMotion ||
      event.pointerType === "touch" ||
      !root.current ||
      !window.matchMedia(pointerMotionQuery).matches
    ) {
      return;
    }

    const bounds = (stickyStage.current ?? root.current).getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
    const y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;

    if (pointerFrame.current !== null) {
      window.cancelAnimationFrame(pointerFrame.current);
    }

    pointerFrame.current = window.requestAnimationFrame(() => {
      root.current?.style.setProperty("--fashion-stage-pointer-x", x.toFixed(3));
      root.current?.style.setProperty("--fashion-stage-pointer-y", y.toFixed(3));

      gsap.to(parallaxLayer.current, {
        x: x * 18,
        y: y * 12,
        rotationY: x * 1.4,
        rotationX: y * -0.8,
        duration: 0.75,
        ease: "power3.out",
        overwrite: true,
      });
      gsap.to(backdropImage.current, {
        x: x * -10,
        y: y * -7,
        duration: 1,
        ease: "power3.out",
        overwrite: "auto",
      });
      gsap.to(orbit.current, {
        x: x * -7,
        y: y * -4,
        duration: 0.9,
        ease: "power3.out",
        overwrite: "auto",
      });
    });
  };

  const handlePointerLeave = () => {
    if (pointerFrame.current !== null) {
      window.cancelAnimationFrame(pointerFrame.current);
      pointerFrame.current = null;
    }

    root.current?.style.setProperty("--fashion-stage-pointer-x", "0");
    root.current?.style.setProperty("--fashion-stage-pointer-y", "0");

    if (reducedMotion || !window.matchMedia(pointerMotionQuery).matches) return;

    gsap.to([parallaxLayer.current, backdropImage.current, orbit.current], {
      x: 0,
      y: 0,
      rotationX: 0,
      rotationY: 0,
      duration: 0.9,
      ease: "power3.out",
      overwrite: "auto",
    });
  };

  const stageStyle: FashionStageStyle = {
    "--fashion-stage-accent": activeLook.palette.accent,
    "--fashion-stage-glow": activeLook.palette.glow,
    "--fashion-stage-surface": activeLook.palette.surface,
    "--fashion-stage-text": activeLook.palette.text,
    "--fashion-stage-progress": `${(activeIndex + 1) / looks.length}`,
  };

  return (
    <section
      ref={root}
      className="fashion-stage"
      data-fashion-stage=""
      data-header-theme="dark"
      data-active-index={activeIndex}
      data-active-look={activeLook.slug}
      data-reduced-motion={reducedMotion ? "true" : "false"}
      style={stageStyle}
      aria-labelledby="fashion-stage-title"
      aria-describedby="fashion-stage-intro"
      aria-roledescription="fashion carousel"
      tabIndex={-1}
      onKeyDown={handleKeyDown}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div ref={stickyStage} className="fashion-stage-sticky">
        <a className="fashion-stage-skip" href="#fashion-stage-end">
          Skip cinematic showcase
        </a>

        <div className="fashion-stage-backdrop" aria-hidden="true">
        <img
          ref={backdropImage}
          key={`backdrop-${activeLook.slug}`}
          className="fashion-stage-backdrop-image"
          data-fashion-stage-backdrop=""
          src={activeLook.image}
          alt=""
          width={activeLook.width}
          height={activeLook.height}
          loading="lazy"
          decoding="async"
        />
        </div>

        <div className="fashion-stage-aurora" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>

        <header className="fashion-stage-header">
          <p className="fashion-stage-kicker">LUMEINE / Spatial edit 01</p>
          <p className="fashion-stage-counter" aria-hidden="true">
            <span>{String(activeIndex + 1).padStart(2, "0")}</span>
            <i />
            <span>{String(looks.length).padStart(2, "0")}</span>
          </p>
        </header>

        <div className="fashion-stage-scene">
        <ol
          ref={orbit}
          className="fashion-stage-orbit"
          data-fashion-stage-orbit=""
          aria-label="Choose a featured look"
        >
          {looks.map((look, index) => {
            const offset = getOrbitOffset(index, activeIndex);
            const itemStyle: OrbitItemStyle = {
              "--fashion-stage-orbit-index": String(index),
              "--fashion-stage-orbit-offset": String(offset),
              "--fashion-stage-orbit-distance": String(Math.abs(offset)),
            };

            return (
              <li
                className="fashion-stage-orbit-item"
                data-fashion-stage-orbit-item=""
                data-state={index === activeIndex ? "active" : "inactive"}
                data-orbit-position={offset}
                style={itemStyle}
                key={look.slug}
              >
                <button
                  className="fashion-stage-thumbnail-button"
                  type="button"
                  aria-label={`Show look ${index + 1}: ${look.name}`}
                  aria-pressed={index === activeIndex}
                  onClick={() => selectLook(index)}
                >
                  <span className="fashion-stage-thumbnail-image">
                    <img
                      src={look.image}
                      alt=""
                      width={look.width}
                      height={look.height}
                      loading="lazy"
                      decoding="async"
                      style={{ objectFit: "contain" }}
                    />
                  </span>
                  <span className="fashion-stage-thumbnail-number" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <div
          ref={modelShell}
          className="fashion-stage-model-shell"
          data-fashion-stage-model=""
        >
          <div
            ref={parallaxLayer}
            className="fashion-stage-model-parallax"
            data-fashion-stage-parallax=""
          >
            <span className="fashion-stage-model-halo" aria-hidden="true" />
            <img
              ref={modelImage}
              key={activeLook.slug}
              className="fashion-stage-model-image"
              data-fashion-stage-model-image=""
              src={activeLook.image}
              alt={`Full-length view of the ${activeLook.name}`}
              width={activeLook.width}
              height={activeLook.height}
              loading="lazy"
              decoding="async"
              style={{ objectFit: "contain" }}
            />
          </div>
        </div>

        <div
          ref={details}
          className="fashion-stage-details"
          data-fashion-stage-details=""
        >
          <p
            className="fashion-stage-chapter"
            data-fashion-stage-copy=""
          >
            {activeLook.chapter}
          </p>
          <h2
            id="fashion-stage-title"
            className="fashion-stage-title"
            data-fashion-stage-copy=""
          >
            {activeLook.name}
          </h2>
          <p
            id="fashion-stage-intro"
            className="fashion-stage-description"
            data-fashion-stage-copy=""
          >
            {activeLook.description}
          </p>
          <div className="fashion-stage-meta" data-fashion-stage-copy="">
            <span>{activeLook.category}</span>
            <strong>{inr.format(activeLook.price)}</strong>
          </div>
          <Link
            className="fashion-stage-product-link"
            data-fashion-stage-copy=""
            href={`/product/${activeLook.slug}`}
          >
            <span>Enter the look</span>
            <span aria-hidden="true">↗</span>
          </Link>
        </div>
        </div>

        <footer className="fashion-stage-controls">
        <div className="fashion-stage-arrow-controls">
          <button
            className="fashion-stage-arrow fashion-stage-arrow-previous"
            type="button"
            aria-label={`Previous look: ${
              looks[wrapIndex(activeIndex - 1)].name
            }`}
            onClick={showPrevious}
          >
            <span aria-hidden="true">←</span>
            <span>Prev</span>
          </button>
          <button
            className="fashion-stage-arrow fashion-stage-arrow-next"
            type="button"
            aria-label={`Next look: ${looks[wrapIndex(activeIndex + 1)].name}`}
            onClick={showNext}
          >
            <span>Next</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>

        <ol className="fashion-stage-dock" aria-label="Featured look navigation">
          {looks.map((look, index) => (
            <li key={`dock-${look.slug}`}>
              <button
                className="fashion-stage-dock-button"
                data-state={index === activeIndex ? "active" : "inactive"}
                type="button"
                aria-label={`Go to look ${index + 1}: ${look.name}`}
                aria-current={index === activeIndex ? "true" : undefined}
                onClick={() => selectLook(index)}
              >
                <span>{String(index + 1).padStart(2, "0")}</span>
                <i aria-hidden="true" />
              </button>
            </li>
          ))}
        </ol>

        <p className="fashion-stage-gesture" aria-hidden="true">
          Drag the light / use arrow keys
        </p>
        </footer>
      </div>

      <p className="fashion-stage-live sr-only" aria-live="polite" aria-atomic="true">
        Look {activeIndex + 1} of {looks.length}: {activeLook.name},{" "}
        {inr.format(activeLook.price)}
      </p>
      <span id="fashion-stage-end" className="sr-only">
        End of cinematic showcase
      </span>
    </section>
  );
}
