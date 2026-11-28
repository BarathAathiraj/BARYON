"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { rig, world } from "../state/companionStore";

/**
 * PROTOTYPE CHARACTER — built from procedural geometry.
 *
 * An original "Night Sentinel": a vinyl-figure-proportioned guardian with
 * a hooded helmet, a glowing visor, a short cloak and a wrist device.
 * It is a stand-in with a hand-written procedural rig, not a sculpted,
 * skinned production model. It is shown whenever no GLB is configured in
 * config/assetConfig.ts (or the configured file fails to load).
 */

const { damp, lerp, clamp } = THREE.MathUtils;
const HALF_PI = Math.PI / 2;

function lerpAngle(a: number, b: number, t: number) {
  const d = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + d * t;
}

export function ProceduralCharacter({ reduced }: { reduced: boolean }) {
  const root = useRef<THREE.Group>(null);
  const torso = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);
  const armA = useRef<THREE.Group>(null); // the figure's left arm (wrist device)
  const armB = useRef<THREE.Group>(null);
  const legA = useRef<THREE.Group>(null);
  const legB = useRef<THREE.Group>(null);
  const cloak = useRef<THREE.Group>(null);
  const device = useRef<THREE.MeshStandardMaterial>(null);
  const blink = useRef({ next: 1.6, t: -1 });
  const look = useRef({ yaw: 0, pitch: 0 });

  const mat = useMemo(
    () => ({
      shell: new THREE.MeshStandardMaterial({ color: "#262a32", roughness: 0.34, metalness: 0.4 }),
      suit: new THREE.MeshStandardMaterial({ color: "#1a1d23", roughness: 0.55, metalness: 0.25 }),
      hood: new THREE.MeshStandardMaterial({ color: "#121419", roughness: 0.5, metalness: 0.3 }),
      cloak: new THREE.MeshStandardMaterial({ color: "#0b0c10", roughness: 0.78, metalness: 0.05, side: THREE.DoubleSide }),
      silver: new THREE.MeshStandardMaterial({ color: "#cfd4dc", roughness: 0.24, metalness: 0.92 }),
      visor: new THREE.MeshStandardMaterial({ color: "#020203", roughness: 0.12, metalness: 0.7 }),
      eye: new THREE.MeshBasicMaterial({ color: "#eaf7ff", toneMapped: false }),
      eyeGlow: new THREE.MeshBasicMaterial({
        color: "#3fb6ff", transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
      }),
    }),
    [],
  );
  useEffect(() => () => Object.values(mat).forEach((m) => m.dispose()), [mat]);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    const t = state.clock.elapsedTime;
    const s = rig;
    const calm = reduced ? 0 : 1;
    if (!root.current || !head.current || !torso.current) return;

    /* ---- blinking: irregular, sometimes double ---- */
    const b = blink.current;
    b.next -= dt;
    if (b.next <= 0 && b.t < 0) {
      b.t = 0;
      b.next = Math.random() < 0.18 ? 0.3 : 2.2 + Math.random() * 4.6;
    }
    let lid = 1;
    if (b.t >= 0) {
      b.t += dt;
      const ph = b.t / 0.15;
      lid = ph < 1 ? Math.abs(1 - 2 * ph) : 1;
      if (ph >= 1) b.t = -1;
    }
    lid = Math.max(0.07, Math.min(lid, 1 - 0.62 * s.sleepy));

    /* ---- where to look ---- */
    const sc = world.scale;
    const hx = world.dx;
    const hy = world.dy - 86 * sc;
    const ddx = world.px - hx;
    const ddy = world.py - hy;
    const dist = Math.hypot(ddx, ddy);
    const aware = calm * clamp(1 - (dist - 120) / 260, 0, 1) * (1 - s.sleepy);
    let yaw = s.lookX * 0.6 + clamp(ddx / 240, -1, 1) * 0.55 * aware;
    let pitch = s.lookY * 0.3 + clamp(ddy / 240, -1, 1) * 0.32 * aware;
    if (performance.now() - s.typingAt < 1500) {
      // the visitor is typing: glance at the input
      yaw = lerp(yaw, world.panelSide * 0.55, 0.8);
      pitch = lerp(pitch, 0.24, 0.8);
    }
    yaw += -0.28 * s.think + 0.3 * s.err + 0.22 * Math.max(0, s.wrist - 0.6) * 2.5;
    pitch += -0.26 * s.think + Math.sin(t * 1.3) * 0.04 * s.think * calm;
    pitch += Math.sin(t * 9) * 0.035 * s.talk * calm;
    pitch += Math.sin(s.nod * Math.PI * 2) * 0.26 * (s.nod > 0 ? 1 : 0);
    pitch += 0.34 * s.err + 0.2 * s.sleepy + 0.2 * Math.max(0, s.wrist - 0.6) * 2.5;
    const l = look.current;
    l.yaw = damp(l.yaw, yaw, 7, dt);
    l.pitch = damp(l.pitch, pitch, 7, dt);
    head.current.rotation.set(l.pitch, l.yaw * 0.85, Math.sin(t * 0.7) * 0.015 * calm - 0.07 * s.think);
    if (eyes.current) {
      eyes.current.position.x = l.yaw * 0.03;
      eyes.current.position.y = -l.pitch * 0.03;
      eyes.current.scale.set(1 + 0.18 * s.alert, lid * (1 + 0.22 * s.alert), 1);
    }

    /* ---- body: stance, breathing, seat ---- */
    const side = world.dx > window.innerWidth / 2 ? 1 : -1; // which half of the screen
    const ownYaw = -side * 0.38 * (1 - s.face) + s.shift * 0.05;
    const seatedYaw = world.heading + HALF_PI;
    const r = root.current;
    r.rotation.y = lerpAngle(ownYaw, seatedYaw, s.seated);
    r.rotation.z = s.shift * 0.025 * (1 - s.seated);
    const k = 1 - 0.22 * s.seated;
    r.scale.set(k * (1 + 0.06 * s.land), k * (1 - 0.1 * s.land), k * (1 + 0.06 * s.land));
    r.position.set(
      (world.seat.x * Math.cos(world.heading) + world.seat.z * Math.sin(world.heading)) * s.seated,
      s.jump + world.seat.y * s.seated - 0.17 * s.sit * (1 - s.seated),
      (-world.seat.x * Math.sin(world.heading) + world.seat.z * Math.cos(world.heading)) * s.seated,
    );
    const breathe = Math.sin(t * 1.9) * calm;
    torso.current.scale.set(1 + breathe * 0.012, 1 + breathe * 0.016, 1 + breathe * 0.02);
    head.current.position.y = 0.36 + breathe * 0.006;

    /* ---- arms: blend the active poses over the resting one ---- */
    let ax = Math.sin(t * 1.1) * 0.03 * calm, az = 0.2;
    let bx = -Math.sin(t * 1.1) * 0.03 * calm, bz = -0.2;
    const mix = (w: number, tax: number, taz: number, tbx: number, tbz: number) => {
      ax = lerp(ax, tax, w); az = lerp(az, taz, w); bx = lerp(bx, tbx, w); bz = lerp(bz, tbz, w);
    };
    mix(s.alert * 0.7, ax, 0.75, bx, -0.75);
    mix(s.cross, -1.0, -0.72, -1.0, 0.72);
    mix(s.sit, -0.5, 0.3, -0.5, -0.3);
    mix(s.think, ax, az, -2.15, 0.42); // hand to chin
    mix(s.talk, -0.55 + Math.sin(t * 5.2) * 0.14 * calm, 0.32, bx, bz);
    mix(clamp(s.wrist, 0, 1), -1.3, -0.25, bx, bz); // raise the wrist device
    mix(s.wave, ax, az, 0, -(2.45 + Math.sin(t * 11) * 0.32));
    mix(s.flourish, 0, 2.5, 0, -2.5);
    mix(s.seated, -1.25, -0.15, -1.25, 0.15); // hands on the wheel
    if (armA.current && armB.current) {
      armA.current.rotation.x = damp(armA.current.rotation.x, ax, 14, dt);
      armA.current.rotation.z = damp(armA.current.rotation.z, az, 14, dt);
      armB.current.rotation.x = damp(armB.current.rotation.x, bx, 14, dt);
      armB.current.rotation.z = damp(armB.current.rotation.z, bz, 14, dt);
    }

    /* ---- legs and cloak ---- */
    const fold = Math.max(s.sit, s.seated);
    if (legA.current && legB.current) {
      legA.current.rotation.x = -1.45 * fold;
      legB.current.rotation.x = -1.45 * fold;
      legA.current.position.y = 0.26 + Math.max(0, s.shift) * 0.012;
      legB.current.position.y = 0.26 + Math.max(0, -s.shift) * 0.012;
    }
    if (cloak.current) {
      const lift = Math.min(0.75, s.jump * 1.1) + s.alert * 0.14 + Math.min(0.5, world.speed / 900) * s.seated;
      cloak.current.rotation.x = 0.1 + Math.sin(t * 1.4) * 0.035 * calm + lift + 0.5 * s.sit;
      cloak.current.rotation.z = Math.sin(t * 0.9 + 1) * 0.02 * calm;
    }
    if (device.current) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 6);
      device.current.emissiveIntensity = 0.35 + s.wrist * (1.4 + pulse * 0.8) + s.err * pulse * 2;
      device.current.emissive.set(s.err > 0.5 ? "#ff2b4e" : "#3fb6ff");
    }
  });

  return (
    <group ref={root}>
      {/* legs + boots */}
      {[1, -1].map((sgn) => (
        <group key={sgn} ref={sgn === 1 ? legA : legB} position={[0.11 * sgn, 0.26, 0]}>
          <mesh position={[0, -0.11, 0]} material={mat.suit}>
            <cylinderGeometry args={[0.078, 0.07, 0.2, 14]} />
          </mesh>
          <mesh position={[0, -0.215, 0.035]} scale={[1, 0.62, 1.35]} material={mat.shell}>
            <sphereGeometry args={[0.092, 16, 12]} />
          </mesh>
        </group>
      ))}

      <group ref={torso} position={[0, 0.26, 0]}>
        <mesh position={[0, 0.17, 0]} material={mat.suit}>
          <cylinderGeometry args={[0.2, 0.245, 0.34, 24]} />
        </mesh>
        {/* belt */}
        <mesh position={[0, 0.03, 0]} rotation={[HALF_PI, 0, 0]} material={mat.silver}>
          <torusGeometry args={[0.24, 0.017, 8, 32]} />
        </mesh>
        {/* chest emblem: a sentinel "eye" ring */}
        <mesh position={[0, 0.2, 0.208]} rotation={[-0.08, 0, 0]} material={mat.silver}>
          <torusGeometry args={[0.048, 0.011, 8, 24]} />
        </mesh>
        <mesh position={[0, 0.2, 0.215]} material={mat.eye}>
          <circleGeometry args={[0.016, 12]} />
        </mesh>

        {/* cloak */}
        <group ref={cloak} position={[0, 0.33, -0.1]}>
          <mesh position={[0, -0.26, 0.1]} material={mat.cloak}>
            <cylinderGeometry args={[0.215, 0.36, 0.54, 20, 3, true, Math.PI - 1.2, 2.4]} />
          </mesh>
        </group>
        {/* collar */}
        <mesh position={[0, 0.335, 0]} rotation={[HALF_PI, 0, 0]} material={mat.hood}>
          <torusGeometry args={[0.2, 0.035, 8, 28]} />
        </mesh>

        {/* arms */}
        <group ref={armA} position={[0.235, 0.29, 0]}>
          <mesh position={[0, -0.11, 0]} material={mat.suit}>
            <capsuleGeometry args={[0.058, 0.13, 4, 10]} />
          </mesh>
          <mesh position={[0, -0.245, 0]} material={mat.shell}>
            <sphereGeometry args={[0.074, 14, 12]} />
          </mesh>
          {/* wrist device */}
          <mesh position={[0, -0.165, 0.05]} material={mat.silver}>
            <boxGeometry args={[0.1, 0.05, 0.07]} />
          </mesh>
          <mesh position={[0, -0.165, 0.088]}>
            <circleGeometry args={[0.02, 12]} />
            <meshStandardMaterial ref={device} color="#0a0a0a" emissive="#3fb6ff" emissiveIntensity={0.35} toneMapped={false} />
          </mesh>
        </group>
        <group ref={armB} position={[-0.235, 0.29, 0]}>
          <mesh position={[0, -0.11, 0]} material={mat.suit}>
            <capsuleGeometry args={[0.058, 0.13, 4, 10]} />
          </mesh>
          <mesh position={[0, -0.245, 0]} material={mat.shell}>
            <sphereGeometry args={[0.074, 14, 12]} />
          </mesh>
        </group>

        {/* head */}
        <group ref={head} position={[0, 0.36, 0]}>
          <group position={[0, 0.42, 0]}>
            <mesh scale={[1, 0.9, 0.95]} material={mat.shell}>
              <sphereGeometry args={[0.46, 36, 28]} />
            </mesh>
            {/* hood: a shell over the top and back */}
            <mesh scale={[1, 0.9, 0.95]} rotation={[-0.42, 0, 0]} material={mat.hood}>
              <sphereGeometry args={[0.487, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
            </mesh>
            {/* single crest along the top */}
            <mesh position={[0, 0.4, -0.08]} rotation={[-0.3, 0, 0]} scale={[0.14, 0.5, 1.5]} material={mat.silver}>
              <sphereGeometry args={[0.2, 14, 10]} />
            </mesh>
            {/* comms pods */}
            {[1, -1].map((sgn) => (
              <mesh key={sgn} position={[0.455 * sgn, -0.02, 0]} rotation={[0, 0, HALF_PI]} material={mat.silver}>
                <cylinderGeometry args={[0.085, 0.1, 0.06, 18]} />
              </mesh>
            ))}
            {/* visor */}
            <mesh scale={[1, 0.9, 0.95]} material={mat.visor}>
              <sphereGeometry args={[0.47, 36, 10, HALF_PI - 1.08, 2.16, 1.2, 0.62]} />
            </mesh>
            {/* eyes */}
            <group ref={eyes}>
              {[1, -1].map((sgn) => (
                <group key={sgn} position={[0.155 * sgn, -0.035, 0.425]} rotation={[0, 0.33 * sgn, 0]}>
                  <mesh scale={[1, 1.28, 1]} material={mat.eyeGlow}>
                    <circleGeometry args={[0.105, 20]} />
                  </mesh>
                  <mesh position={[0, 0, 0.004]} scale={[1, 1.3, 1]} material={mat.eye}>
                    <circleGeometry args={[0.064, 20]} />
                  </mesh>
                </group>
              ))}
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}
