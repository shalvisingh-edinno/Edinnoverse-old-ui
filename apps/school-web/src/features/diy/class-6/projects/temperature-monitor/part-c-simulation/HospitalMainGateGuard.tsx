'use client';

import { GuardWalker } from '../../motion-detection-light/part-c-simulation/MotionCorridorActors';

/**
 * Main gate guard (exterior only).
 * Reuses the same Mixamo walking guard animation as the motion-detection-light project.
 */
export function HospitalMainGateGuard() {
  return (
    <group scale={[0.75, 0.75, 0.75]}>
      <GuardWalker
        walking
        loop
        timeScale={0.9}
        // Keep the guard on the ground slab used in this temperature-monitor scene.
        floorY={0.02}
        // Main gate area sits near the hospital front facade (around z ≈ -1).
        centerX={0.0}
        // Start outside the gate and stop before entering the facade wall.
        startZ={4.2}
        endZ={-0.7}
      />
    </group>
  );
}

