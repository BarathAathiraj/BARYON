# Night Sentinel — the portfolio companion

A small animated guardian that lives on the page. Visitors can talk to it
(a streaming chat terminal unfolds from its wrist device) and move it
(drag it and it drives to the new spot in a miniature rover).

Everything is in `src/features/companion/` plus one route,
`src/app/api/assistant/chat/route.ts`. It is mounted once, in
`src/components/layout/Providers.tsx`; remove the `<Companion />` line
there to switch the whole feature off.

> The figure and the rover are **procedural prototypes** — geometry and a
> hand-written rig in code, not sculpted, skinned models. They are original
> designs (a hooded, visored sentinel and a "night rover"). Swapping in
> production GLBs is described at the end.

## Connect your LLM

With no configuration the chat runs in **mock mode**: a keyword lookup
over the site's own data (`services/mockResponder.ts`). It is not a
language model, cannot answer general questions, and every reply it gives
is tagged `MOCK` in the UI.

To go live, set environment variables (locally in `.env.local`, on Vercel
under Project → Settings → Environment Variables) and redeploy:

| Variable | Purpose |
|---|---|
| `ASSISTANT_BACKEND_URL` | Your model endpoint. Setting it turns mock mode off. |
| `ASSISTANT_BACKEND_KEY` | Optional. Sent as `Authorization: Bearer …`. |
| `ASSISTANT_BACKEND_FORMAT` | `sentinel` (default) or `openai`. |
| `ASSISTANT_MODEL` | Model name for the `openai` format. A comma-separated list is tried in order when a model returns 429 (rate-limited). |
| `ASSISTANT_TIMEOUT_MS` | Upstream timeout, default `60000`. |

These are read only inside the route, so keys never reach the browser.

### What the route sends to your backend

`ASSISTANT_BACKEND_FORMAT=sentinel` — one JSON POST:

```json
{
  "session_id": "…",
  "message": "What projects has Barath worked on?",
  "context": { "page": "/", "section": "projects" },
  "history": [{ "role": "user", "content": "…" }, { "role": "assistant", "content": "…" }],
  "system_prompt": "personality + rules + portfolio facts",
  "portfolio_context": "the portfolio facts on their own"
}
```

`ASSISTANT_BACKEND_FORMAT=openai` — an OpenAI-compatible chat-completions
body (`model`, `stream: true`, `messages` with the system prompt first).
Use this for any OpenAI-compatible server.

### What your backend may return

Any of these work; the route normalises them:

- `text/event-stream` whose `data:` lines are JSON with the text in
  `text`, `delta`, `content` or `token`, or OpenAI-style
  `choices[0].delta.content`. `data: [DONE]` is accepted.
- `application/json` with the reply in `reply`, `answer`, `message`,
  `content`, `output`, `response`, or `choices[0].message.content`.
- A plain text stream.

Upstream error bodies are never forwarded to the visitor.

### What the browser receives

`POST /api/assistant/chat` responds with Server-Sent Events:

| Event | Data |
|---|---|
| `message_start` | `{ "id": "…", "source": "live" \| "mock" }` |
| `content_delta` | `{ "text": "…" }` |
| `message_complete` | `{}` |
| `error` | `{ "message": "…", "retryable": true }` |

`GET /api/assistant/chat` returns `{ "mode": "live" | "mock" }`.
The route validates input, limits messages to 2,000 characters, applies a
light per-instance rate limit (20 messages a minute per address), times
out the upstream call, and cancels it if the visitor stops or leaves.

### Personality and knowledge

- `config/assistantPrompt.ts` — the system prompt: voice, identity rules
  (it is the portfolio's AI companion, not a superhero or an existing
  character), and the rule to answer portfolio questions only from the
  supplied facts.
- `services/portfolioContext.ts` — builds those facts from `src/data/*`.
  Update your data files and the assistant's knowledge updates with them.
- Navigation: the model may end a reply with `[[go:<id>]]`. The UI turns
  allowlisted ids (`NAV_TARGETS` in `config/companionConfig.ts`) into
  buttons; anything else is discarded. The model cannot navigate by itself.

## How it behaves

| Interaction | Result |
|---|---|
| Click / tap / Enter | Wrist device → ring → hairlines → terminal unfolds |
| Drag (mouse) | Past 9px it summons the rover and drives after the pointer |
| Drag (touch) | Hold ~0.3s first, so normal scrolling is untouched |
| Arrow keys on the figure | Drives one step (Shift = three steps) |
| Esc | Closes the chat |
| Double-click while chatting | A small flourish |
| Type `summon vehicle` | The rover shows off; nothing is sent to the model |
| ~75s without interaction | It sits down and dozes until you come back |

Dragging is disabled while the chat is open. The position is remembered
between visits (relative to the bottom-right corner) and always clamped
inside the viewport. On narrow screens the chat is a bottom sheet that
stays above the on-screen keyboard.

With `prefers-reduced-motion`, idle motion, the vehicle sequence and the
unfolding animation are skipped: the chat simply appears and a move is
instant. Without WebGL a flat figure is shown and everything still works.

## Structure

```
features/companion/
  state/companionMachine.ts   the finite-state machine (14 states)
  state/companionStore.ts     machine instance + per-frame animation channels
  state/layout.ts             viewport clamping, chat placement (pure)
  state/drive.ts              the drive model (pure)
  hooks/useCharacterAnimation state entry → animation, with watchdogs
  hooks/useCompanionDrag      click vs drag, long-press, keyboard moves
  hooks/useCompanionChat      messages, streaming, stop / retry / reset
  hooks/useCompanionPosition  placement, persistence, resize
  animations/                 GSAP timelines: character, vehicle, chat, idle
  components/                 root, canvas, models, chat UI
  services/                   SSE framing, API client, context, mock
  config/                     tunables, system prompt
```

One render loop (`CharacterCanvas.tsx → Loop`) advances the drive, moves
the DOM stage and poses the rig in the same frame. The loop stops while
the tab is hidden. Every animated state has a watchdog that advances the
machine if its animation never reports back, and any animation error
resets the companion to `idle`.

## Tests

```bash
npm test
```

Runs `tests/companion-machine.test.mjs` with Node's built-in runner
(Node 22.6+): the transition table, click-vs-drag guarantees, viewport
clamping, chat placement at every screen position, and the drive model.

## Replacing the prototypes with production models

The loader is already in place. Put your GLB files in `public/models/`
and set their paths in `config/assetConfig.ts`:

```ts
character: { url: "/models/your-character.glb", ... }
vehicle:   { url: "/models/your-vehicle.glb", ... }
```

`CharacterModel.tsx` then renders `GltfCharacter` / `GltfVehicle` instead
of the prototypes. Clips are cross-faded from the machine state
(`animations/clipSelection.ts`, names in `CLIPS`); travel, hops, seating,
wheel spin and headlights stay procedural, so a model with few or no clips
still works. If a file is missing or fails to load, the prototype is shown
and the reason is logged. Only use models you made or hold a licence for.

This loader has been type-checked and built but **not run against a real
asset** — none exists yet. Expect to tune `height`, `yawOffset`, the head
bone name and the node names for your model.

**Character clips** (skeletal): `Idle`, `Blink`, `LookAround`, `Wave`,
`React`, `Jump`, `Sit`, `EnterVehicle`, `ExitVehicle`, `Talk`,
`Thinking`, `Celebrate`.

Optional extras the loader also looks for: `GadgetActivate`, `Speaking`,
`ArmsCrossed`, `Seated`, `Landing`, `Error`. Head tracking is layered on
top of the clips through a bone whose name contains `head`.

**Vehicle clips**: `VehicleIdle`, `WheelsRotate`, `Accelerate`,
`TurnLeft`, `TurnRight`, `Brake`, `Park`. Only wheel nodes are strictly
needed (`Wheel_FL`, `Wheel_FR`, `Wheel_RL`, `Wheel_RR`); travel, heading
and suspension are procedural. Nodes named `Headlight…` get their
emission driven, and an empty named `Seat` marks where the driver sits.

**Blender → GLB**

1. Model at real-world scale with the figure ~1.6 units tall, feet at the
   origin, facing +Y in Blender (becomes +Z in glTF). Vehicle ~2 units
   long, facing +X in glTF, wheels on the ground plane.
2. One armature per asset; apply all transforms (Ctrl+A) before rigging.
3. Author each clip as its own Action, named exactly as above, and stash
   or push them to NLA tracks so they all export.
4. Use Principled BSDF materials only (base colour, metallic, roughness,
   emission); bake anything procedural. Keep textures ≤ 1024px.
5. Export glTF 2.0 Binary (.glb): +Y up, apply modifiers, include
   animations, "Group by NLA Track", sampling on, no cameras or lights.
6. Compress: `npx @gltf-transform/cli optimize in.glb out.glb --compress meshopt --texture-compress webp`.
7. Aim for under 300 KB per asset and under 15k triangles for the figure.
8. Save both files under `public/models/` and set their paths in
   `config/assetConfig.ts`.
