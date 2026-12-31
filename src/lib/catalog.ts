import { connectToDatabase } from "@/lib/mongodb";
import ProductModel from "@/models/Product";
import ReviewModel from "@/models/Review";
import { allProducts as starterProducts } from "@/data/products";
import type { Product, ProductCategory } from "@/types";

/**
 * Product data layer.
 * Products live in MongoDB and are managed from /admin. Until the database
 * is configured and seeded, the starter catalog in data/products.ts is used,
 * so the storefront always has something to show.
 */

type ProductDoc = {
  id: string;
  name: string;
  slug: string;
  category: string;
  images: string[];
  description: string;
  nameUr?: string;
  descriptionUr?: string;
  seoTitle?: string;
  seoDescription?: string;
  imageAlts?: { src: string; alt: string }[];
  rating: number;
  reviewsCount: number;
  variants: { weight: string; price: number; comparePrice?: number; stock: number }[];
  isFeatured?: boolean;
  isNewArrival?: boolean;
};

function toProduct(doc: ProductDoc): Product {
  return {
    id: doc.id,
    name: doc.name,
    slug: doc.slug,
    category: doc.category as ProductCategory,
    images: doc.images?.length ? doc.images : ["art:honey:honey"],
    description: doc.description,
    ...(doc.seoTitle ? { seoTitle: doc.seoTitle } : {}),
    ...(doc.seoDescription ? { seoDescription: doc.seoDescription } : {}),
    ...(doc.imageAlts?.length ? { imageAlts: Object.fromEntries(doc.imageAlts.map((a) => [a.src, a.alt])) } : {}),
    ...(doc.nameUr ? { nameUr: doc.nameUr } : {}),
    ...(doc.descriptionUr ? { descriptionUr: doc.descriptionUr } : {}),
    rating: doc.rating,
    reviewsCount: doc.reviewsCount,
    variants: doc.variants.map((v) => ({
      weight: v.weight,
      price: v.price,
      ...(v.comparePrice && v.comparePrice > v.price ? { comparePrice: v.comparePrice } : {}),
      stock: v.stock,
    })),
    isFeatured: !!doc.isFeatured,
    isNew: !!doc.isNewArrival,
  };
}

type ReviewStat = { _id: string; avg: number; count: number };

/**
 * Star rating and review count shown anywhere in the shop come only from approved customer
 * reviews, so the number next to the stars always matches the reviews a visitor can read.
 * (The old hand-typed rating/count fields are ignored.)
 */
async function withRealRatings(products: Product[], hasDb: boolean): Promise<Product[]> {
  const stats = new Map<string, { rating: number; count: number }>();
  if (hasDb) {
    try {
      const rows = await ReviewModel.aggregate<ReviewStat>([
        { $match: { status: "approved" } },
        { $group: { _id: "$productId", avg: { $avg: "$rating" }, count: { $sum: 1 } } },
      ]);
      for (const r of rows) stats.set(r._id, { rating: Math.round(r.avg * 10) / 10, count: r.count });
    } catch (error) {
      console.error("Could not load review stats:", error);
    }
  }
  return products.map((p) => {
    const st = stats.get(p.id);
    return { ...p, rating: st?.rating ?? 0, reviewsCount: st?.count ?? 0 };
  });
}

/** Returns the active catalog from MongoDB, or the starter catalog as a fallback. */
export async function getAllProducts(): Promise<Product[]> {
  if (!process.env.MONGODB_URI) return withRealRatings(starterProducts, false);
  try {
    await connectToDatabase();
    const docs = await ProductModel.find({ active: { $ne: false }, archived: { $ne: true } })
      .sort({ sortOrder: 1, createdAt: 1 })
      .lean<ProductDoc[]>();
    return docs.length ? withRealRatings(docs.map(toProduct), true) : withRealRatings(starterProducts, false);
  } catch (error) {
    console.error("Catalog fallback (database unavailable):", error);
    return withRealRatings(starterProducts, false);
  }
}

export async function getProductBySlug(slug: string): Promise<Product | undefined> {
  const products = await getAllProducts();
  return products.find((p) => p.slug === slug);
}

export const getFeaturedProducts = (products: Product[]) =>
  products.filter((p) => p.isFeatured);

export const getNewArrivals = (products: Product[]) =>
  products.filter((p) => p.isNew);

/** True when the catalog is served from MongoDB (stock can then be tracked). */
export async function catalogIsInDatabase(): Promise<boolean> {
  if (!process.env.MONGODB_URI) return false;
  try {
    await connectToDatabase();
    return (await ProductModel.estimatedDocumentCount()) > 0;
  } catch {
    return false;
  }
}
