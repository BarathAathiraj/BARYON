import type { CompanionState } from "../state/companionMachine";
import type { ClipKey } from "../config/assetConfig";

/**
 * Chooses the clip for a GLB character from the machine state plus a few
 * animation channels. Pure, so the mapping is easy to read and to test.
 */
export function selectClip(
  state: CompanionState,
  ch: { cross: number; sit: number; wave: number; land: number },
): ClipKey {
  switch (state) {
    case "greeting":
      return "wave";
    case "chat_opening":
      return "gadget";
    case "thinking":
      return "thinking";
    case "speaking":
      return "speaking";
    case "error":
      return "error";
    case "dragging":
      return "jump";
    case "entering_vehicle":
      return "enterVehicle";
    case "driving":
    case "parking":
      return "seated";
    case "exiting_vehicle":
      return ch.land > 0.2 ? "landing" : "exitVehicle";
    default:
      if (ch.wave > 0.5) return "wave";
      if (ch.sit > 0.5) return "sit";
      if (ch.cross > 0.5) return "armsCrossed";
      return "idle";
  }
}
