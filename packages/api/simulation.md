# Simulation Spec

> **Scope:** Authoritative contract for all 125 DIY Virtual Lab project simulations across 8 domains.
> Every `FarmSimulation3D`, `CitySimulation3D`, etc. component must conform to the patterns defined here.
> Read this file before writing any simulation code.

---

## 1. What a Simulation Is

A **simulation** is the real-world context view shown to a student after they successfully assemble a circuit in the DIY Lab. It answers the question: *"What does this circuit actually DO in the real world?"*

It is **not** a circuit diagram or breadboard view — that is the Circuit View (handled by `KitViewer3D` / `BreadboardCanvas`).

A simulation must:
- Render a recognisable real-world environment matching the project's domain and problem statement
- Show the student's assembled circuit having an effect on the world (LED turns on → field lights up)
- Progress through a defined **state machine** (Calm → Event → Alarm/Response → Resolution)
- Display contextual Edibot messages at each state transition
- Be visually at game quality (EA Sports / FarmVille reference level — not cartoon or schematic)
- Run entirely in-browser using Three.js + React Three Fiber (no external game engine)

---

## 2. Architecture

### File location
```
apps/web/src/components/diy-lab/simulations/
  FarmSimulation3D.tsx          # AgriTech projects
  CitySimulation3D.tsx          # Smart Infra & Automation
  LabSimulation3D.tsx           # Sensor Types (generic lab bench)
  VehicleSimulation3D.tsx       # Automotive Tech
  PerimeterSimulation3D.tsx     # Defence & Security
  SpaceSimulation3D.tsx         # Aerospace & Astronomy
  NetworkSimulation3D.tsx       # Information Technology
  HospitalSimulation3D.tsx      # HealthTech
```

### Tab structure in KitViewer3D
```
[ 🔌 Circuit View ]   [ 🌾 Farm Simulation ]   (tabs, not separate pages)
```
- Both tabs share the same `simulating` state
- Switching tabs mid-simulation preserves state
- The simulation view is the **primary showcase** — Circuit View is secondary reference

### Shared props interface (all simulation components)
```typescript
interface SimulationProps {
  simulating: boolean;          // IR beam armed / circuit powered
  onAlarmTriggered: () => void; // fires when event crosses sensor
  onSimulationEnd: () => void;  // fires when state returns to CALM
  muted: boolean;
}
```

---

## 3. Simulation State Machine (universal)

All simulations follow this 4-state machine:

```
IDLE ──[Start Simulation]──► CALM ──[Trigger Event]──► APPROACHING
                                                              │
                              CALM ◄──[Event ends]──── ALARM/RESPONSE
```

| State | Description | Duration |
|---|---|---|
| `IDLE` | Before student clicks "Simulate". Dark/inactive. | Until button press |
| `CALM` | Circuit armed, environment peaceful. All outputs OFF. | Until event triggered |
| `APPROACHING` | Threat/event approaches sensor. Tension build. | ~2–3 seconds |
| `ALARM` | Sensor triggered. Outputs fire (LED, buzzer). Environment reacts. | ~3 seconds |
| `RESOLVING` | Threat retreats, environment recovers. Edibot message. | ~2 seconds |

The cycle `CALM → APPROACHING → ALARM → RESOLVING → CALM` repeats each time the student presses "Send Event".

---

## 4. Visual Quality Standards

### Rendering
- **Tone mapping:** `THREE.ACESFilmicToneMapping`, exposure `0.7–0.9`
- **Shadows:** `castShadow` + `receiveShadow` on all scene meshes, `shadow-mapSize={[2048, 2048]}`
- **Post-processing:** `Bloom` (luminanceThreshold 0.18, mipmapBlur) + `Vignette` always on
- **Anti-aliasing:** `antialias: true` on WebGL renderer
- **Environment:** `@react-three/drei` `<Environment>` preset appropriate to scene (not `city` for farm)

### Geometry quality
- Minimum **8 radial segments** on cylinders, **12** on spheres
- Use `InstancedMesh` for repeated elements (crop rows, fence posts, stars, grass tufts)
- No flat unlit `MeshBasicMaterial` for scene objects — always `MeshStandardMaterial` with `roughness` + `metalness`
- Ground: large plane with `roughness=0.9`, `metalness=0.0`, subtle color texture via `vertexColors` or tiled UV

### Lighting
Each simulation defines its own lighting rig but must include:
- 1× primary directional light (sun/moon) with shadows enabled
- 1× ambient light (low intensity 0.2–0.5)
- 1× fill light (opposite side, no shadows, 30–50% of primary intensity)
- Scene-specific accent lights (e.g., window glow, lantern, alarm strobe)

### Camera
- Start position defined per simulation, settle via animated fly-in on first load
- `OrbitControls` always enabled with `minPolarAngle` / `maxPolarAngle` clamped to prevent going underground or straight overhead
- `autoRotate` only during `IDLE` state, stops on interaction

---

## 5. Domain Simulation Contracts

### 5.1 AgriTech (`FarmSimulation3D`)

**Environment:** Night-time farm, moonlit, crop rows, wooden perimeter fence, farmhouse silhouette in background

**Camera start:** `[0, 3.5, 7]`, FOV 55, settles to `[0, 1.8, 5.5]`

**Scene elements:**

| Element | Implementation | Notes |
|---|---|---|
| Ground | `PlaneGeometry` 30×30, dirt color `#5c4033`, `roughness=0.95` | Receiveds shadows |
| Crop rows | `InstancedMesh` — 8 rows × 12 stalks, cylinder body + sphere seed head | Color: `#4a7c3f` wheat green |
| Fence | `BoxGeometry` posts (0.08×0.6×0.08) + rails (0.05×0.06×L), color `#8B6914` | Perimeter rectangle |
| Moon | `SphereGeometry` r=0.4, `MeshStandardMaterial` emissive `#fffde7`, emissiveIntensity 1.5 | Position `[-8, 10, -15]` |
| Stars | `InstancedMesh` 200× tiny spheres or `Points` | Scattered across sky hemisphere |
| Farmhouse | Composite `BoxGeometry` — body + roof prism, warm window glow `#fff59d` | Background, `z=-12` |
| IR sensor | Mounted on fence post at gate, red LED dot, beam line visible across gap | Scales with breadboard component |
| Trees | 4–6 silhouette trees (dark green cone + cylinder) at field edges | `z=-8...-14` |
| Fog | `<fog attach="fog" color="#0a0e1a" near={12} far={28} />` | Night depth |

**Lighting rig:**

| Light | Type | Position | Color | Intensity |
|---|---|---|---|---|
| Moonlight | `directionalLight` | `[-8, 12, -10]` | `#c5cae9` (cool blue) | 0.45 |
| Ambient | `ambientLight` | — | `#1a237e` | 0.15 |
| Fill | `directionalLight` | `[8, 4, 8]` | `#e3f2fd` | 0.2 |
| Lantern | `pointLight` | farmhouse window position | `#fff59d` | 0.6, distance 5 |
| Alarm strobe | `pointLight` | gate position, dynamic | `#ff1744` | 0 → 2.5 on ALARM |

**Simulation states:**

| State | What happens |
|---|---|
| `CALM` | Farm quiet. IR beam faint green line at gate. Crickets audio. Edibot: *"All quiet. The crops are safe for now..."* |
| `APPROACHING` | Animal group (3 deer) moves from `x=-8` toward gate. Footstep sounds. Tension music rises. Camera nudges slightly toward fence. Edibot: *"Something is approaching the field boundary!"* |
| `ALARM` | IR beam broken. LED on sensor flashes red. Alarm strobe fires. Gate area flashes. Animals freeze then run back. Buzzer audio plays. Green "FIELD PROTECTED" banner appears. Edibot: *"Your alarm worked! The animals are scared away!"* |
| `RESOLVING` | Animals flee off-screen. Farm returns to calm. Strobe fades. Edibot celebrates. |

**Animals:**
- Deer proxy: elongated body (`CapsuleGeometry` or `BoxGeometry` 0.6×0.35×0.25), 4 legs (thin cylinders), neck cylinder, head box, antlers (2 thin tapered cones), ears (small flattened spheres)
- Color: `#c8a876` (tan), legs `#a0856a`
- Walk animation: leg rotation sinusoidal via `useFrame`
- 3 deer in a loose group, slight position offsets

**Characters (future):** Replace procedural deer with GLTF models when available from assets pipeline.

---

### 5.2 Smart Infra & Automation (`CitySimulation3D`)

**Environment:** Night city intersection, street lights, smart traffic signal, pedestrian crossing

*(Full spec to be defined when first Smart Infra project is implemented)*

---

### 5.3 Sensor Types (`LabSimulation3D`)

**Environment:** Science lab bench with sensor mounted on stand, measurement readout display, clean white/grey room

*(Full spec to be defined when first Sensor Types project is implemented)*

---

### 5.4 Automotive Tech (`VehicleSimulation3D`)

**Environment:** Test track or parking lot, vehicle with sensor mounted, obstacle course

*(Full spec to be defined when first Automotive project is implemented)*

---

### 5.5 Defence & Security (`PerimeterSimulation3D`)

**Environment:** Industrial perimeter at night, chain-link fence, guard post, searchlight

*(Full spec to be defined when first Defence project is implemented)*

---

### 5.6 Aerospace & Astronomy (`SpaceSimulation3D`)

**Environment:** Launch pad or orbital view, satellite/rocket, Earth curvature in background

*(Full spec to be defined when first Aerospace project is implemented)*

---

### 5.7 Information Technology (`NetworkSimulation3D`)

**Environment:** Server room or network diagram space, data packets visualised as moving spheres

*(Full spec to be defined when first IT project is implemented)*

---

### 5.8 HealthTech (`HospitalSimulation3D`)

**Environment:** Hospital room, patient bed, sensor on patient, monitoring screen

*(Full spec to be defined when first HealthTech project is implemented)*

---

## 6. Edibot Overlay Contract

Every simulation must render an Edibot overlay panel — an HTML overlay (not a `<Html>` Three.js element) positioned bottom-left of the canvas.

```tsx
// Standard Edibot message panel (absolute-positioned HTML over the canvas)
<EdibotPanel
  state={simulationState}   // 'calm' | 'approaching' | 'alarm' | 'resolving'
  messages={{
    calm: "All quiet. The crops are safe for now...",
    approaching: "Something is approaching the field boundary!",
    alarm: "Your alarm worked! The animals are scared away!",
    resolving: "Amazing work! Your circuit protected the field!",
  }}
/>
```

- Edibot avatar: animated Lottie (reuse existing Edibot Lottie assets) or static PNG
- Panel: `bg-[#0f172a]/80 backdrop-blur-sm`, rounded, white text, max-width 320px
- Auto-dismisses after 4 seconds in each state

---

## 7. Audio Contract

| State | Sound | File location |
|---|---|---|
| `CALM` | Cricket ambiance (loop) | `public/sounds/cricket-ambiance.mp3` |
| `APPROACHING` | Tense low drone (loop) | `public/sounds/tension-approach.mp3` |
| `ALARM` | Buzzer klaxon (oneshot) | `public/sounds/alarm-buzzer.mp3` |
| `RESOLVING` | Success chime (oneshot) | `public/sounds/success-chime.mp3` |

All audio controlled by the shared `muted` prop from parent.
Use `Howler.js` (already in tech stack) for audio management.

---

## 8. Performance Budget

| Metric | Limit |
|---|---|
| Draw calls per frame | ≤ 80 (use `InstancedMesh` aggressively) |
| Triangle count | ≤ 150k per scene |
| Texture memory | ≤ 64MB total |
| Target frame rate | 60 FPS on mid-range laptop (Intel Iris / M1) |
| Canvas size | Fixed height 480px, full parent width |

---

## 9. Project-to-Simulation Mapping

| Project ID | Project Name | Domain | Simulation Component | Status |
|---|---|---|---|---|
| g6-agri-1 | Crop Protection Alarm | AgriTech | `FarmSimulation3D` | 🟡 In Progress |
| g6-agri-2 | *(next AgriTech project)* | AgriTech | `FarmSimulation3D` | ⬜ Pending |
| ... | ... | ... | ... | ⬜ Pending |

> Add rows here as each project simulation is implemented.

---

## 10. Adding a New Simulation (Checklist)

When implementing a new project simulation:

- [ ] Define environment in this spec (Section 5.x)
- [ ] Create component file in `apps/web/src/components/diy-lab/simulations/`
- [ ] Implement all 4 simulation states
- [ ] Add Edibot messages for each state
- [ ] Wire up audio (use existing sounds or add new ones to `public/sounds/`)
- [ ] Add tab to `KitViewer3D` (or domain-specific viewer)
- [ ] Update project-to-simulation mapping table above
- [ ] Verify performance budget (≤80 draw calls, ≤150k triangles)
- [ ] TypeScript `npx tsc --noEmit` passes with zero new errors
