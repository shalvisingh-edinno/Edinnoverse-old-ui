#!/usr/bin/env node
/**
 * Aggressive second-pass optimize for GLBs still over the 800 KB budget.
 * Reads from public/glb-model/models/, writes back in place (temp file then rename).
 *
 * Skinned / animated GLBs are SKIPPED — mesh simplify destroys JOINTS/WEIGHTS
 * (spiky black characters). Re-optimize those via assets:optimize with the
 * skinned-safe path instead.
 *
 * Flags (gltf-transform): stronger mesh simplify + max texture edge 1024.
 * Usage (from apps/school-web/):
 *   node scripts/optimize-glb-aggressive.mjs
 *   node scripts/optimize-glb-aggressive.mjs --all
 *   node scripts/optimize-glb-aggressive.mjs --texture-size 512 --simplify-error 0.01
 */
import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  readdirSync,
  renameSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { randomBytes } from "node:crypto";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const MODELS = join(ROOT, "public", "glb-model", "models");
const BUDGET_BYTES = 800 * 1024;

function argValue(flag, fallback) {
  const i = process.argv.indexOf(flag);
  if (i >= 0 && process.argv[i + 1]) return process.argv[i + 1];
  return fallback;
}

const ALL = process.argv.includes("--all");
const SIMPLIFY_ERROR = argValue("--simplify-error", "0.01");
const TEXTURE_SIZE = argValue("--texture-size", "1024");
const SIMPLIFY_RATIO = argValue("--simplify-ratio", "");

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

function runGltfTransform(args) {
  return spawnSync("npx", ["--yes", "@gltf-transform/cli", ...args], {
    cwd: ROOT,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, npm_config_yes: "true" },
  });
}

function isSkinnedOrAnimated(glbPath) {
  const result = runGltfTransform(["inspect", glbPath]);
  const text = `${result.stdout || ""}\n${result.stderr || ""}`;
  if (/JOINTS_0/i.test(text)) return true;
  return /animated|walking|soldier|astronaut|goalkeeper|bearded_man|guard/i.test(
    glbPath,
  );
}

function optimizeOne(srcPath) {
  const before = statSync(srcPath).size;
  const rel = relative(MODELS, srcPath);

  if (isSkinnedOrAnimated(srcPath)) {
    return {
      rel,
      before,
      after: before,
      ok: true,
      skipped: true,
      reason: "skinned/animated — skip aggressive simplify",
    };
  }

  const tmpOut = join(tmpdir(), `glb-agg-${randomBytes(8).toString("hex")}.glb`);

  const args = [
    "optimize",
    srcPath,
    tmpOut,
    "--compress",
    "meshopt",
    "--texture-compress",
    "webp",
    "--texture-size",
    TEXTURE_SIZE,
    "--simplify",
    "true",
    "--simplify-error",
    SIMPLIFY_ERROR,
  ];
  if (SIMPLIFY_RATIO) {
    args.push("--simplify-ratio", SIMPLIFY_RATIO);
  }

  const result = runGltfTransform(args);

  if (result.status !== 0) {
    try {
      unlinkSync(tmpOut);
    } catch {
      /* ignore */
    }
    const err = (result.stderr || result.stdout || "unknown error").trim();
    return { rel, before, after: null, ok: false, error: err.slice(0, 500) };
  }

  const after = statSync(tmpOut).size;
  // Only replace if smaller (or equal) — never grow the asset.
  if (after < before) {
    const bak = `${srcPath}.pre-agg.bak`;
    copyFileSync(srcPath, bak);
    renameSync(tmpOut, srcPath);
    unlinkSync(bak);
  } else {
    unlinkSync(tmpOut);
  }

  const finalSize = statSync(srcPath).size;
  return { rel, before, after: finalSize, ok: true };
}

const inputs = walkGlb(MODELS)
  .sort()
  .filter((p) => ALL || statSync(p).size > BUDGET_BYTES);

if (inputs.length === 0) {
  console.log("No GLBs to process (all under 800 KB, or none found).");
  process.exit(0);
}

console.log(
  `Aggressive optimize ${inputs.length} GLB(s) (simplify-error=${SIMPLIFY_ERROR}, texture-size=${TEXTURE_SIZE}${SIMPLIFY_RATIO ? `, simplify-ratio=${SIMPLIFY_RATIO}` : ""})\n`,
);

const rows = [];
for (let i = 0; i < inputs.length; i++) {
  const src = inputs[i];
  process.stdout.write(`[${i + 1}/${inputs.length}] ${relative(MODELS, src)} … `);
  const row = optimizeOne(src);
  rows.push(row);
  if (!row.ok) {
    console.log(`FAIL\n  ${row.error}`);
  } else if (row.skipped) {
    console.log(`SKIP (${row.reason})`);
  } else {
    const pct =
      row.before > 0
        ? (((row.before - row.after) / row.before) * 100).toFixed(0)
        : "0";
    const flag = row.after > BUDGET_BYTES ? " ⚠ over 800KB" : " ✓";
    console.log(`${fmt(row.before)} → ${fmt(row.after)} (−${pct}%)${flag}`);
  }
}

let totalBefore = 0;
let totalAfter = 0;
let overBudget = 0;
let failed = 0;
let skipped = 0;
for (const r of rows) {
  totalBefore += r.before;
  if (r.after != null) totalAfter += r.after;
  if (!r.ok) failed += 1;
  else if (r.skipped) skipped += 1;
  else if (r.after > BUDGET_BYTES) overBudget += 1;
}

console.log("\n=== Aggressive pass summary ===");
console.log(
  `TOTAL: ${fmt(totalBefore)} → ${fmt(totalAfter)} | still over 800KB: ${overBudget} | skipped skinned: ${skipped} | failed: ${failed}`,
);

writeFileSync(
  join(ROOT, "scripts", "glb-optimize-aggressive-report.json"),
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      simplifyError: SIMPLIFY_ERROR,
      textureSize: TEXTURE_SIZE,
      budgetBytes: BUDGET_BYTES,
      totalBefore,
      totalAfter,
      overBudget,
      failed,
      skipped,
      rows,
    },
    null,
    2,
  ),
);

if (failed > 0) process.exit(1);
