#!/usr/bin/env node
/**
 * GLB optimize pipeline — reads/writes public/glb-model/models/ (same relative paths).
 *
 * Animated / skinned GLBs use a safer flag set: mesh simplify + weld + join +
 * flatten destroy skin weights (spiky black meshes). Specular-gloss materials
 * are converted to metal/rough so Three.js can show textures/colors.
 *
 * Usage (from apps/school-web/):
 *   node scripts/optimize-glb.mjs
 *   node scripts/optimize-glb.mjs --dry-run
 *   node scripts/optimize-glb.mjs --only obstacle-alert-system/animated_floating_astronaut_in_space_suit_loop.glb
 *   node scripts/optimize-glb.mjs --only secure-access-it/student_2.glb --texture-size 256 --skinned-meshopt --skinned-simplify-ratio 0.25
 */
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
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
const SRC = MODELS;
const OUT = MODELS;
const BUDGET_BYTES = 800 * 1024;
const DRY_RUN = process.argv.includes("--dry-run");

function argValue(flag) {
  const i = process.argv.indexOf(flag);
  return i >= 0 ? process.argv[i + 1] : null;
}

const ONLY = argValue("--only");
const TEXTURE_SIZE_ARG = argValue("--texture-size");
/** Opt-in KTX2/Basis textures (needs `toktx` from KTX-Software on PATH). */
const USE_KTX2 = process.argv.includes("--ktx2");
/** Extra pass for oversized skinned GLBs: Meshopt with 16-bit weights (u8 spikes skins). */
const SKINNED_MESHOPT = process.argv.includes("--skinned-meshopt");
/** Opt-in skinned simplify. Default pipeline never simplifies skins. */
const SKINNED_SIMPLIFY_RATIO = argValue("--skinned-simplify-ratio");
const SKINNED_SIMPLIFY_ERROR = argValue("--skinned-simplify-error") || "0.001";

function hasToktx() {
  const bin = process.platform === "win32" ? "where" : "which";
  const result = spawnSync(bin, ["toktx"], {
    encoding: "utf8",
    shell: process.platform === "win32",
  });
  return result.status === 0;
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

function fmt(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function runGltfTransform(args) {
  const cliJs = join(ROOT, "node_modules", "@gltf-transform", "cli", "bin", "cli.js");
  const spawnOpts = {
    cwd: ROOT,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, npm_config_yes: "true" },
  };
  if (existsSync(cliJs)) {
    return spawnSync(process.execPath, [cliJs, ...args], spawnOpts);
  }
  return spawnSync(process.platform === "win32" ? "npx.cmd" : "npx", ["--yes", "@gltf-transform/cli", ...args], {
    ...spawnOpts,
    shell: process.platform === "win32",
  });
}

/** True if the GLB has skins / JOINTS (must not mesh-simplify). */
function isSkinnedOrAnimated(glbPath) {
  const result = runGltfTransform(["inspect", glbPath]);
  const text = `${result.stdout || ""}\n${result.stderr || ""}`;
  if (/JOINTS_0/i.test(text)) return true;

  for (const heading of ["ANIMATIONS", "SKINS"]) {
    if (!text.includes(heading)) continue;
    const section = text.split(heading)[1]?.split(/\n\s{0,2}[A-Z]{4,}/)[0] || "";
    if (/│\s*\d+\s*│/.test(section)) return true;
  }

  // Filename heuristics when inspect is unavailable
  return /animated|walking|soldier|astronaut|goalkeeper|bearded_man|guard|rumah_sakit/i.test(
    glbPath,
  );
}

/**
 * Safe optimize for skinned/animated meshes:
 * - no simplify / weld / join / flatten (those destroy JOINTS/WEIGHTS → spikes)
 * - metalrough so SpecularGloss textures become Standard materials Three.js can show
 * - default texture-compress webp; pass --ktx2 for GPU-compressed Basis (VRAM win)
 */
function optimizeFlags(skinned, textureCompress = "webp") {
  const flags = [
    "--texture-compress",
    textureCompress,
    "--texture-size",
    TEXTURE_SIZE_ARG || (skinned ? "1024" : "2048"),
  ];
  if (skinned) {
    // No meshopt/quantize — WEIGHTS_0 u8 quantization causes spiky skins.
    // Texture webp + metalrough alone still shrinks Sketchfab characters a lot.
    flags.push(
      "--compress",
      "false",
      "--simplify",
      "false",
      "--weld",
      "false",
      "--join",
      "false",
      "--flatten",
      "false",
      "--palette",
      "false",
    );
  } else {
    flags.push(
      "--compress",
      "meshopt",
      "--simplify-error",
      "0.0001",
    );
  }
  return flags;
}

function runWebpToPng(inputPath, outputPath) {
  const script = join(__dirname, "glb-webp-to-png.mjs");
  return spawnSync(process.execPath, [script, inputPath, outputPath], {
    cwd: ROOT,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    env: process.env,
  });
}

function optimizeOne(srcPath) {
  const rel = relative(SRC, srcPath);
  const outPath = join(OUT, rel);
  mkdirSync(dirname(outPath), { recursive: true });

  const before = statSync(srcPath).size;
  const skinned = isSkinnedOrAnimated(srcPath);

  if (DRY_RUN) {
    return { rel, before, after: before, ok: true, skipped: true, skinned };
  }

  const tmpMetal = join(tmpdir(), `glb-mr-${randomBytes(8).toString("hex")}.glb`);
  const tmpPng = join(tmpdir(), `glb-png-${randomBytes(8).toString("hex")}.glb`);
  const tmpOut = join(tmpdir(), `glb-out-${randomBytes(8).toString("hex")}.glb`);
  const tmpUastc = join(tmpdir(), `glb-uastc-${randomBytes(8).toString("hex")}.glb`);

  // Convert KHR_materials_pbrSpecularGlossiness → metal/rough (Three.js has no SpecGloss).
  const metal = runGltfTransform(["metalrough", srcPath, tmpMetal]);
  const metalOk = metal.status === 0 && existsSync(tmpMetal);
  let optimizeInput = metalOk ? tmpMetal : srcPath;

  let result;
  let textureFallback = false;
  let webpExpanded = false;
  let ktx2Applied = false;

  if (USE_KTX2) {
    // toktx cannot read image/webp — expand WebP → PNG, then encode UASTC (KTX2).
    const png = runWebpToPng(optimizeInput, tmpPng);
    if (png.status === 0 && existsSync(tmpPng)) {
      optimizeInput = tmpPng;
      webpExpanded = true;
    } else {
      const err = (png.stderr || png.stdout || "webp→png failed").trim();
      console.warn(`\n  webp→png warn: ${err.slice(0, 200)}`);
    }

    const uastc = runGltfTransform([
      "uastc",
      optimizeInput,
      tmpUastc,
      "--level",
      "2",
      "--rdo",
      "--rdo-lambda",
      "2",
    ]);
    if (uastc.status === 0 && existsSync(tmpUastc)) {
      // Geometry pass without touching textures again.
      result = runGltfTransform([
        "optimize",
        tmpUastc,
        tmpOut,
        ...optimizeFlags(skinned, "false"),
      ]);
      if (result.status === 0 && existsSync(tmpOut)) {
        ktx2Applied = true;
      } else {
        // Keep UASTC output even if geometry optimize fails.
        try {
          if (existsSync(tmpOut)) unlinkSync(tmpOut);
        } catch {
          /* ignore */
        }
        renameSync(tmpUastc, tmpOut);
        result = { status: 0 };
        ktx2Applied = true;
      }
    } else {
      // Fall back to original webp pipeline from source (not expanded PNG).
      const fallbackInput = metalOk ? tmpMetal : srcPath;
      result = runGltfTransform([
        "optimize",
        fallbackInput,
        tmpOut,
        ...optimizeFlags(skinned, "webp"),
      ]);
      textureFallback = result.status === 0;
      if (result.status !== 0 && !existsSync(tmpOut)) {
        result = runGltfTransform([
          "optimize",
          fallbackInput,
          tmpOut,
          ...optimizeFlags(skinned, "false"),
        ]);
        textureFallback = result.status === 0;
      }
    }
  } else {
    result = runGltfTransform([
      "optimize",
      optimizeInput,
      tmpOut,
      ...optimizeFlags(skinned, "webp"),
    ]);
    if (result.status !== 0 && !existsSync(tmpOut)) {
      result = runGltfTransform([
        "optimize",
        optimizeInput,
        tmpOut,
        ...optimizeFlags(skinned, "false"),
      ]);
      textureFallback = result.status === 0;
    }
  }

  for (const tmp of [tmpMetal, tmpPng, tmpUastc]) {
    if (existsSync(tmp)) {
      try {
        unlinkSync(tmp);
      } catch {
        /* ignore */
      }
    }
  }

  if (result.status !== 0 || !existsSync(tmpOut)) {
    try {
      unlinkSync(tmpOut);
    } catch {
      /* ignore */
    }
    const err = (result.stderr || result.stdout || "unknown error").trim();
    return {
      rel,
      before,
      after: null,
      ok: false,
      error: err.slice(0, 500),
      skinned,
    };
  }

  let meshopt = false;
  let skinnedSimplify = false;
  if (skinned && SKINNED_SIMPLIFY_RATIO) {
    const tmpSimp = join(
      tmpdir(),
      `glb-simp-${randomBytes(8).toString("hex")}.glb`,
    );
    const simp = runGltfTransform([
      "simplify",
      tmpOut,
      tmpSimp,
      "--ratio",
      SKINNED_SIMPLIFY_RATIO,
      "--error",
      SKINNED_SIMPLIFY_ERROR,
      "--lock-border",
      "true",
    ]);
    if (simp.status === 0 && existsSync(tmpSimp)) {
      try {
        unlinkSync(tmpOut);
      } catch {
        /* ignore */
      }
      renameSync(tmpSimp, tmpOut);
      skinnedSimplify = true;
    } else {
      try {
        unlinkSync(tmpSimp);
      } catch {
        /* ignore */
      }
    }
  }
  if (skinned && SKINNED_MESHOPT) {
    const tmpMeshopt = join(
      tmpdir(),
      `glb-mo-${randomBytes(8).toString("hex")}.glb`,
    );
    const mo = runGltfTransform([
      "meshopt",
      tmpOut,
      tmpMeshopt,
      "--quantize-weight",
      "16",
      "--level",
      "high",
    ]);
    if (mo.status === 0 && existsSync(tmpMeshopt)) {
      try {
        unlinkSync(tmpOut);
      } catch {
        /* ignore */
      }
      renameSync(tmpMeshopt, tmpOut);
      meshopt = true;
    } else {
      try {
        unlinkSync(tmpMeshopt);
      } catch {
        /* ignore */
      }
    }
  }

  renameSync(tmpOut, outPath);
  const after = statSync(outPath).size;
  return { rel, before, after, ok: true, skinned, textureFallback, meshopt, skinnedSimplify, webpExpanded, ktx2: ktx2Applied };
}

const inputs = walkGlb(SRC)
  .sort()
  .filter((p) => {
    if (!ONLY) return true;
    const rel = relative(SRC, p).replaceAll("\\", "/");
    const only = ONLY.replaceAll("\\", "/");
    return (
      rel === only ||
      rel.startsWith(`${only.replace(/\/$/, "")}/`) ||
      rel.includes(only)
    );
  });

if (inputs.length === 0) {
  console.error(
    `No .glb files found under ${SRC}${ONLY ? ` matching --only ${ONLY}` : ""}`,
  );
  process.exit(1);
}

if (USE_KTX2 && !hasToktx()) {
  console.error(
    "\n--ktx2 requires `toktx` (KTX-Software) on PATH.\n" +
      "Install: https://github.com/KhronosGroup/KTX-Software/releases\n" +
      "Then re-run with --ktx2. Without it, use default webp texture compress.\n",
  );
  process.exit(1);
}

console.log(
  `Optimizing ${inputs.length} GLB(s) → ${relative(ROOT, OUT)}/${USE_KTX2 ? " [ktx2]" : ""}\n`,
);

const rows = [];
for (let i = 0; i < inputs.length; i++) {
  const src = inputs[i];
  process.stdout.write(`[${i + 1}/${inputs.length}] ${relative(SRC, src)} … `);
  const row = optimizeOne(src);
  rows.push(row);
  if (!row.ok) {
    console.log(`FAIL\n  ${row.error}`);
  } else if (row.skipped) {
    console.log(
      `dry-run (${fmt(row.before)})${row.skinned ? " [skinned-safe]" : ""}`,
    );
  } else {
    const pct =
      row.before > 0
        ? (((row.before - row.after) / row.before) * 100).toFixed(0)
        : "0";
    const flag = row.after > BUDGET_BYTES ? " ⚠ over 800KB" : " ✓";
    const mode = row.skinned
      ? ` [skinned-safe${row.ktx2 ? ", ktx2" : ""}${row.textureFallback ? ", fallback" : ""}${row.skinnedSimplify ? ", simplify" : ""}${row.meshopt ? ", meshopt-w16" : ""}]`
      : `${row.ktx2 ? " [ktx2]" : ""}${row.textureFallback ? " [fallback]" : ""}`;
    console.log(
      `${fmt(row.before)} → ${fmt(row.after)} (−${pct}%)${flag}${mode}`,
    );
  }
}

console.log("\n=== Summary ===");
console.log(
  [
    "Asset".padEnd(72),
    "Before".padStart(10),
    "After".padStart(10),
    "Delta".padStart(8),
    "Budget".padStart(8),
  ].join(" "),
);
console.log("-".repeat(112));

let totalBefore = 0;
let totalAfter = 0;
let overBudget = 0;
let failed = 0;

for (const r of rows) {
  totalBefore += r.before;
  if (r.after != null) totalAfter += r.after;
  if (!r.ok) failed += 1;
  else if (r.after > BUDGET_BYTES) overBudget += 1;

  const afterStr = r.after == null ? "FAIL" : fmt(r.after);
  const delta =
    r.after == null
      ? "—"
      : `−${(((r.before - r.after) / Math.max(r.before, 1)) * 100).toFixed(0)}%`;
  const budget =
    r.after == null ? "FAIL" : r.after > BUDGET_BYTES ? "OVER" : "OK";
  console.log(
    [
      r.rel.slice(0, 72).padEnd(72),
      fmt(r.before).padStart(10),
      afterStr.padStart(10),
      delta.padStart(8),
      budget.padStart(8),
    ].join(" "),
  );
}

console.log("-".repeat(112));
console.log(
  `TOTAL: ${fmt(totalBefore)} → ${fmt(totalAfter)} | over budget: ${overBudget} | failed: ${failed}`,
);

const reportPath = join(ROOT, "scripts", "glb-optimize-report.json");
writeFileSync(
  reportPath,
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      budgetBytes: BUDGET_BYTES,
      totalBefore,
      totalAfter,
      overBudget,
      failed,
      rows,
    },
    null,
    2,
  ),
);
console.log(`\nWrote ${relative(ROOT, reportPath)}`);

if (failed > 0) process.exit(1);
