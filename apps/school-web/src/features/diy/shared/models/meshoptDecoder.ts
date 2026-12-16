'use client';

import { MeshoptDecoder } from 'meshopt-decoder/decoder';
import { getDiyPerformanceTier } from '@/features/diy/shared/simulation/devicePerformanceTier';

/**
 * Meshopt decoder for DIY GLBs — the worker-backed build.
 *
 * `optimize-glb-v2.mjs` compresses every non-skinned asset with
 * `--compress meshopt`, so EXT_meshopt_compression is on the critical path for
 * ~15 models in a typical lab. How that geometry decodes is decided by which
 * decoder object is handed to GLTFLoader:
 *
 *   decodeGltfBufferAsync present → worker pool, main thread stays free
 *   absent                        → decodeGltfBuffer, synchronous, main thread
 *
 * The decoder drei installs by default (three-stdlib) exposes only the
 * synchronous call, so GLTFLoader takes the blocking branch once per buffer
 * view — the frozen, unresponsive page while models load. `meshoptimizer@1`
 * ships the async API, so passing it here moves that work off the main thread.
 *
 * Aliased in package.json (`meshopt-decoder`) so the optimizer scripts keep
 * their pinned `meshoptimizer@0.18.1` encoder and asset output does not move.
 */

let workersStarted = false;

/**
 * Decode workers to spawn.
 *
 * Each is an inline blob worker with its own copy of the wasm, so they cost
 * memory rather than a download. Matched to the KTX2 transcoder's tiering: on a
 * 2-core classroom machine extra workers only compete with the main thread.
 */
function decodeWorkerCount(): number {
  switch (getDiyPerformanceTier()) {
    case 'low':
      return 1;
    case 'medium':
      return 2;
    default:
      return 4;
  }
}

/**
 * The shared decoder, with its worker pool started on first use.
 *
 * Safe to call repeatedly — `useWorkers` runs once. If worker creation is
 * blocked (older browser, strict CSP) the decoder still works; GLTFLoader just
 * falls back to the synchronous path rather than failing to load.
 */
export function getDiyMeshoptDecoder() {
  if (!workersStarted && typeof window !== 'undefined') {
    workersStarted = true;
    try {
      // Not a React hook — meshoptimizer's worker-pool setup, which the
      // rules-of-hooks lint rule matches on the `use` prefix alone.
      // eslint-disable-next-line react-hooks/rules-of-hooks
      MeshoptDecoder.useWorkers(decodeWorkerCount());
    } catch {
      /* no workers — decode stays on the main thread, same as before */
    }
  }
  return MeshoptDecoder;
}

/** True when geometry decode is actually off the main thread. Used by diagnostics. */
export function meshoptDecodesOffMainThread(): boolean {
  return typeof (MeshoptDecoder as { decodeGltfBufferAsync?: unknown }).decodeGltfBufferAsync === 'function';
}
