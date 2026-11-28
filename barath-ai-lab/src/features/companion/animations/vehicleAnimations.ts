import { gsap } from "@/lib/animation";
import { rig } from "../state/companionStore";

const base = { overwrite: "auto" as const };

/** The figure hops up while the rover unfolds beneath it. ~0.22s. */
export function summonVehicle(onReady: () => void) {
  rig.driveOff = 0;
  return gsap
    .timeline({ onComplete: onReady, defaults: base })
    .to(rig, { alert: 1, face: 0.4, sit: 0, sleepy: 0, cross: 0, wave: 0, wrist: 0, duration: 0.08 }, 0)
    .to(rig, { jump: 0.62, duration: 0.17, ease: "power2.out" }, 0)
    .to(rig, { vehicle: 1, duration: 0.22, ease: "back.out(1.6)" }, 0.02);
}

/** Lands in the seat; suspension takes the weight; headlights on. ~0.2s. */
export function enterVehicle(onEntered: () => void) {
  return gsap
    .timeline({ defaults: base })
    .to(rig, { seated: 1, duration: 0.16, ease: "power1.out" }, 0)
    .to(rig, { jump: 0, duration: 0.18, ease: "power2.in" }, 0)
    .to(rig, { lights: 1, alert: 0, duration: 0.14 }, 0.08)
    .call(onEntered, undefined, 0.2)
    .fromTo(rig, { susp: -0.09 }, { susp: 0, duration: 0.5, ease: "elastic.out(1, 0.4)" }, 0.18);
}

/** Brake dip, settle, lights dim. */
export function parkVehicle(onParked: () => void) {
  return gsap
    .timeline({ defaults: base })
    .to(rig, { susp: -0.07, duration: 0.1, ease: "power2.out" }, 0)
    .to(rig, { susp: 0, duration: 0.45, ease: "elastic.out(1, 0.45)" }, 0.1)
    .to(rig, { lights: 0.2, duration: 0.3 }, 0)
    .call(onParked, undefined, 0.3);
}

/** Figure jumps out and lands; the rover drives off and folds away. */
export function exitVehicle(onExited: () => void) {
  return gsap
    .timeline({ onComplete: onExited, defaults: base })
    .to(rig, { jump: 0.7, duration: 0.17, ease: "power2.out" }, 0)
    .to(rig, { seated: 0, duration: 0.16 }, 0)
    .to(rig, { jump: 0, duration: 0.2, ease: "power2.in" }, 0.17)
    .fromTo(rig, { land: 0 }, { land: 1, duration: 0.07 }, 0.36)
    .to(rig, { land: 0, duration: 0.3, ease: "power2.out" }, 0.43)
    .to(rig, { driveOff: 1.7, duration: 0.5, ease: "power2.in" }, 0.1)
    .to(rig, { vehicle: 0, lights: 0, duration: 0.28, ease: "power2.in" }, 0.34);
}

/**
 * "summon vehicle" easter egg — the rover unfolds beside the figure,
 * flashes its lights and leaves. Does not move the companion.
 */
export function showOffVehicle() {
  rig.driveOff = -0.9;
  return gsap
    .timeline({ defaults: base })
    .to(rig, { vehicle: 0.8, duration: 0.3, ease: "back.out(1.6)" }, 0)
    .to(rig, { lights: 1, duration: 0.08, repeat: 3, yoyo: true }, 0.3)
    .to(rig, { lights: 1, duration: 0.1 }, 0.7)
    .to(rig, { driveOff: 1.8, duration: 0.7, ease: "power2.in" }, 1.0)
    .to(rig, { vehicle: 0, lights: 0, duration: 0.25 }, 1.5)
    .set(rig, { driveOff: 0 });
}
