import type { Metadata } from "next";
import OpenCartRedirect from "@/components/cart/OpenCartRedirect";

// /cart used to return 404. The basket is a drawer, so this route just opens it.
export const metadata: Metadata = {
  title: "Your basket",
  robots: { index: false, follow: true },
};

export default function CartPage() {
  return <OpenCartRedirect />;
}
