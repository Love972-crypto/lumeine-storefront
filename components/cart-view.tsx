"use client";

import Link from "next/link";
import {
  ArrowRight,
  Heart,
  Minus,
  PackageCheck,
  Plus,
  RefreshCcw,
  ShieldCheck,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { formatINR } from "@/lib/catalog-model";
import { storefrontMediaUrl } from "@/lib/commerce-client";
import { useStore } from "@/lib/store";

export function CartView() {
  const {
    cart,
    productsBySlug,
    hydrated,
    pending,
    error,
    retry,
    removeFromCart,
    updateQuantity,
    updateSize,
    moveToWishlist,
  } = useStore();
  const subtotal = cart.subtotalPaise / 100;
  const itemCount = cart.itemCount;
  const shippingTarget = 2999;
  const shipping = subtotal > 0 && subtotal < shippingTarget ? 149 : 0;

  if (!hydrated) {
    return (
      <div
        className="loading-state commerce-loading commerce-loading--bag"
        role="status"
        aria-live="polite"
      >
        <span aria-hidden="true" />
        <p>Preparing your Bag…</p>
      </div>
    );
  }

  if (error && cart.items.length === 0) {
    return (
      <section className="empty-state cart-empty commerce-empty commerce-empty--bag" role="alert">
        <div className="commerce-empty__mark" aria-hidden="true">
          <RefreshCcw size={34} strokeWidth={1.15} />
        </div>
        <div className="commerce-empty__copy">
          <p className="eyebrow">Bag connection</p>
          <h2>Your Bag could not be loaded.</h2>
          <p>{error}</p>
        </div>
        <button className="primary-button" type="button" onClick={() => void retry()}>
          Try again
        </button>
      </section>
    );
  }

  if (cart.items.length === 0) {
    return (
      <section className="empty-state cart-empty commerce-empty commerce-empty--bag">
        <div className="commerce-empty__mark" aria-hidden="true">
          <ShoppingBag size={34} strokeWidth={1.15} />
          <span>00</span>
        </div>
        <div className="commerce-empty__copy">
          <p className="eyebrow">Your Bag / Nothing held</p>
          <h2>Find the piece that changes the room.</h2>
          <p>
            Begin with the newest silhouettes, return to a saved piece, or enter the
            complete wardrobe.
          </p>
        </div>
        <div className="commerce-empty__actions">
          <Link className="primary-button" href="/shop?sort=newest">
            Explore new arrivals <ArrowRight aria-hidden="true" size={15} />
          </Link>
          <Link className="text-link" href="/wishlist">View wishlist</Link>
        </div>
        <div className="commerce-empty__suggestions" aria-label="Suggested collections">
          <Link href="/collections/gen-z-edit">Gen Z Edit</Link>
          <Link href="/collections/suit-sets">Indian Atelier</Link>
          <Link href="/collections/dresses">After-dark dresses</Link>
        </div>
      </section>
    );
  }

  return (
    <div className="cart-layout cart-workspace">
      <section className="cart-lines" aria-labelledby="bag-edit-title">
        <header className="cart-lines__heading">
          <div>
            <p className="eyebrow">The edit</p>
            <h2 id="bag-edit-title">{itemCount} {itemCount === 1 ? "piece" : "pieces"}</h2>
          </div>
          <Link className="text-link" href="/shop">Continue exploring</Link>
        </header>

        {error && <p className="form-error" role="alert">{error}</p>}

        {cart.items.map((line) => {
          const product = productsBySlug[line.productSlug];
          const sizes = product?.sizes ?? [line.size];
          return (
            <article className="cart-line cart-line--editorial" key={line.id}>
              <Link
                className="cart-line-image"
                href={`/product/${line.productSlug}`}
                aria-label={`View ${line.productName}`}
              >
                <img
                  src={storefrontMediaUrl(line.imageUrl)}
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
                {!line.inStock && <span>Unavailable</span>}
              </Link>
              <div className="cart-line-copy">
                <p className="cart-line-category">{product?.categoryLabel ?? "LUMIÈRE"}</p>
                <Link className="cart-line-name" href={`/product/${line.productSlug}`}>
                  {line.productName}
                </Link>
                <span className="cart-line-colour">
                  <i aria-hidden="true" style={{ backgroundColor: line.colourHex }} />
                  {line.colourName}
                </span>
                <label className="cart-line-size">
                  <span>Size</span>
                  <select
                    value={line.size}
                    aria-label={`Size for ${line.productName}`}
                    disabled={pending || !product}
                    onChange={(event) => void updateSize(
                      line.id,
                      line.productSlug,
                      line.colourName,
                      event.target.value,
                    )}
                  >
                    {sizes.map((size) => <option key={size} value={size}>{size}</option>)}
                  </select>
                </label>
                <div className="cart-line-actions">
                  <div className="quantity-stepper">
                    <button
                      type="button"
                      aria-label={`Decrease ${line.productName} quantity`}
                      disabled={pending || line.quantity === 1}
                      onClick={() => void updateQuantity(line.id, line.quantity - 1)}
                    >
                      <Minus aria-hidden="true" size={14} />
                    </button>
                    <span aria-live="polite"><span className="sr-only">Quantity: </span>{line.quantity}</span>
                    <button
                      type="button"
                      aria-label={`Increase ${line.productName} quantity`}
                      disabled={pending || line.quantity === 10}
                      onClick={() => void updateQuantity(line.id, line.quantity + 1)}
                    >
                      <Plus aria-hidden="true" size={14} />
                    </button>
                  </div>
                  <button
                    type="button"
                    aria-label={`Move ${line.productName} to wishlist`}
                    disabled={pending}
                    onClick={() => void moveToWishlist(line.id)}
                  >
                    <Heart aria-hidden="true" size={14} /> Move to wishlist
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${line.productName}`}
                    disabled={pending}
                    onClick={() => void removeFromCart(line.id)}
                  >
                    <Trash2 aria-hidden="true" size={15} /> Remove
                  </button>
                </div>
              </div>
              <strong className="cart-line-total">
                <span className="sr-only">Line total: </span>
                {formatINR(line.lineTotalPaise / 100)}
              </strong>
            </article>
          );
        })}
      </section>

      <aside className="order-summary cart-summary" aria-labelledby="summary-title">
        <header className="order-summary__heading">
          <div><p className="eyebrow">Your selection</p><h2 id="summary-title">Order summary</h2></div>
          <span>{itemCount} {itemCount === 1 ? "piece" : "pieces"}</span>
        </header>
        <dl>
          <div><dt>Subtotal</dt><dd>{formatINR(subtotal)}</dd></div>
          <div><dt>Delivery</dt><dd>{shipping === 0 ? "Complimentary" : formatINR(shipping)}</dd></div>
          <div className="summary-total"><dt>Total</dt><dd>{formatINR(subtotal + shipping)}</dd></div>
        </dl>
        <div className="shipping-threshold">
          <div>
            <PackageCheck aria-hidden="true" size={17} />
            {subtotal < shippingTarget ? (
              <p>Add <strong>{formatINR(shippingTarget - subtotal)}</strong> more for complimentary delivery.</p>
            ) : <p><strong>Complimentary delivery unlocked.</strong></p>}
          </div>
          <progress
            max={shippingTarget}
            value={Math.min(subtotal, shippingTarget)}
            aria-label="Progress toward complimentary delivery"
          >
            {Math.round((Math.min(subtotal, shippingTarget) / shippingTarget) * 100)}%
          </progress>
        </div>
        <Link className="primary-button" href="/checkout">
          Continue to checkout <ArrowRight aria-hidden="true" size={15} />
        </Link>
        <p className="summary-note">Taxes included. Final delivery is confirmed by the server at checkout.</p>
        <ul className="order-summary__assurances" aria-label="Order assurances">
          <li><ShieldCheck aria-hidden="true" size={16} /> Server-authoritative price and stock</li>
          <li><RefreshCcw aria-hidden="true" size={16} /> Synced securely to this guest session</li>
        </ul>
        <Link className="order-summary__help" href="/help">Need help with fit or delivery?</Link>
      </aside>
    </div>
  );
}
