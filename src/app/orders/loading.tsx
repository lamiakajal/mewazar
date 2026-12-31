import React from "react";
import Tr from "@/components/ui/Tr";

/** Instant skeleton while the page loads. */
export default function Loading() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8" aria-busy="true" role="status">
      <div className="skeleton h-10 w-64 max-w-full rounded-xl" />
      <div className="mt-6 space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="skeleton h-24 w-full rounded-2xl" />
        ))}
      </div>
      <span className="sr-only"><Tr>Loading</Tr></span>
    </div>
  );
}
