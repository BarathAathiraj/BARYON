import type Lenis from "lenis";

let lenis: Lenis | null = null;

export function setLenis(instance: Lenis | null) {
  lenis = instance;
}

export function getLenis() {
  return lenis;
}

export function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Smooth-scroll to an element id, update the hash, and move focus for a11y. */
export function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const section = el.closest("section") ?? el;
  if (lenis) {
    lenis.scrollTo(el, { duration: 1.5, offset: id.startsWith("project-") ? -80 : 0 });
  } else {
    el.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  }
  if (history.replaceState) history.replaceState(null, "", id === "home" ? " " : `#${id}`);
  if (section instanceof HTMLElement) {
    if (!section.hasAttribute("tabindex")) section.setAttribute("tabindex", "-1");
    section.focus({ preventScroll: true });
  }
}

export function lockScroll(lock: boolean) {
  if (lenis) {
    if (lock) lenis.stop();
    else lenis.start();
  }
  document.documentElement.style.overflow = lock ? "hidden" : "";
}
