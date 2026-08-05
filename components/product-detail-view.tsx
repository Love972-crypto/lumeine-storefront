"use client";

import Link from "next/link";
import { Check, ChevronLeft, ChevronRight, Heart, Minus, Plus, ShoppingBag } from "lucide-react";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { formatINR, type Product } from "@/lib/catalog-model";
import { useStore } from "@/lib/store";

const productTabs = [
  ["story", "Story"],
  ["details", "Details"],
  ["delivery", "Delivery"],
] as const;

// Gallery, variant and purchase flow adapted from 21st.dev component 7820.
export function ProductDetailView({ product }: { product: Product }) {
  const { addToCart, wishlist, toggleWishlist, hydrated, pending, error } = useStore();
  const [view, setView] = useState(0);
  const [colorId, setColorId] = useState(product.colors[0].id);
  const [size, setSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<"story" | "details" | "delivery">("story");
  const [message, setMessage] = useState("");
  const [added, setAdded] = useState(false);
  const addedTimer = useRef<number | null>(null);
  const saved = wishlist.items.some((item) => item.productSlug === product.slug);
  const views = product.alternateImage ? ["Full look", "Alternate view"] : ["Full look"];

  const add = async () => {
    if (!hydrated) return;
    if (!size) {
      setMessage("Choose a size before adding this piece.");
      return;
    }
    try {
      await addToCart(product, { colorId, size }, quantity);
      setMessage(`${product.name} was added to your Bag.`);
      setAdded(true);
    } catch {
      setMessage("This selection could not be added. Please try again.");
      return;
    }

    if (addedTimer.current !== null) {
      window.clearTimeout(addedTimer.current);
    }

    addedTimer.current = window.setTimeout(() => {
      setAdded(false);
      addedTimer.current = null;
    }, 1800);
  };

  useEffect(
    () => () => {
      if (addedTimer.current !== null) {
        window.clearTimeout(addedTimer.current);
      }
    },
    [],
  );

  const imageForView =
    product.alternateImage && view === 1 ? product.alternateImage : product.image;
  const moveTabFocus = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentId: (typeof productTabs)[number][0],
  ) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const current = productTabs.findIndex(([id]) => id === currentId);
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? productTabs.length - 1
          : (current + (event.key === "ArrowRight" ? 1 : -1) + productTabs.length) %
            productTabs.length;
    const nextId = productTabs[next][0];
    setActiveTab(nextId);
    document.getElementById(`product-tab-${nextId}`)?.focus();
  };

  return (
    <section className="product-detail product-detail-stage" aria-label={product.name}>
      <div className="product-gallery" data-route-image>
        <div className="product-main-image">
          <img
            key={`backdrop-${imageForView}`}
            className="product-main-backdrop"
            src={imageForView}
            alt=""
            aria-hidden="true"
            decoding="async"
          />
          <img
            key={`model-${imageForView}`}
            className="product-main-model model-full-frame"
            src={imageForView}
            alt={`${product.name}, ${views[view]}`}
            decoding="async"
          />
          <div className="product-image-index" aria-hidden="true">
            <span>{String(view + 1).padStart(2, "0")}</span>
            <i />
            <span>{String(views.length).padStart(2, "0")}</span>
          </div>
          <div className="product-image-caption">
            <span>Full silhouette</span>
            <span>{product.occasions.join(" / ")}</span>
          </div>
          {views.length > 1 && (
            <>
              <button
                type="button"
                className="gallery-arrow gallery-arrow-left"
                aria-label="Previous image"
                onClick={() =>
                  setView((current) => (current - 1 + views.length) % views.length)
                }
              >
                <ChevronLeft aria-hidden="true" />
              </button>
              <button
                type="button"
                className="gallery-arrow gallery-arrow-right"
                aria-label="Next image"
                onClick={() => setView((current) => (current + 1) % views.length)}
              >
                <ChevronRight aria-hidden="true" />
              </button>
            </>
          )}
        </div>
        <div className="gallery-thumbnails" aria-label="Product views">
          {views.map((label, index) => (
            <button
              key={label}
              type="button"
              aria-label={`Show ${label}`}
              aria-pressed={view === index}
              className={view === index ? "is-active" : ""}
              onClick={() => setView(index)}
            >
              <img
                className="model-full-frame"
                src={product.alternateImage && index === 1 ? product.alternateImage : product.image}
                alt=""
                loading="lazy"
                decoding="async"
              />
              <span>{label}</span>
            </button>
          ))}
        </div>
        <p className="gallery-note">
          Each frame preserves the complete look—head, hemline and footwear.
        </p>
      </div>

      <div className="product-information" data-route-reveal>
        <div className="product-edition">
          <span>Atelier release</span>
          <span>Look {product.id.replace("lum-", "")}</span>
        </div>
        <div className="product-title-row">
          <div>
            <p className="eyebrow">{product.categoryLabel}</p>
            <h1>{product.name}</h1>
          </div>
          <button
            className={`detail-wishlist ${saved ? "is-saved" : ""}`}
            type="button"
            onClick={() => void toggleWishlist(product, colorId, size || undefined)}
            aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
            aria-pressed={saved}
            disabled={!hydrated || pending}
          >
            <Heart aria-hidden="true" fill={saved ? "currentColor" : "none"} />
          </button>
        </div>
        <div className="detail-price">
          <span>{formatINR(product.price)}</span>
          {product.compareAt && <del>{formatINR(product.compareAt)}</del>}
          <small>Inclusive of all taxes</small>
        </div>
        <p className="product-lead">{product.description}</p>
        <div className="product-signals" aria-label="Product highlights">
          <span>Small-run release</span>
          <span>{product.fabric}</span>
          <span>{product.fit}</span>
        </div>

        <div className="product-tabs" role="tablist" aria-label="Product information">
          {productTabs.map(([id, label]) => (
            <button
              key={id}
              id={`product-tab-${id}`}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              aria-controls="product-tab-panel"
              tabIndex={activeTab === id ? 0 : -1}
              onKeyDown={(event) => moveTabFocus(event, id)}
              onClick={() => setActiveTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <div
          id="product-tab-panel"
          className="product-tab-panel"
          role="tabpanel"
          aria-labelledby={`product-tab-${activeTab}`}
        >
          {activeTab === "story" && <p>{product.description}</p>}
          {activeTab === "details" && (
            <dl>
              <div>
                <dt>Fabric</dt>
                <dd>{product.fabric}</dd>
              </div>
              <div>
                <dt>Fit</dt>
                <dd>{product.fit}</dd>
              </div>
              <div>
                <dt>Care</dt>
                <dd>{product.care}</dd>
              </div>
            </dl>
          )}
          {activeTab === "delivery" && (
            <div className="delivery-copy">
              <p>Complimentary delivery above ₹2,999. Standard dispatch in 2–4 days.</p>
              <p>Easy 7-day size exchange on unworn pieces with tags attached.</p>
            </div>
          )}
        </div>

        <fieldset className="variant-group">
          <legend>
            Colour <span>{product.colors.find((color) => color.id === colorId)?.name}</span>
          </legend>
          <div className="detail-colors">
            {product.colors.map((color) => (
              <button
                key={color.id}
                type="button"
                style={{ backgroundColor: color.value }}
                aria-label={color.name}
                aria-pressed={colorId === color.id}
                className={colorId === color.id ? "is-selected" : ""}
                onClick={() => setColorId(color.id)}
              >
                {colorId === color.id && <Check aria-hidden="true" size={13} />}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset
          className={`variant-group variant-group--size ${
            !size && message.startsWith("Choose a size") ? "is-required" : ""
          }`}
          aria-invalid={!size && message.startsWith("Choose a size")}
        >
          <legend>
            Size <Link href="/help#size-guide">Size guide</Link>
          </legend>
          <div className="detail-sizes">
            {product.sizes.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={size === option}
                className={size === option ? "is-selected" : ""}
                onClick={() => {
                  setSize(option);
                  setMessage("");
                }}
              >
                {option}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="purchase-row">
          <div className="quantity-stepper" aria-label="Quantity">
            <button
              type="button"
              aria-label="Decrease quantity"
              disabled={quantity === 1}
              onClick={() => setQuantity((value) => Math.max(1, value - 1))}
            >
              <Minus aria-hidden="true" size={16} />
            </button>
            <span aria-live="polite">{quantity}</span>
            <button
              type="button"
              aria-label="Increase quantity"
              disabled={quantity === 10}
              onClick={() => setQuantity((value) => Math.min(10, value + 1))}
            >
              <Plus aria-hidden="true" size={16} />
            </button>
          </div>
          <button
            className={`primary-button add-to-bag ${added ? "is-added" : ""}`}
            type="button"
            disabled={!hydrated || pending}
            onClick={() => void add()}
          >
            {added ? (
              <>
                <Check aria-hidden="true" size={18} />
                Added to Bag
              </>
            ) : (
              <>
                <ShoppingBag aria-hidden="true" size={18} />
                Add to Bag
              </>
            )}
          </button>
        </div>
        <p className="purchase-message" role="status" aria-live="polite">
          {error || message}
        </p>
        <div className="product-assurance">
          <span>
            <b>01</b>
            Hand-finished
          </span>
          <span>
            <b>02</b>
            Size exchange
          </span>
          <span>
            <b>03</b>
            Secure demo checkout
          </span>
        </div>
      </div>
    </section>
  );
}
