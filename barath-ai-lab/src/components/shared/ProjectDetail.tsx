"use client";

import { useEffect, useRef } from "react";
import { ArrowUpRight, X } from "lucide-react";
import type { Project } from "@/data/projects";
import { EASE, gsap, registerGsap } from "@/lib/animation";
import { lockScroll, prefersReducedMotion } from "@/lib/scroll";

type Props = { project: Project; onClose: () => void };

/** Slide-in case-study view. */
export function ProjectDetail({ project, onClose }: Props) {
  const panel = useRef<HTMLDivElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const closing = useRef(false);

  const close = () => {
    if (closing.current) return;
    closing.current = true;
    const reduced = prefersReducedMotion();
    gsap.to(backdrop.current, { opacity: 0, duration: reduced ? 0 : 0.4 });
    gsap.to(panel.current, { xPercent: 100, duration: reduced ? 0 : 0.6, ease: EASE.inOut, onComplete: onClose });
  };

  useEffect(() => {
    registerGsap();
    const reduced = prefersReducedMotion();
    lockScroll(true);
    const ctx = gsap.context(() => {
      gsap.set(panel.current, { x: 0, xPercent: 100 });
      gsap.to(backdrop.current, { opacity: 1, duration: reduced ? 0 : 0.5 });
      gsap.to(panel.current, { xPercent: 0, duration: reduced ? 0 : 0.9, ease: EASE.out });
      gsap.fromTo(
        "[data-detail]",
        { opacity: 0, y: reduced ? 0 : 20 },
        { opacity: 1, y: 0, duration: reduced ? 0 : 0.9, stagger: reduced ? 0 : 0.06, delay: reduced ? 0 : 0.25, ease: EASE.out },
      );
    }, panel);
    panel.current?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "Tab" && panel.current) {
        const f = Array.from(panel.current.querySelectorAll<HTMLElement>("a[href],button"));
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      lockScroll(false);
      ctx.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const outcomes = (project.outcomes ?? []).filter(Boolean);

  return (
    <>
      <div ref={backdrop} className="detail-backdrop" onClick={close} aria-hidden />
      <div
        ref={panel}
        className="detail-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-title"
        data-lenis-prevent
      >
        <div className="px-6 py-7 sm:px-12 sm:py-10">
          <div className="flex items-center justify-between">
            <p className="label">
              <span className="text-neon-blue">{project.index}</span>
              <span className="mx-3 text-faint">/</span>
              Case study
              {project.status && <span className="ml-3 whitespace-nowrap text-faint">[ {project.status} ]</span>}
            </p>
            <button
              type="button"
              onClick={close}
              aria-label="Close case study"
              className="grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-line bg-transparent text-ink transition-colors hover:bg-white hover:text-black"
            >
              <X size={18} strokeWidth={1.25} />
            </button>
          </div>

          <h3 id="detail-title" className="display mt-12 text-[clamp(32px,5vw,56px)] text-ink" data-detail>
            {project.title}
          </h3>
          <p className="mt-5 max-w-[56ch] text-[17px] leading-[1.6] text-soft" data-detail>
            {project.summary}
          </p>

          <div className="mt-12 border-t border-line" data-detail>
            <Row label="Problem">{project.problem}</Row>
            <Row label="Approach">{project.approach}</Row>
          </div>

          <div className="mt-12" data-detail>
            <p className="label mb-6">Architecture overview</p>
            <ol className="m-0 grid list-none grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line p-0 sm:grid-cols-3">
              {project.architecture.map((stage, i) => (
                <li key={stage} className="bg-[#050505] p-4">
                  <span className="label block text-faint">{String(i + 1).padStart(2, "0")}</span>
                  <span className="mt-6 block text-[14px] text-ink">{stage}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-12" data-detail>
            <p className="label mb-5">Technology</p>
            <div className="flex flex-wrap gap-2">
              {project.stack.map((s) => (
                <span key={s} className="chip">{s}</span>
              ))}
            </div>
          </div>

          {outcomes.length > 0 && (
            <div className="mt-12" data-detail>
              <p className="label mb-5">Outcomes</p>
              <ul className="m-0 list-none p-0">
                {outcomes.map((o) => (
                  <li key={o} className="border-b border-line py-3 text-[15px] text-ink">{o}</li>
                ))}
              </ul>
            </div>
          )}

          {(project.github || project.demo) && (
            <div className="mt-12 flex flex-wrap gap-8 font-mono text-[12px] tracking-[0.1em] uppercase" data-detail>
              {project.github && (
                <a className="text-link inline-flex items-center gap-2" href={project.github} target="_blank" rel="noreferrer">
                  Source on GitHub <ArrowUpRight size={14} strokeWidth={1.25} />
                </a>
              )}
              {project.demo && (
                <a className="text-link inline-flex items-center gap-2" href={project.demo} target="_blank" rel="noreferrer">
                  Live demo <ArrowUpRight size={14} strokeWidth={1.25} />
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-3 border-b border-line py-6 sm:grid-cols-[140px_1fr]">
      <p className="label m-0 pt-1">{label}</p>
      <p className="m-0 text-[15px] leading-[1.75] text-ink">{children}</p>
    </div>
  );
}
