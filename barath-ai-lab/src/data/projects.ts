/**
 * Selected projects — built at Agilisium Consulting.
 * Optional fields (outcomes, github, demo) only render when supplied.
 */
export type Project = {
  id: string; // used as the anchor: #project-01
  index: string;
  title: string;
  category: string;
  /** Short status tag shown on the card, e.g. "Deployed". */
  status?: string;
  summary: string;
  problem: string;
  approach: string;
  /** Ordered pipeline stages — drawn as the architecture diagram. */
  architecture: string[];
  stack: string[];
  /** Only real, measured results. Leave empty to hide the block. */
  outcomes?: string[];
  github?: string;
  demo?: string;
};

export const projects: Project[] = [
  {
    id: "project-01",
    index: "01",
    title: "ConsentIQ",
    category: "Clinical · Informed consent",
    summary:
      "An informed consent form platform for clinical trials: versioned ICF generation from study sources, sentence-level source tracing, a grounded assistant, and a staged review workspace.",
    problem:
      "Informed consent forms are drafted by hand from long study documents — the Protocol, Investigator's Brochure and Lab Manual — and every sentence must stay faithful to those sources through rounds of medical, legal and regulatory review.",
    approach:
      "Generate the form across 12 canonical sections with each sentence traced to its source through Milvus hybrid retrieval. Keep every edit as a new version with a per-version JSONB change log, and constrain the assistant to stored source content with preview-before-apply rewriting — a decision made after observing factual drift in LLM rewrites.",
    architecture: ["Sources", "Retrieve", "Generate", "Trace", "Review", "PDF export"],
    stack: ["FastAPI", "React", "TypeScript", "AWS Bedrock", "Milvus", "PostgreSQL", "S3", "ReportLab"],
    outcomes: [
      "Phase 1 signed off by the client and deployed.",
      "12 canonical sections generated with sentence-level source tracing.",
      "Reviewer workspace with Medical, Legal and Regulatory stages, five roles, and comment-gated approval.",
      "Upload validation with document-type and same-study checks; major-version re-authoring of approved forms.",
    ],
  },
  {
    id: "project-02",
    index: "02",
    title: "MedRev",
    category: "Commercial · Pharma compliance",
    summary:
      "An AI compliance platform for pharma promotional material: claim extraction and classification, rubric-driven risk scoring, and branding, layout and version review.",
    problem:
      "Promotional material must clear Medical, Legal and Regulatory review before release. Checking every claim against the approved label by hand is slow, and inconsistent between reviewers.",
    approach:
      "A task-routed multi-model pipeline on AWS Bedrock — Claude Sonnet for judgment, Haiku for extraction, Titan for embeddings, GPT-4o vision for branding and layout. The LLM answers qualitative questions; Python owns the five-dimension risk score and an escalate-only compliance gate, so results stay deterministic and auditable.",
    architecture: ["Upload", "Extract claims", "Retrieve label", "Classify", "Score + gate", "Report"],
    stack: ["FastAPI", "AWS Bedrock", "Claude Sonnet / Haiku", "GPT-4o vision", "Milvus", "PostgreSQL", "S3"],
    outcomes: [
      "Batched claim classification cut LLM calls from 37 to 5 and claim-analysis time from 113.6s to 66.4s (~42% faster).",
      "Calibration cut High-risk flags from 28 to 17 on a 34-claim promo while every off-label and critical claim stayed High.",
      "Per-document locking fixed a version-review race condition; NUL-byte sanitisation stopped an endless recompute loop.",
      "Per-feature timing telemetry exposed on the status API.",
    ],
  },
  {
    id: "project-03",
    index: "03",
    title: "eCRF Builder",
    category: "Clinical · EDC study build",
    summary:
      "An EDC study-build platform that maps a protocol's Schedule of Assessments to CDASH domains, eCRF forms and SDTM — with provenance and reviewer overrides.",
    problem:
      "Turning a protocol's Schedule of Assessments into standards-compliant eCRF forms is slow, expert-driven work, and every mapping decision has to be explainable against CDISC standards.",
    approach:
      "Run a dictionary pass over 1,625 synonyms first, then send only the misses to a single batched Claude Sonnet call, tracking provenance for every mapping. A CDASH→SDTM module handles direct, derived and SUPP--/QNAM routing. The next phase is a mapping agent using vector search, LLM ranking, and confidence-based routing to human review.",
    architecture: ["Protocol SoA", "Dictionary pass", "LLM for misses", "CDASH forms", "SDTM mapping", "Reviewer override"],
    stack: ["FastAPI", "React", "PostgreSQL", "AWS Bedrock", "CDISC CDASH / SDTM", "USDM"],
    outcomes: [
      "Mapped 27 of 29 activities on a real protocol.",
      "CDASH→SDTM routing over 1,256 CDASHIG v2.3 rules.",
      "CDISC Controlled Terminology loaded: 1,227 codelists, 45,695 terms.",
      "CDASHIG import cut from 5–10 minutes to under 1 minute.",
    ],
  },
  {
    id: "project-04",
    index: "04",
    title: "Assay Catalog",
    category: "Research · Lab protocols",
    summary:
      "AI attribute extraction for lab assay protocols, where every value carries a verbatim quote and page number that is verified in code against the source.",
    problem:
      "Reading long assay protocols to fill a structured catalogue is slow and inconsistent — and an extracted value that cannot be traced to the document cannot be trusted.",
    approach:
      "Every AI value must cite a verbatim quote and page; Python verifies it with fuzzy matching and numeric checks. Ontology terms are linked to NCBI Taxonomy through the EBI OLS4 API — auto-linked only on an exact name or synonym match, otherwise offered as ranked suggestions for a person to confirm. No LLM-generated IDs.",
    architecture: ["Upload", "Classify", "Extract + cite", "Verify in Python", "Link ontology", "Review"],
    stack: ["FastAPI", "React", "AWS Bedrock", "Milvus", "PostgreSQL", "Docker", "nginx", "EC2"],
    outcomes: [
      "Evidence-grounded extraction from PDF and Word protocols, verified against the source.",
      "Ontology linking with a versioned 30-day Postgres cache.",
      "Backend and frontend containerised with health checks; backend deployed on AWS EC2.",
      "Definer / registrar approval workflow per attribute.",
    ],
  },
  {
    id: "project-05",
    index: "05",
    title: "DMP Studio",
    category: "Clinical · Data management",
    summary:
      "A workspace that drafts a clinical Data Management Plan from uploaded study documents — cited fields, visible gaps, and a three-level review loop.",
    problem:
      "A Data Management Plan is assembled by hand from many study documents; it is hard to see which sections are actually supported by a source, and review feedback is hard to track field by field.",
    approach:
      "Map uploaded sources to plan sections and report readiness per field (Ready / Partial / Gap) before any drafting. Retrieve evidence per field with hybrid search, keep every edit revisioned with optimistic concurrency, and run review at plan, section and field level with send-back comments, resubmit notes and an append-only audit log.",
    architecture: ["Sources", "Readiness", "Draft", "Review", "Approve", "Export"],
    stack: ["FastAPI", "React", "TypeScript", "PostgreSQL", "Milvus", "AWS Bedrock", "S3"],
    outcomes: [
      "10 sections and 27 fields, each with citations and per-field history.",
      "15 source document types with versioning and duplicate detection.",
      "Review at three levels — whole plan, section and field — with role-based permissions.",
      "352 backend tests passing; PDF and Markdown export of the approved plan.",
    ],
  },
  {
    id: "project-06",
    index: "06",
    title: "FinARC",
    category: "Enterprise · Finance BI",
    summary:
      "A conversational finance BI copilot: natural-language questions over multi-year organisational financial data, answered with SQL, charts and narrative.",
    problem:
      "Leadership, finance and management teams needed answers from multi-year financial data in PostgreSQL without writing SQL or waiting on an analyst.",
    approach:
      "A natural-language-to-SQL pipeline: Claude Haiku classifies the query, Titan embeddings with Milvus retrieve the relevant schema, Claude Sonnet generates the SQL, and SQLAlchemy executes it read-only. Guardrails check query intent before anything runs.",
    architecture: ["Question", "Classify", "Schema retrieval", "SQL generation", "Read-only execute", "Chart + narrative"],
    stack: ["FastAPI", "LangChain", "PostgreSQL", "Milvus", "Redis", "Plotly", "AWS Bedrock"],
    outcomes: [
      "Built and deployed as an internal analytics platform.",
      "Query and intent guardrails with read-only database access.",
      "Plotly visualisations and LLM-generated financial narratives.",
      "Redis caching and AWS Bedrock → OpenAI failover.",
    ],
  },
];
