"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { products } from "./catalog";

export type CartLine = {
  productId: string;
  colorId: string;
  size: string;
  quantity: number;
};

type StoreContextValue = {
  cart: CartLine[];
  wishlist: string[];
  cartCount: number;
  hydrated: boolean;
  addToCart: (line: Omit<CartLine, "quantity">, quantity?: number) => void;
  removeFromCart: (index: number) => void;
  updateQuantity: (index: number, quantity: number) => void;
  updateSize: (index: number, size: string) => void;
  toggleWishlist: (productId: string) => void;
  moveToWishlist: (index: number) => void;
  clearCart: () => void;
};

const CART_KEY = "lumeine:cart:v1";
const WISHLIST_KEY = "lumeine:wishlist:v1";
const StoreContext = createContext<StoreContextValue | null>(null);

function isCartLine(value: unknown): value is CartLine {
  if (!value || typeof value !== "object") return false;
  const line = value as Partial<CartLine>;
  const product = products.find((item) => item.id === line.productId);
  return (
    Boolean(product) &&
    typeof line.productId === "string" &&
    typeof line.colorId === "string" &&
    typeof line.size === "string" &&
    typeof line.quantity === "number" &&
    Number.isInteger(line.quantity) &&
    line.quantity > 0 &&
    line.quantity <= 10 &&
    Boolean(product?.colors.some((color) => color.id === line.colorId)) &&
    Boolean(product?.sizes.includes(line.size))
  );
}

function isWishlist(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every(
      (id) => typeof id === "string" && products.some((product) => product.id === id),
    )
  );
}

function readJson<T>(key: string, validate: (value: unknown) => value is T, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    return validate(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const hydrationTask = window.setTimeout(() => {
      setCart(
        readJson(
          CART_KEY,
          (value): value is CartLine[] => Array.isArray(value) && value.every(isCartLine),
          [],
        ),
      );
      setWishlist(readJson(WISHLIST_KEY, isWishlist, []));
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(hydrationTask);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.storeHydrated = hydrated ? "true" : "false";
    return () => {
      delete document.documentElement.dataset.storeHydrated;
    };
  }, [hydrated]);

  useEffect(() => {
    if (hydrated) window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart, hydrated]);

  useEffect(() => {
    if (hydrated) window.localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
  }, [wishlist, hydrated]);

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === CART_KEY) {
        setCart(
          readJson(
            CART_KEY,
            (value): value is CartLine[] => Array.isArray(value) && value.every(isCartLine),
            [],
          ),
        );
      }
      if (event.key === WISHLIST_KEY) {
        setWishlist(readJson(WISHLIST_KEY, isWishlist, []));
      }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const addToCart = useCallback(
    (line: Omit<CartLine, "quantity">, quantity = 1) => {
      if (!hydrated) return;
      setCart((current) => {
        const index = current.findIndex(
          (item) =>
            item.productId === line.productId &&
            item.colorId === line.colorId &&
            item.size === line.size,
        );
        if (index === -1) return [...current, { ...line, quantity }];
        return current.map((item, itemIndex) =>
          itemIndex === index
            ? { ...item, quantity: Math.min(10, item.quantity + quantity) }
            : item,
        );
      });
    },
    [hydrated],
  );

  const removeFromCart = useCallback((index: number) => {
    if (!hydrated) return;
    setCart((current) => current.filter((_, itemIndex) => itemIndex !== index));
  }, [hydrated]);

  const updateQuantity = useCallback((index: number, quantity: number) => {
    if (!hydrated) return;
    setCart((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, quantity: Math.max(1, Math.min(10, quantity)) } : item,
      ),
    );
  }, [hydrated]);

  const updateSize = useCallback((index: number, size: string) => {
    if (!hydrated) return;
    setCart((current) => {
      const target = current[index];
      if (!target || target.size === size) return current;
      const withoutTarget = current.filter((_, itemIndex) => itemIndex !== index);
      const duplicateIndex = withoutTarget.findIndex(
        (item) =>
          item.productId === target.productId &&
          item.colorId === target.colorId &&
          item.size === size,
      );
      if (duplicateIndex === -1) {
        return current.map((item, itemIndex) =>
          itemIndex === index ? { ...item, size } : item,
        );
      }
      return withoutTarget.map((item, itemIndex) =>
        itemIndex === duplicateIndex
          ? { ...item, quantity: Math.min(10, item.quantity + target.quantity) }
          : item,
      );
    });
  }, [hydrated]);

  const toggleWishlist = useCallback((productId: string) => {
    if (!hydrated) return;
    setWishlist((current) =>
      current.includes(productId)
        ? current.filter((id) => id !== productId)
        : [...current, productId],
    );
  }, [hydrated]);

  const moveToWishlist = useCallback((index: number) => {
    if (!hydrated) return;
    const line = cart[index];
    if (!line) return;
    setWishlist((saved) =>
      saved.includes(line.productId) ? saved : [...saved, line.productId],
    );
    setCart((current) => current.filter((_, itemIndex) => itemIndex !== index));
  }, [cart, hydrated]);

  const clearCart = useCallback(() => {
    if (hydrated) setCart([]);
  }, [hydrated]);

  const value = useMemo(
    () => ({
      cart,
      wishlist,
      cartCount: cart.reduce((total, line) => total + line.quantity, 0),
      hydrated,
      addToCart,
      removeFromCart,
      updateQuantity,
      updateSize,
      toggleWishlist,
      moveToWishlist,
      clearCart,
    }),
    [
      cart,
      wishlist,
      hydrated,
      addToCart,
      removeFromCart,
      updateQuantity,
      updateSize,
      toggleWishlist,
      moveToWishlist,
      clearCart,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore must be used within StoreProvider");
  return value;
}
