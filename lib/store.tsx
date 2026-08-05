"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { Product, ProductVariant } from "./catalog-model";
import {
  addCartItem,
  addWishlistItem,
  type ApiCart,
  type ApiWishlist,
  CommerceClientError,
  ensureGuestSession,
  legacyProductSlugs,
  readCart,
  readProductDetail,
  readWishlist,
  removeCartItem,
  removeWishlistItem,
  updateCartItem,
} from "./commerce-client";

type LegacyCartLine = {
  productId: string;
  colorId: string;
  size: string;
  quantity: number;
};

type StoreContextValue = {
  cart: ApiCart;
  wishlist: ApiWishlist;
  productsBySlug: Record<string, Product>;
  cartCount: number;
  hydrated: boolean;
  pending: boolean;
  error: string;
  addToCart: (
    product: Product,
    selection: { colorId: string; size: string },
    quantity?: number,
  ) => Promise<void>;
  removeFromCart: (itemId: string) => Promise<void>;
  updateQuantity: (itemId: string, quantity: number) => Promise<void>;
  updateSize: (
    itemId: string,
    productSlug: string,
    colourName: string,
    size: string,
  ) => Promise<void>;
  toggleWishlist: (product: Product, colorId?: string, size?: string) => Promise<void>;
  moveToWishlist: (itemId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  retry: () => Promise<void>;
};

const emptyCart: ApiCart = {
  id: "",
  sessionId: "",
  items: [],
  itemCount: 0,
  subtotalPaise: 0,
  currency: "INR",
  updatedAt: "",
};

const emptyWishlist: ApiWishlist = {
  id: "",
  sessionId: "",
  items: [],
  updatedAt: "",
};

const LEGACY_CART_KEY = "lumeine:cart:v1";
const LEGACY_WISHLIST_KEY = "lumeine:wishlist:v1";
const StoreContext = createContext<StoreContextValue | null>(null);

function readLegacyCart(): LegacyCartLine[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(LEGACY_CART_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((value): value is LegacyCartLine => {
      if (!value || typeof value !== "object") return false;
      const line = value as Partial<LegacyCartLine>;
      return (
        typeof line.productId === "string" &&
        typeof line.colorId === "string" &&
        typeof line.size === "string" &&
        typeof line.quantity === "number" &&
        Number.isInteger(line.quantity) &&
        line.quantity > 0 &&
        line.quantity <= 10
      );
    });
  } catch {
    return [];
  }
}

function readLegacyWishlist(): string[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(LEGACY_WISHLIST_KEY) ?? "[]");
    return Array.isArray(parsed)
      ? parsed.filter((value): value is string => typeof value === "string")
      : [];
  } catch {
    return [];
  }
}

function findVariant(
  product: Product,
  colorId?: string,
  size?: string,
): ProductVariant | undefined {
  const variants = product.variants ?? [];
  return (
    variants.find(
      (variant) =>
        variant.inStock &&
        (!colorId || variant.colorId === colorId) &&
        (!size || variant.size === size),
    ) ?? variants.find((variant) => variant.inStock)
  );
}

function errorMessage(error: unknown): string {
  if (error instanceof CommerceClientError) return error.message;
  return error instanceof Error ? error.message : "The commerce service could not be reached.";
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<ApiCart>(emptyCart);
  const [wishlist, setWishlist] = useState<ApiWishlist>(emptyWishlist);
  const [productsBySlug, setProductsBySlug] = useState<Record<string, Product>>({});
  const [hydrated, setHydrated] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const broadcast = useRef<BroadcastChannel | null>(null);
  const disposed = useRef(false);

  const loadCartProducts = useCallback(async (nextCart: ApiCart) => {
    const slugs = [...new Set(nextCart.items.map((item) => item.productSlug))];
    const products = await Promise.all(slugs.map((slug) => readProductDetail(slug)));
    if (!disposed.current) {
      setProductsBySlug((current) => ({
        ...current,
        ...Object.fromEntries(products.map((product) => [product.slug, product])),
      }));
    }
  }, []);

  const publishState = useCallback(
    async (nextCart: ApiCart, nextWishlist: ApiWishlist, announce = true) => {
      if (disposed.current) return;
      setCart(nextCart);
      setWishlist(nextWishlist);
      await loadCartProducts(nextCart);
      if (announce) broadcast.current?.postMessage("refresh");
    },
    [loadCartProducts],
  );

  const refresh = useCallback(async (announce = false) => {
    const [nextCart, nextWishlist] = await Promise.all([readCart(), readWishlist()]);
    await publishState(nextCart, nextWishlist, announce);
  }, [publishState]);

  const migrateLegacy = useCallback(async () => {
    const legacyCart = readLegacyCart();
    const legacyWishlist = readLegacyWishlist();
    if (legacyCart.length === 0 && legacyWishlist.length === 0) return;

    const slugs = await legacyProductSlugs();
    let currentCart = await readCart();
    let currentWishlist = await readWishlist();

    for (const line of legacyCart) {
      const slug = slugs.get(line.productId);
      if (!slug) continue;
      const product = await readProductDetail(slug);
      const variant = findVariant(product, line.colorId, line.size);
      if (!variant) continue;
      const existing = currentCart.items.find((item) => item.variantId === variant.id);
      currentCart = existing
        ? existing.quantity >= line.quantity
          ? currentCart
          : await updateCartItem(existing.id, { quantity: line.quantity })
        : await addCartItem(variant.id, line.quantity);
    }

    for (const productId of legacyWishlist) {
      const slug = slugs.get(productId);
      if (!slug || currentWishlist.items.some((item) => item.productSlug === slug)) continue;
      const product = await readProductDetail(slug);
      const variant = findVariant(product);
      if (variant) currentWishlist = await addWishlistItem(variant.id);
    }

    window.localStorage.removeItem(LEGACY_CART_KEY);
    window.localStorage.removeItem(LEGACY_WISHLIST_KEY);
    await publishState(currentCart, currentWishlist, true);
  }, [publishState]);

  const initialize = useCallback(async () => {
    setPending(true);
    setError("");
    try {
      await ensureGuestSession();
      await migrateLegacy();
      await refresh();
    } catch (initializationError) {
      if (!disposed.current) setError(errorMessage(initializationError));
    } finally {
      if (!disposed.current) {
        setHydrated(true);
        setPending(false);
      }
    }
  }, [migrateLegacy, refresh]);

  useEffect(() => {
    disposed.current = false;
    broadcast.current = new BroadcastChannel("lumeine:commerce:v1");
    broadcast.current.addEventListener("message", () => void refresh().catch(() => undefined));
    const onFocus = () => void refresh().catch(() => undefined);
    window.addEventListener("focus", onFocus);
    queueMicrotask(() => void initialize());
    return () => {
      disposed.current = true;
      window.removeEventListener("focus", onFocus);
      broadcast.current?.close();
      broadcast.current = null;
    };
  }, [initialize, refresh]);

  useEffect(() => {
    document.documentElement.dataset.storeHydrated = hydrated ? "true" : "false";
    return () => {
      delete document.documentElement.dataset.storeHydrated;
    };
  }, [hydrated]);

  const runMutation = useCallback(async <T,>(mutation: () => Promise<T>, apply: (value: T) => void) => {
    setPending(true);
    setError("");
    try {
      const value = await mutation();
      if (!disposed.current) apply(value);
      broadcast.current?.postMessage("refresh");
    } catch (mutationError) {
      const message = errorMessage(mutationError);
      if (!disposed.current) setError(message);
      throw mutationError;
    } finally {
      if (!disposed.current) setPending(false);
    }
  }, []);

  const resolveVariant = useCallback(async (
    product: Product,
    colorId?: string,
    size?: string,
  ) => {
    const detailed = product.variants ? product : await readProductDetail(product.slug);
    const variant = findVariant(detailed, colorId, size);
    if (!variant) {
      throw new CommerceClientError("That size and colour is unavailable.", 409, "VARIANT_UNAVAILABLE");
    }
    setProductsBySlug((current) => ({ ...current, [detailed.slug]: detailed }));
    return variant;
  }, []);

  const addToCart = useCallback(async (
    product: Product,
    selection: { colorId: string; size: string },
    quantity = 1,
  ) => {
    const variant = await resolveVariant(product, selection.colorId, selection.size);
    await runMutation(
      () => addCartItem(variant.id, quantity),
      (nextCart) => {
        setCart(nextCart);
        void loadCartProducts(nextCart);
      },
    );
  }, [loadCartProducts, resolveVariant, runMutation]);

  const removeFromCart = useCallback(async (itemId: string) => {
    await runMutation(
      () => removeCartItem(itemId),
      (nextCart) => setCart(nextCart),
    );
  }, [runMutation]);

  const updateQuantity = useCallback(async (itemId: string, quantity: number) => {
    await runMutation(
      () => updateCartItem(itemId, { quantity: Math.max(1, Math.min(10, quantity)) }),
      (nextCart) => setCart(nextCart),
    );
  }, [runMutation]);

  const updateSize = useCallback(async (
    itemId: string,
    productSlug: string,
    colourName: string,
    size: string,
  ) => {
    const product = await readProductDetail(productSlug);
    const variant = findVariant(
      product,
      product.colors.find((colour) => colour.name === colourName)?.id,
      size,
    );
    if (!variant) {
      throw new CommerceClientError("That size is unavailable in this colour.", 409, "VARIANT_UNAVAILABLE");
    }
    await runMutation(
      () => updateCartItem(itemId, { variantId: variant.id }),
      (nextCart) => setCart(nextCart),
    );
  }, [runMutation]);

  const toggleWishlist = useCallback(async (
    product: Product,
    colorId?: string,
    size?: string,
  ) => {
    const existing = wishlist.items.filter((item) => item.productSlug === product.slug);
    if (existing.length > 0) {
      await runMutation(
        async () => {
          let next = wishlist;
          for (const item of existing) next = await removeWishlistItem(item.variantId);
          return next;
        },
        (nextWishlist) => setWishlist(nextWishlist),
      );
      return;
    }
    const variant = await resolveVariant(product, colorId, size);
    await runMutation(
      () => addWishlistItem(variant.id),
      (nextWishlist) => setWishlist(nextWishlist),
    );
  }, [resolveVariant, runMutation, wishlist]);

  const moveToWishlist = useCallback(async (itemId: string) => {
    const line = cart.items.find((item) => item.id === itemId);
    if (!line) return;
    setPending(true);
    setError("");
    try {
      let nextWishlist = wishlist;
      if (!wishlist.items.some((item) => item.productSlug === line.productSlug)) {
        nextWishlist = await addWishlistItem(line.variantId);
      }
      const nextCart = await removeCartItem(line.id);
      setWishlist(nextWishlist);
      setCart(nextCart);
      broadcast.current?.postMessage("refresh");
    } catch (moveError) {
      setError(errorMessage(moveError));
      throw moveError;
    } finally {
      setPending(false);
    }
  }, [cart, wishlist]);

  const clearCart = useCallback(async () => {
    setPending(true);
    try {
      let nextCart = cart;
      for (const item of cart.items) nextCart = await removeCartItem(item.id);
      setCart(nextCart);
      broadcast.current?.postMessage("refresh");
    } finally {
      setPending(false);
    }
  }, [cart]);

  const value: StoreContextValue = {
    cart,
    wishlist,
    productsBySlug,
    cartCount: cart.itemCount,
    hydrated,
    pending,
    error,
    addToCart,
    removeFromCart,
    updateQuantity,
    updateSize,
    toggleWishlist,
    moveToWishlist,
    clearCart,
    retry: initialize,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore must be used within StoreProvider");
  return value;
}
