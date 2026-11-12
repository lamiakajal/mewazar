import { catalogIsInDatabase } from "@/lib/catalog";
import ProductModel from "@/models/Product";

interface CancellableOrder {
  paymentMethod: string;
  paymentStatus: string;
  stockRestored?: boolean;
  items: { productId: string; weight: string; quantity: number }[];
}

/** True when the customer paid (or says they paid) and money has to go back after a cancellation. */
export function needsRefund(order: Pick<CancellableOrder, "paymentMethod" | "paymentStatus">): boolean {
  return order.paymentMethod !== "cod" && order.paymentStatus !== "failed" && order.paymentStatus !== "refunded";
}

/** Puts the reserved stock back on the shelf, once. Mutates the stockRestored flag (caller saves). */
export async function restockOrder(order: CancellableOrder): Promise<void> {
  if (order.stockRestored || !(await catalogIsInDatabase())) return;
  for (const item of order.items) {
    await ProductModel.updateOne(
      { id: item.productId, "variants.weight": item.weight },
      { $inc: { "variants.$.stock": item.quantity } },
    );
  }
  order.stockRestored = true;
}
