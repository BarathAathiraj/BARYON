"use client";

import { useEffect, useState, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { applyStageTransform } from "../hooks/useCompanionPosition";
import { companionStore, world } from "../state/companionStore";
import { advanceDrive } from "../state/drive";
import { CharacterModel, VehicleModel } from "./CharacterModel";

const { damp } = THREE.MathUtils;

/**
 * The single render loop: advances the drive, moves the DOM stage and
 * (through the models' own frame hooks) poses the rig — all in one tick,
 * so DOM and WebGL never drift apart.
 */
function Loop({ stage, reduced }: { stage: RefObject<HTMLElement | null>; reduced: boolean }) {
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    const w = world;
    if (!w.ready) return;

    if (companionStore.getState() === "driving") {
      const arrived = advanceDrive(w, dt, reduced);
      w.dx = w.x;
      w.dy = w.y;
      if (arrived) companionStore.send("ARRIVED");
    } else {
      w.vx = w.vy = 0;
      w.speed = damp(w.speed, 0, 10, dt);
      // follow the logical position, or step over to the chat anchor
      const goal = w.chatAnchor ?? w;
      const lambda = reduced ? 60 : 9;
      w.dx = damp(w.dx, goal.x, lambda, dt);
      w.dy = damp(w.dy, goal.y, lambda, dt);
    }
    applyStageTransform(stage.current);
  });
  return null;
}

type Props = {
  stage: RefObject<HTMLElement | null>;
  reduced: boolean;
  lowPower: boolean;
  onReady: () => void;
};

export default function CharacterCanvas({ stage, reduced, lowPower, onReady }: Props) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const update = () => setVisible(!document.hidden);
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  return (
    <Canvas
      className="companion__canvas"
      frameloop={visible ? "always" : "never"}
      dpr={[1, lowPower ? 1.25 : 2]}
      camera={{ fov: 26, position: [0, 2.5, 6.3], near: 0.5, far: 20 }}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power", stencil: false }}
      onCreated={({ camera, gl }) => {
        camera.lookAt(0, 1.2, 0);
        gl.setClearColor(0x000000, 0);
        onReady();
      }}
      aria-hidden
    >
      {/* soft key, a white rim from behind, and a low fill */}
      <ambientLight intensity={0.55} />
      <directionalLight position={[2.5, 4, 5]} intensity={2.2} />
      <directionalLight position={[-3.5, 3, -4]} intensity={4.2} />
      <directionalLight position={[3.5, 1.5, -3]} intensity={2.2} />
      <pointLight position={[0, 0.4, 2.5]} intensity={2} distance={6} />

      {/* faint contact disc so the figure sits on something */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <circleGeometry args={[0.62, 32]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.045} depthWrite={false} />
      </mesh>

      <VehicleModel reduced={reduced} lowPower={lowPower} />
      <CharacterModel reduced={reduced} />
      <Loop stage={stage} reduced={reduced} />
    </Canvas>
  );
}
