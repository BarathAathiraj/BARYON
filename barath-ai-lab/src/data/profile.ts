/**
 * Central profile configuration.
 * Everything personal on the site is read from here — edit this file,
 * not the components. Content is taken from the résumé (Nov 2026).
 */
export const profile = {
  name: "Barath Aathiraj K",
  shortName: "Barath Aathiraj",
  // secondary is optional: set e.g. "AI LAB" to render "BARYON / AI LAB".
  wordmark: { primary: "BARYON", secondary: "" },
  role: "AI / ML Engineer",
  tagline: "Building intelligence",
  location: "Chennai, India",
  year: "2026",

  hero: {
    // Lines are broken deliberately — keep them short.
    left: ["Research &", "Experimenta", "tion"],
    right: ["Production", "AI", "projects"],
    // Two-line telemetry, bottom-left of the hero frame — Chennai, India.
    meta: ["13.0827° N", "80.2707° E"],
    // Optional two-line text for the bottom-right corner. [] hides it.
    metaRight: [] as string[],
    // true: the hero fills the whole window. false: floating rounded frame.
    fullscreen: true,
  },

  about: {
    heading: "I engineer intelligent systems that solve real-world problems.",
    subtitle:
      "AI/ML Engineer specialising in production GenAI systems, LLM orchestration, RAG, and AI-powered applications.",
    paragraphs: [
      "At Agilisium Consulting I build and deploy FastAPI services on AWS Bedrock across clinical trials, pharma compliance, life sciences, and financial analytics — with hands-on work in vector search, agentic workflows, multi-model architectures, and LLM-powered automation.",
      "Most of that work lives in regulated domains, so the engineering is built around trust: every generated value traces back to its source, the model handles judgment while Python owns scoring and gating, and anything AI writes into a document is previewed before it is applied.",
      "My degree is in Computer Science and Medical Engineering, which is why I gravitate to problems where software meets clinical and scientific work.",
    ],
    // Small factual grid. Leave value empty ("") to hide a row.
    facts: [
      { label: "Focus", value: "Production GenAI · RAG · Agents" },
      { label: "Currently", value: "Agilisium Consulting" },
      { label: "Based in", value: "Chennai, India" },
      { label: "Education", value: "B.Tech, CS & Medical Engineering" },
    ],
  },

  // "Why BARYON?" — the section the header logo links to.
  baryon: {
    title: "Why BARYON?",
    paragraphs: [
      "In physics, a baryon is a composite subatomic particle formed from three valence quarks bound together by the strong nuclear force.",
      "Protons and neutrons are two familiar examples. Though built from fundamental constituents, their interactions contribute to the structure of the matter that makes up our universe.",
      "Inspired by this idea, BARYON represents my approach to engineering: exploring fundamental concepts, understanding how individual components interact, and bringing them together to create something more complex.",
      "As an AI/ML engineer, this is what drives my work — experimenting with ideas, exploring algorithms, building intelligent systems, and transforming research into practical applications.",
      "BARYON is my personal space to explore, experiment, build and discover.",
    ],
    closing: "From fundamental ideas to intelligent systems.",
  },

  contact: {
    heading: ["LET'S BUILD", "WHAT'S NEXT."],
    note: "Have a system that needs to think — and needs to be trusted? I'd like to hear about it.",
    // Leave any value as "" to hide that link.
    email: "barathaathiraj33@gmail.com",
    github: "", // add your GitHub profile URL
    linkedin: "https://www.linkedin.com/in/barathaathiraj",
    resume: "", // e.g. "/resume.pdf" — place the file in /public
  },
};

export type Profile = typeof profile;
