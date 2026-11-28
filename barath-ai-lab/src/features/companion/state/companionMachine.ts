/**
 * Companion finite-state machine.
 *
 * Deliberately dependency-free and import-free: every interaction the
 * companion supports is a row in this table, so "what happens if…" always
 * has one answer. Unknown events in a state are ignored, which is what
 * keeps clicks from interrupting the vehicle sequence and drags from
 * opening the chat.
 */
export const COMPANION_STATES = [
  "idle",
  "greeting",
  "hovering",
  "chat_opening",
  "chat_open",
  "thinking",
  "speaking",
  "chat_closing",
  "dragging",
  "entering_vehicle",
  "driving",
  "parking",
  "exiting_vehicle",
  "error",
] as const;

export type CompanionState = (typeof COMPANION_STATES)[number];

export type CompanionEvent =
  | "DISCOVER" // first time the visitor comes near
  | "GREET_DONE"
  | "HOVER"
  | "UNHOVER"
  | "CLICK" // click, tap or keyboard activation
  | "OPEN_DONE"
  | "SUBMIT" // a message was sent (also used by retry)
  | "FIRST_TOKEN"
  | "COMPLETE"
  | "STOP" // visitor stopped generation
  | "FAIL" // request failed
  | "RECOVER" // error dismissed / new conversation
  | "CLOSE"
  | "CLOSE_DONE"
  | "DRAG_START" // movement passed the drag threshold (or keyboard move)
  | "VEHICLE_READY"
  | "ENTERED"
  | "ARRIVED"
  | "PARKED"
  | "EXITED"
  | "RESET"; // safety net: always returns to idle

type Table = Record<CompanionState, Partial<Record<CompanionEvent, CompanionState>>>;

export const TRANSITIONS: Table = {
  idle: { DISCOVER: "greeting", HOVER: "hovering", CLICK: "chat_opening", DRAG_START: "dragging" },
  greeting: { GREET_DONE: "idle", CLICK: "chat_opening", DRAG_START: "dragging" },
  hovering: { UNHOVER: "idle", CLICK: "chat_opening", DRAG_START: "dragging" },

  chat_opening: { OPEN_DONE: "chat_open" },
  chat_open: { SUBMIT: "thinking", CLOSE: "chat_closing" },
  thinking: { FIRST_TOKEN: "speaking", STOP: "chat_open", FAIL: "error", CLOSE: "chat_closing" },
  speaking: { COMPLETE: "chat_open", STOP: "chat_open", FAIL: "error", CLOSE: "chat_closing" },
  error: { SUBMIT: "thinking", RECOVER: "chat_open", CLOSE: "chat_closing" },
  chat_closing: { CLOSE_DONE: "idle" },

  dragging: { VEHICLE_READY: "entering_vehicle" },
  entering_vehicle: { ENTERED: "driving" },
  driving: { ARRIVED: "parking" },
  parking: { PARKED: "exiting_vehicle" },
  exiting_vehicle: { EXITED: "idle" },
};

export function transition(state: CompanionState, event: CompanionEvent): CompanionState {
  if (event === "RESET") return "idle";
  return TRANSITIONS[state][event] ?? state;
}

const CHAT: readonly CompanionState[] = ["chat_opening", "chat_open", "thinking", "speaking", "error", "chat_closing"];
const VEHICLE: readonly CompanionState[] = ["dragging", "entering_vehicle", "driving", "parking", "exiting_vehicle"];
const FREE: readonly CompanionState[] = ["idle", "greeting", "hovering"];

export const isChatState = (s: CompanionState) => CHAT.includes(s);
export const isVehicleState = (s: CompanionState) => VEHICLE.includes(s);
/** Dragging and opening the chat are only possible from these states. */
export const isFreeState = (s: CompanionState) => FREE.includes(s);
export const isGenerating = (s: CompanionState) => s === "thinking" || s === "speaking";
