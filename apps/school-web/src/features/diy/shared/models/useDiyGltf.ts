'use client';

import { useEffect } from 'react';
import { useGLTF } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { attachDiyGltfDecoders, ensureKtx2Support } from './ktx2Loader';
import { installDiyGltfDecoders } from './installDiyGltfDecoders';
import { resolveSharedCommonModelUrl } from './projectModelsStore';

type ExtendLoader = Parameters<typeof useGLTF>[3];

const extendLoader = attachDiyGltfDecoders as ExtendLoader;

/**
 * useGLTF with Draco + Meshopt + KTX2 — required for pipeline-optimized DIY GLBs.
 *
 * `useMeshopt` is false on purpose. drei applies its own meshopt decoder after
 * running `extendLoader`, and that one (three-stdlib) has no
 * `decodeGltfBufferAsync` — so GLTFLoader decodes every compressed mesh
 * synchronously on the main thread, freezing the page while models load.
 * Turning drei's off lets `attachDiyGltfDecoders` install the worker-backed
 * decoder instead. Keep these two calls in step: drei caches per loader config,
 * so a preload whose flags differ from the render call builds a second loader.
 */
export function useDiyGltf(url: string) {
  installDiyGltfDecoders();
  return useGLTF(resolveSharedCommonModelUrl(url), true, false, extendLoader);
}

useDiyGltf.preload = (url: string) => {
  installDiyGltfDecoders();
  useGLTF.preload(resolveSharedCommonModelUrl(url), true, false, extendLoader);
};

useDiyGltf.clear = (url?: string | string[]) => {
  const resolved = Array.isArray(url) ? url.map(resolveSharedCommonModelUrl) : url && resolveSharedCommonModelUrl(url);
  useGLTF.clear(resolved as never);
};

/** Mount once inside each DIY Canvas so KTX2 detectSupport binds to the real GL context. */
export function DiyKtx2Support() {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    installDiyGltfDecoders();
    ensureKtx2Support(gl);
  }, [gl]);
  return null;
}
