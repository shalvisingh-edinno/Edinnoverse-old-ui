'use client';

import { Line } from '@react-three/drei';
import * as THREE from 'three';
import type { Vec3 } from './types';

/**
 * Connection wire between a component terminal and an Arduino pin.
 * Long spans arc higher (Class 7 Smart Infra rule) so cables clear the
 * board body instead of cutting through it.
 */
export function WiringWire({
  from,
  to,
  color,
  sag,
}: {
  from: Vec3 | null | undefined;
  to: Vec3 | null | undefined;
  color: string;
  /** Optional fixed arc height; otherwise scales with span length. */
  sag?: number;
}) {
  if (
    !from ||
    !to ||
    from.length < 3 ||
    to.length < 3 ||
    !from.every((value) => Number.isFinite(value)) ||
    !to.every((value) => Number.isFinite(value))
  ) {
    return null;
  }

  const dx = to[0] - from[0];
  const dz = to[2] - from[2];
  const horizontal = Math.hypot(dx, dz);
  // Cross-board wires need a tall arc so they never intersect the Arduino mesh.
  const arc = sag ?? Math.min(0.9 + horizontal * 0.38, 3.4);

  const midX = (from[0] + to[0]) / 2;
  const midZ = (from[2] + to[2]) / 2;
  // Bow the midpoint slightly outward from the board center so paths prefer
  // clearing the PCB edges instead of diving through the middle.
  const radial = Math.hypot(midX, midZ) || 1;
  const outward = Math.min(0.55, horizontal * 0.12);
  const mid: Vec3 = [
    midX + (midX / radial) * outward,
    Math.max(from[1], to[1]) + arc,
    midZ + (midZ / radial) * outward,
  ];

  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(...from),
    new THREE.Vector3(...mid),
    new THREE.Vector3(...to),
  );

  return (
    <Line
      points={curve.getPoints(48)}
      color={color}
      lineWidth={3}
      depthTest
      renderOrder={1}
    />
  );
}
