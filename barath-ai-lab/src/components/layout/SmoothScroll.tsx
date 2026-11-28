"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap, registerGsap, ScrollTrigger } from "@/lib/animation";
import { prefersReducedMotion, scrollToId, setLenis } from "@/lib/scroll";

/**
 * Lenis smooth scrolling wired into the GSAP ticker (one RAF loop for
 * both), in-page anchor handling, and the global scroll-reveal system.
 */
export function SmoothScroll({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    registerGsap();
    const reduced = prefersReducedMotion();
    let lenis: Lenis | null = null;
    let tick: ((time: number) => void) | null = null;

    if (!reduced) {
      lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1, autoRaf: false });
      lenis.on("scroll", ScrollTrigger.update);
      tick = (time: number) => lenis!.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      setLenis(lenis);
    }

    // in-page anchors → smooth scroll (native anchors still work without JS)
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as HTMLElement).closest?.("a[href^='#']") as HTMLAnchorElement | null;
      if (!a) return;
      const id = a.getAttribute("href")!.slice(1);
      if (!id || !document.getElementById(id)) return;
      e.preventDefault();
      scrollToId(id);
    };
    document.addEventListener("click", onClick);

    // Scroll reveals. IntersectionObserver decides *when* (it reads live
    // layout, so late font or content shifts can never strand an element);
    // GSAP decides *how*.
    let io: IntersectionObserver | null = null;
    const ctx = gsap.context(() => {});
    if (!reduced) {
      const pending = new Set<Element>(document.querySelectorAll("[data-reveal],[data-line]"));
      const show = (els: Element[], instant: boolean) => {
        if (!els.length) return;
        els.forEach((el) => { pending.delete(el); io?.unobserve(el); });
        const lines = els.filter((el) => el.hasAttribute("data-line"));
        const blocks = els.filter((el) => !el.hasAttribute("data-line"));
        ctx.add(() => {
          if (blocks.length)
            gsap.to(blocks, { opacity: 1, y: 0, duration: instant ? 0 : 1.25, stagger: instant ? 0 : 0.08, ease: "lab.out", overwrite: true });
          if (lines.length)
            gsap.to(lines, { scaleX: 1, duration: instant ? 0 : 1.6, stagger: instant ? 0 : 0.1, ease: "lab.inOut", overwrite: true });
        });
      };
      io = new IntersectionObserver(
        (entries) => {
          show(entries.filter((e) => e.isIntersecting).map((e) => e.target), false);
          // anything a jump-scroll skipped past is shown without ceremony
          show([...pending].filter((el) => el.getBoundingClientRect().bottom < 0), true);
        },
        { rootMargin: "0px 0px -7% 0px", threshold: 0 },
      );
      pending.forEach((el) => io!.observe(el));

      // the hero recedes slightly as the page scrolls on
      ctx.add(() => {
        gsap.to(".hero-stage", {
          scale: 0.95,
          opacity: 0.35,
          ease: "none",
          scrollTrigger: { trigger: "#home", start: "top top", end: "bottom top", scrub: true },
        });
      });
    }

    // honour a hash present on load, once layout has settled
    const hash = window.location.hash.slice(1);
    const hashTimer = window.setTimeout(() => {
      ScrollTrigger.refresh();
      if (hash && document.getElementById(hash)) scrollToId(hash);
    }, 300);
    document.fonts?.ready.then(() => ScrollTrigger.refresh()).catch(() => {});

    return () => {
      window.clearTimeout(hashTimer);
      document.removeEventListener("click", onClick);
      io?.disconnect();
      ctx.revert();
      if (tick) gsap.ticker.remove(tick);
      lenis?.destroy();
      setLenis(null);
    };
  }, []);

  return <>{children}</>;
}
