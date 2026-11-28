"use client";

import { useEffect } from "react";
import { gsap } from "@/lib/animation";
import { nod, hop, resetRig, to, wave } from "../animations/characterActions";
import { enterVehicle, exitVehicle, parkVehicle, summonVehicle } from "../animations/vehicleAnimations";
import { startIdleLoop } from "../animations/idleAnimations";
import { companionStore, rig, world } from "../state/companionStore";
import type { CompanionEvent, CompanionState } from "../state/companionMachine";
import { savePosition } from "./useCompanionPosition";

/**
 * The one place where machine states are turned into motion.
 * Each state entry starts its animation and arms a watchdog: if the
 * animation never reports back (hidden tab, interrupted timeline), the
 * watchdog advances the machine so the companion can't get stuck.
 */
export function useCharacterAnimation(reduced: boolean) {
  useEffect(() => {
    let watchdog = 0;
    let timeline: gsap.core.Timeline | null = null;

    const advance = (from: CompanionState, event: CompanionEvent) => () => {
      if (companionStore.getState() === from) companionStore.send(event);
    };
    const guard = (from: CompanionState, event: CompanionEvent, ms: number) => {
      watchdog = window.setTimeout(() => {
        if (companionStore.getState() !== from) return;
        timeline?.kill();
        companionStore.send(event);
      }, ms);
    };

    const onEnter = () => {
      const state = companionStore.getState();
      const prev = companionStore.getPrevious();
      window.clearTimeout(watchdog);
      timeline = null;
      world.lastActive = performance.now();

      try {
        switch (state) {
          case "idle":
            to({ face: 0, wrist: 0, think: 0, talk: 0, err: 0, alert: 0, wave: 0, flourish: 0, duration: 0.35 });
            if (prev === "exiting_vehicle") {
              Object.assign(rig, { vehicle: 0, seated: 0, lights: 0, driveOff: 0, jump: 0, susp: 0 });
              savePosition();
            }
            break;
          case "hovering":
            to({ face: 0.7, alert: 0.25, sit: 0, sleepy: 0, cross: 0, duration: 0.25 });
            break;
          case "greeting":
            timeline = wave(advance("greeting", "GREET_DONE"), reduced);
            guard("greeting", "GREET_DONE", 3200);
            break;

          case "chat_opening":
            to({ face: 1, wrist: 1, alert: 0, cross: 0, sit: 0, sleepy: 0, lookX: 0, lookY: 0, wave: 0 });
            if (!reduced) hop(0.1);
            guard("chat_opening", "OPEN_DONE", 2500); // the DOM timeline normally reports first
            break;
          case "chat_open":
            to({ wrist: 0.3, think: 0, talk: 0, err: 0, face: 1, alert: 0, duration: 0.35 });
            if (prev === "speaking" && !reduced) nod();
            break;
          case "thinking":
            to({ think: 1, talk: 0, err: 0, wrist: 0.15 });
            if (!reduced) hop(0.12);
            break;
          case "speaking":
            to({ think: 0, talk: 1, wrist: 0.3, duration: 0.25 });
            if (!reduced) gsap.fromTo(rig, { alert: 0.7 }, { alert: 0, duration: 0.5, overwrite: "auto" });
            break;
          case "error":
            to({ think: 0, talk: 0, err: 1, wrist: 1 });
            break;
          case "chat_closing":
            to({ think: 0, talk: 0, err: 0, wrist: 1, duration: 0.15 });
            gsap.to(rig, { wrist: 0, face: 0, duration: 0.3, delay: 0.3 });
            guard("chat_closing", "CLOSE_DONE", 2000);
            break;

          case "dragging":
            world.heading = world.tx < world.x ? Math.PI : 0;
            if (reduced) window.setTimeout(advance("dragging", "VEHICLE_READY"), 0);
            else timeline = summonVehicle(advance("dragging", "VEHICLE_READY"));
            guard("dragging", "VEHICLE_READY", 900);
            break;
          case "entering_vehicle":
            if (reduced) window.setTimeout(advance("entering_vehicle", "ENTERED"), 0);
            else timeline = enterVehicle(advance("entering_vehicle", "ENTERED"));
            guard("entering_vehicle", "ENTERED", 900);
            break;
          case "driving":
            if (!reduced) Object.assign(rig, { vehicle: 1, seated: 1, jump: 0 });
            // arrival is reported by the render loop; this only covers a
            // tab that was hidden mid-drive
            guard("driving", "ARRIVED", 60_000);
            break;
          case "parking":
            if (reduced) window.setTimeout(advance("parking", "PARKED"), 0);
            else timeline = parkVehicle(advance("parking", "PARKED"));
            guard("parking", "PARKED", 1200);
            break;
          case "exiting_vehicle":
            if (reduced) window.setTimeout(advance("exiting_vehicle", "EXITED"), 0);
            else timeline = exitVehicle(advance("exiting_vehicle", "EXITED"));
            guard("exiting_vehicle", "EXITED", 1600);
            break;
        }
      } catch (err) {
        // An animation threw: drop back to a usable idle state.
        console.error("[companion] animation failed, resetting", err);
        resetRig();
        companionStore.send("RESET");
      }
    };

    const unsubscribe = companionStore.subscribe(onEnter);
    const stopIdle = startIdleLoop(reduced);
    return () => {
      unsubscribe();
      stopIdle();
      window.clearTimeout(watchdog);
      resetRig();
      companionStore.send("RESET");
    };
  }, [reduced]);
}
