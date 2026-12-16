#!/usr/bin/env node
/**
 * Find transmissive materials declared in simulation JSX.
 *
 * `transmission > 0` (KHR_materials_transmission — real refracting glass) is
 * the most expensive single property in three.js, and its cost is scene-global
 * rather than proportional to the object. One transmissive material anywhere
 * makes WebGLRenderer run renderTransmissionPass every frame: the entire scene
 * is re-rendered into a viewport-sized 4x-MSAA target and its mipmap chain
 * regenerated, on top of the normal pass. With animated characters, shadows and
 * a few dozen props mounted, that roughly halves the frame rate for the rest of
 * the session — the simulation "loads fine, then hangs".
 *
 * `conditionSceneMaterials` converts transmissive materials to alpha on the
 * live scene, which covers glass arriving inside GLB models. It cannot be
 * relied on for JSX-declared materials: R3F re-applies element props on every
 * render of that element, putting `transmission` straight back after the
 * conversion, and the scene scan that would fix it again only runs when the
 * scene's object count changes.
 *
 * So JSX is the one place it has to be right at the source. Use ordinary alpha
 * (`transparent` + `opacity`) instead — for water in a tank or glass in a
 * window the difference is close to invisible, and it is already what most
 * devices render.
 *
 * Usage (from apps/school-web/):
 *   node scripts/check-transmission.mjs
 *   node scripts/check-transmission.mjs --ci     # exit 1 if any found
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const SRC = join(ROOT, "src", "features", "diy");
const CI = process.argv.includes("--ci");

if (!existsSync(SRC)) {
  console.error(`No DIY source at ${SRC}`);
  process.exit(1);
}

/** @returns {string[]} */
function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.tsx$/.test(entry.name)) out.push(full);
  }
  return out;
}

const findings = [];

for (const file of walk(SRC)) {
  const lines = readFileSync(file, "utf8").split(/\r?\n/);
  lines.forEach((line, i) => {
    // `transmission={0.4}` / `transmission={x}` — but not `transmission={0}`,
    // which is the explicit "off" some materials set deliberately.
    const m = line.match(/\btransmission=\{\s*([^}]*)\s*\}/);
    if (m) {
      const value = m[1].trim();
      if (value === "0" || value === "0.0") return;
      findings.push({ file, line: i + 1, text: line.trim(), value, kind: "transmission" });
      return;
    }
    // drei's MeshTransmissionMaterial is the same pass, always on.
    if (/<MeshTransmissionMaterial\b/.test(line)) {
      findings.push({
        file,
        line: i + 1,
        text: line.trim(),
        value: "(component)",
        kind: "MeshTransmissionMaterial",
      });
    }
  });
}

if (!findings.length) {
  console.log("✓ No transmissive materials declared in simulation JSX.");
  process.exit(0);
}

const byFile = new Map();
for (const f of findings) {
  const rel = relative(ROOT, f.file).replace(/\\/g, "/");
  if (!byFile.has(rel)) byFile.set(rel, []);
  byFile.get(rel).push(f);
}

console.log(
  `${findings.length} transmissive material(s) in JSX across ${byFile.size} file(s).\n` +
    "Each one makes the renderer draw the whole scene a second time, every frame:\n",
);
for (const [file, list] of [...byFile.entries()].sort((a, b) => b[1].length - a[1].length)) {
  console.log(`  ${file}`);
  for (const f of list) {
    console.log(`    ${String(f.line).padStart(5)}  [${f.kind}]  ${f.text}`);
  }
  console.log("");
}
console.log(
  "Fix: drop `transmission` / `thickness` / `ior` / `attenuation*` and use\n" +
    "`transparent` with an `opacity` of about `1 - transmission * 0.78`, which is\n" +
    "what conditionSceneMaterials converts live-scene glass to. Keep `color`,\n" +
    "`roughness`, `metalness` and `clearcoat` as they are.",
);

process.exit(CI ? 1 : 0);
