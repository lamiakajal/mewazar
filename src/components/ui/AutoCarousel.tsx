"use client";

import React, { useCallback, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLocale } from "@/i18n/useLocale";

interface AutoCarouselProps {
  children: React.ReactNode;
  /** Time between automatic moves. */
  intervalMs?: number;
  /** Classes for the scrolling row (padding, gap). */
  className?: string;
  label: string;
  /** Endless loop: after the last card the first one follows, with no rewind. */
  loop?: boolean;
  /** Stop moving while the mouse is over the carousel (keyboard focus and touch always pause). */
  pauseOnHover?: boolean;
}

/**
 * Row of cards that moves by itself, one card at a time.
 * - Without `loop` it rewinds to the first card after the last one.
 * - With `loop` the cards are repeated once, and when the first set has scrolled past the
 *   position jumps back by exactly one set (an identical picture), so it never visibly rewinds.
 * It stays swipeable and keyboard friendly, and stands still for people who prefer reduced motion.
 */
export default function AutoCarousel({ children, intervalMs = 2500, className = "", label, loop = false, pauseOnHover = true }: AutoCarouselProps) {
  const { tr } = useLocale();
  const rowRef = useRef<HTMLDivElement>(null);
  const paused = useRef(false);
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const items = React.Children.toArray(children);

  /** Width of one full set of cards (loop mode), measured between the two copies of the first card. */
  const setWidth = useCallback((): number => {
    const el = rowRef.current;
    if (!el || !loop) return 0;
    const first = el.children[0] as HTMLElement | undefined;
    const copy = el.children[items.length]?.firstElementChild as HTMLElement | undefined;
    return first && copy ? copy.offsetLeft - first.offsetLeft : 0;
  }, [loop, items.length]);

  const step = useCallback(
    (direction: 1 | -1) => {
      const el = rowRef.current;
      const first = el?.firstElementChild as HTMLElement | null | undefined;
      if (!el || !first) return;

      const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
      const width = first.offsetWidth + gap;

      if (loop) {
        const set = setWidth();
        if (set > 0) {
          // Jump to the identical position one set away, so there is always room to move
          if (direction === 1 && el.scrollLeft >= set - 2) {
            el.scrollTo({ left: el.scrollLeft - set, behavior: "instant" });
          } else if (direction === -1 && el.scrollLeft <= 2) {
            el.scrollTo({ left: el.scrollLeft + set, behavior: "instant" });
          }
        }
        el.scrollBy({ left: direction * width, behavior: "smooth" });
        return;
      }

      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
      const atStart = el.scrollLeft <= 4;
      if (direction === 1 && atEnd) el.scrollTo({ left: 0, behavior: "smooth" });
      else if (direction === -1 && atStart) el.scrollTo({ left: el.scrollWidth, behavior: "smooth" });
      else el.scrollBy({ left: direction * width, behavior: "smooth" });
    },
    [loop, setWidth],
  );

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      if (!paused.current) step(1);
    }, intervalMs);
    return () => {
      clearInterval(timer);
      if (resumeTimer.current) clearTimeout(resumeTimer.current);
    };
  }, [intervalMs, step]);

  const pause = () => {
    paused.current = true;
    if (resumeTimer.current) clearTimeout(resumeTimer.current);
  };
  const resume = (delay = 0) => {
    if (resumeTimer.current) clearTimeout(resumeTimer.current);
    resumeTimer.current = setTimeout(() => {
      paused.current = false;
    }, delay);
  };

  const arrow =
    "absolute top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-stone-200 bg-surface/95 text-heading opacity-0 shadow-soft transition hover:bg-surface group-hover/carousel:opacity-100 focus-visible:opacity-100 md:grid cursor-pointer";

  return (
    <div
      className="group/carousel relative"
      onMouseEnter={pauseOnHover ? pause : undefined}
      onMouseLeave={pauseOnHover ? () => resume() : undefined}
      onFocus={pause}
      onBlur={() => resume()}
      onTouchStart={pause}
      onTouchEnd={() => resume(3000)}
    >
      <div
        ref={rowRef}
        className={`carousel-scroll flex snap-x snap-mandatory gap-5 overflow-x-auto ${className}`}
        role="region"
        aria-label={label}
        aria-roledescription="carousel"
        tabIndex={0}
      >
        {items}
        {loop &&
          items.map((item, i) => (
            // The repeated set is only for the endless effect: hidden from screen readers and the keyboard
            <div key={`copy-${i}`} className="contents" aria-hidden="true" inert>
              {item}
            </div>
          ))}
      </div>

      <button type="button" onClick={() => step(-1)} aria-label={tr("Previous")} className={`${arrow} start-2`}>
        <ChevronLeft className="h-5 w-5" />
      </button>
      <button type="button" onClick={() => step(1)} aria-label={tr("Next")} className={`${arrow} end-2`}>
        <ChevronRight className="h-5 w-5" />
      </button>
    </div>
  );
}
