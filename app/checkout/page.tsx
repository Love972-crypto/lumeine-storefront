import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout-form";

export const metadata: Metadata = { title: "Demo checkout" };

export default function CheckoutPage() {
  return (
    <div className="inner-page checkout-page">
      <header className="utility-heading">
        <p className="eyebrow">Secure demonstration</p>
        <h1>Checkout</h1>
      </header>
      <CheckoutForm />
    </div>
  );
}
