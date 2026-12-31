"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { LogoMark } from "@/components/ui/Logo";
import ProductImage from "@/components/ui/ProductImage";
import { useSettings } from "@/context/SettingsContext";
import { useLocale } from "@/i18n/useLocale";

export interface HeroSlide {
  src: string;
  alt: string;
}

// Honeycomb layout on a 3-column pointy-top hex grid (unchanged from the static hero):
// each cell is 33.333% wide and 40% tall, rows are offset by 30% of the height.
// "logo" cells stay fixed; "photo" cells take part in the slideshow.
const CELLS: { left: number; top: number; kind: "photo" | "logo"; floatDuration: number }[] = [
  { left: 16.667, top: 0, kind: "photo", floatDuration: 7 },
  { left: 50, top: 0, kind: "photo", floatDuration: 8 },
  { left: 0, top: 30, kind: "photo", floatDuration: 9 },
  { left: 33.333, top: 30, kind: "logo", floatDuration: 6 },
  { left: 66.667, top: 30, kind: "photo", floatDuration: 8 },
  { left: 16.667, top: 60, kind: "photo", floatDuration: 7.5 },
  { left: 50, top: 60, kind: "photo", floatDuration: 9 },
];

const PHOTO_CELLS = CELLS.map((c, i) => (c.kind === "photo" ? i : -1)).filter((i) => i >= 0);
const STEP_MS = 2200; // one tile changes every STEP_MS, in reading order, so the mosaic never flashes

interface TileState {
  cur: number;
  prev: number | null;
}

export default function HeroMosaic({ slides }: { slides: HeroSlide[] }) {
  // The centre tile shows the same logo as the header: the one uploaded in Admin, or the built-in mark
  const { brand } = useSettings();
  const { tr } = useLocale();
  const photoCount = PHOTO_CELLS.length;
  // Without more images than tiles there is nothing to rotate
  const canRotate = slides.length > photoCount;

  const [tiles, setTiles] = useState<TileState[]>(() =>
    PHOTO_CELLS.map((_, k) => ({ cur: k % Math.max(slides.length, 1), prev: null })),
  );
  const [reducedMotion, setReducedMotion] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const step = useRef(0);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    const onVis = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      mq.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const running = canRotate && !reducedMotion && !userPaused && !hoverPaused && !tabHidden;

  const advance = useCallback(() => {
    const k = step.current % photoCount;
    step.current += 1;
    setTiles((prev) => {
      const shown = new Set(prev.map((t) => t.cur));
      let next = prev[k].cur;
      for (let n = 1; n <= slides.length; n++) {
        const candidate = (prev[k].cur + n) % slides.length;
        if (!shown.has(candidate)) {
          next = candidate;
          break;
        }
      }
      if (next === prev[k].cur) return prev;
      return prev.map((t, i) => (i === k ? { cur: next, prev: t.cur } : t));
    });
  }, [photoCount, slides.length]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(advance, STEP_MS);
    return () => window.clearInterval(id);
  }, [running, advance]);

  let photoIndex = -1;
  return (
    <div className="lg:col-span-6">
      <div
        role="group"
        aria-label={tr("Featured products")}
        className="relative mx-auto w-full max-w-[34rem]"
        style={{ aspectRatio: "1 / 0.962" }}
        onMouseEnter={() => setHoverPaused(true)}
        onMouseLeave={() => setHoverPaused(false)}
        onFocusCapture={() => setHoverPaused(true)}
        onBlurCapture={() => setHoverPaused(false)}
      >
        {CELLS.map((cell, i) => {
          const tile = cell.kind === "photo" ? tiles[++photoIndex] : null;
          return (
            <div
              key={i}
              className="absolute"
              style={{ left: `${cell.left}%`, top: `${cell.top}%`, width: "33.333%", height: "40%" }}
            >
              <div
                className="animate-float h-full w-full"
                style={{ animationDuration: `${cell.floatDuration}s`, animationDelay: `${i * 0.35}s` }}
              >
                <div
                  className="animate-hex-rise hex relative h-full w-full scale-[0.96] overflow-hidden bg-stone-200"
                  style={{ animationDelay: `${0.1 * (i + 1)}s` }}
                >
                  {cell.kind === "logo" || !tile || slides.length === 0 ? (
                    <div className="grid h-full w-full place-items-center bg-linear-to-br from-gold-300 to-gold-500">
                      <LogoMark className="h-[62%] w-[62%] drop-shadow" logoUrl={brand.logoUrl} title={brand.name} />
                    </div>
                  ) : (
                    <>
                      {tile.prev !== null && (
                        <div className="absolute inset-0" aria-hidden="true">
                          <ProductImage
                            src={slides[tile.prev].src}
                            alt=""
                            sizes="(max-width: 1024px) 40vw, 200px"
                          />
                        </div>
                      )}
                      <div key={tile.cur} className={`absolute inset-0 ${tile.prev !== null ? "hero-slide-in" : ""}`}>
                        <ProductImage
                          src={slides[tile.cur].src}
                          alt={slides[tile.cur].alt}
                          sizes="(max-width: 1024px) 40vw, 200px"
                          priority={photoIndex < 3}
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {canRotate && !reducedMotion && (
          <button
            type="button"
            onClick={() => setUserPaused((p) => !p)}
            aria-pressed={userPaused}
            aria-label={userPaused ? "Play product slideshow" : "Pause product slideshow"}
            className="absolute -bottom-2 end-0 grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-stone-200 bg-surface text-stone-700 shadow-soft transition hover:text-gold-700"
          >
            {userPaused ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}
          </button>
        )}
      </div>
    </div>
  );
}
