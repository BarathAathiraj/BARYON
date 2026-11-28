"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { showOffVehicle } from "../animations/vehicleAnimations";
import { companionConfig } from "../config/companionConfig";
import { AssistantError, fetchAssistantMode, streamChat } from "../services/assistantApi";
import { companionStore } from "../state/companionStore";
import type { AssistantMode, ChatMessage } from "../types/chat";

const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `m-${Date.now()}-${Math.random().toString(16).slice(2)}`;

/** Which portfolio section is on screen — sent as context with each message. */
function currentSection() {
  const mid = window.innerHeight * 0.4;
  let found = "";
  document.querySelectorAll<HTMLElement>("main > section[id]").forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.top <= mid && r.bottom > mid) found = el.id;
  });
  return found;
}

/**
 * Chat controller: session messages, streaming, stop / retry / reset, and
 * the machine events that drive the figure's thinking and speaking.
 */
export function useCompanionChat(reduced: boolean) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [mode, setMode] = useState<AssistantMode>("unknown");
  const [announcement, setAnnouncement] = useState("");
  const session = useRef(uid());
  const abort = useRef<AbortController | null>(null);
  const stoppedByUser = useRef(false);
  const lastUserText = useRef("");
  const messagesRef = useRef<ChatMessage[]>([]);
  messagesRef.current = messages;

  const patch = (id: string, fn: (m: ChatMessage) => ChatMessage) =>
    setMessages((list) => list.map((m) => (m.id === id ? fn(m) : m)));

  const run = useCallback(async (text: string, replyId: string) => {
    const controller = new AbortController();
    abort.current = controller;
    stoppedByUser.current = false;
    let gotToken = false;
    let finished = false;
    let content = "";

    // watchdog: a silent stream is treated as a failure
    let idle = 0;
    let timedOut = false;
    const arm = () => {
      window.clearTimeout(idle);
      idle = window.setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, companionConfig.clientIdleTimeoutMs);
    };
    arm();

    const fail = (message: string, retryable: boolean) => {
      finished = true;
      patch(replyId, (m) => ({ ...m, status: "error", error: message, retryable }));
      companionStore.send("FAIL");
      setAnnouncement(`Error: ${message}`);
    };

    const history = messagesRef.current
      .filter((m) => (m.role === "user" || m.role === "assistant") && m.status === "done" && m.source !== "local" && m.content)
      .slice(-10)
      .map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));

    try {
      await streamChat(
        {
          session_id: session.current,
          message: text,
          context: { page: window.location.pathname, section: currentSection() },
          history,
        },
        controller.signal,
        (event) => {
          arm();
          if (finished) return;
          if (event.type === "message_start") {
            setMode(event.source);
            patch(replyId, (m) => ({ ...m, source: event.source }));
          } else if (event.type === "content_delta") {
            if (!gotToken) {
              gotToken = true;
              companionStore.send("FIRST_TOKEN");
            }
            content += event.text;
            const snapshot = content;
            patch(replyId, (m) => ({ ...m, content: snapshot }));
          } else if (event.type === "message_complete") {
            finished = true;
            if (!gotToken) companionStore.send("FIRST_TOKEN");
            patch(replyId, (m) => ({ ...m, status: "done" }));
            companionStore.send("COMPLETE");
            setAnnouncement(content.replace(/\[\[go:[\w-]+\]\]/g, "").slice(0, 600));
          } else if (event.type === "error") {
            fail(event.message, event.retryable);
          }
        },
      );
      if (!finished) {
        // stream ended without a completion event
        if (gotToken) {
          patch(replyId, (m) => ({ ...m, status: "done" }));
          companionStore.send("COMPLETE");
        } else {
          fail("The assistant didn't send a reply.", true);
        }
      }
    } catch (err) {
      if (finished) return;
      if (controller.signal.aborted && stoppedByUser.current) {
        patch(replyId, (m) => ({ ...m, status: "stopped" }));
        companionStore.send("STOP");
      } else if (timedOut) {
        fail("The assistant took too long to respond.", true);
      } else if (err instanceof AssistantError) {
        fail(err.message, err.retryable);
      } else {
        fail("Something went wrong while talking to the assistant.", true);
      }
    } finally {
      window.clearTimeout(idle);
      if (abort.current === controller) abort.current = null;
    }
  }, []);

  const send = useCallback(
    (raw: string) => {
      const text = raw.trim().slice(0, companionConfig.maxMessageLength);
      const state = companionStore.getState();
      if (!text || (state !== "chat_open" && state !== "error")) return false;

      // easter egg — handled locally, never sent to the model
      if (/^summon (the )?vehicle[.!]?$/i.test(text)) {
        setMessages((list) => [
          ...list,
          { id: uid(), role: "user", content: text, status: "done" },
          { id: uid(), role: "note", content: "Vehicle summoned.", status: "done", source: "local" },
        ]);
        if (!reduced && state === "chat_open") showOffVehicle();
        return true;
      }

      const replyId = uid();
      lastUserText.current = text;
      setMessages((list) => [
        ...list.filter((m) => m.status !== "error"),
        { id: uid(), role: "user", content: text, status: "done" },
        { id: replyId, role: "assistant", content: "", status: "streaming" },
      ]);
      companionStore.send("SUBMIT");
      void run(text, replyId);
      return true;
    },
    [reduced, run],
  );

  const stop = useCallback(() => {
    stoppedByUser.current = true;
    abort.current?.abort();
  }, []);

  const retry = useCallback(() => {
    if (companionStore.getState() !== "error" || !lastUserText.current) return;
    const replyId = uid();
    setMessages((list) => [...list.filter((m) => m.status !== "error"), { id: replyId, role: "assistant", content: "", status: "streaming" }]);
    companionStore.send("SUBMIT");
    void run(lastUserText.current, replyId);
  }, [run]);

  const reset = useCallback(() => {
    stop();
    session.current = uid();
    lastUserText.current = "";
    setMessages([]);
    setAnnouncement("New conversation started.");
    companionStore.send("RECOVER");
  }, [stop]);

  const refreshMode = useCallback(() => {
    void fetchAssistantMode().then((m) => setMode((prev) => (m === "unknown" ? prev : m)));
  }, []);

  useEffect(() => () => abort.current?.abort(), []);

  return { messages, mode, announcement, send, stop, retry, reset, refreshMode };
}
