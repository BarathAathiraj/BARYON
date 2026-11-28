import * as THREE from "three";
import type { ClusterDef } from "@/data/clusters";
import { mulberry32 } from "./random";

/* ------------------------------------------------------------------ */
/* Deterministic randomness + noise (CPU, run once at build of geometry) */
/* ------------------------------------------------------------------ */

function hash3(x: number, y: number, z: number) {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const fade = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Trilinear value noise, 0..1 */
export function noise3(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const u = fade(x - xi), v = fade(y - yi), w = fade(z - zi);
  const c = (dx: number, dy: number, dz: number) => hash3(xi + dx, yi + dy, zi + dz);
  return lerp(
    lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v),
    lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v),
    w,
  );
}

/** Multi-scale noise, 0..1 */
export function fbm(x: number, y: number, z: number, octaves = 4) {
  let amp = 0.5, sum = 0, norm = 0, f = 1;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise3(x * f, y * f, z * f);
    norm += amp;
    amp *= 0.5;
    f *= 2.03;
  }
  return sum / norm;
}

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/* ------------------------------------------------------------------ */
/* Particle buffers                                                     */
/* ------------------------------------------------------------------ */

export type ParticleData = {
  count: number;
  positions: Float32Array;
  /** rand, phase, speed, cluster influence */
  seeds: Float32Array;
  /** size(px), brightness, cluster index (-1 = field), kind (0 dot, 1 halo) */
  meta: Float32Array;
};

class Builder {
  positions: number[] = [];
  seeds: number[] = [];
  meta: number[] = [];
  constructor(private rnd: () => number) {}
  push(x: number, y: number, z: number, size: number, bright: number, cluster: number, kind = 0, influence = 1) {
    this.positions.push(x, y, z);
    this.seeds.push(this.rnd(), this.rnd() * Math.PI * 2, this.rnd(), influence);
    this.meta.push(size, bright, cluster, kind);
  }
  build(): ParticleData {
    return {
      count: this.positions.length / 3,
      positions: new Float32Array(this.positions),
      seeds: new Float32Array(this.seeds),
      meta: new Float32Array(this.meta),
    };
  }
}

function gauss(rnd: () => number) {
  // Box–Muller
  const u = Math.max(rnd(), 1e-6), v = rnd();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/**
 * The ambient field: points on and inside a sphere, with a noise-shaped
 * silhouette, density masks (voids) and a few flowing arcs.
 */
export function buildFieldData(count: number, seed = 7): ParticleData {
  const rnd = mulberry32(seed);
  const b = new Builder(rnd);
  let guard = 0;
  while (b.positions.length / 3 < count && guard++ < count * 12) {
    // uniform direction
    const z = rnd() * 2 - 1;
    const a = rnd() * Math.PI * 2;
    const s = Math.sqrt(1 - z * z);
    const dx = s * Math.cos(a), dy = s * Math.sin(a), dz = z;

    // shell-heavy radial distribution: gives the soft limb of the reference
    const pick = rnd();
    let r: number;
    if (pick < 0.46) r = 0.9 + 0.1 * Math.pow(rnd(), 0.7);
    else if (pick < 0.62) r = 0.72 + 0.2 * rnd();
    else r = Math.cbrt(rnd()) * 0.92;

    // irregular, organic silhouette
    const sil = fbm(dx * 1.5 + 3.1, dy * 1.5 - 1.7, dz * 1.5 + 0.4, 3);
    r *= 0.93 + 0.12 * sil;
    // frayed outer edge
    if (rnd() < 0.05) r *= 1.0 + 0.07 * rnd();

    const x = dx * r, y = dy * r, zz = dz * r;

    // density mask → darker regions and voids
    const d1 = fbm(x * 2.1 + 9.2, y * 2.1 + 4.4, zz * 2.1 - 2.3, 4);
    const d2 = noise3(x * 5.5 - 3.0, y * 5.5 + 8.0, zz * 5.5 + 1.0);
    const keep = 0.16 + 0.84 * smoothstep(0.36, 0.6, d1 * 0.8 + d2 * 0.2);
    if (rnd() > keep) continue;

    // brightness: most are faint, a few are moderate, very few are bright
    const t = rnd();
    let bright = 0.14 + 0.34 * Math.pow(rnd(), 2.0);
    let size = 0.9 + rnd() * 0.9;
    if (t > 0.86) { bright = 0.5 + 0.3 * rnd(); size = 1.5 + rnd() * 0.9; }
    if (t > 0.985) { bright = 0.8 + 0.2 * rnd(); size = 2.2 + rnd() * 1.1; }
    // dense regions read slightly brighter
    bright *= 0.75 + 0.5 * smoothstep(0.45, 0.7, d1);

    b.push(x, y, zz, size, bright, -1, 0, 0);
  }

  // long faint arcs that follow the sphere — "flowing formations"
  const arcs = Math.max(4, Math.round(count / 3500));
  for (let i = 0; i < arcs; i++) {
    const axis = new THREE.Vector3(gauss(rnd), gauss(rnd), gauss(rnd)).normalize();
    const start = new THREE.Vector3(gauss(rnd), gauss(rnd), gauss(rnd)).normalize();
    const radius = 0.55 + rnd() * 0.42;
    const span = 0.5 + rnd() * 1.1;
    const n = Math.round(count * 0.012);
    for (let j = 0; j < n; j++) {
      const tt = rnd();
      const p = start.clone().applyAxisAngle(axis, tt * span).multiplyScalar(radius);
      const w = 0.012 + 0.03 * rnd();
      p.x += gauss(rnd) * w; p.y += gauss(rnd) * w; p.z += gauss(rnd) * w;
      const edge = Math.sin(tt * Math.PI);
      b.push(p.x, p.y, p.z, 1.0 + rnd() * 0.9, (0.22 + 0.4 * rnd()) * (0.4 + 0.6 * edge), -1, 0, 0);
    }
  }
  return b.build();
}

function basis(axis: THREE.Vector3) {
  const u = new THREE.Vector3(1, 0, 0);
  if (Math.abs(axis.x) > 0.9) u.set(0, 1, 0);
  u.cross(axis).normalize();
  const v = axis.clone().cross(u).normalize();
  return { u, v };
}

function bezier(p0: THREE.Vector3, p1: THREE.Vector3, p2: THREE.Vector3, t: number, out: THREE.Vector3) {
  const k = 1 - t;
  return out.set(
    k * k * p0.x + 2 * k * t * p1.x + t * t * p2.x,
    k * k * p0.y + 2 * k * t * p1.y + t * t * p2.y,
    k * k * p0.z + 2 * k * t * p1.z + t * t * p2.z,
  );
}

/**
 * Luminous clusters: tight rings, curved filaments and wisps, each with a
 * soft halo. `density` scales particle counts for weaker devices.
 */
export function buildClusterData(defs: ClusterDef[], density = 1): ParticleData {
  const all = new Builder(mulberry32(101));
  const tmp = new THREE.Vector3();

  defs.forEach((def, ci) => {
    const rnd = mulberry32(def.seed * 9973);
    const b = new Builder(rnd);
    const c = new THREE.Vector3(...def.center);
    const axis = new THREE.Vector3(...def.axis).normalize();
    const { u, v } = basis(axis);
    const n = Math.round(def.count * density);
    const R = def.radius;
    const labelled = Boolean(def.label);
    const gain = labelled ? 0.72 : 0.45;

    const local = (a: number, bb: number, d: number) =>
      tmp.copy(c).addScaledVector(u, a).addScaledVector(v, bb).addScaledVector(axis, d).clone();

    const strand = (count: number, spread: number, thick: number, bright: number) => {
      const ang = rnd() * Math.PI * 2;
      const len = spread * (0.6 + 0.6 * rnd());
      const p0 = local(Math.cos(ang) * len, Math.sin(ang) * len, gauss(rnd) * spread * 0.25);
      const p2 = local(-Math.cos(ang + gauss(rnd) * 0.5) * len, -Math.sin(ang + gauss(rnd) * 0.5) * len, gauss(rnd) * spread * 0.25);
      const bend = (rnd() - 0.5) * 2.2 * spread;
      const p1 = local(-Math.sin(ang) * bend, Math.cos(ang) * bend, gauss(rnd) * spread * 0.3);
      const pt = new THREE.Vector3();
      const knots = [rnd(), rnd(), rnd()];
      for (let i = 0; i < count; i++) {
        // bunch particles around a few knots along the strand
        let t = rnd();
        if (rnd() < 0.55) t = Math.min(1, Math.max(0, knots[(rnd() * 3) | 0] + gauss(rnd) * 0.09));
        bezier(p0, p1, p2, t, pt);
        const w = thick * (0.35 + rnd());
        pt.x += gauss(rnd) * w; pt.y += gauss(rnd) * w; pt.z += gauss(rnd) * w;
        const taper = 0.35 + 0.65 * Math.sin(t * Math.PI);
        b.push(pt.x, pt.y, pt.z, 1.0 + rnd() * 1.3, (0.22 + 0.55 * rnd()) * taper * bright, ci, 0, 0.4 + 0.6 * rnd());
      }
      return { p0, p1, p2 };
    };

    if (def.shape === "ring") {
      const ringN = Math.round(n * 0.6);
      const phase = rnd() * Math.PI * 2;
      for (let i = 0; i < ringN; i++) {
        let th = rnd() * Math.PI * 2;
        // uneven density around the ring
        if (rnd() < 0.5) th = phase + gauss(rnd) * 0.9;
        const rr = R * (1 + gauss(rnd) * 0.09);
        const p = local(Math.cos(th) * rr, Math.sin(th) * rr * 0.82, gauss(rnd) * R * 0.12);
        b.push(p.x, p.y, p.z, 1.0 + rnd() * 1.2, (0.5 + 0.5 * rnd()) * gain, ci, 0, 1);
      }
      // tail leaving the ring
      const tailN = Math.round(n * 0.22);
      const ta = rnd() * Math.PI * 2;
      for (let i = 0; i < tailN; i++) {
        const t = Math.pow(rnd(), 0.8);
        const rr = R * (1 + t * 2.6);
        const th = ta + t * 0.9;
        const p = local(Math.cos(th) * rr, Math.sin(th) * rr, gauss(rnd) * R * 0.2);
        const w = R * 0.1 * (0.5 + t);
        p.x += gauss(rnd) * w; p.y += gauss(rnd) * w;
        b.push(p.x, p.y, p.z, 0.9 + rnd(), (0.25 + 0.5 * rnd()) * (1 - t * 0.7) * gain, ci, 0, 0.7);
      }
      // loose dust
      for (let i = 0; i < n - ringN - tailN; i++) {
        const p = local(gauss(rnd) * R * 1.7, gauss(rnd) * R * 1.7, gauss(rnd) * R);
        b.push(p.x, p.y, p.z, 0.9 + rnd() * 0.7, 0.14 + 0.25 * rnd(), ci, 0, 0.5);
      }
      b.push(c.x, c.y, c.z, 46, 0.12 * gain, ci, 1, 0);
      b.push(c.x, c.y, c.z, 120, 0.05 * gain, ci, 1, 0);
    } else {
      const strands = def.shape === "filament" ? 3 : 5;
      const main = def.shape === "filament" ? 0.5 : 0.24;
      const pt = new THREE.Vector3();
      for (let s = 0; s < strands; s++) {
        const share = s === 0 ? main : (0.86 - main) / (strands - 1);
        const k = strand(Math.round(n * share), R * (s === 0 ? 1 : 0.75), R * (def.shape === "filament" ? 0.045 : 0.06), (s === 0 ? 1 : 0.7) * gain);
        if (s < 2) {
          bezier(k.p0, k.p1, k.p2, 0.35 + rnd() * 0.3, pt);
          b.push(pt.x, pt.y, pt.z, 60 + rnd() * 30, 0.085 * gain, ci, 1, 0);
        }
      }
      for (let i = 0; i < Math.round(n * 0.14); i++) {
        const p = local(gauss(rnd) * R * 0.8, gauss(rnd) * R * 0.8, gauss(rnd) * R * 0.5);
        b.push(p.x, p.y, p.z, 0.9 + rnd() * 0.7, 0.12 + 0.25 * rnd(), ci, 0, 0.4);
      }
      b.push(c.x, c.y, c.z, 150, 0.035 * gain, ci, 1, 0);
    }

    all.positions.push(...b.positions);
    all.seeds.push(...b.seeds);
    all.meta.push(...b.meta);
  });

  return all.build();
}

export function makeParticleGeometry(data: ParticleData) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(data.positions, 3));
  g.setAttribute("aSeed", new THREE.BufferAttribute(data.seeds, 4));
  g.setAttribute("aMeta", new THREE.BufferAttribute(data.meta, 4));
  // particles are displaced on the GPU; a generous static bound avoids culling
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2);
  return g;
}
