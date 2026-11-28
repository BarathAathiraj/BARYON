"use client";

import { useEffect, useRef } from "react";
import { navigation } from "@/data/navigation";
import { profile } from "@/data/profile";
import { EASE, gsap, registerGsap } from "@/lib/animation";
import { useMenu } from "@/lib/menu-context";
import { lockScroll, prefersReducedMotion, scrollToId } from "@/lib/scroll";
import { PlusIcon } from "@/components/shared/Icons";
import { Wordmark } from "@/components/shared/Wordmark";

/** Fullscreen navigation, opened by the plus control. */
export function NavigationOverlay() {
  const { open, setOpen } = useMenu();
  const root = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const first = useRef(true);

  useEffect(() => {
    registerGsap();
    const el = root.current;
    if (!el) return;
    if (first.current) {
      first.current = false;
      if (!open) return;
    }
    const reduced = prefersReducedMotion();
    const items = el.querySelectorAll("[data-nav-item]");
    gsap.killTweensOf([el, items]);

    if (open) {
      opener.current = document.activeElement as HTMLElement | null;
      lockScroll(true);
      el.removeAttribute("inert");
      gsap.set(el, { visibility: "visible" });
      gsap.to(el, { opacity: 1, duration: reduced ? 0 : 0.55, ease: "power2.out" });
      gsap.fromTo(
        items,
        { opacity: 0, y: reduced ? 0 : 36 },
        { opacity: 1, y: 0, duration: reduced ? 0 : 1, stagger: reduced ? 0 : 0.06, delay: reduced ? 0 : 0.12, ease: EASE.out },
      );
      el.querySelector<HTMLElement>("a[data-nav-link]")?.focus({ preventScroll: true });
    } else {
      lockScroll(false);
      el.setAttribute("inert", "");
      gsap.to(el, {
        opacity: 0,
        duration: reduced ? 0 : 0.45,
        ease: "power2.inOut",
        onComplete: () => { gsap.set(el, { visibility: "hidden" }); },
      });
      opener.current?.focus?.({ preventScroll: true });
    }
  }, [open]);

  // Escape closes; Tab stays inside the dialog
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpen(false); return; }
      if (e.key !== "Tab" || !root.current) return;
      const f = Array.from(root.current.querySelectorAll<HTMLElement>("a[href],button"));
      if (!f.length) return;
      const firstEl = f[0], lastEl = f[f.length - 1];
      if (e.shiftKey && document.activeElement === firstEl) { e.preventDefault(); lastEl.focus(); }
      else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); firstEl.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    setOpen(false);
    // let the scroll lock release before travelling
    window.setTimeout(() => scrollToId(id), 60);
  };

  const { contact } = profile;

  return (
    <div
      ref={root}
      id="site-navigation"
      className="nav-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Site navigation"
      data-lenis-prevent
      inert
    >
      <div className="mx-auto flex min-h-full w-[min(1300px,86vw)] flex-col py-8 md:py-12">
        <div className="flex items-center justify-between" data-nav-item>
          <Wordmark />
          <button type="button" className="plus-btn" data-open="true" aria-label="Close navigation" onClick={() => setOpen(false)}>
            <PlusIcon />
          </button>
        </div>

        <nav aria-label="Primary" className="flex flex-1 items-center py-10">
          <ul className="nav-list m-0 list-none p-0">
            {navigation.map((item, i) => (
              <li key={item.id} data-nav-item>
                <a href={`#${item.id}`} className="nav-link" data-nav-link onClick={go(item.id)}>
                  <span className="idx">{String(i + 1).padStart(2, "0")}</span>
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex flex-wrap items-end justify-between gap-6 border-t border-line pt-6" data-nav-item>
          <p className="label">
            {profile.role} — {profile.tagline}
          </p>
          <ul className="m-0 flex list-none flex-wrap gap-x-7 gap-y-2 p-0 font-mono text-[11px] tracking-[0.1em] uppercase">
            {contact.email && <li><a className="text-link" href={`mailto:${contact.email}`}>Email</a></li>}
            {contact.github && <li><a className="text-link" href={contact.github} target="_blank" rel="noreferrer">GitHub</a></li>}
            {contact.linkedin && <li><a className="text-link" href={contact.linkedin} target="_blank" rel="noreferrer">LinkedIn</a></li>}
          </ul>
        </div>
      </div>
    </div>
  );
}
