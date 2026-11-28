import { domains, skillCategories } from "@/data/skills";
import { SectionHeading } from "@/components/shared/SectionHeading";

export function Expertise() {
  const total = skillCategories.reduce((n, c) => n + c.skills.length, 0);
  return (
    <section id="expertise" className="section" aria-labelledby="expertise-title">
      <SectionHeading
        index="02"
        label="Technical Expertise"
        aside={`${String(total).padStart(2, "0")} capabilities`}
        id="expertise-title"
        title={<>The stack behind the systems.</>}
      />
      <div className="grid gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
        {skillCategories.map((cat, ci) => (
          <div key={cat.id} data-reveal>
            <div className="mb-5 flex items-baseline justify-between">
              <h3 className="m-0 text-[17px] font-normal tracking-[-0.01em] text-ink">{cat.title}</h3>
              <span className="label">{String.fromCharCode(65 + ci)}</span>
            </div>
            <ul className="m-0 list-none border-t border-line-strong p-0">
              {cat.skills.map((skill, i) => (
                <li key={skill} className="skill">
                  <span>{skill}</span>
                  <span className="skill__tag" aria-hidden>
                    {String.fromCharCode(65 + ci)}.{String(i + 1).padStart(2, "0")} ●
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {domains.length > 0 && (
        <div className="mt-16 grid gap-5 border-t border-line pt-7 md:grid-cols-12" data-reveal>
          <p className="label m-0 md:col-span-3">Domain knowledge</p>
          <div className="flex flex-wrap gap-2 md:col-span-9">
            {domains.map((d) => (
              <span key={d} className="chip">{d}</span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
