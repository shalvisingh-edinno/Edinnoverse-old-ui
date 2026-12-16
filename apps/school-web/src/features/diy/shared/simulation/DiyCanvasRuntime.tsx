'use client';

import { AdaptiveDpr, AdaptiveEvents, PerformanceMonitor } from '@react-three/drei';
import { DiyKtx2Support } from '@/features/diy/shared/models/useDiyGltf';
import { DiyShaderWarmup } from './DiyShaderWarmup';
import { DiyShadowThrottle } from './DiyShadowThrottle';
import { DiyPerfProbe, isDiyPerfProbeEnabled } from './DiyPerfProbe';

/**
 * Everything every DIY canvas needs, regardless of which wrapper mounted it:
 * KTX2 decoding, shader/texture warm-up behind the loading cover, per-frame
 * material budgeting, and resolution that backs off when the GPU falls behind.
 */
export function DiyCanvasRuntime() {
  return (
    <>
      <DiyKtx2Support />
      <DiyShaderWarmup />
      <DiyShadowThrottle />
      {isDiyPerfProbeEnabled() ? <DiyPerfProbe /> : null}
      {/* Sustained low FPS → lower render resolution; recovers when it stabilises. */}
      <PerformanceMonitor flipflops={3} onFallback={() => undefined}>
        <AdaptiveDpr />
      </PerformanceMonitor>
      <AdaptiveEvents />
    </>
  );
}

/** Allows AdaptiveDpr to trade resolution for a responsive frame rate. */
export const DIY_CANVAS_PERFORMANCE = { min: 0.6, max: 1 } as const;
