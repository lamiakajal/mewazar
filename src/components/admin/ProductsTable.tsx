"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Pencil, Search } from "lucide-react";
import ProductImage from "@/components/ui/ProductImage";
import DeleteProductButton from "@/components/admin/DeleteProductButton";
import { formatPrice } from "@/lib/format";

export interface ProductRow {
  id: string;
  name: string;
  category: string;
  image: string;
  fallbackSlug?: string;
  active: boolean;
  archived?: boolean;
  variants: { weight: string; price: number; stock: number }[];
}

type Status = "all" | "live" | "hidden" | "archived" | "low" | "out";

/** Admin product list with search and filters, so a long catalog stays easy to manage. */
export default function ProductsTable({ rows, categories }: { rows: ProductRow[]; categories: string[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState<Status>("all");

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((p) => {
      if (q && !`${p.name} ${p.category} ${p.variants.map((v) => v.weight).join(" ")}`.toLowerCase().includes(q)) return false;
      if (category !== "all" && p.category !== category) return false;
      const stock = p.variants.map((v) => v.stock);
      if (status === "archived") return !!p.archived;
      // Archived products are kept out of every other view so the working list stays tidy
      if (status !== "all" && p.archived) return false;
      if (status === "live") return p.active;
      if (status === "hidden") return !p.active;
      if (status === "out") return stock.some((n) => n === 0);
      if (status === "low") return stock.some((n) => n > 0 && n <= 5);
      return true;
    });
  }, [rows, query, category, status]);

  const field = "h-11 rounded-xl border border-stone-300 bg-surface px-3 text-sm text-stone-800";

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative min-w-52 flex-1">
          <span className="sr-only">Search products</span>
          <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-stone-500" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, category or pack size"
            className={`${field} w-full pl-9`}
          />
        </label>
        <label>
          <span className="sr-only">Category</span>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={field}>
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Status</span>
          <select value={status} onChange={(e) => setStatus(e.target.value as Status)} className={field}>
            <option value="all">All statuses</option>
            <option value="live">Live</option>
            <option value="hidden">Hidden</option>
            <option value="archived">Archived</option>
            <option value="low">Low stock (5 or fewer)</option>
            <option value="out">Out of stock</option>
          </select>
        </label>
        <p className="text-sm text-stone-600" role="status">Showing {shown.length} of {rows.length}</p>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-surface shadow-soft">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="border-b border-stone-200 text-sm font-bold text-stone-600">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Packs (price / stock)</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {shown.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-stone-600">No products match these filters.</td>
              </tr>
            )}
            {shown.map((p) => (
              <tr key={p.id} className="align-top">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-stone-100">
                      <ProductImage src={p.image} alt={p.name} fallbackSlug={p.fallbackSlug} sizes="48px" />
                    </div>
                    <Link href={`/admin/products/${p.id}`} className="font-bold text-stone-800 hover:underline">{p.name}</Link>
                  </div>
                </td>
                <td className="px-4 py-3 text-stone-600">{p.category}</td>
                <td className="px-4 py-3">
                  <ul className="space-y-1">
                    {p.variants.map((v) => (
                      <li key={v.weight} className="flex items-center gap-2 text-sm">
                        <span className="w-16 font-semibold text-stone-700">{v.weight}</span>
                        <span className="text-stone-600">{formatPrice(v.price)}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 font-bold ${
                            v.stock === 0 ? "bg-rose-100 text-rose-700" : v.stock <= 5 ? "bg-gold-100 text-gold-800" : "bg-leaf-100 text-leaf-700"
                          }`}
                        >
                          {v.stock}
                        </span>
                      </li>
                    ))}
                  </ul>
                </td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-sm font-bold ${p.archived ? "bg-rose-100 text-rose-700" : p.active ? "bg-leaf-100 text-leaf-700" : "bg-stone-200 text-stone-700"}`}>
                    {p.archived ? "Archived" : p.active ? "Live" : "Hidden"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <Link href={`/admin/products/${p.id}`} aria-label={`Edit ${p.name}`} className="grid h-11 w-11 place-items-center rounded-lg text-stone-500 transition hover:bg-stone-100 hover:text-heading">
                      <Pencil className="h-4 w-4" />
                    </Link>
                    <DeleteProductButton id={p.id} name={p.name} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
