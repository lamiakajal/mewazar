import React from "react";
import Tr from "@/components/ui/Tr";

/** Instant skeleton while checkout loads. */
export default function CheckoutLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8" aria-busy="true" role="status">
      <div className="grid gap-8 lg:grid-cols-[1fr_24rem]">
        <div className="space-y-4">
          <div className="skeleton h-10 w-72 max-w-full rounded-xl" />
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="skeleton h-12 w-full rounded-xl" />
          ))}
        </div>
        <div className="skeleton h-80 w-full rounded-3xl" />
      </div>
      <span className="sr-only"><Tr>Loading</Tr></span>
    </div>
  );
}
