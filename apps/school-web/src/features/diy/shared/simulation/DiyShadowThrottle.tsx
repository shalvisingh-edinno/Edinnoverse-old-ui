'use client';

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { getDiyPerformanceTier } from './devicePerformanceTier';

/**
 * Re-render shadow maps every few frames instead of every frame.
 *
 * With `shadowMap.autoUpdate` left at its default, three re-renders the whole
 * scene from each shadow-casting light's point of view on every single frame.
 * That is a second (depth-only, but full) pass over every mesh, every frame,
 * for the life of the session — and a DIY street scene is almost entirely
 * static: buildings, road, trees, poles and shops never move. Only the cars,
 * the walking characters and the water do, and their shadows updating at 15–30
 * Hz instead of 60 Hz is not something a student can see.
 *
 * Shadows still update, just on an interval: `autoUpdate` goes off and
 * `needsUpdate` is raised every Nth frame, which three clears after it redraws
 * the maps. Nothing here changes what a shadow looks like, only how often it is
 * recomputed — so it is safe on every tier rather than being another
 * device-tier branch that the slowest machines fall on the wrong side of.
 */

/** Frames between shadow-map refreshes. */
function refreshInterval(): number {
  switch (getDiyPerformanceTier()) {
    case 'low':
      return 4;
    case 'medium':
      return 3;
    default:
      return 2;
  }
}

export function DiyShadowThrottle() {
  const gl = useThree((s) => s.gl);
  const frame = useRef(0);
  const interval = useRef(2);

  useEffect(() => {
    if (!gl.shadowMap.enabled) return undefined;
    interval.current = refreshInterval();
    const previous = gl.shadowMap.autoUpdate;
    gl.shadowMap.autoUpdate = false;
    // Draw them once up front so the first visible frame is not shadowless.
    gl.shadowMap.needsUpdate = true;
    return () => {
      gl.shadowMap.autoUpdate = previous;
      gl.shadowMap.needsUpdate = true;
    };
  }, [gl]);

  useFrame(() => {
    if (!gl.shadowMap.enabled || gl.shadowMap.autoUpdate) return;
    frame.current += 1;
    if (frame.current % interval.current === 0) {
      gl.shadowMap.needsUpdate = true;
    }
  });

  return null;
}
