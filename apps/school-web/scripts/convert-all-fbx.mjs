#!/usr/bin/env node
/**
 * Convert every .fbx in a source tree to an optimized .glb in models-optimized/.
 *
 * Source tree is read-only; each .fbx keeps its relative path and gains a .glb
 * extension, so `secure-access-it/walking.fbx` becomes
 * `models-optimized/secure-access-it/walking.glb`.
 *
 * Usage (from apps/school-web/):
 *   node scripts/convert-all-fbx.mjs --source models-cdn
 *   node scripts/convert-all-fbx.mjs --source models-cdn --only secure-access-it
 */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, statSync, writeFileSync, readFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");

const args = process.argv.slice(2);
const flag = (name, fallback = null) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const SRC = join(ROOT, "public", "glb-model", flag("--source", "models"));
const OUT = join(ROOT, "public", "glb-model", "models-optimized");
const MANIFEST = join(OUT, "fbx-manifest.json");
const ONLY = flag("--only");

const toPosix = (p) => p.split(sep).join("/");
const fmt = (b) =>
  b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(2)} MB`;

function walk(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else if (/\.fbx$/i.test(entry.name)) acc.push(full);
  }
  return acc;
}

let files = walk(SRC).sort();
if (ONLY) {
  const needle = ONLY.toLowerCase();
  files = files.filter((f) => toPosix(relative(SRC, f)).toLowerCase().includes(needle));
}
if (files.length === 0) {
  console.error(`No .fbx found under ${toPosix(relative(ROOT, SRC))}`);
  process.exit(1);
}

console.log(
  `Converting ${files.length} FBX → GLB\n` +
    `  source : ${toPosix(relative(ROOT, SRC))}  (read-only)\n` +
    `  output : ${toPosix(relative(ROOT, OUT))}\n`,
);

const results = {};
let totalBefore = 0;
let totalAfter = 0;
let failed = 0;

for (const [i, file] of files.entries()) {
  const rel = toPosix(relative(SRC, file));
  const outRel = rel.replace(/\.fbx$/i, ".glb");
  const dest = join(OUT, ...outRel.split("/"));
  const before = statSync(file).size;

  process.stdout.write(`  [${i + 1}/${files.length}] ${rel} … `);

  const run = spawnSync(
    process.execPath,
    [join(__dirname, "fbx-to-glb-node.mjs"), file, dest],
    { cwd: ROOT, encoding: "utf8", maxBuffer: 512 * 1024 * 1024 },
  );

  if (run.status !== 0 || !existsSync(dest)) {
    failed += 1;
    const reason = (run.stderr || run.stdout || "unknown").trim().split("\n").pop();
    console.log(`FAILED — ${reason.slice(0, 110)}`);
    results[rel] = { before, after: 0, status: "failed", reason: reason.slice(0, 200) };
    continue;
  }

  const after = statSync(dest).size;
  totalBefore += before;
  totalAfter += after;
  // Surface anything the converter warned about — untextured output especially.
  const warned = (run.stdout || "").includes("warning:");
  console.log(
    `${fmt(before)} → ${fmt(after)}  −${(((before - after) / before) * 100).toFixed(0)}%${warned ? "  [see warning]" : ""}`,
  );
  if (warned) {
    for (const line of (run.stdout || "").split("\n").filter((l) => l.includes("warning:"))) {
      console.log(`        ${line.trim()}`);
    }
  }
  results[rel] = { before, after, status: "ok", output: outRel };
}

writeFileSync(
  MANIFEST,
  `${JSON.stringify({ generated: new Date().toISOString(), source: toPosix(relative(ROOT, SRC)), files: results }, null, 2)}\n`,
);

const saved = totalBefore - totalAfter;
console.log(
  `\nTotal ${fmt(totalBefore)} → ${fmt(totalAfter)} (saved ${fmt(saved)}, ` +
    `${totalBefore ? ((saved / totalBefore) * 100).toFixed(1) : 0}%)${failed ? `, ${failed} failed` : ""}`,
);
console.log(`Manifest: ${toPosix(relative(ROOT, MANIFEST))}`);
console.log(
  "\nNOTE: these .glb files are not loaded until the components stop calling useFBX().",
);
