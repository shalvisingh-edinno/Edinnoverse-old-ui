#!/usr/bin/env node
/**
 * Upload the optimized asset tree to its own prefix on the models bucket.
 *
 *   public/glb-model/models-optimized/**  →  s3://<bucket>/models-optimized/**
 *
 * Writes ONLY under `models-optimized/`. The live `models/` prefix — the
 * originals everything currently loads — is never read, written or deleted, so
 * rolling back stays a matter of flipping NEXT_PUBLIC_OPTIMIZED_MODELS off.
 *
 * Dry run by default. Nothing is uploaded unless you pass --confirm.
 *
 * Usage (from apps/school-web/):
 *   node scripts/upload-optimized-to-cdn.mjs                 # list what would upload
 *   node scripts/upload-optimized-to-cdn.mjs --only common   # narrow it down
 *   node scripts/upload-optimized-to-cdn.mjs --confirm       # actually upload
 *   node scripts/upload-optimized-to-cdn.mjs --confirm --force   # re-upload unchanged files
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, sep, extname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const SRC = join(ROOT, "public", "glb-model", "models-optimized");

const args = process.argv.slice(2);
const flag = (name, fallback = null) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const CONFIRM = args.includes("--confirm");
const FORCE = args.includes("--force");
const ONLY = flag("--only");
const BUCKET = flag("--bucket", process.env.MODELS_S3_BUCKET || "edinnoverse-models");
const REGION = flag("--region", process.env.AWS_REGION || "ap-south-1");
/** Hard-coded destination prefix. */
const PREFIX = "models-optimized/";
/** Build metadata — useful locally, no reason to serve it. */
const SKIP = /(^|\/)(manifest|fbx-manifest)\.json$/;

// A typo here would write into the live originals, so refuse anything else.
if (!PREFIX.startsWith("models-optimized/")) {
  console.error("Refusing to run: destination prefix must stay under models-optimized/.");
  process.exit(1);
}

const CONTENT_TYPE = {
  ".glb": "model/gltf-binary",
  ".gltf": "model/gltf+json",
  ".bin": "application/octet-stream",
  ".fbx": "application/octet-stream",
  ".ktx2": "image/ktx2",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
};
const CACHE_CONTROL = "public, max-age=31536000, immutable";

async function loadS3() {
  try {
    return await import("@aws-sdk/client-s3");
  } catch {
    const { readdirSync: rd } = await import("node:fs");
    const { createRequire } = await import("node:module");
    const store = join(ROOT, "..", "..", "node_modules", ".pnpm");
    const match = rd(store).find((d) => d.startsWith("@aws-sdk+client-s3@"));
    if (!match) throw new Error("@aws-sdk/client-s3 not found — run pnpm install at the repo root");
    const pkg = join(store, match, "node_modules", "@aws-sdk", "client-s3");
    return createRequire(pathToFileURL(join(pkg, "package.json")).href)(pkg);
  }
}

function walk(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, e.name);
    if (e.isDirectory()) walk(full, acc);
    else acc.push(full);
  }
  return acc;
}

const fmt = (b) =>
  b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(2)} MB`;

if (!existsSync(SRC)) {
  console.error(`No optimized tree at ${relative(ROOT, SRC)} — run assets:optimize:v2 first.`);
  process.exit(1);
}

let files = walk(SRC).sort();
files = files.filter((f) => !SKIP.test(relative(SRC, f).split(sep).join("/")));
if (ONLY) {
  const needle = ONLY.toLowerCase();
  files = files.filter((f) => relative(SRC, f).split(sep).join("/").toLowerCase().includes(needle));
}
if (files.length === 0) {
  console.error(ONLY ? `Nothing matched --only ${ONLY}` : "Nothing to upload.");
  process.exit(1);
}

const totalBytes = files.reduce((a, f) => a + statSync(f).size, 0);

console.log(
  `${CONFIRM ? "UPLOAD" : "DRY RUN"} — ${files.length} file(s), ${fmt(totalBytes)}\n` +
    `  from : ${relative(ROOT, SRC).split(sep).join("/")}\n` +
    `  to   : s3://${BUCKET}/${PREFIX}\n` +
    `  cache: ${CACHE_CONTROL}\n` +
    `  NOTE : the live s3://${BUCKET}/models/ prefix is not touched.\n`,
);

const { S3Client, PutObjectCommand, HeadObjectCommand } = await loadS3();
const client = new S3Client({ region: REGION });

let uploaded = 0;
let skipped = 0;
let failed = 0;
let sentBytes = 0;

for (const [i, file] of files.entries()) {
  const rel = relative(SRC, file).split(sep).join("/");
  const key = `${PREFIX}${rel}`;
  const size = statSync(file).size;
  const type = CONTENT_TYPE[extname(file).toLowerCase()] || "application/octet-stream";

  if (!CONFIRM) {
    console.log(`  ${fmt(size).padStart(10)}  ${key}`);
    continue;
  }

  if (!FORCE) {
    try {
      const head = await client.send(new HeadObjectCommand({ Bucket: BUCKET, Key: key }));
      if (head.ContentLength === size) {
        skipped += 1;
        continue;
      }
    } catch {
      /* not present — upload it */
    }
  }

  try {
    await client.send(
      new PutObjectCommand({
        Bucket: BUCKET,
        Key: key,
        Body: readFileSync(file),
        ContentType: type,
        CacheControl: CACHE_CONTROL,
      }),
    );
    uploaded += 1;
    sentBytes += size;
    console.log(`  [${i + 1}/${files.length}] ${fmt(size).padStart(10)}  ${key}`);
  } catch (error) {
    failed += 1;
    console.error(`  [${i + 1}/${files.length}] FAILED ${key}: ${String(error.message).slice(0, 120)}`);
  }
}

if (!CONFIRM) {
  console.log(
    `\nDry run only — nothing was uploaded.\n` +
      `Re-run with --confirm to upload these ${files.length} file(s) (${fmt(totalBytes)}).`,
  );
  process.exit(0);
}

console.log(
  `\nDone: ${uploaded} uploaded (${fmt(sentBytes)}), ${skipped} already current, ${failed} failed.`,
);
if (uploaded > 0) {
  console.log(
    "\nNext:\n" +
      "  1. add the CDN fallthrough in next.config.mjs (afterFiles):\n" +
      "       { source: '/models-optimized/:path*',\n" +
      "         destination: `${modelsCdn}/models-optimized/:path*` }\n" +
      "  2. set NEXT_PUBLIC_OPTIMIZED_MODELS=on\n" +
      "  3. CloudFront still needs Access-Control-Allow-Origin, or these keep\n" +
      "     proxying through the Next container instead of the edge.",
  );
}
process.exit(failed > 0 ? 1 : 0);
