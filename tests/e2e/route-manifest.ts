import { collections, products } from "../../lib/catalog";

export type RouteEntry = {
  path: string;
  kind: "home" | "catalogue" | "collection" | "product" | "commerce" | "editorial";
};

export type UtilityRouteEntry = {
  path: string;
  contentType: RegExp;
};

const fixedStorefrontRoutes: RouteEntry[] = [
  { path: "/", kind: "home" },
  { path: "/shop", kind: "catalogue" },
  { path: "/search", kind: "catalogue" },
  { path: "/wishlist", kind: "commerce" },
  { path: "/cart", kind: "commerce" },
  { path: "/checkout", kind: "commerce" },
  { path: "/order/success", kind: "commerce" },
  { path: "/story", kind: "editorial" },
  { path: "/help", kind: "editorial" },
];

export const storefrontRoutes: RouteEntry[] = [
  ...fixedStorefrontRoutes,
  ...collections.map((collection) => ({
    path: `/collections/${collection.slug}`,
    kind: "collection" as const,
  })),
  ...products.map((product) => ({
    path: `/product/${product.slug}`,
    kind: "product" as const,
  })),
];

export const adminRoutes = ["/", "/status"] as const;

export const storefrontUtilityRoutes: UtilityRouteEntry[] = [
  { path: "/favicon.ico", contentType: /^image\/svg\+xml/u },
  { path: "/robots.txt", contentType: /^text\/plain/u },
  { path: "/sitemap.xml", contentType: /^(?:application|text)\/xml/u },
];

export const adminUtilityRoutes: UtilityRouteEntry[] = [
  { path: "/favicon.ico", contentType: /^image\/svg\+xml/u },
];

export const criticalStorefrontRoutes = [
  "/",
  "/shop?sort=newest",
  "/collections/suit-sets",
  "/collections/dresses",
  `/product/${products[0]?.slug ?? "noor-zari-straight-suit"}`,
  "/search?q=saree",
  "/wishlist",
  "/cart",
  "/checkout",
  "/story",
  "/help",
] as const;

export const expectedRouteCounts = {
  storefront: 68,
  products: 48,
  collections: 11,
  admin: 2,
  storefrontUtilities: 3,
  adminUtilities: 1,
} as const;
