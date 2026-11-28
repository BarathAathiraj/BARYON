import { profile } from "@/data/profile";
import { SectionHeading } from "@/components/shared/SectionHeading";

export function About() {
  const { about } = profile;
  const facts = about.facts.filter((f) => f.value);
  return (
    <section id="about" className="section" aria-labelledby="about-title">
      <SectionHeading index="01" label="About" aside={profile.role} />
      <h2 id="about-title" className="display max-w-[17ch] text-[clamp(36px,6.2vw,92px)] text-ink" data-reveal>
        {about.heading}
      </h2>

      <div className="mt-14 grid gap-12 md:mt-24 md:grid-cols-12 md:gap-8">
        <p className="label md:col-span-3" data-reveal>
          Profile
        </p>
        <div className="md:col-span-5">
          <p className="text-[clamp(18px,1.7vw,24px)] leading-[1.45] text-ink" data-reveal>
            {about.subtitle}
          </p>
          {about.paragraphs.map((p) => (
            <p key={p.slice(0, 32)} className="mt-6 max-w-[58ch] text-[15px] leading-[1.8] text-soft" data-reveal>
              {p}
            </p>
          ))}
        </div>
        {facts.length > 0 && (
          <dl className="m-0 md:col-span-4 md:pl-8">
            {facts.map((f) => (
              <div key={f.label} className="flex items-baseline justify-between gap-6 border-b border-line py-4 first:border-t" data-reveal>
                <dt className="label">{f.label}</dt>
                <dd className="m-0 text-right text-[14px] text-ink">{f.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}
