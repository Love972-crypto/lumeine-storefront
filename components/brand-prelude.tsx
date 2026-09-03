"use client";

import type { CSSProperties } from "react";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  BRAND_PRELUDE_EXIT_MS,
  BRAND_PRELUDE_MAX_HOLD_MS,
  BRAND_PRELUDE_MIN_HOLD_MS,
  BRAND_PRELUDE_SESSION_KEY,
  BRAND_PRELUDE_SHORT_HOLD_MS,
} from "@/lib/brand-prelude";
import {
  HERO_FLOW_CRITICAL_ERROR_EVENT,
  HERO_FLOW_CRITICAL_READY_EVENT,
} from "@/lib/hero-flow";

type PreludeExitReason =
  | "ready"
  | "timeout"
  | "degraded"
  | "policy-skip"
  | "intent";
type PreludePhase = "playing" | "leaving" | "hidden";

const wordmark = Array.from("LUMIÈRE");

export function BrandPrelude() {
  const pathname = usePathname();
  const [phase, setPhase] = useState<PreludePhase>("playing");
  const [exitReason, setExitReason] = useState<PreludeExitReason | null>(null);
  const finishRef = useRef<
    ((reason: PreludeExitReason, restoreFocus?: boolean) => void) | null
  >(null);

  useEffect(() => {
    if (pathname !== "/") {
      return;
    }

    const root = document.documentElement;
    const mode = root.dataset.brandPreludeMode ?? "skip";
    let wasShown = false;
    try {
      wasShown = window.sessionStorage.getItem(BRAND_PRELUDE_SESSION_KEY) === "1";
    } catch {
      // Storage-denied sessions still get the bounded, fail-open experience.
    }
    if ((mode !== "full" && mode !== "short") || wasShown) {
      root.dataset.brandPreludeState = "skip";
      const hideTimer = window.setTimeout(() => setPhase("hidden"), 0);
      return () => window.clearTimeout(hideTimer);
    }

    let completed = false;
    let disposed = false;
    let exitTimer: number | null = null;
    let deadlineTimer: number | null = null;
    let readinessTimer: number | null = null;
    let criticalReadyHandler: EventListener | null = null;
    let criticalErrorHandler: EventListener | null = null;
    const initialInert = new Map<HTMLElement, boolean>();
    const inertTargets = Array.from(
      document.querySelectorAll<HTMLElement>(
        ".site-header, #main-content, .site-footer",
      ),
    );

    inertTargets.forEach((target) => {
      initialInert.set(target, target.inert);
      target.inert = true;
    });
    root.dataset.brandPreludeState = "active";
    const preludeStartedAt =
      performance.getEntriesByName("lumiere-prelude-start").at(-1)?.startTime ??
      performance.now();

    const unlockPage = () => {
      inertTargets.forEach((target) => {
        target.inert = initialInert.get(target) ?? false;
      });
      if (root.dataset.brandPreludeState === "active") {
        root.dataset.brandPreludeState = "leaving";
      }
    };

    const clearCriticalListeners = () => {
      if (criticalReadyHandler) {
        window.removeEventListener(
          HERO_FLOW_CRITICAL_READY_EVENT,
          criticalReadyHandler,
        );
      }
      if (criticalErrorHandler) {
        window.removeEventListener(
          HERO_FLOW_CRITICAL_ERROR_EVENT,
          criticalErrorHandler,
        );
      }
      criticalReadyHandler = null;
      criticalErrorHandler = null;
    };

    const finish = (
      reason: PreludeExitReason,
      restoreFocus = false,
    ) => {
      if (completed || disposed) return;
      completed = true;
      if (deadlineTimer !== null) window.clearTimeout(deadlineTimer);
      if (readinessTimer !== null) window.clearTimeout(readinessTimer);
      clearCriticalListeners();
      unlockPage();
      setExitReason(reason);
      setPhase("leaving");
      try {
        window.sessionStorage.setItem(BRAND_PRELUDE_SESSION_KEY, "1");
      } catch {
        // A private browsing policy may deny storage; the fail-open still wins.
      }
      const shouldRestoreFocus =
        restoreFocus ||
        document.activeElement?.classList.contains("brand-prelude__skip") === true;
      exitTimer = window.setTimeout(() => {
        if (disposed) return;
        root.dataset.brandPreludeState = "seen";
        root.dataset.brandPreludeMode = "skip";
        setPhase("hidden");
        performance.mark("lumiere-prelude-end");
        window.dispatchEvent(
          new CustomEvent("lumiere:brand-prelude-complete", {
            detail: { reason },
          }),
        );
        if (shouldRestoreFocus) {
          document.querySelector<HTMLElement>("#main-content")?.focus({
            preventScroll: true,
          });
        }
      }, BRAND_PRELUDE_EXIT_MS);
    };
    finishRef.current = finish;

    const elapsed = () => performance.now() - preludeStartedAt;
    const finishAfterMinimum = (reason: PreludeExitReason) => {
      const remaining = Math.max(0, BRAND_PRELUDE_MIN_HOLD_MS - elapsed());
      if (remaining === 0) finish(reason);
      else readinessTimer = window.setTimeout(() => finish(reason), remaining);
    };

    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") finish("intent", true);
    };
    window.addEventListener("keydown", onEscape);

    if (mode === "short") {
      readinessTimer = window.setTimeout(
        () => finish("policy-skip"),
        Math.max(0, BRAND_PRELUDE_SHORT_HOLD_MS - elapsed()),
      );
    } else {
      const film = document.querySelector<HTMLElement>(".thread-film--flow");
      const waitForCriticalFrames = new Promise<void>((resolve, reject) => {
        if (film?.dataset.flowCriticalReady === "true") {
          resolve();
          return;
        }

        criticalReadyHandler = () => {
          clearCriticalListeners();
          resolve();
        };
        criticalErrorHandler = () => {
          clearCriticalListeners();
          reject(new Error("Hero critical frame failed"));
        };
        window.addEventListener(HERO_FLOW_CRITICAL_READY_EVENT, criticalReadyHandler, {
          once: true,
        });
        window.addEventListener(HERO_FLOW_CRITICAL_ERROR_EVENT, criticalErrorHandler, {
          once: true,
        });
      });

      const waitForPoster = (async () => {
        const poster = document.querySelector<HTMLImageElement>(
          "[data-film-frame='thread'] .thread-film-picture--primary img",
        );
        if (!poster) throw new Error("Hero poster is missing");
        if (poster.complete && poster.naturalWidth === 0) {
          throw new Error("Hero poster failed");
        }
        if (!poster.complete || poster.naturalWidth === 0) {
          await new Promise<void>((resolve, reject) => {
            poster.addEventListener("load", () => resolve(), { once: true });
            poster.addEventListener("error", () => reject(new Error("Hero poster failed")), {
              once: true,
            });
          });
        }
        await poster.decode?.();
      })();

      const waitForFonts = document.fonts?.ready ?? Promise.resolve();
      Promise.allSettled([
        waitForCriticalFrames,
        waitForPoster,
        waitForFonts,
      ]).then((results) => {
        if (disposed) return;
        const degraded = results.some((result) => result.status === "rejected");
        finishAfterMinimum(degraded ? "degraded" : "ready");
      });

      deadlineTimer = window.setTimeout(
        () => finish("timeout"),
        Math.max(0, BRAND_PRELUDE_MAX_HOLD_MS - elapsed()),
      );
    }

    return () => {
      disposed = true;
      completed = true;
      finishRef.current = null;
      window.removeEventListener("keydown", onEscape);
      if (exitTimer !== null) window.clearTimeout(exitTimer);
      if (deadlineTimer !== null) window.clearTimeout(deadlineTimer);
      if (readinessTimer !== null) window.clearTimeout(readinessTimer);
      clearCriticalListeners();
      unlockPage();
      if (root.dataset.brandPreludeState === "leaving") {
        root.dataset.brandPreludeState = "skip";
      }
    };
  }, [pathname]);

  if (pathname !== "/" || phase === "hidden") return null;

  return (
    <section
      className={`brand-prelude brand-prelude--${phase}`}
      data-brand-prelude
      data-prelude-state={phase}
      data-prelude-exit={exitReason ?? undefined}
      aria-labelledby="brand-prelude-title"
    >
      <div className="brand-prelude__curtain">
        <div className="brand-prelude__aura" aria-hidden="true" />
        <div className="brand-prelude__thread" aria-hidden="true">
          <i />
        </div>
        <div className="brand-prelude__lockup" aria-hidden="true">
          <span className="brand-prelude__edition">Maison de lumière · 2026</span>
          <p className="brand-prelude__wordmark">
            {wordmark.map((letter, index) => (
              <span
                key={`${letter}-${index}`}
                style={{ "--letter-index": index } as CSSProperties}
              >
                {letter}
              </span>
            ))}
          </p>
          <span className="brand-prelude__tagline">Woven in light.</span>
          <span className="brand-prelude__progress"><i /></span>
        </div>
        <span className="brand-prelude__counter" aria-hidden="true">I / III</span>
      </div>
      <span
        id="brand-prelude-title"
        className="sr-only"
        role="status"
        aria-live="polite"
      >
        LUMIÈRE — Woven in light. Preparing the first look.
      </span>
      <button
        className="brand-prelude__skip"
        type="button"
        onClick={() => finishRef.current?.("intent", true)}
      >
        Skip intro
      </button>
    </section>
  );
}
