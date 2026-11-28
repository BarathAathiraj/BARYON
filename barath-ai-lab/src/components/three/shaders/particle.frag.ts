/**
 * Particle fragment shader — round, soft-edged sprites.
 * kind 0: crisp dot with a soft rim. kind 1: wide gaussian halo.
 */
const fragmentShader = /* glsl */ `
precision highp float;

varying float vAlpha;
varying float vKind;
varying vec3 vColor;

void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);
  if (d > 0.5) discard;

  float a;
  if (vKind > 0.5) {
    a = exp(-d * d * 22.0) - 0.0041;
  } else {
    a = smoothstep(0.5, 0.14, d);
  }
  gl_FragColor = vec4(vColor, max(a, 0.0) * vAlpha);
}
`;

export default fragmentShader;
