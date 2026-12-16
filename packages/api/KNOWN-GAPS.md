# Known Gaps & Missing Assets

This document lists things referenced in the codebase but **not included** in this
reference kit. A new developer should be aware of these before starting work.

---

## 1. Missing Audio File: `alarm-buzzer.mp3`

**Referenced in:** `03-data/projects.ts` (line 74, 99)
```typescript
soundUrl: '/sounds/alarm-buzzer.mp3'
```

**Status:** The `/public/sounds/` directory in the source repo only contains a
`.gitkeep` — the mp3 file was never created.

**Impact on this package:** NONE. `FarmSimulation3D.tsx` does NOT use this file.
It synthesizes the alarm sound directly via the Web Audio API (oscillators).
The `soundUrl` field in `projects.ts` is a leftover from an earlier design.

**Action needed:** If you want to use a real mp3 alarm sound instead of
synthesized audio, source a buzzer/alarm mp3 file and place it at
`public/sounds/alarm-buzzer.mp3`. Otherwise, ignore this field.

---

## 2. Missing Kit GLB: `assembled.glb`

**Referenced in:** `03-data/projects.ts` (line 61)
```typescript
kitGltfUrl: '/models/kits/g6-agri-1/assembled.glb'
```

**Status:** The `/public/models/kits/g6-agri-1/` directory only contains a
`.gitkeep` — the assembled kit GLB was never created.

**Impact:** NONE for the runnable app. `KitViewer3D.tsx` builds the assembled
kit view from individual component GLBs (breadboard + ir-sensor + led + buzzer),
not from a single pre-assembled GLB. The `kitGltfUrl` field is unused in the
current implementation.

**Action needed:** None unless you want to show a pre-assembled kit model
instead of composing it from parts.

---

## 3. Component GLBs — Sizes & Notes

These ARE included in this package (in `05-assets/` and `06-runnable-app/public/`):

| Model | Size | Used by |
|---|---|---|
| `breadboard/model.glb` | 4.4 MB | Circuit view (KitViewer3D) |
| `ir-sensor/model.glb` | 2.7 MB | Circuit view (KitViewer3D) |
| `led/model.glb` | 72 KB | Circuit view (KitViewer3D) + SoilDryness |
| `buzzer/model.glb` | 44 KB | Circuit view (KitViewer3D) |
| `arduino-uno/model.glb` | 3.7 MB | SoilDrynessViewer3D (NOT included — only needed for soil sim) |
| `soil-moisture-sensor/model.glb` | 20 KB | SoilDrynessViewer3D (NOT included — only needed for soil sim) |

**Note:** The `arduino-uno` and `soil-moisture-sensor` GLBs are NOT included
because the runnable app only demonstrates the AgriTech alarm simulation, not
the soil dryness simulation. They exist in the source repo at
`apps/web/public/models/components/` if you need them.

---

## 4. `SimulationTab.tsx` is a Placeholder

**File:** `02-engine/SimulationTab.tsx`

This component renders a "Simulation Canvas (placeholder)" message. It was the
original stub before `KitViewer3D` + `FarmSimulation3D` were built.

**Status:** Superseded. The actual simulation is rendered by `KitViewer3D.tsx`,
not `SimulationTab.tsx`. It's included in this package for reference only — to
show the evolution from placeholder to full implementation.

**Action needed:** Do not use `SimulationTab.tsx` in new work. Use
`KitViewer3D.tsx` as the integration pattern.

---

## 5. Backend `simulation-service` is a Stub

The source repo has `apps/services/simulation-service/src/app.ts` — a 15-line
Express health-check stub. It is NOT the simulation engine.

**The real simulation engine is the React Three Fiber component**
(`FarmSimulation3D.tsx`) running entirely in the browser. The backend service
is not involved in rendering simulations.

**Action needed:** None. Do not look for a backend simulation API — there isn't
one. All simulation logic is client-side.

---

## 6. Tailwind Config is Simplified

The runnable app's `tailwind.config.ts` is a minimal version (no custom colors,
animations, or font families). The parent project's config has design tokens,
XP animations, and custom fonts.

**Impact:** The simulation components use CSS custom properties
(`var(--color-text-heading)`, etc.) which are defined in `globals.css`, not
Tailwind config. So the simplified Tailwind config is sufficient.

**Action needed:** If you integrate into the full Edinnoverse app, use the
parent project's `tailwind.config.ts` instead.

---

## 7. No Tests Included

The source repo has Playwright smoke tests and Vitest unit tests, but none
specifically test the simulation components.

**Action needed:** Write tests as you build new simulations. The state machine
(`IDLE → CALM → APPROACHING → ALARM → RESOLVING`) is the most testable unit.
