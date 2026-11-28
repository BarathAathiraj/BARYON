"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { profile } from "@/data/profile";
import { EASE, gsap, registerGsap } from "@/lib/animation";
import { useMenu } from "@/lib/menu-context";
import { lockScroll, prefersReducedMotion } from "@/lib/scroll";

/** Three valence quarks bound inside one particle — a simple schematic. */
function QuarkDiagram() {
  const quarks = [
    { x: 60, y: 30, label: "u" },
    { x: 34, y: 75, label: "u" },
    { x: 86, y: 75, label: "d" },
  ];
  return (
    <svg viewBox="0 0 120 120" className="quark-diagram" fill="none" stroke="currentColor" strokeWidth="0.6" aria-hidden>
      <circle cx="60" cy="60" r="54" opacity="0.35" />
      <circle cx="60" cy="60" r="58" opacity="0.14" strokeDasharray="1 4" />
      <g className="quark-diagram__spin">
        {/* the strong force: gluon lines between each pair of quarks */}
        <path d="M60 30Q40 48 34 75M34 75Q60 86 86 75M86 75Q80 48 60 30" opacity="0.55" strokeDasharray="2 2.5" />
        {quarks.map((q, i) => (
          <g key={i}>
            <circle cx={q.x} cy={q.y} r="9" fill="#050505" />
            <circle cx={q.x} cy={q.y} r="9" stroke={q.label === "u" ? "#1aa7ff" : "#ff2b4e"} />
            <text x={q.x} y={q.y + 2.6} textAnchor="middle" fontSize="7.5" fill={q.label === "u" ? "#1aa7ff" : "#ff2b4e"} stroke="none" fontFamily="var(--font-mono)">
              {q.label}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}

function Dialog({ onClose }: { onClose: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const closing = useRef(false);
  const { baryon } = profile;

  const close = () => {
    if (closing.current) return;
    closing.current = true;
    const reduced = prefersReducedMotion();
    gsap.to(panel.current, { opacity: 0, y: reduced ? 0 : 16, scale: reduced ? 1 : 0.985, duration: reduced ? 0 : 0.35, ease: "power2.in" });
    gsap.to(root.current, { opacity: 0, duration: reduced ? 0 : 0.4, delay: reduced ? 0 : 0.05, onComplete: onClose });
  };

  useEffect(() => {
    registerGsap();
    const reduced = prefersReducedMotion();
    const opener = document.activeElement as HTMLElement | null;
    lockScroll(true);
    const ctx = gsap.context(() => {
      gsap.fromTo(root.current, { opacity: 0 }, { opacity: 1, duration: reduced ? 0 : 0.45, ease: "power2.out" });
      gsap.fromTo(
        panel.current,
        { opacity: 0, y: reduced ? 0 : 28, scale: reduced ? 1 : 0.975 },
        { opacity: 1, y: 0, scale: 1, duration: reduced ? 0 : 0.9, ease: EASE.out },
      );
      gsap.fromTo(
        "[data-pop]",
        { opacity: 0, y: reduced ? 0 : 16 },
        { opacity: 1, y: 0, duration: reduced ? 0 : 0.9, stagger: reduced ? 0 : 0.05, delay: reduced ? 0 : 0.2, ease: EASE.out },
      );
    }, root);
    panel.current?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      // one focusable control: keep Tab on it
      if (e.key === "Tab") {
        e.preventDefault();
        panel.current?.querySelector<HTMLElement>("button")?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      lockScroll(false);
      ctx.revert();
      opener?.focus?.({ preventScroll: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={root}
      className="pop-backdrop"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div
        ref={panel}
        className="pop-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="why-baryon-title"
        data-lenis-prevent
      >
        <button type="button" className="pop-close" aria-label="Close" onClick={close}>
          <X size={18} strokeWidth={1.25} />
        </button>

        <div className="grid gap-10 md:grid-cols-12 md:gap-10">
          <div className="md:col-span-5">
            <p className="label" data-pop>
              <span className="text-ink">—</span>
              <span className="mx-3 text-faint">/</span>
              The name
            </p>
            <h2 id="why-baryon-title" className="display mt-6 mb-0 text-[clamp(34px,4.6vw,64px)] text-ink" data-pop>
              {baryon.title}
            </h2>
            <div className="mt-8 w-[min(170px,40vw)] text-soft md:mt-12" data-pop>
              <QuarkDiagram />
              <p className="label mt-4">Proton — two up quarks, one down</p>
            </div>
          </div>

          <div className="md:col-span-7">
            {baryon.paragraphs.map((p, i) => (
              <p
                key={p.slice(0, 32)}
                className={
                  i === 0
                    ? "m-0 text-[clamp(17px,1.5vw,21px)] leading-[1.5] text-ink"
                    : "mt-5 text-[14.5px] leading-[1.8] text-soft"
                }
                data-pop
              >
                {p}
              </p>
            ))}
            <p className="mt-9 border-t border-line pt-6 font-mono text-[12px] tracking-[0.08em] text-ink uppercase" data-pop>
              {baryon.closing}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/** "Why BARYON?" pop-up — opened by the logo in the header. */
export function WhyBaryon() {
  const { baryonOpen, setBaryonOpen } = useMenu();
  if (!baryonOpen) return null;
  return <Dialog onClose={() => setBaryonOpen(false)} />;
}
