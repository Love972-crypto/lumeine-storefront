"use client";

import { useEffect, useState } from "react";

const revealSelector = [
  "[data-site-reveal]",
  "[data-route-reveal]",
  "[data-route-image]",
  ".catalogue-route__introduction",
  ".filter-bar.catalogue-refine",
  ".catalogue-result-meta",
  ".commerce-assurance > p",
  ".cart-line--editorial",
  ".checkout-step-card",
  ".order-summary",
  ".commerce-aftercare > *",
  ".product-service-story > div:first-child",
  ".product-service-grid > article",
  ".related-products .section-heading",
  ".story-intro--manifesto > *",
  ".story-principles > article",
  ".story-quote > *",
  ".story-craft > img",
  ".story-craft__copy",
  ".story-process > ol > li",
  ".story-closing > div > .eyebrow",
  ".story-closing > div > h2",
  ".story-closing > div > p:not(.eyebrow)",
  ".help-section__heading",
  ".help-service-card",
  ".care-grid > article",
  ".faq-list__items > details",
  ".help-closing > *",
  ".success-next-chapter > *",
  ".site-footer .footer-brand",
  ".site-footer .footer-campaign",
  ".site-footer .footer-links > div",
  ".site-footer .footer-wordmark",
  ".site-footer .footer-bottom",
].join(",");

const imageRevealSelector = [
  "[data-route-image]",
  ".catalogue-editorial-hero__media",
  ".story-craft > img",
].join(",");

type ConnectionNavigator = Navigator & {
  connection?: {
    saveData?: boolean;
  };
};

export function SiteMotion() {
  const [offlineMessage, setOfflineMessage] = useState("");

  useEffect(() => {
    const preventUncachedNavigation = (event: MouseEvent) => {
      if (navigator.onLine || event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!(event.target instanceof Element)) return;

      const link = event.target.closest<HTMLAnchorElement>("a[href]");
      if (!link || link.download || (link.target && link.target !== "_self")) return;

      const destination = new URL(link.href, window.location.href);
      if (destination.origin !== window.location.origin) return;

      const sameDocument =
        destination.pathname === window.location.pathname &&
        destination.search === window.location.search;
      if (sameDocument && destination.hash) return;

      event.preventDefault();
      event.stopImmediatePropagation();
      setOfflineMessage(
        "You are offline. This page is still available; reconnect before opening another page.",
      );
    };
    const clearOfflineMessage = () => setOfflineMessage("");

    document.addEventListener("click", preventUncachedNavigation, true);
    window.addEventListener("online", clearOfflineMessage);
    return () => {
      document.removeEventListener("click", preventUncachedNavigation, true);
      window.removeEventListener("online", clearOfflineMessage);
    };
  }, []);

  useEffect(() => {
    const motionPreference = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    const saveData = (navigator as ConnectionNavigator).connection?.saveData;

    if (
      motionPreference.matches ||
      saveData ||
      !("IntersectionObserver" in window)
    ) {
      document.documentElement.classList.remove("site-motion-ready");
      return;
    }

    const prepared = new WeakSet<Element>();
    const observers = new Set<Element>();

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-site-visible");
          intersectionObserver.unobserve(entry.target);
          observers.delete(entry.target);
        });
      },
      {
        rootMargin: "0px 0px -8% 0px",
        threshold: 0.08,
      },
    );

    const prepare = (element: Element) => {
      if (!(element instanceof HTMLElement) || prepared.has(element)) return;
      if (element.closest(".home-v2, .thread-film, .fashion-stage")) return;

      prepared.add(element);
      element.dataset.siteReveal = "";

      if (element.matches(imageRevealSelector)) {
        element.dataset.siteRevealKind = "image";
      }

      const parent = element.parentElement;
      if (parent) {
        const peers = Array.from(parent.children).filter(
          (child) =>
            child instanceof HTMLElement &&
            (child.matches(revealSelector) || child.hasAttribute("data-site-reveal")),
        );
        const order = peers.indexOf(element);
        element.style.setProperty(
          "--site-reveal-order",
          String(Math.max(0, Math.min(order, 5))),
        );
      }

      const bounds = element.getBoundingClientRect();
      const alreadyVisible =
        bounds.bottom > 0 && bounds.top < window.innerHeight * 0.94;

      if (alreadyVisible) {
        element.classList.add("is-site-visible");
        return;
      }

      observers.add(element);
      intersectionObserver.observe(element);
    };

    const scan = (root: ParentNode) => {
      if (root instanceof Element && root.matches(revealSelector)) {
        prepare(root);
      }
      root.querySelectorAll(revealSelector).forEach(prepare);
    };

    scan(document);
    document.documentElement.classList.add("site-motion-ready");

    const main = document.querySelector("#main-content");
    const mutationObserver = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node instanceof Element) scan(node);
        });
      });
    });

    if (main) {
      mutationObserver.observe(main, { childList: true, subtree: true });
    }

    return () => {
      mutationObserver.disconnect();
      observers.forEach((element) => intersectionObserver.unobserve(element));
      intersectionObserver.disconnect();
      document.documentElement.classList.remove("site-motion-ready");
    };
  }, []);

  return (
    <p
      className="offline-navigation-notice"
      role="status"
      aria-live="polite"
      hidden={!offlineMessage}
    >
      {offlineMessage}
    </p>
  );
}
