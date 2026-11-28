import { profile } from "@/data/profile";
import { LineArrow } from "@/components/shared/Icons";

/** The two monospaced headings flanking the sphere. */
export function HeroTypography() {
  const { left, right } = profile.hero;
  return (
    <>
      <a href="#lab" className="hero-side hero-side--left" data-hero aria-label={`${left.join(" ")} — go to the AI Lab`}>
        {left.map((line) => (
          <span key={line} className="line" aria-hidden>
            {line}
          </span>
        ))}
        <LineArrow direction="left" className="hero-side__arrow" />
      </a>
      <a href="#projects" className="hero-side hero-side--right" data-hero aria-label={`${right.join(" ")} — go to selected projects`}>
        {right.map((line) => (
          <span key={line} className="line" aria-hidden>
            {line}
          </span>
        ))}
        <LineArrow direction="right" className="hero-side__arrow" />
      </a>
    </>
  );
}
