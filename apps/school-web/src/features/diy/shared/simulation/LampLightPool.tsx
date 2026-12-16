'use client';

import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';

export type LampSlot = {
  /** World position of the lamp head. */
  position: readonly [number, number, number];
};

type SpotConfig = {
  intensity: number;
  color: string;
  distance: number;
  decay: number;
  angle: number;
  penumbra: number;
  /**
   * World point the cones aim at. Defaults to the origin, which is what a
   * three.js SpotLight targets unless given one — an `<object3D>` nested in a
   * `<spotLight>` is only a child, not its target — so pooled lamps match the
   * per-pole spotlights they replace.
   */
  target?: readonly [number, number, number];
};

type PointConfig = {
  intensity: number;
  color: string;
  distance: number;
  decay: number;
  /** Offset from the lamp head. */
  offset?: readonly [number, number, number];
};

const REFRESH_S = 0.35;
const DEFAULT_TARGET = [0, 0, 0] as const;
const DEFAULT_OFFSET = [0, 0, 0] as const;

/**
 * A fixed pool of lamp lights, moved onto the lit lamps nearest the camera.
 *
 * A light per lamp keeps the light count constant (so Day/Night does not
 * recompile every shader), but every lit pixel then loops over all of them —
 * measured on an Iris Xe laptop, 18 highway poles × (spot + point) held the
 * engine simulation at ~25 fps and made each shader slow to compile. Lamp
 * light only reaches ~20–26 m, so poles far from the camera contributed next to
 * nothing on screen. The pool keeps the count constant *and* small; lamp heads
 * still glow on every pole through their emissive material.
 */
export function LampLightPool({
  slots,
  lit,
  poolSize = 4,
  spot,
  point,
}: {
  slots: readonly LampSlot[];
  lit: boolean;
  poolSize?: number;
  spot?: SpotConfig;
  point?: PointConfig;
}) {
  const size = Math.min(poolSize, slots.length);
  const spots = useRef<Array<THREE.SpotLight | null>>([]);
  const targets = useRef<Array<THREE.Object3D | null>>([]);
  const points = useRef<Array<THREE.PointLight | null>>([]);
  const nextRefresh = useRef(0);

  // Reassign on the next frame whenever the lamps switch.
  useEffect(() => {
    nextRefresh.current = 0;
  }, [lit, slots]);

  // A spotlight aims at its `target`, which must be an object the renderer
  // updates — so each pool spot gets its own target node from the JSX below.
  useEffect(() => {
    for (let i = 0; i < size; i++) {
      const light = spots.current[i];
      const target = targets.current[i];
      if (light && target) light.target = target;
    }
  }, [size]);

  useFrame(({ camera, clock }) => {
    const now = clock.getElapsedTime();
    if (now < nextRefresh.current) return;
    nextRefresh.current = now + REFRESH_S;

    const nearest = lit
      ? slots
          .map((slot) => {
            const [x, y, z] = slot.position;
            const dx = x - camera.position.x;
            const dy = y - camera.position.y;
            const dz = z - camera.position.z;
            return { slot, d: dx * dx + dy * dy + dz * dz };
          })
          .sort((a, b) => a.d - b.d)
          .slice(0, size)
      : [];

    const aimAt = spot?.target ?? DEFAULT_TARGET;
    const offset = point?.offset ?? DEFAULT_OFFSET;
    for (let i = 0; i < size; i++) {
      const slot = nearest[i]?.slot;
      const s = spots.current[i];
      const target = targets.current[i];
      const p = points.current[i];
      if (!slot) {
        if (s) s.intensity = 0;
        if (p) p.intensity = 0;
        continue;
      }
      const [x, y, z] = slot.position;
      if (s && spot) {
        s.position.set(x, y, z);
        s.intensity = spot.intensity;
        if (target) {
          target.position.set(aimAt[0], aimAt[1], aimAt[2]);
          target.updateMatrixWorld();
        }
      }
      if (p && point) {
        p.position.set(x + offset[0], y + offset[1], z + offset[2]);
        p.intensity = point.intensity;
      }
    }
  });

  return (
    <group name="lamp-light-pool">
      {Array.from({ length: size }, (_, i) => (
        <group key={i}>
          {spot ? (
            <>
              <spotLight
                ref={(node) => {
                  spots.current[i] = node;
                }}
                intensity={0}
                color={spot.color}
                distance={spot.distance}
                decay={spot.decay}
                angle={spot.angle}
                penumbra={spot.penumbra}
                castShadow={false}
              />
              <object3D
                ref={(node) => {
                  targets.current[i] = node;
                }}
              />
            </>
          ) : null}
          {point ? (
            <pointLight
              ref={(node) => {
                points.current[i] = node;
              }}
              intensity={0}
              color={point.color}
              distance={point.distance}
              decay={point.decay}
            />
          ) : null}
        </group>
      ))}
    </group>
  );
}
