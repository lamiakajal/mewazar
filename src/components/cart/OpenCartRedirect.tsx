"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/context/CartContext";
import Tr from "@/components/ui/Tr";

/**
 * The basket is a drawer, not a page. Visitors who type or bookmark /cart land
 * here: we open the drawer (the single source of truth for cart totals) over the shop.
 */
export default function OpenCartRedirect() {
  const router = useRouter();
  const { setIsCartOpen } = useCart();

  useEffect(() => {
    setIsCartOpen(true);
    router.replace("/shop");
  }, [router, setIsCartOpen]);

  return (
    <p className="px-4 py-24 text-center text-base text-stone-600" role="status">
      <Tr>Opening your basket…</Tr>
    </p>
  );
}
