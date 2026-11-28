"use client";

import { forwardRef, useEffect, useRef, useState } from "react";
import { Minus, RotateCcw, X } from "lucide-react";
import { companionConfig } from "../config/companionConfig";
import { isGenerating, type CompanionState } from "../state/companionMachine";
import type { ChatLayout } from "../state/layout";
import type { AssistantMode, ChatMessage as Message } from "../types/chat";
import { ChatInput, type ChatInputHandle } from "./ChatInput";
import { ChatMessage } from "./ChatMessage";
import { CompanionStatus } from "./CompanionStatus";

type Props = {
  state: CompanionState;
  layout: ChatLayout | null;
  mode: AssistantMode;
  messages: Message[];
  inputRef: React.RefObject<ChatInputHandle | null>;
  onSend: (text: string) => boolean;
  onStop: () => void;
  onRetry: () => void;
  onReset: () => void;
  onClose: () => void;
};

/** The holographic terminal. Mounted once; shown and hidden by GSAP. */
export const CompanionChat = forwardRef<HTMLDivElement, Props>(function CompanionChat(
  { state, layout, mode, messages, inputRef, onSend, onStop, onRetry, onReset, onClose },
  ref,
) {
  const [minimized, setMinimized] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);
  const busy = isGenerating(state);

  // follow the stream unless the visitor has scrolled up to read
  useEffect(() => {
    const el = log.current;
    if (el && pinned.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  useEffect(() => {
    if (state === "chat_opening") setMinimized(false);
  }, [state]);

  const style: React.CSSProperties = layout
    ? { left: layout.left, bottom: layout.bottom, width: layout.width, height: minimized ? "auto" : layout.height }
    : {};

  return (
    <div
      ref={ref}
      className="chat-panel"
      data-mode={layout?.mode ?? "panel"}
      data-min={minimized}
      style={style}
      role="dialog"
      aria-label={`${companionConfig.name} assistant`}
      aria-modal="false"
      data-lenis-prevent
    >
      <span className="chat-panel__corner chat-panel__corner--tl" aria-hidden />
      <span className="chat-panel__corner chat-panel__corner--br" aria-hidden />

      <header className="chat-head" data-chat-in>
        <div>
          <p className="chat-head__title">
            {companionConfig.name} <span>/ AI</span>
          </p>
          <CompanionStatus state={state} mode={mode} />
        </div>
        <div className="chat-head__tools">
          <button type="button" onClick={onReset} aria-label="New conversation" title="New conversation">
            <RotateCcw size={14} strokeWidth={1.4} />
          </button>
          <button
            type="button"
            onClick={() => setMinimized((v) => !v)}
            aria-label={minimized ? "Expand chat" : "Minimize chat"}
            aria-expanded={!minimized}
            title={minimized ? "Expand" : "Minimize"}
          >
            <Minus size={15} strokeWidth={1.4} />
          </button>
          <button type="button" onClick={onClose} aria-label="Close chat" title="Close (Esc)">
            <X size={15} strokeWidth={1.4} />
          </button>
        </div>
      </header>

      {!minimized && (
        <>
          <div
            ref={log}
            className="chat-log"
            role="log"
            aria-label="Conversation"
            tabIndex={0}
            onScroll={(e) => {
              const el = e.currentTarget;
              pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
            }}
          >
            <p className="chat-greeting" data-chat-in>
              {companionConfig.greeting}
            </p>
            {messages.length === 0 && (
              <div className="chat-suggest" data-chat-in>
                {companionConfig.suggestions.map((s) => (
                  <button key={s} type="button" onClick={() => onSend(s)} disabled={busy}>
                    {s}
                  </button>
                ))}
              </div>
            )}
            {messages.map((m) => (
              <ChatMessage key={m.id} message={m} onRetry={onRetry} onNavigate={() => layout?.mode === "sheet" && onClose()} />
            ))}
          </div>
          <ChatInput ref={inputRef} busy={busy} disabled={state !== "chat_open" && state !== "error"} onSend={onSend} onStop={onStop} />
        </>
      )}
    </div>
  );
});
