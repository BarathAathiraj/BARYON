"use client";

import { useEffect, useMemo } from "react";
import type * as THREE from "three";
import { buildFieldData, makeParticleGeometry } from "@/lib/three-utils";

/** The ambient point cloud — thousands of faint particles shaping the sphere. */
export function ParticleField({ count, material }: { count: number; material: THREE.ShaderMaterial }) {
  const geometry = useMemo(() => makeParticleGeometry(buildFieldData(count)), [count]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <points geometry={geometry} material={material} frustumCulled={false} />;
}
