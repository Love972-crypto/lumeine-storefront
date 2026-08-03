"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Menu, Search, ShoppingBag, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { ShopMegaMenu } from "./shop-mega-menu";

const primaryLinks = [
  { href: "/shop?sort=newest", label: "New" },
  { href: "/collections/gen-z-edit", label: "Gen Z" },
  { href: "/collections/dresses", label: "Dresses" },
  { href: "/collections/sarees", label: "Sarees" },
  { href: "/collections/denim", label: "Denim" },
  { href: "/story", label: "Maison" },
];

function isCurrentPath(pathname: string, href: string) {
  const target = href.split("?")[0];
  return pathname === target;
}

export function SiteHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [overHomeHero, setOverHomeHero] = useState(pathname === "/");
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuDialogRef = useRef<HTMLDivElement>(null);
  const { cartCount, wishlist, hydrated } = useStore();

  useEffect(() => {
    let updateFrame: number | null = null;

    const update = () => {
      updateFrame = null;
      setScrolled(window.scrollY > 30);
      const probeX = Math.max(1, Math.min(window.innerWidth - 1, window.innerWidth / 2));
      const probeY = Math.max(1, Math.min(window.innerHeight - 1, window.innerHeight * 0.12, 96));
      let darkSurface = false;

      for (const element of document.elementsFromPoint(probeX, probeY)) {
        if (!(element instanceof HTMLElement) || element.closest(".site-header")) {
          continue;
        }

        const themedSurface = element.closest<HTMLElement>(
          "[data-header-theme], .thread-film, .fashion-stage",
        );

        if (!themedSurface) continue;
        darkSurface = themedSurface.dataset.headerTheme !== "light";
        break;
      }

      setOverHomeHero(darkSurface);
    };

    const scheduleUpdate = () => {
      if (updateFrame === null) {
        updateFrame = window.requestAnimationFrame(update);
      }
    };

    scheduleUpdate();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("touchmove", scheduleUpdate, { passive: true });
    window.addEventListener("touchend", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    window.addEventListener("pageshow", scheduleUpdate);
    window.addEventListener("orientationchange", scheduleUpdate);
    window.visualViewport?.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.visualViewport?.addEventListener("resize", scheduleUpdate, { passive: true });

    return () => {
      if (updateFrame !== null) window.cancelAnimationFrame(updateFrame);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("touchmove", scheduleUpdate);
      window.removeEventListener("touchend", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      window.removeEventListener("pageshow", scheduleUpdate);
      window.removeEventListener("orientationchange", scheduleUpdate);
      window.visualViewport?.removeEventListener("scroll", scheduleUpdate);
      window.visualViewport?.removeEventListener("resize", scheduleUpdate);
    };
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const dialog = menuDialogRef.current;
    const opener = menuButtonRef.current;
    const focusableSelector = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const focusable = () =>
      Array.from(dialog?.querySelectorAll<HTMLElement>(focusableSelector) ?? []).filter(
        (element) => element.getClientRects().length > 0,
      );

    const focusTask = window.requestAnimationFrame(() => focusable()[0]?.focus());
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMenuOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusable();
      if (items.length === 0) return;
      const first = items[0];
      const last = items.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(focusTask);
      document.removeEventListener("keydown", handleKeyDown);
      opener?.focus();
    };
  }, [menuOpen]);

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header
        className={`site-header ${pathname === "/" ? "is-home" : "is-inner"} ${
          scrolled ? "is-scrolled" : ""
        } ${overHomeHero ? "is-over-home-hero" : ""} ${
          megaMenuOpen ? "is-mega-open" : ""
        }`}
        data-mega-menu={megaMenuOpen ? "open" : "closed"}
      >
        <div className="header-inner">
          <button
            ref={menuButtonRef}
            className="icon-button mobile-menu-button"
            type="button"
            aria-label="Open menu"
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => {
              setMegaMenuOpen(false);
              setMenuOpen(true);
            }}
          >
            <Menu aria-hidden="true" size={21} strokeWidth={1.5} />
          </button>

          <Link
            className="wordmark"
            href="/"
            aria-label="LUMEINE home"
            aria-current={pathname === "/" ? "page" : undefined}
          >
            <span>LUMEINE</span>
            <i aria-hidden="true" />
          </Link>

          <nav className="desktop-nav" aria-label="Primary navigation">
            <ShopMegaMenu
              open={megaMenuOpen}
              onOpenChange={setMegaMenuOpen}
            />
            {primaryLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={
                  isCurrentPath(pathname, link.href) ? "page" : undefined
                }
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="header-actions">
            <Link
              className="icon-link"
              href="/search"
              aria-label="Search LUMEINE"
              aria-current={pathname === "/search" ? "page" : undefined}
            >
              <Search aria-hidden="true" size={20} strokeWidth={1.45} />
            </Link>
            <Link
              className="icon-link hide-mobile"
              href="/wishlist"
              aria-label="Wishlist"
              aria-current={pathname === "/wishlist" ? "page" : undefined}
            >
              <Heart aria-hidden="true" size={20} strokeWidth={1.45} />
              {hydrated && wishlist.length > 0 && (
                <span className="action-count">{wishlist.length}</span>
              )}
            </Link>
            <Link
              className="icon-link"
              href="/cart"
              aria-label={`Bag with ${cartCount} items`}
              aria-current={pathname === "/cart" ? "page" : undefined}
            >
              <ShoppingBag aria-hidden="true" size={20} strokeWidth={1.45} />
              {hydrated && cartCount > 0 && <span className="action-count">{cartCount}</span>}
            </Link>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div
          ref={menuDialogRef}
          id="mobile-navigation"
          className="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div className="mobile-menu-top">
            <Link className="wordmark dark-wordmark" href="/" onClick={() => setMenuOpen(false)}>
              <span>LUMEINE</span>
              <i aria-hidden="true" />
            </Link>
            <button
              className="icon-button"
              type="button"
              aria-label="Close menu"
              onClick={() => setMenuOpen(false)}
            >
              <X aria-hidden="true" size={24} strokeWidth={1.4} />
            </button>
          </div>
          <nav className="mobile-nav" aria-label="Mobile navigation">
            <Link
              href="/shop"
              aria-current={pathname === "/shop" ? "page" : undefined}
              onClick={() => setMenuOpen(false)}
            >
              Shop all
            </Link>
            {primaryLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={
                  pathname !== "/shop" && isCurrentPath(pathname, link.href)
                    ? "page"
                    : undefined
                }
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="mobile-menu-footer">
            <Link href="/wishlist" onClick={() => setMenuOpen(false)}>
              Wishlist
            </Link>
            <Link href="/help" onClick={() => setMenuOpen(false)}>
              Help & care
            </Link>
            <p>Woven in light.</p>
          </div>
        </div>
      )}
    </>
  );
}
