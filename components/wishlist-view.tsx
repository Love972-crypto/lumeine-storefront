"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import type { Product } from "@/lib/catalog-model";
import { colourId, storefrontMediaUrl } from "@/lib/commerce-client";
import { useStore } from "@/lib/store";
import { ProductGrid } from "./product-card";

export function WishlistView() {
  const { wishlist, hydrated, error, retry } = useStore();
  if (!hydrated) {
    return (
      <div className="loading-state" role="status" aria-live="polite">
        <span className="sr-only">Loading wishlist</span>
      </div>
    );
  }
  const saved: Product[] = wishlist.items.map((item) => ({
    id: item.variantId,
    slug: item.productSlug,
    name: item.productName,
    category: "saved-edit",
    categoryLabel: "Saved edit",
    price: item.pricePaise / 100,
    image: storefrontMediaUrl(item.imageUrl),
    colors: [{
      id: colourId(item.colourName),
      name: item.colourName,
      value: "#21171D",
    }],
    sizes: [item.size],
    occasions: [],
    tags: [],
    fabric: "LUMEINE atelier construction",
    fit: `${item.size} · ${item.colourName}`,
    care: "See product details",
    description: `Saved in ${item.colourName}, size ${item.size}.`,
    inStock: item.inStock,
  }));

  if (error && saved.length === 0) {
    return (
      <div className="empty-state" role="alert">
        <Heart aria-hidden="true" size={32} strokeWidth={1.2} />
        <p className="eyebrow">Wishlist connection</p>
        <h1>Your saved edit could not be loaded.</h1>
        <p>{error}</p>
        <button className="primary-button" type="button" onClick={() => void retry()}>
          Try again
        </button>
      </div>
    );
  }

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
