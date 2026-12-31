import React from "react";
import { requirePage } from "@/lib/admin-page";
import Link from "next/link";
import { Plus } from "lucide-react";
import { connectToDatabase } from "@/lib/mongodb";

import ProductModel from "@/models/Product";

import SeedButton from "@/components/admin/SeedButton";
import ProductsTable from "@/components/admin/ProductsTable";
import { categoryByName } from "@/data/categories";
import { getSettings } from "@/lib/settings";

export default async function AdminProducts() {
  await requirePage("products");
  await connectToDatabase();
  const [products, { categories }] = await Promise.all([
    ProductModel.find().sort({ sortOrder: 1, createdAt: 1 }).lean(),
    getSettings(),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-heading">Products</h1>
          <p className="mt-1 text-stone-600">{products.length} products. Changes go live within a minute.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {products.length > 0 && <SeedButton mode="photos" />}
        <Link
          href="/admin/products/new"
          className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-white transition hover:bg-primary-hover"
        >
          <Plus className="h-4 w-4" /> Add product
        </Link>
        </div>
      </div>

      {products.length === 0 && (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-surface p-8 text-center">
          <p className="mb-4 text-stone-600">
            No products in the database yet. Import the 50 starter products to begin editing them.
          </p>
          <div className="flex justify-center">
            <SeedButton />
          </div>
        </div>
      )}

      {products.length > 0 && (
        <ProductsTable
          categories={categories.map((c) => c.name)}
          rows={products.map((p) => ({
            id: p.id,
            name: p.name,
            category: p.category,
            image: p.images[0] ?? "",
            fallbackSlug: categoryByName(p.category, categories)?.slug,
            active: p.active !== false && p.archived !== true,
            archived: p.archived === true,
            variants: p.variants.map((v) => ({ weight: v.weight, price: v.price, stock: v.stock })),
          }))}
        />
      )}
    </div>
  );
}
