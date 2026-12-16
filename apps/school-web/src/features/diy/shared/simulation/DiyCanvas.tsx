'use client';

import type { ComponentProps, ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import {
  DIY_CANVAS_PERFORMANCE,
  DiyCanvasRuntime,
} from '@/features/diy/shared/simulation/DiyCanvasRuntime';
import {
  getDiyShadowsEnabled,
  resolveDiyCanvasDpr,
} from '@/features/diy/shared/simulation/devicePerformanceTier';

export type DiyCanvasProps = ComponentProps<typeof Canvas> & {
  children?: ReactNode;
};

/**
 * Drop-in Canvas for DIY sims: clamps DPR/shadows to the device tier and
 * installs the shared runtime. Simulation logic and scene contents are
 * unchanged.
 */
export function DiyCanvas({
  children,
  dpr: dprProp,
  shadows: shadowsProp,
  performance: performanceProp,
  ...props
}: DiyCanvasProps) {
  const dpr = resolveDiyCanvasDpr(dprProp as number | [number, number] | undefined);
  const shadows = shadowsProp === true ? getDiyShadowsEnabled() : shadowsProp;

  return (
    <Canvas
      {...props}
      dpr={dpr}
      shadows={shadows}
      performance={performanceProp ?? DIY_CANVAS_PERFORMANCE}
    >
      <DiyCanvasRuntime />
      {children}
    </Canvas>
  );
}
