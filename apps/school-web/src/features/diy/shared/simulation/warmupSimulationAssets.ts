'use client';

import * as THREE from 'three';
import {
  ensureProjectModels,
  installModelUrlInterceptor,
  isOptimizedModelUrl,
  optimizedCharacterGlbUrl,
  resolveModelUrl,
} from '@/features/diy/shared/models';
import { hydrateThreeCacheFromStorage, getModelPreloadConcurrency } from '@/features/diy/shared/models/modelAssetCache';
import { releaseDiyGltfUrls } from '@/features/diy/shared/models/installDiyGltfDecoders';
import { prefetchKtx2Transcoder } from '@/features/diy/shared/models/ktx2Loader';
import { useDiyGltf } from '@/features/diy/shared/models/useDiyGltf';
import { primeDiyPerformanceTier } from './devicePerformanceTier';
import {
  preloadEnvironmentModels,
  preloadSkyEnvironmentModels,
  preloadSceneryEnvironmentModels,
} from './environment';

export function preloadGltfUrls(urls: readonly string[]) {
  const list = [...new Set(urls.filter((url) => /\.(glb|gltf)(\?|$)/i.test(url)))];
  const batchSize = getModelPreloadConcurrency();
  list.forEach((url, index) => {
    const delay = Math.floor(index / batchSize) * 90;
    const start = () => {
      // Draco + Meshopt + KTX2 — required for pipeline-optimized lab assets.
      useDiyGltf.preload(url);
    };
    if (delay === 0) start();
    else window.setTimeout(start, delay);
  });
}

/** Parallel byte downloads; low priority so they never crowd out a render's own loads. */
const BYTE_PREFETCH_CONCURRENCY = 4;

/**
 * Download model bytes into the model cache without parsing them.
 *
 * Goes through the patched `fetch`, which stores each response in Cache
 * Storage and hands the bytes to THREE.Cache — where FileLoader looks first —
 * so the later useGLTF / preload of the same URL skips the network entirely.
 * Parsing (the main-thread cost) stays on its usual schedule; only the wait
 * for the network moves earlier.
 */
function prefetchModelBytes(urls: readonly string[]) {
  if (typeof window === 'undefined') return;
  installModelUrlInterceptor();
  const queue = [
    ...new Set(
      urls
        .map((url) => optimizedCharacterGlbUrl(url) ?? url)
        .filter((url) => /\.(glb|gltf|fbx)(\?|$)/i.test(url))
        .map((url) => resolveModelUrl(url)),
    ),
  ].filter((url) => !THREE.Cache.get(url));

  const next = (): Promise<void> => {
    const url = queue.shift();
    if (!url) return Promise.resolve();
    return window
      .fetch(url, { priority: 'low' } as RequestInit)
      .then((res) => (res.ok ? res.arrayBuffer() : undefined))
      .catch(() => undefined)
      .then(next);
  };
  for (let i = 0; i < BYTE_PREFETCH_CONCURRENCY; i++) void next();
}

/**
 * Catalog LMS folders, then preload in two waves:
 * 1. warmup() — critical URLs only (first visible scene)
 * 2. preloadRest() — secondary URLs after the scene is interactive
 *
 * Callers must invoke preloadRest() after firstWaveReady (do not start both at once).
 * Call release() on unmount to free GPU/CPU caches before the next simulation.
 */
export function createSimulationAssetWarmer(options: {
  folder: string;
  /** Extra LMS folders to catalog before preloading (Class 6 files API). */
  extraFolders?: readonly string[];
  warmupUrls: readonly string[];
  restUrls?: readonly string[];
  /** `true` = all env GLBs; `'sky'` = sun+moon only (scenery goes in restUrls). */
  warmupEnvironment?: boolean | 'sky';
  extraWarmup?: () => void;
  extraRest?: () => void;
  /**
   * Models the scene loads that neither wave lists (staggered scenery, people,
   * characters). Their bytes download with the rest at warmup time.
   */
  prefetchUrls?: readonly string[];
}) {
  let warmed = false;
  let restStarted = false;

  function allTrackedUrls() {
    return [...options.warmupUrls, ...(options.restUrls ?? [])];
  }

  function catalog() {
    const folders = [options.folder, ...(options.extraFolders ?? [])].filter(Boolean);
    return Promise.all(folders.map((name) => ensureProjectModels(name))).catch(() => undefined);
  }

  function hydrate(urls: readonly string[]) {
    return hydrateThreeCacheFromStorage(urls, resolveModelUrl).catch(() => undefined);
  }

  function startRest() {
    // Explicit restUrls = only those; otherwise sky-mode dumps all ENV scenery.
    if (options.warmupEnvironment === 'sky' && !(options.restUrls?.length)) {
      preloadSceneryEnvironmentModels();
    }
    if (options.restUrls?.length) preloadGltfUrls(options.restUrls);
    options.extraRest?.();
  }

  function warmup() {
    if (warmed) return;
    warmed = true;

    primeDiyPerformanceTier();

    // Assets already in the optimized tree resolve same-origin without the
    // catalog, so waiting on `ensureProjectModels` before requesting them is
    // pure latency — and labs that borrow from other folders wait on one call
    // per folder (up to six) before the first byte of the first model.
    // Start those now; everything else still needs its CDN URL first.
    const ready = options.warmupUrls.filter(isOptimizedModelUrl);
    const needsCatalog = options.warmupUrls.filter((url) => !isOptimizedModelUrl(url));

    // Download the second wave's bytes now, alongside the first — not after
    // the cover drops. warmup() runs when the lab screen opens, so on a first
    // visit these arrive during story / assembly / blocks instead of leaving
    // the student looking at a half-built scene while they stream in one mount
    // at a time. Parsing still waits for preloadRest(). They start just after
    // the first wave is requested so they never queue ahead of it.
    const later = [...(options.restUrls ?? []), ...(options.prefetchUrls ?? [])];
    const prefetchLater = () => prefetchModelBytes(later.filter(isOptimizedModelUrl));

    // Optimized models carry KTX2 textures; fetch their decoder with them.
    if ([...options.warmupUrls, ...later].some(isOptimizedModelUrl)) prefetchKtx2Transcoder();

    if (ready.length) {
      void hydrate(ready).finally(() => {
        preloadGltfUrls(ready);
        prefetchLater();
      });
    } else {
      prefetchLater();
    }

    void catalog()
      .then(() => hydrate(needsCatalog))
      .finally(() => {
        if (options.warmupEnvironment === true) preloadEnvironmentModels();
        else if (options.warmupEnvironment === 'sky') preloadSkyEnvironmentModels();
        if (needsCatalog.length) preloadGltfUrls(needsCatalog);
        options.extraWarmup?.();
        prefetchModelBytes(later.filter((url) => !isOptimizedModelUrl(url)));
      });
  }

  function preloadRest() {
    if (restStarted) return;
    restStarted = true;
    void catalog()
      .then(() => hydrate(options.restUrls ?? []))
      .finally(() => {
        startRest();
      });
  }

  function release() {
    releaseDiyGltfUrls(allTrackedUrls());
    warmed = false;
    restStarted = false;
  }

  return { warmup, preloadRest, release };
}
