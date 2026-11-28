import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CustomEase } from "gsap/CustomEase";

let registered = false;

/** Shared easing curves — one motion language for the whole site. */
export const EASE = {
  out: "lab.out",
  inOut: "lab.inOut",
  soft: "lab.soft",
};

export function registerGsap() {
  if (registered || typeof window === "undefined") return;
  gsap.registerPlugin(ScrollTrigger, CustomEase);
  CustomEase.create("lab.out", "0.16, 1, 0.3, 1");
  CustomEase.create("lab.inOut", "0.76, 0, 0.24, 1");
  CustomEase.create("lab.soft", "0.33, 0, 0.1, 1");
  gsap.defaults({ ease: "lab.out", duration: 1 });
  registered = true;
}

export { gsap, ScrollTrigger };
