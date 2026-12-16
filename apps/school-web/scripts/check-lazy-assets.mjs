#!/usr/bin/env node
/**
 * Find 3D assets a simulation renders but never preloads.
 *
 * Each simulation warms a set of models up front (wave 1) and another in the
 * background once the scene is interactive (wave 2). Anything referenced by a
 * component but absent from both waves is fetched, parsed, transcoded and
 * uploaded at the exact moment the student triggers it — so the first Run /
 * Launch / view switch stalls for as long as that takes, then feels fine
 * afterwards because the result is cached.
 *
 * Reports per simulation:
 *   MISSING  — rendered but never preloaded (a first-use stall)
 *   UNUSED   — preloaded but never rendered (wasted bandwidth and VRAM)
 *
 * Usage (from apps/school-web/):
 *   node scripts/check-lazy-assets.mjs
 *   node scripts/check-lazy-assets.mjs --ci
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const DIY = join(ROOT, "src", "features", "diy");
const OPTIMIZED = join(ROOT, "public", "glb-model", "models-optimized");
const CI = process.argv.includes("--ci");

function walk(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, e.name);
    if (e.isDirectory()) walk(full, acc);
    else if (/\.tsx?$/.test(e.name)) acc.push(full);
  }
  return acc;
}

function simulationDirs() {
  const out = [];
  for (const cls of readdirSync(DIY, { withFileTypes: true })) {
    if (!cls.isDirectory() || !cls.name.startsWith("class-")) continue;
    const projects = join(DIY, cls.name, "projects");
    if (!existsSync(projects)) continue;
    for (const p of readdirSync(projects, { withFileTypes: true })) {
      const sim = join(projects, p.name, "part-c-simulation");
      if (existsSync(sim)) out.push({ name: p.name, dir: sim });
    }
  }
  return out;
}

/** `key: '/models/…'` pairs declared anywhere in the simulation. */
function assetMap(files) {
  const map = new Map();
  for (const f of files) {
    const src = readFileSync(f, "utf8");
    for (const m of src.matchAll(/(\w+)\s*:\s*'(\/models\/[^']+\.(?:glb|gltf|fbx))'/g)) {
      map.set(m[1], m[2]);
    }
  }
  return map;
}

/**
 * URLs reachable from the warmup / rest lists.
 *
 * Simulations name these lists inconsistently (LAUNCH_WARMUP_URLS,
 * DEFENCE_WARMUP, WARMUP_URLS …) and usually spread them into the warmer
 * config, so resolve array constants first and expand `...SPREADS` — matching
 * only on the literal names produced a large false-positive rate.
 */
function preloadedSet(files, map) {
  const arrays = new Map(); // NAME -> raw array body
  for (const f of files) {
    const src = readFileSync(f, "utf8");
    for (const m of src.matchAll(/(?:const|let|var)\s+([A-Z][A-Z0-9_]*)\s*(?::[^=]+)?=\s*\[([\s\S]*?)\]\s*as\s+const|(?:const|let|var)\s+([A-Z][A-Z0-9_]*)\s*(?::[^=]+)?=\s*\[([\s\S]*?)\];/g)) {
      arrays.set(m[1] ?? m[3], m[2] ?? m[4]);
    }
  }

  const urls = new Set();
  const seen = new Set();

  function expand(body, depth = 0) {
    if (depth > 6) return;
    for (const lit of body.matchAll(/'(\/models\/[^']+)'/g)) urls.add(lit[1].split("?")[0]);
    for (const id of body.matchAll(/\b\w+\.(\w+)\b/g)) {
      if (map.has(id[1])) urls.add(map.get(id[1]));
    }
    for (const sp of body.matchAll(/\.\.\.\s*([A-Z][A-Z0-9_]*)/g)) {
      const name = sp[1];
      if (seen.has(name)) continue;
      seen.add(name);
      if (arrays.has(name)) expand(arrays.get(name), depth + 1);
    }
  }

  // Anything the preload module can reach counts as preloaded. Trying to model
  // each call shape (warmupUrls, spreads, extraRest closures, preloadGltfUrls,
  // requestIdleCallback wrappers…) produced false positives every time; what
  // matters is only whether the asset is mentioned by the preload path at all.
  for (const f of files) {
    if (!/preload/i.test(f)) continue;
    const src = readFileSync(f, "utf8");
    expand(src);
    for (const id of src.matchAll(/\b([A-Z][A-Z0-9_]{2,})\b/g)) {
      const name = id[1];
      if (!seen.has(name) && arrays.has(name)) {
        seen.add(name);
        expand(arrays.get(name), 1);
      }
    }
  }
  return urls;
}

/** Everything actually rendered: literal URLs and `MODELS.key` uses in components. */
function renderedSet(files, map) {
  const used = new Set();
  for (const f of files) {
    if (/preload|Models\.ts$|Assets\.ts$/i.test(f)) continue; // declaration files, not renders
    const src = readFileSync(f, "utf8");
    for (const m of src.matchAll(/'(\/models\/[^']+\.(?:glb|gltf|fbx))'/g)) used.add(m[1].split("?")[0]);
    for (const m of src.matchAll(/\b[A-Z_]+MODELS?\.(\w+)/g)) {
      if (map.has(m[1])) used.add(map.get(m[1]));
    }
    for (const m of src.matchAll(/\bMODELS\.(\w+)/g)) {
      if (map.has(m[1])) used.add(map.get(m[1]));
    }
  }
  return used;
}

function sizeOf(url) {
  const rel = url.replace(/^\/models\//, "");
  const p = join(OPTIMIZED, ...rel.split("/"));
  try {
    return statSync(p).size;
  } catch {
    return 0;
  }
}
const fmt = (b) => (b ? (b < 1048576 ? `${(b / 1024).toFixed(0)} KB` : `${(b / 1048576).toFixed(2)} MB`) : "?");

let totalMissing = 0;
let totalMissingBytes = 0;
const rows = [];

for (const { name, dir } of simulationDirs()) {
  const files = walk(dir);
  if (files.length === 0) continue;
  const map = assetMap(files);
  const pre = preloadedSet(files, map);
  const used = renderedSet(files, map);

  const missing = [...used].filter((u) => !pre.has(u)).sort();
  const unused = [...pre].filter((u) => !used.has(u)).sort();
  const bytes = missing.reduce((a, u) => a + sizeOf(u), 0);
  totalMissing += missing.length;
  totalMissingBytes += bytes;
  rows.push({ name, missing, unused, bytes, total: used.size });
}

rows.sort((a, b) => b.bytes - a.bytes || b.missing.length - a.missing.length);

for (const r of rows) {
  if (r.missing.length === 0 && r.unused.length === 0) continue;
  console.log(`\n${r.name}  (${r.total} asset(s) rendered)`);
  if (r.missing.length) {
    console.log(`  MISSING from both preload waves — stalls on first use (${fmt(r.bytes)}):`);
    for (const u of r.missing) console.log(`    ${fmt(sizeOf(u)).padStart(9)}  ${u}`);
  }
  if (r.unused.length) {
    console.log(`  preloaded but never rendered — wasted download:`);
    for (const u of r.unused) console.log(`    ${fmt(sizeOf(u)).padStart(9)}  ${u}`);
  }
}

console.log(
  `\n${totalMissing} asset(s) across ${rows.filter((r) => r.missing.length).length} simulation(s) ` +
    `load on demand instead of during a preload wave (${fmt(totalMissingBytes)} total).`,
);
console.log(
  "Fix: add them to the simulation's warmup (needed for the first screen) or rest\n" +
    "(everything else) list, so they arrive while the loading cover is up rather than\n" +
    "when the student clicks.",
);

process.exit(CI && totalMissing > 0 ? 1 : 0);
