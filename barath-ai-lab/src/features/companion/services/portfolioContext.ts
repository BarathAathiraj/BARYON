import { profile } from "@/data/profile";
import { projects } from "@/data/projects";
import { domains, skillCategories } from "@/data/skills";
import { achievements, certifications, education, experience } from "@/data/experience";

/**
 * Portfolio context adapter.
 *
 * Builds the assistant's knowledge of the site from the same data files
 * the pages render — nothing is written here by hand, so the assistant
 * can only ever state what the portfolio itself states.
 */
export function buildPortfolioContext(): string {
  const lines: string[] = [];
  lines.push(`# ${profile.name} — ${profile.role}`);
  lines.push(`Location: ${profile.location}`);
  lines.push(`Summary: ${profile.about.subtitle}`);
  profile.about.paragraphs.forEach((p) => lines.push(p));

  lines.push("\n## Contact");
  if (profile.contact.email) lines.push(`Email: ${profile.contact.email}`);
  if (profile.contact.linkedin) lines.push(`LinkedIn: ${profile.contact.linkedin}`);
  if (profile.contact.github) lines.push(`GitHub: ${profile.contact.github}`);
  lines.push(profile.contact.resume ? `Resume: ${profile.contact.resume}` : "Resume: not published on the site; ask by email.");

  lines.push("\n## Skills");
  skillCategories.forEach((c) => lines.push(`${c.title}: ${c.skills.join(", ")}`));
  lines.push(`Domains: ${domains.join(", ")}`);

  lines.push("\n## Projects");
  projects.forEach((p) => {
    lines.push(`### ${p.title} (${p.category}) [section id: ${p.id}]`);
    lines.push(p.summary);
    lines.push(`Problem: ${p.problem}`);
    lines.push(`Approach: ${p.approach}`);
    lines.push(`Pipeline: ${p.architecture.join(" → ")}`);
    lines.push(`Stack: ${p.stack.join(", ")}`);
    if (p.outcomes?.length) lines.push(`Outcomes: ${p.outcomes.join(" ")}`);
  });

  lines.push("\n## Experience");
  experience.forEach((e) => {
    lines.push(`### ${e.role}, ${e.organization} (${e.dates})`);
    e.responsibilities.forEach((r) => lines.push(`- ${r}`));
  });
  lines.push(`\nEducation: ${education.degree}, ${education.school} (${education.dates})`);
  lines.push(`Certifications: ${certifications.map((c) => `${c.name} (${c.issuer}, ${c.year})`).join("; ")}`);
  lines.push(`Achievements: ${achievements.map((a) => `${a.title} — ${a.detail}`).join(" ")}`);

  lines.push(`\n## About the name "${profile.wordmark.primary}"`);
  profile.baryon.paragraphs.forEach((p) => lines.push(p));
  return lines.join("\n");
}
