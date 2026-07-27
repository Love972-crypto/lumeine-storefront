"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import { CheckCircle2, LockKeyhole } from "lucide-react";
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

  if (!hydrated) return <div className="loading-state" aria-label="Loading checkout" />;

  if (cart.length === 0) {
    return (
      <div className="empty-state cart-empty">
        <p className="eyebrow">Your Bag is empty</p>
        <h1>Add a piece before beginning checkout.</h1>
        <Link className="primary-button" href="/shop">
          Explore the collection
        </Link>
      </div>
    );
  }

  return (
    <form className="checkout-layout" onSubmit={submit}>
      <div className="checkout-fields">
        <div className="demo-notice" role="note">
          <LockKeyhole aria-hidden="true" size={18} />
          <div>
            <strong>Demonstration checkout</strong>
            <p>No payment or order will be submitted. Do not enter real payment details.</p>
          </div>
        </div>

        <section className="checkout-section" aria-labelledby="contact-heading">
          <p className="eyebrow">Step 1</p>
          <h2 id="contact-heading">Contact</h2>
          <div className="form-grid">
            <label className="full-field">
              Email address
              <input type="email" name="email" autoComplete="email" required />
            </label>
            <label>
              First name
              <input name="firstName" autoComplete="given-name" required />
            </label>
            <label>
              Last name
              <input name="lastName" autoComplete="family-name" required />
            </label>
            <label className="full-field">
              Phone number
              <input
                type="tel"
                name="phone"
                inputMode="numeric"
                pattern="[0-9]{10}"
                placeholder="10-digit number"
                autoComplete="tel"
                required
              />
            </label>
          </div>
        </section>

        <section className="checkout-section" aria-labelledby="address-heading">
          <p className="eyebrow">Step 2</p>
          <h2 id="address-heading">Delivery address</h2>
          <div className="form-grid">
            <label className="full-field">
              Address
              <input name="address" autoComplete="street-address" required />
            </label>
            <label>
              City
              <input name="city" autoComplete="address-level2" required />
            </label>
            <label>
              State
              <input name="state" autoComplete="address-level1" required />
            </label>
            <label>
              PIN code
              <input
                name="pin"
                inputMode="numeric"
                pattern="[0-9]{6}"
                autoComplete="postal-code"
                required
              />
            </label>
            <label>
              Country
              <input value="India" readOnly aria-readonly="true" />
            </label>
          </div>
        </section>

        <fieldset className="checkout-section delivery-options">
          <legend>
            <span className="eyebrow">Step 3</span>
            Delivery
          </legend>
          <label>
            <input type="radio" name="delivery" value="standard" defaultChecked />
            <span>
              <strong>Standard delivery</strong>
              <small>2–4 business days</small>
            </span>
            <b>{shipping === 0 ? "Complimentary" : formatINR(shipping)}</b>
          </label>
        </fieldset>

        <fieldset className="checkout-section delivery-options">
          <legend>
            <span className="eyebrow">Step 4</span>
            Demo payment
          </legend>
          <label>
            <input type="radio" name="payment" value="demo" defaultChecked />
            <span>
              <strong>Simulated secure payment</strong>
              <small>No card details required</small>
            </span>
            <CheckCircle2 aria-hidden="true" size={19} />
          </label>
        </fieldset>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </div>

      <aside className="order-summary checkout-summary">
        <p className="eyebrow">Review</p>
        <h2>Your order</h2>
        <div className="checkout-items">
          {cart.map((line) => {
            const product = products.find((item) => item.id === line.productId);
            if (!product) return null;
            return (
              <div key={`${line.productId}-${line.colorId}-${line.size}`}>
                <img src={product.image} alt="" />
                <span>
                  <strong>{product.name}</strong>
                  <small>
                    {line.size} · Qty {line.quantity}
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
        </button>
        <p className="summary-note">Contact and address data are never saved by this prototype.</p>
      </aside>
    </form>
  );
}
