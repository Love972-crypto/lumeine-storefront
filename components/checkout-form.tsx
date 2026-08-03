"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  LockKeyhole,
  PackageCheck,
  ShieldCheck,
} from "lucide-react";
import { formatINR, products } from "@/lib/catalog";
import { useStore } from "@/lib/store";

export function CheckoutForm() {
  const router = useRouter();
  const { cart, clearCart, hydrated } = useStore();
  const [error, setError] = useState("");
  const subtotal = useMemo(
    () =>
      cart.reduce((total, line) => {
        const product = products.find((item) => item.id === line.productId);
        return total + (product?.price ?? 0) * line.quantity;
      }, 0),
    [cart],
  );
  const itemCount = cart.reduce((total, line) => total + line.quantity, 0);
  const shipping = subtotal > 0 && subtotal < 2999 ? 149 : 0;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.checkValidity()) {
      form.reportValidity();
      setError("Please complete the highlighted details.");
      return;
    }
    if (cart.length === 0) {
      setError("Your Bag is empty.");
      return;
    }
    const reference = `LM${Date.now().toString().slice(-8)}`;
    window.sessionStorage.setItem(
      "lumeine:order:v1",
      JSON.stringify({
        reference,
        itemCount: cart.reduce((total, line) => total + line.quantity, 0),
        total: subtotal + shipping,
      }),
    );
    clearCart();
    router.push("/order/success");
  };

  if (!hydrated) {
    return (
      <div
        className="loading-state commerce-loading commerce-loading--checkout"
        role="status"
        aria-live="polite"
      >
        <span aria-hidden="true" />
        <p>Preparing your private checkout…</p>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <section className="empty-state cart-empty commerce-empty commerce-empty--checkout">
        <div className="commerce-empty__mark" aria-hidden="true">
          <LockKeyhole size={34} strokeWidth={1.15} />
          <span>00</span>
        </div>
        <div className="commerce-empty__copy">
          <p className="eyebrow">Checkout / Nothing to review</p>
          <h2>Your fitting room is waiting.</h2>
          <p>
            Add a piece to Bag before entering the demonstration checkout. No payment
            details will ever be requested.
          </p>
        </div>
        <div className="commerce-empty__actions">
          <Link className="primary-button" href="/shop?sort=newest">
            Explore new arrivals
            <ArrowRight aria-hidden="true" size={15} />
          </Link>
          <Link className="text-link" href="/wishlist">
            Revisit wishlist
          </Link>
        </div>
      </section>
    );
  }

  return (
    <form
      className="checkout-layout checkout-workspace"
      aria-describedby="demo-checkout-note"
      onSubmit={submit}
    >
      <div className="checkout-fields">
        <div
          id="demo-checkout-note"
          className="demo-notice checkout-disclosure"
          role="note"
        >
          <LockKeyhole aria-hidden="true" size={18} />
          <div>
            <strong>A safe storefront demonstration</strong>
            <p>
              No payment or real order will be submitted. This form never requests card
              or banking details.
            </p>
          </div>
        </div>

        <section
          className="checkout-section checkout-step-card"
          aria-labelledby="contact-heading"
        >
          <header className="checkout-step-card__heading">
            <div>
              <p className="eyebrow">Detail 01</p>
              <h2 id="contact-heading">Who is stepping into the light?</h2>
            </div>
            <span>Contact</span>
          </header>
          <p className="checkout-step-card__intro">
            Used only to validate this demo form. These details are not persisted.
          </p>
          <div className="form-grid">
            <label className="full-field">
              <span>Email address</span>
              <input
                type="email"
                name="email"
                autoComplete="email"
                placeholder="name@example.com"
                required
              />
            </label>
            <label>
              <span>First name</span>
              <input name="firstName" autoComplete="given-name" required />
            </label>
            <label>
              <span>Last name</span>
              <input name="lastName" autoComplete="family-name" required />
            </label>
            <label className="full-field">
              <span>Phone number</span>
              <input
                type="tel"
                name="phone"
                inputMode="numeric"
                pattern="[0-9]{10}"
                placeholder="10-digit number"
                autoComplete="tel"
                aria-describedby="phone-hint"
                title="Enter a 10-digit phone number"
                required
              />
              <small id="phone-hint">10 digits, without spaces or country code.</small>
            </label>
          </div>
        </section>

        <section
          className="checkout-section checkout-step-card"
          aria-labelledby="address-heading"
        >
          <header className="checkout-step-card__heading">
            <div>
              <p className="eyebrow">Detail 02</p>
              <h2 id="address-heading">Where would the edit arrive?</h2>
            </div>
            <span>Address</span>
          </header>
          <p className="checkout-step-card__intro">
            A realistic delivery step for the prototype; the address is never saved.
          </p>
          <div className="form-grid">
            <label className="full-field">
              <span>Street address</span>
              <input name="address" autoComplete="street-address" required />
            </label>
            <label>
              <span>City</span>
              <input name="city" autoComplete="address-level2" required />
            </label>
            <label>
              <span>State</span>
              <input name="state" autoComplete="address-level1" required />
            </label>
            <label>
              <span>PIN code</span>
              <input
                name="pin"
                inputMode="numeric"
                pattern="[0-9]{6}"
                autoComplete="postal-code"
                aria-describedby="pin-hint"
                title="Enter a 6-digit PIN code"
                required
              />
              <small id="pin-hint">6-digit Indian postal code.</small>
            </label>
            <label>
              <span>Country</span>
              <input value="India" readOnly aria-readonly="true" />
            </label>
          </div>
        </section>

        <fieldset className="checkout-section checkout-step-card delivery-options">
          <legend>
            <span className="eyebrow">Detail 03</span>
            Delivery rhythm
          </legend>
          <label>
            <input type="radio" name="delivery" value="standard" defaultChecked />
            <span>
              <strong>Standard delivery</strong>
              <small>2–4 business days · Demo timeline</small>
            </span>
            <b>{shipping === 0 ? "Complimentary" : formatINR(shipping)}</b>
          </label>
        </fieldset>

        <fieldset className="checkout-section checkout-step-card delivery-options">
          <legend>
            <span className="eyebrow">Detail 04</span>
            Safe demo completion
          </legend>
          <label>
            <input type="radio" name="payment" value="demo" defaultChecked />
            <span>
              <strong>Simulated secure payment</strong>
              <small>No card, UPI, or banking details required</small>
            </span>
            <CheckCircle2 aria-hidden="true" size={19} />
          </label>
        </fieldset>

        {error && (
          <p className="form-error checkout-error" role="alert">
            {error}
          </p>
        )}

        <Link className="checkout-return-link" href="/cart">
          <ArrowLeft aria-hidden="true" size={15} />
          Return to Bag
        </Link>
      </div>

      <aside
        className="order-summary checkout-summary"
        aria-labelledby="checkout-summary-title"
      >
        <header className="order-summary__heading">
          <div>
            <p className="eyebrow">Final review</p>
            <h2 id="checkout-summary-title">Your order</h2>
          </div>
          <span>
            {itemCount} {itemCount === 1 ? "piece" : "pieces"}
          </span>
        </header>
        <div className="checkout-items">
          {cart.map((line) => {
            const product = products.find((item) => item.id === line.productId);
            if (!product) return null;
            const color = product.colors.find((item) => item.id === line.colorId);
            return (
              <div key={`${line.productId}-${line.colorId}-${line.size}`}>
                <img src={product.image} alt="" loading="lazy" decoding="async" />
                <span>
                  <strong>{product.name}</strong>
                  <small>
                    {color?.name} · {line.size} · Qty {line.quantity}
                  </small>
                </span>
                <b>{formatINR(product.price * line.quantity)}</b>
              </div>
            );
          })}
        </div>
        <dl>
          <div>
            <dt>Subtotal</dt>
            <dd>{formatINR(subtotal)}</dd>
          </div>
          <div>
            <dt>Delivery</dt>
            <dd>{shipping ? formatINR(shipping) : "Complimentary"}</dd>
          </div>
          <div className="summary-total">
            <dt>Total</dt>
            <dd>{formatINR(subtotal + shipping)}</dd>
          </div>
        </dl>
        <button className="primary-button" type="submit">
          Place demo order
          <ArrowRight aria-hidden="true" size={15} />
        </button>
        <p className="summary-note">
          By continuing, you create only a temporary demonstration reference.
        </p>
        <ul className="order-summary__assurances" aria-label="Checkout assurances">
          <li>
            <ShieldCheck aria-hidden="true" size={16} />
            Contact and address data are never saved
          </li>
          <li>
            <PackageCheck aria-hidden="true" size={16} />
            Delivery and fulfilment are not initiated
          </li>
        </ul>
        <Link className="order-summary__help" href="/help#questions">
          Read how this prototype works
        </Link>
      </aside>
    </form>
  );
}
