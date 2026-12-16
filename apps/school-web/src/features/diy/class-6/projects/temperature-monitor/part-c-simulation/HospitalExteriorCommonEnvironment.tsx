'use client';

import { Suspense, useMemo } from 'react';
import * as THREE from 'three';
import { fitGltfClone, preloadSceneryEnvironmentModels, ENV_MODELS } from '@/features/diy/shared/simulation/environment/gltfFit';
import { useDiyGltf } from '@/features/diy/shared/models';

const FLOOR_Y = 0.02;

const EXTERIOR_BUILDINGS = [
  { url: ENV_MODELS.building06, targetLongest: 9.0, position: [13.5, FLOOR_Y, -20.5] as [number, number, number], rotationY: 0 },
  /** Wooden old building — well back from the hospital plaza. */
  { url: ENV_MODELS.oldBuilding, targetLongest: 7.8, position: [-15.2, FLOOR_Y, 6.2] as [number, number, number], rotationY: Math.PI / 2 },
  { url: ENV_MODELS.abandonedBuilding, targetLongest: 8.5, position: [-15.5, FLOOR_Y, -17.5] as [number, number, number], rotationY: -Math.PI / 4 },
  { url: ENV_MODELS.building06, targetLongest: 8.8, position: [17.2, FLOOR_Y, -8.2] as [number, number, number], rotationY: Math.PI / 4 },
  /** Extra neighborhood buildings — kept off the plaza / ambulance column. */
  { url: ENV_MODELS.building06, targetLongest: 10.4, position: [-26.5, FLOOR_Y, 14.5] as [number, number, number], rotationY: Math.PI / 2 },
  { url: ENV_MODELS.oldBuilding, targetLongest: 9.2, position: [27.0, FLOOR_Y, 13.8] as [number, number, number], rotationY: -Math.PI / 2 },
  { url: ENV_MODELS.abandonedBuilding, targetLongest: 10.0, position: [-28.5, FLOOR_Y, -8.5] as [number, number, number], rotationY: Math.PI / 2 },
  { url: ENV_MODELS.building06, targetLongest: 11.2, position: [29.5, FLOOR_Y, -18.0] as [number, number, number], rotationY: -0.4 },
  { url: ENV_MODELS.oldBuilding, targetLongest: 9.6, position: [-24.0, FLOOR_Y, -30.5] as [number, number, number], rotationY: 0.35 },
  { url: ENV_MODELS.building06, targetLongest: 12.0, position: [8.5, FLOOR_Y, -34.0] as [number, number, number], rotationY: 0.08 },
  { url: ENV_MODELS.abandonedBuilding, targetLongest: 10.8, position: [-8.0, FLOOR_Y, -36.5] as [number, number, number], rotationY: -0.2 },
  { url: ENV_MODELS.building06, targetLongest: 10.6, position: [26.0, FLOOR_Y, -32.0] as [number, number, number], rotationY: Math.PI / 5 },
] as const;

/**
 * Trees sit on the grass beside neighboring buildings — never inside their
 * footprints (wooden [-15.2, 6.2], mall [15.8, 1.6], shop [-13.2, -3.3],
 * abandoned [-15.5, -17.5], right buildings [17.2, -8.2] / [13.5, -20.5]).
 * Also stay off the tile pad (x ±11, z −15..5) and the ambulance column (x ≈ −9.85).
 */
const EXTERIOR_TREES = [
  { url: ENV_MODELS.stylizedTree, targetLongest: 3.2, position: [11.2, FLOOR_Y, 6.2] as [number, number, number], rotationY: -0.2 },
  { url: ENV_MODELS.mangoTree, targetLongest: 3.4, position: [-11.4, FLOOR_Y, 7.0] as [number, number, number], rotationY: 0.7 },
  { url: ENV_MODELS.mangoTree, targetLongest: 3.2, position: [-11.5, FLOOR_Y, -9.2] as [number, number, number], rotationY: -0.4 },
  { url: ENV_MODELS.monsteraTree, targetLongest: 3.1, position: [12.0, FLOOR_Y, -12.6] as [number, number, number], rotationY: 0.35 },
  { url: ENV_MODELS.treeAnimate, targetLongest: 3.4, position: [8.0, FLOOR_Y, -16.8] as [number, number, number], rotationY: -0.6 },
  { url: ENV_MODELS.stylizedTree, targetLongest: 3.1, position: [-7.2, FLOOR_Y, -16.8] as [number, number, number], rotationY: 0.5 },
] as const;

/**
 * Distant skyline well behind the hospital (more park between them).
 * Haze + scene fog make them recede like real-life atmosphere.
 */
const FAR_SKYLINE = [
  { url: ENV_MODELS.building06, targetLongest: 28, position: [-36, FLOOR_Y, -108] as [number, number, number], rotationY: 0.12 },
  { url: ENV_MODELS.abandonedBuilding, targetLongest: 22, position: [-16, FLOOR_Y, -118] as [number, number, number], rotationY: -0.08 },
  { url: ENV_MODELS.building06, targetLongest: 34, position: [0, FLOOR_Y, -128] as [number, number, number], rotationY: 0.04 },
  { url: ENV_MODELS.oldBuilding, targetLongest: 20, position: [18, FLOOR_Y, -116] as [number, number, number], rotationY: Math.PI * 0.06 },
  { url: ENV_MODELS.building06, targetLongest: 30, position: [38, FLOOR_Y, -110] as [number, number, number], rotationY: -0.16 },
  { url: ENV_MODELS.abandonedBuilding, targetLongest: 24, position: [-52, FLOOR_Y, -98] as [number, number, number], rotationY: 0.22 },
  { url: ENV_MODELS.building06, targetLongest: 26, position: [54, FLOOR_Y, -96] as [number, number, number], rotationY: -0.28 },
  { url: ENV_MODELS.oldBuilding, targetLongest: 18, position: [-44, FLOOR_Y, -88] as [number, number, number], rotationY: 0.4 },
  { url: ENV_MODELS.building06, targetLongest: 22, position: [46, FLOOR_Y, -84] as [number, number, number], rotationY: -0.35 },
] as const;

export function preloadHospitalExteriorCommonEnvironment() {
  preloadSceneryEnvironmentModels();
  (
    [
      ...EXTERIOR_BUILDINGS.map((b) => b.url),
      ...EXTERIOR_TREES.map((t) => t.url),
      ...FAR_SKYLINE.map((b) => b.url),
    ] as string[]
  ).forEach((url) => useDiyGltf.preload(url));
}

function applyDistanceHaze(root: THREE.Object3D) {
  const haze = new THREE.Color('#d8c98a');
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = true;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mesh.material = mats.map((mat) => {
      const next = mat.clone();
      const std = next as THREE.MeshStandardMaterial;
      if (std.color) std.color.lerp(haze, 0.45);
      if ('roughness' in std) std.roughness = Math.min(1, (std.roughness ?? 0.7) + 0.18);
      if ('metalness' in std) std.metalness = Math.min(std.metalness ?? 0, 0.12);
      if ('envMapIntensity' in std) std.envMapIntensity = 0.25;
      std.transparent = true;
      std.opacity = 0.78;
      std.depthWrite = true;
      std.needsUpdate = true;
      return next;
    });
  });
}

function PlacedEnvModel({
  url,
  targetLongest,
  position,
  rotationY,
  haze = false,
}: {
  url: string;
  targetLongest: number;
  position: [number, number, number];
  rotationY: number;
  haze?: boolean;
}) {
  const { scene } = useDiyGltf(url);
  const obj = useMemo(() => {
    const clone = fitGltfClone(scene, targetLongest, {
      groundY: true,
      castShadow: false,
      receiveShadow: false,
    });
    if (haze) applyDistanceHaze(clone);
    return clone;
  }, [scene, targetLongest, haze]);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={obj} />
    </group>
  );
}

/** Extra trees + buildings using `/models/common/environment/*` (common-files API). */
export function HospitalExteriorCommonEnvironment({
  nearbyOnly = false,
}: {
  /** Shop-side neighborhood only. Skips the far tower skyline. */
  nearbyOnly?: boolean;
}) {
  const buildings = nearbyOnly ? EXTERIOR_BUILDINGS.slice(0, 4) : EXTERIOR_BUILDINGS;
  const trees = nearbyOnly ? EXTERIOR_TREES.slice(0, 3) : EXTERIOR_TREES;
  const skyline = nearbyOnly ? [] : FAR_SKYLINE;
  return (
    <Suspense fallback={null}>
      <group>
        {buildings.map((b, i) => (
          <PlacedEnvModel
            key={`env-building-${i}`}
            url={b.url}
            targetLongest={b.targetLongest}
            position={b.position}
            rotationY={b.rotationY}
          />
        ))}
        {trees.map((t, i) => (
          <PlacedEnvModel
            key={`env-tree-${i}`}
            url={t.url}
            targetLongest={t.targetLongest}
            position={t.position}
            rotationY={t.rotationY}
          />
        ))}
        {skyline.map((b, i) => (
          <PlacedEnvModel
            key={`env-skyline-${i}`}
            url={b.url}
            targetLongest={b.targetLongest}
            position={b.position}
            rotationY={b.rotationY}
            haze
          />
        ))}
      </group>
    </Suspense>
  );
}

