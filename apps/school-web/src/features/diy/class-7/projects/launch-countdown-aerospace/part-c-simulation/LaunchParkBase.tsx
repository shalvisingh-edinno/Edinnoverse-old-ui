'use client';

/**
 * Launch complex placement for Aircraft Launch Countdown.
 * Ground is NASA/ISRO-style coastal dust + concrete + tarmac (not park grass).
 */
import { useEffect } from 'react';
import { useFittedGltf } from '@/features/diy/shared/simulation/environment/gltfFit';
import { LAUNCH_MODELS } from './launchModels';

export const PARK_FLOOR_Y = 0;
/** Control booth sits on the facility floor — no elevated rooftop gap. */
export const CONTROL_ROOM_Y = PARK_FLOOR_Y;
export const PAD_Z = -26;

export type FacilityPlacement = {
  roomY: number;
  roomZ: number;
  roomX: number;
  /** Yaw of the control-room booth (radians). */
  roomRotY: number;
  padZ: number;
  padY: number;
  facilityHeight: number;
};

/**
 * Control room centered on plaza, facing camera (organized room view).
 */
export const DEFAULT_FACILITY_PLACEMENT: FacilityPlacement = {
  roomY: CONTROL_ROOM_Y,
  roomX: 0,
  roomZ: 4,
  roomRotY: 0,
  padZ: PAD_Z,
  padY: 0.2,
  facilityHeight: 20,
};

export function LaunchParkBase({
  night: _night,
  onPlacement,
}: {
  night: boolean;
  onPlacement?: (placement: FacilityPlacement) => void;
}) {
  useEffect(() => {
    onPlacement?.(DEFAULT_FACILITY_PLACEMENT);
  }, [onPlacement]);

  return <group name="launch-park-base" />;
}

export function RocketStandProp({
  position,
  size = 3.4,
}: {
  position: [number, number, number];
  size?: number;
}) {
  const model = useFittedGltf(LAUNCH_MODELS.rocketStand, size, {
    castShadow: true,
    receiveShadow: true,
  });
  return (
    <group position={position}>
      <primitive object={model} />
    </group>
  );
}
