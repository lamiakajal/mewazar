import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { sendOwnerAlert, sendStatusEmail } from "@/lib/email";
import { needsRefund, restockOrder } from "@/lib/order-cancel";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { reverseCoinsForCancellation } from "@/lib/rewards";
import { formatPrice } from "@/lib/format";
import Order from "@/models/Order";

const digits = (v: string) => v.replace(/\D/g, "");
const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * A customer cancels their own order.
 * - Not yet being packed ("placed"): cancelled at once, stock and coins go back.
 * - Being packed ("processing"): a cancellation request is sent to the shop.
 * - Already dispatched or delivered: not possible here (see the return policy).
 * Allowed for the signed-in owner of the order, or for anyone who knows the order number and phone number.
 */
export async function POST(req: Request) {
  if (!(await rateLimit(`cancel:${clientIp(req)}`, 10, 60 * 60 * 1000))) return tooManyRequests();

  const body = await req.json().catch(() => ({}));
  const orderNumber = clean(body.orderNumber, 40).toUpperCase();
  const phone = digits(clean(body.phone, 25));
  const reason = clean(body.reason, 300);
  const refundMethod = clean(body.refundMethod, 40);
  const refundAccount = clean(body.refundAccount, 80);
  const notFound = () => NextResponse.json({ error: "We could not find this order." }, { status: 404 });

  if (!orderNumber) return notFound();
  await connectToDatabase();
  const order = await Order.findOne({ orderNumber });
  if (!order) return notFound();

  // Who is asking: the signed-in owner, or someone who knows the phone number on the order
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;
  const email = session?.user?.email?.toLowerCase();
  const isOwner =
    (!!userId && !!order.userId && String(order.userId) === userId) ||
    (!!email && order.shippingAddress.email.toLowerCase() === email);
  const phoneMatches = phone.length >= 7 && digits(order.shippingAddress.phone).slice(-9) === phone.slice(-9);
  if (!isOwner && !phoneMatches) return notFound();

  if (order.orderStatus === "cancelled") {
    return NextResponse.json({ error: "This order is already cancelled." }, { status: 400 });
  }
  if (order.orderStatus === "dispatched" || order.orderStatus === "delivered") {
    return NextResponse.json(
      { error: "This order has already left our shop, so it cannot be cancelled here. Please see our return policy or message us on WhatsApp." },
      { status: 400 },
    );
  }
  if (!reason) return NextResponse.json({ error: "Please tell us why you are cancelling." }, { status: 400 });

  const refundDue = needsRefund(order);
  if (refundDue && (!refundMethod || refundAccount.length < 6)) {
    return NextResponse.json({ error: "Please tell us where to send your refund (method and account number)." }, { status: 400 });
  }

  const customerName = order.shippingAddress.fullName;

  // Still being packed: ask the shop, do not cancel behind its back
  if (order.orderStatus === "processing") {
    order.cancelRequestedAt = new Date();
    order.cancelReason = reason;
    if (refundDue) {
      order.refund = { status: "none", method: refundMethod, account: refundAccount, note: "", requestedAt: undefined, processedAt: undefined };
    }
    await order.save();
    await sendOwnerAlert(
      `Cancellation requested: ${order.orderNumber}`,
      "A customer wants to cancel",
      `<p><strong>${esc(customerName)}</strong> asked to cancel order <strong>${esc(order.orderNumber)}</strong> (${formatPrice(order.totalAmount)}), which is being packed.</p><p>Reason: ${esc(reason)}</p>${refundDue ? `<p>Refund to: ${esc(refundMethod)} ${esc(refundAccount)}</p>` : ""}<p>Open Admin &gt; Orders to cancel it or reply to the customer.</p>`,
    );
    return NextResponse.json({ status: "requested", message: "We have asked the shop to cancel your order. You will get an update shortly." });
  }

  // "placed": cancel now
  order.orderStatus = "cancelled";
  order.cancelReason = reason;
  await restockOrder(order);
  await reverseCoinsForCancellation(order);
  if (refundDue) {
    order.refund = { status: "requested", method: refundMethod, account: refundAccount, note: "", requestedAt: new Date(), processedAt: undefined };
  }
  await order.save();

  await sendStatusEmail({ to: order.shippingAddress.email, customerName, orderNumber: order.orderNumber, status: "cancelled" });
  await sendOwnerAlert(
    `Order cancelled by the customer: ${order.orderNumber}`,
    "Order cancelled by the customer",
    `<p><strong>${esc(customerName)}</strong> cancelled order <strong>${esc(order.orderNumber)}</strong> (${formatPrice(order.totalAmount)}).</p><p>Reason: ${esc(reason)}</p>${refundDue ? `<p><strong>Refund needed</strong> to ${esc(refundMethod)} ${esc(refundAccount)}. Mark it as sent in Admin &gt; Orders.</p>` : ""}`,
  );

  return NextResponse.json({
    status: "cancelled",
    refundDue,
    message: refundDue ? "Your order is cancelled. We will send your refund to the account you gave." : "Your order is cancelled.",
  });
}
