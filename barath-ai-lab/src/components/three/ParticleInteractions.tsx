"use client";

import { useEffect, type RefObject } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { clusters } from "@/data/clusters";
import { sceneState } from "@/lib/scene-state";

type Props = {
  /** Element that receives pointer input (the whole hero frame). */
  eventSource: RefObject<HTMLElement | null>;
  groupRef: RefObject<THREE.Group | null>;
  onSelect: (index: number | null) => void;
};

const INTERACTIVE = "a,button,input,[role='slider'],.cluster-label";
const PICK_RADIUS = 44;

/**
 * Pointer → scene bridge: parallax position, drag rotation with momentum,
 * and picking of labelled clusters. Renders nothing.
 */
export function ParticleInteractions({ eventSource, groupRef, onSelect }: Props) {
  const camera = useThree((s) => s.camera);

  useEffect(() => {
    const el = eventSource.current;
    if (!el) return;
    const s = sceneState;
    const v = new THREE.Vector3();
    let lastX = 0, lastY = 0, moved = 0, pointerId = -1;

    const local = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top, w: rect.width, h: rect.height };
    };

    const pickCluster = (x: number, y: number, w: number, h: number) => {
      const group = groupRef.current;
      if (!group) return -1;
      let best = -1, bestD = PICK_RADIUS;
      for (let i = 0; i < clusters.length; i++) {
        if (!clusters[i].label) continue;
        v.set(...clusters[i].center).applyMatrix4(group.matrixWorld);
        if (v.z < -0.3 * group.scale.x) continue; // far side of the sphere
        v.project(camera);
        const d = Math.hypot((v.x * 0.5 + 0.5) * w - x, (-v.y * 0.5 + 0.5) * h - y);
        if (d < bestD) { bestD = d; best = i; }
      }
      return best;
    };

    const onMove = (e: PointerEvent) => {
      const p = local(e);
      s.pointer.x = (p.x / p.w) * 2 - 1;
      s.pointer.y = -((p.y / p.h) * 2 - 1);
      s.pointer.inside = true;
      const over = Math.hypot(p.x - s.sphere.x, p.y - s.sphere.y) < s.sphere.r * 1.04;
      const onUi = (e.target as HTMLElement).closest?.(INTERACTIVE);
      s.pointer.overSphere = over && !onUi;

      if (s.drag.active && e.pointerId === pointerId) {
        const dx = e.clientX - lastX, dy = e.clientY - lastY;
        lastX = e.clientX; lastY = e.clientY;
        moved += Math.abs(dx) + Math.abs(dy);
        const k = 0.0052;
        s.rot.y += dx * k;
        s.rot.x = Math.max(-1.1, Math.min(1.1, s.rot.x + dy * k));
        s.vel.y = dx * k;
        s.vel.x = dy * k;
        el.style.cursor = "grabbing";
        return;
      }

      const hit = s.pointer.overSphere && e.pointerType !== "touch" ? pickCluster(p.x, p.y, p.w, p.h) : -1;
      s.hoverCluster = hit;
      el.style.cursor = hit >= 0 ? "pointer" : s.pointer.overSphere ? "grab" : "";
    };

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || (e.target as HTMLElement).closest?.(INTERACTIVE)) return;
      const p = local(e);
      if (Math.hypot(p.x - s.sphere.x, p.y - s.sphere.y) > s.sphere.r * 1.04) return;
      s.drag.active = true;
      pointerId = e.pointerId;
      lastX = e.clientX; lastY = e.clientY; moved = 0;
      s.vel.x = 0; s.vel.y = 0;
    };

    const endDrag = (e: PointerEvent, cancelled: boolean) => {
      if (!s.drag.active || e.pointerId !== pointerId) return;
      s.drag.active = false;
      pointerId = -1;
      el.style.cursor = "";
      if (!cancelled && moved < 6) {
        const p = local(e);
        const hit = pickCluster(p.x, p.y, p.w, p.h);
        onSelect(hit >= 0 ? hit : null);
      }
    };
    const onUp = (e: PointerEvent) => endDrag(e, false);
    const onCancel = (e: PointerEvent) => endDrag(e, true);
    const onLeave = () => {
      s.pointer.inside = false;
      s.pointer.overSphere = false;
      s.hoverCluster = -1;
      if (!s.drag.active) el.style.cursor = "";
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onSelect(null);
    };

    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointerleave", onLeave);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("keydown", onKey);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("keydown", onKey);
      s.drag.active = false;
      el.style.cursor = "";
    };
  }, [camera, eventSource, groupRef, onSelect]);

  return null;
}
