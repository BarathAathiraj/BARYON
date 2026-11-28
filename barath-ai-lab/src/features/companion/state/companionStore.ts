"use client";

import { useSyncExternalStore } from "react";
import { transition, type CompanionEvent, type CompanionState } from "./companionMachine";

/* ------------------------------------------------------------------ */
/* Discrete state (the machine)                                         */
/* ------------------------------------------------------------------ */

let state: CompanionState = "idle";
let previous: CompanionState = "idle";
const listeners = new Set<() => void>();

export const companionStore = {
  getState: () => state,
  getPrevious: () => previous,
  /** Returns true when the event caused a transition. */
  send(event: CompanionEvent) {
    const next = transition(state, event);
    if (next === state) return false;
    previous = state;
    state = next;
    listeners.forEach((l) => l());
    return true;
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

export function useCompanionState() {
  return useSyncExternalStore(companionStore.subscribe, companionStore.getState, () => "idle" as CompanionState);
}

/* ------------------------------------------------------------------ */
/* Continuous state (read every frame, never triggers React renders)    */
/* ------------------------------------------------------------------ */

/**
 * Animation channels. GSAP timelines tween these numbers; the 3D rig and
 * the DOM read them in one render loop, so everything stays in step.
 */
export const rig = {
  // character
  face: 0, // 0 = relaxed three-quarter stance, 1 = turned to the camera
  wave: 0,
  wrist: 0, // raise the wrist device
  think: 0,
  talk: 0,
  alert: 0,
  cross: 0, // arms crossed
  sit: 0,
  sleepy: 0,
  flourish: 0,
  nod: 0, // 0..1 one-shot
  err: 0,
  jump: 0, // vertical offset, world units
  land: 0, // landing squash
  shift: 0, // weight shift
  lookX: 0, // idle look-around
  lookY: 0,
  typingAt: 0, // performance.now() of the visitor's last keystroke
  // vehicle
  vehicle: 0, // 0 folded away, 1 fully present
  seated: 0,
  lights: 0,
  susp: 0, // suspension travel
  driveOff: 0, // distance driven away after the drop-off
};

export type Rig = typeof rig;

/** Screen-space bookkeeping, in CSS pixels. */
export const world = {
  ready: false,
  scale: 1,
  // logical position (persisted) — the point on the ground under the figure
  x: 0,
  y: 0,
  // displayed position (follows x/y, or the chat anchor while chatting)
  dx: 0,
  dy: 0,
  // drive target
  tx: 0,
  ty: 0,
  vx: 0,
  vy: 0,
  speed: 0,
  heading: Math.PI, // vehicle yaw; 0 faces screen-right
  released: true,
  /** Driver seat in vehicle space (a GLB vehicle may override it). */
  seat: { x: -0.2, y: 0.3, z: 0 },
  chatAnchor: null as { x: number; y: number } | null,
  panelSide: -1, // -1 panel is left of the figure, +1 right
  // pointer
  px: -9999,
  py: -9999,
  lastActive: 0,
};
