"use client";

import Link from "next/link";
import { Check, Heart, Plus } from "lucide-react";
import { useRef, useState } from "react";
import type { Product } from "@/lib/catalog";
import { formatINR } from "@/lib/catalog";
import { useStore } from "@/lib/store";

// Interaction architecture adapted from 21st.dev component 5650.
export function ProductCard({ product }: { product: Product }) {
  const { wishlist, toggleWishlist, addToCart } = useStore();
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [selectedSize, setSelectedSize] = useState("");
  const [added, setAdded] = useState(false);
  const quickAddTriggerRef = useRef<HTMLButtonElement>(null);
  const saved = wishlist.includes(product.id);

  const commitQuickAdd = () => {
    if (!selectedSize) return;
    addToCart(
      {
        productId: product.id,
        colorId: product.colors[0].id,
        size: selectedSize,
      },
      1,
    );
    setAdded(true);
    window.setTimeout(() => {
      setAdded(false);
      setQuickAddOpen(false);
      quickAddTriggerRef.current?.focus();
    }, 1100);
  };

  return (
    <article className="product-card" data-testid={`product-card-${product.id}`}>
      <div className="product-media">
        <Link href={`/product/${product.slug}`} aria-label={`View ${product.name}`}>
          <img
            className="product-image product-image-full"
            src={product.image}
            alt={`${product.name} in ${product.colors[0].name}`}
            loading="lazy"
          />
          <img
            className="product-image product-image-detail"
            src={product.alternateImage ?? product.image}
            alt=""
            aria-hidden="true"
            loading="lazy"
          />
        </Link>
        {product.badge && <span className="product-badge">{product.badge}</span>}
        <button
          className={`wishlist-button ${saved ? "is-saved" : ""}`}
          type="button"
          aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name}`}
          aria-pressed={saved}
          onClick={() => toggleWishlist(product.id)}
        >
          <Heart aria-hidden="true" size={18} strokeWidth={1.5} fill={saved ? "currentColor" : "none"} />
        </button>
        <button
          ref={quickAddTriggerRef}
          className="quick-add-trigger"
          type="button"
          aria-expanded={quickAddOpen}
          aria-controls={`quick-add-${product.id}`}
          onClick={() => setQuickAddOpen((value) => !value)}
        >
          <Plus aria-hidden="true" size={16} />
          Quick add
        </button>
        {quickAddOpen && (
          <div
            id={`quick-add-${product.id}`}
            className="quick-add-panel"
            aria-label={`Choose a size for ${product.name}`}
          >
            <p>Select size</p>
            <div className="size-row">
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
              disabled={!selectedSize}
              onClick={commitQuickAdd}
            >
              {added ? (
                <>
                  <Check aria-hidden="true" size={15} /> Added to Bag
                </>
              ) : (
                "Add selected size"
              )}
            </button>
          </div>
        )}
      </div>
      <div className="product-copy">
        <div>
          <p>{product.categoryLabel}</p>
          <Link href={`/product/${product.slug}`}>{product.name}</Link>
        </div>
        <div className="product-price">
          <span>{formatINR(product.price)}</span>
          {product.compareAt && <del>{formatINR(product.compareAt)}</del>}
        </div>
        <div className="color-swatches" aria-label={`${product.name} colours`}>
          {product.colors.map((color) => (
            <span
              key={color.id}
              title={color.name}
              style={{ backgroundColor: color.value }}
              aria-label={color.name}
            />
          ))}
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ items }: { items: Product[] }) {
  if (items.length === 0) {
    return (
      <div className="empty-state">
        <p className="eyebrow">Nothing found</p>
        <h2>Try a wider search.</h2>
        <p>Clear a filter or explore the complete LUMEINE collection.</p>
        <Link className="text-link" href="/shop">
          View all pieces
        </Link>
      </div>
    );
  }

  return (
    <div className="product-grid">
      {items.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
