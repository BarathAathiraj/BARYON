/** Capability checks. Kept free of three.js so they stay in the main bundle. */

export function isWebGLAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGL2RenderingContext && canvas.getContext("webgl2"),
    ) || Boolean(canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Pick particle budgets from coarse device hints. */
export function getQualityTier() {
  const w = window.innerWidth;
  const cores = navigator.hardwareConcurrency || 4;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  if (w < 768 || (coarse && cores <= 6)) return { field: 11000, clusterDensity: 0.55, bloom: false, maxDpr: 1.5 };
  if (cores <= 4) return { field: 17000, clusterDensity: 0.8, bloom: true, maxDpr: 1.5 };
  return { field: 28000, clusterDensity: 1, bloom: true, maxDpr: 1.75 };
}
