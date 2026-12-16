#!/usr/bin/env node
/**
 * Codemod: `{cond && <xLight … />}`  →  `<xLight … intensity={cond ? N : 0} />`
 *
 * Mounting or unmounting a light changes num*Lights, which is part of every
 * material's shader program cache key — so the whole scene recompiles on the
 * first toggle. Keeping the light mounted at zero intensity is visually
 * identical and keeps the program set stable. See scripts/check-light-toggles.mjs.
 *
 * Only rewrites cases it can parse with certainty:
 *  - the conditional wraps exactly one light element
 *  - the light is self-closing
 *  - it is not inside a <group visible={…}> (moving those changes transforms)
 * Anything else is reported for manual handling.
 *
 * Usage (from apps/school-web/):
 *   node scripts/fix-light-toggles.mjs --dry-run
 *   node scripts/fix-light-toggles.mjs
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const SRC = join(ROOT, "src");
const DRY = process.argv.includes("--dry-run");

const LIGHT = "(?:directional|point|spot|hemisphere|rectArea|ambient)Light";
/** three's default intensity when the prop is absent. */
const DEFAULT_INTENSITY = "1";

function walk(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else if (/\.tsx$/.test(entry.name)) acc.push(full);
  }
  return acc;
}

/** Index just past the brace that opens at `open`, respecting nesting and strings. */
function matchBrace(text, open) {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    const ch = text[i];
    if (ch === "'" || ch === '"' || ch === "`") {
      const quote = ch;
      i++;
      while (i < text.length && text[i] !== quote) {
        if (text[i] === "\\") i++;
        i++;
      }
      continue;
    }
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/** Ranges of `<group … visible={…}> … </group>`; lights inside are left alone. */
function hiddenGroupRanges(source) {
  const ranges = [];
  const open = /<group[^>]*\svisible=\{/g;
  for (const match of source.matchAll(open)) {
    const start = match.index;
    // Walk forward counting group open/close tags to find this group's end.
    let depth = 0;
    const tag = /<group\b|<\/group>/g;
    tag.lastIndex = start;
    let m;
    while ((m = tag.exec(source))) {
      if (m[0] === "</group>") {
        depth--;
        if (depth === 0) {
          ranges.push([start, m.index]);
          break;
        }
      } else depth++;
    }
  }
  return ranges;
}

const skipped = [];
let changedFiles = 0;
let changedSites = 0;

for (const file of walk(SRC)) {
  const original = readFileSync(file, "utf8");
  let source = original;
  const rel = relative(ROOT, file).split(sep).join("/");
  let guard = 0;

  for (;;) {
    if (++guard > 200) break;
    const hidden = hiddenGroupRanges(source);
    const pattern = new RegExp(`\\{([^{}]*?)&&\\s*\\(?\\s*<(${LIGHT})\\b`, "g");
    let match = null;
    for (const candidate of source.matchAll(pattern)) {
      if (hidden.some(([a, b]) => candidate.index > a && candidate.index < b)) continue;
      match = candidate;
      break;
    }
    if (!match) break;

    const braceStart = match.index;
    const braceEnd = matchBrace(source, braceStart);
    if (braceEnd < 0) {
      skipped.push({ rel, reason: "unbalanced braces", at: match[0].trim().slice(0, 60) });
      break;
    }

    const block = source.slice(braceStart, braceEnd + 1);
    const condition = match[1].trim();
    const tagStart = block.indexOf(`<${match[2]}`);
    const tagEnd = block.indexOf("/>", tagStart);

    if (tagEnd < 0) {
      skipped.push({ rel, reason: "not self-closing", at: block.slice(0, 60).trim() });
      // Neutralise this site so the loop advances.
      source = source.slice(0, braceStart) + block.replace("&&", "&&/*__skip__*/") + source.slice(braceEnd + 1);
      continue;
    }
    // A second element inside the conditional means this is not a lone light.
    if (block.slice(tagEnd + 2, block.length - 1).includes("<")) {
      skipped.push({ rel, reason: "conditional wraps more than the light", at: block.slice(0, 60).trim() });
      source = source.slice(0, braceStart) + block.replace("&&", "&&/*__skip__*/") + source.slice(braceEnd + 1);
      continue;
    }

    let tag = block.slice(tagStart, tagEnd + 2);
    const cond = /[\s&|?!]/.test(condition) ? `(${condition})` : condition;

    const intensityMatch = /\sintensity=\{/.exec(tag);
    if (intensityMatch) {
      const valueStart = intensityMatch.index + intensityMatch[0].length - 1;
      const valueEnd = matchBrace(tag, valueStart);
      const value = tag.slice(valueStart + 1, valueEnd).trim();
      const wrapped = /[\s?:]/.test(value) ? `(${value})` : value;
      tag = `${tag.slice(0, valueStart)}{${cond} ? ${wrapped} : 0}${tag.slice(valueEnd + 1)}`;
    } else {
      tag = `${tag.slice(0, tag.length - 2).trimEnd()} intensity={${cond} ? ${DEFAULT_INTENSITY} : 0} />`;
    }

    source = source.slice(0, braceStart) + tag + source.slice(braceEnd + 1);
    changedSites += 1;
  }

  source = source.replaceAll("&&/*__skip__*/", "&&");

  if (source !== original) {
    changedFiles += 1;
    if (!DRY) writeFileSync(file, source);
    console.log(`  ${DRY ? "[dry] " : ""}${rel}`);
  }
}

console.log(
  `\n${DRY ? "[dry-run] " : ""}rewrote ${changedSites} site(s) in ${changedFiles} file(s).`,
);
if (skipped.length) {
  console.log(`\n${skipped.length} site(s) need manual handling:`);
  for (const s of skipped) console.log(`  ${s.rel}\n    ${s.reason}: ${s.at}`);
}
