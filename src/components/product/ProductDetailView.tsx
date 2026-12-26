"use client";

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Star,
  ShieldCheck,
  Truck,
  RotateCcw,
  Plus,
  Minus,
  ShoppingBag,
  Zap,
  Check,
  ChevronRight,
  Heart,
} from "lucide-react";
import { Product } from "@/types";
import { useLocale } from "@/i18n/useLocale";
import { productText } from "@/i18n/localize";
import ProductImage from "@/components/ui/ProductImage";
import ProductCard from "@/components/product/ProductCard";
import AskOnWhatsApp from "@/components/product/AskOnWhatsApp";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { categoryByName } from "@/data/categories";
import { useSettings } from "@/context/SettingsContext";
import { formatPrice } from "@/lib/format";
import Tr from "@/components/ui/Tr";

interface ProductDetailViewProps {
  product: Product;
  relatedProducts: Product[];
}

export default function ProductDetailView({
  product,
  relatedProducts,
}: ProductDetailViewProps) {
  const { tr } = useLocale();
  const { locale } = useLocale();
  const shown = productText(product, locale);
  const router = useRouter();
  const { addToCart } = useCart();

  const [selectedVariantIndex, setSelectedVariantIndex] = useState(0);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isAdded, setIsAdded] = useState(false);
  const addedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { toggleWishlist, isInWishlist } = useWishlist();

  // Wishlist lives in localStorage, so only trust it after mount
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const isWishlisted = mounted && isInWishlist(product.id);
  const { categories } = useSettings();
  const categorySlug = categoryByName(product.category, categories)?.slug;

  useEffect(() => {
    return () => {
      if (addedTimer.current) clearTimeout(addedTimer.current);
    };
  }, []);

  const activeVariant =
    product.variants[selectedVariantIndex] || product.variants[0];

  const outOfStock = activeVariant.stock <= 0;
  const maxQuantity = Math.max(1, Math.min(20, activeVariant.stock));

  // Increase quantity (capped by available stock)
  const handleQuantityIncrease = () => {
    setQuantity((prev) => Math.min(maxQuantity, prev + 1));
  };

  // Decrease quantity
  const handleQuantityDecrease = () => {
    setQuantity((prev) => (prev > 1 ? prev - 1 : 1));
  };

  // Add item with current variant & quantity to cart
  // Mobile sticky bar: appears only once the real Add to Cart buttons have scrolled out of view
  const actionsRef = useRef<HTMLDivElement>(null);
  const [showSticky, setShowSticky] = useState(false);
  useEffect(() => {
    const el = actionsRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => {
      setShowSticky(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const handleAddToCart = () => {
    addToCart({
      productId: product.id,
      name: product.name,
      image: product.images[0],
      weight: activeVariant.weight,
      price: activeVariant.price,
      quantity: quantity,
    });

    setIsAdded(true);
    if (addedTimer.current) clearTimeout(addedTimer.current);
    addedTimer.current = setTimeout(() => setIsAdded(false), 1500);
  };

  // Buy now: add to cart and immediately route to checkout
  const handleBuyNow = () => {
    addToCart({
      productId: product.id,
      name: product.name,
      image: product.images[0],
      weight: activeVariant.weight,
      price: activeVariant.price,
      quantity: quantity,
    });
    router.push("/checkout");
  };

  return (
    <div className="bg-canvas min-h-screen py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb Navigation */}
        <nav className="flex items-center gap-2 text-xs font-semibold text-stone-500 mb-8">
          <Link href="/" className="hover:text-gold-700 transition">
            <Tr>Home</Tr>
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-stone-500" />
          <Link href="/shop" className="hover:text-gold-700 transition">
            <Tr>Shop</Tr>
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-stone-500" />
          <span className="text-stone-800 line-clamp-1">{shown.name}</span>
        </nav>

        {/* Product Hero Details Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 bg-surface p-6 sm:p-10 rounded-3xl border border-stone-200/80 shadow-xs">
          {/* 1. Left: Product Gallery */}
          <div className="space-y-4">
            <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-stone-100 border border-stone-100 shadow-inner">
              <ProductImage
                src={product.images[selectedImage] || product.images[0]}
                alt={product.imageAlts?.[product.images[selectedImage] || product.images[0]] || shown.name}
                fallbackSlug={categorySlug}
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
              <span className="absolute top-4 start-4 bg-surface/95 backdrop-blur-xs text-heading text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider shadow-xs">
                <Tr>{product.category}</Tr>
              </span>

              {/* Wishlist Button */}
              <button
                type="button"
                onClick={() => toggleWishlist(product)}
                className="absolute top-4 end-4 p-2.5 bg-surface/90 backdrop-blur-xs rounded-full text-stone-500 hover:text-red-500 hover:bg-surface transition shadow-xs cursor-pointer"
                aria-label={isWishlisted ? "Remove from wishlist" : "Save to wishlist"}
                aria-pressed={isWishlisted}
              >
                <Heart
                  className={`w-5 h-5 ${
                    isWishlisted ? "fill-red-500 text-red-500" : ""
                  }`}
                />
              </button>
            </div>

            {/* Thumbnails list if multiple images exist */}
            {product.images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-2">
                {product.images.map((img, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => setSelectedImage(index)}
                    className={`relative w-20 h-20 rounded-xl overflow-hidden border-2 transition shrink-0 cursor-pointer ${
                      selectedImage === index
                        ? "border-primary ring-2 ring-primary/20"
                        : "border-stone-200 opacity-70 hover:opacity-100"
                    }`}
                  >
                    <ProductImage
                      src={img}
                      alt={product.imageAlts?.[img] || `${shown.name} thumbnail ${index + 1}`}
                      fallbackSlug={categorySlug}
                      sizes="80px"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 2. Right: Information & Purchasing Options */}
          <div className="flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              {/* Reviews & Stock Status */}
              <div className="flex items-center justify-between">
                {product.reviewsCount > 0 ? (
                  <div className="flex items-center gap-1.5 text-gold-500 text-sm font-bold">
                    <div className="flex">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-4 h-4 ${
                            i < Math.floor(product.rating)
                              ? "fill-current"
                              : "text-stone-300 fill-stone-300"
                          }`}
                        />
                      ))}
                    </div>
                    <span>{product.rating}</span>
                    <span className="text-stone-500 font-normal">
                      ({product.reviewsCount} {product.reviewsCount === 1 ? "review" : "reviews"})
                    </span>
                  </div>
                ) : (
                  <span className="text-sm text-stone-600"><Tr>No reviews yet</Tr></span>
                )}

                {outOfStock ? (
                  <span className="text-xs font-bold text-rose-600 bg-rose-100 px-2.5 py-1 rounded-full">
                    <Tr>Out of stock</Tr>
                  </span>
                ) : (
                  <span className="text-xs font-bold text-leaf-700 bg-leaf-50 px-2.5 py-1 rounded-full">
                    {activeVariant.stock <= 10
                      ? `Only ${activeVariant.stock} left`
                      : "In stock"}
                  </span>
                )}
              </div>

              {/* Product Title */}
              <h1 className="text-2xl sm:text-3xl font-display font-bold text-stone-900 leading-tight">
                {shown.name}
              </h1>

              {/* Price Tag */}
              <div className="flex items-baseline gap-2 pt-1 border-b border-stone-100 pb-4">
                <span className="text-3xl sm:text-4xl font-extrabold text-stone-900">
                  {formatPrice(activeVariant.price)}
                </span>
                {activeVariant.comparePrice && activeVariant.comparePrice > activeVariant.price && (
                  <>
                    <s className="text-lg font-semibold text-stone-500">
                      {formatPrice(activeVariant.comparePrice)}
                    </s>
                    <span className="rounded-full bg-rose-600 px-2.5 py-1 text-xs font-bold text-white">
                      Save {Math.round((1 - activeVariant.price / activeVariant.comparePrice) * 100)}%
                    </span>
                  </>
                )}
                <span className="text-xs text-stone-500 font-medium ms-2">
                  (inclusive of taxes)
                </span>
              </div>

              {/* Description */}
              <p className="text-sm text-stone-600 leading-relaxed">
                {shown.description}
              </p>

              {/* Variant / Weight Selector */}
              <div className="space-y-2 pt-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold uppercase tracking-wider text-stone-700">
                    <Tr>Select Packaging Size:</Tr>
                  </span>
                  <span className="text-gold-800 font-semibold">
                    {activeVariant.weight} selected
                  </span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {product.variants.map((variant, index) => (
                    <button
                      key={variant.weight}
                      type="button"
                      onClick={() => {
                        setSelectedVariantIndex(index);
                        setQuantity((q) => Math.min(q, Math.max(1, Math.min(20, variant.stock))));
                      }}
                      className={`px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer border ${
                        selectedVariantIndex === index
                          ? "bg-primary text-white border-primary shadow-xs"
                          : "bg-surface text-stone-700 border-stone-200 hover:border-stone-400 hover:bg-stone-50"
                      }`}
                    >
                      {variant.weight} - Rs. {variant.price.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quantity Selector */}
              <div className="space-y-2 pt-2">
                <span className="text-xs font-bold uppercase tracking-wider text-stone-700 block">
                  <Tr>Quantity:</Tr>
                </span>
                <div className="flex items-center gap-4">
                  <div className="flex items-center border border-stone-300 rounded-xl bg-surface shadow-2xs">
                    <button
                      type="button"
                      onClick={handleQuantityDecrease}
                      className="grid h-11 w-11 place-items-center text-stone-600 hover:text-stone-900 transition cursor-pointer"
                      aria-label={tr("Decrease quantity")}
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="px-4 font-bold text-sm text-stone-800">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={handleQuantityIncrease}
                      className="grid h-11 w-11 place-items-center text-stone-600 hover:text-stone-900 transition cursor-pointer"
                      aria-label={tr("Increase quantity")}
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  <span className="text-xs text-stone-500">
                    Total:{" "}
                    <strong>
                      Rs. {(activeVariant.price * quantity).toLocaleString()}
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Actions: Add to Cart & Buy Now */}
            <div ref={actionsRef} className="space-y-3 pt-4 border-t border-stone-100">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={outOfStock}
                  className={`disabled:opacity-50 disabled:cursor-not-allowed py-3.5 px-6 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition cursor-pointer shadow-xs ${
                    isAdded
                      ? "bg-primary text-white"
                      : "bg-gold-500 hover:bg-gold-400 text-gold-ink hover:shadow-md"
                  }`}
                >
                  {isAdded ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span><Tr>Added to Basket</Tr></span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4" />
                      <span><Tr>Add to Cart</Tr></span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleBuyNow}
                  disabled={outOfStock}
                  className="disabled:opacity-50 disabled:cursor-not-allowed py-3.5 px-6 bg-primary hover:bg-primary-hover text-white rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition cursor-pointer shadow-md hover:shadow-lg"
                >
                  <Zap className="w-4 h-4 text-gold-300" />
                  <span><Tr>Buy now</Tr></span>
                </button>
              </div>

              <AskOnWhatsApp productName={product.name} slug={product.slug} pack={activeVariant.weight} />

              {/* Guarantees Badges */}
              <div className="grid grid-cols-3 gap-3 pt-4 border-t border-stone-100 text-center">
                <div className="flex flex-col items-center gap-1.5 p-2 bg-stone-50 rounded-xl">
                  <ShieldCheck className="w-4 h-4 text-heading" />
                  <span className="text-xs font-bold text-stone-700">
                    100% Organic & Raw
                  </span>
                </div>
                <div className="flex flex-col items-center gap-1.5 p-2 bg-stone-50 rounded-xl">
                  <Truck className="w-4 h-4 text-heading" />
                  <span className="text-xs font-bold text-stone-700">
                    <Tr>Nationwide Fast COD</Tr>
                  </span>
                </div>
                <div className="flex flex-col items-center gap-1.5 p-2 bg-stone-50 rounded-xl">
                  <RotateCcw className="w-4 h-4 text-heading" />
                  <span className="text-xs font-bold text-stone-700">
                    7 Days Easy Return
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Related Products Section */}
        {relatedProducts.length > 0 && (
          <div className="mt-16 sm:mt-24">
            <div className="flex justify-between items-end mb-8 border-b border-stone-200 pb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-gold-700">
                  <Tr>Recommended for you</Tr>
                </span>
                <h2 className="text-2xl font-display font-bold text-stone-900 mt-1">
                  <Tr>You may also like</Tr>
                </h2>
              </div>
              <Link
                href="/shop"
                className="text-xs font-bold text-gold-800 hover:text-gold-900 underline"
              >
                View catalog &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {relatedProducts.slice(0, 4).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}
      </div>
      {showSticky && (
        <div
          data-sticky-atc
          className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-surface/95 px-4 pt-3 shadow-lift backdrop-blur lg:hidden"
          style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        >
          <div className="mx-auto flex max-w-xl items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-stone-900">{product.name}</p>
              <p className="text-sm text-stone-700">
                {activeVariant.weight} &middot; <span className="font-bold text-heading">{formatPrice(activeVariant.price)}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={outOfStock}
              className="flex h-12 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gold-500 px-5 text-sm font-bold text-gold-ink transition hover:bg-gold-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isAdded ? <Check className="h-4 w-4" aria-hidden="true" /> : <ShoppingBag className="h-4 w-4" aria-hidden="true" />}
              <span>{outOfStock ? "Out of stock" : isAdded ? "Added" : "Add to Cart"}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
