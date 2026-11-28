"use client";

import type { Project } from "@/data/projects";
import { PlusIcon } from "@/components/shared/Icons";

/** Monochrome pipeline schematic drawn from the project's architecture. */
export function Schematic({ stages, className }: { stages: string[]; className?: string }) {
  const n = stages.length;
  const W = 320, H = 120;
  const pts = stages.map((_, i) => ({
    x: 16 + (i * (W - 32)) / Math.max(1, n - 1),
    y: H / 2 + (i % 2 === 0 ? -22 : 22) * (i === 0 || i === n - 1 ? 0.4 : 1),
  }));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} fill="none" stroke="currentColor" strokeWidth="1" aria-hidden>
      {pts.slice(0, -1).map((p, i) => {
        const q = pts[i + 1];
        const mx = (p.x + q.x) / 2;
        return <path key={i} pathLength={1} d={`M${p.x} ${p.y} C${mx} ${p.y} ${mx} ${q.y} ${q.x} ${q.y}`} />;
      })}
      {pts.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r={i === n - 1 ? 5 : 3} fill="#050505" />
          {i === n - 1 && <circle cx={p.x} cy={p.y} r={1.8} fill="#ff2b4e" stroke="none" />}
        </g>
      ))}
    </svg>
  );
}

export function ProjectCard({ project, onOpen }: { project: Project; onOpen: (p: Project, el: HTMLElement) => void }) {
  return (
    <button
      type="button"
      id={project.id}
      className="project-card"
      aria-haspopup="dialog"
      aria-label={`${project.title} — open case study`}
      onClick={(e) => onOpen(project, e.currentTarget)}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}
    >
      <span className="relative flex items-start justify-between gap-6">
        <span className="label">
          <span className="text-neon-blue">{project.index}</span>
          <span className="mx-3 text-faint">/</span>
          {project.category}
          {project.status && <span className="ml-3 whitespace-nowrap text-faint">[ {project.status} ]</span>}
        </span>
        <PlusIcon className="open-cue h-6 w-6 flex-none text-ink" />
      </span>

      <span className="relative mt-10 grid items-end gap-8 md:mt-16 md:grid-cols-12">
        <span className="block md:col-span-7">
          <span className="display block text-[clamp(28px,3.6vw,52px)] text-ink">{project.title}</span>
          <span className="mt-5 block max-w-[52ch] text-[15px] leading-[1.7] text-soft">{project.summary}</span>
          <span className="mt-7 flex flex-wrap gap-2">
            {project.stack.map((s) => (
              <span key={s} className="chip">{s}</span>
            ))}
          </span>
        </span>
        <span className="hidden md:col-span-5 md:block">
          <Schematic stages={project.architecture} className="schematic w-full" />
          <span className="label mt-3 flex justify-between">
            <span>{project.architecture[0]}</span>
            <span>{project.architecture[project.architecture.length - 1]}</span>
          </span>
        </span>
      </span>
    </button>
  );
}
