import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout-form";

export const metadata: Metadata = {
  title: "Secure local checkout",
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return (
    <div className="inner-page checkout-page commerce-page commerce-page--checkout">
      <header className="utility-heading commerce-hero commerce-hero--checkout">
        <div className="commerce-hero__copy">
          <p className="eyebrow">Private fitting room / Details</p>
          <h1>One final look.</h1>
          <p className="commerce-hero__lede">
            Review the edit against a signed server quote, then create a protected local
            order. No card, UPI, or bank details are requested or stored.
          </p>
        </div>
        <ol className="commerce-steps" aria-label="Checkout progress">
          <li className="is-complete">
            <span>01</span>
            Bag
          </li>
          <li className="is-current" aria-current="step">
            <span>02</span>
            Details
          </li>
          <li>
            <span>03</span>
            Complete
          </li>
        </ol>
      </header>
      <CheckoutForm />
    </div>
  );
}
