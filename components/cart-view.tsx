"use client";

import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { formatINR, products } from "@/lib/catalog";
import { useStore } from "@/lib/store";

export function CartView() {
  const {
    cart,
    hydrated,
    removeFromCart,
    updateQuantity,
    updateSize,
    moveToWishlist,
  } = useStore();
  const subtotal = cart.reduce((total, line) => {
    const product = products.find((item) => item.id === line.productId);
    return total + (product?.price ?? 0) * line.quantity;
  }, 0);
  const shipping = subtotal > 0 && subtotal < 2999 ? 149 : 0;

  if (!hydrated) {
    return <div className="loading-state" aria-label="Loading Bag" />;
  }

  if (cart.length === 0) {
    return (
      <div className="empty-state cart-empty">
        <ShoppingBag aria-hidden="true" size={32} strokeWidth={1.2} />
        <p className="eyebrow">Your Bag is empty</p>
        <h1>Find something that catches the light.</h1>
        <Link className="primary-button" href="/shop">
          Explore the collection
        </Link>
      </div>
    );
  }

  return (
    <div className="cart-layout">
      <div className="cart-lines">
        {cart.map((line, index) => {
          const product = products.find((item) => item.id === line.productId);
          if (!product) return null;
          const color = product.colors.find((item) => item.id === line.colorId);
          return (
            <article className="cart-line" key={`${line.productId}-${line.colorId}-${line.size}`}>
              <Link
                className="cart-line-image"
                href={`/product/${product.slug}`}
                aria-label={`View ${product.name}`}
              >
                <img src={product.image} alt="" />
              </Link>
              <div className="cart-line-copy">
                <p>{product.categoryLabel}</p>
                <Link href={`/product/${product.slug}`}>{product.name}</Link>
                <span>{color?.name}</span>
                <label>
                  Size
                  <select value={line.size} onChange={(event) => updateSize(index, event.target.value)}>
                    {product.sizes.map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="cart-line-actions">
                  <div className="quantity-stepper">
                    <button
                      type="button"
                      aria-label={`Decrease ${product.name} quantity`}
                      disabled={line.quantity === 1}
                      onClick={() => updateQuantity(index, line.quantity - 1)}
                    >
                      <Minus aria-hidden="true" size={14} />
                    </button>
                    <span>{line.quantity}</span>
                    <button
                      type="button"
                      aria-label={`Increase ${product.name} quantity`}
                      onClick={() => updateQuantity(index, line.quantity + 1)}
                    >
                      <Plus aria-hidden="true" size={14} />
                    </button>
                  </div>
                  <button type="button" onClick={() => moveToWishlist(index)}>
                    Move to wishlist
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${product.name}`}
                    onClick={() => removeFromCart(index)}
                  >
                    <Trash2 aria-hidden="true" size={15} />
                    Remove
                  </button>
                </div>
              </div>
              <strong>{formatINR(product.price * line.quantity)}</strong>
            </article>
          );
        })}
      </div>

      <aside className="order-summary" aria-labelledby="summary-title">
        <p className="eyebrow">Your selection</p>
        <h2 id="summary-title">Order summary</h2>
        <dl>
          <div>
            <dt>Subtotal</dt>
            <dd>{formatINR(subtotal)}</dd>
          </div>
          <div>
            <dt>Delivery</dt>
            <dd>{shipping === 0 ? "Complimentary" : formatINR(shipping)}</dd>
          </div>
          <div className="summary-total">
            <dt>Total</dt>
            <dd>{formatINR(subtotal + shipping)}</dd>
          </div>
        </dl>
        {subtotal < 2999 && (
          <p className="shipping-progress">
            Add {formatINR(2999 - subtotal)} more for complimentary delivery.
          </p>
        )}
        <Link className="primary-button" href="/checkout">
          Continue to checkout
        </Link>
        <p className="summary-note">Taxes included. This is a demonstration checkout.</p>
      </aside>
    </div>
  );
}
