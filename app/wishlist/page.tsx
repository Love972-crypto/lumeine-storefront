import type { Metadata } from "next";
import { WishlistView } from "@/components/wishlist-view";

export const metadata: Metadata = { title: "Wishlist" };

export default function WishlistPage() {
  return (
    <div className="inner-page utility-page">
      <header className="utility-heading">
        <p className="eyebrow">Saved for later</p>
        <h1>Your wishlist</h1>
      </header>
      <WishlistView />
    </div>
  );
}
