#!/usr/bin/env node
/**
 * FBX → GLB without Blender, using three.js in Node.
 *
 * FBX has no compression of any kind: `guard-walking.fbx` is 5.36 MB for 15,074
 * triangles. The same content as a meshopt-compressed GLB is a fraction of that,
 * and GLB is the format the rest of the pipeline already understands.
 *
 * Why this is not just `GLTFExporter`: three's loaders and exporter both assume a
 * browser. FBXLoader hands embedded images to `window.URL.createObjectURL` and
 * then to an `<img>`; GLTFExporter wants a canvas to re-encode them. So we:
 *   1. shim the handful of DOM globals FBXLoader touches, capturing image blobs
 *   2. strip texture references before export, so the exporter never needs canvas
 *   3. re-attach the captured images with gltf-transform, which treats them as
 *      plain buffers
 *
 * Output goes to a NEW tree. The source .fbx is opened read-only.
 *
 * Usage (from apps/school-web/):
 *   node scripts/fbx-to-glb-node.mjs <input.fbx> <output.glb>
 */
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

// ---------------------------------------------------------------------------
// DOM shims — installed before three is imported.
// ---------------------------------------------------------------------------
const capturedImages = new Map();
let blobSeq = 0;

globalThis.self = globalThis;
globalThis.window = {
  URL: {
    createObjectURL(blob) {
      const url = `blob:fbx/${++blobSeq}`;
      capturedImages.set(url, blob);
      return url;
    },
    revokeObjectURL(url) {
      capturedImages.delete(url);
    },
  },
};
/**
 * ImageLoader asks for an <img> and waits for onload. Return an inert stub: the
 * texture stays empty, which is what we want — the bytes are already in
 * `capturedImages` and get re-attached after export.
 */
globalThis.document = {
  createElementNS: () => ({
    addEventListener() {},
    removeEventListener() {},
    set src(_value) {},
    get src() {
      return "";
    },
  }),
  createElement: () => ({ addEventListener() {}, removeEventListener() {} }),
};

/**
 * GLTFExporter assembles the final .glb through a FileReader. Node has Blob but
 * not FileReader, so provide the two methods the exporter calls.
 */
if (!globalThis.FileReader) {
  globalThis.FileReader = class FileReader {
    constructor() {
      this.result = null;
      this.onloadend = null;
      this.onload = null;
      this.onerror = null;
    }

    #finish(result) {
      this.result = result;
      const event = { target: this };
      this.onload?.(event);
      this.onloadend?.(event);
    }

    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then(
        (buffer) => this.#finish(buffer),
        (error) => this.onerror?.(error),
      );
    }

    readAsDataURL(blob) {
      blob.arrayBuffer().then(
        (buffer) =>
          this.#finish(
            `data:${blob.type || "application/octet-stream"};base64,${Buffer.from(buffer).toString("base64")}`,
          ),
        (error) => this.onerror?.(error),
      );
    }
  };
}

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
/** Texture ceiling and ETC1S quality, matching optimize-glb-v2 defaults. */
const TEXTURE_SIZE = Number(flag("--texture-size", "512"));
const QUALITY = Number(flag("--quality", "150"));
/** Escape hatch if a rig ever fails the post-encode skin check. */
const NO_MESHOPT = args.includes("--no-meshopt");
/** Skip ETC1S. Character atlases turn into stretched color blocks at that step. */
const NO_ETC1S = args.includes("--no-etc1s") || args.includes("--webp");
/**
 * GLTFLoader ignores the transform of a skinned mesh node, then still multiplies
 * by that node's matrix. Mixamo FBX keeps a scale of 100 on those nodes, so the
 * body is scaled twice and the parts separate. Drop the node transform and keep
 * the original bind matrix, which the exporter folds into the inverse binds.
 */
const FLATTEN_SKIN = args.includes("--flatten-skin");
const WEBP = args.includes("--webp");
const WEBP_QUALITY = Number(flag("--webp-quality", "90"));
const positional = args.filter((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));
const [input, output] = positional;

if (!input || !output) {
  console.error("Usage: node scripts/fbx-to-glb-node.mjs <input.fbx> <output.glb>");
  process.exit(1);
}

const THREE = await import("three");
const { FBXLoader } = await import("three/examples/jsm/loaders/FBXLoader.js");
const { GLTFExporter } = await import("three/examples/jsm/exporters/GLTFExporter.js");

// three drops the source URL once a texture is built, so record it on the way
// through. Without this there is no way to tell which embedded image belongs to
// which material after the fact.
const originalTextureLoad = THREE.TextureLoader.prototype.load;
THREE.TextureLoader.prototype.load = function load(url, ...rest) {
  const texture = originalTextureLoad.call(this, url, ...rest);
  texture.userData = { ...texture.userData, sourceUrl: url };
  return texture;
};

const buffer = readFileSync(input);
const group = new FBXLoader().parse(
  buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength),
  "",
);

// --- survey, and remember which image each material wanted -----------------
const materialImages = new Map();
let meshes = 0;
let triangles = 0;
let skinnedMeshes = 0;

group.traverse((object) => {
  if (!object.isMesh) return;
  meshes += 1;
  if (object.isSkinnedMesh) skinnedMeshes += 1;
  const geometry = object.geometry;
  triangles += Math.floor(
    (geometry.index ? geometry.index.count : geometry.attributes.position.count) / 3,
  );

  const materials = Array.isArray(object.material) ? object.material : [object.material];
  for (const material of materials) {
    if (!material) continue;
    // The stub <img> carries no data, but the URL recorded by the TextureLoader
    // patch identifies which captured blob belongs to this material.
    const url = material.map?.userData?.sourceUrl;
    if (url && capturedImages.has(url)) materialImages.set(material.name || material.uuid, url);
    // Strip every texture slot: GLTFExporter would need a canvas to serialize them.
    for (const slot of ["map", "normalMap", "roughnessMap", "metalnessMap", "aoMap", "emissiveMap", "specularMap"]) {
      if (material[slot]) material[slot] = null;
    }
    material.needsUpdate = true;
  }
});

const animations = group.animations ?? [];

if (FLATTEN_SKIN) {
  group.updateMatrixWorld(true);
  const skinned = [];
  group.traverse((object) => {
    if (object.isSkinnedMesh) skinned.push(object);
  });
  for (const mesh of skinned) {
    mesh.removeFromParent();
    group.add(mesh);
    mesh.position.set(0, 0, 0);
    mesh.quaternion.identity();
    mesh.scale.set(1, 1, 1);
    mesh.updateMatrix();
  }
  console.log(`flattened ${skinned.length} skinned mesh node transform(s)`);
}

console.log(
  `parsed ${input.split(/[\\/]/).pop()}: meshes=${meshes} (skinned ${skinnedMeshes}) ` +
    `tris=${triangles.toLocaleString()} clips=${animations.length} embeddedImages=${capturedImages.size}`,
);

// --- export ----------------------------------------------------------------
const exporter = new GLTFExporter();
const glb = await new Promise((resolve, reject) => {
  exporter.parse(
    group,
    (result) => resolve(result),
    (error) => reject(error),
    { binary: true, animations, onlyVisible: false, includeCustomExtensions: false },
  );
});

// --- re-attach the embedded textures --------------------------------------
// gltf-transform treats images as plain buffers, so no canvas is involved.
const { NodeIO } = await import("@gltf-transform/core");
const { ALL_EXTENSIONS } = await import("@gltf-transform/extensions");
const { MeshoptDecoder, MeshoptEncoder } = await import("meshoptimizer");
await MeshoptDecoder.ready;
await MeshoptEncoder.ready;

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "meshopt.decoder": MeshoptDecoder,
  "meshopt.encoder": MeshoptEncoder,
});

/**
 * Re-read an encoded GLB and confirm the skin survived quantization:
 * every JOINTS_0 index must address a real joint, and every vertex's weights
 * must still sum to ~1. This is the check that would have caught the "spiky
 * black mesh" failures the v1 pipeline ran into.
 */
async function verifySkin(path) {
  const root = (await io.read(path)).getRoot();
  const maxJoints = Math.max(0, ...root.listSkins().map((s) => s.listJoints().length));
  for (const mesh of root.listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const joints = prim.getAttribute("JOINTS_0");
      const weights = prim.getAttribute("WEIGHTS_0");
      if (!joints || !weights) continue;

      const jointArray = joints.getArray();
      for (let i = 0; i < jointArray.length; i++) {
        if (jointArray[i] >= maxJoints) {
          return { ok: false, reason: `joint index ${jointArray[i]} exceeds skin size ${maxJoints}` };
        }
      }

      const element = [0, 0, 0, 0];
      for (let i = 0; i < weights.getCount(); i++) {
        weights.getElement(i, element);
        const sum = element[0] + element[1] + element[2] + element[3];
        // Unweighted vertices legitimately sum to 0; anything else must be ~1.
        if (sum > 0.001 && Math.abs(sum - 1) > 0.02) {
          return { ok: false, reason: `vertex weights sum to ${sum.toFixed(3)}, expected 1` };
        }
      }
    }
  }
  return { ok: true };
}

const document_ = await io.readBinary(new Uint8Array(glb));
let attached = 0;

if (materialImages.size) {
  const textureByUrl = new Map();
  for (const material of document_.getRoot().listMaterials()) {
    const url = materialImages.get(material.getName());
    if (!url) continue;

    let texture = textureByUrl.get(url);
    if (!texture) {
      const blob = capturedImages.get(url);
      const raw = Buffer.from(await blob.arrayBuffer());
      // FBX textures are authored flipY-up. glTF stores the image already flipped
      // and the loader does not flip again. Attach the unflipped JPEG and the
      // atlas lands upside down, so the dress and skin stretch across the body.
      const { default: sharp } = await import("sharp");
      const flipped = await sharp(raw, { failOn: "none" }).flip().toBuffer();
      const isPng = flipped[0] === 0x89 && flipped[1] === 0x50;
      texture = document_
        .createTexture(url)
        .setImage(flipped)
        .setMimeType(isPng ? "image/png" : "image/jpeg");
      textureByUrl.set(url, texture);
    }
    material.setBaseColorTexture(texture);
    attached += 1;
  }
}

mkdirSync(dirname(output), { recursive: true });

// --- compress --------------------------------------------------------------
// Textures, then geometry. Meshopt rewrites JOINTS_0 to u8, which the v1 notes
// warn about — but the limit that matters is joints *per skin*, not the total.
// These rigs split across 51 skins of at most 29 joints each (largest index
// stored: 28), so u8 is exact, not lossy. Geometry is most of the file here:
// 3.44 MB → 0.88 MB. `--verify-weights` re-checks the skin after encoding.
const { spawnSync } = await import("node:child_process");
const { tmpdir } = await import("node:os");
const { randomBytes } = await import("node:crypto");
const { join } = await import("node:path");
const { existsSync, unlinkSync } = await import("node:fs");

const { fileURLToPath } = await import("node:url");
const scriptDir = dirname(fileURLToPath(import.meta.url));
const stage = (tag) => join(tmpdir(), `fbx2glb-${tag}-${randomBytes(6).toString("hex")}.glb`);
const rawPath = stage("raw");
writeFileSync(rawPath, Buffer.from(await io.writeBinary(document_)));

const normalized = stage("norm");
const encoded = stage("etc1s");
let finalPath = rawPath;

const normalize = spawnSync(
  process.execPath,
  [join(scriptDir, "glb-normalize-textures.mjs"), rawPath, normalized, String(TEXTURE_SIZE)],
  { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 },
);
if (normalize.status === 0 && existsSync(normalized)) finalPath = normalized;

const cli = join(scriptDir, "..", "node_modules", "@gltf-transform", "cli", "bin", "cli.js");
const cliFallback = join(
  scriptDir,
  "..",
  "..",
  "..",
  "node_modules",
  ".pnpm",
  "@gltf-transform+cli@4.4.2_@types+node@20.19.39",
  "node_modules",
  "@gltf-transform",
  "cli",
  "bin",
  "cli.js",
);
const transformCli = existsSync(cli) ? cli : cliFallback;
if (WEBP && existsSync(finalPath)) {
  const { default: sharp } = await import("sharp");
  const webpDoc = await io.read(finalPath);
  for (const texture of webpDoc.getRoot().listTextures()) {
    const image = texture.getImage();
    if (!image || image.byteLength === 0) continue;
    const webp = await sharp(Buffer.from(image), { failOn: "none" }).webp({ quality: WEBP_QUALITY }).toBuffer();
    texture.setImage(webp);
    texture.setMimeType("image/webp");
  }
  const webpPath = stage("webp");
  writeFileSync(webpPath, Buffer.from(await io.writeBinary(webpDoc)));
  finalPath = webpPath;
}
if (!NO_ETC1S && existsSync(transformCli)) {
  const etc1s = spawnSync(
    process.execPath,
    [transformCli, "etc1s", finalPath, encoded, "--quality", String(QUALITY)],
    { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 },
  );
  if (etc1s.status === 0 && existsSync(encoded)) finalPath = encoded;
  else console.warn("  etc1s failed — writing uncompressed textures");
}

if (!NO_MESHOPT && existsSync(transformCli)) {
  const compressed = stage("meshopt");
  const meshopt = spawnSync(process.execPath, [transformCli, "meshopt", finalPath, compressed], {
    encoding: "utf8",
    maxBuffer: 256 * 1024 * 1024,
  });
  if (meshopt.status === 0 && existsSync(compressed)) {
    // Guard the documented failure mode: quantization must not push any joint
    // index out of range, and weights must still sum to 1 per vertex.
    const check = await verifySkin(compressed);
    if (check.ok) {
      finalPath = compressed;
    } else {
      console.warn(`  meshopt skipped — ${check.reason}`);
    }
  }
}

writeFileSync(output, readFileSync(finalPath));
for (const tmp of [rawPath, normalized, encoded]) {
  try {
    if (existsSync(tmp)) unlinkSync(tmp);
  } catch {
    /* ignore */
  }
}

const before = buffer.byteLength;
const after = readFileSync(output).byteLength;
const fmt = (b) => (b < 1048576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(2)} MB`);
console.log(
  `wrote ${output}: ${fmt(before)} → ${fmt(after)} ` +
    `(${(((before - after) / before) * 100).toFixed(0)}% smaller; ${attached} material(s) re-textured)`,
);
if (capturedImages.size && !attached) {
  console.warn(
    `  warning: ${capturedImages.size} embedded image(s) were not matched to a material — ` +
      "the character will render untextured. Do not ship this without checking it.",
  );
}
