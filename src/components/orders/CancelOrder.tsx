"use client";

import React, { useState } from "react";
import { Clock, RotateCcw, XCircle } from "lucide-react";
import { useToast } from "@/context/ToastContext";
import Tr from "@/components/ui/Tr";
import { useLocale } from "@/i18n/useLocale";

const REASONS = ["Ordered by mistake", "Found a better price", "Delivery will take too long", "I changed my mind", "Other"];
const REFUND_METHODS = ["JazzCash", "Easypaisa", "SadaPay", "Bank account"];

const inputClass =
  "w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-800 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-500/40";

export interface CancelResult {
  status: "cancelled" | "requested";
}

interface CancelOrderProps {
  orderNumber: string;
  orderStatus: string;
  paymentMethod: string;
  paymentStatus: string;
  cancelRequested?: boolean;
  refundStatus?: "none" | "requested" | "processed";
  /** Guests on the Track page confirm with the phone number they used. */
  phone?: string;
  onDone: (result: CancelResult) => void;
}

/** Cancel button and form, plus the cancellation and refund status for one order. */
export default function CancelOrder({ orderNumber, orderStatus, paymentMethod, paymentStatus, cancelRequested, refundStatus, phone, onDone }: CancelOrderProps) {
  const { tr } = useLocale();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState(REASONS[0]);
  const [other, setOther] = useState("");
  const [method, setMethod] = useState(REFUND_METHODS[0]);
  const [account, setAccount] = useState("");
  const [busy, setBusy] = useState(false);

  // Money goes back only for prepaid orders that were not refused
  const refundDue = paymentMethod !== "cod" && paymentStatus !== "failed" && paymentStatus !== "refunded";

  if (orderStatus === "cancelled") {
    return (
      <div className="space-y-1 rounded-xl bg-stone-100 px-4 py-3 text-xs text-stone-700">
        <p className="flex items-center gap-2 font-bold">
          <XCircle className="h-4 w-4 text-rose-500" /> <Tr>Order cancelled</Tr>
        </p>
        {refundStatus === "requested" && (
          <p className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5" /> <Tr>Your refund is being prepared. We will send it to the account you gave.</Tr>
          </p>
        )}
        {refundStatus === "processed" && (
          <p className="flex items-center gap-2">
            <RotateCcw className="h-3.5 w-3.5" /> <Tr>Your refund has been sent.</Tr>
          </p>
        )}
      </div>
    );
  }

  if (orderStatus !== "placed" && orderStatus !== "processing") return null;

  if (cancelRequested) {
    return (
      <p className="flex items-center gap-2 rounded-xl bg-gold-50 px-4 py-3 text-xs font-semibold text-gold-900">
        <Clock className="h-4 w-4" /> <Tr>You asked to cancel this order. The shop will confirm shortly.</Tr>
      </p>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/orders/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderNumber,
          phone,
          reason: reason === "Other" ? other || "Other" : reason,
          refundMethod: refundDue ? method : undefined,
          refundAccount: refundDue ? account : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not cancel the order");
      toast.success(data.status === "cancelled" ? "Order cancelled" : "Cancellation requested", data.message);
      setOpen(false);
      onDone({ status: data.status });
    } catch (err) {
      toast.error("Not cancelled", err instanceof Error ? err.message : "Please try again");
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-xs font-bold text-rose-600 underline underline-offset-2 hover:no-underline cursor-pointer">
        {orderStatus === "processing" ? "Request to cancel this order" : "Cancel this order"}
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border border-rose-200 bg-rose-50/60 p-4">
      <p className="text-sm font-bold text-stone-800">{orderStatus === "processing" ? "Request cancellation" : "Cancel this order"}</p>
      {orderStatus === "processing" && <p className="text-xs text-stone-600"><Tr>Your order is being packed, so the shop has to agree to cancel it.</Tr></p>}

      <select value={reason} onChange={(e) => setReason(e.target.value)} className={inputClass} aria-label={tr("Reason")}>
        {REASONS.map((r) => (
          <option key={r}>{r}</option>
        ))}
      </select>
      {reason === "Other" && <input value={other} onChange={(e) => setOther(e.target.value)} maxLength={300} className={inputClass} placeholder={tr("Tell us why")} />}

      {refundDue && (
        <div className="grid gap-3 sm:grid-cols-2">
          <select value={method} onChange={(e) => setMethod(e.target.value)} className={inputClass} aria-label={tr("Refund method")}>
            {REFUND_METHODS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
          <input required minLength={6} value={account} onChange={(e) => setAccount(e.target.value)} className={inputClass} placeholder={tr("Account or wallet number for the refund")} />
        </div>
      )}

      <div className="flex gap-3">
        <button type="submit" disabled={busy} className="rounded-full bg-rose-600 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-rose-700 disabled:opacity-60 cursor-pointer">
          {busy ? "Please wait..." : orderStatus === "processing" ? "Send request" : "Yes, cancel my order"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="rounded-full border border-stone-300 px-5 py-2.5 text-xs font-bold text-stone-700 hover:border-gold-500 cursor-pointer">
          <Tr>Keep my order</Tr>
        </button>
      </div>
    </form>
  );
}
