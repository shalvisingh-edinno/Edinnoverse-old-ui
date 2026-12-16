'use client';

import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { coalesceLoadingProgress } from './coalesceLoadingProgress';

const DRACO_PATH = '/draco/';

let decodersInstalled = false;

/**
 * Point Draco at self-hosted WASM (public/draco) so DIY loads do not depend on
 * gstatic.com. Call once from the browser before GLBs load.
 */
export function installDiyGltfDecoders() {
  if (typeof window === 'undefined' || decodersInstalled) return;
  coalesceLoadingProgress();
  useGLTF.setDecoderPath(DRACO_PATH);
  decodersInstalled = true;
}

/** Drop parsed GLTFs from drei/R3F + THREE.Cache when leaving a simulation. */
export function releaseDiyGltfUrls(urls: readonly string[]) {
  if (typeof window === 'undefined') return;
  const list = [...new Set(urls.filter(Boolean))];
  for (const url of list) {
    try {
      useGLTF.clear(url);
    } catch {
      /* ignore */
    }
    try {
      THREE.Cache.remove(url);
    } catch {
      /* ignore */
    }
  }
}
