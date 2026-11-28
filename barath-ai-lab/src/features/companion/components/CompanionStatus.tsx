import type { CompanionState } from "../state/companionMachine";
import type { AssistantMode } from "../types/chat";

/** The small status line under the terminal title. */
export function CompanionStatus({ state, mode }: { state: CompanionState; mode: AssistantMode }) {
  let label = "System online";
  let tone: "ok" | "busy" | "warn" | "err" = "ok";
  if (state === "thinking") { label = "Thinking"; tone = "busy"; }
  else if (state === "speaking") { label = "Transmitting"; tone = "busy"; }
  else if (state === "error") { label = "Link error"; tone = "err"; }
  else if (mode === "mock") { label = "Mock mode · no model connected"; tone = "warn"; }
  return (
    <p className="chat-status" data-tone={tone}>
      <span className="chat-status__dot" aria-hidden />
      {label}
    </p>
  );
}
