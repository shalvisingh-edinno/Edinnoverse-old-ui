'use client';

import * as THREE from 'three';

export type SceneMaterialReport = { glassConverted: number };

/**
 * Neutralise the two material features that cost far more than they look like
 * they should. Applied to the live scene, so it covers every model regardless
 * of which loader hook pulled it in.
 *
 * `transmission` (KHR_materials_transmission, i.e. real glass) is the big one:
 * a single transmissive material anywhere in the scene makes WebGLRenderer run
 * renderTransmissionPass every frame, which re-renders the whole scene into a
 * viewport-sized 4x-MSAA target and regenerates its mipmap chain. That doubles
 * frame cost for the sake of refraction through a car window. We render the
 * same glass as ordinary alpha transparency instead: same tint and see-through
 * look, none of the extra pass.
 *
 * This applies on every tier, not just the slow ones. The cost is scene-global
 * and permanent — one car window arriving in a second preload wave doubles the
 * frame cost of the entire scene, animated characters and shadows included, for
 * the rest of the session. No device makes that a good trade, and tier
 * detection falling back to `high` on an unrecognised GPU was leaving exactly
 * the machines that cannot afford it paying the full price. Alpha is already
 * what most devices have been rendering all along.
 */
export function conditionSceneMaterials(scene: THREE.Object3D): SceneMaterialReport {
  const report: SceneMaterialReport = { glassConverted: 0 };

  scene.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.material) return;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of materials) {
      if (!material) continue;
      // Deliberately not gated on a "already converted" set. A material in JSX
      // (`<meshPhysicalMaterial transmission={…} />`) has its props re-applied
      // by R3F on every render of that element, so a converted material gets
      // its transmission put straight back — and a "convert once" guard then
      // never looks at it again, leaving the transmission pass on for the rest
      // of the session. Re-checking is a property read; the conversion itself
      // is idempotent and only runs while transmission is actually non-zero.
      if (convertGlassToAlpha(material as THREE.MeshPhysicalMaterial)) report.glassConverted++;
    }
  });

  return report;
}

function convertGlassToAlpha(material: THREE.MeshPhysicalMaterial): boolean {
  if (!(material as unknown as { isMeshPhysicalMaterial?: boolean }).isMeshPhysicalMaterial) return false;
  const transmission = material.transmission ?? 0;
  if (transmission <= 0) return false;

  material.transmission = 0;
  material.thickness = 0;
  material.transparent = true;
  // Fully transmissive glass (factor 1) lands at ~0.22 opacity — reads as clear
  // glass without the refraction pass.
  material.opacity = THREE.MathUtils.clamp(1 - transmission * 0.78, 0.18, 1);
  material.depthWrite = false;
  material.needsUpdate = true;
  return true;
}
