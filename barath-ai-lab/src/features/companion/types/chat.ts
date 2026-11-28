export type ChatRole = "user" | "assistant" | "note";

/** Where an assistant message came from. "mock" is never a real model. */
export type MessageSource = "live" | "mock" | "local";

export type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
  status: "streaming" | "done" | "error" | "stopped";
  source?: MessageSource;
  error?: string;
  retryable?: boolean;
};

/** Body of POST /api/assistant/chat */
export type ChatRequest = {
  session_id: string;
  message: string;
  context: { page: string; section: string };
  /** Earlier turns of this session, oldest first (kept client-side). */
  history?: { role: "user" | "assistant"; content: string }[];
};

/** Server-Sent Events emitted by POST /api/assistant/chat */
export type StreamEvent =
  | { type: "message_start"; id: string; source: "live" | "mock" }
  | { type: "content_delta"; text: string }
  | { type: "message_complete" }
  | { type: "error"; message: string; retryable: boolean };

export type AssistantMode = "live" | "mock" | "unknown";
