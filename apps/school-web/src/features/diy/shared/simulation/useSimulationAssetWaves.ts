'use client';

import { useEffect } from 'react';

/**
 * Warm critical assets on mount; start the rest wave only after firstWaveReady
 * so low-spec devices are interactive before secondary GLBs decode into VRAM.
 * Optional `release` clears parsed GLTFs when leaving the simulation.
 */
export function useSimulationAssetWaves(
  warmup: () => void,
  preloadRest: () => void,
  firstWaveReady: boolean,
  release?: () => void,
) {
  useEffect(() => {
    warmup();
    return () => {
      release?.();
    };
  }, [warmup, release]);

  useEffect(() => {
    if (!firstWaveReady) return;
    preloadRest();
  }, [firstWaveReady, preloadRest]);
}
