#!/usr/bin/env node
/**
 * GLB optimize pipeline v2 — READ-ONLY on the existing asset tree.
 *
 *   public/glb-model/models/**            (source, never written)
 *        →  public/glb-model/models-optimized/**   (new tree)
 *        +  public/glb-model/models-optimized/manifest.json
 *
 * Why v2 exists: the v1 `--ktx2` path encodes textures as UASTC
 * (`uastc --level 2 --rdo`), which lands at 4-6 bits/pixel — 724 KB for a
 * single 1024x1024 map. ETC1S at the same resolution is 0.5-1.2 bpp and
 * transcodes to BC1 (0.5 B/px VRAM) instead of BC7 (1.0 B/px), so it wins
 * twice: download size and GPU memory.
 *
 * Every texture is encoded, normal maps included. Sparing them via
 * `--slots '!normalTexture'` was tried and removed: the filter matched almost
 * nothing, leaving a typical character at 2.94 MB where encoding everything
 * gives 1.34 MB.
 *
 * An asset is kept when it improves on EITHER disk size or texture VRAM. Many
 * sources are compact JPEGs that decompress to RGBA8 on the GPU, so a small
 * disk increase can buy an 8x VRAM cut — which is what actually decides whether
 * a scene fits on a classroom machine.
 *
 * Usage (from apps/school-web/):
 *   node scripts/optimize-glb-v2.mjs                       # everything
 *   node scripts/optimize-glb-v2.mjs --only temperature-monitor/
 *   node scripts/optimize-glb-v2.mjs --only temperature-monitor/nurse.glb
 *   node scripts/optimize-glb-v2.mjs --dry-run
 *   node scripts/optimize-glb-v2.mjs --quality 140 --prop-texture-size 512
 */
import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { randomBytes } from "node:crypto";
import { verifySkin } from "./verifySkin.mjs";

function argValue(flag, fallback = null) {
  const i = process.argv.indexOf(flag);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
/**
 * Source tree, relative to public/glb-model/. Defaults to the committed
 * `models/`; pass `--source models-cdn` to optimize assets pulled from S3 by
 * scripts/fetch-cdn-models.mjs. Whichever is chosen, it is only ever read.
 */
const SRC = join(ROOT, "public", "glb-model", argValue("--source", "models"));
const OUT = join(ROOT, "public", "glb-model", "models-optimized");
const MANIFEST = join(OUT, "manifest.json");
const DRY_RUN = process.argv.includes("--dry-run");
const ONLY = argValue("--only");
/** Comma-separated path fragments to skip, e.g. --exclude temperature-monitor,foo */
const EXCLUDE = (argValue("--exclude", "") || "")
  .split(",")
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);
const FORCE = process.argv.includes("--force");
/** ETC1S quality 1-255. 128 is the gltf-transform default; 160 keeps hero assets crisp. */
const QUALITY = Number(argValue("--quality", "150"));
/** Texture ceiling for ordinary props/scenery. */
const PROP_TEXTURE_SIZE = Number(argValue("--prop-texture-size", "512"));
/** Texture ceiling for characters and large environment shells the camera gets close to. */
const HERO_TEXTURE_SIZE = Number(argValue("--hero-texture-size", "1024"));
/** Per-asset triangle ceiling; anything above is decimated toward it. 0 disables. */
const TRIANGLE_BUDGET = Number(argValue("--triangle-budget", "40000"));

/**
 * Assets the camera gets close to, or whose silhouette carries the scene.
 * Everything else is background dressing and drops to PROP_TEXTURE_SIZE.
 * Matched as a substring of the POSIX-style path relative to models/.
 */
const HERO_PATTERNS = [
  "/arduino-uno",
  "/16x2",
  "lcd",
  "sensor",
  "/led",
  "buzzer",
  "astronaut",
  "nurse",
  "doctor",
  "physician",
  "patient",
  "guard",
  "intruder",
  "student",
  "hoda_sleeping",
  "pull_plant",
  "/walking.glb",
  "walk-characters",
  "pedestrian",
  "/workers",
];

function isHero(rel) {
  const lower = rel.toLowerCase();
  return HERO_PATTERNS.some((p) => lower.includes(p));
}

function fmt(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function toPosix(p) {
  return p.split(sep).join("/");
}

function walkGlb(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walkGlb(full, acc);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith(".glb")) acc.push(full);
  }
  return acc;
}

function runGltfTransform(args) {
  const cliJs = join(ROOT, "node_modules", "@gltf-transform", "cli", "bin", "cli.js");
  const opts = {
    cwd: ROOT,
    encoding: "utf8",
    maxBuffer: 256 * 1024 * 1024,
    env: { ...process.env, npm_config_yes: "true" },
  };
  if (existsSync(cliJs)) return spawnSync(process.execPath, [cliJs, ...args], opts);
  return spawnSync(process.platform === "win32" ? "npx.cmd" : "npx", ["--yes", "@gltf-transform/cli", ...args], {
    ...opts,
    shell: process.platform === "win32",
  });
}

/**
 * Bytes the textures occupy in GPU memory.
 *
 * ETC1S transcodes to BC1 (0.5 B/px), UASTC to BC7 (1.0), and anything else —
 * PNG, JPEG, WebP — is fully decompressed to RGBA8 (4.0). The 1.33 is the mip
 * chain. This is the number that decides whether a scene fits in a classroom
 * GPU, and it moves independently of file size: a 1.2 MB JPEG-textured asset
 * can cost 8x the VRAM of a 1.34 MB ETC1S one.
 */
async function textureVramBytes(path) {
  const root = (await (await nodeIO()).read(path)).getRoot();
  let total = 0;
  for (const texture of root.listTextures()) {
    const size = texture.getSize();
    const image = texture.getImage();
    if (!size || !image) continue;
    const mime = texture.getMimeType() || "";
    let bytesPerPixel = 4;
    if (mime.includes("ktx")) {
      const view = new DataView(image.buffer, image.byteOffset, image.byteLength);
      bytesPerPixel = view.getUint32(44, true) === 1 ? 0.5 : 1;
    }
    total += size[0] * size[1] * bytesPerPixel * 1.33;
  }
  return total;
}

/** Lazily built NodeIO with meshopt wired up, shared across reads. */
let ioPromise = null;
function nodeIO() {
  if (!ioPromise) {
    ioPromise = (async () => {
      const [{ NodeIO }, { ALL_EXTENSIONS }, { MeshoptDecoder, MeshoptEncoder }] = await Promise.all([
        import("@gltf-transform/core"),
        import("@gltf-transform/extensions"),
        import("meshoptimizer"),
      ]);
      await MeshoptDecoder.ready;
      await MeshoptEncoder.ready;
      return new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
        "meshopt.decoder": MeshoptDecoder,
        "meshopt.encoder": MeshoptEncoder,
      });
    })();
  }
  return ioPromise;
}

function hasToktx() {
  const bin = process.platform === "win32" ? "where" : "which";
  return spawnSync(bin, ["toktx"], { encoding: "utf8", shell: process.platform === "win32" }).status === 0;
}

/**
 * Read skins / animations / triangle count straight from the document.
 *
 * v1 guessed from the filename, which mislabelled five static hospital assets as
 * skinned — `rumah_sakit_uksw` (67k tris, no skin) and `hoda_sleeping` (41k tris,
 * no skin) among them — and so denied them geometry compression entirely.
 * Reading the document is exact, and cheaper than spawning `inspect`.
 */
async function readAssetStats(glbPath) {
  const io = await nodeIO();
  const root = (await io.read(glbPath)).getRoot();
  let triangles = 0;
  for (const mesh of root.listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const indices = prim.getIndices();
      const position = prim.getAttribute("POSITION");
      triangles += Math.floor((indices ? indices.getCount() : position ? position.getCount() : 0) / 3);
    }
  }
  return {
    skinned: root.listSkins().length > 0,
    animated: root.listAnimations().length > 0,
    triangles,
  };
}

const tmpFiles = [];
function tmpGlb(tag) {
  const p = join(tmpdir(), `v2-${tag}-${randomBytes(6).toString("hex")}.glb`);
  tmpFiles.push(p);
  return p;
}
function cleanTmp() {
  while (tmpFiles.length) {
    const p = tmpFiles.pop();
    try {
      if (existsSync(p)) unlinkSync(p);
    } catch {
      /* ignore */
    }
  }
}

function runNormalizeTextures(input, output, maxSize) {
  return spawnSync(process.execPath, [join(__dirname, "glb-normalize-textures.mjs"), input, output, String(maxSize)], {
    cwd: ROOT,
    encoding: "utf8",
    maxBuffer: 256 * 1024 * 1024,
    env: process.env,
  });
}

/**
 * Geometry flags, by what the asset actually contains.
 *
 * - skinned: the v1 rules stand. Simplify/weld/join/flatten remap vertices and
 *   break JOINTS_0/WEIGHTS_0 (spiky black meshes), and meshopt's weight
 *   quantization has bitten this project before. Textures carry the win here.
 * - animated but not skinned: compression is safe, but join/flatten would
 *   collapse the node hierarchy the animation tracks address.
 * - static: everything on.
 */
function geometryFlags({ skinned, animated }) {
  const flags = ["--texture-compress", "false"];
  if (skinned) {
    flags.push(
      "--compress", "false",
      "--simplify", "false",
      "--weld", "false",
      "--join", "false",
      "--flatten", "false",
      "--palette", "false",
    );
  } else if (animated) {
    flags.push(
      "--compress", "meshopt",
      "--simplify", "false",
      "--join", "false",
      "--flatten", "false",
    );
  } else {
    flags.push("--compress", "meshopt", "--simplify-error", "0.0001");
  }
  return flags;
}

/**
 * Triangle ceiling before we decimate. Background extras in these scenes carry
 * hero-character density — one physician standing across the ward is 123k
 * triangles — and that cost is paid every frame, on every device.
 *
 * Skinned meshes are never simplified: the ratio pass destroys skin weights.
 */
function simplifyRatio(triangles, skinned) {
  if (skinned || triangles <= TRIANGLE_BUDGET) return null;
  const ratio = TRIANGLE_BUDGET / triangles;
  // Never ask for a reduction so aggressive the silhouette collapses.
  return Math.max(ratio, 0.2).toFixed(3);
}

async function optimizeOne(srcPath) {
  const rel = toPosix(relative(SRC, srcPath));
  const outPath = join(OUT, relative(SRC, srcPath));
  const before = statSync(srcPath).size;
  const stats = await readAssetStats(srcPath);
  const { skinned, animated, triangles } = stats;
  const textureSize = isHero(rel) ? HERO_TEXTURE_SIZE : PROP_TEXTURE_SIZE;

  if (DRY_RUN) {
    return { rel, before, after: before, skinned, animated, triangles, textureSize, status: "dry-run" };
  }

  mkdirSync(dirname(outPath), { recursive: true });

  let input = srcPath;
  const notes = [];

  // 1. SpecularGlossiness → metal/rough (Three.js cannot render SpecGloss).
  const metal = tmpGlb("metal");
  if (runGltfTransform(["metalrough", input, metal]).status === 0 && existsSync(metal)) {
    input = metal;
  }

  // 2. Existing assets are already KTX2 (UASTC). `resize` and `etc1s` cannot read
  // KTX2, so without this step every later stage silently no-ops. Decode back to
  // PNG first, then re-encode. UASTC is near-lossless, so the round trip is safe.
  const decoded = tmpGlb("dec");
  const decode = runGltfTransform(["ktxdecompress", input, decoded]);
  if (decode.status === 0 && existsSync(decoded)) {
    input = decoded;
    notes.push("ktx2→png (re-encode from UASTC)");
  }

  // 3. Force every texture to plain 8-bit sRGB PNG and clamp its resolution.
  // toktx cannot read WebP; ktxdecompress output carries a colourspace tag that
  // breaks sharp. `gltf-transform resize` is broken against sharp 0.34 too, so
  // the downscale rides along here rather than as its own stage.
  const png = tmpGlb("png");
  const pngResult = runNormalizeTextures(input, png, textureSize);
  if (pngResult.status === 0 && existsSync(png)) {
    input = png;
  } else {
    notes.push(
      `normalize failed: ${(pngResult.stderr || pngResult.stdout || "").trim().slice(0, 120)}`,
    );
  }

  // 4. ETC1S every texture.
  //
  // This deliberately does NOT use `--slots '!normalTexture'` to spare normal
  // maps. That filter matches almost nothing in these assets — on a typical
  // character it left the file at 2.94 MB where encoding everything gives
  // 1.34 MB — so the "protect normals" refinement silently cost most of the
  // compression. Uniform ETC1S is the better trade here.
  const etc = tmpGlb("etc1s");
  const etcResult = runGltfTransform(["etc1s", input, etc, "--quality", String(QUALITY)]);
  if (etcResult.status === 0 && existsSync(etc)) {
    input = etc;
  } else {
    notes.push(`etc1s failed: ${(etcResult.stderr || etcResult.stdout || "").trim().slice(0, 120)}`);
  }

  // 5. Decimate anything far over the triangle budget, before compression.
  const ratio = TRIANGLE_BUDGET ? simplifyRatio(triangles, skinned) : null;
  if (ratio) {
    const simplified = tmpGlb("simp");
    const simplify = runGltfTransform([
      "simplify", input, simplified,
      "--ratio", ratio,
      "--error", "0.005",
    ]);
    if (simplify.status === 0 && existsSync(simplified)) {
      input = simplified;
      notes.push(`simplify ${triangles.toLocaleString()} tris → ratio ${ratio}`);
    } else {
      notes.push("simplify failed — keeping full density");
    }
  }

  // 6. Geometry pass — textures already encoded, do not touch them again.
  const geo = tmpGlb("geo");
  const geoResult = runGltfTransform(["optimize", input, geo, ...geometryFlags(stats)]);
  if (geoResult.status === 0 && existsSync(geo)) {
    input = geo;
  } else {
    notes.push("geometry optimize failed");
  }

  // 7. Skinned meshes skip meshopt above, which leaves their vertex data
  // uncompressed — 7 MB of the astronaut's 9.65 MB. Compress, then verify the
  // skin survived; keep the uncompressed version only if it did not.
  if (skinned) {
    const compressed = tmpGlb("skinopt");
    const meshopt = runGltfTransform(["meshopt", input, compressed]);
    if (meshopt.status === 0 && existsSync(compressed)) {
      const check = await verifySkin(await nodeIO(), compressed);
      if (check.ok) {
        input = compressed;
        notes.push("meshopt applied (skin verified)");
      } else {
        notes.push(`meshopt rejected — ${check.reason}`);
      }
    }
  }

  if (input === srcPath) {
    cleanTmp();
    return { rel, before, after: before, skinned, animated, triangles, textureSize, status: "failed", notes };
  }

  copyFileSync(input, outPath);
  cleanTmp();

  const after = statSync(outPath).size;

  // Accept on either axis. Judging by file size alone rejected 102 assets whose
  // sources are compact JPEGs but which expand to RGBA8 on the GPU — exactly the
  // assets that exhaust VRAM on low-end machines. A modest disk increase that
  // buys a large VRAM cut is a win, so only fall back when both get worse.
  const vramBefore = await textureVramBytes(srcPath).catch(() => 0);
  const vramAfter = await textureVramBytes(outPath).catch(() => 0);
  const diskWorse = after >= before;
  const vramBetter = vramAfter < vramBefore * 0.9;

  if (diskWorse && !vramBetter) {
    copyFileSync(srcPath, outPath);
    notes.push("larger on disk with no VRAM gain — copied original");
    return {
      rel, before, after: before, skinned, animated, triangles, textureSize,
      vramBefore, vramAfter: vramBefore, status: "copied", notes,
    };
  }
  if (diskWorse && vramBetter) {
    notes.push(
      `+${fmt(after - before)} on disk, but VRAM ${fmt(vramBefore)} → ${fmt(vramAfter)} — kept`,
    );
  }

  return {
    rel, before, after, skinned, animated, triangles, textureSize,
    vramBefore, vramAfter, status: "ok", notes,
  };
}

// ---------------------------------------------------------------------------

if (!existsSync(SRC)) {
  console.error(`Source tree missing: ${SRC}`);
  process.exit(1);
}
if (!hasToktx() && !DRY_RUN) {
  console.error(
    "toktx (KTX-Software) not found on PATH — required for KTX2 encoding.\n" +
      "Install from https://github.com/KhronosGroup/KTX-Software/releases",
  );
  process.exit(1);
}

let files = walkGlb(SRC).sort();
if (ONLY) {
  const needle = toPosix(ONLY).replace(/^\/+/, "").toLowerCase();
  files = files.filter((f) => toPosix(relative(SRC, f)).toLowerCase().includes(needle));
}
if (EXCLUDE.length) {
  files = files.filter((f) => {
    const rel = toPosix(relative(SRC, f)).toLowerCase();
    return !EXCLUDE.some((fragment) => rel.includes(fragment));
  });
}
if (files.length === 0) {
  console.error(ONLY ? `No GLBs matched --only ${ONLY}` : "No GLBs found.");
  process.exit(1);
}

mkdirSync(OUT, { recursive: true });

/** Existing manifest entries survive partial runs (--only). */
let manifest = { version: 2, generated: "", quality: QUALITY, files: {} };
if (existsSync(MANIFEST)) {
  try {
    const prev = JSON.parse(readFileSync(MANIFEST, "utf8"));
    if (prev?.files) manifest = { ...manifest, ...prev, files: { ...prev.files } };
  } catch {
    /* regenerate */
  }
}

console.log(
  `${DRY_RUN ? "[dry-run] " : ""}Optimizing ${files.length} GLB(s)\n` +
    `  source : ${toPosix(relative(ROOT, SRC))}  (read-only)\n` +
    `  output : ${toPosix(relative(ROOT, OUT))}\n` +
    `  etc1s quality ${QUALITY}, textures ≤ ${PROP_TEXTURE_SIZE} (prop) / ${HERO_TEXTURE_SIZE} (hero)\n`,
);

const results = [];
let totalBefore = 0;
let totalAfter = 0;

for (const [i, file] of files.entries()) {
  const rel = toPosix(relative(SRC, file));
  const outPath = join(OUT, relative(SRC, file));
  if (!FORCE && !DRY_RUN && existsSync(outPath) && manifest.files[rel]?.status === "ok") {
    const entry = manifest.files[rel];
    totalBefore += entry.before;
    totalAfter += entry.after;
    console.log(`  [${i + 1}/${files.length}] ${rel}  (cached, --force to redo)`);
    continue;
  }

  process.stdout.write(`  [${i + 1}/${files.length}] ${rel} … `);
  const result = await optimizeOne(file);
  results.push(result);
  totalBefore += result.before;
  totalAfter += result.after;

  const pct = result.before ? ((1 - result.after / result.before) * 100).toFixed(0) : "0";
  const tag = result.status === "ok" ? `−${pct}%` : result.status;
  const kind = result.skinned ? "  [skinned]" : result.animated ? "  [animated]" : "";
  console.log(`${fmt(result.before)} → ${fmt(result.after)}  ${tag}${kind}`);
  for (const note of result.notes ?? []) console.log(`        ${note}`);

  if (!DRY_RUN) {
    manifest.files[rel] = {
      before: result.before,
      after: result.after,
      status: result.status,
      textureSize: result.textureSize,
      skinned: result.skinned,
      animated: result.animated,
      triangles: result.triangles,
      vramBefore: Math.round(result.vramBefore ?? 0),
      vramAfter: Math.round(result.vramAfter ?? 0),
    };
  }
}

if (!DRY_RUN) {
  manifest.generated = new Date().toISOString();
  manifest.quality = QUALITY;
  writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
}

const saved = totalBefore - totalAfter;
console.log(
  `\n${DRY_RUN ? "[dry-run] " : ""}Total ${fmt(totalBefore)} → ${fmt(totalAfter)}  ` +
    `(saved ${fmt(saved)}, ${totalBefore ? ((saved / totalBefore) * 100).toFixed(1) : 0}%)`,
);
if (!DRY_RUN) console.log(`Manifest: ${toPosix(relative(ROOT, MANIFEST))}`);
