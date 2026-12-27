import Stripe from "stripe";
import type { GatewayOrder, GatewayResult, GatewayStart, PaymentGateway } from "@/lib/payments/types";

/**
 * Stripe Checkout (hosted page, cards). The customer pays on Stripe's page, so card details never touch this server.
 * Amounts, order numbers and results are always taken from our own order and from Stripe's server, never from the browser.
 *
 * Env: STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET (the browser-side publishable key is not needed for hosted Checkout).
 */
const client = () => new Stripe(process.env.STRIPE_SECRET_KEY as string);

/** Stripe amounts are in the smallest unit (PKR has 2 decimals). */
export const toMinorUnits = (rupees: number) => Math.round(rupees * 100);
export const fromMinorUnits = (minor: number) => minor / 100;

function resultFromSession(session: Stripe.Checkout.Session, fallbackStatus: GatewayResult["status"]): GatewayResult {
  const orderNumber = session.metadata?.orderNumber || session.client_reference_id || "";
  if (!orderNumber) throw new Error("Stripe session has no order number");
  const paid = session.payment_status === "paid";
  return {
    orderNumber,
    status: paid ? "paid" : fallbackStatus,
    providerRef: session.id,
    amount: paid && session.amount_total != null ? fromMinorUnits(session.amount_total) : undefined,
  };
}

export const stripeGateway: PaymentGateway = {
  id: "stripe",
  name: "Card payment (Stripe)",

  isConfigured: () => !!(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET),

  async createPayment(order: GatewayOrder): Promise<GatewayStart> {
    const stripe = client();
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      client_reference_id: order.orderNumber,
      customer_email: order.customerEmail.includes("@") ? order.customerEmail : undefined,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: order.currency.toLowerCase(),
            unit_amount: toMinorUnits(order.amount),
            product_data: { name: `Mewazar order ${order.orderNumber}` },
          },
        },
      ],
      metadata: { orderNumber: order.orderNumber },
      payment_intent_data: { metadata: { orderNumber: order.orderNumber } },
      // The browser return is only a landing page: the result is re-read from Stripe before anything is marked paid
      success_url: `${order.returnUrl}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${order.returnUrl}?cancelled=1&order=${encodeURIComponent(order.orderNumber)}`,
      expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
    });
    if (!session.url) throw new Error("Stripe did not return a payment page");
    return { redirectUrl: session.url, providerRef: session.id };
  },

  async parseCallback(req: Request): Promise<GatewayResult> {
    const stripe = client();

    // Server-to-server notification: verify Stripe's signature over the raw body
    if (req.method === "POST") {
      const raw = await req.text();
      const signature = req.headers.get("stripe-signature");
      if (!signature) throw new Error("Missing Stripe signature");
      const event = stripe.webhooks.constructEvent(raw, signature, process.env.STRIPE_WEBHOOK_SECRET as string);

      switch (event.type) {
        case "checkout.session.completed":
        case "checkout.session.async_payment_succeeded":
          return resultFromSession(event.data.object as Stripe.Checkout.Session, "pending");
        case "checkout.session.async_payment_failed":
        case "checkout.session.expired":
          return resultFromSession(event.data.object as Stripe.Checkout.Session, "failed");
        default:
          // Events we do not act on are acknowledged (HTTP 200) without touching any order, so Stripe does not keep retrying
          return { orderNumber: "", status: "pending" };
      }
    }

    // Browser return: ask Stripe what happened instead of trusting the URL
    const url = new URL(req.url);
    const sessionId = url.searchParams.get("session_id");
    if (sessionId && /^cs_[A-Za-z0-9_]+$/.test(sessionId)) {
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      return resultFromSession(session, "pending");
    }
    // The customer pressed Back on Stripe's page: nothing was paid
    const order = url.searchParams.get("order");
    if (url.searchParams.get("cancelled") && order) return { orderNumber: order, status: "pending" };
    throw new Error("Unrecognised Stripe return");
  },
};
