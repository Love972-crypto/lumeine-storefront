"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  LockKeyhole,
  PackageCheck,
  ShieldCheck,
} from "lucide-react";
import { formatINR } from "@/lib/catalog-model";
import { trackCommerceEvent } from "@/lib/commerce-events";
import {
  checkServiceability,
  type CheckoutAddress,
  type ApiCheckoutQuote,
  type ApiServiceability,
  CommerceClientError,
  createCheckoutQuote,
  createCustomerOrder,
  createRazorpayCheckout,
  storefrontMediaUrl,
} from "@/lib/commerce-client";
import { useStore } from "@/lib/store";

type CheckoutAttempt = {
  fingerprint: string;
  quote: ApiCheckoutQuote;
  idempotencyKey: string;
};

function formValue(data: FormData, name: string): string {
  return String(data.get(name) ?? "").trim();
}

function checkoutError(error: unknown): string {
  if (!(error instanceof CommerceClientError)) {
    return error instanceof Error ? error.message : "Checkout could not be completed.";
  }
  if (error.code === "CART_CHANGED") return "Your Bag changed after review. Please review the total again.";
  if (error.code === "QUOTE_EXPIRED") return "The delivery quote expired. Please review a fresh total.";
  if (error.code === "INSUFFICIENT_STOCK") return "A selected piece is no longer available in that quantity.";
  if (error.code === "CHECKOUT_DISABLED") return "Checkout is temporarily paused. Your Bag is still safe.";
  return error.message;
}

export function CheckoutForm() {
  const router = useRouter();
  const { cart, hydrated, pending: storePending, error: storeError, retry } = useStore();
  const attempt = useRef<CheckoutAttempt | null>(null);
  const [quote, setQuote] = useState<ApiCheckoutQuote | null>(null);
  const [serviceability, setServiceability] = useState<ApiServiceability | null>(null);
  const [phase, setPhase] = useState<"idle" | "serviceability" | "quote" | "order" | "payment">("idle");
  const [error, setError] = useState("");
  const subtotal = cart.subtotalPaise / 100;
  const itemCount = cart.itemCount;
  const busy = phase !== "idle" || storePending;

  useEffect(() => {
    if (!hydrated || itemCount === 0) return;
    trackCommerceEvent("begin_checkout", {
      item_count: itemCount,
      value: subtotal,
      currency: "INR",
    });
  }, [hydrated, itemCount, subtotal]);

  const resetReview = () => {
    if (!quote) return;
    attempt.current = null;
    setQuote(null);
    setServiceability(null);
    setError("");
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.checkValidity()) {
      form.reportValidity();
      setError("Please complete the highlighted details.");
      return;
    }
    if (cart.items.length === 0 || !cart.id) {
      setError("Your Bag is empty.");
      return;
    }

    const data = new FormData(form);
    const paymentMethod = formValue(data, "payment") === "razorpay" ? "razorpay" : "cod";
    const line2 = formValue(data, "line2");
    const shippingAddress: CheckoutAddress = {
      fullName: `${formValue(data, "firstName")} ${formValue(data, "lastName")}`.trim(),
      phone: formValue(data, "phone"),
      line1: formValue(data, "address"),
      ...(line2 ? { line2 } : {}),
      city: formValue(data, "city"),
      state: formValue(data, "state"),
      postalCode: formValue(data, "pin"),
      country: "IN",
    };
    const customerEmail = formValue(data, "email").toLocaleLowerCase("en");
    const fingerprint = JSON.stringify({
      cartId: cart.id,
      customerEmail,
      shippingAddress,
      paymentMethod,
    });

    setError("");
    try {
      let currentAttempt = attempt.current;
      if (!currentAttempt || currentAttempt.fingerprint !== fingerprint) {
        setPhase("serviceability");
        const delivery = await checkServiceability(shippingAddress.postalCode, paymentMethod);
        setServiceability(delivery);
        if (!delivery.serviceable) {
          throw new CommerceClientError(
            "Standard delivery is not available for this PIN code in the local provider simulation.",
            409,
            "ADDRESS_UNSERVICEABLE",
          );
        }
        if (paymentMethod === "cod" && !delivery.codAvailable) {
          throw new CommerceClientError(
            "Cash on delivery is not available for this PIN code.",
            409,
            "COD_UNAVAILABLE",
          );
        }
        setPhase("quote");
        const nextQuote = await createCheckoutQuote(cart.id, shippingAddress);
        currentAttempt = {
          fingerprint,
          quote: nextQuote,
          idempotencyKey: `lumeine_${globalThis.crypto.randomUUID().replace(/-/gu, "")}`,
        };
        attempt.current = currentAttempt;
        setQuote(nextQuote);
        setPhase("idle");
        return;
      }

      setPhase("order");
      const order = await createCustomerOrder({
        cartId: cart.id,
        quoteToken: currentAttempt.quote.token,
        customerEmail,
        shippingAddress,
        paymentMethod,
      }, currentAttempt.idempotencyKey);

      let providerOrderId: string | undefined;
      if (paymentMethod === "razorpay") {
        setPhase("payment");
        const payment = await createRazorpayCheckout(order.id);
        providerOrderId = payment.providerOrderId;
      }

      trackCommerceEvent("local_order_complete", {
        order_number: order.number,
        item_count: order.items.reduce((count, item) => count + item.quantity, 0),
        value: order.totalPaise / 100,
        currency: "INR",
        payment_method: order.paymentMethod,
      });

      window.sessionStorage.setItem("lumeine:order:v1", JSON.stringify({
        number: order.number,
        orderId: order.id,
        itemCount: order.items.reduce((count, item) => count + item.quantity, 0),
        totalPaise: order.totalPaise,
        paymentMethod: order.paymentMethod,
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus,
        fulfilmentStatus: order.fulfilmentStatus,
        ...(providerOrderId ? { providerOrderId } : {}),
      }));

      if (paymentMethod === "cod") await retry();
      router.push(`/order/success?order=${encodeURIComponent(order.number)}`);
    } catch (checkoutFailure) {
      if (
        checkoutFailure instanceof CommerceClientError &&
        ["CART_CHANGED", "QUOTE_EXPIRED", "ADDRESS_CHANGED"].includes(checkoutFailure.code)
      ) {
        attempt.current = null;
        setQuote(null);
      }
      setError(checkoutError(checkoutFailure));
      setPhase("idle");
    }
  };

  if (!hydrated) {
    return (
      <div className="loading-state commerce-loading commerce-loading--checkout" role="status" aria-live="polite">
        <span aria-hidden="true" />
        <p>Opening the secure local checkout…</p>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <section className="empty-state cart-empty commerce-empty commerce-empty--checkout">
        <div className="commerce-empty__mark" aria-hidden="true">
          <LockKeyhole size={34} strokeWidth={1.15} />
          <span>00</span>
        </div>
        <div className="commerce-empty__copy">
          <p className="eyebrow">Checkout / Nothing to review</p>
          <h2>Your fitting room is waiting.</h2>
          <p>Add a piece to Bag before entering checkout.</p>
        </div>
        <div className="commerce-empty__actions">
          <Link className="primary-button" href="/shop?sort=newest">
            Explore new arrivals <ArrowRight aria-hidden="true" size={15} />
          </Link>
          <Link className="text-link" href="/wishlist">Revisit wishlist</Link>
        </div>
      </section>
    );
  }

  return (
    <form
      className="checkout-layout checkout-workspace"
      aria-describedby="checkout-note"
      onSubmit={submit}
      onChange={resetReview}
    >
      <div className="checkout-fields">
        <div id="checkout-note" className="demo-notice checkout-disclosure" role="note">
          <LockKeyhole aria-hidden="true" size={18} />
          <div>
            <strong>Local commerce checkout</strong>
            <p>
              This creates a real order only inside the local LUMIÈRE backend. No card,
              UPI, bank detail, charge, shipment, or external fulfilment is initiated.
            </p>
          </div>
        </div>

        <section className="checkout-section checkout-step-card" aria-labelledby="contact-heading">
          <header className="checkout-step-card__heading">
            <div><p className="eyebrow">Detail 01</p><h2 id="contact-heading">Who is stepping into the light?</h2></div>
            <span>Contact</span>
          </header>
          <p className="checkout-step-card__intro">Used for the local order record and confirmation workflow.</p>
          <div className="form-grid">
            <label className="full-field">
              <span>Email address</span>
              <input type="email" name="email" autoComplete="email" placeholder="name@example.com" required />
            </label>
            <label><span>First name</span><input name="firstName" autoComplete="given-name" required /></label>
            <label><span>Last name</span><input name="lastName" autoComplete="family-name" required /></label>
            <label className="full-field">
              <span>Phone number</span>
              <input type="tel" name="phone" inputMode="numeric" pattern="[6-9][0-9]{9}" placeholder="10-digit Indian mobile" autoComplete="tel" aria-describedby="phone-hint" title="Enter a valid 10-digit Indian mobile number" required />
              <small id="phone-hint">10 digits, beginning with 6–9.</small>
            </label>
          </div>
        </section>

        <section className="checkout-section checkout-step-card" aria-labelledby="address-heading">
          <header className="checkout-step-card__heading">
            <div><p className="eyebrow">Detail 02</p><h2 id="address-heading">Where would the edit arrive?</h2></div>
            <span>Address</span>
          </header>
          <p className="checkout-step-card__intro">The server checks serviceability and freezes this address into the local order snapshot.</p>
          <div className="form-grid">
            <label className="full-field"><span>Street address</span><input name="address" autoComplete="address-line1" required /></label>
            <label className="full-field"><span>Apartment, floor, landmark (optional)</span><input name="line2" autoComplete="address-line2" /></label>
            <label><span>City</span><input name="city" autoComplete="address-level2" required /></label>
            <label><span>State</span><input name="state" autoComplete="address-level1" required /></label>
            <label>
              <span>PIN code</span>
              <input name="pin" inputMode="numeric" pattern="[1-9][0-9]{5}" autoComplete="postal-code" aria-describedby="pin-hint" title="Enter a valid 6-digit Indian PIN code" required />
              <small id="pin-hint">The local shipping provider rejects PIN codes ending in 000.</small>
            </label>
            <label><span>Country</span><input value="India" readOnly aria-readonly="true" /></label>
          </div>
        </section>

        <fieldset className="checkout-section checkout-step-card delivery-options">
          <legend><span className="eyebrow">Detail 03</span>Payment path</legend>
          <label>
            <input type="radio" name="payment" value="cod" defaultChecked />
            <span><strong>Cash on delivery</strong><small>Confirms a local order without collecting payment details</small></span>
            <PackageCheck aria-hidden="true" size={19} />
          </label>
          <label>
            <input type="radio" name="payment" value="razorpay" />
            <span><strong>Razorpay test intent</strong><small>Creates a mock provider order only; no payment is captured</small></span>
            <LockKeyhole aria-hidden="true" size={19} />
          </label>
        </fieldset>

        <label className="checkout-terms">
          <input type="checkbox" name="terms" required />
          <span>I understand this is a local technical test order with no real charge or delivery.</span>
        </label>

        {serviceability && (
          <div className="checkout-serviceability" role="status" aria-live="polite">
            <CheckCircle2 aria-hidden="true" size={18} />
            <span>
              PIN {serviceability.postalCode} is serviceable · approximately {serviceability.estimatedDays} days
            </span>
          </div>
        )}
        {error && <p className="form-error checkout-error" role="alert">{error}</p>}
        <Link className="checkout-return-link" href="/cart"><ArrowLeft aria-hidden="true" size={15} />Return to Bag</Link>
      </div>

      <aside className="order-summary checkout-summary" aria-labelledby="checkout-summary-title">
        <header className="order-summary__heading">
          <div><p className="eyebrow">Server review</p><h2 id="checkout-summary-title">Your order</h2></div>
          <span>{itemCount} {itemCount === 1 ? "piece" : "pieces"}</span>
        </header>
        <div className="checkout-items">
          {cart.items.map((line) => (
            <div key={line.id}>
              <img src={storefrontMediaUrl(line.imageUrl)} alt="" loading="lazy" decoding="async" />
              <span><strong>{line.productName}</strong><small>{line.colourName} · {line.size} · Qty {line.quantity}</small></span>
              <b>{formatINR(line.lineTotalPaise / 100)}</b>
            </div>
          ))}
        </div>
        <dl>
          <div><dt>Bag subtotal</dt><dd>{formatINR(subtotal)}</dd></div>
          <div><dt>Delivery</dt><dd>{quote ? (quote.shippingPaise ? formatINR(quote.shippingPaise / 100) : "Complimentary") : "After PIN review"}</dd></div>
          <div className="summary-total"><dt>{quote ? "Server total" : "Total"}</dt><dd>{quote ? formatINR(quote.totalPaise / 100) : "Pending quote"}</dd></div>
        </dl>
        {quote && (
          <p className="checkout-quote-proof" role="status">
            <Clock3 aria-hidden="true" size={15} /> Quote secured until {new Date(quote.expiresAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
          </p>
        )}
        <button className="primary-button" type="submit" disabled={busy}>
          {phase === "serviceability" && "Checking PIN…"}
          {phase === "quote" && "Securing server total…"}
          {phase === "order" && "Creating local order…"}
          {phase === "payment" && "Creating test intent…"}
          {phase === "idle" && (quote ? "Confirm reviewed order" : "Review server total")}
          {phase === "idle" && <ArrowRight aria-hidden="true" size={15} />}
        </button>
        {storeError && <p className="form-error" role="alert">{storeError}</p>}
        <p className="summary-note">No browser-supplied price or total is sent to the API.</p>
        <ul className="order-summary__assurances" aria-label="Checkout assurances">
          <li><ShieldCheck aria-hidden="true" size={16} /> Signed quote and server-authoritative stock</li>
          <li><PackageCheck aria-hidden="true" size={16} /> Idempotent order creation protects double-submit</li>
        </ul>
        <Link className="order-summary__help" href="/help#questions">Read how the local checkout works</Link>
      </aside>
    </form>
  );
}
