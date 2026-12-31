import React from "react";
import Tr from "@/components/ui/Tr";

/** Instant skeleton while a product page loads. */
export default function ProductLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8" aria-busy="true" role="status">
      <div className="skeleton h-5 w-64 max-w-full rounded-lg" />
      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <div className="skeleton aspect-square w-full rounded-3xl" />
        <div className="space-y-4">
          <div className="skeleton h-6 w-24 rounded-full" />
          <div className="skeleton h-10 w-3/4 rounded-xl" />
          <div className="skeleton h-8 w-40 rounded-xl" />
          <div className="skeleton h-20 w-full rounded-xl" />
          <div className="flex gap-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="skeleton h-11 w-28 rounded-xl" />
            ))}
          </div>
          <div className="skeleton h-12 w-full rounded-xl" />
        </div>
      </div>
      <span className="sr-only"><Tr>Loading</Tr></span>
    </div>
  );
}
