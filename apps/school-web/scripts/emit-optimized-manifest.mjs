#!/usr/bin/env node
/**
 * Turn public/glb-model/models-optimized/manifest.json into a compiled-in
 * TypeScript module, so `resolveModelUrl` can decide per file with no runtime
 * fetch and no extra round trip.
 *
 * Only files the optimizer marked "ok" are listed. Anything missing, failed, or
 * copied verbatim keeps resolving to the original asset, so a partial run is
 * always safe to ship.
 *
 * Usage (from apps/school-web/): node scripts/emit-optimized-manifest.mjs
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const MANIFEST = join(ROOT, "public", "glb-model", "models-optimized", "manifest.json");
const OUT = join(ROOT, "src", "features", "diy", "shared", "models", "optimizedModelManifest.ts");

if (!existsSync(MANIFEST)) {
  console.error(`No manifest at ${MANIFEST}. Run scripts/optimize-glb-v2.mjs first.`);
  process.exit(1);
}

const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));
const entries = Object.entries(manifest.files ?? {});
// Lookup key is lowercased. The value keeps the manifest's original spelling —
// S3/CloudFront 403s a lowercase path such as "16x2 lcd display.glb".
const optimized = entries
  .filter(([, v]) => v.status === "ok")
  .map(([rel]) => [rel.toLowerCase(), rel])
  .sort((a, b) => a[0].localeCompare(b[0]));

const before = entries.reduce((a, [, v]) => a + (v.before ?? 0), 0);
const after = entries.reduce((a, [, v]) => a + (v.after ?? 0), 0);
const mb = (n) => (n / 1048576).toFixed(2);

const body = `/**
 * GENERATED FILE — do not edit.
 * Source: public/glb-model/models-optimized/manifest.json
 * Regenerate: node scripts/emit-optimized-manifest.mjs
 *
 * Generated ${manifest.generated || "(unknown)"} from ${entries.length} source asset(s).
 * ${mb(before)} MB → ${mb(after)} MB across the files listed here.
 *
 * Keys are lowercased so lookups match \`normalizeModelKey\`. Values keep the
 * original filename spelling, because the optimized CDN is case-sensitive.
 * Only assets that optimized cleanly appear — anything absent keeps loading
 * the original file untouched.
 */

/** Lowercased \`models/…\` key → original path under \`models-optimized/\`. */
export const OPTIMIZED_MODEL_PATHS: Readonly<Record<string, string>> = {
${optimized.map(([lower, rel]) => `  ${JSON.stringify(`models/${lower}`)}: ${JSON.stringify(rel)},`).join("\n")}
};

export const OPTIMIZED_MODEL_KEYS: ReadonlySet<string> = new Set(Object.keys(OPTIMIZED_MODEL_PATHS));

/** Path segment the optimized tree is served under (see next.config.mjs rewrites). */
export const OPTIMIZED_MODELS_PREFIX = 'models-optimized';
`;

writeFileSync(OUT, body);
console.log(
  `Wrote ${optimized.length} optimized key(s) → src/features/diy/shared/models/optimizedModelManifest.ts\n` +
    `  ${mb(before)} MB → ${mb(after)} MB (saved ${mb(before - after)} MB)`,
);
