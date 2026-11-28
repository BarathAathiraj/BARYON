# BARYON — portfolio of Barath Aathiraj K

An interactive portfolio for an AI/ML engineer: a monochrome, GLSL-driven particle sphere in a
rounded black frame, followed by About, Expertise, Projects, an interactive AI Lab experiment,
Experience and Contact.

**Stack:** Next.js (App Router) · React · TypeScript · Tailwind CSS v4 · Three.js ·
React Three Fiber · Drei · custom GLSL shaders · postprocessing (bloom) · GSAP + ScrollTrigger ·
Lenis · lucide-react.

## Run it

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
```

```bash
npm run build      # production build
npm run start      # serve the production build
npm run typecheck  # TypeScript only
```

## The AI companion

A small animated figure ("Night Sentinel") sits in the corner: click it to
chat, drag it and it drives to the new spot. Out of the box the chat runs
in clearly-labelled mock mode. To connect your own model, copy
`.env.example` to `.env.local`, set `ASSISTANT_BACKEND_URL`, and read
[docs/COMPANION.md](docs/COMPANION.md). `npm test` runs its unit tests.

## Deploy to Vercel

1. Push this folder to a GitHub repository.
2. In Vercel: **Add New → Project**, import the repository. The Next.js preset is detected
   automatically — no settings or environment variables are needed.
3. Deploy. Or, from this folder: `npx vercel` (preview) and `npx vercel --prod`.

## Edit the content

Everything personal lives in `src/data/`. You never need to touch a component to change copy.

| File | What it controls |
|---|---|
| `profile.ts` | Name, wordmark, hero headings and telemetry, About text, contact links |
| `projects.ts` | Project cards and case studies (problem, approach, pipeline, stack, outcomes, links) |
| `skills.ts` | Expertise columns and the domain strip |
| `experience.ts` | Timeline, education, certifications, achievements |
| `clusters.ts` | The clickable luminous clusters in the sphere: label, link target, position, shape |
| `navigation.ts` | Items in the fullscreen menu |

Things still to fill in (`profile.ts → contact`):

- `github` — your GitHub profile URL (the link is hidden while empty).
- `resume` — put a PDF in `/public` (e.g. `public/resume.pdf`) and set `resume: "/resume.pdf"`.
- Per project in `projects.ts`: `github` and `demo` links, shown in the case study when set.

Your phone number is intentionally not on the site. Add it to `profile.ts` and `Contact.tsx` if
you want it public.

## How it is put together

```
src/
  app/                  layout.tsx, page.tsx, globals.css (design tokens + hero styles)
  components/
    hero/               Hero, HeroFrame, HeroTypography, HeroControls, ScrollIndicator, SphereFallback
    three/              ParticleUniverse (Canvas), ParticleField, ParticleClusters,
                        ParticleMaterial, ParticleInteractions, shaders/
    layout/             Header, NavigationOverlay, FloatingMenu, SmoothScroll, Cursor, Footer, Providers
    sections/           About, Expertise, Projects, Experiments, Experience, Contact
    experiments/        EmbeddingSpace (the interactive vector-search experiment)
    shared/             SectionHeading, ProjectCard, ProjectDetail, MagneticLink, Icons
  data/                 all editable content
  hooks/                useReducedMotion, usePointerPosition
  lib/                  animation (GSAP setup + easings), scroll (Lenis helpers),
                        scene-state, three-utils (particle generation), random, device
```

### The particle sphere

- **Generation** (`lib/three-utils.ts`, runs once): points on and inside a sphere, shaped by
  multi-scale noise into an irregular silhouette, thinned by a density mask to create voids, plus
  flowing arcs. Clusters are rings, filaments and wisps, each with soft halo sprites.
- **Motion** (`shaders/particle.vert.ts`): entirely on the GPU — a divergence-free flow field,
  differential swirl, per-cluster orbiting and pulsing, the opening reveal, and a screen-space
  pointer distortion. No particle position is ever rewritten on the CPU.
- **Sprites** (`shaders/particle.frag.ts`): round, soft-edged dots and gaussian halos, additive.
- **Interaction** (`ParticleInteractions.tsx`): parallax, drag-to-rotate with momentum, hover
  activity, and click-to-reveal labels on clusters that link to sections.
- **Budget** (`lib/device.ts`): 28k / 17k / 11k field particles by device tier, DPR capped,
  bloom off on small screens, rendering paused when the hero is off-screen or the tab is hidden.

Shaders are exported as strings from `.ts` files so they work under Turbopack and webpack with
no loader configuration.

### Tuning the look

- Sphere size and position: `ParticleUniverse.tsx` (`scale`, `yOff`).
- Density, brightness, silhouette: `buildFieldData` in `lib/three-utils.ts`.
- Cluster positions and shapes: `data/clusters.ts`.
- Glow: the `<Bloom>` props in `ParticleUniverse.tsx`.
- Frame size, typography, spacing: the "Hero" block in `app/globals.css`.

### Accessibility and fallbacks

- `prefers-reduced-motion`: smooth scrolling, reveals and particle motion are switched off;
  all content is shown immediately.
- No WebGL: a static SVG sphere is rendered and the whole site stays navigable.
- Menu and case-study views trap focus, close on Escape and restore focus; the intensity slider
  responds to arrow keys; the embedding experiment can be driven from the keyboard.
