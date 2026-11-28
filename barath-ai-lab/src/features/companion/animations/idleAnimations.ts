import { gsap } from "@/lib/animation";
import { companionConfig } from "../config/companionConfig";
import { companionStore, rig, world } from "../state/companionStore";

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/**
 * Low-frequency, randomised idle behaviour: glances, weight shifts, the
 * occasional crossed arms, and dozing off after long inactivity.
 * Only acts while the machine is `idle`, so it can never fight an
 * interaction. Returns a stop function.
 */
export function startIdleLoop(reduced: boolean) {
  if (reduced) return () => {};
  let nextAt = performance.now() + rand(2500, 5000);
  let asleep = false;

  const tick = () => {
    if (document.hidden) return;
    const now = performance.now();
    const idle = companionStore.getState() === "idle";

    // doze off / wake up
    const quiet = now - world.lastActive > companionConfig.inactivityMs;
    if (idle && quiet && !asleep) {
      asleep = true;
      gsap.to(rig, { sit: 1, sleepy: 1, cross: 0, lookX: 0, duration: 0.9, ease: "power2.inOut", overwrite: "auto" });
    } else if (asleep && (!quiet || !idle)) {
      asleep = false;
      gsap.to(rig, { sit: 0, sleepy: 0, duration: 0.45, ease: "power2.out", overwrite: "auto" });
      nextAt = now + rand(3000, 6000);
    }
    if (!idle || asleep || now < nextAt) return;

    nextAt = now + rand(4500, 9500);
    const roll = Math.random();
    if (roll < 0.4) {
      // look around
      const x = rand(0.45, 0.9) * (Math.random() < 0.5 ? -1 : 1);
      gsap
        .timeline({ defaults: { overwrite: "auto", ease: "power2.inOut" } })
        .to(rig, { lookX: x, lookY: rand(-0.3, 0.2), duration: 0.6 })
        .to(rig, { lookX: 0, lookY: 0, duration: 0.7 }, `+=${rand(0.7, 1.6)}`);
    } else if (roll < 0.65) {
      // shift weight to the other foot
      gsap.to(rig, { shift: rig.shift > 0 ? -1 : 1, duration: 0.8, ease: "power2.inOut", overwrite: "auto" });
    } else if (roll < 0.8) {
      // wait with arms crossed for a while
      gsap
        .timeline({ defaults: { overwrite: "auto", ease: "power2.inOut" } })
        .to(rig, { cross: 1, duration: 0.5 })
        .to(rig, { cross: 0, duration: 0.5 }, `+=${rand(3, 5.5)}`);
      nextAt += 5000;
    }
    // otherwise: stay still — stillness is part of the rhythm
  };

  const id = window.setInterval(tick, 500);
  return () => window.clearInterval(id);
}
