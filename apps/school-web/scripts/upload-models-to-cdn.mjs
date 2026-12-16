#!/usr/bin/env node
/**
 * Upload selected DIY models from public/glb-model/models/ to the models CDN (S3).
 *
 * Requires AWS credentials with write access to the bucket behind
 * https://models.edinnoverse.com (set MODELS_S3_BUCKET, optional AWS_PROFILE).
 *
 * Usage (from apps/school-web/):
 *   MODELS_S3_BUCKET=your-bucket node scripts/upload-models-to-cdn.mjs
 *   MODELS_S3_BUCKET=your-bucket node scripts/upload-models-to-cdn.mjs --all
 *
 * Default: fixed skinned characters + headlight roads (CDN copies are damaged).
 */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const MODELS = join(ROOT, "public", "glb-model", "models");
/** Fallback when uploading after local public/ copies were removed. */
const FIXED_BACKUP = process.env.MODELS_FIXED_DIR || "/tmp/edinno-fixed-skinned";
const BUCKET = process.env.MODELS_S3_BUCKET || "";
const PREFIX = (process.env.MODELS_S3_PREFIX || "models").replace(/\/$/, "");
const ALL = process.argv.includes("--all");

const DEFAULT_FILES = [
  "obstacle-alert-system/animated_floating_astronaut_in_space_suit_loop.glb",
  "motion-detection-light/guard-walking.fbx",
  "auto-headlight-system/road.glb",
  "auto-headlight-system/street-road.glb",
];

function resolveUploadPath(rel) {
  const primary = join(MODELS, rel);
  if (existsSync(primary)) return primary;
  const base = rel.split("/").pop();
  const backup = join(FIXED_BACKUP, base);
  if (existsSync(backup)) return backup;
  return primary;
}

function walkFiles(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, acc);
    else if (/\.(glb|fbx)$/i.test(entry.name)) acc.push(full);
  }
  return acc;
}

function fmt(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

if (!BUCKET) {
  console.error(
    "Set MODELS_S3_BUCKET to the S3 bucket for models.edinnoverse.com, then re-run.\n" +
      "Example:\n" +
      "  MODELS_S3_BUCKET=edinnoverse-models AWS_PROFILE=edinno \\\n" +
      "    node scripts/upload-models-to-cdn.mjs",
  );
  process.exit(1);
}

const inputs = ALL
  ? walkFiles(MODELS).sort().map((full) => ({
      file: full,
      rel: relative(MODELS, full).replace(/\\/g, "/"),
    }))
  : DEFAULT_FILES.map((rel) => {
      const file = resolveUploadPath(rel);
      if (!existsSync(file)) {
        console.error(`Missing file: ${rel} (also checked ${FIXED_BACKUP})`);
        return null;
      }
      return { file, rel };
    }).filter(Boolean);

if (inputs.length === 0) {
  console.error("No files to upload.");
  process.exit(1);
}

console.log(`Uploading ${inputs.length} file(s) → s3://${BUCKET}/${PREFIX}/\n`);

let failed = 0;
for (const { file, rel } of inputs) {
  const key = `${PREFIX}/${rel}`;
  const size = fmt(statSync(file).size);
  process.stdout.write(`${rel} (${size}) … `);
  const result = spawnSync(
    "aws",
    [
      "s3",
      "cp",
      file,
      `s3://${BUCKET}/${key}`,
      "--cache-control",
      "public,max-age=31536000,immutable",
      "--content-type",
      /\.fbx$/i.test(rel) ? "application/octet-stream" : "model/gltf-binary",
    ],
    { encoding: "utf8", env: process.env },
  );
  if (result.status !== 0) {
    failed += 1;
    console.log("FAIL");
    console.error((result.stderr || result.stdout || "").trim().slice(0, 400));
  } else {
    console.log("OK");
  }
}

if (failed > 0) {
  console.error(`\n${failed} upload(s) failed.`);
  process.exit(1);
}

console.log(
  "\nDone. CDN URLs (after cache purge if needed):\n" +
    DEFAULT_FILES.map(
      (f) => `  https://models.edinnoverse.com/models/${f}`,
    ).join("\n"),
);
