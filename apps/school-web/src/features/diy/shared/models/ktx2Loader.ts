'use client';

import * as THREE from 'three';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { getDiyPerformanceTier } from '@/features/diy/shared/simulation/devicePerformanceTier';
import { getDiyMeshoptDecoder } from './meshoptDecoder';

/**
 * Shared KTX2/Basis decoder for DIY GLBs.
 * Serves transcoder from /basis (copied from three/examples/jsm/libs/basis).
 * detectSupport runs against a short-lived WebGL context so preloads work
 * before any R3F Canvas mounts.
 */
const BASIS_PATH = '/basis/';

let ktx2Loader: KTX2Loader | null = null;
let supportDetected = false;

function detectSupportOffscreen(loader: KTX2Loader) {
  if (supportDetected || typeof document === 'undefined') return;
  try {
    const canvas = document.createElement('canvas');
    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: false,
      powerPreference: 'low-power',
    });
    loader.detectSupport(renderer);
    renderer.dispose();
    supportDetected = true;
  } catch {
    // Canvas / WebGL unavailable (SSR or headless) — retry from DiyKtx2Support.
  }
}

/**
 * Transcoder workers to spawn.
 *
 * Each worker downloads and compiles basis_transcoder.wasm (527 KB) separately,
 * and that compile lands on the critical path before the first textured model
 * can appear — measured at ~1.8 s for the first asset on a cold load. More
 * workers only help if there are spare cores to run them on; on a 2-core machine
 * they compete with the main thread and make the initial stall worse.
 */
function workerLimit(): number {
  switch (getDiyPerformanceTier()) {
    case 'low':
      return 1;
    case 'medium':
      return 2;
    default:
      return 4;
  }
}

export function getDiyKtx2Loader(): KTX2Loader {
  if (!ktx2Loader) {
    ktx2Loader = new KTX2Loader().setTranscoderPath(BASIS_PATH);
    ktx2Loader.setWorkerLimit(workerLimit());
    detectSupportOffscreen(ktx2Loader);
  }
  return ktx2Loader;
}

/**
 * Pass as useGLTF's 4th arg so KHR_texture_basisu textures decode, and so
 * meshopt geometry decodes on workers instead of the main thread.
 *
 * The meshopt decoder must be installed here rather than left to drei: drei
 * runs this extendLoader *before* applying its own decoders, so anything set
 * here is overwritten unless `useGLTF` is called with `useMeshopt: false` —
 * which `useDiyGltf` does.
 *
 * Typed loosely: drei's GLTFLoader (three-stdlib) vs three's KTX2Loader disagree on types.
 */
export function attachDiyGltfDecoders(loader: {
  setKTX2Loader: (ktx2: unknown) => unknown;
  setMeshoptDecoder: (decoder: unknown) => unknown;
}) {
  loader.setKTX2Loader(getDiyKtx2Loader());
  loader.setMeshoptDecoder(getDiyMeshoptDecoder());
}

let transcoderPrefetched = false;

/**
 * Download the Basis transcoder into THREE.Cache ahead of the first textured
 * model. KTX2Loader only requests it when that model's first texture is
 * parsed, so on a first visit its download (~260 KB) sat on the critical path
 * after the model itself — about 4 s on a slow connection before the road and
 * car in Engine could appear. KTX2Loader's FileLoader reads THREE.Cache first.
 */
export function prefetchKtx2Transcoder() {
  if (transcoderPrefetched || typeof window === 'undefined') return;
  transcoderPrefetched = true;
  THREE.Cache.enabled = true;
  const store = (url: string, read: (res: Response) => Promise<string | ArrayBuffer>) => {
    if (THREE.Cache.get(url)) return;
    void window
      .fetch(url)
      .then((res) => (res.ok ? read(res) : null))
      .then((data) => {
        if (data != null && !THREE.Cache.get(url)) THREE.Cache.add(url, data);
      })
      .catch(() => undefined);
  };
  store(`${BASIS_PATH}basis_transcoder.js`, (res) => res.text());
  store(`${BASIS_PATH}basis_transcoder.wasm`, (res) => res.arrayBuffer());
}

/** Call once inside a Canvas if offscreen detectSupport failed (rare). */
export function ensureKtx2Support(gl: THREE.WebGLRenderer) {
  const loader = getDiyKtx2Loader();
  if (supportDetected) return;
  try {
    loader.detectSupport(gl);
    supportDetected = true;
  } catch {
    /* ignore */
  }
}
