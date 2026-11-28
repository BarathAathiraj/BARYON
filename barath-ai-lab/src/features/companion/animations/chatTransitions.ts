import { gsap } from "@/lib/animation";

type Els = {
  panel: HTMLElement;
  holo: HTMLElement | null;
  /** -1: panel opens to the left of the figure, +1: to the right. */
  side: number;
  sheet: boolean;
  reduced: boolean;
};

const clipFrom = (side: number, sheet: boolean) =>
  sheet ? "inset(100% 0% 0% 0% round 22px)" : side < 0 ? "inset(96% 0% 0% 96% round 22px)" : "inset(96% 96% 0% 0% round 22px)";
const CLIP_OPEN = "inset(0% 0% 0% 0% round 22px)";

/**
 * Ring appears over the wrist device → hairlines shoot out → the panel
 * unfolds from the ring's corner. About 0.85s.
 */
export function openChatTimeline({ panel, holo, side, sheet, reduced }: Els, onDone: () => void) {
  const ring = holo?.querySelector(".companion__ring") ?? null;
  const lines = holo?.querySelectorAll(".companion__line") ?? [];
  gsap.killTweensOf([panel, ring, lines]);
  gsap.set(panel, { display: "flex" });
  if (reduced) {
    gsap.set(panel, { opacity: 1, clipPath: "none", scale: 1 });
    onDone();
    return null;
  }
  const tl = gsap.timeline({ onComplete: onDone });
  if (ring) {
    tl.fromTo(ring, { opacity: 0, scale: 0.2 }, { opacity: 1, scale: 1, duration: 0.26, ease: "back.out(2)" }, 0.2);
    tl.fromTo(lines, { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: 0.3, ease: "power3.out", stagger: 0.05 }, 0.36);
  }
  tl.fromTo(
    panel,
    { opacity: 0, clipPath: clipFrom(side, sheet), scale: sheet ? 1 : 0.96 },
    { opacity: 1, clipPath: CLIP_OPEN, scale: 1, duration: 0.5, ease: "power3.out" },
    0.42,
  );
  tl.fromTo(
    panel.querySelectorAll("[data-chat-in]"),
    { opacity: 0, y: 8 },
    { opacity: 1, y: 0, duration: 0.4, stagger: 0.05, ease: "power2.out" },
    0.62,
  );
  if (ring) {
    tl.to(lines, { opacity: 0, duration: 0.25 }, 0.8);
    tl.to(ring, { opacity: 0.55, scale: 0.8, duration: 0.3 }, 0.8);
  }
  tl.set(panel, { clipPath: "none" });
  return tl;
}

/** The interface folds back into the wrist device. About 0.4s. */
export function closeChatTimeline({ panel, holo, side, sheet, reduced }: Els, onDone: () => void) {
  const ring = holo?.querySelector(".companion__ring") ?? null;
  const lines = holo?.querySelectorAll(".companion__line") ?? [];
  gsap.killTweensOf([panel, ring, lines]);
  const finish = () => {
    gsap.set(panel, { display: "none" });
    onDone();
  };
  if (reduced) {
    if (ring) gsap.set(ring, { opacity: 0 });
    finish();
    return null;
  }
  const tl = gsap.timeline({ onComplete: finish });
  tl.fromTo(
    panel,
    { clipPath: CLIP_OPEN },
    { clipPath: clipFrom(side, sheet), opacity: 0, duration: 0.32, ease: "power3.in" },
    0,
  );
  if (ring) {
    tl.to(ring, { opacity: 1, scale: 1, duration: 0.12 }, 0.1);
    tl.to(ring, { opacity: 0, scale: 0.1, duration: 0.2, ease: "power2.in" }, 0.26);
    tl.set(lines, { opacity: 0 }, 0);
  }
  return tl;
}
