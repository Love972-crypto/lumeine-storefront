"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Menu, Search, ShoppingBag, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";

const primaryLinks = [
  { href: "/shop?sort=newest", label: "New Arrivals" },
  { href: "/collections/suit-sets", label: "Suit Sets" },
  { href: "/collections/lehengas", label: "Occasion" },
  { href: "/collections/teen-edit", label: "Teen Edit" },
  { href: "/story", label: "Our Story" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuDialogRef = useRef<HTMLDivElement>(null);
  const { cartCount, wishlist, hydrated } = useStore();

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 30);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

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
        }`}
      >
        <div className="header-inner">
          <button
            ref={menuButtonRef}
            className="icon-button mobile-menu-button"
            type="button"
            aria-label="Open menu"
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen(true)}
          >
            <Menu aria-hidden="true" size={21} strokeWidth={1.5} />
          </button>

          <Link className="wordmark" href="/" aria-label="LUMEINE home">
            <span>LUMEINE</span>
            <i aria-hidden="true" />
          </Link>

          <nav className="desktop-nav" aria-label="Primary navigation">
            {primaryLinks.map((link) => (
              <Link key={link.href} href={link.href}>
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="header-actions">
            <Link className="icon-link" href="/search" aria-label="Search LUMEINE">
              <Search aria-hidden="true" size={20} strokeWidth={1.45} />
            </Link>
            <Link className="icon-link hide-mobile" href="/wishlist" aria-label="Wishlist">
              <Heart aria-hidden="true" size={20} strokeWidth={1.45} />
              {hydrated && wishlist.length > 0 && (
                <span className="action-count">{wishlist.length}</span>
              )}
            </Link>
            <Link className="icon-link" href="/cart" aria-label={`Bag with ${cartCount} items`}>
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
            <Link href="/shop" onClick={() => setMenuOpen(false)}>
              Shop all
            </Link>
            {primaryLinks.map((link) => (
              <Link key={link.href} href={link.href} onClick={() => setMenuOpen(false)}>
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
