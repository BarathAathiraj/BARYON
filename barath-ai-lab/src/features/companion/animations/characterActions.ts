import { gsap } from "@/lib/animation";
import { rig, type Rig } from "../state/companionStore";

/** Tween rig channels. `overwrite: "auto"` lets a newer action take over. */
export function to(vars: Partial<Rig> & gsap.TweenVars) {
  return gsap.to(rig, { duration: 0.3, ease: "power2.out", overwrite: "auto", ...vars });
}

export function wave(onDone: () => void, reduced: boolean) {
  if (reduced) {
    onDone();
    return null;
  }
  return gsap
    .timeline({ onComplete: onDone, defaults: { overwrite: "auto", ease: "power2.out" } })
    .to(rig, { face: 1, sit: 0, sleepy: 0, cross: 0, duration: 0.25 }, 0)
    .to(rig, { wave: 1, duration: 0.25 }, 0.05)
    .to(rig, { wave: 0, duration: 0.3 }, 1.35)
    .to(rig, { face: 0, duration: 0.4 }, 1.4);
}

/** Small confirmation nod. */
export function nod() {
  gsap.fromTo(rig, { nod: 0 }, { nod: 1, duration: 0.6, ease: "none", overwrite: "auto", onComplete: () => { rig.nod = 0; } });
}

/** A quick hop — used as the "message received" reaction. */
export function hop(height = 0.13) {
  gsap
    .timeline({ defaults: { overwrite: "auto" } })
    .to(rig, { jump: height, duration: 0.11, ease: "power2.out" })
    .to(rig, { jump: 0, duration: 0.14, ease: "power2.in" });
}

/** Double-click easter egg: raises both arms for a beat. */
export function flourish() {
  gsap
    .timeline({ defaults: { overwrite: "auto", ease: "power2.out" } })
    .to(rig, { flourish: 1, duration: 0.22 })
    .to(rig, { jump: 0.16, duration: 0.12 }, 0)
    .to(rig, { jump: 0, duration: 0.16, ease: "power2.in" }, 0.12)
    .to(rig, { flourish: 0, duration: 0.35 }, 0.75);
}

/** Put every transient channel back to rest. Used by the safety net. */
export function resetRig() {
  gsap.killTweensOf(rig);
  Object.assign(rig, {
    face: 0, wave: 0, wrist: 0, think: 0, talk: 0, alert: 0, cross: 0, sit: 0, sleepy: 0,
    flourish: 0, nod: 0, err: 0, jump: 0, land: 0, shift: 0, lookX: 0, lookY: 0,
    vehicle: 0, seated: 0, lights: 0, susp: 0, driveOff: 0,
  });
}
