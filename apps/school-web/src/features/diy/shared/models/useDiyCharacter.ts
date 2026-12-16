'use client';

import { useFBX } from '@react-three/drei';
import type * as THREE from 'three';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { getUseOptimizedModels, normalizeModelKey } from './projectModelsStore';
import { attachDiyGltfDecoders } from './ktx2Loader';
import { installDiyGltfDecoders } from './installDiyGltfDecoders';
import { useDiyGltf } from './useDiyGltf';

/**
 * Mixamo FBX characters the asset pipeline has converted to GLB — from
 * `public/glb-model/models-optimized/fbx-manifest.json` (all `status: ok`,
 * verified to keep every skinned primitive and joint-targeted animation).
 * Keys are model keys as `normalizeModelKey` returns them, lowercased; values
 * are paths under the `models-optimized/` CDN prefix (case-sensitive).
 *
 * Password-authentication assets live under the `secure-access-it` folder on
 * the optimized tree, so both spellings map.
 */
const FBX_TO_OPTIMIZED_GLB: Record<string, string> = {
  // -------------------------------------------------------------------------
  // WITHDRAWN — these four conversions render invisible in production.
  //
  //   motion-detection-light/guard-walking.glb
  //   flood-level-monitoring/hand-raising.glb
  //   intrusion-alert-system/Walking.glb
  //   intrusion-alert-system/Running.glb
  //
  // Their source FBX is in centimetres, so the exporter wrote `scale: [100,
  // 100, 100]` onto each skinned mesh node. glTF requires a renderer to ignore
  // the transform of a node targeted by a skin — three does exactly that
  // (`mesh.bind(skeleton, _identityMatrix)` in GLTFLoader) — so the 100x that
  // was meant to restore real size is discarded and the character draws at 1/100
  // scale. The skeleton is unaffected, which is why props parented to bones (the
  // lifeguard's cap and whistle) still appear correctly while the body does not.
  //
  // It only shows in production because `optimizedCharacterGlbUrl` returns null
  // when NEXT_PUBLIC_OPTIMIZED_MODELS is off, which is the local default — so
  // dev loads the original FBX and looks fine.
  //
  // Restore an entry once its GLB has identity-scaled skinned mesh nodes; the
  // check added to verifySkin.mjs fails the conversion otherwise. The other
  // entries below came from FBX already in metres, have no such scale, and work.
  //
  // Also withdrawn — the clothing UVs survive in the FBX but not in the KTX2 GLB:
  //
  //   smart-drip-level-monitoring/nurse-standard-walk.glb
  //   smart-drip-level-monitoring/nurse-standing-torch.glb
  //
  // With optimized models on (Class 9 forces that, and Class 8 does too in
  // production) the walk GLB paints the scrubs' atlas islands on the wrong
  // panels: a dark circle across the upper back and torn pants. The original
  // FBX, which these sims already fit and animate, does not. Flipping the GLB
  // textures does not repair it, so keep the FBX until the conversion is redone.
  // -------------------------------------------------------------------------
  'models/engine-overheating-warning/entering-car.fbx': 'engine-overheating-warning/entering-car.glb',
  'models/engine-overheating-warning/exiting-car.fbx': 'engine-overheating-warning/exiting-car.glb',
  'models/password-authentication/walking.fbx': 'secure-access-it/walking.glb',
  'models/password-authentication/button-push.fbx': 'secure-access-it/button-push.glb',
  'models/password-authentication/walking-boy.fbx': 'secure-access-it/walking-boy.glb',
  'models/password-authentication/button-push-boy.fbx': 'secure-access-it/button-push-boy.glb',
  'models/secure-access-it/walking.fbx': 'secure-access-it/walking.glb',
  'models/secure-access-it/button-push.fbx': 'secure-access-it/button-push.glb',
  'models/secure-access-it/walking-boy.fbx': 'secure-access-it/walking-boy.glb',
  'models/secure-access-it/button-push-boy.fbx': 'secure-access-it/button-push-boy.glb',
  'models/emergency-braking-system/standing-thumbs-up.fbx': 'emergency-braking-system/standing-thumbs-up.glb',
  'models/patient-assistance-alert/laying-sleeping.fbx': 'patient-assistance-alert/laying-sleeping.glb',
};

/**
 * The converted GLB for an FBX character, when the optimized tree is on.
 *
 * Accepts raw `/models/…` paths and already-resolved URLs (`/cdn-models/…`,
 * absolute CDN). Off (dev default) → null, and callers keep loading the FBX.
 */
export function optimizedCharacterGlbUrl(url: string): string | null {
  const glb = FBX_TO_OPTIMIZED_GLB[normalizeModelKey(url).toLowerCase()];
  if (!glb) return null;
  const glbLower = glb.toLowerCase();
  if (glbLower.startsWith('password-authentication/') || glbLower.startsWith('patient-assistance-alert/')) {
    return `/cdn-optimized/${glb}`;
  }
  if (!getUseOptimizedModels()) return null;
  return `/models-optimized/${glb}`;
}

/** A character that is already a GLB. Catalog lookup rewrites `/models/…` to the API URL. */
function directCharacterGlbUrl(url: string): string | null {
  const path = (url.split('?')[0] ?? url).toLowerCase();
  return path.endsWith('.glb') ? url : optimizedCharacterGlbUrl(url);
}

function asCharacter(gltf: { scene: THREE.Group; animations: THREE.AnimationClip[] }): THREE.Group {
  // useFBX returns the root with its clips on `.animations`; match that shape
  // so callers' fitting, skeleton cloning and clip lookup work unchanged.
  if (!gltf.scene.animations.length && gltf.animations.length) gltf.scene.animations = gltf.animations;
  return gltf.scene;
}

/**
 * useFBX for DIY characters — loads the pipeline's GLB instead when there is one.
 *
 * FBXLoader parses synchronously on the main thread with no compression
 * support: the 5 MB guard and hand-raise files froze a 4×-throttled CPU for
 * 15–23 s each while the scene was still empty. Their GLB conversions are
 * 9–10× smaller and decode through the worker-backed loaders.
 *
 * Swapping loaders keeps hook order: useDiyGltf and useFBX are each exactly one
 * `useLoader` call, and the choice only changes if the optimized flag does.
 */
export function useDiyCharacter(url: string): THREE.Group {
  const glbUrl = directCharacterGlbUrl(url);
  // eslint-disable-next-line react-hooks/rules-of-hooks -- one useLoader either way (see above)
  if (glbUrl) return asCharacter(useDiyGltf(glbUrl) as unknown as { scene: THREE.Group; animations: THREE.AnimationClip[] });
  // eslint-disable-next-line react-hooks/rules-of-hooks
  return useFBX(url);
}

useDiyCharacter.preload = (url: string) => {
  const glbUrl = directCharacterGlbUrl(url);
  if (glbUrl) useDiyGltf.preload(glbUrl);
  else useFBX.preload(url);
};

let dracoLoader: DRACOLoader | null = null;

/**
 * Load a character outside Suspense (e.g. an extra animation clip), with the
 * same GLB-over-FBX choice. Resolves to the useFBX-shaped root.
 */
export function loadDiyCharacter(url: string): Promise<THREE.Group> {
  const glbUrl = directCharacterGlbUrl(url);
  if (!glbUrl) return new FBXLoader().loadAsync(url) as Promise<THREE.Group>;
  installDiyGltfDecoders();
  const loader = new GLTFLoader();
  dracoLoader ??= new DRACOLoader().setDecoderPath('/draco/');
  loader.setDRACOLoader(dracoLoader);
  attachDiyGltfDecoders(loader as unknown as Parameters<typeof attachDiyGltfDecoders>[0]);
  return loader.loadAsync(glbUrl).then((gltf: GLTF) => asCharacter(gltf));
}
