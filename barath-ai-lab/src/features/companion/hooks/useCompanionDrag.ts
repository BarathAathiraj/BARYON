"use client";

import { useCallback, useEffect, useRef } from "react";
import { flourish } from "../animations/characterActions";
import { companionConfig } from "../config/companionConfig";
import { companionStore, rig, world } from "../state/companionStore";
import { isFreeState } from "../state/companionMachine";
import { clampToViewport } from "./useCompanionPosition";

type Gesture = {
  id: number;
  startX: number;
  startY: number;
  // offset between the pointer and the companion's anchor at grab time
  offX: number;
  offY: number;
  touch: boolean;
  armed: boolean; // touch: long-press completed
  dragging: boolean;
  cancelled: boolean;
  timer: number;
};

/**
 * Pointer handling for the figure: tells a click from a drag, starts the
 * vehicle sequence, and feeds the drive target.
 *
 * - mouse / pen: moving more than the threshold starts a drag
 * - touch: the finger must rest (long-press) before a drag can start
 * - anything below the threshold is a click → opens the chat
 */
export function useCompanionDrag(onSnap?: () => void) {
  const g = useRef<Gesture | null>(null);

  const setTarget = (clientX: number, clientY: number, gesture: Gesture) => {
    const p = clampToViewport({ x: clientX - gesture.offX, y: clientY - gesture.offY });
    world.tx = p.x;
    world.ty = p.y;
  };

  const onPointerDown = useCallback((e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || g.current) return;
    world.lastActive = performance.now();
    const gesture: Gesture = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      offX: e.clientX - world.x,
      offY: e.clientY - world.y,
      touch: e.pointerType === "touch",
      armed: e.pointerType !== "touch",
      dragging: false,
      cancelled: false,
      timer: 0,
    };
    if (gesture.touch) {
      gesture.timer = window.setTimeout(() => {
        if (g.current !== gesture || gesture.cancelled) return;
        gesture.armed = true;
        rig.alert = 0.6; // a small "I'm ready" cue
      }, companionConfig.longPressMs);
    }
    g.current = gesture;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* not capturable */ }
  }, []);

  const onPointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const gesture = g.current;
    if (!gesture || gesture.id !== e.pointerId || gesture.cancelled) return;
    if (gesture.dragging) {
      setTarget(e.clientX, e.clientY, gesture);
      return;
    }
    const dist = Math.hypot(e.clientX - gesture.startX, e.clientY - gesture.startY);
    if (dist < companionConfig.dragThresholdPx) return;
    if (!gesture.armed) {
      // touch moved before the long-press: not ours (and not a click)
      gesture.cancelled = true;
      window.clearTimeout(gesture.timer);
      return;
    }
    if (!isFreeState(companionStore.getState())) {
      gesture.cancelled = true; // e.g. chat is open: dragging is disabled
      return;
    }
    world.released = false;
    setTarget(e.clientX, e.clientY, gesture);
    if (companionStore.send("DRAG_START")) gesture.dragging = true;
    else gesture.cancelled = true;
  }, []);

  const finish = useCallback(
    (e: React.PointerEvent<HTMLElement>, cancelled: boolean) => {
      const gesture = g.current;
      if (!gesture || gesture.id !== e.pointerId) return;
      g.current = null;
      window.clearTimeout(gesture.timer);
      if (rig.alert === 0.6) rig.alert = 0;
      if (gesture.dragging) {
        if (!cancelled) setTarget(e.clientX, e.clientY, gesture);
        world.released = true; // the drive loop parks once it arrives
        onSnap?.();
        return;
      }
      if (cancelled || gesture.cancelled) return;
      companionStore.send("CLICK");
    },
    [onSnap],
  );

  const onPointerUp = useCallback((e: React.PointerEvent<HTMLElement>) => finish(e, false), [finish]);
  const onPointerCancel = useCallback((e: React.PointerEvent<HTMLElement>) => finish(e, true), [finish]);

  /** Keyboard-accessible move: drives the companion by a fixed step. */
  const nudge = useCallback(
    (dx: number, dy: number) => {
      if (!isFreeState(companionStore.getState())) return;
      const p = clampToViewport({ x: world.x + dx, y: world.y + dy });
      if (p.x === world.x && p.y === world.y) return;
      world.tx = p.x;
      world.ty = p.y;
      world.released = true;
      companionStore.send("DRAG_START");
      onSnap?.();
    },
    [onSnap],
  );

  const onDoubleClick = useCallback(() => {
    const s = companionStore.getState();
    if (s === "chat_open") flourish();
  }, []);

  useEffect(
    () => () => {
      if (g.current) window.clearTimeout(g.current.timer);
      g.current = null;
    },
    [],
  );

  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onDoubleClick, nudge };
}
