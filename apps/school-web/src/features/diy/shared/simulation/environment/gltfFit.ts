'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { useDiyGltf } from '@/features/diy/shared/models/useDiyGltf';

/** Shared environment GLBs — reuse across all DIY simulations. */
export const ENV_MODELS = {
  stylizedTree: '/models/common/environment/stylized_tree.glb',
  monsteraTree: '/models/common/environment/monstera_tree.glb',
  mangoTree: '/models/common/environment/mango_tree.glb',
  treeAnimate: '/models/common/environment/tree_animate.glb',
  building06: '/models/common/environment/building_06.glb',
  oldBuilding: '/models/common/environment/old_building.glb',
  abandonedBuilding: '/models/common/environment/abandoned_building.glb',
  moon: '/models/common/environment/the_moon.glb',
  sun: '/models/common/environment/sun_with_2k_textures.glb',
  lightPole: '/models/common/environment/light-pole.glb',
  wallLight: '/models/common/environment/wall-light.glb',
  /** More realistic trees from common-files API (also used by dustbin sim). */
  realTree: '/models/common/environment/tree.glb',
  realTreeDetail: '/models/common/environment/tree_3d_model_001.glb',
  palmTree: '/models/common/environment/palm_tree_02_lowpoly.glb',
  treeGrove: '/models/common/environment/low_poly_trees_free.glb',
} as const;

export type EnvModelUrl = (typeof ENV_MODELS)[keyof typeof ENV_MODELS];

export const ENV_SKY_URLS = [ENV_MODELS.sun, ENV_MODELS.moon] as const;

export const ENV_SCENERY_URLS = (
  Object.values(ENV_MODELS) as EnvModelUrl[]
).filter((url) => url !== ENV_MODELS.sun && url !== ENV_MODELS.moon);

const _box = new THREE.Box3();
const _size = new THREE.Vector3();
const _center = new THREE.Vector3();

export type FitGltfOptions = {
  /** Ground the model on y=0 (default true). */
  groundY?: boolean;
  castShadow?: boolean;
  receiveShadow?: boolean;
};

/** Clone + uniformly scale so the longest axis matches `targetLongest`. */
export function fitGltfClone(
  scene: THREE.Object3D,
  targetLongest: number,
  options: FitGltfOptions = {},
) {
  const { groundY = true, castShadow = false, receiveShadow = false } = options;
  const clone = scene.clone(true);
  _box.setFromObject(clone);
  _box.getSize(_size);
  const longest = Math.max(_size.x, _size.y, _size.z) || 1;
  clone.scale.setScalar(targetLongest / longest);

  _box.setFromObject(clone);
  _box.getCenter(_center);
  clone.position.x -= _center.x;
  clone.position.z -= _center.z;
  clone.position.y -= groundY ? _box.min.y : _center.y;

  if (castShadow || receiveShadow) {
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = castShadow;
      mesh.receiveShadow = receiveShadow;
      mesh.frustumCulled = true;
    });
  }

  return clone;
}

export function useFittedGltf(url: string, targetLongest: number, options?: FitGltfOptions) {
  // Draco + Meshopt + KTX2 — required for pipeline-optimized GLBs
  const { scene } = useDiyGltf(url);
  // options object identity ignored — callers should pass stable primitives
  const castShadow = options?.castShadow ?? false;
  const receiveShadow = options?.receiveShadow ?? false;
  const groundY = options?.groundY ?? true;
  return useMemo(
    () => fitGltfClone(scene, targetLongest, { castShadow, receiveShadow, groundY }),
    [scene, targetLongest, castShadow, receiveShadow, groundY],
  );
}

export function preloadSkyEnvironmentModels() {
  ENV_SKY_URLS.forEach((url) => useDiyGltf.preload(url));
}

export function preloadSceneryEnvironmentModels() {
  ENV_SCENERY_URLS.forEach((url) => useDiyGltf.preload(url));
}

export function preloadEnvironmentModels() {
  (Object.values(ENV_MODELS) as string[]).forEach((url) => useDiyGltf.preload(url));
}
