import { companionConfig } from "../config/companionConfig";
import type { AssistantMode, ChatRequest, StreamEvent } from "../types/chat";
import { createSseParser } from "./sse";

export class AssistantError extends Error {
  constructor(message: string, public retryable = true) {
    super(message);
    this.name = "AssistantError";
  }
}

/** Asks the route whether a real backend is configured. */
export async function fetchAssistantMode(signal?: AbortSignal): Promise<AssistantMode> {
  try {
    const res = await fetch(companionConfig.endpoint, { signal });
    const body = (await res.json()) as { mode?: string };
    return body.mode === "live" ? "live" : body.mode === "mock" ? "mock" : "unknown";
  } catch {
    return "unknown";
  }
}

/**
 * POSTs a message and streams the reply. Resolves when the stream ends;
 * rejects with AssistantError on HTTP or transport failure. An `error`
 * event from the server is delivered through `onEvent`, not thrown.
 */
export async function streamChat(request: ChatRequest, signal: AbortSignal, onEvent: (event: StreamEvent) => void) {
  let res: Response;
  try {
    res = await fetch(companionConfig.endpoint, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "text/event-stream" },
      body: JSON.stringify(request),
      signal,
    });
  } catch (err) {
    if (signal.aborted) throw err;
    throw new AssistantError("Couldn't reach the assistant. Check your connection.");
  }
  if (!res.ok || !res.body) {
    let message = `The assistant is unavailable (${res.status}).`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      /* non-JSON error body */
    }
    throw new AssistantError(message, res.status >= 500 || res.status === 429 || res.status === 408);
  }

  const parser = createSseParser(({ event, data }) => {
    let payload: Record<string, unknown> = {};
    try {
      payload = JSON.parse(data) as Record<string, unknown>;
    } catch {
      return; // ignore malformed frames
    }
    switch (event) {
      case "message_start":
        onEvent({ type: "message_start", id: String(payload.id ?? ""), source: payload.source === "live" ? "live" : "mock" });
        break;
      case "content_delta":
        if (typeof payload.text === "string" && payload.text) onEvent({ type: "content_delta", text: payload.text });
        break;
      case "message_complete":
        onEvent({ type: "message_complete" });
        break;
      case "error":
        onEvent({
          type: "error",
          message: typeof payload.message === "string" ? payload.message : "The assistant ran into a problem.",
          retryable: payload.retryable !== false,
        });
        break;
    }
  });

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parser.push(decoder.decode(value, { stream: true }));
  }
  parser.end();
}
