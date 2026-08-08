"use client";

import Link from "next/link";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  MapPin,
  Maximize2,
  Minus,
  Plus,
  ShoppingBag,
  X,
} from "lucide-react";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { formatINR, type Product } from "@/lib/catalog-model";
import { checkServiceability } from "@/lib/commerce-client";
import { trackCommerceEvent } from "@/lib/commerce-events";
import { getProductExperience } from "@/lib/product-experience";
import { useStore } from "@/lib/store";

const productTabs = [
  ["story", "Story"],
  ["details", "Details"],
  ["delivery", "Delivery"],
] as const;

// Gallery, variant and purchase flow adapted from 21st.dev component 7820.
export function ProductDetailView({ product }: { product: Product }) {
  const { addToCart, wishlist, toggleWishlist, hydrated, pending, error } = useStore();
  const variants = product.variants ?? [];
  const firstAvailableVariant = variants.find((variant) => variant.inStock);
  const initialColorId = firstAvailableVariant?.colorId ?? product.colors[0]?.id ?? "";
  const [view, setView] = useState(0);
  const [colorId, setColorId] = useState(initialColorId);
  const [size, setSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<"story" | "details" | "delivery">("story");
  const [message, setMessage] = useState("");
  const [added, setAdded] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [postalCode, setPostalCode] = useState("");
  const [deliveryMessage, setDeliveryMessage] = useState("");
  const [deliveryBusy, setDeliveryBusy] = useState(false);
  const addedTimer = useRef<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogCloseRef = useRef<HTMLButtonElement>(null);
  const expandTriggerRef = useRef<HTMLButtonElement>(null);
  const saved = wishlist.items.some((item) => item.productSlug === product.slug);
  const hasVariantData = variants.length > 0;
  const selectedVariant = size
    ? variants.find(
        (variant) =>
          variant.colorId === colorId && variant.size === size && variant.inStock,
      )
    : undefined;
  const selectedColour = product.colors.find((color) => color.id === colorId);
  const displayVariant = selectedVariant
    ?? variants.find((variant) => variant.colorId === colorId && variant.inStock)
    ?? firstAvailableVariant;
  const displayPrice = displayVariant?.price ?? product.price;
  const displayCompareAt = displayVariant?.compareAt ?? product.compareAt;
  const productAvailable = hasVariantData
    ? Boolean(firstAvailableVariant)
    : product.inStock !== false;
  const selectedAvailableQuantity = selectedVariant?.availableQuantity;
  const maxQuantity = Math.max(1, Math.min(10, selectedAvailableQuantity ?? 10));
  const colorIsAvailable = (candidateColorId: string) =>
    !hasVariantData
    || variants.some(
      (variant) => variant.colorId === candidateColorId && variant.inStock,
    );
  const sizeIsAvailable = (candidateSize: string, candidateColorId = colorId) =>
    !hasVariantData
    || variants.some(
      (variant) =>
        variant.colorId === candidateColorId
        && variant.size === candidateSize
        && variant.inStock,
    );
  const views = [
    { label: "Full look", image: product.image, detail: false },
    { label: "Garment detail", image: product.image, detail: true },
    ...(product.alternateImage
      ? [{ label: "Alternate view", image: product.alternateImage, detail: false }]
      : []),
  ];
  const experience = getProductExperience(product);

  const add = async () => {
    if (!hydrated) return;
    if (!size) {
      setMessage("Choose a size before adding this piece.");
      return;
    }
    if (!productAvailable || !sizeIsAvailable(size)) {
      setMessage("That size is unavailable in this colour. Choose another combination.");
      return;
    }
    try {
      await addToCart(product, { colorId, size }, quantity);
      trackCommerceEvent("add_to_cart", {
        item_id: product.id,
        item_name: product.name,
        price: selectedVariant?.price ?? product.price,
        quantity,
        size,
        colour: colorId,
      });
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

  useEffect(() => {
    trackCommerceEvent("view_item", {
      item_id: product.id,
      item_name: product.name,
      category: product.categoryLabel,
      price: product.price,
    });
  }, [product.categoryLabel, product.id, product.name, product.price]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (expanded && !dialog.open) {
      dialog.showModal();
      dialogCloseRef.current?.focus();
    } else if (!expanded && dialog.open) {
      dialog.close();
    }
  }, [expanded]);

  const estimateDelivery = async () => {
    if (!/^[1-9][0-9]{5}$/u.test(postalCode)) {
      setDeliveryMessage("Enter a valid 6-digit Indian PIN code.");
      return;
    }
    setDeliveryBusy(true);
    setDeliveryMessage("");
    try {
      const estimate = await checkServiceability(postalCode, "razorpay");
      setDeliveryMessage(
        estimate.serviceable
          ? `Estimated local delivery window: ${estimate.estimatedDays} days.`
          : "This PIN code is outside the current local serviceability simulation.",
      );
    } catch (deliveryError) {
      setDeliveryMessage(
        deliveryError instanceof Error
          ? deliveryError.message
          : "Delivery could not be checked right now.",
      );
    } finally {
      setDeliveryBusy(false);
    }
  };

  const activeView = views[view] ?? views[0];
  const imageForView = activeView.image;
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
            className={`product-main-model model-full-frame ${activeView.detail ? "product-main-model--detail" : ""}`}
            src={imageForView}
            alt={`${product.name}, ${activeView.label}`}
            decoding="async"
          />
          <div className="product-image-index" aria-hidden="true">
            <span>{String(view + 1).padStart(2, "0")}</span>
            <i />
            <span>{String(views.length).padStart(2, "0")}</span>
          </div>
          <div className="product-image-caption">
            <span>{activeView.label}</span>
            <span>{product.occasions.join(" / ")}</span>
          </div>
          <button
            ref={expandTriggerRef}
            type="button"
            className="product-image-expand"
            aria-label={`Open a larger view of ${product.name}`}
            onClick={() => setExpanded(true)}
          >
            <Maximize2 aria-hidden="true" size={15} /> View full frame
          </button>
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
          {views.map((item, index) => (
            <button
              key={`${item.label}-${item.image}`}
              type="button"
              aria-label={`Show ${item.label}`}
              aria-pressed={view === index}
              className={view === index ? "is-active" : ""}
              onClick={() => setView(index)}
            >
              <img
                className={`model-full-frame ${item.detail ? "is-detail" : ""}`}
                src={item.image}
                alt=""
                loading="lazy"
                decoding="async"
              />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
        <p className="gallery-note">
          Full silhouette, closer garment crop, and every available alternate frame.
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
            onClick={() => {
              if (!saved) {
                trackCommerceEvent("add_to_wishlist", {
                  item_id: product.id,
                  item_name: product.name,
                });
              }
              void toggleWishlist(product, colorId, size || undefined);
            }}
            aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
            aria-pressed={saved}
            disabled={!hydrated || pending}
          >
            <Heart aria-hidden="true" fill={saved ? "currentColor" : "none"} />
          </button>
        </div>

        <div className="detail-price" aria-live="polite">
          <span>{formatINR(displayPrice)}</span>
          {displayCompareAt && <del>{formatINR(displayCompareAt)}</del>}
          <small>Inclusive of all taxes</small>
        </div>
        <p className="product-lead">{product.description}</p>
        <div className="product-signals" aria-label="Product highlights">
          <span>Small-run concept</span>
          <span>Material direction · {product.fabric}</span>
          <span>Fit direction · {product.fit}</span>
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
                <dt>Material concept</dt>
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
              <p>Prototype delivery model: complimentary above ₹2,999, with a simulated 2–4 day dispatch window.</p>
              <p>Policy concept: a 7-day size exchange for unworn pieces with tags attached.</p>
            </div>
          )}
        </div>

        <form
          className="delivery-estimator"
          onSubmit={(event) => {
            event.preventDefault();
            void estimateDelivery();
          }}
        >
          <div>
            <MapPin aria-hidden="true" size={17} />
            <span><strong>Check delivery</strong><small>Local provider simulation</small></span>
          </div>
          <label>
            <span className="sr-only">Delivery PIN code</span>
            <input
              value={postalCode}
              inputMode="numeric"
              maxLength={6}
              pattern="[1-9][0-9]{5}"
              placeholder="6-digit PIN"
              onChange={(event) => {
                setPostalCode(event.target.value.replace(/\D/gu, "").slice(0, 6));
                setDeliveryMessage("");
              }}
            />
          </label>
          <button type="submit" disabled={!hydrated || deliveryBusy}>
            {deliveryBusy ? "Checking…" : "Check"}
          </button>
          {deliveryMessage && <p role="status" aria-live="polite">{deliveryMessage}</p>}
        </form>

        <fieldset className="variant-group">
          <legend>
            Colour <span>{selectedColour?.name}</span>
          </legend>
          <div className="detail-colors">
            {product.colors.map((color) => {
              const available = colorIsAvailable(color.id);
              return (
                <button
                  key={color.id}
                  type="button"
                  style={{ backgroundColor: color.value }}
                  aria-label={`${color.name}${available ? "" : " unavailable"}`}
                  aria-pressed={colorId === color.id}
                  className={colorId === color.id ? "is-selected" : ""}
                  disabled={!available}
                  onClick={() => {
                    setColorId(color.id);
                    setQuantity(1);
                    if (size && !sizeIsAvailable(size, color.id)) {
                      setSize("");
                      setMessage(`Choose an available size in ${color.name}.`);
                    } else {
                      setMessage("");
                    }
                  }}
                >
                  {colorId === color.id && <Check aria-hidden="true" size={13} />}
                </button>
              );
            })}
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
            {product.sizes.map((option) => {
              const available = sizeIsAvailable(option);
              return (
                <button
                  key={option}
                  type="button"
                  aria-label={`${option}${available ? "" : " unavailable in selected colour"}`}
                  aria-pressed={size === option}
                  className={size === option ? "is-selected" : ""}
                  disabled={!available}
                  onClick={() => {
                    setSize(option);
                    setQuantity(1);
                    setMessage("");
                  }}
                >
                  {option}
                </button>
              );
            })}
          </div>
          <p className="variant-availability" role="status" aria-live="polite">
            {!productAvailable
              ? "This piece is currently unavailable."
              : selectedVariant
                ? selectedAvailableQuantity !== undefined && selectedAvailableQuantity <= 3
                  ? `Only ${selectedAvailableQuantity} left in ${selectedColour?.name}, size ${size}.`
                  : `${selectedColour?.name}, size ${size} is available.`
                : `${product.sizes.filter((option) => sizeIsAvailable(option)).length} sizes available in ${selectedColour?.name}.`}
          </p>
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
              disabled={quantity >= maxQuantity}
              onClick={() => setQuantity((value) => Math.min(maxQuantity, value + 1))}
            >
              <Plus aria-hidden="true" size={16} />
            </button>
          </div>
          <button
            className={`primary-button add-to-bag ${added ? "is-added" : ""}`}
            type="button"
            disabled={!hydrated || pending || !productAvailable}
            onClick={() => void add()}
          >
            {!productAvailable ? (
              "Currently unavailable"
            ) : added ? (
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
            Craft concept
          </span>
          <span>
            <b>02</b>
            Exchange concept
          </span>
          <span>
            <b>03</b>
            Secure demo checkout
          </span>
        </div>
      </div>

      <section className="product-confidence" aria-labelledby="product-confidence-title">
        <div className="product-confidence__heading">
          <p className="eyebrow">Atelier fit note</p>
          <h2 id="product-confidence-title">Know the line before it arrives.</h2>
        </div>
        <dl>
          <div><dt>Reference frame</dt><dd>Illustrated sample size {experience.sampleSize}; visual proportions are not a fit measurement.</dd></div>
          <div><dt>How to choose</dt><dd>{experience.fitGuidance}</dd></div>
          <div><dt>Fabric in motion</dt><dd>{experience.fabricBehaviour}</dd></div>
          <div><dt>Styling note</dt><dd>{experience.stylingNote}</dd></div>
        </dl>
        <p className="product-confidence__note">
          Images are original AI-created campaign concepts. Use the size guide and fit note as the sizing source of truth.
        </p>
      </section>

      <dialog
        ref={dialogRef}
        className="product-lightbox"
        aria-label={`${product.name}, enlarged view`}
        onCancel={(event) => {
          event.preventDefault();
          setExpanded(false);
        }}
        onClose={() => {
          setExpanded(false);
          expandTriggerRef.current?.focus();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) setExpanded(false);
        }}
      >
        <button ref={dialogCloseRef} type="button" aria-label="Close enlarged view" onClick={() => setExpanded(false)}>
          <X aria-hidden="true" size={20} /> Close
        </button>
        <img className={activeView.detail ? "is-detail" : ""} src={imageForView} alt={`${product.name}, ${activeView.label}`} />
        <p>{activeView.label} / {product.colors.find((colour) => colour.id === colorId)?.name}</p>
      </dialog>
    </section>
  );
}
