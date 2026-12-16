#!/usr/bin/env node
/**
 * Convert WebP (and other) textures inside a GLB to PNG so `toktx` can encode KTX2.
 * Usage: node scripts/glb-webp-to-png.mjs <input.glb> <output.glb>
 */
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import sharp from "sharp";
import { existsSync } from "node:fs";

const [, , input, output] = process.argv;
if (!input || !output) {
  console.error("Usage: node scripts/glb-webp-to-png.mjs <input.glb> <output.glb>");
  process.exit(1);
}
if (!existsSync(input)) {
  console.error(`Missing input: ${input}`);
  process.exit(1);
}

await MeshoptDecoder.ready;
await MeshoptEncoder.ready;

const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    "meshopt.decoder": MeshoptDecoder,
    "meshopt.encoder": MeshoptEncoder,
  });

const document = await io.read(input);
let converted = 0;

for (const texture of document.getRoot().listTextures()) {
  const mime = texture.getMimeType() || "";
  const image = texture.getImage();
  if (!image || image.byteLength === 0) continue;
  if (mime !== "image/webp" && mime !== "image/jpeg" && mime !== "image/jpg") {
    // Already PNG / KTX2 / etc. — leave alone.
    if (mime === "image/png" || mime.includes("ktx")) continue;
  }

  try {
    const png = await sharp(Buffer.from(image), { failOn: "none" })
      .rotate()
      .ensureAlpha()
      .toColourspace("srgb")
      .png({ compressionLevel: 6 })
      .toBuffer();
    texture.setImage(png);
    texture.setMimeType("image/png");
    converted += 1;
  } catch (err) {
    // Last resort: try without colourspace conversion.
    try {
      const png = await sharp(Buffer.from(image), { failOn: "none" })
        .png()
        .toBuffer();
      texture.setImage(png);
      texture.setMimeType("image/png");
      converted += 1;
    } catch (err2) {
      console.warn(
        `skip texture ${texture.getName() || "(unnamed)"} (${mime}): ${err2.message || err.message}`,
      );
    }
  }
}

// Drop WebP extension so loaders don't expect webp mime anymore.
for (const ext of document.getRoot().listExtensionsUsed()) {
  if (ext.extensionName === "EXT_texture_webp") {
    ext.dispose();
  }
}

await io.write(output, document);
console.log(`webp→png: converted ${converted} texture(s) → ${output}`);
