"use client";

import { useCallback, useRef, useState } from "react";
import { projects, type Project } from "@/data/projects";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { ProjectCard } from "@/components/shared/ProjectCard";
import { ProjectDetail } from "@/components/shared/ProjectDetail";

export function Projects() {
  const [selected, setSelected] = useState<Project | null>(null);
  const opener = useRef<HTMLElement | null>(null);

  const open = useCallback((p: Project, el: HTMLElement) => {
    opener.current = el;
    setSelected(p);
  }, []);
  const close = useCallback(() => {
    setSelected(null);
    opener.current?.focus({ preventScroll: true });
  }, []);

  return (
    <section id="projects" className="section" aria-labelledby="projects-title">
      <SectionHeading
        index="03"
        label="Selected Projects"
        aside={`${String(projects.length).padStart(2, "0")} case studies`}
        id="projects-title"
        title={<>Production AI, engineered end to end.</>}
      />
      <div className="grid gap-5">
        {projects.map((p) => (
          <div key={p.id} data-reveal>
            <ProjectCard project={p} onOpen={open} />
          </div>
        ))}
      </div>
      {selected && <ProjectDetail key={selected.id} project={selected} onClose={close} />}
    </section>
  );
}
