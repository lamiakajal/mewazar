import { NextResponse } from "next/server";
import { getAllProducts } from "@/lib/catalog";

/** Product search used by the navbar suggestions. Every word typed must appear in the product (no fuzzy guessing). */
export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().toLowerCase().slice(0, 60);
  if (q.length < 2) return NextResponse.json({ results: [] });
  const words = q.split(/\s+/).filter(Boolean);

  const products = await getAllProducts();
  const results = products
    .filter((p) => {
      const hay = `${p.name} ${p.category}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    })
    .slice(0, 6)
    .map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      category: p.category,
      image: p.images[0] ?? "",
      price: Math.min(...p.variants.map((v) => v.price)),
      inStock: p.variants.some((v) => v.stock > 0),
    }));

  return NextResponse.json({ results });
}
