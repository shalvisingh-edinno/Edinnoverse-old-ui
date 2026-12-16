'use client';

import { Grid } from '@react-three/drei';

import { FLOOR_Y } from './constants';
import { DiyContactShadows } from '@/features/diy/shared/simulation/DiyContactShadows';

/** Matches Class 6 AgriTech assembly: green grid floor over a light sky. */
export const AGRITECH_ASSEMBLY_GRID = {
  cellColor: '#1a2e1a',
  sectionColor: '#243824',
} as const;

/** Aerospace / launch-pad assembly: cool blue grid over deep space. */
export const AEROSPACE_ASSEMBLY_GRID = {
  cellColor: '#1e3a5f',
  sectionColor: '#38bdf8',
} as const;

export interface WiringLabStageProps {
  ambientIntensity?: number;
  cellColor?: string;
  sectionColor?: string;
  /**
   * Kept for call-site compatibility. Remote drei HDR presets
   * (`city` → potsdamer_platz from GitHub) are blocked by CORS on production,
   * so lighting is local-only (ambient + directional + hemisphere).
   */
  environmentPreset?: 'city' | 'night' | 'studio' | 'dawn' | 'apartment' | 'warehouse';
  environmentIntensity?: number;
}

/**
 * Shared circuit-assembly stage lighting + floor.
 * Does not fetch remote HDR environments (CORS-safe on school.edinnoverse.com).
 */
export function WiringLabStage({
  ambientIntensity = 1.0,
  cellColor = AGRITECH_ASSEMBLY_GRID.cellColor,
  sectionColor = AGRITECH_ASSEMBLY_GRID.sectionColor,
  environmentPreset = 'city',
  environmentIntensity = 0.4,
}: WiringLabStageProps = {}) {
  const isNight = environmentPreset === 'night';
  const hemiIntensity = Math.max(0.25, environmentIntensity + (isNight ? 0.1 : 0.35));

  return (
    <>
      <ambientLight intensity={ambientIntensity} />
      <hemisphereLight
        args={isNight ? ['#93c5fd', '#0f172a', hemiIntensity] : ['#e2e8f0', '#334155', hemiIntensity]}
      />
      <directionalLight
        position={[6, 10, 5]}
        intensity={isNight ? 1.1 : 1.6}
        castShadow
        shadow-mapSize={[2048, 2048]}
      />
      <directionalLight position={[-5, 6, 3]} intensity={isNight ? 0.35 : 0.6} />
      <Grid
        args={[40, 40]}
        position={[0, FLOOR_Y, 0]}
        cellSize={0.6}
        cellThickness={0.4}
        cellColor={cellColor}
        sectionSize={3}
        sectionThickness={0.8}
        sectionColor={sectionColor}
        fadeDistance={26}
        infiniteGrid
      />
      <DiyContactShadows
        position={[0, FLOOR_Y + 0.01, 0]}
        opacity={0.55}
        scale={22}
        blur={2.5}
      />
    </>
  );
}
