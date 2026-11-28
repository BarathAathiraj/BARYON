import { navigation } from "@/data/navigation";
import { projects } from "@/data/projects";
import { profile } from "@/data/profile";

/** Everything tunable about the companion lives here. */
export const companionConfig = {
  /** The mascot. `name` is the terminal title, `label` tags its messages. */
  name: "NIGHT SENTINEL",
  label: "Sentinel",
  greeting: "Welcome. I'm your guide to this portfolio. Ask me anything.",
  suggestions: [`Who is ${profile.shortName.split(" ")[0]}?`, "Show me the AI projects", "What is RAG?"],

  /** Frontend → Next.js route. The route proxies to your LLM backend. */
  endpoint: "/api/assistant/chat",
  /** Abort a request if the stream is silent for this long. */
  clientIdleTimeoutMs: 45_000,
  maxMessageLength: 2000,

  /** Stage size in CSS px; the 3D figure stands ~110px tall inside it. */
  stage: { w: 240, h: 200, ground: 16 },
  mobileScale: 0.74,
  mobileBreakpoint: 680,

  dragThresholdPx: 9,
  /** Touch must rest this long before a drag starts, so scrolling survives. */
  longPressMs: 320,
  keyboardStepPx: 48,
  inactivityMs: 75_000,
  storageKey: "baryon.companion.position.v1",
};

/** Section / project ids the assistant is allowed to navigate to. */
export const NAV_TARGETS: Record<string, string> = {
  ...Object.fromEntries(navigation.map((n) => [n.id, n.label])),
  expertise: "Technical Expertise",
  ...Object.fromEntries(projects.map((p) => [p.id, p.title])),
};
