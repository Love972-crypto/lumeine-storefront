import type { Metadata } from "next";
import { CartView } from "@/components/cart-view";

export const metadata: Metadata = { title: "Bag" };

export default function CartPage() {
  return (
    <div className="inner-page utility-page">
      <header className="utility-heading">
        <p className="eyebrow">Your selection</p>
        <h1>Bag</h1>
      </header>
      <CartView />
    </div>
  );
}
