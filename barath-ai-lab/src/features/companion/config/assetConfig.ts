/**
 * Model assets for the companion.
 *
 * Leave a `url` as null to use the built-in procedural prototype. Point it
 * at a GLB in /public (for example "/models/character.glb") to load your
 * own model instead — the state machine, drag-to-drive and chat keep
 * working unchanged, because both kinds of model read the same animation
 * channels.
 *
 * Only use models you made or hold a licence for.
 */
export const assetConfig = {
  character: {
    url: null as string | null,
    /** The model is scaled so it stands this tall (world units ≈ 68px). */
    height: 1.6,
    /** Extra yaw if the model does not face +Z (radians). */
    yawOffset: 0,
    /** Bone rotated for cursor tracking; matched case-insensitively. */
    headBone: "head",
    /** Seconds to blend between clips. */
    crossFade: 0.25,
  },
  vehicle: {
    url: null as string | null,
    /** The model is scaled to this length along its forward axis. */
    length: 2.1,
    /** Extra yaw if the model does not face +X (radians). */
    yawOffset: 0,
    /** Node names (case-insensitive substring match). */
    nodes: {
      wheels: ["wheel"],
      headlights: ["headlight", "lamp"],
      /** Empty placed where the driver sits. Optional. */
      seat: "seat",
    },
    /** Local axis the wheels spin around. */
    wheelAxis: "z" as "x" | "y" | "z",
    wheelRadius: 0.25,
  },
};

/**
 * Which animation clip plays in which situation. Each entry is a list of
 * clip names tried in order; the first one present in the GLB wins. If
 * none is present the model simply holds its previous clip, and the
 * procedural motion (hop, seat, turn, travel) still carries the action.
 */
export const CLIPS = {
  idle: ["Idle"],
  armsCrossed: ["ArmsCrossed", "Idle"],
  sit: ["Sit", "Idle"],
  wave: ["Wave"],
  react: ["React"],
  gadget: ["GadgetActivate", "React"],
  thinking: ["Thinking"],
  speaking: ["Speaking", "Talk"],
  error: ["Error", "React"],
  jump: ["Jump"],
  enterVehicle: ["EnterVehicle", "Jump"],
  seated: ["Seated", "Driving", "EnterVehicle"],
  exitVehicle: ["ExitVehicle", "Jump"],
  landing: ["Landing"],
} as const;

export type ClipKey = keyof typeof CLIPS;

/** Clips that play once and hold their last frame. Everything else loops. */
export const ONE_SHOT: ReadonlySet<ClipKey> = new Set<ClipKey>([
  "wave", "react", "gadget", "error", "jump", "enterVehicle", "seated", "exitVehicle", "landing",
]);
