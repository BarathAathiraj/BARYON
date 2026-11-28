"use client";

import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { isWebGLAvailable } from "@/lib/device";
import { registerGsap } from "@/lib/animation";
import { useMenu } from "@/lib/menu-context";
import { closeChatTimeline, openChatTimeline } from "../animations/chatTransitions";
import { companionConfig } from "../config/companionConfig";
import { useCharacterAnimation } from "../hooks/useCharacterAnimation";
import { useCompanionChat } from "../hooks/useCompanionChat";
import { applyStageTransform, useCompanionPosition, viewport } from "../hooks/useCompanionPosition";
import { companionStore, useCompanionState, world } from "../state/companionStore";
import { isChatState, isGenerating } from "../state/companionMachine";
import { computeChatLayout, type ChatLayout } from "../state/layout";
import type { ChatInputHandle } from "./ChatInput";
import { CharacterInteractionLayer } from "./CharacterInteractionLayer";
import { CompanionChat } from "./CompanionChat";
import { FallbackFigure } from "./FallbackFigure";
import "../companion.css";

const CharacterCanvas = lazy(() => import("./CharacterCanvas"));

class CanvasBoundary extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function keyboardInset() {
  const vv = window.visualViewport;
  return vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
}

/**
 * The companion: a small fixed stage holding the 3D figure, the control
 * that sits over it, and the chat terminal. Self-contained — mount it once
 * anywhere in the tree.
 */
export default function CompanionRoot() {
  const prefersReduced = useReducedMotion();
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);
  const [lowPower, setLowPower] = useState(false);
  const [layout, setLayout] = useState<ChatLayout | null>(null);
  const state = useCompanionState();
  const menu = useMenu();

  const fallback = webgl === false;
  const reduced = prefersReduced || fallback;

  const stage = useRef<HTMLDivElement>(null);
  const holo = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const hit = useRef<HTMLButtonElement>(null);
  const input = useRef<ChatInputHandle>(null);
  const greeted = useRef(false);
  const layoutRef = useRef<ChatLayout | null>(null);

  const chat = useCompanionChat(reduced);
  useCharacterAnimation(reduced);

  const relayout = useCallback(() => {
    if (!isChatState(companionStore.getState())) return;
    const next = computeChatLayout({ x: world.x, y: world.y }, viewport(), world.scale, keyboardInset());
    layoutRef.current = next;
    world.chatAnchor = next.anchor;
    world.panelSide = next.side === "left" ? -1 : 1;
    setLayout(next);
  }, []);

  useCompanionPosition(stage, relayout);

  /* ---- capability detection ---- */
  useEffect(() => {
    registerGsap();
    setWebgl(isWebGLAvailable());
    setLowPower((navigator.hardwareConcurrency || 4) <= 4 || window.innerWidth < companionConfig.mobileBreakpoint);
  }, []);
  useEffect(() => {
    if (fallback) setReady(true);
  }, [fallback]);

  // If WebGL reports itself available but the canvas never comes up, fall
  // back to the flat figure rather than leaving an invisible, stuck control.
  // Only time spent with the tab visible counts.
  useEffect(() => {
    if (webgl !== true || ready) return;
    let visibleMs = 0;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      visibleMs += 500;
      if (visibleMs >= 8000) {
        window.clearInterval(id);
        setWebgl(false);
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [webgl, ready]);

  /* ---- pointer awareness + first-discovery greeting ---- */
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      world.px = e.clientX;
      world.py = e.clientY;
      const near = Math.hypot(e.clientX - world.dx, e.clientY - (world.dy - 70 * world.scale)) < 230;
      if (!near) return;
      world.lastActive = performance.now();
      if (!greeted.current && companionStore.getState() === "idle") {
        greeted.current = true;
        companionStore.send("DISCOVER");
      }
    };
    const onLeave = () => {
      world.px = world.py = -9999;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  /* ---- chat open / close choreography ---- */
  useEffect(() => {
    if (state === "chat_opening") {
      relayout();
      chat.refreshMode();
      // wait a frame so the panel has its position before it unfolds
      const id = requestAnimationFrame(() => {
        const l = layoutRef.current;
        if (!panel.current || !l) return;
        openChatTimeline(
          { panel: panel.current, holo: holo.current, side: l.side === "left" ? -1 : 1, sheet: l.mode === "sheet", reduced },
          () => {
            companionStore.send("OPEN_DONE");
            // on phones, don't pop the keyboard until the visitor taps the field
            if (l.mode === "panel") input.current?.focus();
          },
        );
      });
      return () => cancelAnimationFrame(id);
    }
    if (state === "chat_closing") {
      const l = layoutRef.current;
      const hadFocus = panel.current?.contains(document.activeElement) ?? false;
      if (!panel.current) {
        companionStore.send("CLOSE_DONE");
        return;
      }
      closeChatTimeline(
        { panel: panel.current, holo: holo.current, side: l?.side === "right" ? 1 : -1, sheet: l?.mode === "sheet", reduced },
        () => {
          world.chatAnchor = null;
          companionStore.send("CLOSE_DONE");
          if (hadFocus) hit.current?.focus({ preventScroll: true });
        },
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, reduced]);

  const close = useCallback(() => {
    if (isGenerating(companionStore.getState())) chat.stop();
    companionStore.send("CLOSE");
  }, [chat]);

  /* ---- Escape closes the chat; keep the sheet above the mobile keyboard ---- */
  const chatVisible = isChatState(state);
  useEffect(() => {
    if (!chatVisible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) close();
    };
    window.addEventListener("keydown", onKey);
    const vv = window.visualViewport;
    vv?.addEventListener("resize", relayout);
    vv?.addEventListener("scroll", relayout);
    return () => {
      window.removeEventListener("keydown", onKey);
      vv?.removeEventListener("resize", relayout);
      vv?.removeEventListener("scroll", relayout);
    };
  }, [chatVisible, close, relayout]);

  /* ---- without WebGL there is no render loop: move the stage directly ---- */
  useEffect(() => {
    if (!fallback) return;
    let poll = 0;
    const sync = () => {
      const goal = world.chatAnchor ?? world;
      world.dx = goal.x;
      world.dy = goal.y;
      applyStageTransform(stage.current);
    };
    const onState = () => {
      window.clearInterval(poll);
      if (companionStore.getState() === "driving") {
        poll = window.setInterval(() => {
          if (!world.released) return;
          window.clearInterval(poll);
          world.x = world.tx;
          world.y = world.ty;
          sync();
          companionStore.send("ARRIVED");
        }, 50);
      }
      sync();
    };
    const off = companionStore.subscribe(onState);
    sync();
    return () => {
      off();
      window.clearInterval(poll);
    };
  }, [fallback, layout]);

  const hidden = menu.open || menu.baryonOpen;

  return (
    <>
      <div
        ref={stage}
        className="companion"
        data-state={state}
        data-ready={ready}
        data-hidden={hidden}
        data-chat={chatVisible}
        style={{ width: companionConfig.stage.w, height: companionConfig.stage.h }}
      >
        {webgl && (
          <CanvasBoundary onFail={() => setWebgl(false)}>
            <Suspense fallback={null}>
              <CharacterCanvas stage={stage} reduced={reduced} lowPower={lowPower} onReady={() => setReady(true)} />
            </Suspense>
          </CanvasBoundary>
        )}
        {fallback && <FallbackFigure />}

        <div ref={holo} className="companion__holo" data-side={layout?.side ?? "left"} aria-hidden>
          <span className="companion__ring" />
          <span className="companion__line" />
          <span className="companion__line companion__line--b" />
        </div>
        <span className="companion__badge" aria-hidden>
          !
        </span>

        <CharacterInteractionLayer ref={hit} state={state} />
      </div>

      <CompanionChat
        ref={panel}
        state={state}
        layout={layout}
        mode={chat.mode}
        messages={chat.messages}
        inputRef={input}
        onSend={chat.send}
        onStop={chat.stop}
        onRetry={chat.retry}
        onReset={chat.reset}
        onClose={close}
      />

      {/* one polite announcement per finished reply — not per token */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {chat.announcement}
      </div>
    </>
  );
}
