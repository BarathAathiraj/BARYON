import { profile } from "@/data/profile";
import { projects } from "@/data/projects";
import { skillCategories } from "@/data/skills";
import { certifications, experience } from "@/data/experience";

/**
 * MOCK BACKEND — development stand-in used only when no LLM backend is
 * configured. It is a keyword lookup over the site's own data, NOT a
 * language model: it cannot answer general questions, and every reply it
 * produces is labelled "MOCK" in the chat UI.
 */
export function mockReply(message: string): string {
  const q = message.toLowerCase();
  const first = profile.shortName.split(" ")[0];
  const has = (...words: string[]) => words.some((w) => q.includes(w));

  const named = projects.find((p) => q.includes(p.title.toLowerCase()));
  if (named) {
    return `**${named.title}** — ${named.summary}\n\n**Approach:** ${named.approach}\n\n**Stack:** ${named.stack.join(", ")}\n\n[[go:${named.id}]]`;
  }
  if (has("who are you", "your name", "what are you")) {
    return "I'm the night-shift intelligence around here — the portfolio's AI companion. Right now I'm running in mock mode, so I can only look things up in the site's own data.";
  }
  if (has("what can you do", "help")) {
    return "Once a model is connected: explain AI, show you the projects, or help you find something specific. In mock mode I can point you at projects, skills, experience and contact details.";
  }
  if (has("vehicle", "car", "rover", "drive")) {
    return "Right here. Close this panel and try dragging me somewhere.";
  }
  if (has("project", "built", "work on", "portfolio")) {
    return `${first}'s selected projects:\n\n${projects.map((p) => `- **${p.title}** — ${p.category}`).join("\n")}\n\n[[go:projects]]`;
  }
  if (has("genai", "generative", "llm", "rag experience", "experience with")) {
    return `${profile.about.paragraphs[0]}\n\n[[go:projects]]`;
  }
  if (has("tech", "skill", "stack", "tools", "language")) {
    return `${skillCategories.map((c) => `**${c.title}:** ${c.skills.join(", ")}`).join("\n\n")}\n\n[[go:expertise]]`;
  }
  if (has("experience", "job", "career", "work at", "company", "intern")) {
    return `${experience.map((e) => `- **${e.role}** — ${e.organization} (${e.dates})`).join("\n")}\n\n[[go:experience]]`;
  }
  if (has("certif")) {
    return certifications.map((c) => `- ${c.name} — ${c.issuer}, ${c.year}`).join("\n");
  }
  if (has("resume", "cv")) {
    return profile.contact.resume
      ? `The resume is here: [open resume](${profile.contact.resume}).`
      : `The resume isn't published on the site. Email ${first} at [${profile.contact.email}](mailto:${profile.contact.email}).\n\n[[go:contact]]`;
  }
  if (has("contact", "email", "reach", "hire", "linkedin")) {
    const links = [
      profile.contact.email && `[${profile.contact.email}](mailto:${profile.contact.email})`,
      profile.contact.linkedin && `[LinkedIn](${profile.contact.linkedin})`,
      profile.contact.github && `[GitHub](${profile.contact.github})`,
    ].filter(Boolean);
    return `You can reach ${first} here: ${links.join(" · ")}\n\n[[go:contact]]`;
  }
  if (has("who is", "about", first.toLowerCase(), "tell me")) {
    return `${profile.name} — ${profile.about.subtitle}\n\n[[go:about]]`;
  }
  return "I'm running in **mock mode** — no language model is connected yet, so I can't answer general questions. I can still look up this portfolio's projects, skills, experience and contact details. Try \"show me the projects\".";
}
