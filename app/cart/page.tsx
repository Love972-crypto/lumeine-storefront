import type { Metadata } from "next";
import Link from "next/link";
import { CartView } from "@/components/cart-view";

export const metadata: Metadata = {
  title: "Bag",
  robots: { index: false, follow: true },
};

export default function CartPage() {
  return (
    <div className="inner-page utility-page commerce-page commerce-page--bag">
      <header className="utility-heading commerce-hero commerce-hero--bag">
        <div className="commerce-hero__copy">
          <p className="eyebrow">Private fitting room / Bag</p>
          <h1>Your edit, held in light.</h1>
          <p className="commerce-hero__lede">
            Refine the size, revisit the colour, and take only what feels unmistakably
            yours.
          </p>
        </div>
        <ol className="commerce-steps" aria-label="Checkout progress">
          <li className="is-current" aria-current="step">
            <span>01</span>
            Bag
          </li>
          <li>
            <span>02</span>
            Details
          </li>
          <li>
            <span>03</span>
            Complete
          </li>
        </ol>
      </header>

      <section className="commerce-assurance" aria-label="Shopping assurances" tabIndex={0}>
        <p>
          <span>Delivery</span>
          Complimentary over ₹2,999
        </p>
        <p>
          <span>Fit</span>
          XS–3XL across the collection
        </p>
        <p>
          <span>Care</span>
          7-day size exchange concept
        </p>
      </section>

      <CartView />

      <section className="commerce-aftercare commerce-aftercare--bag">
        <div>
          <p className="eyebrow">A considered decision</p>
          <h2>Need another look before you decide?</h2>
        </div>
        <p>
          Compare silhouettes in your wishlist, check the fit guide, or return to the
          complete wardrobe. Your Bag remains attached to this private guest session.
        </p>
        <div className="commerce-aftercare__links">
          <Link className="text-link" href="/wishlist">
            View wishlist
          </Link>
          <Link className="text-link" href="/help#size-guide">
            Read the fit guide
          </Link>
        </div>
      </section>
    </div>
  );
}
