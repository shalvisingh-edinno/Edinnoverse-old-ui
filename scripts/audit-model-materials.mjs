/**
 * Audit every GLB referenced by the DIY simulations for material features that
 * are disproportionately expensive or unsupported at runtime:
 *
 *  - KHR_materials_transmission: makes three.js re-render the whole scene into
 *    an MSAA render target every frame (the main cause of sim freezes).
 *  - KHR_materials_pbrSpecularGlossiness: dropped from three.js core, so those
 *    materials silently render as untextured defaults.
 *
 * Reads only the header chunk of each file via a range request.
 */
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.resolve('apps/school-web/src');
const CDN = (process.env.NEXT_PUBLIC_MODELS_CDN_BASE_URL || 'https://models.edinnoverse.com').replace(/\/$/, '');
const CONCURRENCY = 8;

function listFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full));
    else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) out.push(full);
  }
  return out;
}

const urls = new Set();
for (const file of listFiles(SRC)) {
  const source = fs.readFileSync(file, 'utf8');
  for (const match of source.matchAll(/['"`](\/models\/[^'"`]+?\.glb)(\?[^'"`]*)?['"`]/g)) {
    urls.add(match[1]);
  }
}

const targets = [...urls].sort();
console.log(`Found ${targets.length} referenced GLB URL(s). Auditing...\n`);

const transmission = [];
const specGloss = [];
const missing = [];
let done = 0;

async function audit(rel) {
  const url = CDN + rel;
  try {
    const res = await fetch(url, { headers: { Range: 'bytes=0-400000' } });
    if (!res.ok && res.status !== 206) {
      missing.push(`${rel} (HTTP ${res.status})`);
      return;
    }
    const text = Buffer.from(await res.arrayBuffer()).toString('latin1');
    if (text.includes('KHR_materials_transmission')) transmission.push(rel);
    if (text.includes('KHR_materials_pbrSpecularGlossiness')) specGloss.push(rel);
  } catch (error) {
    missing.push(`${rel} (${error.message})`);
  } finally {
    done++;
    if (done % 20 === 0) process.stdout.write(`  ...${done}/${targets.length}\n`);
  }
}

const queue = [...targets];
await Promise.all(
  Array.from({ length: CONCURRENCY }, async () => {
    for (;;) {
      const next = queue.shift();
      if (!next) return;
      await audit(next);
    }
  }),
);

const section = (title, items) => {
  console.log(`\n${title}: ${items.length}`);
  for (const item of items.sort()) console.log('  ' + item);
};

section('Transmissive glass (forces an extra full-scene pass every frame)', transmission);
section('Specular-glossiness (unsupported by three.js, renders as defaults)', specGloss);
section('Unreachable', missing);
