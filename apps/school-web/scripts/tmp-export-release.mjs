import fs from 'fs';
import path from 'path';

const root = path.resolve('src/features/diy');

function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else if (/preload\w+SimulationAssets\.ts$/.test(entry.name) || entry.name === 'preloadHospitalSimulationAssets.ts' || entry.name === 'preloadSmartDripSimulationAssets.ts' || entry.name === 'preloadHeadlightSimulationAssets.ts' || entry.name === 'preloadSoilDrynessSimulationAssets.ts') {
      acc.push(full);
    }
  }
  return acc;
}

const files = walk(root);
for (const f of files) {
  let s = fs.readFileSync(f, 'utf8');
  if (!s.includes('createSimulationAssetWarmer')) continue;
  if (s.includes('.release') || /export const release\w+ = warmer\.release/.test(s)) {
    console.log('skip', path.relative(process.cwd(), f));
    continue;
  }
  // Add release export after preloadRest export line
  const next = s.replace(
    /(export const (preload\w+) = warmer\.preloadRest;)/,
    (m, _full, preloadName) => {
      const releaseName = preloadName.replace(/^preload/, 'release');
      return `${m}\nexport const ${releaseName} = warmer.release;`;
    },
  );
  if (next === s) {
    // smart-drip style: preloadSmartDripInteriorAssets = warmer.preloadRest
    const next2 = s.replace(
      /(export const preloadSmartDripInteriorAssets = warmer\.preloadRest;)/,
      '$1\nexport const releaseSmartDripInteriorAssets = warmer.release;',
    );
    if (next2 !== s) {
      fs.writeFileSync(f, next2);
      console.log('ok drip', path.relative(process.cwd(), f));
      continue;
    }
    console.log('no match', path.relative(process.cwd(), f));
    continue;
  }
  fs.writeFileSync(f, next);
  console.log('ok', path.relative(process.cwd(), f));
}
