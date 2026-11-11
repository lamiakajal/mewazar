import React from "react";

type Vars = React.CSSProperties & Record<`--${string}`, string>;

/** Floating things that pop out of the box. */
const ITEMS: { dx: number; dy: number; rot: number; delay: number }[] = [
  { dx: -78, dy: -118, rot: -10, delay: 0 },
  { dx: 4, dy: -150, rot: 6, delay: 0.12 },
  { dx: 80, dy: -112, rot: 12, delay: 0.24 },
];

const SPARKLES = [
  { x: 92, y: 96, size: 22, delay: 0.1 },
  { x: 306, y: 84, size: 28, delay: 0.3 },
  { x: 60, y: 168, size: 16, delay: 0.5 },
  { x: 342, y: 170, size: 18, delay: 0.2 },
  { x: 200, y: 36, size: 20, delay: 0.4 },
];

const CONFETTI = [
  { cx: -90, color: "#f0b63f", delay: 0 },
  { cx: -48, color: "#a44892", delay: 0.08 },
  { cx: -12, color: "#559a33", delay: 0.16 },
  { cx: 26, color: "#fadf8f", delay: 0.05 },
  { cx: 62, color: "#e9a31a", delay: 0.2 },
  { cx: 98, color: "#d9a0cf", delay: 0.12 },
];

const STAR = "M0-10 2.4-2.4 10 0 2.4 2.4 0 10-2.4 2.4-10 0-2.4-2.4Z";

const itemStyle = (i: number): Vars =>
  ({ "--dx": `${ITEMS[i].dx}px`, "--dy": `${ITEMS[i].dy}px`, "--rot": `${ITEMS[i].rot}deg`, animationDelay: `${ITEMS[i].delay}s` }) as Vars;

/**
 * A gift box whose lid flips open, lets honey, almonds and dates pop out with
 * sparkles and confetti, then closes again, in a loop. Pure CSS animation
 * (see globals.css), so it costs no JavaScript.
 */
export default function GiftBoxOpening({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="-30 -10 460 380" className={className} role="img" aria-label="A gift box opening to reveal honey, almonds and dates">
      <defs>
        <radialGradient id="gb-glow-fill" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#f5cb57" stopOpacity="0.85" />
          <stop offset="1" stopColor="#f5cb57" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="200" cy="170" r="190" fill="url(#gb-glow-fill)" className="gb-glow" />
      <ellipse cx="200" cy="334" rx="130" ry="14" fill="#000" opacity="0.28" />

      <g transform="translate(200 212)">
        {CONFETTI.map((c, i) => (
          <rect key={i} x="-4" y="-4" width="8" height="12" rx="2" fill={c.color} className="gb-confetti" style={{ "--cx": `${c.cx}px`, animationDelay: `${c.delay}s` } as Vars} />
        ))}
      </g>

      {/* the things inside, hidden behind the box until they pop out */}
      <g transform="translate(200 214)">
        <g className="gb-item" style={itemStyle(0)}>
          <rect x="-22" y="-54" width="44" height="13" rx="4" fill="#4a1942" />
          <rect x="-28" y="-44" width="56" height="66" rx="12" fill="#f0b63f" />
          <rect x="-23" y="-38" width="5" height="40" rx="2.5" fill="#fff" opacity="0.4" />
          <rect x="-15" y="-20" width="30" height="28" rx="5" fill="#fff" opacity="0.95" />
          <path d="M0-14c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z" fill="#d88a12" />
        </g>
        <g className="gb-item" style={itemStyle(1)}>
          <g fill="#b7814f" stroke="#7a5230" strokeWidth="2">
            <path d="M0-26c14 10 17 28 0 50-17-22-14-40 0-50z" transform="translate(-16 0) rotate(-20)" />
            <path d="M0-26c14 10 17 28 0 50-17-22-14-40 0-50z" transform="translate(16 2) rotate(20)" />
            <path d="M0-26c14 10 17 28 0 50-17-22-14-40 0-50z" transform="translate(0 -10)" />
          </g>
        </g>
        <g className="gb-item" style={itemStyle(2)}>
          <ellipse rx="14" ry="22" cx="-14" cy="0" fill="#5a2e1a" stroke="#38190d" strokeWidth="2" transform="rotate(-18)" />
          <ellipse rx="14" ry="22" cx="14" cy="2" fill="#6b3a22" stroke="#38190d" strokeWidth="2" transform="rotate(16)" />
          <path d="M-18-8c-2 8-2 14 0 20M12-8c2 8 2 14 0 20" stroke="#a8693f" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        </g>
      </g>

      {SPARKLES.map((s, i) => (
        <path key={i} d={STAR} fill="#fadf8f" className="gb-spark" style={{ animationDelay: `${s.delay}s`, transform: `translate(${s.x}px, ${s.y}px) scale(${s.size / 20})` }} />
      ))}

      <g className="gb-body">
        <rect x="100" y="214" width="200" height="112" rx="10" fill="#6b2a62" />
        <rect x="100" y="214" width="200" height="14" fill="#4a1942" />
        <rect x="188" y="214" width="24" height="112" fill="#f0b63f" />
        <rect x="110" y="238" width="68" height="64" rx="6" fill="none" stroke="#f0b63f" strokeWidth="3" opacity="0.7" />
        <rect x="222" y="238" width="68" height="64" rx="6" fill="none" stroke="#f0b63f" strokeWidth="3" opacity="0.7" />
      </g>

      {/* lid: flips open around its left edge */}
      <g className="gb-lid">
        <rect x="92" y="184" width="216" height="32" rx="8" fill="#85357a" />
        <rect x="188" y="184" width="24" height="32" fill="#f0b63f" />
        <g transform="translate(200 184)">
          <path d="M0 0C-34-40-84-30-66 0-52 22-18 12 0 0zM0 0C34-40 84-30 66 0 52 22 18 12 0 0z" fill="none" stroke="#f0b63f" strokeWidth="9" strokeLinejoin="round" />
          <circle r="11" fill="#f0b63f" />
        </g>
      </g>
    </svg>
  );
}
