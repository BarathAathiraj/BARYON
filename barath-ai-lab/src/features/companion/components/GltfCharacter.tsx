"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useAnimations, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { selectClip } from "../animations/clipSelection";
import { assetConfig, CLIPS, ONE_SHOT, type ClipKey } from "../config/assetConfig";
import { companionStore, rig, world } from "../state/companionStore";

const { damp, clamp } = THREE.MathUtils;
const HALF_PI = Math.PI / 2;

function lerpAngle(a: number, b: number, t: number) {
  const d = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + d * t;
}

/**
 * Renders a GLB character and drives it from the same machine and
 * animation channels as the procedural prototype:
 *   - skeletal clips are cross-faded according to `selectClip`
 *   - travel, hops, the seat and turning stay procedural (world space)
 *   - the head bone, if found, tracks the cursor on top of the clip
 *
 * NOTE: written against the glTF conventions in docs/COMPANION.md but not
 * yet exercised with a real asset — expect to tune `assetConfig` (height,
 * yawOffset, bone and clip names) for your model.
 */
export function GltfCharacter({ url, reduced }: { url: string; reduced: boolean }) {
  const cfg = assetConfig.character;
  const { scene, animations } = useGLTF(url);
  const root = useRef<THREE.Group>(null);
  const { actions } = useAnimations(animations, root);
  const current = useRef<{ key: ClipKey | null; action: THREE.AnimationAction | null }>({ key: null, action: null });
  const look = useRef({ yaw: 0, pitch: 0 });

  // normalise: stand `height` tall, feet on the ground, centred
  const fit = useMemo(() => {
    const box = new THREE.Box3().setFromObject(scene);
    const size = box.getSize(new THREE.Vector3());
    const centre = box.getCenter(new THREE.Vector3());
    const scale = size.y > 0 ? cfg.height / size.y : 1;
    return { scale, offset: new THREE.Vector3(-centre.x * scale, -box.min.y * scale, -centre.z * scale) };
  }, [scene, cfg.height]);

  const headBone = useMemo(() => {
    let found: THREE.Object3D | null = null;
    scene.traverse((o) => {
      if (!found && (o as THREE.Bone).isBone && o.name.toLowerCase().includes(cfg.headBone.toLowerCase())) found = o;
    });
    return found as THREE.Object3D | null;
  }, [scene, cfg.headBone]);

  useEffect(() => {
    const have = new Set(animations.map((a) => a.name));
    const missing = (Object.keys(CLIPS) as ClipKey[]).filter((k) => !CLIPS[k].some((n) => have.has(n)));
    if (missing.length) {
      console.info(`[companion] ${url}: no clip for ${missing.join(", ")} — procedural motion covers these.`);
    }
  }, [animations, url]);

  const resolve = (key: ClipKey) => {
    for (const name of CLIPS[key]) {
      const a = actions[name];
      if (a) return a;
    }
    return null;
  };

  useFrame((_, rawDt) => {
    const g = root.current;
    if (!g) return;
    const dt = Math.min(rawDt, 1 / 30);
    const s = rig;

    /* ---- clip selection + cross-fade ---- */
    const key = selectClip(companionStore.getState(), s);
    const cur = current.current;
    if (key !== cur.key) {
      const next = resolve(key);
      cur.key = key;
      if (next && next !== cur.action) {
        next.reset();
        next.setLoop(ONE_SHOT.has(key) ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
        next.clampWhenFinished = ONE_SHOT.has(key);
        next.timeScale = reduced && !ONE_SHOT.has(key) ? 0 : 1;
        if (cur.action) next.crossFadeFrom(cur.action, reduced ? 0 : cfg.crossFade, false);
        next.play();
        cur.action = next;
      }
    }

    /* ---- world-space motion shared with the prototype ---- */
    const side = world.dx > window.innerWidth / 2 ? 1 : -1;
    const ownYaw = -side * 0.38 * (1 - s.face);
    g.rotation.y = lerpAngle(ownYaw, world.heading + HALF_PI, s.seated) + cfg.yawOffset;
    const k = fit.scale * (1 - 0.22 * s.seated);
    g.scale.set(k * (1 + 0.06 * s.land), k * (1 - 0.1 * s.land), k * (1 + 0.06 * s.land));
    const seat = world.seat;
    const ch = Math.cos(world.heading), sh = Math.sin(world.heading);
    g.position.set(
      fit.offset.x * (1 - s.seated) + (seat.x * ch + seat.z * sh) * s.seated,
      fit.offset.y + s.jump + seat.y * s.seated,
      fit.offset.z * (1 - s.seated) + (-seat.x * sh + seat.z * ch) * s.seated,
    );

    /* ---- cursor tracking on the head bone, layered over the clip ---- */
    if (headBone && !reduced) {
      const ddx = world.px - world.dx;
      const ddy = world.py - (world.dy - 86 * world.scale);
      const aware = clamp(1 - (Math.hypot(ddx, ddy) - 120) / 260, 0, 1) * (1 - s.seated);
      const l = look.current;
      l.yaw = damp(l.yaw, (s.lookX * 0.6 + clamp(ddx / 240, -1, 1) * 0.55 * aware), 7, dt);
      l.pitch = damp(l.pitch, (s.lookY * 0.3 + clamp(ddy / 240, -1, 1) * 0.32 * aware), 7, dt);
      headBone.rotation.y += l.yaw;
      headBone.rotation.x += l.pitch;
    }
  });

  return (
    <group ref={root}>
      <primitive object={scene} />
    </group>
  );
}
