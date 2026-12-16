#!/usr/bin/env node
/**
 * Skinned-safe GLB shrink for character models.
 *
 * The aggressive pass skips these files because mesh simplify/weld destroys
 * JOINTS_0/WEIGHTS_0. The savings here come from two lossless-ish levers:
 *
 *   1. Drop TANGENT. Three.js derives tangents in the shader when the
 *      attribute is absent, and at 8 quantized bytes/vertex it is one of the
 *      largest buffers in a dense character.
 *   2. Downscale textures. Characters ship 1024² maps that never cover more
 *      than a few hundred pixels on screen in these simulations.
 *
 * Scene graph is left alone (no flatten/join/instance/palette) because the
 * smoke-alert actors retarget Mixamo clips onto these skeletons by exact bone
 * name — renaming or merging a node silently breaks the walk animation.
 *
 * Usage (from apps/school-web/):
 *   node scripts/optimize-glb-skinned.mjs --texture-size 512 <glb...>
 *   node scripts/optimize-glb-skinned.mjs --keep-tangent <glb...>
 */
import { spawnSync } from 'node:child_process';
import { renameSync, statSync, unlinkSync } from 'node:fs';
import { basename, join } from 'node:path';
import { tmpdir } from 'node:os';
import { randomBytes } from 'node:crypto';

const PNPM = '/Users/edinno/Projects/Edinnoverse-platform/node_modules/.pnpm';
const { NodeIO } = await import(
  `${PNPM}/@gltf-transform+core@4.4.2/node_modules/@gltf-transform/core/dist/index.js`
);
const { ALL_EXTENSIONS } = await import(
  `${PNPM}/@gltf-transform+extensions@4.4.2/node_modules/@gltf-transform/extensions/dist/index.js`
);
const draco3d = (await import(`${PNPM}/draco3dgltf@1.5.7/node_modules/draco3dgltf/draco3dgltf.js`))
  .default;
const { MeshoptDecoder } = await import(
  `${PNPM}/meshoptimizer@0.18.1/node_modules/meshoptimizer/meshopt_decoder.module.js`
);

function argValue(flag, fallback) {
  const i = process.argv.indexOf(flag);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const TEXTURE_SIZE = argValue('--texture-size', '512');
const KEEP_TANGENT = process.argv.includes('--keep-tangent');
/**
 * Static props have no skin to distort, so they can take meshopt (and with it
 * quantization). The scene-graph guards stay on either way: the app resolves
 * walls and panels by node name, which join/flatten would silently rename.
 */
const STATIC = process.argv.includes('--static');
const inputs = process.argv.slice(2).filter((a) => a.toLowerCase().endsWith('.glb'));

if (inputs.length === 0) {
  console.error('No .glb inputs given.');
  process.exit(1);
}

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.decoder': await draco3d.createDecoderModule(),
  'meshopt.decoder': MeshoptDecoder,
});

const fmt = (b) =>
  b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(2)} MB`;

/**
 * Names the app is allowed to depend on: mesh nodes (looked up by
 * `getObjectByName` for cutaways/material tweaks) and skin joints (bone-name
 * animation retargeting). Empty group/transform nodes are excluded — `prune`
 * legitimately drops those and nothing resolves them by name.
 */
async function significantNames(path) {
  const doc = await io.read(path);
  const root = doc.getRoot();
  const names = new Set();
  for (const node of root.listNodes()) {
    if (node.getMesh() && node.getName()) names.add(node.getName());
  }
  for (const skin of root.listSkins()) {
    for (const joint of skin.listJoints()) {
      if (joint.getName()) names.add(joint.getName());
    }
  }
  return names;
}

/** Decode to plain GLB so the CLI pass starts from uncompressed buffers. */
async function decodeAndStrip(src, dst) {
  const doc = await io.read(src);
  let removed = 0;
  if (!KEEP_TANGENT) {
    for (const mesh of doc.getRoot().listMeshes()) {
      for (const prim of mesh.listPrimitives()) {
        if (prim.getAttribute('TANGENT')) {
          prim.setAttribute('TANGENT', null);
          removed += 1;
        }
      }
    }
  }
  // Buffers are already decoded in memory; drop the compression extension so
  // writing needs no encoder. The CLI pass re-applies meshopt afterwards.
  for (const ext of doc.getRoot().listExtensionsUsed()) {
    if (ext.extensionName === 'EXT_meshopt_compression') ext.dispose();
  }

  await io.write(dst, doc);
  return removed;
}

/**
 * The CLI is a workspace dependency, so run it straight from node_modules.
 * Going through `npx` made every file a network fetch, which fails offline.
 */
const CLI_BIN = `${PNPM}/@gltf-transform+cli@4.4.2_@types+node@20.19.39/node_modules/@gltf-transform/cli/bin/cli.js`;

function runCli(args) {
  return spawnSync(process.execPath, [CLI_BIN, ...args], {
    encoding: 'utf8',
    maxBuffer: 128 * 1024 * 1024,
  });
}

let totalBefore = 0;
let totalAfter = 0;

for (const src of inputs) {
  const label = basename(src);
  const before = statSync(src).size;
  totalBefore += before;
  console.log(`\n=== ${label} (${fmt(before)}) ===`);

  const namesBefore = await significantNames(src);
  const tag = randomBytes(6).toString('hex');
  const noTangent = join(tmpdir(), `skin-${tag}-a.glb`);
  const optimized = join(tmpdir(), `skin-${tag}-b.glb`);
  const cleanup = () => {
    for (const f of [noTangent, optimized]) {
      try {
        unlinkSync(f);
      } catch {
        /* already gone */
      }
    }
  };

  try {
    const removed = await decodeAndStrip(src, noTangent);
    console.log(`  TANGENT dropped from ${removed} primitive(s)`);

    const result = runCli([
      'optimize',
      noTangent,
      optimized,
      // Skinned meshes get no geometry compression: meshopt implies
      // KHR_mesh_quantization, which visibly collapsed these soldiers on an
      // earlier pass. Textures are the bulk of a character GLB anyway.
      '--compress',
      STATIC ? 'meshopt' : 'false',
      '--texture-compress',
      'webp',
      '--texture-size',
      TEXTURE_SIZE,
      // Skeleton- and name-preserving: nothing here may touch the scene graph.
      '--simplify',
      'false',
      '--weld',
      'false',
      '--join',
      'false',
      '--flatten',
      'false',
      '--instance',
      'false',
      '--palette',
      'false',
    ]);

    if (result.status !== 0) {
      console.log(`  FAIL: ${(result.stderr || result.stdout || '').trim().slice(0, 600)}`);
      cleanup();
      totalAfter += before;
      continue;
    }

    const after = statSync(optimized).size;
    const namesAfter = await significantNames(optimized);
    const lost = [...namesBefore].filter((n) => !namesAfter.has(n));

    if (lost.length > 0) {
      console.log(`  REJECTED — ${lost.length} mesh/bone name(s) lost, e.g. ${lost.slice(0, 5).join(', ')}`);
      cleanup();
      totalAfter += before;
      continue;
    }
    if (after >= before) {
      console.log(`  REJECTED — output not smaller (${fmt(after)})`);
      cleanup();
      totalAfter += before;
      continue;
    }

    renameSync(optimized, src);
    try {
      unlinkSync(noTangent);
    } catch {
      /* already moved */
    }
    const pct = (((before - after) / before) * 100).toFixed(0);
    console.log(`  ${namesBefore.size} mesh + bone names preserved`);
    console.log(`  ${fmt(before)} → ${fmt(after)} (−${pct}%)`);
    totalAfter += after;
  } catch (err) {
    console.log(`  ERROR: ${err.message}`);
    cleanup();
    totalAfter += before;
  }
}

console.log(`\nTOTAL: ${fmt(totalBefore)} → ${fmt(totalAfter)}`);
