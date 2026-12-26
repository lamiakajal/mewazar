import React from "react";
import Link from "next/link";
import { ArrowRight, Leaf, ShieldCheck, Star, Truck } from "lucide-react";
import HeroMosaic, { type HeroSlide } from "@/components/home/HeroMosaic";
import RotatingWords from "@/components/ui/RotatingWords";
import FloatingHexes from "@/components/ui/FloatingHexes";
import type { HomeContent } from "@/lib/settings-types";
import Tr from "@/components/ui/Tr";

const PERKS = [
  { icon: Leaf, text: "Raw and unheated" },
  { icon: Truck, text: "Cash on Delivery" },
  { icon: ShieldCheck, text: "7-day freshness promise" },
];

export default function HeroBanner({ home, slides }: { home: HomeContent; slides: HeroSlide[] }) {
  // The highlighted word gets the moving colour effect
  const at = home.heroHighlight ? home.heroTitle.indexOf(home.heroHighlight) : -1;
  const before = at >= 0 ? home.heroTitle.slice(0, at) : home.heroTitle;
  const after = at >= 0 ? home.heroTitle.slice(at + home.heroHighlight.length) : "";

  return (
    <section className="relative overflow-hidden">
      {/* Background glow and honeycomb texture */}
      <div className="hex-pattern absolute inset-0" aria-hidden="true" />
      <FloatingHexes />
      <div
        className="absolute -end-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-gold-300/30 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="absolute -bottom-52 -start-40 h-[30rem] w-[30rem] rounded-full bg-brand-300/20 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-8 lg:px-8 lg:py-24">
        {/* Copy */}
        <div className="animate-fade-up text-center lg:col-span-6 lg:text-start">
          <p className="inline-flex items-center gap-2 rounded-full border border-gold-300 bg-gold-100 px-3.5 py-1.5 text-xs font-bold text-gold-800">
            <Star className="h-3.5 w-3.5 fill-gold-500 text-gold-500" />
            <Tr>Fresh today:</Tr> <RotatingWords words={home.rotatingWords} />
          </p>

          <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-heading sm:text-5xl lg:text-[4.1rem]">
            {before}
            {at >= 0 && <span className="text-shimmer">{home.heroHighlight}</span>}
            {after}
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-stone-600 sm:text-lg lg:mx-0">
            {home.heroSubtitle}
          </p>

          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
            <Link
              href="/shop"
              className="btn-shine group inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-8 py-4 text-base font-bold text-white shadow-lift transition hover:-translate-y-0.5 hover:bg-primary-hover sm:w-auto"
            >
              {home.primaryButton}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="/shop?cat=gift-boxes"
              className="inline-flex w-full items-center justify-center rounded-full border-2 border-stone-300 bg-surface/60 px-8 py-[0.95rem] text-base font-bold text-stone-800 backdrop-blur transition hover:border-gold-500 hover:text-heading sm:w-auto"
            >
              {home.secondaryButton}
            </Link>
          </div>

          <ul className="mt-9 flex flex-wrap items-center justify-center gap-3 text-sm font-bold text-stone-700 lg:justify-start">
            {PERKS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-2 rounded-full border border-gold-300/70 bg-surface/70 py-1.5 ps-1.5 pe-4 shadow-xs backdrop-blur">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-gold-100 text-gold-700">
                  <Icon className="h-4 w-4" />
                </span>
                <Tr>{text}</Tr>
              </li>
            ))}
          </ul>
        </div>

        {/* Honeycomb mosaic: rotating real catalog photos */}
        <HeroMosaic slides={slides} />
      </div>
    </section>
  );
}
