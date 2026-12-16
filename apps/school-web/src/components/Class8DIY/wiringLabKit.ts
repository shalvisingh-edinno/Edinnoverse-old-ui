'use client';

import type { Vec3 } from '@/features/diy/shared/assembly';

/** Four-quadrant placement around the Arduino (Class 6/7 style). */
export function quadrantPositions(boardBox: {
  min: { x: number; z: number };
  max: { x: number; z: number };
}, floorY: number) {
  const frontZ = boardBox.max.z + 1.8;
  const backZ = boardBox.min.z - 1.8;
  const rightX = boardBox.max.x + 2.3;
  const leftX = boardBox.min.x - 2.3;
  return {
    frontRight: [rightX, floorY, frontZ] as Vec3,
    backRight: [rightX, floorY, backZ] as Vec3,
    frontLeft: [leftX, floorY, frontZ] as Vec3,
    backLeft: [leftX, floorY, backZ] as Vec3,
  };
}

export function ledLegTerminals(
  ledPos: Vec3,
  floorY: number,
  anodeId = 'led-anode',
  cathodeId = 'led-cathode',
): Record<string, Vec3> {
  return {
    [anodeId]: [ledPos[0] - 0.14, floorY + 0.45, ledPos[2]],
    [cathodeId]: [ledPos[0] + 0.14, floorY + 0.45, ledPos[2]],
  };
}

/**
 * Terminal positions for module LEDs (yellow/green GLBs) whose dome is scaled
 * to `size` and pins extend below.  Pin X offsets and Y centres were measured
 * from the actual GLBs at size=0.85 after rotation & body-centred scaling.
 */
export function moduleLedPinTerminals(
  ledPos: Vec3,
  floorY: number,
  anodeId: string,
  cathodeId: string,
): Record<string, Vec3> {
  return {
    [anodeId]: [ledPos[0] + 0.15, floorY - 1.4, ledPos[2]],
    [cathodeId]: [ledPos[0] - 0.15, floorY - 1.3, ledPos[2]],
  };
}

export const LED_LABEL_OFFSETS: Record<string, Vec3> = {
  'led-anode': [-0.55, 0.95, 0],
  'led-cathode': [0.55, 0.95, 0],
};

export const BUZZ_LABEL_OFFSETS: Record<string, Vec3> = {
  'buzz-pos': [0.85, 1.0, -0.25],
  'buzz-neg': [0.85, 0.6, 0.25],
};
