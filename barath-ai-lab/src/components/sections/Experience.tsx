import { achievements, certifications, education, experience } from "@/data/experience";
import { SectionHeading } from "@/components/shared/SectionHeading";

export function Experience() {
  return (
    <section id="experience" className="section" aria-labelledby="experience-title">
      <SectionHeading index="05" label="Experience" id="experience-title" title={<>Where the work happened.</>} />
      <ol className="m-0 list-none p-0">
        {experience.map((item, i) => (
          <li key={`${item.role}-${i}`} className="relative grid gap-6 border-t border-line py-10 md:grid-cols-12 md:gap-8 md:py-14" data-reveal>
            <div className="md:col-span-3">
              <p className="m-0 font-mono text-[13px] tracking-[0.06em] text-ink">{item.dates}</p>
              {item.placeholder && (
                <p className="label mt-3 inline-block border border-line px-2 py-1 text-faint">Placeholder</p>
              )}
            </div>
            <div className="md:col-span-5">
              <h3 className="display m-0 text-[clamp(24px,2.6vw,36px)] text-ink">{item.role}</h3>
              <p className="mt-2 text-[15px] text-mute">{item.organization}</p>
              <ul className="mt-6 list-none space-y-3 p-0">
                {item.responsibilities.map((r) => (
                  <li key={r} className="relative pl-6 text-[15px] leading-[1.7] text-soft">
                    <span className="absolute top-[0.85em] left-0 h-px w-3 bg-mute" aria-hidden />
                    {r}
                  </li>
                ))}
              </ul>
            </div>
            <div className="md:col-span-4 md:pl-8">
              <p className="label mb-4">Technical areas</p>
              <div className="flex flex-wrap gap-2">
                {item.areas.map((a) => (
                  <span key={a} className="chip">{a}</span>
                ))}
              </div>
              {item.highlights && item.highlights.length > 0 && (
                <>
                  <p className="label mt-8 mb-3">Highlights</p>
                  <ul className="m-0 list-none p-0">
                    {item.highlights.map((h) => (
                      <li key={h} className="border-b border-line py-3 text-[14px] text-ink">{h}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </li>
        ))}
      </ol>
      <div className="grid gap-6 border-t border-line py-10 md:grid-cols-12 md:gap-8 md:py-14" data-reveal>
        <p className="m-0 font-mono text-[13px] tracking-[0.06em] text-ink md:col-span-3">{education.dates}</p>
        <div className="md:col-span-9">
          <p className="label mb-3">Education</p>
          <h3 className="display m-0 max-w-[26ch] text-[clamp(22px,2.3vw,32px)] text-ink">{education.degree}</h3>
          <p className="mt-2 text-[15px] text-mute">{education.school}</p>
        </div>
      </div>

      <div className="grid gap-12 border-t border-line pt-10 md:grid-cols-2 md:gap-16 md:pt-14">
        <div data-reveal>
          <p className="label mb-5">Certifications</p>
          <ul className="m-0 list-none border-t border-line-strong p-0">
            {certifications.map((c) => (
              <li key={c.name} className="flex items-baseline justify-between gap-6 border-b border-line py-4">
                <span>
                  <span className="block text-[15px] text-ink">{c.name}</span>
                  <span className="mt-1 block text-[13px] text-mute">{c.issuer}</span>
                </span>
                <span className="font-mono text-[12px] text-soft">{c.year}</span>
              </li>
            ))}
          </ul>
        </div>
        <div data-reveal>
          <p className="label mb-5">Achievements</p>
          <ul className="m-0 list-none border-t border-line-strong p-0">
            {achievements.map((a) => (
              <li key={a.title} className="border-b border-line py-4">
                <span className="block text-[15px] text-ink">{a.title}</span>
                <span className="mt-1.5 block text-[13px] leading-[1.7] text-mute">{a.detail}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
