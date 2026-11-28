"use client";

import { useMemo } from "react";
import { mulberry32 } from "@/lib/random";

/** Static stand-in for the particle sphere when WebGL is unavailable. */
export function SphereFallback() {
  const dots = useMemo(() => {
    const rnd = mulberry32(42);
    return Array.from({ length: 900 }, () => {
      const a = rnd() * Math.PI * 2;
      const r = Math.pow(rnd(), 0.42) * 48 * (0.94 + rnd() * 0.08);
      const bright = rnd() > 0.93;
      return {
        x: 50 + Math.cos(a) * r,
        y: 50 + Math.sin(a) * r,
        r: bright ? 0.28 : 0.13 + rnd() * 0.1,
        o: bright ? 0.95 : 0.2 + rnd() * 0.45,
      };
    });
  }, []);
  return (
    <svg className="sphere-fallback" viewBox="0 0 100 100" role="img" aria-label="Particle sphere (static fallback)">
      {dots.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r={d.r} fill={i % 6 === 0 ? "#ff2b4e" : "#1aa7ff"} opacity={d.o} />
      ))}
    </svg>
  );
}
