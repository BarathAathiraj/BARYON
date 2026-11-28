"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/animation";
import { usePointerPosition } from "@/hooks/usePointerPosition";

const INTERACTIVE = "a,button,[role='slider'],input,.lab-canvas,[data-cursor]";

/**
 * Minimal trailing ring. The system cursor stays visible; the ring only
 * exists on precise-pointer devices and never captures input.
 */
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  const pos = usePointerPosition();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduced) return;

    const xTo = gsap.quickTo(el, "x", { duration: 0.45, ease: "power3.out" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.45, ease: "power3.out" });

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      if (el.dataset.visible !== "true") {
        gsap.set(el, { x: e.clientX, y: e.clientY });
        el.dataset.visible = "true";
      }
      xTo(e.clientX);
      yTo(e.clientY);
      const t = e.target as HTMLElement;
      el.dataset.active = t.closest?.(INTERACTIVE) ? "true" : "false";
    };
    const onLeave = () => { el.dataset.visible = "false"; };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      gsap.killTweensOf(el);
    };
  }, [pos]);

  return <div ref={ref} className="cursor-ring" aria-hidden />;
}
