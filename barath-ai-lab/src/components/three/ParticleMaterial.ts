import * as THREE from "three";
import { MAX_CLUSTERS, type ClusterDef } from "@/data/clusters";
import vertexShader from "./shaders/particle.vert";
import fragmentShader from "./shaders/particle.frag";

/** One shared material drives both the ambient field and the clusters. */
export function createParticleMaterial(defs: ClusterDef[]) {
  const centers = Array.from({ length: MAX_CLUSTERS }, (_, i) =>
    new THREE.Vector3(...(defs[i]?.center ?? [0, 0, 0])),
  );
  const axes = Array.from({ length: MAX_CLUSTERS }, (_, i) =>
    new THREE.Vector3(...(defs[i]?.axis ?? [0, 0, 1])).normalize(),
  );

  return new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 1 },
      uReveal: { value: 0 },
      uPx: { value: 1 },
      uCamDist: { value: 4.75 },
      uGroupScale: { value: 1 },
      uAspect: { value: 1 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uPointerActive: { value: 0 },
      uHover: { value: 0 },
      uActive: { value: -1 },
      uHoverCluster: { value: -1 },
      uCenters: { value: centers },
      uAxes: { value: axes },
      // Particle palette — neon blue and neon red (linear RGB, 0..1).
      uColorA: { value: new THREE.Color(0.05, 0.48, 1.0) },
      uColorB: { value: new THREE.Color(1.0, 0.07, 0.2) },
    },
  });
}
