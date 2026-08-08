import type { Metadata } from "next";
import Link from "next/link";
import { WishlistView } from "@/components/wishlist-view";

export const metadata: Metadata = {
  title: "Wishlist",
  robots: { index: false, follow: true },
};

export default function WishlistPage() {
  return (
    <div className="inner-page utility-page commerce-page commerce-page--wishlist">
      <header className="utility-heading commerce-hero commerce-hero--wishlist">
        <div className="commerce-hero__copy">
          <p className="eyebrow">Private edit / Guest session</p>
          <h1>The pieces that stayed with you.</h1>
          <p className="commerce-hero__lede">
            A personal rail of silhouettes worth returning to—held securely for this
            private guest session, never tied to an account.
          </p>
        </div>
        <div className="wishlist-ritual" aria-label="How wishlist works">
          <span>01 / Notice</span>
          <span>02 / Save</span>
          <span>03 / Revisit</span>
        </div>
      </header>

      <WishlistView />

      <section className="commerce-aftercare commerce-aftercare--wishlist">
        <div>
          <p className="eyebrow">Build the full look</p>
          <h2>Save slowly. Style instinctively.</h2>
        </div>
        <p>
          Move between modern drapes, after-dark tailoring, and the newest Gen Z
          silhouettes. Every saved piece remains private to this guest session.
        </p>
        <div className="commerce-aftercare__links">
          <Link className="text-link" href="/collections/gen-z-edit">
            Enter the Gen Z Edit
          </Link>
          <Link className="text-link" href="/collections/sarees">
            Discover modern drapes
          </Link>
        </div>
      </section>
    </div>
  );
}
