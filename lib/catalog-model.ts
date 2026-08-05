export type ProductColor = {
  id: string;
  name: string;
  value: string;
};

export type ProductVariant = {
  id: string;
  apiProductId: string;
  sku: string;
  size: string;
  colorId: string;
  colorName: string;
  colorValue: string;
  price: number;
  compareAt?: number;
  inStock: boolean;
  availableQuantity?: number;
};

export type Product = {
  /** Stable prototype id retained while Day 12 migrates device-local state. */
  id: string;
  /** Authoritative API/database id. */
  apiProductId?: string;
  slug: string;
  name: string;
  category: string;
  categoryLabel: string;
  price: number;
  compareAt?: number;
  badge?: "New" | "Bestseller" | "Limited";
  image: string;
  alternateImage?: string;
  colors: ProductColor[];
  sizes: string[];
  occasions: string[];
  tags: string[];
  fabric: string;
  fit: string;
  care: string;
  description: string;
  inStock?: boolean;
  variants?: ProductVariant[];
};

export type Collection = {
  id: string;
  slug: string;
  name: string;
  eyebrow: string;
  description: string;
  image: string;
  productCount: number;
  active: boolean;
};

export function formatINR(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

