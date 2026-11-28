/** Hand-drawn hairline glyphs used in the hero. Secondary UI uses lucide. */

export function PlusIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="1.3" className={className} aria-hidden>
      <path d="M18 1v34M1 18h34" />
    </svg>
  );
}

/** Long line with a curved, open arrowhead. */
export function LineArrow({ direction, className }: { direction: "left" | "right"; className?: string }) {
  return (
    <svg
      viewBox="0 0 140 44"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.1"
      className={className}
      style={direction === "left" ? { transform: "scaleX(-1)" } : undefined}
      aria-hidden
    >
      <path d="M0 22h138" vectorEffect="non-scaling-stroke" />
      <path d="M117 2c3 11 9 18 21 20c-12 2-18 9-21 20" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function SmallArrow({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 62 16" fill="none" stroke="currentColor" strokeWidth="1" className={className} aria-hidden>
      <path d="M0 8h60M52 1.5c1.5 3.5 4 5.5 8 6.5c-4 1-6.5 3-8 6.5" />
    </svg>
  );
}

export function ScrollGlyph() {
  return (
    <svg viewBox="0 0 20 34" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden>
      <circle cx="10" cy="3.5" r="1.2" fill="currentColor" stroke="none" />
      <path d="M5.5 1.5c-1.200 1.300-1.200 2.700 0 4M14.5 1.5c1.200 1.300 1.200 2.700 0 4" strokeWidth="0.9" />
      <path d="M10 9v22M5.5 22.5l4.5 4.5l4.5-4.5M5.5 27l4.5 4.5L14.5 27" />
    </svg>
  );
}
