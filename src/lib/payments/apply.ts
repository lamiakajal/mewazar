import { connectToDatabase } from "@/lib/mongodb";
import Order from "@/models/Order";
import type { GatewayResult } from "@/lib/payments/types";

const SETTLED: ("verified" | "refunded")[] = ["verified", "refunded"];

export type ApplyOutcome = "updated" | "ignored" | "unknown-order";

interface OrderSnapshot {
  paymentStatus: string;
  paymentMethod: string;
  totalAmount: number;
}

export type Decision =
  | { action: "ignore" }
  | { action: "note"; note: string }
  | { action: "set"; status: "verified" | "failed" };

/**
 * Pure decision step (easy to test): what should this verified provider result do to this order?
 * Rules: a settled payment is never changed; "pending" changes nothing; a "paid" result must carry an amount that
 * equals the order total; and an order created for one online provider cannot be settled by a different one.
 */
export function decidePaymentUpdate(order: OrderSnapshot, gatewayId: string, result: GatewayResult): Decision {
  if (order.paymentStatus === "verified" || order.paymentStatus === "refunded") return { action: "ignore" };
  if (result.status === "pending") return { action: "ignore" };

  const onlineMethods = ["stripe", "sslcommerz"];
  if (onlineMethods.includes(order.paymentMethod) && order.paymentMethod !== gatewayId) return { action: "ignore" };

  if (result.status === "paid") {
    if (result.amount === undefined || Math.round(result.amount) !== Math.round(order.totalAmount)) {
      return {
        action: "note",
        note: `${gatewayId} reported ${result.amount === undefined ? "no amount" : `Rs. ${result.amount}`} but the order total is Rs. ${order.totalAmount}. Check manually.`,
      };
    }
    return { action: "set", status: "verified" };
  }
  return { action: "set", status: "failed" };
}

/**
 * Applies a verified payment result to an order. Safe to call many times and from several places at once
 * (providers notify twice and the customer's browser returns too): the final write is one atomic conditional update,
 * so two notifications cannot both apply and a late "failed" can never undo a verified payment.
 */
export async function applyPaymentResult(gatewayId: string, result: GatewayResult): Promise<ApplyOutcome> {
  await connectToDatabase();
  const order = await Order.findOne({ orderNumber: result.orderNumber }).select("paymentStatus paymentMethod totalAmount adminNote").lean<
    OrderSnapshot & { adminNote?: string }
  >();
  if (!order) return "unknown-order";

  const decision = decidePaymentUpdate(order, gatewayId, result);
  if (decision.action === "ignore") return "ignored";

  if (decision.action === "note") {
    const note = `${order.adminNote ? order.adminNote + " | " : ""}${decision.note}`.slice(0, 500);
    await Order.updateOne({ orderNumber: result.orderNumber, paymentStatus: { $nin: SETTLED } }, { $set: { adminNote: note } });
    return "ignored";
  }

  // Verified may replace pending or failed (a customer can retry); failed may only replace pending
  const allowedFrom = decision.status === "verified" ? { $nin: SETTLED } : ("pending" as const);
  const res = await Order.updateOne(
    { orderNumber: result.orderNumber, paymentStatus: allowedFrom },
    { $set: { paymentStatus: decision.status, paymentGateway: gatewayId, ...(result.providerRef ? { gatewayRef: result.providerRef } : {}) } },
  );
  return res.modifiedCount > 0 ? "updated" : "ignored";
}
