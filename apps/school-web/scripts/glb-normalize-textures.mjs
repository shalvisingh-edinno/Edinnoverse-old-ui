#!/usr/bin/env node
/**
 * Rewrite every texture in a GLB as plain 8-bit sRGB PNG, optionally downscaled.
 *
 * `gltf-transform ktxdecompress` emits PNGs whose colourspace tag sharp/libvips
 * refuses ("parameter space not set"), which makes every downstream `etc1s` call
 * fail. `gltf-transform resize` hits the same wall from the inside — it is broken
 * against sharp 0.34 regardless of input — so the downscale happens here too,
 * driving sharp directly.
 *
 * Usage:
 *   node scripts/glb-normalize-textures.mjs <input.glb> <output.glb> [maxSize]
 */
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import sharp from "sharp";
import { existsSync } from "node:fs";

const [, , input, output, maxSizeArg] = process.argv;
if (!input || !output) {
  console.error("Usage: node scripts/glb-normalize-textures.mjs <input.glb> <output.glb> [maxSize]");
  process.exit(1);
}
/** Maximum edge length in px. Textures are never upscaled; aspect ratio is kept. */
const MAX_SIZE = maxSizeArg ? Number(maxSizeArg) : 0;
if (!existsSync(input)) {
  console.error(`Missing input: ${input}`);
  process.exit(1);
}

await MeshoptDecoder.ready;
await MeshoptEncoder.ready;

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "meshopt.decoder": MeshoptDecoder,
  "meshopt.encoder": MeshoptEncoder,
});

const document = await io.read(input);
let converted = 0;
let failed = 0;
let resized = 0;

/** Downscale only when the texture is bigger than the cap. */
function applyResize(pipeline) {
  if (!MAX_SIZE) return pipeline;
  return pipeline.resize(MAX_SIZE, MAX_SIZE, {
    fit: "inside",
    withoutEnlargement: true,
    kernel: "lanczos3",
  });
}

for (const texture of document.getRoot().listTextures()) {
  const image = texture.getImage();
  if (!image || image.byteLength === 0) continue;
  const mime = texture.getMimeType() || "";
  // KTX2 payloads are opaque to sharp — ktxdecompress must run before this.
  if (mime.includes("ktx")) continue;

  const before = texture.getSize();
  try {
    const png = await applyResize(
      sharp(Buffer.from(image), { failOn: "none", unlimited: true })
        // Drop any embedded profile/odd interpretation, then force 8-bit sRGB.
        .toColourspace("srgb"),
    )
      .png({ compressionLevel: 6, palette: false })
      .toBuffer();
    texture.setImage(png);
    texture.setMimeType("image/png");
    converted += 1;
    if (before && MAX_SIZE && Math.max(before[0], before[1]) > MAX_SIZE) resized += 1;
  } catch (err) {
    try {
      // Second attempt: go through raw pixels, which discards all metadata.
      const { data, info } = await sharp(Buffer.from(image), { failOn: "none", unlimited: true })
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      const png = await applyResize(
        sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } }),
      )
        .png({ compressionLevel: 6 })
        .toBuffer();
      texture.setImage(png);
      texture.setMimeType("image/png");
      converted += 1;
      if (before && MAX_SIZE && Math.max(before[0], before[1]) > MAX_SIZE) resized += 1;
    } catch (err2) {
      failed += 1;
      console.warn(
        `skip texture ${texture.getName() || "(unnamed)"} (${mime}): ${err2.message || err.message}`,
      );
    }
  }
}

// These extensions describe encodings we have just removed.
for (const ext of document.getRoot().listExtensionsUsed()) {
  if (ext.extensionName === "EXT_texture_webp" || ext.extensionName === "KHR_texture_basisu") {
    ext.dispose();
  }
}

await io.write(output, document);
console.log(
  `normalize: ${converted} texture(s) → 8-bit sRGB PNG` +
    (MAX_SIZE ? `, ${resized} downscaled to ≤${MAX_SIZE}px` : "") +
    (failed ? `, ${failed} failed` : ""),
);
