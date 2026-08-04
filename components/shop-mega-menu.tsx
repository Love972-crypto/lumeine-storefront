"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import {
  memo,
  type FocusEvent as ReactFocusEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useRef,
} from "react";

type ShopMegaMenuProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const shopGroups = [
  {
    title: "New",
    index: "01",
    links: [
      { href: "/shop?sort=newest", label: "New arrivals" },
      { href: "/collections/gen-z-edit", label: "Gen Z edit" },
      { href: "/shop?occasion=Night+Out&sort=newest", label: "After dark" },
      { href: "/shop", label: "The complete wardrobe" },
    ],
  },
  {
    title: "Indian",
    index: "02",
    links: [
      { href: "/collections/suit-sets", label: "Suit sets" },
      { href: "/collections/sarees", label: "Contemporary sarees" },
      { href: "/collections/lehengas", label: "Lehengas" },
      { href: "/collections/kurta-sets", label: "Kurta sets" },
    ],
  },
  {
    title: "Western",
    index: "03",
    links: [
      { href: "/collections/dresses", label: "Dresses" },
      { href: "/collections/denim", label: "Denim" },
      { href: "/collections/tailoring", label: "Tailoring" },
      { href: "/collections/tops", label: "Tops & shirts" },
    ],
  },
  {
    title: "Occasion",
    index: "04",
    links: [
      { href: "/shop?occasion=Wedding+Guest", label: "Wedding guest" },
      { href: "/shop?occasion=Festive", label: "Festive" },
      { href: "/shop?occasion=Party", label: "Party" },
      { href: "/shop?occasion=Night+Out", label: "Night out" },
    ],
  },
] as const;

const menuId = "desktop-shop-mega-menu";
const triggerId = "desktop-shop-mega-trigger";

export const ShopMegaMenu = memo(function ShopMegaMenu({
  open,
  onOpenChange,
}: ShopMegaMenuProps) {
  const pathname = usePathname();
  const shopActive =
    pathname === "/shop" || pathname.startsWith("/collections/");
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeTimerRef = useRef<number | null>(null);

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current === null) return;
    window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = null;
  }, []);

  const closeMenu = useCallback(() => {
    clearCloseTimer();
    onOpenChange(false);
  }, [clearCloseTimer, onOpenChange]);

  const scheduleClose = useCallback(() => {
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      onOpenChange(false);
      closeTimerRef.current = null;
    }, 160);
  }, [clearCloseTimer, onOpenChange]);

  const focusMenuLink = useCallback((position: "first" | "last") => {
    window.requestAnimationFrame(() => {
      const links = Array.from(
        rootRef.current?.querySelectorAll<HTMLAnchorElement>(
          "[data-shop-mega-link]",
        ) ?? [],
      );
      const target = position === "first" ? links[0] : links.at(-1);
      target?.focus();
    });
  }, []);

  useEffect(() => {
    closeMenu();
  }, [pathname, closeMenu]);

  useEffect(() => {
    if (!open) return;

    const handleOutsidePointer = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !rootRef.current?.contains(event.target)
      ) {
        closeMenu();
      }
    };
    const handleResize = () => {
      if (window.matchMedia("(max-width: 960px)").matches) closeMenu();
    };

    document.addEventListener("pointerdown", handleOutsidePointer);
    window.addEventListener("resize", handleResize, { passive: true });

    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointer);
      window.removeEventListener("resize", handleResize);
    };
  }, [closeMenu, open]);

  useEffect(
    () => () => {
      clearCloseTimer();
    },
    [clearCloseTimer],
  );

  const handleRootKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      closeMenu();
      triggerRef.current?.focus();
    }
  };

  const handleTriggerKeyDown = (
    event: ReactKeyboardEvent<HTMLButtonElement>,
  ) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      clearCloseTimer();
      onOpenChange(true);
      focusMenuLink(event.key === "ArrowDown" ? "first" : "last");
    }
  };

  const handlePointerEnter = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    clearCloseTimer();
    onOpenChange(true);
  };

  const handlePointerLeave = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    scheduleClose();
  };

  const handleBlur = (event: ReactFocusEvent<HTMLDivElement>) => {
    if (
      event.relatedTarget instanceof Node &&
      event.currentTarget.contains(event.relatedTarget)
    ) {
      return;
    }
    closeMenu();
  };

  return (
    <div
      ref={rootRef}
      className="shop-mega-menu"
      data-shop-mega-menu=""
      data-state={open ? "open" : "closed"}
      onKeyDown={handleRootKeyDown}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onFocusCapture={clearCloseTimer}
      onBlurCapture={handleBlur}
    >
      <button
        ref={triggerRef}
        id={triggerId}
        className="shop-mega-menu-trigger"
        data-state={open ? "open" : "closed"}
        data-active={shopActive ? "true" : "false"}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => {
          clearCloseTimer();
          onOpenChange(!open);
        }}
        onKeyDown={handleTriggerKeyDown}
      >
        <span>Shop</span>
        <ChevronDown
          className="shop-mega-menu-trigger-icon"
          aria-hidden="true"
          size={14}
          strokeWidth={1.6}
        />
      </button>

      <div
        id={menuId}
        className="shop-mega-menu-panel"
        data-shop-mega-panel=""
        data-state={open ? "open" : "closed"}
        aria-labelledby={triggerId}
        hidden={!open}
      >
        <div className="shop-mega-menu-surface">
          <div className="shop-mega-menu-heading">
            <p>Curated wardrobe / 48 looks</p>
            <Link
              href="/shop"
              data-shop-mega-link=""
              onClick={closeMenu}
            >
              Shop everything
              <ArrowUpRight aria-hidden="true" size={15} strokeWidth={1.5} />
            </Link>
          </div>

          <nav
            className="shop-mega-menu-groups"
            aria-label="Shop departments"
          >
            {shopGroups.map((group) => (
              <section
                className="shop-mega-menu-group"
                aria-labelledby={`shop-mega-${group.index}`}
                key={group.title}
              >
                <header className="shop-mega-menu-group-heading">
                  <span aria-hidden="true">{group.index}</span>
                  <h2 id={`shop-mega-${group.index}`}>{group.title}</h2>
                </header>
                <ul>
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        data-shop-mega-link=""
                        onClick={closeMenu}
                      >
                        <span>{link.label}</span>
                        <ArrowUpRight
                          aria-hidden="true"
                          size={13}
                          strokeWidth={1.5}
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </nav>

          <Link
            className="shop-mega-menu-editorial"
            href="/product/aria-ivory-sculpted-saree"
            data-shop-mega-link=""
            onClick={closeMenu}
          >
            <span className="shop-mega-menu-editorial-media">
              <img
                src="/images/products-v3/35-aria-ivory-sculpted-saree.webp"
                alt="Model wearing the ivory Aria Sculpted Saree"
                loading="lazy"
                fetchPriority="low"
                decoding="async"
              />
              <span>Atelier study 05</span>
            </span>
            <span className="shop-mega-menu-editorial-copy">
              <small>Indian after dark</small>
              <strong>The new drape</strong>
              <span>
                Aria turns tradition into one clean, architectural line.
              </span>
              <i>
                Discover the look
                <ArrowUpRight
                  aria-hidden="true"
                  size={14}
                  strokeWidth={1.5}
                />
              </i>
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
});
