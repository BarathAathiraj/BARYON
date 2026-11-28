"use client";

import { useEffect, useMemo } from "react";
import type * as THREE from "three";
import { Html } from "@react-three/drei";
import { clusters } from "@/data/clusters";
import { buildClusterData, makeParticleGeometry } from "@/lib/three-utils";
import { scrollToId } from "@/lib/scroll";

type Props = {
  density: number;
  material: THREE.ShaderMaterial;
  active: number | null;
  onDismiss: () => void;
};

/** Luminous clusters plus the floating technical label of the selected one. */
export function ParticleClusters({ density, material, active, onDismiss }: Props) {
  const geometry = useMemo(() => makeParticleGeometry(buildClusterData(clusters, density)), [density]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  const def = active !== null ? clusters[active] : null;

  return (
    <>
      <points geometry={geometry} material={material} frustumCulled={false} />
      {def?.label && def.target && (
        <Html key={def.id} position={def.center} zIndexRange={[20, 10]} style={{ pointerEvents: "none" }}>
          <div className="cluster-label">
            <span className="cluster-label__dot" aria-hidden />
            <svg className="cluster-label__line" width="64" height="40" viewBox="0 0 64 40" aria-hidden>
              <path d="M0 40 L28 0.5 H64" fill="none" stroke="currentColor" strokeWidth="1" />
            </svg>
            <button
              type="button"
              className="cluster-label__btn"
              onClick={() => {
                scrollToId(def.target!);
                onDismiss();
              }}
            >
              <span className="cluster-label__idx">{String((active ?? 0) + 1).padStart(2, "0")}</span>
              {def.label}
              <span aria-hidden> ↗</span>
            </button>
          </div>
        </Html>
      )}
    </>
  );
}
