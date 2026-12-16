#!/usr/bin/env node
/**
 * Fails if any public/glb-model/models/ .glb exceeds the 800 KB budget.
 *
 * Usage (from apps/school-web/):
 *   node scripts/check-glb-budget.mjs
 */
import { existsSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const MODELS = join(ROOT, "public", "glb-model", "models");
const BUDGET_BYTES = 800 * 1024;

function walkGlb(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walkGlb(full, acc);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith(".glb")) acc.push(full);
  }
  return acc;
}

function fmt(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const files = walkGlb(MODELS).sort();
const offenders = [];

for (const file of files) {
  const size = statSync(file).size;
  if (size > BUDGET_BYTES) {
    offenders.push({ rel: relative(MODELS, file), size });
  }
}

if (offenders.length === 0) {
  console.log(`✓ All ${files.length} GLB(s) under ${fmt(BUDGET_BYTES)}`);
  process.exit(0);
}

console.error(`✗ ${offenders.length} GLB(s) over ${fmt(BUDGET_BYTES)} budget:\n`);
for (const o of offenders) {
  console.error(`  ${o.rel}  ${fmt(o.size)}`);
}
console.error(
  "\nCompression alone may not fix these — source needs decimation (see glb-asset-pipeline §3).",
);
process.exit(1);
