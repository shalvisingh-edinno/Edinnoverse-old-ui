#!/usr/bin/env node
/**
 * Find light toggles that force a full shader recompile.
 *
 * Three's WebGLRenderer collects lights in projectObject(), which returns early
 * on `visible === false` — so a hidden or unmounted light is not counted. And
 * WebGLPrograms.getProgramCacheKey() includes numDirLights, numPointLights,
 * numSpotLights, numHemiLights, numRectAreaLights and every *Shadows count.
 *
 * Together those mean: changing how many lights (or shadow-casting lights) are
 * active invalidates the shader program of EVERY material in the scene. The next
 * frame recompiles all of them on the main thread — the multi-second freeze on
 * the first Day/Night switch, first LED blink, or first Run click. It only
 * happens once because the compiled programs are then cached.
 *
 * The fix is always the same: keep the light mounted and animate `intensity`
 * (0 = off) instead of mounting/unmounting or toggling `visible`. Keep
 * `castShadow` a constant.
 *
 * Usage (from apps/school-web/):
 *   node scripts/check-light-toggles.mjs
 *   node scripts/check-light-toggles.mjs --ci     # exit 1 if any found
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const SRC = join(ROOT, "src");
const CI = process.argv.includes("--ci");

const LIGHT = "(?:directional|point|spot|hemisphere|rectArea|ambient)Light";

function walk(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else if (/\.tsx$/.test(entry.name)) acc.push(full);
  }
  return acc;
}

const findings = [];

function record(file, line, kind, text) {
  findings.push({
    file: relative(ROOT, file).split(sep).join("/"),
    line,
    kind,
    text: text.trim().slice(0, 110),
  });
}

for (const file of walk(SRC)) {
  const source = readFileSync(file, "utf8");
  const lines = source.split("\n");

  // 1. Conditionally mounted: `{cond && <pointLight` (same line or the next).
  const mounted = new RegExp(`\\{[^}\\n]*&&\\s*\\(?\\s*(?:\\n\\s*)?<${LIGHT}`, "g");
  for (const match of source.matchAll(mounted)) {
    record(file, source.slice(0, match.index).split("\n").length, "conditional mount", match[0]);
  }

  // 1b. Conditionally mounted *wrappers* that contain lights — `{cond && (<> … )}`
  // or `{cond && (<group> … )}`. These hid the two worst cases found so far: the
  // rocket exhaust (6 lights) and the alcohol-detection day fill lights (3), both
  // invisible to the rule above because a fragment or group sat in between.
  const wrapper = /\{([^{}\n]*?)&&\s*\(\s*\n?\s*<(>|group\b|[A-Z]\w*)/g;
  for (const match of source.matchAll(wrapper)) {
    const open = source.indexOf("(", match.index);
    if (open < 0) continue;
    // Scan to the matching ")" so we only inspect this conditional's own subtree.
    let depth = 0;
    let end = open;
    for (let i = open; i < source.length; i++) {
      if (source[i] === "(") depth++;
      else if (source[i] === ")") {
        depth--;
        if (depth === 0) {
          end = i;
          break;
        }
      }
    }
    const subtree = source.slice(open, end);
    if (new RegExp(`<${LIGHT}`).test(subtree)) {
      record(
        file,
        source.slice(0, match.index).split("\n").length,
        "conditional wrapper containing light(s)",
        match[0],
      );
    }
  }

  // 2. A light with its own `visible={...}` prop, or wrapped in a group that has one.
  let groupDepth = null;
  lines.forEach((line, i) => {
    if (/<group[^>]*\svisible=\{/.test(line)) groupDepth = i;
    if (groupDepth !== null && /<\/group>/.test(line)) groupDepth = null;
    if (new RegExp(`<${LIGHT}`).test(line)) {
      if (groupDepth !== null) {
        record(file, i + 1, "inside <group visible={…}>", line);
      }
    }
  });
  const visibleProp = new RegExp(`<${LIGHT}[^>]*\\svisible=\\{`, "g");
  for (const match of source.matchAll(visibleProp)) {
    record(file, source.slice(0, match.index).split("\n").length, "visible={…} on a light", match[0]);
  }

  // 3. Dynamic castShadow — moves numDirLightShadows / numPointLightShadows.
  // Literals and session-constant helpers are fine: they are decided once, not
  // per state change, so no material's program key ever moves.
  const CONSTANT = /^(?:true|false|getDiyShadowsEnabled\(\))$/;
  const shadowProp = new RegExp(`<${LIGHT}[^>]*?castShadow=\\{([^}]*)\\}`, "gs");
  for (const match of source.matchAll(shadowProp)) {
    if (CONSTANT.test(match[1].trim())) continue;
    record(file, source.slice(0, match.index).split("\n").length, "dynamic castShadow", match[0]);
  }
}

if (findings.length === 0) {
  console.log("✓ No shader-recompiling light toggles found.");
  process.exit(0);
}

const byFile = new Map();
for (const f of findings) {
  if (!byFile.has(f.file)) byFile.set(f.file, []);
  byFile.get(f.file).push(f);
}

console.log(
  `${findings.length} light toggle(s) that recompile every shader in the scene, ` +
    `across ${byFile.size} file(s):\n`,
);
for (const [file, list] of [...byFile.entries()].sort((a, b) => b[1].length - a[1].length)) {
  console.log(`  ${file}`);
  for (const f of list) console.log(`    ${String(f.line).padStart(5)}  [${f.kind}]  ${f.text}`);
  console.log("");
}
console.log(
  "Fix: keep the light mounted and drive `intensity` (0 = off) instead of\n" +
    "mounting/unmounting or toggling `visible`; keep `castShadow` constant.\n" +
    "Mesh visibility is fine — only lights affect shader program cache keys.\n\n" +
    "Note: `castShadow={getDiyShadowsEnabled()}` is reported but harmless — it is\n" +
    "resolved once per session, not per state change. `castShadow={someState && …}`\n" +
    "is the real problem.",
);

process.exit(CI ? 1 : 0);
