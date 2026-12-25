import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import GiftBoxOpening from "@/components/ui/GiftBoxOpening";
import FloatingHexes from "@/components/ui/FloatingHexes";
import { getSettings } from "@/lib/settings";
import { formatPrice } from "@/lib/format";
import Tr from "@/components/ui/Tr";

/** Promo banner. The text and the featured coupon are edited in /admin/settings. */
export default async function PromoBanner() {
  const { sale, vouchers } = await getSettings();
  if (!sale.enabled) return null;

  const today = new Date();
  const voucher = vouchers.find(
    (v) =>
      v.isActive &&
      v.showOnHome &&
      (!v.expiresAt || new Date(`${v.expiresAt}T23:59:59`) >= today),
  );

  return (
    <section className="px-4 sm:px-6 lg:px-8" aria-label="Special offer">
      <div className="relative mx-auto grid max-w-7xl items-center gap-8 overflow-hidden rounded-[2rem] bg-linear-to-br from-brand-800 via-brand-900 to-brand-950 p-8 sm:p-12 lg:grid-cols-2 lg:p-16">
        <div className="hex-pattern absolute inset-0 opacity-60" aria-hidden="true" />
        <FloatingHexes />
        <div
          className="absolute -end-24 -top-24 h-72 w-72 rounded-full bg-gold-500/25 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative text-white">
          <h2 className="font-display text-3xl font-extrabold leading-tight sm:text-5xl">
            {sale.headline}
          </h2>
          <p className="mt-4 max-w-md text-white/75">{sale.subtext}</p>

          {voucher && (
            <p className="mt-6 inline-flex flex-wrap items-center gap-3 rounded-2xl border border-dashed border-glow-400/70 bg-white/10 px-4 py-3 text-sm backdrop-blur">
              <span className="rounded-lg bg-gold-500 px-2.5 py-1 font-mono text-sm font-bold tracking-wider text-gold-ink">
                {voucher.code}
              </span>
              <span className="text-white/85">
                {voucher.type === "percent" ? `${voucher.discount}% off` : `${formatPrice(voucher.discount)} off`} orders over{" "}
                {formatPrice(voucher.minSpend)}
              </span>
            </p>
          )}

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/shop?cat=gift-boxes"
              className="group inline-flex items-center gap-2 rounded-full bg-gold-500 px-7 py-3.5 text-sm font-bold text-gold-ink transition hover:-translate-y-0.5 hover:bg-gold-400"
            >
              <Tr>Shop gift boxes</Tr>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>

        <div className="relative mx-auto aspect-[10/9] w-full max-w-md">
          <GiftBoxOpening className="h-full w-full" />
        </div>
      </div>
    </section>
  );
}
