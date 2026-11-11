"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useSyncExternalStore,
} from "react";
import { useRouter } from "next/navigation";
import { Product } from "@/types";
import { useToast } from "@/context/ToastContext";

interface WishlistContextType {
  wishlist: Product[];
  addToWishlist: (product: Product) => void;
  removeFromWishlist: (productId: string) => void;
  isInWishlist: (productId: string) => boolean;
  toggleWishlist: (product: Product) => void;
}

const WishlistContext = createContext<WishlistContextType | undefined>(
  undefined,
);

const emptySubscribe = () => () => {};

export const WishlistProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const toast = useToast();
  const router = useRouter();
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  // Initialize state directly from localStorage if in client
  const [wishlist, setWishlist] = useState<Product[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("mewazar_wishlist");
        return saved ? JSON.parse(saved) : [];
      } catch {
        return [];
      }
    }
    return [];
  });

  // Persist to localStorage whenever wishlist updates
  useEffect(() => {
    if (isClient) {
      try {
        localStorage.setItem("mewazar_wishlist", JSON.stringify(wishlist));
      } catch (err) {
        console.error("Failed to save wishlist:", err);
      }
    }
  }, [wishlist, isClient]);

  const addToWishlist = (product: Product) => {
    if (wishlist.some((item) => item.id === product.id)) return;
    setWishlist((prev) =>
      prev.some((item) => item.id === product.id) ? prev : [...prev, product],
    );
    toast.success("Saved to your wishlist", product.name, {
      label: "View wishlist",
      onClick: () => router.push("/wishlist"),
    });
  };

  const removeFromWishlist = (productId: string) => {
    const removed = wishlist.find((item) => item.id === productId);
    setWishlist((prev) => prev.filter((item) => item.id !== productId));
    if (removed) toast.info("Removed from your wishlist", removed.name);
  };

  const isInWishlist = (productId: string) => {
    return wishlist.some((item) => item.id === productId);
  };

  const toggleWishlist = (product: Product) => {
    if (isInWishlist(product.id)) {
      removeFromWishlist(product.id);
    } else {
      addToWishlist(product);
    }
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlist,
        addToWishlist,
        removeFromWishlist,
        isInWishlist,
        toggleWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error("useWishlist must be used within a WishlistProvider");
  }
  return context;
};
