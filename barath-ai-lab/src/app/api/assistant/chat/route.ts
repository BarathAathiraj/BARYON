import { buildSystemPrompt } from "@/features/companion/config/assistantPrompt";
import { companionConfig } from "@/features/companion/config/companionConfig";
import { mockReply } from "@/features/companion/services/mockResponder";
import { buildPortfolioContext } from "@/features/companion/services/portfolioContext";
import { createSseParser, encodeSse } from "@/features/companion/services/sse";

/**
 * POST /api/assistant/chat — server-side proxy between the companion and
 * your LLM backend. Credentials stay here; the browser never sees them.
 *
 * Environment (all server-side):
 *   ASSISTANT_BACKEND_URL     your model endpoint. Unset → mock mode.
 *   ASSISTANT_BACKEND_KEY     optional, sent as "Authorization: Bearer …"
 *   ASSISTANT_BACKEND_FORMAT  "sentinel" (default) or "openai"
 *   ASSISTANT_MODEL           model name for the "openai" format; a comma-separated
 *                             list is tried in order when a model is rate-limited
 *   ASSISTANT_TIMEOUT_MS      upstream timeout, default 60000
 *
 * Response: text/event-stream with the events
 *   message_start {id, source}   content_delta {text}
 *   message_complete {}          error {message, retryable}
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Turn = { role: "user" | "assistant"; content: string };
type Body = { session_id: string; message: string; context: { page: string; section: string }; history: Turn[] };

const backendUrl = () => process.env.ASSISTANT_BACKEND_URL?.trim() || "";

export async function GET() {
  return Response.json({ mode: backendUrl() ? "live" : "mock" });
}

/* ---------------- validation ---------------- */

function validate(raw: unknown): Body | string {
  if (!raw || typeof raw !== "object") return "Request body must be a JSON object.";
  const r = raw as Record<string, unknown>;
  if (typeof r.message !== "string" || !r.message.trim()) return "`message` is required.";
  if (r.message.length > companionConfig.maxMessageLength) return `\`message\` is limited to ${companionConfig.maxMessageLength} characters.`;
  if (typeof r.session_id !== "string" || !/^[\w-]{1,80}$/.test(r.session_id)) return "`session_id` is required.";
  // `page_context: { section, current_url }` is accepted as an alias of `context`
  const rawCtx = r.context ?? r.page_context;
  const ctx = (rawCtx && typeof rawCtx === "object" ? rawCtx : {}) as Record<string, unknown>;
  const history: Turn[] = [];
  if (Array.isArray(r.history)) {
    for (const t of r.history.slice(-12)) {
      if (!t || typeof t !== "object") continue;
      const { role, content } = t as Record<string, unknown>;
      if ((role === "user" || role === "assistant") && typeof content === "string" && content) {
        history.push({ role, content: content.slice(0, 4000) });
      }
    }
  }
  return {
    session_id: r.session_id,
    message: r.message.trim(),
    context: {
      page: (typeof ctx.page === "string" ? ctx.page : typeof ctx.current_url === "string" ? ctx.current_url : "/").slice(0, 200),
      section: typeof ctx.section === "string" ? ctx.section.slice(0, 60) : "",
    },
    history,
  };
}

/* ---------------- light per-instance rate limit ---------------- */

const hits = new Map<string, number[]>();
function limited(key: string) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > 20;
}

/* ---------------- upstream ---------------- */

function extractText(v: unknown): string {
  if (typeof v === "string") return v;
  if (!v || typeof v !== "object") return "";
  const o = v as Record<string, unknown>;
  for (const key of ["text", "delta", "content", "token", "reply", "answer", "message", "output", "response"]) {
    if (typeof o[key] === "string") return o[key] as string;
  }
  // OpenAI-style: choices[0].delta.content / choices[0].message.content
  const choice = Array.isArray(o.choices) ? (o.choices[0] as Record<string, unknown> | undefined) : undefined;
  if (choice) {
    const d = (choice.delta ?? choice.message) as Record<string, unknown> | undefined;
    if (d && typeof d.content === "string") return d.content;
    if (typeof choice.text === "string") return choice.text;
  }
  // { delta: { text } }
  if (o.delta && typeof o.delta === "object" && typeof (o.delta as Record<string, unknown>).text === "string") {
    return (o.delta as Record<string, unknown>).text as string;
  }
  return "";
}

async function streamFromBackend(body: Body, signal: AbortSignal, emit: (event: string, data: unknown) => void) {
  const format = (process.env.ASSISTANT_BACKEND_FORMAT || "sentinel").toLowerCase();
  const portfolio = buildPortfolioContext();
  const system = buildSystemPrompt(portfolio);
  // ASSISTANT_MODEL may list several models, comma-separated. If one is
  // rate-limited (HTTP 429) the next is tried, before any text is sent.
  const models = (process.env.ASSISTANT_MODEL || "default").split(",").map((m) => m.trim()).filter(Boolean);
  const candidates = format === "openai" ? models : models.slice(0, 1);

  const headers: Record<string, string> = { "content-type": "application/json", accept: "text/event-stream, application/json" };
  if (process.env.ASSISTANT_BACKEND_KEY) headers.authorization = `Bearer ${process.env.ASSISTANT_BACKEND_KEY}`;

  let res: Response | null = null;
  for (let i = 0; i < candidates.length; i++) {
    const payload =
      format === "openai"
        ? {
            model: candidates[i],
            stream: true,
            messages: [{ role: "system", content: system }, ...body.history, { role: "user", content: body.message }],
          }
        : {
            session_id: body.session_id,
            message: body.message,
            context: body.context,
            history: body.history,
            system_prompt: system,
            portfolio_context: portfolio,
          };
    res = await fetch(backendUrl(), { method: "POST", headers, body: JSON.stringify(payload), signal });
    if (res.ok) break;
    const last = i === candidates.length - 1;
    if (res.status === 429 && !last) {
      console.warn(`[assistant] ${candidates[i]} is rate-limited, trying ${candidates[i + 1]}`);
      await res.body?.cancel().catch(() => {});
      continue;
    }
    // never forward upstream bodies: they can contain internals
    throw Object.assign(new Error(`upstream ${res.status}`), {
      retryable: res.status >= 500 || res.status === 429,
      rateLimited: res.status === 429,
    });
  }
  if (!res) throw new Error("no model configured");

  const type = res.headers.get("content-type") || "";
  if (type.includes("application/json")) {
    const text = extractText(await res.json());
    if (!text) throw new Error("upstream returned no text");
    emit("content_delta", { text });
    return;
  }
  if (!res.body) throw new Error("upstream returned no body");

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  if (type.includes("text/event-stream")) {
    let failed: { message: string; retryable: boolean } | null = null;
    const parser = createSseParser(({ event, data }) => {
      if (data === "[DONE]" || event === "message_complete" || event === "message_start") return;
      let json: unknown = data;
      try {
        json = JSON.parse(data);
      } catch {
        /* plain-text data line */
      }
      if (event === "error") {
        failed = { message: "The model backend reported an error.", retryable: true };
        return;
      }
      const text = extractText(json);
      if (text) emit("content_delta", { text });
    });
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parser.push(decoder.decode(value, { stream: true }));
      if (failed) throw Object.assign(new Error("upstream error event"), failed);
    }
    parser.end();
    return;
  }
  // anything else: treat as a raw text stream
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    const text = decoder.decode(value, { stream: true });
    if (text) emit("content_delta", { text });
  }
}

async function streamFromMock(body: Body, signal: AbortSignal, emit: (event: string, data: unknown) => void) {
  const text = mockReply(body.message);
  const pieces = text.match(/\S+\s*|\s+/g) ?? [text];
  await new Promise((r) => setTimeout(r, 450)); // lets the "thinking" state show in development
  for (const piece of pieces) {
    if (signal.aborted) return;
    emit("content_delta", { text: piece });
    await new Promise((r) => setTimeout(r, 22));
  }
}

/* ---------------- handler ---------------- */

export async function POST(req: Request) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON." }, { status: 400 });
  }
  const body = validate(raw);
  if (typeof body === "string") return Response.json({ error: body }, { status: 400 });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(ip)) return Response.json({ error: "Too many messages. Give it a minute." }, { status: 429 });

  const live = Boolean(backendUrl());
  const encoder = new TextEncoder();
  const upstream = new AbortController();
  const timeoutMs = Number(process.env.ASSISTANT_TIMEOUT_MS) || 60_000;
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    upstream.abort();
  }, timeoutMs);
  req.signal.addEventListener("abort", () => upstream.abort());

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let open = true;
      const emit = (event: string, data: unknown) => {
        if (!open) return;
        try {
          controller.enqueue(encoder.encode(encodeSse(event, data)));
        } catch {
          open = false;
        }
      };
      emit("message_start", { id: crypto.randomUUID(), source: live ? "live" : "mock" });
      try {
        if (live) await streamFromBackend(body, upstream.signal, emit);
        else await streamFromMock(body, upstream.signal, emit);
        if (!upstream.signal.aborted) emit("message_complete", {});
      } catch (err) {
        if (!req.signal.aborted) {
          console.error("[assistant] request failed:", err instanceof Error ? err.message : err);
          emit("error", {
            message: timedOut
              ? "The model took too long to answer."
              : (err as { rateLimited?: boolean })?.rateLimited
                ? "The assistant has hit its usage limit for now. Please try again later."
                : "The model backend couldn't be reached.",
            retryable: (err as { retryable?: boolean })?.retryable !== false,
          });
        }
      } finally {
        clearTimeout(timer);
        open = false;
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      }
    },
    cancel() {
      upstream.abort();
      clearTimeout(timer);
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
      "x-accel-buffering": "no",
    },
  });
}
