"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { assetConfig } from "../config/assetConfig";
import { rig, world } from "../state/companionStore";

const PX_PER_UNIT = 68;

/**
 * Renders a GLB vehicle. Travel, heading, suspension, wheel spin and
 * headlight intensity are procedural, driven by the same channels as the
 * prototype; the GLB only needs recognisable node names (see assetConfig).
 *
 * NOTE: not yet exercised with a real asset — expect to tune `assetConfig`.
 */
export function GltfVehicle({ url }: { url: string }) {
  const cfg = assetConfig.vehicle;
  const { scene } = useGLTF(url);
  const group = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const spin = useRef(0);

  const parts = useMemo(() => {
    const box = new THREE.Box3().setFromObject(scene);
    const size = box.getSize(new THREE.Vector3());
    const centre = box.getCenter(new THREE.Vector3());
    const scale = size.x > 0 ? cfg.length / size.x : 1;
    const match = (name: string, keys: string[]) => keys.some((k) => name.toLowerCase().includes(k.toLowerCase()));
    const wheels: THREE.Object3D[] = [];
    const lamps: THREE.MeshStandardMaterial[] = [];
    let seat: THREE.Object3D | null = null;
    scene.traverse((o) => {
      if (match(o.name, cfg.nodes.wheels) && !wheels.some((w) => w.children.includes(o) || o.parent === w)) wheels.push(o);
      if (match(o.name, cfg.nodes.headlights)) {
        const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
        if (m && "emissive" in m) {
          const own = m.clone(); // don't light up every mesh sharing the material
          (o as THREE.Mesh).material = own;
          own.emissive = new THREE.Color("#ffffff");
          lamps.push(own);
        }
      }
      if (!seat && match(o.name, [cfg.nodes.seat])) seat = o;
    });
    return {
      scale,
      offset: new THREE.Vector3(-centre.x * scale, -box.min.y * scale, -centre.z * scale),
      wheels,
      lamps,
      seat: seat as THREE.Object3D | null,
    };
  }, [scene, cfg]);

  // publish the driver's seat so the character sits where the model says
  useEffect(() => {
    if (!parts.seat) return;
    scene.updateWorldMatrix(true, true);
    const p = parts.seat.getWorldPosition(new THREE.Vector3()).multiplyScalar(parts.scale).add(parts.offset);
    const previous = { ...world.seat };
    world.seat = { x: p.x, y: p.y, z: p.z };
    return () => {
      world.seat = previous;
    };
  }, [parts, scene]);
  useEffect(() => () => parts.lamps.forEach((m) => m.dispose()), [parts]);

  useFrame((_, rawDt) => {
    const g = group.current;
    if (!g) return;
    const dt = Math.min(rawDt, 1 / 30);
    const s = rig;
    g.visible = s.vehicle > 0.01;
    if (!g.visible) return;
    const h = world.heading;
    g.rotation.y = h + cfg.yawOffset;
    g.scale.setScalar(Math.max(0.001, s.vehicle));
    g.position.set(Math.cos(h) * s.driveOff, 0, -Math.sin(h) * s.driveOff);

    const speed = world.speed + (s.driveOff > 0.05 && s.driveOff < 1.69 ? 260 : 0);
    if (body.current) {
      body.current.position.y = s.susp - Math.min(0.025, speed / 12000);
      body.current.rotation.z = Math.min(0.05, speed / 9000);
    }
    spin.current = ((speed / PX_PER_UNIT) * dt) / cfg.wheelRadius;
    for (const w of parts.wheels) w.rotation[cfg.wheelAxis] -= spin.current;
    for (const m of parts.lamps) m.emissiveIntensity = s.lights * 3;
  });

  return (
    <group ref={group} visible={false}>
      <group ref={body}>
        <group scale={parts.scale} position={parts.offset}>
          <primitive object={scene} />
        </group>
      </group>
    </group>
  );
}
