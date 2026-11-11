"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { CartItem } from "@/types";
import { useToast } from "@/context/ToastContext";

interface CartContextType {
  cart: CartItem[];
  addToCart: (item: Omit<CartItem, "id"> & { id?: string }) => void;
  removeFromCart: (id: string) => void;
  updateQuantity: (id: string, delta: number) => void;
  clearCart: () => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  totalItems: number;
  subtotal: number;
}

const STORAGE_KEY = "mewazar_cart";
const MAX_QUANTITY_PER_LINE = 20;

const CartContext = createContext<CartContextType | undefined>(undefined);

/** Reads and validates the saved cart so corrupted storage cannot crash the app. */
function loadCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (i): i is CartItem =>
        !!i &&
        typeof i.id === "string" &&
        typeof i.price === "number" &&
        typeof i.quantity === "number" &&
        i.quantity > 0,
    );
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>(loadCart);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const toast = useToast();

  // Persist the cart on every change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Storage may be unavailable (private mode); the cart still works in memory.
    }
  }, [cart]);

  const addToCart = useCallback(
    (item: Omit<CartItem, "id"> & { id?: string }) => {
      const cartItemId = `${item.productId}-${item.weight}`;

      // Immutable update: safe under React StrictMode double invocation
      setCart((prev) => {
        const existing = prev.find((i) => i.id === cartItemId);
        if (existing) {
          return prev.map((i) =>
            i.id === cartItemId
              ? {
                  ...i,
                  quantity: Math.min(MAX_QUANTITY_PER_LINE, i.quantity + item.quantity),
                }
              : i,
          );
        }
        return [
          ...prev,
          { ...item, id: cartItemId, quantity: Math.min(MAX_QUANTITY_PER_LINE, item.quantity) },
        ];
      });

      toast.success("Added to your basket", `${item.name} (${item.weight})`, {
        label: "View cart",
        onClick: () => setIsCartOpen(true),
      });
    },
    [toast],
  );

  const removeFromCart = useCallback(
    (id: string) => {
      const removed = cart.find((item) => item.id === id);
      setCart((prev) => prev.filter((item) => item.id !== id));
      if (removed) toast.info("Removed from your basket", `${removed.name} (${removed.weight})`);
    },
    [cart, toast],
  );

  const updateQuantity = useCallback((id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === id
            ? {
                ...item,
                quantity: Math.min(MAX_QUANTITY_PER_LINE, item.quantity + delta),
              }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const totalItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );
  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart],
  );

  const value = useMemo(
    () => ({
      cart,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      isCartOpen,
      setIsCartOpen,
      totalItems,
      subtotal,
    }),
    [
      cart,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      isCartOpen,
      totalItems,
      subtotal,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
