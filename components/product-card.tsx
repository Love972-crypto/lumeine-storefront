"use client";

import Link from "next/link";
import { ArrowUpRight, Check, Heart, Plus } from "lucide-react";
import { useRef, useState } from "react";
import { formatINR, type Product } from "@/lib/catalog-model";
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
  const [selectedSize, setSelectedSize] = useState("");
  const [added, setAdded] = useState(false);
  const quickAddTriggerRef = useRef<HTMLButtonElement>(null);
  const saved = wishlist.items.some((item) => item.productSlug === product.slug);
  const hasAlternateImage = Boolean(product.alternateImage);
  const isTallCampaign = product.image.includes("/products-v2/");
  const titleId = `product-title-${product.id}`;
  const descriptorId = `product-description-${product.id}`;

  const closeQuickAdd = () => {
    setQuickAddOpen(false);
    window.requestAnimationFrame(() => quickAddTriggerRef.current?.focus());
  };

  const commitQuickAdd = async () => {
    if (!hydrated || !selectedSize) return;
    try {
      await addToCart(
        product,
        { colorId: product.colors[0].id, size: selectedSize },
        1,
      );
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
      data-testid={`product-card-${product.id}`}
      role="listitem"
      aria-labelledby={titleId}
      aria-describedby={descriptorId}
      data-site-reveal=""
    >
      <div
        className={`product-media product-card__media ${
          hasAlternateImage ? "has-alternate" : ""
        } ${isTallCampaign ? "is-tall-campaign" : ""}`}
      >
        <Link
          className="product-card__media-link"
          href={`/product/${product.slug}`}
          aria-label={`View ${product.name}`}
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
        <button
          className={`wishlist-button ${saved ? "is-saved" : ""}`}
          type="button"
          aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name}`}
          aria-pressed={saved}
          disabled={!hydrated || pending}
          onClick={() => void toggleWishlist(product, product.colors[0].id)}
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
          disabled={!hydrated || pending}
          onClick={() => setQuickAddOpen((value) => !value)}
        >
          <Plus aria-hidden="true" size={16} />
          {quickAddOpen ? "Close" : "Quick add"}
        </button>
        {quickAddOpen && (
          <div
            id={`quick-add-${product.id}`}
            className="quick-add-panel product-card__quick-add"
            aria-label={`Choose a size for ${product.name}`}
            role="group"
            onKeyDown={(event) => {
              if (event.key === "Escape") closeQuickAdd();
            }}
          >
            <div className="product-card__quick-add-heading">
              <p>Select size</p>
              <span>{product.colors[0].name}</span>
            </div>
            <div className="size-row" aria-label={`Available sizes for ${product.name}`}>
              {product.sizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  className={selectedSize === size ? "is-selected" : ""}
                  aria-pressed={selectedSize === size}
                  onClick={() => setSelectedSize(size)}
                >
                  {size}
                </button>
              ))}
            </div>
            <button
              className="quick-add-submit"
              type="button"
              disabled={!hydrated || pending || !selectedSize}
              onClick={() => void commitQuickAdd()}
              aria-live="polite"
            >
              {added ? (
                <>
                  <Check aria-hidden="true" size={15} /> Added to Bag
                </>
              ) : selectedSize ? (
                `Add size ${selectedSize}`
              ) : (
                "Choose a size"
              )}
            </button>
            {error && <p className="purchase-message" role="alert">{error}</p>}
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
                <span
                  key={color.id}
                  title={color.name}
                  style={{ backgroundColor: color.value }}
                  role="img"
                  aria-label={color.name}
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

  return (
    <div
      className="product-grid catalogue-product-grid"
      role="list"
      aria-label={`${items.length} LUMIÈRE pieces`}
    >
      {items.map((product, index) => (
        <ProductCard key={product.id} product={product} position={index + 1} />
      ))}
    </div>
  );
}
