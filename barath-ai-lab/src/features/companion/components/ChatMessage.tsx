"use client";

import { Fragment, memo, type ReactNode } from "react";
import { scrollToId } from "@/lib/scroll";
import { companionConfig, NAV_TARGETS } from "../config/companionConfig";
import type { ChatMessage as Message } from "../types/chat";

/* ------------------------------------------------------------------ */
/* Safe Markdown                                                        */
/* Rendered to React elements only — no HTML is ever injected, so model */
/* output cannot inject markup or scripts. Links are protocol-checked.  */
/* ------------------------------------------------------------------ */

function safeHref(href: string): string | null {
  const h = href.trim();
  if (h.startsWith("#") && /^#[\w-]+$/.test(h)) return h;
  if (h.startsWith("/") && !h.startsWith("//")) return h;
  try {
    const u = new URL(h);
    return u.protocol === "https:" || u.protocol === "http:" || u.protocol === "mailto:" ? u.href : null;
  } catch {
    return null;
  }
}

const INLINE = /(`[^`\n]+`)|(\*\*[^*\n]+\*\*)|(\*[^*\n]+\*)|(\[[^\]\n]+\]\([^)\s]+\))|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?])/g;

function inline(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let i = 0;
  for (const m of text.matchAll(INLINE)) {
    const idx = m.index ?? 0;
    if (idx > last) out.push(text.slice(last, idx));
    const tok = m[0];
    const k = `${key}-${i++}`;
    if (m[1]) out.push(<code key={k}>{tok.slice(1, -1)}</code>);
    else if (m[2]) out.push(<strong key={k}>{tok.slice(2, -2)}</strong>);
    else if (m[3]) out.push(<em key={k}>{tok.slice(1, -1)}</em>);
    else {
      const linkMatch = m[4] ? /^\[([^\]]+)\]\(([^)]+)\)$/.exec(tok) : null;
      const label = linkMatch ? linkMatch[1] : tok;
      const href = safeHref(linkMatch ? linkMatch[2] : tok);
      if (!href) out.push(label);
      else if (href.startsWith("#") || href.startsWith("mailto:")) out.push(<a key={k} href={href}>{label}</a>);
      else out.push(<a key={k} href={href} target="_blank" rel="noopener noreferrer nofollow">{label}</a>);
    }
    last = idx + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function blocks(source: string): ReactNode[] {
  const out: ReactNode[] = [];
  const parts = source.split(/```/);
  parts.forEach((part, pi) => {
    if (pi % 2 === 1) {
      // fenced code: first line may be a language tag
      const nl = part.indexOf("\n");
      const lang = nl === -1 ? "" : part.slice(0, nl).trim();
      const code = nl === -1 ? part : part.slice(nl + 1);
      out.push(
        <pre key={`c${pi}`} data-lang={/^[\w+#.-]{1,20}$/.test(lang) ? lang : undefined}>
          <code>{code.replace(/\n$/, "")}</code>
        </pre>,
      );
      return;
    }
    const lines = part.split("\n");
    let para: string[] = [];
    let list: { ordered: boolean; items: string[] } | null = null;
    const flushPara = () => {
      if (para.length) out.push(<p key={`p${pi}-${out.length}`}>{inline(para.join(" "), `p${pi}-${out.length}`)}</p>);
      para = [];
    };
    const flushList = () => {
      if (!list) return;
      const key = `l${pi}-${out.length}`;
      const items = list.items.map((it, i) => <li key={i}>{inline(it, `${key}-${i}`)}</li>);
      out.push(list.ordered ? <ol key={key}>{items}</ol> : <ul key={key}>{items}</ul>);
      list = null;
    };
    for (const line of lines) {
      const heading = /^(#{1,4})\s+(.*)$/.exec(line);
      const bullet = /^\s*[-*•]\s+(.*)$/.exec(line);
      const numbered = /^\s*\d+[.)]\s+(.*)$/.exec(line);
      if (!line.trim()) {
        flushPara();
        flushList();
      } else if (heading) {
        flushPara();
        flushList();
        out.push(<p key={`h${pi}-${out.length}`} className="chat-md__h">{inline(heading[2], `h${pi}-${out.length}`)}</p>);
      } else if (bullet || numbered) {
        flushPara();
        const ordered = Boolean(numbered);
        if (list && list.ordered !== ordered) flushList();
        if (!list) list = { ordered, items: [] };
        list.items.push((bullet ?? numbered)![1]);
      } else {
        flushList();
        para.push(line.trim());
      }
    }
    flushPara();
    flushList();
  });
  return out;
}

/** Pulls `[[go:id]]` markers out of the text; only allowlisted ids survive. */
function extractActions(content: string) {
  const targets: string[] = [];
  const text = content
    .replace(/\[\[go:([\w-]+)\]\]/g, (_, id: string) => {
      if (id in NAV_TARGETS && !targets.includes(id)) targets.push(id);
      return "";
    })
    .replace(/\[\[[^\]]*$/, ""); // a marker still streaming in
  return { text: text.trim(), targets: targets.slice(0, 3) };
}

type Props = { message: Message; onRetry: () => void; onNavigate: () => void };

export const ChatMessage = memo(function ChatMessage({ message, onRetry, onNavigate }: Props) {
  if (message.role === "note") {
    return <p className="chat-note">— {message.content} —</p>;
  }
  if (message.role === "user") {
    return (
      <div className="chat-msg chat-msg--user">
        <p className="chat-msg__who">You</p>
        <p className="chat-msg__text">{message.content}</p>
      </div>
    );
  }
  const { text, targets } = extractActions(message.content);
  const streaming = message.status === "streaming";
  return (
    <div className="chat-msg chat-msg--bot" data-status={message.status}>
      <p className="chat-msg__who">
        {companionConfig.label}
        {message.source === "mock" && (
          <span className="chat-tag" title="Development stand-in, not a language model">
            Mock
          </span>
        )}
        {message.status === "stopped" && <span className="chat-tag">Stopped</span>}
      </p>
      {text ? (
        <div className="chat-md">
          {blocks(text)}
          {streaming && <span className="chat-caret" aria-hidden />}
        </div>
      ) : streaming ? (
        <p className="chat-thinking" aria-label="Thinking">
          <span /><span /><span />
        </p>
      ) : null}
      {message.status === "error" && (
        <div className="chat-error" role="alert">
          <span>{message.error ?? "Something went wrong."}</span>
          {message.retryable !== false && (
            <button type="button" onClick={onRetry}>
              Retry
            </button>
          )}
        </div>
      )}
      {!streaming && targets.length > 0 && (
        <div className="chat-actions">
          {targets.map((id) => (
            <Fragment key={id}>
              <button
                type="button"
                onClick={() => {
                  // allowlisted, validated navigation — the only kind the assistant can trigger
                  if (id in NAV_TARGETS) {
                    scrollToId(id);
                    onNavigate();
                  }
                }}
              >
                Go to {NAV_TARGETS[id]} <span aria-hidden>→</span>
              </button>
            </Fragment>
          ))}
        </div>
      )}
    </div>
  );
});
