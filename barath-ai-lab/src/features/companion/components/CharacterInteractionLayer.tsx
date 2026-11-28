"use client";

import { forwardRef } from "react";
import { companionConfig } from "../config/companionConfig";
import { useCompanionDrag } from "../hooks/useCompanionDrag";
import { companionStore, world } from "../state/companionStore";
import { isChatState, type CompanionState } from "../state/companionMachine";

type Props = { state: CompanionState; onSnap?: () => void };

/**
 * The accessible control that sits over the figure. Everything the
 * companion can do is reachable from here without dragging:
 *   Enter / Space  open the chat
 *   Arrow keys     drive one step in that direction
 */
export const CharacterInteractionLayer = forwardRef<HTMLButtonElement, Props>(function CharacterInteractionLayer(
  { state, onSnap },
  ref,
) {
  const drag = useCompanionDrag(onSnap);
  const chatOpen = isChatState(state);
  const step = companionConfig.keyboardStepPx;

  return (
    <button
      ref={ref}
      type="button"
      className="companion__hit"
      aria-label={chatOpen ? `${companionConfig.name} assistant (chat open)` : `Open the ${companionConfig.name} assistant`}
      aria-haspopup="dialog"
      aria-expanded={chatOpen}
      aria-describedby="sentinel-help"
      aria-keyshortcuts="Enter ArrowUp ArrowDown ArrowLeft ArrowRight"
      onPointerDown={drag.onPointerDown}
      onPointerMove={drag.onPointerMove}
      onPointerUp={drag.onPointerUp}
      onPointerCancel={drag.onPointerCancel}
      onDoubleClick={drag.onDoubleClick}
      onPointerEnter={(e) => {
        if (e.pointerType !== "touch") companionStore.send("HOVER");
      }}
      onPointerLeave={() => companionStore.send("UNHOVER")}
      onFocus={() => {
        world.lastActive = performance.now();
        companionStore.send("DISCOVER");
      }}
      onClick={(e) => {
        // pointer clicks are resolved in the drag hook; this is the keyboard path
        if (e.detail === 0) companionStore.send("CLICK");
      }}
      onKeyDown={(e) => {
        const moves: Record<string, [number, number]> = {
          ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step],
        };
        const m = moves[e.key];
        if (m) {
          e.preventDefault();
          drag.nudge(m[0] * (e.shiftKey ? 3 : 1), m[1] * (e.shiftKey ? 3 : 1));
        }
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span id="sentinel-help" className="sr-only">
        Press Enter to chat. Use the arrow keys to move the companion; hold Shift for larger steps. You can also drag it.
      </span>
    </button>
  );
});
