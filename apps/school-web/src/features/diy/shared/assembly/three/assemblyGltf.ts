'use client';

import { useGLTF } from '@react-three/drei';
import { attachDiyGltfDecoders } from '@/features/diy/shared/models/ktx2Loader';
import { installDiyGltfDecoders } from '@/features/diy/shared/models/installDiyGltfDecoders';
import { resolveSharedCommonModelUrl } from '@/features/diy/shared/models/projectModelsStore';

type ExtendLoader = Parameters<typeof useGLTF>[3];

const extendLoader = attachDiyGltfDecoders as ExtendLoader;

/**
 * Circuit assembly GLBs on CDN are often Draco/Meshopt compressed.
 * Always enable both decoders so production decode matches localhost speed
 * and the loading cover does not stick at 100% while the GPU mesh is still building.
 *
 * `useMeshopt` is false for the same reason as `useDiyGltf`: drei's own meshopt
 * decoder decodes on the main thread, so `extendLoader` installs the
 * worker-backed one instead. See `meshoptDecoder.ts`.
 */
export function useAssemblyGltf(url: string) {
  installDiyGltfDecoders();
  return useGLTF(resolveSharedCommonModelUrl(url), true, false, extendLoader);
}

export function preloadAssemblyGltf(url: string) {
  installDiyGltfDecoders();
  useGLTF.preload(resolveSharedCommonModelUrl(url), true, false, extendLoader);
}
