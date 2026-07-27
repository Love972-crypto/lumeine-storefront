"use client";

import Link from "next/link";
import { Check, ChevronLeft, ChevronRight, Heart, Minus, Plus, ShoppingBag } from "lucide-react";
import { type KeyboardEvent, useState } from "react";
import type { Product } from "@/lib/catalog";
import { formatINR } from "@/lib/catalog";
import { useStore } from "@/lib/store";

const productTabs = [
  ["story", "Story"],
  ["details", "Details"],
  ["delivery", "Delivery"],
] as const;

// Gallery, variant and purchase flow adapted from 21st.dev component 7820.
export function ProductDetailView({ product }: { product: Product }) {
  const { addToCart, wishlist, toggleWishlist } = useStore();
  const [view, setView] = useState(0);
  const [colorId, setColorId] = useState(product.colors[0].id);
  const [size, setSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<"story" | "details" | "delivery">("story");
  const [message, setMessage] = useState("");
  const saved = wishlist.includes(product.id);
  const views = product.alternateImage ? ["Full look", "Alternate view", "Detail"] : ["Full look", "Detail"];

  const add = () => {
    if (!size) {
      setMessage("Choose a size before adding this piece.");
      return;
    }
    addToCart({ productId: product.id, colorId, size }, quantity);
    setMessage(`${product.name} was added to your Bag.`);
  };

  const imageForView =
    product.alternateImage && view === 1 ? product.alternateImage : product.image;
  const isDetail = view === views.length - 1;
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
    <div className="product-detail">
      <div className="product-gallery">
        <div className={`product-main-image ${isDetail ? "is-detail" : ""}`}>
          <img
            src={imageForView}
            alt={
              isDetail
                ? `Embroidery and fabric detail of ${product.name}`
                : `${product.name}, ${views[view]}`
            }
          />
          <button
            type="button"
            className="gallery-arrow gallery-arrow-left"
            aria-label="Previous image"
            onClick={() => setView((current) => (current - 1 + views.length) % views.length)}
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
        </div>
        <div className="gallery-thumbnails" aria-label="Product views">
          {views.map((label, index) => (
            <button
              key={label}
              type="button"
              aria-label={`Show ${label}`}
              aria-pressed={view === index}
              className={`${view === index ? "is-active" : ""} ${
                index === views.length - 1 ? "is-crop" : ""
              }`}
              onClick={() => setView(index)}
            >
              <img
                src={product.alternateImage && index === 1 ? product.alternateImage : product.image}
                alt=""
              />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="product-information">
        <div className="product-title-row">
          <div>
            <p className="eyebrow">{product.categoryLabel}</p>
            <h1>{product.name}</h1>
          </div>
          <button
            className={`detail-wishlist ${saved ? "is-saved" : ""}`}
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
            aria-pressed={saved}
          >
            <Heart aria-hidden="true" fill={saved ? "currentColor" : "none"} />
          </button>
        </div>
        <div className="detail-price">
          <span>{formatINR(product.price)}</span>
          {product.compareAt && <del>{formatINR(product.compareAt)}</del>}
          <small>Inclusive of all taxes</small>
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

        <fieldset className="variant-group">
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
          <button className="primary-button add-to-bag" type="button" onClick={add}>
            <ShoppingBag aria-hidden="true" size={18} />
            Add to Bag
          </button>
        </div>
        <p className="purchase-message" role="status" aria-live="polite">
          {message}
        </p>
        <div className="product-assurance">
          <span>Hand-finished</span>
          <span>Size exchange</span>
          <span>Secure demo checkout</span>
        </div>
      </div>
    </div>
  );
}
