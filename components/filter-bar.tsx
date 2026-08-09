"use client";

import Link from "next/link";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { ProductColor } from "@/lib/catalog-model";
import type { CatalogQuery } from "@/lib/catalog-filter";
import { getCatalogState } from "@/lib/catalog-filter";

export function FilterBar({
  query,
  action,
  showCategory = true,
  showSearch = true,
  colourOptions,
}: {
  query: CatalogQuery;
  action: string;
  showCategory?: boolean;
  showSearch?: boolean;
  colourOptions: ProductColor[];
}) {
  const titleId = useId();
  const sheetId = useId();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLFormElement>(null);
  const state = getCatalogState(query);
  const stateKey = [
    state.q,
    state.category,
    state.occasion,
    state.size,
    state.color,
    state.max,
    state.sort,
  ].join("|");
  const activeFilterCount = [
    state.q,
    state.category,
    state.occasion,
    state.size,
    state.color,
    state.max,
  ].filter(Boolean).length;

  useEffect(() => {
    const media = window.matchMedia("(max-width: 820px)");
    const sync = () => {
      setIsMobile(media.matches);
      if (!media.matches) setMobileOpen(false);
    };
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!mobileOpen || !isMobile) return;
    const sheet = sheetRef.current;
    const opener = triggerRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusableSelector =
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';
    const focusable = () =>
      Array.from(sheet?.querySelectorAll<HTMLElement>(focusableSelector) ?? []).filter(
        (element) => element.getClientRects().length > 0,
      );
    window.requestAnimationFrame(() => focusable()[0]?.focus());

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMobileOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusable();
      if (items.length === 0) return;
      const current = items.indexOf(document.activeElement as HTMLElement);
      const next = event.shiftKey
        ? current <= 0 ? items.length - 1 : current - 1
        : current < 0 || current === items.length - 1 ? 0 : current + 1;
      event.preventDefault();
      items[next]?.focus();
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      opener?.focus();
    };
  }, [isMobile, mobileOpen]);

  return (
    <>
      <button
        ref={triggerRef}
        className="catalogue-refine-trigger"
        type="button"
        aria-expanded={mobileOpen}
        aria-controls={sheetId}
        onClick={() => setMobileOpen(true)}
      >
        <span>
          <SlidersHorizontal aria-hidden="true" size={16} strokeWidth={1.5} />
          Refine the edit
        </span>
        <b>{activeFilterCount > 0 ? `${activeFilterCount} active` : "Open"}</b>
      </button>
      {mobileOpen && isMobile && (
        <button
          className="catalogue-refine-backdrop"
          type="button"
          aria-label="Close filters"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <form
        ref={sheetRef}
        id={sheetId}
        key={stateKey}
        className={`filter-bar catalogue-refine ${mobileOpen ? "is-mobile-open" : ""}`}
        action={action}
        method="get"
        aria-label={isMobile ? undefined : "Filter collection"}
        aria-labelledby={isMobile ? titleId : undefined}
        aria-modal={isMobile && mobileOpen ? true : undefined}
        role={isMobile && mobileOpen ? "dialog" : undefined}
        hidden={isMobile && !mobileOpen}
      >
      <div className="filter-heading catalogue-refine__heading">
        <span className="catalogue-refine__title" id={titleId}>
          <SlidersHorizontal aria-hidden="true" size={16} strokeWidth={1.5} />
          Refine the edit
        </span>
        <span className="catalogue-refine__status">
          {activeFilterCount > 0
            ? `${activeFilterCount} ${activeFilterCount === 1 ? "filter" : "filters"} active`
            : "Find your silhouette"}
        </span>
        <button
          className="catalogue-refine__close"
          type="button"
          aria-label="Close filters"
          onClick={() => setMobileOpen(false)}
        >
          <X aria-hidden="true" size={19} strokeWidth={1.4} />
        </button>
      </div>

      {showSearch && (
        <label className="search-field catalogue-refine__search">
          <span className="filter-label">Find a look</span>
          <span className="catalogue-refine__search-control">
            <Search aria-hidden="true" size={15} strokeWidth={1.5} />
            <input
              type="search"
              name="q"
              defaultValue={state.q}
              placeholder="Garment, fabric, colour"
            />
          </span>
        </label>
      )}

      <div className={`catalogue-refine__fields ${showSearch ? "" : "catalogue-refine__fields--wide"}`}>
        {showCategory && (
          <label className="catalogue-refine__field">
            <span className="filter-label">Category</span>
            <select name="category" defaultValue={state.category}>
              <option value="">All categories</option>
              <option value="suit-sets">Suit sets</option>
              <option value="kurta-sets">Kurta sets</option>
              <option value="lehengas">Lehengas</option>
              <option value="fusion">Fusion</option>
              <option value="sarees">Contemporary sarees</option>
              <option value="dresses">Dresses</option>
              <option value="denim">Denim</option>
              <option value="tailoring">Tailoring</option>
              <option value="tops">Tops &amp; shirts</option>
            </select>
          </label>
        )}
        <label className="catalogue-refine__field">
          <span className="filter-label">Occasion</span>
          <select name="occasion" defaultValue={state.occasion}>
            <option value="">Every occasion</option>
            <option value="everyday">Everyday</option>
            <option value="work">Work</option>
            <option value="brunch">Brunch</option>
            <option value="evening">Evening</option>
            <option value="festive">Festive</option>
            <option value="wedding">Wedding</option>
            <option value="vacation">Vacation</option>
          </select>
        </label>
        <label className="catalogue-refine__field">
          <span className="filter-label">Size</span>
          <select name="size" defaultValue={state.size}>
            <option value="">Every size</option>
            {["XS", "S", "M", "L", "XL", "2XL", "3XL"].map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
        <label className="catalogue-refine__field">
          <span className="filter-label">Colour</span>
          <select name="color" defaultValue={state.color}>
            <option value="">Every colour</option>
            {colourOptions.map((colour) => (
              <option key={colour.id} value={colour.id}>
                {colour.name}
              </option>
            ))}
          </select>
        </label>
        <label className="catalogue-refine__field">
          <span className="filter-label">Price ceiling</span>
          <select name="max" defaultValue={state.max}>
            <option value="">Any price</option>
            <option value="5000">Under ₹5,000</option>
            <option value="10000">Under ₹10,000</option>
            <option value="15000">Under ₹15,000</option>
            <option value="25000">Under ₹25,000</option>
          </select>
        </label>
        <label className="catalogue-refine__field catalogue-refine__field--sort">
          <span className="filter-label">Order</span>
          <select name="sort" defaultValue={state.sort}>
            <option value="featured">Featured</option>
            <option value="newest">Newest</option>
            <option value="price-low">Price: low to high</option>
            <option value="price-high">Price: high to low</option>
          </select>
        </label>
      </div>

      <div className="catalogue-refine__actions">
        <button className="filter-submit" type="submit">
          Apply selection
        </button>
        <Link className="filter-clear" href={action} onClick={() => setMobileOpen(false)}>
          Clear all
        </Link>
      </div>
      </form>
    </>
  );
}
