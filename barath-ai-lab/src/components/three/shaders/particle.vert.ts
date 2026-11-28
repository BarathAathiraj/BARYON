/**
 * Particle vertex shader.
 * All motion happens here on the GPU — positions are never rewritten on
 * the CPU. Exported as a string so it works with any bundler config.
 */
const vertexShader = /* glsl */ `
#define MAX_CLUSTERS 8

uniform float uTime;
uniform float uIntensity;
uniform float uReveal;
uniform float uPx;
uniform float uCamDist;
uniform float uGroupScale;
uniform float uAspect;
uniform vec2  uPointer;
uniform float uPointerActive;
uniform float uHover;
uniform float uActive;
uniform float uHoverCluster;
uniform vec3  uCenters[MAX_CLUSTERS];
uniform vec3  uAxes[MAX_CLUSTERS];
uniform vec3  uColorA; // neon blue
uniform vec3  uColorB; // neon red

attribute vec4 aSeed; // rand, phase, speed, cluster influence
attribute vec4 aMeta; // size, brightness, cluster index, kind

varying float vAlpha;
varying float vKind;
varying vec3  vColor;

// Divergence-free trigonometric flow: each component ignores its own
// axis, so the field swirls like curl noise at a fraction of the cost.
vec3 flow(vec3 p, float t) {
  return vec3(
    sin(p.y * 1.7 + t) + cos(p.z * 2.3 - t * 0.7),
    sin(p.z * 1.9 + t * 1.1) + cos(p.x * 2.1 + t * 0.5),
    sin(p.x * 1.6 + t * 0.9) + cos(p.y * 2.5 - t * 0.6)
  );
}

vec3 rotateAxis(vec3 p, vec3 a, float ang) {
  float c = cos(ang);
  float s = sin(ang);
  return p * c + cross(a, p) * s + a * dot(a, p) * (1.0 - c);
}

void main() {
  float t = uTime;
  float amp = 0.75 + 0.25 * uIntensity;
  vec3 p = position;
  float cl = aMeta.z;
  float pulse = 1.0;

  if (cl > -0.5) {
    // cluster particles orbit their own centre on a local axis
    int ci = int(cl + 0.5);
    vec3 c = uCenters[ci];
    vec3 ax = uAxes[ci];
    vec3 local = p - c;
    float dir = mod(cl, 2.0) < 0.5 ? 1.0 : -1.0;
    float ang = t * (0.035 + 0.07 * aSeed.z) * aSeed.w * dir;
    local = rotateAxis(local, ax, ang);
    float breathe = 1.0 + 0.07 * sin(t * 0.45 + cl * 1.7 + aSeed.y * 0.35);
    p = c + local * breathe;
    p += flow(p * 2.6 + cl, t * 0.22) * 0.006 * amp;
    pulse = 0.82 + 0.26 * sin(t * 0.55 + cl * 2.1);
  } else {
    // ambient field: differential swirl + two octaves of flow
    float r = length(p);
    float swirl = 0.16 * sin(t * 0.06 + r * 2.6) * (1.0 - r * 0.5);
    p = rotateAxis(p, vec3(0.0, 1.0, 0.0), swirl);
    p += flow(p * 1.5, t * 0.14) * 0.034 * amp * (0.45 + aSeed.z);
    p += flow(p * 4.1 + 3.1, t * 0.27) * 0.009 * amp;
  }

  // opening reveal: brighten from darkness with a small convergence
  float rv = smoothstep(aSeed.x * 0.55, aSeed.x * 0.55 + 0.45, uReveal);
  p *= mix(1.06 + 0.16 * aSeed.z, 1.0, rv);

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vec4 clip = projectionMatrix * mv;

  // screen-space pointer distortion
  vec2 ndc = clip.xy / clip.w;
  vec2 d = ndc - uPointer;
  d.x *= uAspect;
  float dist = length(d);
  float infl = exp(-dist * dist / 0.03) * uPointerActive;
  vec2 push = normalize(d + vec2(1e-5)) * infl * 0.032 * (0.4 + aSeed.x);
  push.x /= uAspect;
  clip.xy += push * clip.w;

  // depth cue: far side of the sphere is dimmer
  float centerZ = (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).z;
  float rel = (mv.z - centerZ) / max(uGroupScale, 0.001);
  float depthFade = mix(0.3, 1.0, smoothstep(-1.0, 0.9, rel));

  float twinkle = 0.78 + 0.22 * sin(t * (0.5 + aSeed.z * 1.3) + aSeed.y);
  float bright = aMeta.y * twinkle * depthFade * pulse * rv;
  bright *= 1.0 + infl * 0.7 * uHover;
  if (cl > -0.5) {
    bright *= 1.0 + 0.28 * (1.0 - step(0.5, abs(cl - uHoverCluster)));
    bright *= 1.0 + 0.45 * (1.0 - step(0.5, abs(cl - uActive)));
  }

  float size = aMeta.x * uPx * (uCamDist / -mv.z);
  size *= mix(0.6, 1.0, rv);
  // sub-pixel points fade instead of shrinking
  vAlpha = bright * min(size, 1.0);
  vKind = aMeta.w;

  // colour: clusters alternate red / blue; the field is mostly blue with
  // a scattering of red. The brightest dots burn toward white, like neon.
  vec3 base;
  if (cl > -0.5) base = mod(cl, 2.0) < 0.5 ? uColorB : uColorA;
  else base = aSeed.x > 0.84 ? uColorB : uColorA;
  float hot = aMeta.w > 0.5 ? 0.0 : smoothstep(0.55, 1.0, aMeta.y) * 0.4;
  vColor = mix(base, vec3(1.0), hot);
  // saturated colour reads darker than white: lift it slightly
  vAlpha *= 1.3;

  gl_PointSize = max(size, 1.0);
  gl_Position = clip;
}
`;

export default vertexShader;
