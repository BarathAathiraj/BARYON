"use client";

import { useEffect } from "react";
import { companionConfig } from "../config/companionConfig";
import { world } from "../state/companionStore";
import { clampPoint, companionBounds, defaultPosition, type Point } from "../state/layout";

export const viewport = () => ({ w: window.innerWidth, h: window.innerHeight });

export function currentScale() {
  return window.innerWidth < companionConfig.mobileBreakpoint ? companionConfig.mobileScale : 1;
}

export function clampToViewport(p: Point): Point {
  return clampPoint(p, companionBounds(viewport(), world.scale));
}

export function savePosition() {
  try {
    const vp = viewport();
    // stored as distances from the right/bottom edges, so the companion
    // keeps its corner when the window is resized between visits
    localStorage.setItem(companionConfig.storageKey, JSON.stringify({ r: vp.w - world.x, b: vp.h - world.y }));
  } catch {
    /* storage unavailable — position simply resets next visit */
  }
}

function loadPosition(): Point | null {
  try {
    const raw = localStorage.getItem(companionConfig.storageKey);
    if (!raw) return null;
    const v = JSON.parse(raw) as { r?: unknown; b?: unknown };
    if (typeof v.r !== "number" || typeof v.b !== "number" || !isFinite(v.r) || !isFinite(v.b)) return null;
    const vp = viewport();
    return { x: vp.w - v.r, y: vp.h - v.b };
  } catch {
    return null;
  }
}

/** Writes the stage's transform from the displayed position. */
export function applyStageTransform(el: HTMLElement | null) {
  if (!el) return;
  const { w, h, ground } = companionConfig.stage;
  const s = world.scale;
  el.style.transform = `translate3d(${(world.dx - w / 2).toFixed(2)}px, ${(world.dy + ground * s - h).toFixed(2)}px, 0) scale(${s})`;
}

/**
 * Initial placement (saved spot, else bottom-right), plus keeping the
 * companion inside the viewport when the window changes size.
 */
export function useCompanionPosition(stage: React.RefObject<HTMLElement | null>, onResize?: () => void) {
  useEffect(() => {
    const place = (initial: boolean) => {
      const vp = viewport();
      const prevRight = vp.w - world.x;
      const prevBottom = vp.h - world.y;
      world.scale = currentScale();
      const wanted = initial
        ? loadPosition() ?? defaultPosition(vp, world.scale)
        : { x: world.x, y: world.y };
      const p = clampToViewport(wanted);
      world.x = p.x;
      world.y = p.y;
      if (initial || !world.ready) {
        world.dx = p.x;
        world.dy = p.y;
        world.tx = p.x;
        world.ty = p.y;
        world.lastActive = performance.now();
        world.ready = true;
      }
      void prevRight;
      void prevBottom;
      applyStageTransform(stage.current);
    };
    place(true);

    let last = viewport();
    const onWinResize = () => {
      const vp = viewport();
      // stay attached to the nearest corner
      const right = last.w - world.x;
      const bottom = last.h - world.y;
      if (world.x > last.w / 2) world.x = vp.w - right;
      if (world.y > last.h / 2) world.y = vp.h - bottom;
      last = vp;
      place(false);
      const t = clampToViewport({ x: world.tx, y: world.ty });
      world.tx = t.x;
      world.ty = t.y;
      onResize?.();
    };
    window.addEventListener("resize", onWinResize);
    return () => window.removeEventListener("resize", onWinResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
