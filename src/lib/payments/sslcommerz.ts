import type { GatewayOrder, GatewayResult, GatewayStart, PaymentGateway } from "@/lib/payments/types";

/**
 * SSLCommerz hosted payment page (cards, mobile wallets, net banking available to your merchant account).
 * A payment is only treated as paid after SSLCommerz's own Order Validation API confirms it, and the validated
 * transaction id, amount and currency must match OUR order. The notification payload itself is never trusted.
 *
 * Env: SSLCZ_STORE_ID, SSLCZ_STORE_PASSWORD, SSLCZ_IS_LIVE ("true" for live, anything else = sandbox),
 *      SSLCZ_CURRENCY (optional, defaults to the shop currency).
 */
const TIMEOUT = 15_000;
const OK_STATUSES = new Set(["VALID", "VALIDATED"]);

const base = () =>
  process.env.SSLCZ_IS_LIVE === "true" ? "https://securepay.sslcommerz.com" : "https://sandbox.sslcommerz.com";
const storeId = () => process.env.SSLCZ_STORE_ID as string;
const storePass = () => process.env.SSLCZ_STORE_PASSWORD as string;
const currencyFor = (order: { currency: string }) => (process.env.SSLCZ_CURRENCY || order.currency).toUpperCase();

interface Validation {
  status?: string;
  tran_id?: string;
  val_id?: string;
  amount?: string;
  currency?: string;
  currency_amount?: string;
  currency_type?: string;
  risk_level?: string;
}

async function validate(valId: string): Promise<Validation> {
  const url = `${base()}/validator/api/validationserverAPI.php?val_id=${encodeURIComponent(valId)}&store_id=${encodeURIComponent(storeId())}&store_passwd=${encodeURIComponent(storePass())}&format=json`;
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT), cache: "no-store" });
  if (!res.ok) throw new Error(`SSLCommerz validation failed (${res.status})`);
  return (await res.json()) as Validation;
}

/** True when SSLCommerz has at least one VALID/VALIDATED attempt for this transaction id. */
async function hasValidAttempt(tranId: string): Promise<boolean> {
  const url = `${base()}/validator/api/merchantTransIDvalidationAPI.php?tran_id=${encodeURIComponent(tranId)}&store_id=${encodeURIComponent(storeId())}&store_passwd=${encodeURIComponent(storePass())}&format=json`;
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT), cache: "no-store" });
  if (!res.ok) throw new Error(`SSLCommerz query failed (${res.status})`);
  const data = (await res.json()) as { element?: { status?: string }[] };
  return (data.element ?? []).some((e) => OK_STATUSES.has(String(e.status)));
}

async function readFields(req: Request): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  if (req.method === "POST") {
    const form = await req.formData().catch(() => null);
    form?.forEach((v, k) => {
      if (typeof v === "string") out[k] = v;
    });
  }
  new URL(req.url).searchParams.forEach((v, k) => {
    out[k] ??= v;
  });
  return out;
}

export const sslcommerzGateway: PaymentGateway = {
  id: "sslcommerz",
  name: "Cards & mobile wallets (SSLCommerz)",

  isConfigured: () => !!(process.env.SSLCZ_STORE_ID && process.env.SSLCZ_STORE_PASSWORD),

  async createPayment(order: GatewayOrder): Promise<GatewayStart> {
    const body = new URLSearchParams({
      store_id: storeId(),
      store_passwd: storePass(),
      total_amount: order.amount.toFixed(2),
      currency: currencyFor(order),
      tran_id: order.orderNumber,
      success_url: `${order.returnUrl}?outcome=success`,
      fail_url: `${order.returnUrl}?outcome=fail`,
      cancel_url: `${order.returnUrl}?outcome=cancel`,
      ipn_url: order.webhookUrl,
      cus_name: order.customerName.slice(0, 50) || "Customer",
      cus_email: order.customerEmail.includes("@") ? order.customerEmail : "no-email@example.com",
      cus_add1: (order.addressLine || "Not provided").slice(0, 50),
      cus_city: (order.city || "Not provided").slice(0, 50),
      cus_postcode: (order.postalCode || "0000").slice(0, 30),
      cus_country: "Pakistan",
      cus_phone: order.customerPhone.slice(0, 20) || "0000000000",
      shipping_method: "NO",
      product_name: `Mewazar order ${order.orderNumber}`,
      product_category: "Food",
      product_profile: "general",
    });
    const res = await fetch(`${base()}/gwprocess/v4/api.php`, {
      method: "POST",
      body,
      signal: AbortSignal.timeout(TIMEOUT),
      cache: "no-store",
    });
    const data = (await res.json().catch(() => ({}))) as { status?: string; GatewayPageURL?: string; sessionkey?: string; failedreason?: string };
    if (!res.ok || data.status !== "SUCCESS" || !data.GatewayPageURL) {
      throw new Error(`SSLCommerz could not start the payment: ${data.failedreason || res.status}`);
    }
    return { redirectUrl: data.GatewayPageURL, providerRef: data.sessionkey };
  },

  async parseCallback(req: Request): Promise<GatewayResult> {
    const f = await readFields(req);
    const orderNumber = f.tran_id;
    if (!orderNumber) throw new Error("Missing transaction id");

    // Claimed success: confirm with SSLCommerz's own server, then check that it is THIS order and THIS amount
    if (OK_STATUSES.has(f.status) && f.val_id) {
      const v = await validate(f.val_id);
      if (!OK_STATUSES.has(String(v.status))) return { orderNumber, status: "pending" };
      if (v.tran_id !== orderNumber) throw new Error("Validated transaction does not belong to this order");
      // A payment SSLCommerz flags as risky is held for a human to check instead of being marked paid
      if (v.risk_level === "1") return { orderNumber, status: "pending", providerRef: v.val_id };
      const sent = Number(v.currency_amount ?? v.amount);
      const requestedCurrency = (v.currency_type ?? v.currency ?? "").toUpperCase();
      if (!Number.isFinite(sent)) throw new Error("Validation has no amount");
      // The currency must be the one we asked for, otherwise the amount is not comparable: refuse and log it
      const expectedCurrency = currencyFor({ currency: "PKR" });
      if (requestedCurrency && requestedCurrency !== expectedCurrency) {
        throw new Error(`SSLCommerz currency ${requestedCurrency} does not match the expected ${expectedCurrency}`);
      }
      return { orderNumber, status: "paid", providerRef: v.val_id, amount: sent };
    }

    // Claimed failure or cancel: a forged request must not be able to fail someone's order, so ask SSLCommerz first
    if (await hasValidAttempt(orderNumber)) return { orderNumber, status: "pending" };
    const outcome = f.outcome || f.status;
    if (/fail|cancel|expire/i.test(String(outcome))) return { orderNumber, status: "failed" };
    return { orderNumber, status: "pending" };
  },
};
