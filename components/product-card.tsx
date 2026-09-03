"use client";

import Link from "next/link";
import { ArrowUpRight, Check, Heart, Plus, Scan } from "lucide-react";
import { type CSSProperties, useRef, useState, useTransition } from "react";
import { formatINR, type Product } from "@/lib/catalog-model";
import { readProductDetail } from "@/lib/commerce-client";
import { trackCommerceEvent } from "@/lib/commerce-events";
import { useStore } from "@/lib/store";

// Interaction architecture adapted from 21st.dev component 5650.
export function ProductCard({
  product,
  position,
}: {
  product: Product;
  position: number;
}) {
  const { wishlist, toggleWishlist, addToCart, hydrated, pending, error } = useStore();
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddProduct, setQuickAddProduct] = useState<Product | null>(
    product.variants ? product : null,
  );
  const [availabilityBusy, setAvailabilityBusy] = useState(false);
  const [availabilityError, setAvailabilityError] = useState("");
  const [selectedColorId, setSelectedColorId] = useState(product.colors[0]?.id ?? "");
  const [selectedSize, setSelectedSize] = useState("");
  const [added, setAdded] = useState(false);
  const [detailView, setDetailView] = useState(false);
  const quickAddTriggerRef = useRef<HTMLButtonElement>(null);
  const saved = wishlist.items.some((item) => item.productSlug === product.slug);
  const hasAlternateImage = Boolean(product.alternateImage);
  const isTallCampaign = product.image.includes("/products-v2/");
  const titleId = `product-title-${product.id}`;
  const descriptorId = `product-description-${product.id}`;
  const quickAddVariants = quickAddProduct?.variants ?? [];
  const hasVariantData = quickAddVariants.length > 0;
  const firstAvailableVariant = quickAddVariants.find((variant) => variant.inStock);
  const effectiveColorId = selectedColorId || firstAvailableVariant?.colorId || "";
  const selectedColor = (quickAddProduct?.colors ?? product.colors).find(
    (color) => color.id === effectiveColorId,
  );
  const selectedSwatch = selectedColor ?? product.colors[0];
  const selectedVariant = quickAddVariants.find(
    (variant) =>
      variant.colorId === effectiveColorId
      && variant.size === selectedSize
      && variant.inStock,
  );
  const colorIsAvailable = (colorId: string) =>
    !hasVariantData
    || quickAddVariants.some((variant) => variant.colorId === colorId && variant.inStock);
  const sizeIsAvailable = (size: string, colorId = effectiveColorId) =>
    !hasVariantData
    || quickAddVariants.some(
      (variant) => variant.colorId === colorId && variant.size === size && variant.inStock,
    );

  const closeQuickAdd = () => {
    setQuickAddOpen(false);
    window.requestAnimationFrame(() => quickAddTriggerRef.current?.focus());
  };

  const openQuickAdd = async (preferredColorId?: string) => {
    setQuickAddOpen(true);
    setAvailabilityError("");
    let detail = quickAddProduct;
    if (!detail) {
      setAvailabilityBusy(true);
      try {
        detail = await readProductDetail(product.slug);
        setQuickAddProduct(detail);
      } catch {
        setAvailabilityError("Live colour and size availability could not be loaded.");
        return;
      } finally {
        setAvailabilityBusy(false);
      }
    }

    const variants = detail.variants ?? [];
    const preferredAvailable = preferredColorId
      ? variants.some(
          (variant) => variant.colorId === preferredColorId && variant.inStock,
        )
      : false;
    const nextColorId = preferredAvailable && preferredColorId
      ? preferredColorId
      : variants.find((variant) => variant.inStock)?.colorId
        ?? detail.colors[0]?.id
        ?? "";
    setSelectedColorId(nextColorId);
    if (selectedSize && !variants.some(
      (variant) =>
        variant.colorId === nextColorId
        && variant.size === selectedSize
        && variant.inStock,
    )) {
      setSelectedSize("");
    }
  };

  const commitQuickAdd = async () => {
    if (!hydrated || !selectedSize || !effectiveColorId || !selectedVariant) {
      setAvailabilityError("Choose an available colour and size.");
      return;
    }
    try {
      await addToCart(
        quickAddProduct ?? product,
        { colorId: effectiveColorId, size: selectedSize },
        1,
      );
      trackCommerceEvent("add_to_cart", {
        item_id: product.id,
        item_name: product.name,
        price: selectedVariant.price,
        quantity: 1,
        size: selectedSize,
        colour: effectiveColorId,
        source: "quick_add",
      });
      setAdded(true);
      window.setTimeout(() => {
        setAdded(false);
        closeQuickAdd();
      }, 1100);
    } catch {
      setAdded(false);
    }
  };

  return (
    <article
      className="product-card product-card--editorial"
      style={{ "--card-selected-colour": selectedSwatch?.value ?? "#b9975b" } as CSSProperties}
      data-testid={`product-card-${product.id}`}
      role="listitem"
      aria-labelledby={titleId}
      aria-describedby={descriptorId}
      data-site-reveal=""
    >
      <div
        className={`product-media product-card__media ${
          hasAlternateImage ? "has-alternate" : ""
        } ${isTallCampaign ? "is-tall-campaign" : ""} ${
          detailView ? "is-detail-view" : ""
        }`}
        onPointerMove={(event) => {
          if (event.pointerType !== "mouse") return;
          const bounds = event.currentTarget.getBoundingClientRect();
          const x = ((event.clientX - bounds.left) / Math.max(bounds.width, 1) - 0.5) * 2;
          const y = ((event.clientY - bounds.top) / Math.max(bounds.height, 1) - 0.5) * 2;
          event.currentTarget.style.setProperty("--card-look-x", `${(-x * 5).toFixed(2)}px`);
          event.currentTarget.style.setProperty("--card-look-y", `${(-y * 4).toFixed(2)}px`);
          event.currentTarget.dataset.pointerActive = "true";
        }}
        onPointerLeave={(event) => {
          event.currentTarget.style.setProperty("--card-look-x", "0px");
          event.currentTarget.style.setProperty("--card-look-y", "0px");
          delete event.currentTarget.dataset.pointerActive;
        }}
      >
        <Link
          className="product-card__media-link"
          href={`/product/${product.slug}`}
          aria-label={`View ${product.name}`}
          onClick={() => trackCommerceEvent("select_item", {
            item_id: product.id,
            item_name: product.name,
            position,
          })}
        >
          <img
            className="product-image product-image-full model-full-frame"
            src={product.image}
            alt={`${product.name} in ${product.colors[0].name}`}
            loading="lazy"
            decoding="async"
            sizes="(max-width: 680px) 100vw, (max-width: 1100px) 50vw, 25vw"
          />
          {product.alternateImage && (
            <img
              className="product-image product-image-detail model-full-frame"
              src={product.alternateImage}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              sizes="(max-width: 680px) 100vw, (max-width: 1100px) 50vw, 25vw"
            />
          )}
        </Link>

        <div className="product-card__image-index" aria-hidden="true">
          <span>{String(position).padStart(2, "0")}</span>
          <span>LUMIÈRE</span>
        </div>
        {product.badge && <span className="product-badge">{product.badge}</span>}
        {product.alternateImage && (
          <button
            className="product-card__view-switch"
            type="button"
            aria-label={`${detailView ? "Show full look" : "Show detail view"} for ${product.name}`}
            aria-pressed={detailView}
            onClick={() => setDetailView((current) => !current)}
          >
            <Scan aria-hidden="true" size={15} strokeWidth={1.5} />
            <span>{detailView ? "Full look" : "Detail"}</span>
          </button>
        )}
        <button
          className={`wishlist-button ${saved ? "is-saved" : ""}`}
          type="button"
          aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name}`}
          aria-pressed={saved}
          disabled={!hydrated || pending}
          onClick={() => {
            if (!saved) {
              trackCommerceEvent("add_to_wishlist", {
                item_id: product.id,
                item_name: product.name,
              });
            }
            void toggleWishlist(product);
          }}
        >
          <Heart
            aria-hidden="true"
            size={18}
            strokeWidth={1.5}
            fill={saved ? "currentColor" : "none"}
          />
        </button>
        <button
          ref={quickAddTriggerRef}
          className={`quick-add-trigger ${quickAddOpen ? "is-open" : ""}`}
          type="button"
          aria-expanded={quickAddOpen}
          aria-controls={`quick-add-${product.id}`}
          aria-label={
            quickAddOpen
              ? `Close size selector for ${product.name}`
              : `Quick add ${product.name} to Bag`
          }
          disabled={!hydrated || pending || product.inStock === false}
          onClick={() => {
            if (quickAddOpen) closeQuickAdd();
            else void openQuickAdd();
          }}
        >
          <Plus aria-hidden="true" size={16} />
          {product.inStock === false ? "Unavailable" : quickAddOpen ? "Close" : "Quick add"}
        </button>
        {quickAddOpen && (
          <div
            id={`quick-add-${product.id}`}
            className="quick-add-panel product-card__quick-add"
            aria-label={`Choose a colour and size for ${product.name}`}
            role="group"
            onKeyDown={(event) => {
              if (event.key === "Escape") closeQuickAdd();
            }}
          >
            {availabilityBusy ? (
              <p className="quick-add-status" role="status">Checking live availability…</p>
            ) : availabilityError && !quickAddProduct ? (
              <div className="quick-add-error" role="alert">
                <p>{availabilityError}</p>
                <Link href={`/product/${product.slug}`}>Open the piece</Link>
              </div>
            ) : (
              <>
                <div className="product-card__quick-add-heading">
                  <p>Choose your piece</p>
                  <span>{selectedColor?.name}</span>
                </div>
                <fieldset className="quick-add-variant">
                  <legend>Colour</legend>
                  <div className="quick-add-colors">
                    {(quickAddProduct?.colors ?? product.colors).map((color) => {
                      const available = colorIsAvailable(color.id);
                      return (
                        <button
                          key={color.id}
                          type="button"
                          style={{ backgroundColor: color.value }}
                          aria-label={`${color.name}${available ? "" : " unavailable"}`}
                          aria-pressed={effectiveColorId === color.id}
                          className={effectiveColorId === color.id ? "is-selected" : ""}
                          disabled={!available}
                          onClick={() => {
                            setSelectedColorId(color.id);
                            setAvailabilityError("");
                            if (selectedSize && !sizeIsAvailable(selectedSize, color.id)) {
                              setSelectedSize("");
                            }
                          }}
                        >
                          {effectiveColorId === color.id && <Check aria-hidden="true" size={12} />}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
                <fieldset className="quick-add-variant">
                  <legend>Size</legend>
                  <div className="size-row" aria-label={`Available sizes for ${product.name}`}>
                    {(quickAddProduct?.sizes ?? product.sizes).map((size) => {
                      const available = sizeIsAvailable(size);
                      return (
                        <button
                          key={size}
                          type="button"
                          className={selectedSize === size ? "is-selected" : ""}
                          aria-label={`${size}${available ? "" : " unavailable in selected colour"}`}
                          aria-pressed={selectedSize === size}
                          disabled={!available}
                          onClick={() => {
                            setSelectedSize(size);
                            setAvailabilityError("");
                          }}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
                <button
                  className="quick-add-submit"
                  type="button"
                  disabled={!hydrated || pending || !selectedSize || !selectedVariant}
                  onClick={() => void commitQuickAdd()}
                  aria-live="polite"
                >
                  {added ? (
                    <>
                      <Check aria-hidden="true" size={15} /> Added to Bag
                    </>
                  ) : selectedSize && selectedVariant ? (
                    `Add ${selectedColor?.name}, size ${selectedSize}`
                  ) : (
                    "Choose an available size"
                  )}
                </button>
                {(availabilityError || error) && (
                  <p className="purchase-message" role="alert">{availabilityError || error}</p>
                )}
              </>
            )}
          </div>
        )}
      </div>

      <div className="product-copy product-card__copy">
        <div className="product-card__heading">
          <div>
            <p className="product-card__category">{product.categoryLabel}</p>
            <Link id={titleId} href={`/product/${product.slug}`}>
              {product.name}
            </Link>
          </div>
          <div className="product-price" aria-label={`Price ${formatINR(product.price)}`}>
            <span>{formatINR(product.price)}</span>
            {product.compareAt && <del>{formatINR(product.compareAt)}</del>}
          </div>
        </div>

        <p className="product-card__descriptor" id={descriptorId}>
          {product.fit}
        </p>

        <div className="product-card__footer">
          <div className="product-card__colours">
            <div className="color-swatches" aria-label={`${product.name} colours`}>
              {product.colors.map((color) => (
                <button
                  key={color.id}
                  title={color.name}
                  style={{ backgroundColor: color.value }}
                  type="button"
                  aria-label={`Choose ${color.name} for ${product.name}`}
                  aria-pressed={effectiveColorId === color.id}
                  disabled={!hydrated || pending || product.inStock === false}
                  onClick={() => {
                    setSelectedColorId(color.id);
                    void openQuickAdd(color.id);
                  }}
                />
              ))}
            </div>
            <span>{product.colors.map((color) => color.name).join(" / ")}</span>
          </div>
          <Link
            className="product-card__view"
            href={`/product/${product.slug}`}
            aria-label={`View details for ${product.name}`}
          >
            View piece
            <ArrowUpRight aria-hidden="true" size={13} strokeWidth={1.5} />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ items }: { items: Product[] }) {
  const pageSize = 16;
  const [visibleCount, setVisibleCount] = useState(Math.min(pageSize, items.length));
  const [revealPending, startRevealTransition] = useTransition();

  if (items.length === 0) {
    return (
      <div className="empty-state catalogue-empty-state" role="status">
        <p className="eyebrow">Nothing found</p>
        <h2>Try a wider search.</h2>
        <p>Clear a filter or explore the complete LUMIÈRE collection.</p>
        <Link className="text-link" href="/shop">
          View all pieces
        </Link>
      </div>
    );
  }

  const effectiveVisibleCount = Math.min(visibleCount, items.length);
  const visibleItems = items.slice(0, effectiveVisibleCount);

  return (
    <>
      <div
        className="product-grid catalogue-product-grid"
        role="list"
        aria-label={`${items.length} LUMIÈRE pieces`}
      >
        {visibleItems.map((product, index) => (
          <ProductCard key={product.id} product={product} position={index + 1} />
        ))}
      </div>
      {effectiveVisibleCount < items.length && (
        <div className="catalogue-load-more">
          <p role="status" aria-live="polite">
            <strong>{String(effectiveVisibleCount).padStart(2, "0")}</strong> of {String(items.length).padStart(2, "0")} pieces revealed
          </p>
          <progress max={items.length} value={effectiveVisibleCount} aria-label="Catalogue reveal progress" />
          <button
            type="button"
            aria-busy={revealPending || undefined}
            onClick={() => {
              startRevealTransition(() => {
                setVisibleCount((count) =>
                  Math.min(count + pageSize, items.length),
                );
              });
            }}
          >
            {revealPending
              ? "Revealing the next pieces…"
              : `Reveal the next ${Math.min(pageSize, items.length - effectiveVisibleCount)} pieces`}
          </button>
        </div>
      )}
    </>
  );
}
