"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import * as THREE from "three";
import { clusters } from "@/data/clusters";
import { sceneState } from "@/lib/scene-state";
import { getQualityTier } from "@/lib/device";
import { createParticleMaterial } from "./ParticleMaterial";
import { ParticleField } from "./ParticleField";
import { ParticleClusters } from "./ParticleClusters";
import { ParticleInteractions } from "./ParticleInteractions";

const CAMERA_Z = 4.75;
const FOV = 35;

type SceneProps = {
  eventSource: RefObject<HTMLElement | null>;
  reducedMotion: boolean;
  fieldCount: number;
  clusterDensity: number;
};

function Scene({ eventSource, reducedMotion, fieldCount, clusterDensity }: SceneProps) {
  const group = useRef<THREE.Group>(null);
  const material = useMemo(() => createParticleMaterial(clusters), []);
  const [active, setActive] = useState<number | null>(null);
  const smooth = useRef({ x: 0, y: 0, hover: 0, pointer: 0 });
  const size = useThree((s) => s.size);
  const viewport = useThree((s) => s.viewport);
  const gl = useThree((s) => s.gl);

  useEffect(() => () => material.dispose(), [material]);

  // labels dismiss themselves after a while
  useEffect(() => {
    if (active === null) return;
    const id = window.setTimeout(() => setActive(null), 9000);
    return () => window.clearTimeout(id);
  }, [active]);

  const onSelect = useCallback((i: number | null) => setActive(i), []);
  const onDismiss = useCallback(() => setActive(null), []);

  useFrame((_, rawDt) => {
    const g = group.current;
    if (!g) return;
    const dt = Math.min(rawDt, 0.05);
    const s = sceneState;
    const u = material.uniforms;
    const sm = smooth.current;
    const portrait = size.width / size.height < 0.85;

    // inertial smoothing
    const kPos = 1 - Math.exp(-dt * 2.6);
    const px = reducedMotion ? 0 : s.pointer.inside ? s.pointer.x : 0;
    const py = reducedMotion ? 0 : s.pointer.inside ? s.pointer.y : 0;
    sm.x += (px - sm.x) * kPos;
    sm.y += (py - sm.y) * kPos;
    sm.hover += ((s.pointer.overSphere ? 1 : 0) - sm.hover) * (1 - Math.exp(-dt * 3.5));
    sm.pointer += ((s.pointer.inside && !reducedMotion ? 1 : 0) - sm.pointer) * (1 - Math.exp(-dt * 4));

    // time: scaled by the header slider, slightly faster while hovered
    if (!reducedMotion) u.uTime.value += dt * s.intensity * (1 + 0.5 * sm.hover);

    // rotation: drag momentum decays back into slow autonomous spin
    if (!s.drag.active) {
      const damp = Math.pow(0.93, dt * 60);
      s.rot.y += s.vel.y;
      s.rot.x += s.vel.x;
      s.vel.x *= damp;
      s.vel.y *= damp;
      if (!reducedMotion) s.rot.y += dt * 0.04 * s.intensity;
      s.rot.x += (0.12 - s.rot.x) * (1 - Math.exp(-dt * 0.45));
      s.rot.x = Math.max(-1.1, Math.min(1.1, s.rot.x));
    }

    // fit the sphere to the frame: ~67% of its height, capped by width
    const scale = Math.min(viewport.height * 0.335, viewport.width * 0.42);
    const yOff = portrait ? viewport.height * 0.125 : -viewport.height * 0.017;
    g.scale.setScalar(scale);
    g.rotation.set(s.rot.x - sm.y * 0.1, s.rot.y + sm.x * 0.16, 0);
    g.position.set(sm.x * 0.06, yOff + sm.y * 0.04, 0);

    // sphere footprint in frame pixels, for hit-testing in the DOM layer
    const pxPerUnit = size.height / viewport.height;
    s.sphere.x = size.width / 2 + g.position.x * pxPerUnit;
    s.sphere.y = size.height / 2 - g.position.y * pxPerUnit;
    s.sphere.r = scale * pxPerUnit;

    u.uIntensity.value = s.intensity;
    u.uReveal.value = reducedMotion ? 1 : s.reveal;
    u.uPx.value = gl.getPixelRatio() * Math.max(0.85, Math.min(1.25, s.sphere.r / 250));
    u.uGroupScale.value = scale;
    u.uAspect.value = size.width / size.height;
    u.uPointer.value.set(s.pointer.x, s.pointer.y);
    u.uPointerActive.value = sm.pointer;
    u.uHover.value = sm.hover;
    u.uHoverCluster.value = s.hoverCluster;
    u.uActive.value = active ?? -1;
  });

  return (
    <>
      <group ref={group}>
        <ParticleField count={fieldCount} material={material} />
        <ParticleClusters density={clusterDensity} material={material} active={active} onDismiss={onDismiss} />
      </group>
      <ParticleInteractions eventSource={eventSource} groupRef={group} onSelect={onSelect} />
    </>
  );
}

type Props = {
  eventSource: RefObject<HTMLElement | null>;
  /** false pauses the render loop (hero off-screen or tab hidden). */
  running: boolean;
  reducedMotion: boolean;
  onReady?: () => void;
};

export default function ParticleUniverse({ eventSource, running, reducedMotion, onReady }: Props) {
  const tier = useMemo(() => getQualityTier(), []);
  const [dpr, setDpr] = useState(() => Math.min(window.devicePixelRatio || 1, tier.maxDpr));

  return (
    <Canvas
      className="particle-canvas"
      dpr={dpr}
      frameloop={running ? "always" : "never"}
      camera={{ fov: FOV, position: [0, 0, CAMERA_Z], near: 0.1, far: 30 }}
      gl={{ antialias: false, alpha: false, powerPreference: "high-performance", stencil: false, depth: false }}
      onCreated={({ gl }) => {
        gl.setClearColor("#000000", 1);
        onReady?.();
      }}
      aria-hidden
    >
      <PerformanceMonitor onDecline={() => setDpr(1)} />
      <Scene
        eventSource={eventSource}
        reducedMotion={reducedMotion}
        fieldCount={tier.field}
        clusterDensity={tier.clusterDensity}
      />
      {tier.bloom && (
        <EffectComposer multisampling={0} enableNormalPass={false}>
          <Bloom mipmapBlur intensity={0.38} luminanceThreshold={0.6} luminanceSmoothing={0.35} radius={0.62} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
