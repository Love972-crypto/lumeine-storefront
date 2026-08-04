"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { products } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { ProductGrid } from "./product-card";

export function WishlistView() {
  const { wishlist, hydrated } = useStore();
  if (!hydrated) {
    return (
      <div className="loading-state" role="status" aria-live="polite">
        <span className="sr-only">Loading wishlist</span>
      </div>
    );
  }
  const saved = products.filter((product) => wishlist.includes(product.id));

  if (saved.length === 0) {
    return (
      <div className="empty-state">
        <Heart aria-hidden="true" size={32} strokeWidth={1.2} />
        <p className="eyebrow">Your wishlist</p>
        <h1>Keep the pieces you want to revisit.</h1>
        <Link className="primary-button" href="/shop">
          Explore LUMEINE
        </Link>
      </div>
    );
  }

  return <ProductGrid items={saved} />;
}
