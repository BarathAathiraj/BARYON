/** Technical expertise — taken from the résumé's Skills & Technologies. */
export type SkillCategory = {
  id: string;
  title: string;
  skills: string[];
};

export const skillCategories: SkillCategory[] = [
  {
    id: "genai",
    title: "Generative AI",
    skills: [
      "Large Language Models",
      "RAG",
      "Agentic Systems",
      "Multi-Model Orchestration",
      "Prompt Engineering",
      "Guardrails",
      "Embeddings",
      "Hybrid Search",
    ],
  },
  {
    id: "stack",
    title: "GenAI Stack",
    skills: [
      "AWS Bedrock",
      "Claude Sonnet / Haiku",
      "Amazon Titan",
      "OpenAI GPT-4o",
      "Google Gemini",
      "LangChain",
      "Milvus",
    ],
  },
  {
    id: "backend",
    title: "Backend & Cloud",
    skills: [
      "Python",
      "FastAPI",
      "SQLAlchemy",
      "PostgreSQL",
      "Docker · nginx",
      "AWS S3 · RDS · EC2",
      "React · TypeScript",
      "pytest",
    ],
  },
  {
    id: "ml",
    title: "ML & Data",
    skills: [
      "PySpark",
      "Databricks",
      "Scikit-learn",
      "CatBoost",
      "XGBoost",
      "Pandas · NumPy",
      "Feature Engineering",
      "SQL",
    ],
  },
];

/** Domain knowledge, shown as a strip beneath the skill columns. */
export const domains: string[] = [
  "Clinical trials",
  "CDISC CDASH / SDTM",
  "USDM",
  "ICH GCP",
  "Informed consent",
  "Pharma MLR review",
  "Life sciences",
];
