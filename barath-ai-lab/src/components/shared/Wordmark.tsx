import { profile } from "@/data/profile";
import { mulberry32 } from "@/lib/random";

/**
 * A small particle-collision burst: straight tracks thrown out along a
 * horizontal beam line, a few curling ones, and a bright core.
 * Generated once from a fixed seed, so server and client markup match.
 */
const W = 120;
const H = 30;
const CX = W / 2;
const CY = H / 2;
const r2 = (n: number) => Math.round(n * 100) / 100;

const burst = (() => {
  const rnd = mulberry32(1932);
  const gauss = () => Math.sqrt(-2 * Math.log(Math.max(rnd(), 1e-6))) * Math.cos(2 * Math.PI * rnd());
  const tracks = Array.from({ length: 34 }, () => {
    // most tracks hug the beam axis, a few fly out steeply
    const steep = rnd() < 0.28;
    const side = rnd() < 0.5 ? 0 : Math.PI;
    const angle = side + (steep ? (rnd() - 0.5) * 2.6 : gauss() * 0.2);
    const len = steep ? 9 + rnd() * 14 : 18 + rnd() * 40;
    return {
      x: r2(CX + Math.cos(angle) * len),
      y: r2(CY + Math.sin(angle) * len),
      o: r2(0.25 + rnd() * 0.6),
      dot: rnd() < 0.6,
      // two beams meeting: blue from the left, red from the right
      c: Math.cos(angle) < 0 ? "#1aa7ff" : "#ff2b4e",
    };
  });
  const curls = Array.from({ length: 4 }, (_, i) => {
    const dir = i % 2 === 0 ? 1 : -1;
    const up = i < 2 ? -1 : 1;
    const reach = 14 + rnd() * 20;
    const x1 = CX + dir * reach;
    const y1 = CY + up * (5 + rnd() * 7);
    const loop = 3 + rnd() * 3;
    return `M${CX} ${CY}Q${r2(CX + dir * reach * 0.5)} ${r2(CY + up * 1.5)} ${r2(x1)} ${r2(y1)}c${r2(dir * loop)} ${r2(up * loop)} ${r2(-dir * loop)} ${r2(up * loop * 1.4)} ${r2(-dir * loop * 1.6)} ${r2(-up * loop * 0.4)}`;
  });
  return { tracks, curls };
})();

export function CollisionMark({ className }: { className?: string }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} fill="none" aria-hidden>
      <defs>
        <radialGradient id="baryon-core" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="0.35" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx={CX} cy={CY} rx="30" ry="3.4" fill="url(#baryon-core)" />
      <g className="collision-mark__tracks" stroke="#fff" strokeWidth="0.45" strokeLinecap="round">
        {burst.tracks.map((t, i) => (
          <g key={i} opacity={Math.min(1, t.o + 0.25)} stroke={t.c}>
            <path d={`M${CX} ${CY}L${t.x} ${t.y}`} />
            {t.dot && <circle cx={t.x} cy={t.y} r="0.75" fill={t.c} stroke="none" />}
          </g>
        ))}
        {burst.curls.map((d, i) => (
          <path key={`c${i}`} d={d} opacity="0.7" stroke={i % 2 === 0 ? "#ff2b4e" : "#1aa7ff"} />
        ))}
      </g>
      <circle cx={CX} cy={CY} r="1.5" fill="#fff" />
    </svg>
  );
}

/** The site wordmark, with the collision burst set small beneath it. */
export function Wordmark({ mark = true }: { mark?: boolean }) {
  const { primary, secondary } = profile.wordmark;
  return (
    <span className="wordmark-lockup">
      <span className="wordmark">
        {primary}
        {secondary && (
          <>
            <span className="wordmark__slash">/</span>
            {secondary}
          </>
        )}
      </span>
      {mark && <CollisionMark className="collision-mark" />}
    </span>
  );
}
