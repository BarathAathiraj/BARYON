"use client";

import { useCallback, useRef, useState } from "react";
import { INTENSITY_MAX, INTENSITY_MIN, sceneState } from "@/lib/scene-state";
import { useMenu } from "@/lib/menu-context";
import { PlusIcon } from "@/components/shared/Icons";

/** Thin circular slider (particle activity) + the plus menu control. */
export function HeroControls() {
  const { open, toggle } = useMenu();
  const [t, setT] = useState(0); // 0..1
  const track = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const apply = useCallback((next: number) => {
    const v = Math.min(1, Math.max(0, next));
    setT(v);
    sceneState.intensity = INTENSITY_MIN + v * (INTENSITY_MAX - INTENSITY_MIN);
  }, []);

  const fromPointer = (e: React.PointerEvent) => {
    const el = track.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const pad = 9;
    apply((e.clientX - r.left - pad) / (r.width - pad * 2));
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 0.25 : 0.1;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") { e.preventDefault(); apply(t + step); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") { e.preventDefault(); apply(t - step); }
    else if (e.key === "Home") { e.preventDefault(); apply(0); }
    else if (e.key === "End") { e.preventDefault(); apply(1); }
  };

  return (
    <div className="hero-controls" data-hero>
      <div
        ref={track}
        className="intensity"
        role="slider"
        tabIndex={0}
        aria-label="Particle activity"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(t * 100)}
        aria-valuetext={t < 0.2 ? "Calm" : t < 0.7 ? "Active" : "Intense"}
        title="Particle activity"
        onKeyDown={onKeyDown}
        onPointerDown={(e) => {
          dragging.current = true;
          try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* synthetic or stale pointer */ }
          fromPointer(e);
        }}
        onPointerMove={(e) => dragging.current && fromPointer(e)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      >
        <span className="intensity__track" />
        <span className="intensity__end" />
        <span className="intensity__knob" style={{ left: `calc(${t} * (100% - 17px))` }} />
      </div>

      <button
        type="button"
        className="plus-btn"
        data-open={open}
        aria-label={open ? "Close navigation" : "Open navigation"}
        aria-expanded={open}
        aria-controls="site-navigation"
        onClick={toggle}
      >
        <PlusIcon />
      </button>
    </div>
  );
}
