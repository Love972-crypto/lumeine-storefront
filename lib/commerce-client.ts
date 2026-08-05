"use client";

import type { Product, ProductVariant } from "./catalog-model";

export type ApiCartItem = {
  id: string;
  variantId: string;
  productSlug: string;
  productName: string;
  sku: string;
  size: string;
  colourName: string;
  colourHex: string;
  imageUrl: string;
  quantity: number;
  unitPricePaise: number;
  lineTotalPaise: number;
  inStock: boolean;
  availableQuantity?: number;
};

export type ApiCart = {
  id: string;
  sessionId: string;
  items: ApiCartItem[];
  itemCount: number;
  subtotalPaise: number;
  currency: "INR";
  updatedAt: string;
};

export type ApiWishlistItem = {
  id: string;
  variantId: string;
  productSlug: string;
  productName: string;
  size: string;
  colourName: string;
  imageUrl: string;
  pricePaise: number;
  inStock: boolean;
  addedAt: string;
};

export type ApiWishlist = {
  id: string;
  sessionId: string;
  items: ApiWishlistItem[];
  updatedAt: string;
};

export type CheckoutAddress = {
  fullName: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: "IN";
  phone: string;
};

export type ApiCheckoutQuote = {
  id: string;
  token: string;
  cartId: string;
  lines: Array<{
    cartItemId: string;
    variantId: string;
    quantity: number;
    unitPricePaise: number;
    lineTotalPaise: number;
  }>;
  subtotalPaise: number;
  discountPaise: number;
  shippingPaise: number;
  taxPaise: number;
  totalPaise: number;
  currency: "INR";
  shippingMethod: "standard";
  freeShippingApplied: boolean;
  expiresAt: string;
  createdAt: string;
};

export type ApiOrderStatus =
  | "draft"
  | "payment_pending"
  | "confirmed"
  | "processing"
  | "completed"
  | "cancelled";

export type ApiPaymentStatus =
  | "not_required"
  | "pending"
  | "authorized"
  | "captured"
  | "failed"
  | "partially_refunded"
  | "refunded";

export type ApiFulfilmentStatus =
  | "unfulfilled"
  | "reserved"
  | "picking"
  | "packed"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "return_requested"
  | "return_in_transit"
  | "returned"
  | "rto";

export type ApiOrder = {
  id: string;
  number: string;
  customerEmail: string;
  shippingAddress: CheckoutAddress;
  billingAddress: CheckoutAddress | null;
  paymentMethod: "razorpay" | "cod";
  orderStatus: ApiOrderStatus;
  paymentStatus: ApiPaymentStatus;
  fulfilmentStatus: ApiFulfilmentStatus;
  items: Array<{
    id: string;
    variantId: string | null;
    sku: string;
    productName: string;
    productSlug: string;
    size: string;
    colourName: string;
    quantity: number;
    unitPricePaise: number;
    discountPaise: number;
    lineTotalPaise: number;
    imageUrl: string | null;
  }>;
  subtotalPaise: number;
  discountPaise: number;
  shippingPaise: number;
  taxPaise: number;
  totalPaise: number;
  currency: "INR";
  history: Array<{
    id: string;
    orderStatus: ApiOrderStatus;
    paymentStatus: ApiPaymentStatus;
    fulfilmentStatus: ApiFulfilmentStatus;
    note: string | null;
    occurredAt: string;
  }>;
  placedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ApiServiceability = {
  serviceable: boolean;
  postalCode: string;
  codAvailable: boolean;
  estimatedDays: number;
  couriers: Array<{ name: string; ratePaise: number; estimatedDays: number }>;
};

export type ApiRazorpayCheckout = {
  orderId: string;
  providerOrderId: string;
  amountPaise: number;
  currency: "INR";
  publicKeyId: string;
  customerEmail: string;
  customerPhone: string;
  expiresAt: string;
};

export type ApiOrderTracking = {
  orderNumber: string;
  orderStatus: ApiOrderStatus;
  paymentStatus: ApiPaymentStatus;
  fulfilmentStatus: ApiFulfilmentStatus;
  shipment: {
    id?: string;
    status?: string;
    awb?: string | null;
    courier?: string | null;
    events?: Array<{
      status: string;
      location: string | null;
      message: string | null;
      occurredAt: string;
    }>;
  } | null;
};

type ApiEnvelope<T> = {
  ok: boolean;
  data?: T;
  error?: { code?: string; message?: string; details?: unknown };
  requestId?: string;
};

type ApiProductDetail = {
  id: string;
  slug: string;
  name: string;
  categorySlug: string;
  categoryName: string;
  tagline: string | null;
  startingPricePaise: number;
  compareAtPricePaise: number | null;
  badge: "new" | "bestseller" | "limited" | "exclusive" | "low_stock" | null;
  colours: Array<{ name: string; hex: string }>;
  sizes: string[];
  primaryMedia: { url: string };
  hoverMedia: { url: string } | null;
  description: string;
  story: string | null;
  fabric: string[];
  care: string[];
  occasions: string[];
  collectionSlugs: string[];
  media: Array<{ url: string; position: number }>;
  variants: Array<{
    id: string;
    productId: string;
    sku: string;
    size: string;
    colour: { name: string; hex: string };
    pricePaise: number;
    compareAtPricePaise: number | null;
    availability: { inStock: boolean; availableQuantity?: number };
    active: boolean;
  }>;
};

type ApiProductPage = {
  items: Array<{ slug: string; primaryMedia: { url: string } }>;
  pageInfo: { totalItems: number };
};

const configuredApiBase = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/u, "");
const detailCache = new Map<string, Promise<Product>>();

export class CommerceClientError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code = "COMMERCE_REQUEST_FAILED",
    readonly requestId?: string,
  ) {
    super(message);
    this.name = "CommerceClientError";
  }
}

function apiBase(): string {
  if (configuredApiBase) {
    try {
      const configured = new URL(configuredApiBase);
      if (
        typeof window !== "undefined" &&
        ["localhost", "127.0.0.1"].includes(configured.hostname) &&
        !["localhost", "127.0.0.1"].includes(window.location.hostname)
      ) {
        configured.hostname = window.location.hostname;
      }
      return configured.toString().replace(/\/$/u, "");
    } catch {
      return configuredApiBase;
    }
  }
  if (typeof window === "undefined") return "http://127.0.0.1:4000/v1";
  return `${window.location.protocol}//${window.location.hostname}:4000/v1`;
}

export function storefrontMediaUrl(value: string): string {
  try {
    const url = new URL(value);
    if (["localhost", "127.0.0.1"].includes(url.hostname)) {
      return `${url.pathname}${url.search}`;
    }
  } catch {
    // The API contract validates absolute URLs. Preserve an invalid value to
    // make an upstream contract violation visible during QA.
  }
  return value;
}

function cookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const prefix = `${encodeURIComponent(name)}=`;
  const match = document.cookie.split("; ").find((entry) => entry.startsWith(prefix));
  return match ? decodeURIComponent(match.slice(prefix.length)) : null;
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  allowCsrfRetry = true,
): Promise<T> {
  const method = (init.method ?? "GET").toUpperCase();
  const mutation = !["GET", "HEAD", "OPTIONS"].includes(method);
  const headers = new Headers(init.headers);
  headers.set("accept", "application/json");
  if (init.body !== undefined) headers.set("content-type", "application/json");
  if (mutation) {
    const csrf = cookie("lumeine_csrf");
    if (csrf) headers.set("x-lumeine-csrf", csrf);
  }

  let response: Response;
  try {
    response = await fetch(`${apiBase()}${path}`, {
      ...init,
      headers,
      cache: "no-store",
      credentials: "include",
    });
  } catch {
    throw new CommerceClientError("The LUMEINE commerce service is unavailable.", 503);
  }

  let envelope: ApiEnvelope<T>;
  try {
    envelope = (await response.json()) as ApiEnvelope<T>;
  } catch {
    throw new CommerceClientError("The commerce service returned an unreadable response.", response.status);
  }

  if (!response.ok || !envelope.ok || envelope.data === undefined) {
    const code = envelope.error?.code ?? "COMMERCE_REQUEST_FAILED";
    if (response.status === 403 && code === "CSRF_INVALID" && allowCsrfRetry) {
      await request("/sessions/guest", {}, false);
      return request<T>(path, init, false);
    }
    throw new CommerceClientError(
      envelope.error?.message ?? "The commerce request failed.",
      response.status,
      code,
      envelope.requestId,
    );
  }
  return envelope.data;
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

function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/gu, "")
    .toLocaleLowerCase("en")
    .replace(/[^a-z0-9]+/gu, "-")
    .replace(/^-|-$/gu, "");
}

export function colourId(name: string): string {
  return legacyColourIds[name] ?? slugify(name);
}

function legacyProductId(mediaUrl: string, slug: string): string {
  const filename = mediaUrl.split("/").pop()?.split("?")[0] ?? "";
  const number = /^(\d{1,3})-/u.exec(filename)?.[1];
  return number ? `lum-${number.padStart(3, "0")}` : `api-${slug}`;
}

function productBadge(value: ApiProductDetail["badge"]): Product["badge"] {
  if (value === "new") return "New";
  if (value === "bestseller") return "Bestseller";
  if (value) return "Limited";
  return undefined;
}

function productFromDetail(value: ApiProductDetail): Product {
  const media = [...value.media].sort((left, right) => left.position - right.position);
  const variants: ProductVariant[] = value.variants.map((variant) => ({
    id: variant.id,
    apiProductId: variant.productId,
    sku: variant.sku,
    size: variant.size,
    colorId: colourId(variant.colour.name),
    colorName: variant.colour.name,
    colorValue: variant.colour.hex,
    price: variant.pricePaise / 100,
    ...(variant.compareAtPricePaise === null
      ? {}
      : { compareAt: variant.compareAtPricePaise / 100 }),
    inStock: variant.active && variant.availability.inStock,
    ...(variant.availability.availableQuantity === undefined
      ? {}
      : { availableQuantity: variant.availability.availableQuantity }),
  }));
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
    ...(productBadge(value.badge) ? { badge: productBadge(value.badge) } : {}),
    image: storefrontMediaUrl(media[0]?.url ?? value.primaryMedia.url),
    ...(media[1]
      ? { alternateImage: storefrontMediaUrl(media[1].url) }
      : value.hoverMedia
        ? { alternateImage: storefrontMediaUrl(value.hoverMedia.url) }
        : {}),
    colors: value.colours.map((item) => ({
      id: colourId(item.name),
      name: item.name,
      value: item.hex,
    })),
    sizes: value.sizes,
    occasions: value.occasions,
    tags: value.collectionSlugs,
    fabric: value.fabric.join(" · "),
    fit: value.tagline ?? "A considered LUMEINE silhouette",
    care: value.care.join(" · "),
    description: value.story || value.description,
    inStock: variants.some((variant) => variant.inStock),
    variants,
  };
}

export async function ensureGuestSession(): Promise<void> {
  await request("/sessions/guest");
}

export async function readCart(): Promise<ApiCart> {
  return request<ApiCart>("/cart");
}

export async function checkServiceability(
  postalCode: string,
  paymentMethod: "razorpay" | "cod",
): Promise<ApiServiceability> {
  return request<ApiServiceability>("/shipping/serviceability", {
    method: "POST",
    body: JSON.stringify({
      postalCode,
      cod: paymentMethod === "cod",
      weightKg: 0.5,
    }),
  });
}

export async function createCheckoutQuote(
  cartId: string,
  shippingAddress: CheckoutAddress,
): Promise<ApiCheckoutQuote> {
  return request<ApiCheckoutQuote>("/checkout/quote", {
    method: "POST",
    body: JSON.stringify({ cartId, shippingAddress, shippingMethod: "standard" }),
  });
}

export async function createCustomerOrder(
  input: {
    cartId: string;
    quoteToken: string;
    customerEmail: string;
    shippingAddress: CheckoutAddress;
    paymentMethod: "razorpay" | "cod";
  },
  idempotencyKey: string,
): Promise<ApiOrder> {
  return request<ApiOrder>("/orders", {
    method: "POST",
    headers: { "idempotency-key": idempotencyKey },
    body: JSON.stringify({ ...input, termsAccepted: true }),
  });
}

export async function createRazorpayCheckout(orderId: string): Promise<ApiRazorpayCheckout> {
  return request<ApiRazorpayCheckout>("/payments/razorpay/order", {
    method: "POST",
    body: JSON.stringify({ orderId }),
  });
}

export async function readOrder(orderNumber: string): Promise<ApiOrder> {
  return request<ApiOrder>(`/orders/${encodeURIComponent(orderNumber)}`);
}

export async function readOrderTracking(orderNumber: string): Promise<ApiOrderTracking> {
  return request<ApiOrderTracking>(`/orders/${encodeURIComponent(orderNumber)}/track`);
}

export async function addCartItem(variantId: string, quantity: number): Promise<ApiCart> {
  return request<ApiCart>("/cart/items", {
    method: "POST",
    body: JSON.stringify({ variantId, quantity }),
  });
}

export async function updateCartItem(
  itemId: string,
  update: { variantId?: string; quantity?: number },
): Promise<ApiCart> {
  return request<ApiCart>(`/cart/items/${encodeURIComponent(itemId)}`, {
    method: "PATCH",
    body: JSON.stringify(update),
  });
}

export async function removeCartItem(itemId: string): Promise<ApiCart> {
  return request<ApiCart>(`/cart/items/${encodeURIComponent(itemId)}`, { method: "DELETE" });
}

export async function readWishlist(): Promise<ApiWishlist> {
  return request<ApiWishlist>("/wishlist");
}

export async function addWishlistItem(variantId: string): Promise<ApiWishlist> {
  return request<ApiWishlist>("/wishlist/items", {
    method: "POST",
    body: JSON.stringify({ variantId }),
  });
}

export async function removeWishlistItem(variantId: string): Promise<ApiWishlist> {
  return request<ApiWishlist>(`/wishlist/items/${encodeURIComponent(variantId)}`, {
    method: "DELETE",
  });
}

export async function readProductDetail(slug: string): Promise<Product> {
  let cached = detailCache.get(slug);
  if (!cached) {
    cached = request<ApiProductDetail>(`/products/${encodeURIComponent(slug)}`).then(productFromDetail);
    detailCache.set(slug, cached);
    cached.catch(() => detailCache.delete(slug));
  }
  return cached;
}

export async function legacyProductSlugs(): Promise<Map<string, string>> {
  const result = await request<ApiProductPage>("/products?page=1&pageSize=100&sort=featured");
  return new Map(
    result.items.map((item) => [legacyProductId(item.primaryMedia.url, item.slug), item.slug]),
  );
}
