"use client";

import { useEffect, useRef } from "react";

/**
 * Tracks the pointer in a ref (no re-renders). Returns the ref; read
 * `.current` inside an animation frame.
 */
export function usePointerPosition(enabled = true) {
  const pos = useRef({ x: -100, y: -100, seen: false });
  useEffect(() => {
    if (!enabled) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      pos.current.x = e.clientX;
      pos.current.y = e.clientY;
      pos.current.seen = true;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [enabled]);
  return pos;
}
