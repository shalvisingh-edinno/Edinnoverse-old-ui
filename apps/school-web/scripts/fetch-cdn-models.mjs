#!/usr/bin/env node
/**
 * Download DIY model assets from the models S3 bucket for local optimization.
 *
 * READ-ONLY against S3: ListObjectsV2 + GetObject only. Nothing is ever
 * uploaded, deleted or overwritten in the bucket.
 *
 * Writes into a NEW local folder (`public/glb-model/models-cdn/`) so the
 * existing `public/glb-model/models/` tree is never touched.
 *
 * Usage (from apps/school-web/):
 *   node scripts/fetch-cdn-models.mjs --list           # show what is there, download nothing
 *   node scripts/fetch-cdn-models.mjs                  # download missing files
 *   node scripts/fetch-cdn-models.mjs --only temperature-monitor/
 */
import { existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const OUT = join(ROOT, "public", "glb-model", "models-cdn");

const args = process.argv.slice(2);
const flag = (name, fallback = null) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const LIST_ONLY = args.includes("--list");
const ONLY = flag("--only");
const BUCKET = flag("--bucket", process.env.MODELS_S3_BUCKET || "edinnoverse-models");
const PREFIX = flag("--prefix", "models/");
const REGION = flag("--region", process.env.AWS_REGION || "ap-south-1");
const ASSET_RE = /\.(glb|gltf|fbx|bin)$/i;

// The SDK lives in the workspace pnpm store but is not linked into this app,
// so resolve it from the monorepo root rather than adding a dependency.
async function loadS3() {
  try {
    return await import("@aws-sdk/client-s3");
  } catch {
    const { readdirSync } = await import("node:fs");
    const { createRequire } = await import("node:module");
    const store = join(ROOT, "..", "..", "node_modules", ".pnpm");
    const match = readdirSync(store).find((d) => d.startsWith("@aws-sdk+client-s3@"));
    if (!match) throw new Error("@aws-sdk/client-s3 not found in the pnpm store");
    // dist-es uses extensionless imports Node's ESM loader rejects; dist-cjs is
    // self-contained, so require it and hand back the same named exports.
    const pkg = join(store, match, "node_modules", "@aws-sdk", "client-s3");
    return createRequire(pathToFileURL(join(pkg, "package.json")).href)(pkg);
  }
}
const { S3Client, ListObjectsV2Command, GetObjectCommand } = await loadS3();
const client = new S3Client({ region: REGION });

const fmt = (b) =>
  b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(2)} MB`;

// --- list ------------------------------------------------------------------
const objects = [];
let token;
do {
  const page = await client.send(
    new ListObjectsV2Command({ Bucket: BUCKET, Prefix: PREFIX, ContinuationToken: token }),
  );
  for (const item of page.Contents ?? []) {
    if (!ASSET_RE.test(item.Key)) continue;
    if (ONLY && !item.Key.toLowerCase().includes(ONLY.toLowerCase())) continue;
    objects.push({ key: item.Key, size: item.Size ?? 0 });
  }
  token = page.IsTruncated ? page.NextContinuationToken : undefined;
} while (token);

if (objects.length === 0) {
  console.error(`No matching assets under s3://${BUCKET}/${PREFIX}`);
  process.exit(1);
}

const byFolder = new Map();
for (const o of objects) {
  const rel = o.key.startsWith(PREFIX) ? o.key.slice(PREFIX.length) : o.key;
  const folder = rel.includes("/") ? rel.slice(0, rel.indexOf("/")) : "(root)";
  const entry = byFolder.get(folder) ?? { count: 0, bytes: 0 };
  entry.count += 1;
  entry.bytes += o.size;
  byFolder.set(folder, entry);
}

const totalBytes = objects.reduce((a, o) => a + o.size, 0);
console.log(`s3://${BUCKET}/${PREFIX} — ${objects.length} asset(s), ${fmt(totalBytes)}\n`);
for (const [folder, e] of [...byFolder.entries()].sort((a, b) => b[1].bytes - a[1].bytes)) {
  console.log(`  ${folder.padEnd(36)} ${String(e.count).padStart(4)} files  ${fmt(e.bytes).padStart(10)}`);
}

if (LIST_ONLY) {
  console.log("\n--list: nothing downloaded.");
  process.exit(0);
}

// --- download --------------------------------------------------------------
console.log(`\nDownloading into ${join("public", "glb-model", "models-cdn")} (originals untouched)\n`);

let downloaded = 0;
let skipped = 0;
let failed = 0;

for (const [i, object] of objects.entries()) {
  const rel = object.key.startsWith(PREFIX) ? object.key.slice(PREFIX.length) : object.key;
  const dest = join(OUT, ...rel.split("/"));

  if (existsSync(dest) && statSync(dest).size === object.size) {
    skipped += 1;
    continue;
  }

  try {
    const response = await client.send(new GetObjectCommand({ Bucket: BUCKET, Key: object.key }));
    const bytes = Buffer.from(await response.Body.transformToByteArray());
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, bytes);
    downloaded += 1;
    console.log(`  [${i + 1}/${objects.length}] ${rel}  ${fmt(bytes.length)}`);
  } catch (error) {
    failed += 1;
    console.error(`  [${i + 1}/${objects.length}] ${rel}  FAILED: ${String(error.message).slice(0, 100)}`);
  }
}

console.log(
  `\nDone: ${downloaded} downloaded, ${skipped} already present, ${failed} failed.` +
    `\nNext: node scripts/optimize-glb-v2.mjs --source models-cdn`,
);
