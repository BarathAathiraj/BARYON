// Run with: npm test
// Unit tests for the companion's state machine and screen-space layout.
import test from "node:test";
import assert from "node:assert/strict";
import {
  COMPANION_STATES, TRANSITIONS, transition, isFreeState, isChatState,
} from "../src/features/companion/state/companionMachine.ts";
import {
  clampPoint, companionBounds, computeChatLayout, defaultPosition,
} from "../src/features/companion/state/layout.ts";

const run = (start, events) => events.reduce((s, e) => transition(s, e), start);

test("every required state exists and every target is a known state", () => {
  for (const s of ["idle", "greeting", "hovering", "chat_opening", "chat_open", "thinking", "speaking",
    "chat_closing", "dragging", "entering_vehicle", "driving", "parking", "exiting_vehicle", "error"]) {
    assert.ok(COMPANION_STATES.includes(s), s);
  }
  for (const [from, row] of Object.entries(TRANSITIONS)) {
    for (const to of Object.values(row)) assert.ok(COMPANION_STATES.includes(to), `${from} → ${to}`);
  }
});

test("click opens the chat; full chat round trip returns to idle", () => {
  assert.equal(run("idle", ["CLICK", "OPEN_DONE"]), "chat_open");
  assert.equal(run("chat_open", ["SUBMIT"]), "thinking");
  assert.equal(run("chat_open", ["SUBMIT", "FIRST_TOKEN"]), "speaking");
  assert.equal(run("chat_open", ["SUBMIT", "FIRST_TOKEN", "COMPLETE"]), "chat_open");
  assert.equal(run("chat_open", ["CLOSE", "CLOSE_DONE"]), "idle");
});

test("drag runs the whole vehicle sequence and ends idle", () => {
  assert.equal(run("idle", ["DRAG_START", "VEHICLE_READY", "ENTERED", "ARRIVED", "PARKED", "EXITED"]), "idle");
  assert.equal(run("hovering", ["DRAG_START"]), "dragging");
});

test("dragging never opens the chat, and clicks cannot interrupt the vehicle", () => {
  for (const s of ["dragging", "entering_vehicle", "driving", "parking", "exiting_vehicle"]) {
    assert.equal(transition(s, "CLICK"), s);
    assert.equal(transition(s, "HOVER"), s);
    assert.equal(isFreeState(s), false);
  }
});

test("dragging is disabled while the chat is open", () => {
  for (const s of ["chat_opening", "chat_open", "thinking", "speaking", "error", "chat_closing"]) {
    assert.equal(transition(s, "DRAG_START"), s);
    assert.equal(isChatState(s), true);
  }
});

test("errors are recoverable: retry, dismiss or close", () => {
  assert.equal(run("thinking", ["FAIL"]), "error");
  assert.equal(run("speaking", ["FAIL"]), "error");
  assert.equal(run("error", ["SUBMIT"]), "thinking");
  assert.equal(run("error", ["RECOVER"]), "chat_open");
  assert.equal(run("error", ["CLOSE", "CLOSE_DONE"]), "idle");
});

test("stop returns to an open chat; RESET always reaches idle", () => {
  assert.equal(run("thinking", ["STOP"]), "chat_open");
  assert.equal(run("speaking", ["STOP"]), "chat_open");
  for (const s of COMPANION_STATES) assert.equal(transition(s, "RESET"), "idle");
});

test("repeated drags and chats leave no stuck state", () => {
  let s = "idle";
  for (let i = 0; i < 25; i++) {
    s = run(s, ["HOVER", "DRAG_START", "CLICK", "VEHICLE_READY", "ENTERED", "ARRIVED", "PARKED", "EXITED"]);
    assert.equal(s, "idle");
    s = run(s, ["CLICK", "DRAG_START", "OPEN_DONE", "SUBMIT", "FIRST_TOKEN", "COMPLETE", "CLOSE", "CLOSE_DONE"]);
    assert.equal(s, "idle");
  }
});

test("the companion is always clamped inside the viewport", () => {
  for (const vp of [{ w: 1440, h: 900 }, { w: 390, h: 844 }, { w: 320, h: 480 }]) {
    const scale = vp.w < 680 ? 0.74 : 1;
    const b = companionBounds(vp, scale);
    for (const p of [{ x: -500, y: -500 }, { x: 9999, y: 9999 }, { x: vp.w / 2, y: -40 }, { x: -3, y: vp.h + 80 }]) {
      const c = clampPoint(p, b);
      assert.ok(c.x >= 0 && c.x <= vp.w && c.y >= 0 && c.y <= vp.h, JSON.stringify({ vp, p, c }));
    }
    const d = defaultPosition(vp, scale);
    assert.ok(d.x > vp.w / 2 && d.y > vp.h / 2, "default is bottom-right");
  }
});

test("the chat panel never leaves the viewport, wherever the companion is", () => {
  for (const vp of [{ w: 1440, h: 900 }, { w: 1024, h: 600 }, { w: 700, h: 500 }]) {
    for (let x = 0; x <= vp.w; x += vp.w / 8) {
      for (let y = 0; y <= vp.h; y += vp.h / 8) {
        const l = computeChatLayout({ x, y }, vp, 1);
        assert.equal(l.mode, "panel");
        assert.ok(l.left >= 0 && l.left + l.width <= vp.w, `x ${JSON.stringify({ vp, x, y, l })}`);
        assert.ok(l.bottom >= 0 && l.bottom + l.height <= vp.h, `y ${JSON.stringify({ vp, x, y, l })}`);
      }
    }
  }
});

test("the panel opens away from the nearest edge", () => {
  const vp = { w: 1440, h: 900 };
  assert.equal(computeChatLayout({ x: 1340, y: 870 }, vp, 1).side, "left");
  assert.equal(computeChatLayout({ x: 100, y: 870 }, vp, 1).side, "right");
});

test("narrow screens get a bottom sheet that clears the keyboard", () => {
  const vp = { w: 390, h: 844 };
  const open = computeChatLayout({ x: 320, y: 820 }, vp, 0.74);
  assert.equal(open.mode, "sheet");
  assert.equal(open.width, 390);
  assert.ok(open.anchor && open.anchor.x < vp.w && open.anchor.y > 0);
  const typing = computeChatLayout({ x: 320, y: 820 }, vp, 0.74, 300);
  assert.equal(typing.bottom, 300);
  assert.ok(typing.bottom + typing.height <= vp.h);
});

/* ---------------- drive model ---------------- */
import { advanceDrive } from "../src/features/companion/state/drive.ts";

const drive = (from, to, { releaseAt = 0.4, fps = 60, max = 6 } = {}) => {
  const w = { x: from.x, y: from.y, tx: to.x, ty: to.y, vx: 0, vy: 0, speed: 0, heading: Math.PI, released: false };
  const trace = [];
  let t = 0, arrived = false, peak = 0;
  while (t < max && !arrived) {
    if (t >= releaseAt) w.released = true;
    arrived = advanceDrive(w, 1 / fps);
    t += 1 / fps;
    peak = Math.max(peak, w.speed);
    trace.push({ x: w.x, y: w.y, speed: w.speed });
  }
  return { w, t, arrived, trace, peak };
};

test("the vehicle reaches the chosen point and stops exactly there", () => {
  for (const fps of [30, 60, 144]) {
    const r = drive({ x: 1336, y: 890 }, { x: 380, y: 520 }, { fps });
    assert.ok(r.arrived, `arrives at ${fps}fps`);
    assert.ok(r.t < 2, `arrives quickly at ${fps}fps (${r.t.toFixed(2)}s)`);
    assert.equal(r.w.x, 380);
    assert.equal(r.w.y, 520);
    assert.equal(r.w.speed, 0);
  }
});

test("it accelerates from rest, then decelerates, and never overshoots", () => {
  const r = drive({ x: 1336, y: 890 }, { x: 380, y: 520 });
  assert.ok(r.trace[0].speed < r.peak * 0.5, "starts slow");
  assert.ok(r.trace.at(-2).speed < r.peak * 0.1, "ends slow");
  for (const p of r.trace) {
    assert.ok(p.x >= 379 && p.x <= 1337 && p.y >= 519 && p.y <= 891, `stays between start and target ${JSON.stringify(p)}`);
  }
});

test("it faces the direction of travel", () => {
  const right = drive({ x: 100, y: 500 }, { x: 900, y: 500 }).w.heading;
  assert.ok(Math.abs(Math.cos(right) - 1) < 0.05, "driving right faces right");
  const up = drive({ x: 500, y: 800 }, { x: 500, y: 200 }).w.heading;
  assert.ok(Math.abs(Math.sin(up) - 1) < 0.05, "driving up-screen faces away from the viewer");
});

test("it keeps following until the pointer is released", () => {
  const r = drive({ x: 100, y: 100 }, { x: 600, y: 400 }, { releaseAt: 99, max: 3 });
  assert.equal(r.arrived, false);
  assert.ok(Math.hypot(r.w.x - 600, r.w.y - 400) < 1, "has caught up with the pointer");
});

test("reduced motion repositions instantly", () => {
  const w = { x: 0, y: 0, tx: 300, ty: 200, vx: 0, vy: 0, speed: 0, heading: 0, released: true };
  assert.equal(advanceDrive(w, 1 / 60, true), true);
  assert.deepEqual([w.x, w.y], [300, 200]);
});
