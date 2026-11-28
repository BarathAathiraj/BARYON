import { ArrowUpRight } from "lucide-react";
import { profile } from "@/data/profile";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { MagneticLink } from "@/components/shared/MagneticLink";

export function Contact() {
  const { contact } = profile;
  const links = [
    { label: "GitHub", href: contact.github },
    { label: "LinkedIn", href: contact.linkedin },
    { label: "Resume", href: contact.resume },
  ].filter((l) => l.href);

  return (
    <section id="contact" className="section" aria-labelledby="contact-title">
      <SectionHeading index="06" label="Contact" aside="Open channel" />
      <h2
        id="contact-title"
        className="m-0 text-[clamp(44px,10.5vw,168px)] leading-[0.92] font-bold tracking-[-0.055em] text-ink uppercase"
      >
        {contact.heading.map((line, i) => (
          <span key={line} className={i === contact.heading.length - 1 ? "neon-text block w-fit" : "block"} data-reveal>
            {line}
          </span>
        ))}
      </h2>

      <div className="mt-16 grid gap-10 md:mt-24 md:grid-cols-12 md:items-end">
        <p className="max-w-[36ch] text-[16px] leading-[1.7] text-soft md:col-span-4" data-reveal>
          {contact.note}
        </p>
        <div className="md:col-span-8 md:text-right" data-reveal>
          {contact.email && (
            <a href={`mailto:${contact.email}`} className="email-link text-[clamp(20px,3.4vw,46px)] font-light tracking-[-0.03em]">
              {contact.email} <span className="arrow" aria-hidden>↗</span>
            </a>
          )}
          {links.length > 0 && (
            <ul className="m-0 mt-10 flex list-none flex-wrap gap-x-10 gap-y-4 p-0 font-mono text-[12px] tracking-[0.12em] uppercase md:justify-end">
              {links.map((l) => (
                <li key={l.label}>
                  <MagneticLink className="text-link inline-flex items-center gap-2" href={l.href} target="_blank" rel="noreferrer">
                    {l.label} <ArrowUpRight size={14} strokeWidth={1.25} />
                  </MagneticLink>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
