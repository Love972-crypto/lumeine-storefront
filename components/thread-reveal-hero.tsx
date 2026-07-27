"use client";

import Link from "next/link";
import { ArrowDown } from "lucide-react";
import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export function ThreadRevealHero() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: root.current,
          start: "top top",
          end: "bottom bottom",
          scrub: window.matchMedia("(pointer: coarse)").matches ? true : 0.3,
          invalidateOnRefresh: true,
        },
        defaults: { ease: "none" },
      });

      timeline
        .fromTo(
          "[data-hero='macro']",
          { scale: 1.38, opacity: 1 },
          { scale: 1.05, opacity: 0, duration: 0.38 },
          0.08,
        )
        .fromTo(
          "[data-hero='detail']",
          { scale: 1.2, opacity: 0 },
          { scale: 1.02, opacity: 1, duration: 0.3 },
          0.08,
        )
        .to("[data-hero='detail']", { scale: 1.01, opacity: 0, duration: 0.34 }, 0.34)
        .fromTo(
          "[data-hero='full']",
          { scale: 1.1, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.34 },
          0.34,
        )
        .to("[data-copy='opening']", { opacity: 0, y: -20, duration: 0.16 }, 0.12)
        .fromTo(
          "[data-copy='loom']",
          { opacity: 0, y: 24 },
          { opacity: 1, y: 0, duration: 0.18 },
          0.32,
        )
        .to("[data-copy='loom']", { opacity: 0, y: -18, duration: 0.16 }, 0.55)
        .fromTo(
          "[data-copy='presence']",
          { opacity: 0, y: 24 },
          { opacity: 1, y: 0, duration: 0.18 },
          0.66,
        );
    },
    { scope: root },
  );

  return (
    <section ref={root} className="hero-track" aria-labelledby="hero-title">
      <div className="hero-sticky">
        <div className="hero-layer" data-hero="macro">
          <picture>
            <source media="(max-width: 767px)" srcSet="/images/hero/macro-mobile.webp" />
            <img
              src="/images/hero/macro-desktop.webp"
              alt=""
              aria-hidden="true"
              fetchPriority="high"
            />
          </picture>
        </div>
        <div className="hero-layer" data-hero="detail">
          <picture>
            <source media="(max-width: 767px)" srcSet="/images/hero/detail-mobile.webp" />
            <img src="/images/hero/detail-desktop.webp" alt="" aria-hidden="true" />
          </picture>
        </div>
        <div className="hero-layer" data-hero="full">
          <picture>
            <source media="(max-width: 767px)" srcSet="/images/hero/full-mobile.webp" />
            <img
              src="/images/hero/full-desktop.webp"
              alt="A woman wearing LUMEINE's midnight-plum suit with champagne zari embroidery"
            />
          </picture>
        </div>
        <div className="hero-vignette" aria-hidden="true" />

        <div className="hero-copy hero-copy-opening" data-copy="opening">
          <p className="eyebrow">Chapter one · Light</p>
          <h1 id="hero-title">An heirloom begins with a single thread.</h1>
          <span className="scroll-prompt">
            <ArrowDown aria-hidden="true" size={15} />
            Scroll to reveal
          </span>
          <Link className="hero-fallback-link" href="/shop">
            Explore LUMEINE
          </Link>
        </div>

        <div className="hero-copy hero-copy-middle" data-copy="loom">
          <p className="eyebrow">Chapter two · Loom</p>
          <h2>Light finds its form.</h2>
        </div>

        <div className="hero-copy hero-copy-final" data-copy="presence">
          <p className="eyebrow">Chapter three · Presence</p>
          <h2>LUMEINE</h2>
          <p>Woven in light.</p>
          <Link className="light-button" href="/shop">
            Discover the collection
          </Link>
        </div>
      </div>
    </section>
  );
}
