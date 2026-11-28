"use client";

import { forwardRef, useImperativeHandle, useRef, useState } from "react";
import { ArrowUp, Square } from "lucide-react";
import { companionConfig } from "../config/companionConfig";
import { rig } from "../state/companionStore";

type Props = {
  busy: boolean;
  disabled: boolean;
  onSend: (text: string) => boolean;
  onStop: () => void;
};

export type ChatInputHandle = { focus: () => void };

export const ChatInput = forwardRef<ChatInputHandle, Props>(function ChatInput({ busy, disabled, onSend, onStop }, ref) {
  const [value, setValue] = useState("");
  const area = useRef<HTMLTextAreaElement>(null);
  useImperativeHandle(ref, () => ({ focus: () => area.current?.focus({ preventScroll: true }) }));

  const resize = () => {
    const el = area.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 112)}px`;
  };

  const submit = () => {
    if (busy || disabled) return;
    if (onSend(value)) {
      setValue("");
      requestAnimationFrame(resize);
    }
  };

  return (
    <form
      className="chat-input"
      data-chat-in
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <label htmlFor="sentinel-input" className="sr-only">
        Message the assistant
      </label>
      <textarea
        id="sentinel-input"
        ref={area}
        rows={1}
        value={value}
        maxLength={companionConfig.maxMessageLength}
        placeholder="Ask anything…"
        autoComplete="off"
        enterKeyHint="send"
        onChange={(e) => {
          setValue(e.target.value);
          rig.typingAt = performance.now();
          resize();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            submit();
          }
        }}
      />
      {busy ? (
        <button type="button" className="chat-input__btn" onClick={onStop} aria-label="Stop generating">
          <Square size={13} strokeWidth={1.5} />
        </button>
      ) : (
        <button type="button" className="chat-input__btn" onClick={submit} disabled={disabled || !value.trim()} aria-label="Send message">
          <ArrowUp size={16} strokeWidth={1.5} />
        </button>
      )}
    </form>
  );
});
