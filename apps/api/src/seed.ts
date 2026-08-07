import type { Collection, Product, ProductVariant } from "./domain.js";

const CREATED_AT = "2026-08-01T00:00:00.000Z";

type VariantSeed = {
  id: string;
  sku: string;
  size: string;
  colorId: string;
  colorName: string;
  colorHex: string;
  pricePaise: number;
  compareAtPaise?: number;
  stock: number;
};

const product = (
  base: Omit<Product, "variants" | "createdAt" | "updatedAt">,
  variantSeeds: VariantSeed[],
): { product: Product; stock: Record<string, number> } => {
  const variants: ProductVariant[] = variantSeeds.map((variant) => ({
    id: variant.id,
    productId: base.id,
    sku: variant.sku,
    size: variant.size,
    colorId: variant.colorId,
    colorName: variant.colorName,
    colorHex: variant.colorHex,
    pricePaise: variant.pricePaise,
    compareAtPaise: variant.compareAtPaise ?? null,
    active: true,
  }));
  return {
    product: { ...base, variants, createdAt: CREATED_AT, updatedAt: CREATED_AT },
    stock: Object.fromEntries(variantSeeds.map((variant) => [variant.id, variant.stock])),
  };
};

const seeded = [
  product(
    {
      id: "10000000-0000-4000-8000-000000000001",
      slug: "noor-zari-straight-suit",
      name: "Noor Zari Straight Suit",
      category: "suit-sets",
      categoryLabel: "Suit Sets",
      description:
        "A midnight-plum straight suit traced with champagne zari and a weightless organza dupatta.",
      fabric: "Silk chanderi with hand-finished zari embroidery",
      fit: "Straight, easy silhouette",
      care: "Dry clean only",
      image: "https://lumeine.in/images/products/01-noor-straight-suit.webp",
      alternateImage: "https://lumeine.in/images/products/alt-01-noor-straight-suit.webp",
      badge: "Bestseller",
      occasions: ["Festive", "Wedding Guest"],
      tags: ["new-arrivals", "festive-atelier"],
      collectionSlugs: ["festive-atelier", "woven-in-light"],
      status: "active",
    },
    [
      {
        id: "20000000-0000-4000-8000-000000000001",
        sku: "LUM-NOOR-PL-S",
        size: "S",
        colorId: "plum",
        colorName: "Midnight Plum",
        colorHex: "#21171D",
        pricePaise: 899_000,
        stock: 8,
      },
      {
        id: "20000000-0000-4000-8000-000000000002",
        sku: "LUM-NOOR-PL-M",
        size: "M",
        colorId: "plum",
        colorName: "Midnight Plum",
        colorHex: "#21171D",
        pricePaise: 899_000,
        stock: 3,
      },
      {
        id: "20000000-0000-4000-8000-000000000003",
        sku: "LUM-NOOR-WN-L",
        size: "L",
        colorId: "wine",
        colorName: "Wine",
        colorHex: "#6B2F45",
        pricePaise: 899_000,
        stock: 0,
      },
    ],
  ),
  product(
    {
      id: "10000000-0000-4000-8000-000000000019",
      slug: "luna-sculpted-saree",
      name: "Luna Sculpted Saree",
      category: "sarees",
      categoryLabel: "Sarees & Drapes",
      description: "A contemporary ivory pre-drape shaped by a fine champagne seam of light.",
      fabric: "Silk organza and satin",
      fit: "Pre-draped, body-skimming silhouette",
      care: "Specialist dry clean",
      image: "https://lumeine.in/images/products-v4/luna-sculpted-saree.webp",
      alternateImage: null,
      badge: "Limited",
      occasions: ["Cocktail", "Wedding Guest"],
      tags: ["maison", "new-arrivals"],
      collectionSlugs: ["woven-in-light", "occasion-drapes"],
      status: "active",
    },
    [
      {
        id: "20000000-0000-4000-8000-000000000019",
        sku: "LUM-LUNA-IV-XS",
        size: "XS",
        colorId: "ivory",
        colorName: "Luminous Ivory",
        colorHex: "#F7F2E9",
        pricePaise: 14_990_00,
        stock: 2,
      },
      {
        id: "20000000-0000-4000-8000-000000000020",
        sku: "LUM-LUNA-IV-S",
        size: "S",
        colorId: "ivory",
        colorName: "Luminous Ivory",
        colorHex: "#F7F2E9",
        pricePaise: 14_990_00,
        stock: 4,
      },
    ],
  ),
  product(
    {
      id: "10000000-0000-4000-8000-000000000031",
      slug: "flux-low-rise-denim-set",
      name: "Flux Low-Rise Denim Set",
      category: "denim",
      categoryLabel: "Denim",
      description: "Washed charcoal denim with a fitted vest and extra-long bootcut.",
      fabric: "Washed stretch denim",
      fit: "Fitted vest and low-rise bootcut jean",
      care: "Cold wash inside out",
      image: "https://lumeine.in/images/products-v3/flux-low-rise-denim-set.webp",
      alternateImage: null,
      badge: "New",
      occasions: ["Party", "Everyday"],
      tags: ["gen-z", "new-arrivals"],
      collectionSlugs: ["gen-z-edit"],
      status: "active",
    },
    [
      {
        id: "20000000-0000-4000-8000-000000000031",
        sku: "LUM-FLUX-CH-26",
        size: "XS",
        colorId: "charcoal",
        colorName: "Washed Charcoal",
        colorHex: "#30343A",
        pricePaise: 999_000,
        stock: 5,
      },
      {
        id: "20000000-0000-4000-8000-000000000032",
        sku: "LUM-FLUX-CH-28",
        size: "S",
        colorId: "charcoal",
        colorName: "Washed Charcoal",
        colorHex: "#30343A",
        pricePaise: 999_000,
        stock: 5,
      },
    ],
  ),
  product(
    {
      id: "10000000-0000-4000-8000-000000000041",
      slug: "eira-ivory-slip-dress",
      name: "Eira Ivory Slip Dress",
      category: "dresses",
      categoryLabel: "Dresses",
      description: "A clean ivory slip cut with a bias fall for the Gen Z evening edit.",
      fabric: "Fluid satin",
      fit: "Bias cut",
      care: "Gentle hand wash",
      image: "https://lumeine.in/images/products-v4/eira-ivory-slip-dress.webp",
      alternateImage: null,
      badge: "New",
      occasions: ["Party"],
      tags: ["gen-z", "new-arrivals"],
      collectionSlugs: ["gen-z-edit"],
      status: "active",
    },
    [
      {
        id: "20000000-0000-4000-8000-000000000041",
        sku: "LUM-EIRA-IV-XS",
        size: "XS",
        colorId: "ivory",
        colorName: "Luminous Ivory",
        colorHex: "#F7F2E9",
        pricePaise: 249_000,
        compareAtPaise: 299_000,
        stock: 20,
      },
      {
        id: "20000000-0000-4000-8000-000000000042",
        sku: "LUM-EIRA-IV-S",
        size: "S",
        colorId: "ivory",
        colorName: "Luminous Ivory",
        colorHex: "#F7F2E9",
        pricePaise: 249_000,
        compareAtPaise: 299_000,
        stock: 20,
      },
    ],
  ),
];

export const seedProducts: Product[] = seeded.map((entry) => entry.product);
export const seedStock: Record<string, number> = Object.assign(
  {},
  ...seeded.map((entry) => entry.stock),
);

export const seedCollections: Collection[] = [
  {
    id: "30000000-0000-4000-8000-000000000001",
    slug: "festive-atelier",
    name: "The Festive Atelier",
    description: "Zari, silk and ceremonial silhouettes woven in light.",
    image: "https://lumeine.in/images/collections/festive-atelier.webp",
    active: true,
  },
  {
    id: "30000000-0000-4000-8000-000000000002",
    slug: "gen-z-edit",
    name: "The Gen Z Edit",
    description: "Directional denim, dresses and after-dark forms.",
    image: "https://lumeine.in/images/collections/gen-z-edit.webp",
    active: true,
  },
  {
    id: "30000000-0000-4000-8000-000000000003",
    slug: "woven-in-light",
    name: "Woven in Light",
    description: "The signature LUMIÈRE language across tailoring and drape.",
    image: "https://lumeine.in/images/collections/woven-in-light.webp",
    active: true,
  },
  {
    id: "30000000-0000-4000-8000-000000000004",
    slug: "occasion-drapes",
    name: "Occasion Drapes",
    description: "Contemporary sarees with sculptural movement.",
    image: "https://lumeine.in/images/collections/occasion-drapes.webp",
    active: true,
  },
];
