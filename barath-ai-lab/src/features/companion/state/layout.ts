/**
 * Pure screen-space geometry for the companion. No imports, no DOM —
 * so it can be unit-tested directly.
 */
export type Point = { x: number; y: number };
export type Viewport = { w: number; h: number };

export type Bounds = { minX: number; maxX: number; minY: number; maxY: number };

/** Safe area for the companion's anchor (the point on the ground under it). */
export function companionBounds(vp: Viewport, scale: number): Bounds {
  const halfW = 62 * scale;
  const height = 150 * scale;
  return {
    minX: Math.min(halfW + 6, vp.w / 2),
    maxX: Math.max(vp.w - halfW - 6, vp.w / 2),
    minY: Math.min(height + 8, vp.h / 2),
    maxY: Math.max(vp.h - 12, vp.h / 2),
  };
}

export function clampPoint(p: Point, b: Bounds): Point {
  return {
    x: Math.min(b.maxX, Math.max(b.minX, p.x)),
    y: Math.min(b.maxY, Math.max(b.minY, p.y)),
  };
}

export function defaultPosition(vp: Viewport, scale: number): Point {
  return clampPoint({ x: vp.w - 96 * scale - 8, y: vp.h - 26 }, companionBounds(vp, scale));
}

export type ChatLayout = {
  mode: "panel" | "sheet";
  /** Which side of the companion the panel sits on. */
  side: "left" | "right";
  left: number;
  bottom: number;
  width: number;
  height: number;
  /** Where the companion stands while the chat is open (sheet mode only). */
  anchor: Point | null;
};

const PANEL_W = 384;
const PANEL_H = 560;
const GAP = 58;
const EDGE = 12;

/**
 * Places the chat next to the companion without ever leaving the viewport.
 * Narrow screens get a bottom sheet and the companion steps onto its edge.
 */
export function computeChatLayout(pos: Point, vp: Viewport, scale: number, keyboardInset = 0): ChatLayout {
  if (vp.w < 680) {
    const height = Math.max(260, Math.min(PANEL_H, Math.round((vp.h - keyboardInset) * 0.74)));
    const sheetTop = vp.h - keyboardInset - height;
    return {
      mode: "sheet",
      side: "left",
      left: 0,
      bottom: keyboardInset,
      width: vp.w,
      height,
      anchor: { x: vp.w - 58 * scale - 4, y: Math.max(150 * scale + 4, sheetTop + 16) },
    };
  }
  const width = Math.min(PANEL_W, vp.w - EDGE * 2);
  const height = Math.min(PANEL_H, vp.h - EDGE * 2);
  const side: "left" | "right" = pos.x > vp.w / 2 ? "left" : "right";
  const wanted = side === "left" ? pos.x - GAP - width : pos.x + GAP;
  const left = Math.min(vp.w - width - EDGE, Math.max(EDGE, wanted));
  // bottom edge level with the companion's feet, pulled back inside if needed
  const bottom = Math.min(vp.h - height - EDGE, Math.max(EDGE, vp.h - pos.y - 6));
  return { mode: "panel", side, left, bottom, width, height, anchor: null };
}
