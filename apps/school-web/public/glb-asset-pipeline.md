# GLB Asset Pipeline & Optimization Spec

> **App:** `apps/school-web`  
> **Scope:** How simulation / DIY Lab `.glb` assets are optimized, delivered, and budget-checked.  
> Excludes FBX animation clips and domain mascot PNGs (separate tracks).

---

## 0. Why this exists

3D assets must not ship as raw downloads. Without compression, scenes become slow on classroom Chromebooks.

```
public/glb-model/models/   →  assets:optimize (in place)  →  useGLTF('/models/...')
(optimized store)              (scripts)                      (app URL; next.config maps)
```

---

## 1. Folder convention

| Folder | Contents | App loads it? | Committed? |
|---|---|---|---|
| `public/glb-model/models/` | Optimized `.glb` / `.fbx` | via `/models/...` rewrite | Yes |
| `public/glb-asset-pipeline.md` | This spec | No | Yes |

**Rule:** drop replacements into `glb-model/models/<sim>/` with the same filename, then re-run optimize. App URLs stay `/models/...`.

---

## 2. Commands (from `apps/school-web/`)

```bash
pnpm run assets:optimize   # or: npm run assets:optimize
# reads/writes public/glb-model/models/**/*.glb
# static:   --compress meshopt --texture-compress webp --simplify-error 0.0001
# skinned:  same compression, but --simplify/--weld/--join/--flatten false + --compress false
# always:   metalrough first (SpecularGloss → metal/rough for Three.js)

pnpm run assets:check      # fails if any glb-model/models/**/*.glb > 800 KB
```

Scripts:

- `scripts/optimize-glb.mjs`
- `scripts/optimize-glb-aggressive.mjs` (skips skinned/animated — simplify destroys them)
- `scripts/check-glb-budget.mjs`

### Animated / skinned GLBs (critical)

Do **not** mesh-simplify characters (astronaut, soldiers, goalkeeper, etc.). Simplify / weld / join remaps vertices and breaks `JOINTS_0` / `WEIGHTS_0` → spiky black meshes with lost color. The default `assets:optimize` detects skins and uses a skinned-safe path. `assets:optimize:aggressive` skips those files entirely.

---

## 3. Budget

| Budget | Target |
|---|---:|
| Per-asset file size | ≤ **800 KB** |
| Scene triangles (visible at once) | ≤ 150,000 |
| Scene draw calls | ≤ 150 |

If still over 800 KB after optimize, run:

```bash
npx @gltf-transform/cli inspect public/glb-model/models/<path>.glb
```

---

## 4. Workflow — one new GLB

1. **Human:** Source asset (CC0 preferred, CC-BY OK with credit).
2. **Human:** If CC-BY → add entry to `public/glb-model/models/credits.json`.
3. **Human:** Place file at `public/glb-model/models/<sim-or-common>/<file>.glb`.
4. **Agent/Dev:** `pnpm run assets:optimize -- --only <rel-path>`
5. **Human:** Visual QA in the running sim.
6. **Agent/Dev:** `pnpm run assets:check`
7. **Human:** Approve PR touching `public/glb-model/models/**`.

---

## 5. Related layout

See `public/glb-model/models/README.md` for which simulation owns which folder.
