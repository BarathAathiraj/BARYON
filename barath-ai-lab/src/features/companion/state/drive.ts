/**
 * Deterministic drive model for the vehicle. Pure and import-free so it
 * can be unit-tested: no physics engine, just a critically damped spring
 * toward the pointer — it accelerates, trails with a little inertia,
 * slows into the target and never overshoots.
 */
export type DriveState = {
  x: number;
  y: number;
  tx: number;
  ty: number;
  vx: number;
  vy: number;
  speed: number;
  /** Vehicle yaw in radians; 0 faces screen-right, +π/2 faces up-screen. */
  heading: number;
  released: boolean;
};

const STIFFNESS = 70;
const DAMPING = 2 * Math.sqrt(STIFFNESS);

export function turnToward(current: number, target: number, lambda: number, dt: number) {
  const diff = ((target - current + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return current + diff * (1 - Math.exp(-lambda * dt));
}

/**
 * Advances the drive by `dt` seconds. Returns true on the frame the
 * vehicle has arrived (pointer released, at the target, nearly stopped).
 */
export function advanceDrive(w: DriveState, dt: number, instant = false): boolean {
  if (instant) {
    w.x = w.tx;
    w.y = w.ty;
    w.vx = w.vy = w.speed = 0;
    return w.released;
  }
  w.vx += (STIFFNESS * (w.tx - w.x) - DAMPING * w.vx) * dt;
  w.vy += (STIFFNESS * (w.ty - w.y) - DAMPING * w.vy) * dt;
  w.x += w.vx * dt;
  w.y += w.vy * dt;
  w.speed = Math.hypot(w.vx, w.vy);
  // face the direction of travel (screen y points down, hence the minus)
  if (w.speed > 30) w.heading = turnToward(w.heading, Math.atan2(-w.vy, w.vx), 9, dt);

  if (w.released && Math.hypot(w.tx - w.x, w.ty - w.y) < 1.5 && w.speed < 40) {
    w.x = w.tx;
    w.y = w.ty;
    w.vx = w.vy = w.speed = 0;
    return true;
  }
  return false;
}
