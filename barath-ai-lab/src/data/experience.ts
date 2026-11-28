/** Experience, education, certifications and achievements — from the résumé. */
export type ExperienceItem = {
  role: string;
  organization: string;
  dates: string;
  responsibilities: string[];
  areas: string[];
  highlights?: string[];
  placeholder?: boolean;
};

export const experience: ExperienceItem[] = [
  {
    role: "Trainee — AI/ML Engineer",
    organization: "Agilisium Consulting · Chennai, India",
    dates: "Sep 2025 — Present",
    responsibilities: [
      "Build and deploy production GenAI systems — FastAPI services on AWS Bedrock — across clinical trials, pharma compliance, life sciences research, and enterprise finance.",
      "Design evidence-grounded generation and extraction: sentence-level source tracing, verbatim-quote verification in Python, and hybrid retrieval over Milvus.",
      "Architect multi-model LLM pipelines where the model handles judgment and Python owns scoring, gating and validation.",
      "Ship the reviewer-facing side too: React workspaces with staged review, roles, and comment-gated approval.",
    ],
    areas: ["GenAI", "RAG", "Multi-model orchestration", "FastAPI", "AWS Bedrock", "Milvus", "React"],
    highlights: ["ConsentIQ", "MedRev", "eCRF Builder", "Assay Catalog", "DMP Studio", "FinARC"],
  },
  {
    role: "Data Engineer Intern",
    organization: "Agilisium Consulting",
    dates: "May 2025 — Sep 2025",
    responsibilities: [
      "Graduation project — Decoding Genetic Variants: turned the ClinVar variant summary dataset (1.7M+ variants) into a clinical decision support system using PySpark on Databricks with a Medallion architecture.",
      "Trained a CatBoost classifier predicting variant pathogenicity, served through a Flask API with Gemini-generated phenotype-specific recommendations.",
      "Built “Agentic Mentor”, an AI knowledge assistant unifying GitHub, Jira, Confluence and Slack into context-aware answers, at Think Solution 2.0 — a 34-hour internal hackathon.",
      "Completed a 100-day full-stack data boot-camp — SQL, Python, Spark/PySpark, Databricks, AWS and life-sciences fundamentals — graduating Summa Cum Laude with the Gold Medal.",
    ],
    areas: ["PySpark", "Databricks", "CatBoost", "Flask", "Google Gemini API"],
    highlights: ["Summa Cum Laude — Gold Medal, internship boot-camp"],
  },
];

export const education = {
  degree: "Bachelor of Technology, Computer Science and Medical Engineering",
  school: "Sri Ramachandra Institute of Higher Education and Research",
  dates: "Jul 2021 — Jul 2025",
};

export const certifications: { name: string; issuer: string; year: string }[] = [
  { name: "Claude Certified Architect – Foundations", issuer: "Anthropic · Early Adopter cohort", year: "2026" },
  { name: "AWS Certified AI Practitioner (AIF-C01)", issuer: "Amazon Web Services", year: "2026" },
  { name: "AWS Certified Cloud Practitioner (CLF-C02)", issuer: "Amazon Web Services", year: "2026" },
  { name: "Databricks Certified Data Engineer Associate", issuer: "Databricks", year: "2025" },
  { name: "Google Data Analytics Professional Certificate", issuer: "Google", year: "2025" },
];

export const achievements: { title: string; detail: string }[] = [
  {
    title: "Summa Cum Laude — Gold Medal",
    detail: "Awarded for the internship boot-camp at Agilisium Consulting (May – Sep 2025).",
  },
  {
    title: "Claude Certified Architect – Foundations",
    detail: "Early Adopter cohort — the first group worldwide to complete the certification.",
  },
  {
    title: "Agentic Ethereum Hackathon India",
    detail:
      "Built “Raise Vote Fix”, an anonymous public-complaint reporting and voting application, from concept to working demo in a continuous 30-hour build with a four-person team (Reskilll · Scaler School of Technology, Jul 2025).",
  },
  {
    title: "redBus Data Decode Hackathon 2025",
    detail:
      "Ranked 78th of 694 teams (top 12%) on the private leaderboard in a demand-forecasting challenge (Analytics Vidhya × redBus).",
  },
];
