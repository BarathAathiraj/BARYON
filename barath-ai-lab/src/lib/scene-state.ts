/**
 * Mutable, frame-rate state shared between the DOM UI and the WebGL scene.
 * Kept outside React on purpose: these values change every frame and must
 * not trigger re-renders.
 */
export const sceneState = {
  /** 1 = calm default, up to 3 = most active. Driven by the header slider. */
  intensity: 1,
  /** 0 → 1 opening reveal, tweened by the hero timeline. */
  reveal: 0,
  pointer: { x: 0, y: 0, inside: false, overSphere: false },
  drag: { active: false },
  rot: { x: 0.12, y: 0 },
  vel: { x: 0, y: 0 },
  /** Sphere centre / radius in px, relative to the hero frame. */
  sphere: { x: 0, y: 0, r: 0 },
  hoverCluster: -1,
};

export const INTENSITY_MIN = 1;
export const INTENSITY_MAX = 3;
