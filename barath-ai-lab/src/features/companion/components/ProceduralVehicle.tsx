"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { rig, world } from "../state/companionStore";

/**
 * PROTOTYPE VEHICLE — an original miniature "night rover", procedural.
 * Low wedge body, open cockpit, swept rear fins, wide rear wheels.
 * Forward is +X. Shown whenever no vehicle GLB is configured in
 * config/assetConfig.ts (or the configured file fails to load).
 */

const HALF_PI = Math.PI / 2;
const PX_PER_UNIT = 68; // stage pixels per world unit at the figure's depth
const PUFFS = 8;

function radialTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.45)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function ProceduralVehicle({ reduced, lowPower }: { reduced: boolean; lowPower: boolean }) {
  const group = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const wheels = useRef<(THREE.Group | null)[]>([]);
  const glows = useRef<(THREE.Sprite | null)[]>([]);
  const puffs = useRef<(THREE.Sprite | null)[]>([]);
  const trails = useRef<(THREE.Mesh | null)[]>([]);
  const lamp = useRef<THREE.MeshStandardMaterial>(null);
  const sim = useRef({ spin: 0, emit: 0, life: new Float32Array(PUFFS).fill(1), side: new Float32Array(PUFFS) });

  const res = useMemo(() => {
    // side profile, extruded across the width
    const s = new THREE.Shape();
    s.moveTo(-1.0, 0.15);
    s.lineTo(-1.02, 0.4);
    s.lineTo(-0.8, 0.5);
    s.lineTo(-0.16, 0.5);
    s.lineTo(0.12, 0.37);
    s.lineTo(0.78, 0.27);
    s.lineTo(1.04, 0.2);
    s.lineTo(1.04, 0.13);
    s.closePath();
    const hull = new THREE.ExtrudeGeometry(s, { depth: 0.7, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 });
    hull.translate(0, 0, -0.35);
    const tex = radialTexture();
    return {
      hull,
      tex,
      paint: new THREE.MeshStandardMaterial({ color: "#0d0f13", roughness: 0.3, metalness: 0.85 }),
      matte: new THREE.MeshStandardMaterial({ color: "#050506", roughness: 0.7, metalness: 0.2 }),
      rubber: new THREE.MeshStandardMaterial({ color: "#08080a", roughness: 0.85, metalness: 0.05 }),
      silver: new THREE.MeshStandardMaterial({ color: "#c7ccd4", roughness: 0.25, metalness: 0.92 }),
      glass: new THREE.MeshStandardMaterial({ color: "#9fb6c8", roughness: 0.1, metalness: 0.4, transparent: true, opacity: 0.28 }),
      tail: new THREE.MeshBasicMaterial({ color: "#ff2b4e", toneMapped: false }),
      glow: new THREE.SpriteMaterial({ map: tex, color: "#ffffff", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
      trail: new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
    };
  }, []);
  const puffMats = useMemo(
    () => Array.from({ length: PUFFS }, () => new THREE.SpriteMaterial({ map: res.tex, color: "#b9c2cc", transparent: true, opacity: 0, depthWrite: false })),
    [res.tex],
  );
  useEffect(
    () => () => {
      res.hull.dispose();
      res.tex.dispose();
      [res.paint, res.matte, res.rubber, res.silver, res.glass, res.tail, res.glow, res.trail, ...puffMats].forEach((m) => m.dispose());
    },
    [res, puffMats],
  );

  useFrame((_, rawDt) => {
    const g = group.current;
    if (!g) return;
    const dt = Math.min(rawDt, 1 / 30);
    const s = rig;
    const present = s.vehicle;
    g.visible = present > 0.01;
    if (!g.visible) return;

    const h = world.heading;
    g.rotation.y = h;
    g.scale.setScalar(Math.max(0.001, present));
    g.position.set(Math.cos(h) * s.driveOff, 0, -Math.sin(h) * s.driveOff);

    const speed = world.speed + (s.driveOff > 0.05 && s.driveOff < 1.69 ? 260 : 0);
    if (body.current) {
      body.current.position.y = s.susp - Math.min(0.025, speed / 12000);
      body.current.rotation.z = Math.min(0.05, speed / 9000); // slight squat under power
    }
    const m = sim.current;
    m.spin += (speed / PX_PER_UNIT) * dt;
    wheels.current.forEach((w, i) => {
      if (w) w.rotation.z = -m.spin / (i < 2 ? 0.27 : 0.2);
    });

    if (lamp.current) lamp.current.emissiveIntensity = s.lights * 3.2;
    glows.current.forEach((sp) => {
      if (sp) sp.material.opacity = s.lights * 0.6;
    });
    const trailOp = reduced ? 0 : Math.min(0.22, speed / 2600);
    trails.current.forEach((tr) => {
      if (tr) {
        (tr.material as THREE.MeshBasicMaterial).opacity = trailOp;
        tr.scale.x = 0.4 + Math.min(1, speed / 700);
      }
    });

    // exhaust: a small pool of sprites recycled while moving
    if (!reduced && !lowPower) {
      m.emit -= dt;
      if (speed > 45 && m.emit <= 0) {
        m.emit = 0.07;
        const i = m.life.findIndex((v) => v >= 1);
        if (i >= 0) {
          m.life[i] = 0;
          m.side[i] = Math.random() < 0.5 ? 1 : -1;
        }
      }
      for (let i = 0; i < PUFFS; i++) {
        const sp = puffs.current[i];
        if (!sp) continue;
        if (m.life[i] >= 1) {
          sp.material.opacity = 0;
          continue;
        }
        m.life[i] = Math.min(1, m.life[i] + dt / 0.55);
        const p = m.life[i];
        sp.position.set(-1.08 - p * 0.75, 0.22 + p * 0.2, 0.17 * m.side[i]);
        sp.scale.setScalar(0.12 + p * 0.3);
        sp.material.opacity = (1 - p) * 0.3;
      }
    }
  });

  const wheel = (i: number, x: number, z: number, r: number, w: number) => (
    <group key={i} position={[x, r, z]} ref={(el) => { wheels.current[i] = el; }}>
      <mesh rotation={[HALF_PI, 0, 0]} material={res.rubber}>
        <cylinderGeometry args={[r, r, w, 22]} />
      </mesh>
      <mesh rotation={[HALF_PI, 0, 0]} material={res.silver}>
        <cylinderGeometry args={[r * 0.5, r * 0.5, w + 0.02, 14]} />
      </mesh>
      {/* a spoke, so the spin reads */}
      <mesh material={res.matte}>
        <boxGeometry args={[r * 0.9, r * 0.14, w + 0.03]} />
      </mesh>
    </group>
  );

  return (
    <group ref={group} visible={false}>
      <group ref={body}>
        <mesh geometry={res.hull} material={res.paint} />
        {/* open cockpit */}
        <mesh position={[-0.46, 0.505, 0]} material={res.matte}>
          <boxGeometry args={[0.52, 0.02, 0.5]} />
        </mesh>
        <mesh position={[-0.13, 0.58, 0]} rotation={[0, 0, 0.55]} material={res.glass}>
          <boxGeometry args={[0.02, 0.2, 0.5]} />
        </mesh>
        {/* swept fins */}
        {[1, -1].map((sgn) => (
          <mesh key={sgn} position={[-0.86, 0.62, 0.29 * sgn]} rotation={[0, 0, -0.5]} material={res.paint}>
            <boxGeometry args={[0.42, 0.2, 0.03]} />
          </mesh>
        ))}
        {/* trim lines */}
        {[1, -1].map((sgn) => (
          <mesh key={sgn} position={[0, 0.2, 0.385 * sgn]} material={res.silver}>
            <boxGeometry args={[1.5, 0.014, 0.012]} />
          </mesh>
        ))}
        {/* headlights */}
        {[1, -1].map((sgn, i) => (
          <group key={sgn} position={[1.06, 0.2, 0.22 * sgn]}>
            <mesh>
              <boxGeometry args={[0.03, 0.045, 0.13]} />
              <meshStandardMaterial ref={i === 0 ? lamp : undefined} color="#111" emissive="#ffffff" emissiveIntensity={0} toneMapped={false} />
            </mesh>
            <sprite ref={(el) => { glows.current[i] = el; }} position={[0.14, 0, 0]} scale={[0.5, 0.5, 0.5]} material={res.glow} />
          </group>
        ))}
        {/* tail light */}
        <mesh position={[-1.05, 0.36, 0]} material={res.tail}>
          <boxGeometry args={[0.02, 0.025, 0.46]} />
        </mesh>
      </group>

      {wheel(0, -0.62, 0.45, 0.27, 0.2)}
      {wheel(1, -0.62, -0.45, 0.27, 0.2)}
      {wheel(2, 0.64, 0.43, 0.2, 0.15)}
      {wheel(3, 0.64, -0.43, 0.2, 0.15)}

      {/* short motion trails on the ground */}
      {[1, -1].map((sgn, i) => (
        <mesh key={sgn} ref={(el) => { trails.current[i] = el; }} position={[-1.35, 0.02, 0.45 * sgn]} rotation={[-HALF_PI, 0, 0]} material={res.trail}>
          <planeGeometry args={[0.9, 0.06]} />
        </mesh>
      ))}
      {puffMats.map((m, i) => (
        <sprite key={i} ref={(el) => { puffs.current[i] = el; }} material={m} />
      ))}
    </group>
  );
}
