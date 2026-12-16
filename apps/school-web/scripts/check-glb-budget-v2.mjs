#!/usr/bin/env node
/**
 * Budget gate for the optimized asset tree — safe to run in CI.
 *
 * Checks public/glb-model/models-optimized/ only. The original tree is exempt:
 * it is the rollback copy and is expected to be over budget.
 *
 * Two budgets, because file size alone misses the thing that actually kills
 * low-end devices:
 *   - file size, per asset
 *   - estimated texture VRAM, per asset and per simulation folder
 *
 * A 640 KB GLB whose textures expand to 50 MB of RGBA8 in GPU memory passes a
 * size check and still freezes a Chromebook, so both gates matter.
 *
 * Usage (from apps/school-web/):
 *   node scripts/check-glb-budget-v2.mjs
 *   node scripts/check-glb-budget-v2.mjs --json
 */
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import { existsSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const MODELS = join(ROOT, "public", "glb-model", "models-optimized");

const FILE_BUDGET = 1024 * 1024; // 1 MB per asset
const ASSET_VRAM_BUDGET = 8; // MB of texture VRAM per asset
const FOLDER_VRAM_BUDGET = 96; // MB of texture VRAM per simulation
const JSON_OUT = process.argv.includes("--json");

if (!existsSync(MODELS)) {
  console.error(`No optimized tree at ${relative(ROOT, MODELS)} — run assets:optimize:v2 first.`);
  process.exit(1);
}

await MeshoptDecoder.ready;
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "meshopt.decoder": MeshoptDecoder,
  "meshopt.encoder": MeshoptEncoder,
});

function walk(dir, acc = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith(".glb")) acc.push(full);
  }
  return acc;
}

const fmt = (b) =>
  b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(2)} MB`;

/**
 * Bytes per pixel once the GPU holds the texture.
 * ETC1S transcodes to BC1 (0.5), UASTC to BC7 (1.0), anything uncompressed to
 * RGBA8 (4.0). The 1.33 factor is the mip chain.
 */
function textureVramBytes(root) {
  let total = 0;
  for (const texture of root.listTextures()) {
    const size = texture.getSize();
    const image = texture.getImage();
    if (!size || !image) continue;
    const mime = texture.getMimeType() || "";
    let bpp = 4;
    if (mime.includes("ktx")) {
      const dv = new DataView(image.buffer, image.byteOffset, image.byteLength);
      bpp = dv.getUint32(44, true) === 1 ? 0.5 : 1;
    }
    total += size[0] * size[1] * bpp * 1.33;
  }
  return total;
}

const files = walk(MODELS).sort();
const rows = [];
const folderVram = new Map();

for (const file of files) {
  const rel = relative(MODELS, file).split(sep).join("/");
  const size = statSync(file).size;
  let vram = 0;
  try {
    vram = textureVramBytes((await io.read(file)).getRoot());
  } catch (err) {
    rows.push({ rel, size, vram: 0, error: String(err.message).slice(0, 80) });
    continue;
  }
  const folder = rel.includes("/") ? rel.slice(0, rel.indexOf("/")) : "(root)";
  folderVram.set(folder, (folderVram.get(folder) ?? 0) + vram);
  rows.push({ rel, size, vram });
}

const oversizeFile = rows.filter((r) => r.size > FILE_BUDGET);
const oversizeVram = rows.filter((r) => r.vram / 1048576 > ASSET_VRAM_BUDGET);
const oversizeFolder = [...folderVram.entries()].filter(([, v]) => v / 1048576 > FOLDER_VRAM_BUDGET);
const broken = rows.filter((r) => r.error);

if (JSON_OUT) {
  console.log(JSON.stringify({ rows, folders: Object.fromEntries(folderVram) }, null, 2));
}

const totalSize = rows.reduce((a, r) => a + r.size, 0);
const totalVram = rows.reduce((a, r) => a + r.vram, 0);
console.log(
  `Checked ${rows.length} optimized GLB(s): ${fmt(totalSize)} on disk, ` +
    `~${(totalVram / 1048576).toFixed(1)} MB texture VRAM\n`,
);

for (const [folder, v] of [...folderVram.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10)) {
  const mb = v / 1048576;
  console.log(`  ${mb > FOLDER_VRAM_BUDGET ? "✗" : "✓"} ${folder.padEnd(36)} ${mb.toFixed(1)} MB VRAM`);
}

let failed = false;

if (broken.length) {
  failed = true;
  console.error(`\n✗ ${broken.length} file(s) failed to parse:`);
  for (const r of broken) console.error(`  ${r.rel}: ${r.error}`);
}
if (oversizeFile.length) {
  failed = true;
  console.error(`\n✗ ${oversizeFile.length} file(s) over ${fmt(FILE_BUDGET)}:`);
  for (const r of oversizeFile) console.error(`  ${r.rel}  ${fmt(r.size)}`);
}
if (oversizeVram.length) {
  failed = true;
  console.error(`\n✗ ${oversizeVram.length} file(s) over ${ASSET_VRAM_BUDGET} MB texture VRAM:`);
  for (const r of oversizeVram) console.error(`  ${r.rel}  ${(r.vram / 1048576).toFixed(1)} MB`);
}
if (oversizeFolder.length) {
  failed = true;
  console.error(`\n✗ ${oversizeFolder.length} simulation(s) over ${FOLDER_VRAM_BUDGET} MB texture VRAM:`);
  for (const [folder, v] of oversizeFolder) console.error(`  ${folder}  ${(v / 1048576).toFixed(1)} MB`);
}

if (failed) {
  console.error("\nLower --prop-texture-size or --quality in assets:optimize:v2, or decimate the source.");
  process.exit(1);
}

console.log("\n✓ All optimized assets within budget");
