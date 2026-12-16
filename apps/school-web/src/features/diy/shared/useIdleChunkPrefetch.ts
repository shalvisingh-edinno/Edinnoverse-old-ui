'use client';

import { useEffect } from 'react';

type ChunkLoader = (() => Promise<unknown>) | undefined;

/** Let the lab's own first render and GLB warmup go first. */
const PREFETCH_DELAY_MS = 1500;
/** Upper bound on waiting for an idle slot, so busy pages still prefetch. */
const IDLE_TIMEOUT_MS = 4000;

type IdleWindow = Window & {
  requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  cancelIdleCallback?: (id: number) => void;
};

/**
 * Download lab-part chunks (Assemble / Blocks / Simulation) in the background.
 *
 * `next/dynamic` fetches a part's JavaScript only when that part first renders,
 * so clicking Simulation used to start with a network round-trip for the whole
 * 3D scene bundle before a single model could even be requested. Calling the
 * same `import()` early puts the chunk in webpack's module cache; the dynamic
 * component then resolves immediately when the student gets there.
 *
 * One loader at a time, in the order given, during idle time.
 */
export function useIdleChunkPrefetch(loaders: readonly ChunkLoader[]) {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const w = window as IdleWindow;
    const queue = loaders.filter((l): l is () => Promise<unknown> => typeof l === 'function');
    if (!queue.length) return;

    let cancelled = false;
    let timer: number | undefined;
    let idleId: number | undefined;

    const scheduleNext = () => {
      if (cancelled) return;
      const next = queue.shift();
      if (!next) return;
      const run = () => {
        if (cancelled) return;
        // A failed prefetch is harmless: dynamic() retries on real render.
        next().catch(() => undefined).finally(scheduleNext);
      };
      if (w.requestIdleCallback) idleId = w.requestIdleCallback(run, { timeout: IDLE_TIMEOUT_MS });
      else timer = window.setTimeout(run, 200);
    };

    timer = window.setTimeout(scheduleNext, PREFETCH_DELAY_MS);

    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
      if (idleId !== undefined) w.cancelIdleCallback?.(idleId);
    };
    // Loaders are module-level `import()` thunks — stable for the screen's life.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
