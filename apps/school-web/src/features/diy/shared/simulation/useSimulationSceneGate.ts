'use client';

import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { useProgress } from '@react-three/drei';
import { useDiyShaderCompilePending } from './shaderWarmupStore';

/**
 * Keep the % cover up until the scene has mounted and every GLB currently in
 * drei's LoadingManager has finished (warmup + rest). A hung CDN item can
 * leave the manager active forever — time that out after the essential waves
 * are on screen.
 *
 * Once dismissed, the cover stays dismissed: late asset fetches (e.g. a walk
 * clip or waste prop that mounts mid-sim) must not reopen the percentage overlay.
 * Keep the % cover up until the first interactive wave is on screen.
 * Background (rest) assets may keep LoadingManager busy — do not block the
 * cover on that. `assetsReady` still tracks full idle for optional UI.
 */
export function useSimulationSceneGate(options?: {
  firstWaveTimeoutMs?: number;
  allAssetsTimeoutMs?: number;
  /** Absolute deadline, from mount, after which the cover comes off regardless. */
  hardRevealMs?: number;
}) {
  const timeoutMs = options?.firstWaveTimeoutMs ?? 20000;
  const allAssetsTimeoutMs = options?.allAssetsTimeoutMs ?? 12000;
  const hardRevealMs = options?.hardRevealMs ?? Math.max(30000, timeoutMs + 12000);
  const { active, progress, loaded, total } = useProgress();
  const [sceneReady, setSceneReady] = useState(false);
  const [firstWaveReady, setFirstWaveReady] = useState(false);
  const [sawLoad, setSawLoad] = useState(false);
  const [idleSettled, setIdleSettled] = useState(false);
  const [framesSettled, setFramesSettled] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const compilePending = useDiyShaderCompilePending();

  const markSceneReady = useCallback(() => setSceneReady(true), []);
  const markFirstWaveReady = useCallback(() => setFirstWaveReady(true), []);

  useEffect(() => {
    if (active || loaded > 0 || total > 0) setSawLoad(true);
  }, [active, loaded, total]);

  useEffect(() => {
    if (!sceneReady || firstWaveReady) return;
    const id = window.setTimeout(() => setFirstWaveReady(true), timeoutMs);
    return () => window.clearTimeout(id);
  }, [sceneReady, firstWaveReady, timeoutMs]);

  const managerIdle =
    sawLoad &&
    !active &&
    (progress >= 100 ||
      (total > 0 && loaded >= total) ||
      (total === 0 && loaded === 0));

  useEffect(() => {
    // Latch: after the first settle, ignore later LoadingManager activity.
    if (idleSettled) return;
    if (!sceneReady || !firstWaveReady) return;

    if (!sawLoad) {
      const id = window.setTimeout(() => setIdleSettled(true), 2500);
      return () => window.clearTimeout(id);
    }
    if (!managerIdle) return;

    const id = window.setTimeout(() => setIdleSettled(true), 450);
    return () => window.clearTimeout(id);
  }, [sceneReady, firstWaveReady, sawLoad, managerIdle, idleSettled]);

  useEffect(() => {
    if (!sceneReady || !firstWaveReady || idleSettled) return;
    const id = window.setTimeout(() => setIdleSettled(true), allAssetsTimeoutMs);
    return () => window.clearTimeout(id);
  }, [sceneReady, firstWaveReady, idleSettled, allAssetsTimeoutMs]);

  // Reveal only once the first wave's shaders have finished linking. Two frames
  // after ready gives DiyShaderWarmup a render tick to see the new meshes and
  // start its async compile; that compile then holds the cover (capped inside
  // the warm-up). Latched — the cover never comes back for later waves.
  const waveReady = sceneReady && firstWaveReady;
  useEffect(() => {
    if (!waveReady || framesSettled) return;
    let inner = 0;
    const outer = window.requestAnimationFrame(() => {
      inner = window.requestAnimationFrame(() => setFramesSettled(true));
    });
    return () => {
      window.cancelAnimationFrame(outer);
      window.cancelAnimationFrame(inner);
    };
  }, [waveReady, framesSettled]);

  useEffect(() => {
    if (!revealed && waveReady && framesSettled && !compilePending) setRevealed(true);
  }, [revealed, waveReady, framesSettled, compilePending]);

  /**
   * Watchdog: take the cover off no matter what.
   *
   * Every other path to `revealed` runs through `sceneReady`, and that is
   * signalled by `SceneReadySignal` from *inside* the scene's Suspense tree —
   * as is `onFirstWave`. So when a first-wave model never resolves (a 404 that
   * never throws to an error boundary, a stalled CDN response, a decoder that
   * never settles), `sceneReady` never fires, the `firstWaveTimeoutMs` timer
   * that depends on it never even starts, and the student is left looking at a
   * cover stuck at 100% for as long as they are willing to wait.
   *
   * This timer starts at mount and depends on nothing inside the scene, so a
   * stuck asset costs a partly-built scene instead of a hung page.
   */
  useEffect(() => {
    if (revealed) return;
    const id = window.setTimeout(() => setRevealed(true), hardRevealMs);
    return () => window.clearTimeout(id);
  }, [revealed, hardRevealMs]);

  return {
    sceneReady,
    firstWaveReady,
    assetsReady: idleSettled,
    markSceneReady,
    markFirstWaveReady,
    /**
     * Hide cover once the first interactive wave can render without a compile
     * stall — do not wait for rest assets.
     */
    coverVisible: !revealed,
  };
}

/** Place inside a resolved Suspense tree to mark that wave loaded. */
export function SceneReadySignal({ onReady }: { onReady: () => void }) {
  useLayoutEffect(() => {
    onReady();
  }, [onReady]);
  return null;
}
