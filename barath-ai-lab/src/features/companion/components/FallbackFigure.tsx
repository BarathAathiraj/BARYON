/**
 * Static stand-in used when WebGL is unavailable. Same character, drawn
 * flat; the chat and keyboard controls keep working without the 3D rig.
 */
export function FallbackFigure() {
  return (
    <svg className="companion__fallback" viewBox="0 0 120 150" aria-hidden>
      <ellipse cx="60" cy="143" rx="34" ry="5" fill="#fff" opacity="0.05" />
      {/* cloak */}
      <path d="M38 92 Q30 128 34 140 H86 Q90 128 82 92 Z" fill="#0b0c10" stroke="#2a2d34" strokeWidth="1" />
      {/* body, legs */}
      <rect x="44" y="92" width="32" height="34" rx="12" fill="#14161b" stroke="#3a3e47" strokeWidth="1" />
      <rect x="47" y="122" width="11" height="18" rx="5" fill="#14161b" />
      <rect x="62" y="122" width="11" height="18" rx="5" fill="#14161b" />
      <circle cx="60" cy="106" r="4.5" fill="none" stroke="#cfd4dc" strokeWidth="1.4" />
      {/* head, hood, crest */}
      <ellipse cx="60" cy="52" rx="42" ry="38" fill="#1b1e24" stroke="#5b606b" strokeWidth="1" />
      <path d="M18 52 A42 38 0 0 1 102 52 Q60 30 18 52 Z" fill="#0c0d11" />
      <rect x="57.5" y="8" width="5" height="16" rx="2.5" fill="#cfd4dc" />
      {/* visor + eyes */}
      <rect x="26" y="44" width="68" height="24" rx="12" fill="#020203" stroke="#3a3e47" strokeWidth="1" />
      <rect x="40" y="48" width="10" height="16" rx="5" fill="#eaf7ff" />
      <rect x="70" y="48" width="10" height="16" rx="5" fill="#eaf7ff" />
    </svg>
  );
}
