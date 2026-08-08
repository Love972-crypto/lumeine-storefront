import type { CatalogQuery } from "./catalog-filter";
import type { Collection, Product, ProductVariant } from "./catalog-model";
import { isLocalNetworkHostname } from "./local-network-origin";

type ApiEnvelope<T> = {
  ok: boolean;
  data: T;
  requestId?: string;
};

type ApiMedia = {
  id: string;
  type: "image" | "video";
  url: string;
  alt: string;
  width: number;
  height: number;
  position: number;
};

type ApiColour = { name: string; hex: string };

type ApiProductSummary = {
  id: string;
  slug: string;
  name: string;
  categorySlug: string;
  categoryName: string;
  tagline: string | null;
  startingPricePaise: number;
  compareAtPricePaise: number | null;
  badge: "new" | "bestseller" | "limited" | "exclusive" | "low_stock" | null;
  colours: ApiColour[];
  sizes: string[];
  searchTerms: string[];
  primaryMedia: ApiMedia;
  hoverMedia: ApiMedia | null;
  inStock: boolean;
};

type ApiProductDetail = ApiProductSummary & {
  description: string;
  story: string | null;
  fabric: string[];
  care: string[];
  occasions: string[];
  collectionSlugs: string[];
  media: ApiMedia[];
  variants: Array<{
    id: string;
    productId: string;
    sku: string;
    size: string;
    colour: ApiColour;
    pricePaise: number;
    compareAtPricePaise: number | null;
    availability: { inStock: boolean; availableQuantity?: number };
    active: boolean;
  }>;
};

type ApiPage<T> = {
  items: T[];
  pageInfo: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
};

type ApiCollection = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  heroMedia?: ApiMedia | null;
  image?: string;
  productCount?: number;
  active: boolean;
};

export type CataloguePage = {
  items: Product[];
  total: number;
};

const apiBase = (
  process.env.COMMERCE_API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://127.0.0.1:4000/v1"
).replace(/\/$/u, "");

export class CommerceApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly requestId?: string,
  ) {
    super(message);
    this.name = "CommerceApiError";
  }
}

function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/gu, "")
    .toLocaleLowerCase("en")
    .replace(/[^a-z0-9]+/gu, "-")
    .replace(/^-|-$/gu, "");
}

const legacyColourIds: Record<string, string> = {
  "Midnight Plum": "plum",
  Wine: "wine",
  Mulberry: "mulberry",
  "Dusty Lotus": "lotus",
  "Luminous Ivory": "ivory",
  "Dawn Rose": "rose",
  Champagne: "champagne",
  "Deep Teal": "teal",
  "Burnished Gold": "gold",
  Saffron: "saffron",
  Ruby: "ruby",
  "Pearl Grey": "pearl",
  Indigo: "indigo",
  "Antique Gold": "gold",
  "Burnished Zari": "gold",
  "Ink Plum": "ink",
  "Wine Ombré": "wine",
  "Deep Wine": "wine",
  "After Dark": "black",
  "Raw Indigo": "indigo",
  "Washed Ink": "ink",
  "Midnight Indigo": "indigo",
  "Atelier Sand": "sand",
  "Muted Pistachio": "pistachio",
  "Powder Blue": "powder-blue",
  "Botanical Navy": "navy",
  "Ink Black": "ink",
  "Icy Blue": "ice-blue",
  "Opal Silver": "opal",
  "Opera Red": "opera-red",
  "Liquid Silver": "silver",
  "Desert Khaki": "khaki",
};

function colourId(name: string): string {
  return legacyColourIds[name] ?? slugify(name);
}

function localMediaUrl(url: string): string {
  try {
    const parsed = new URL(url);
    if (isLocalNetworkHostname(parsed.hostname)) {
      // Local API media is exposed through the storefront's same-origin media
      // route. Relative URLs keep server-rendered markup usable from LAN hosts.
      return `${parsed.pathname}${parsed.search}`;
    }
  } catch {
    // Contract validation happens at the API boundary. Preserve the URL for a
    // useful broken-media signal if an upstream adapter violates the contract.
  }
  return url;
}

function legacyProductId(mediaUrl: string, slug: string): string {
  const filename = mediaUrl.split("/").pop()?.split("?")[0] ?? "";
  const number = /^(\d{1,3})-/u.exec(filename)?.[1];
  return number ? `lum-${number.padStart(3, "0")}` : `api-${slug}`;
}

function badge(value: ApiProductSummary["badge"]): Product["badge"] {
  if (value === "new") return "New";
  if (value === "bestseller") return "Bestseller";
  if (value === "limited" || value === "exclusive" || value === "low_stock") {
    return "Limited";
  }
  return undefined;
}

function titleCase(value: string): string {
  return value.replaceAll("_", " ").replace(/\b\w/gu, (letter) => letter.toUpperCase());
}

function mapVariant(value: ApiProductDetail["variants"][number]): ProductVariant {
  return {
    id: value.id,
    apiProductId: value.productId,
    sku: value.sku,
    size: value.size,
    colorId: colourId(value.colour.name),
    colorName: value.colour.name,
    colorValue: value.colour.hex,
    price: value.pricePaise / 100,
    ...(value.compareAtPricePaise === null
      ? {}
      : { compareAt: value.compareAtPricePaise / 100 }),
    inStock: value.active && value.availability.inStock,
    ...(value.availability.availableQuantity === undefined
      ? {}
      : { availableQuantity: value.availability.availableQuantity }),
  };
}

function mapSummary(value: ApiProductSummary): Product {
  return {
    id: legacyProductId(value.primaryMedia.url, value.slug),
    apiProductId: value.id,
    slug: value.slug,
    name: value.name,
    category: value.categorySlug,
    categoryLabel: value.categoryName,
    price: value.startingPricePaise / 100,
    ...(value.compareAtPricePaise === null
      ? {}
      : { compareAt: value.compareAtPricePaise / 100 }),
    ...(badge(value.badge) ? { badge: badge(value.badge) } : {}),
    image: localMediaUrl(value.primaryMedia.url),
    ...(value.hoverMedia ? { alternateImage: localMediaUrl(value.hoverMedia.url) } : {}),
    colors: value.colours.map((colour) => ({
      id: colourId(colour.name),
      name: colour.name,
      value: colour.hex,
    })),
    sizes: value.sizes,
    occasions: [],
    tags: value.searchTerms,
    fabric: "LUMIÈRE atelier construction",
    fit: value.tagline ?? "A considered LUMIÈRE silhouette",
    care: "See the product detail for care guidance",
    description: value.tagline ?? "A considered LUMIÈRE silhouette.",
    inStock: value.inStock,
  };
}

function mapDetail(value: ApiProductDetail): Product {
  const media = [...value.media].sort((a, b) => a.position - b.position);
  return {
    ...mapSummary(value),
    description: value.story || value.description,
    fabric: value.fabric.join(" · "),
    care: value.care.join(" · "),
    occasions: value.occasions.map(titleCase),
    tags: value.collectionSlugs,
    image: localMediaUrl(media[0]?.url ?? value.primaryMedia.url),
    ...(media[1]
      ? { alternateImage: localMediaUrl(media[1].url) }
      : value.hoverMedia
        ? { alternateImage: localMediaUrl(value.hoverMedia.url) }
        : {}),
    variants: value.variants.map(mapVariant),
  };
}

function mapCollection(value: ApiCollection): Collection {
  return {
    id: value.id,
    slug: value.slug,
    name: value.name,
    eyebrow: `LUMIÈRE / ${value.name}`,
    description: value.description ?? "A considered LUMIÈRE edit.",
    image: localMediaUrl(value.heroMedia?.url ?? value.image ?? ""),
    productCount: value.productCount ?? 0,
    active: value.active,
  };
}

async function request<T>(path: string, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${apiBase}${path}`, {
      cache: "no-store",
      headers: { accept: "application/json" },
      signal,
    });
  } catch {
    throw new CommerceApiError("The LUMIÈRE catalogue is temporarily unavailable.", 503);
  }

  let payload: ApiEnvelope<T> | undefined;
  try {
    payload = (await response.json()) as ApiEnvelope<T>;
  } catch {
    throw new CommerceApiError("The catalogue returned an unreadable response.", response.status);
  }
  if (!response.ok || !payload.ok || payload.data === undefined) {
    throw new CommerceApiError(
      response.status === 404 ? "That LUMIÈRE edit could not be found." : "The catalogue request failed.",
      response.status,
      payload.requestId,
    );
  }
  return payload.data;
}

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

function queryString(query: CatalogQuery, collection?: string, pageSize = 100): string {
  const params = new URLSearchParams({ page: "1", pageSize: String(pageSize) });
  const values = {
    q: first(query.q).trim(),
    category: first(query.category),
    collection: collection ?? "",
    occasion: first(query.occasion).toLocaleLowerCase("en").replaceAll(" ", "_"),
    size: first(query.size),
    colour: first(query.color),
  };
  Object.entries(values).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  const maximum = Number(first(query.max));
  if (Number.isFinite(maximum) && maximum > 0) {
    params.set("maxPricePaise", String(Math.round(maximum * 100)));
  }
  const sort = first(query.sort);
  params.set(
    "sort",
    sort === "price-low"
      ? "price_asc"
      : sort === "price-high"
        ? "price_desc"
        : sort === "newest"
          ? "newest"
          : "featured",
  );
  return params.toString();
}

export async function getProducts(query: CatalogQuery = {}): Promise<CataloguePage> {
  const result = await request<ApiPage<ApiProductSummary>>(`/products?${queryString(query)}`);
  return { items: result.items.map(mapSummary), total: result.pageInfo.totalItems };
}

export async function getPublishedProductSlugs(signal?: AbortSignal): Promise<string[]> {
  const slugs = new Set<string>();
  const pageSize = 100;
  let page = 1;
  let totalPages = 1;

  do {
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
      sort: "featured",
    });
    const result = await request<ApiPage<ApiProductSummary>>(`/products?${params}`, signal);
    result.items.forEach((product) => slugs.add(product.slug));

    const declaredTotalPages = result.pageInfo.totalPages;
    if (!Number.isSafeInteger(declaredTotalPages) || declaredTotalPages < 1 || declaredTotalPages > 1_000) {
      throw new CommerceApiError("The catalogue returned invalid sitemap pagination.", 502);
    }
    totalPages = declaredTotalPages;
    page += 1;
  } while (page <= totalPages);

  return [...slugs].sort((left, right) => left.localeCompare(right, "en"));
}

export async function searchProducts(query: CatalogQuery): Promise<CataloguePage> {
  const result = await request<ApiPage<ApiProductSummary>>(`/search?${queryString(query)}`);
  return { items: result.items.map(mapSummary), total: result.pageInfo.totalItems };
}

export async function getProduct(slug: string): Promise<Product | null> {
  try {
    return mapDetail(await request<ApiProductDetail>(`/products/${encodeURIComponent(slug)}`));
  } catch (error) {
    if (error instanceof CommerceApiError && error.status === 404) return null;
    throw error;
  }
}

export async function getRelatedProducts(product: Product): Promise<Product[]> {
  const result = await getProducts({ category: product.category });
  return result.items.filter((item) => item.slug !== product.slug).slice(0, 4);
}

export async function getCollections(signal?: AbortSignal): Promise<Collection[]> {
  const result = await request<ApiCollection[]>("/collections", signal);
  return result.filter((collection) => collection.active).map(mapCollection);
}

export async function getCollectionProducts(
  slug: string,
  query: CatalogQuery = {},
): Promise<{ collection: Collection; items: Product[]; total: number } | null> {
  try {
    const result = await request<{
      collection: ApiCollection;
      products: ApiPage<ApiProductSummary>;
    }>(`/collections/${encodeURIComponent(slug)}?${queryString(query, undefined)}`);
    return {
      collection: mapCollection(result.collection),
      items: result.products.items.map(mapSummary),
      total: result.products.pageInfo.totalItems,
    };
  } catch (error) {
    if (error instanceof CommerceApiError && error.status === 404) return null;
    throw error;
  }
}
