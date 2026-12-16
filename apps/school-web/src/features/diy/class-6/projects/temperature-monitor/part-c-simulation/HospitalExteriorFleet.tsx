'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { useDiyGltf } from '@/features/diy/shared/models';

const AMBULANCE_URL = '/models/temperature-monitor/ambulance.glb';
const POLICE_CAR_URL = '/models/temperature-monitor/police_car.glb';
const FLOOR_Y = 0.02;
/**
 * Left-side column — same X, stepped along Z so each ambulance sits
 * directly behind the one in front (nose-to-tail toward the hospital).
 */
const FLEET_COLUMN_X = -9.85;
const FLEET_START_Z = 4.35;
const FLEET_Z_STEP = 3.12;
const FLEET_ROT_Y = Math.PI / 2;

const AMBULANCE_SPOTS: [number, number, number][] = Array.from({ length: 7 }, (_, i) => [
  FLEET_COLUMN_X,
  FLOOR_Y,
  FLEET_START_Z - i * FLEET_Z_STEP,
]);

const POLICE_CAR_POS: [number, number, number] = [FLEET_COLUMN_X, FLOOR_Y, FLEET_START_Z + 1.05];

const AMBULANCE_H = 1.85;
const AMBULANCE_MAX = 3.05;

const POLICE_CAR_H = 1.45;
const POLICE_CAR_MAX = 2.35;

export function preloadHospitalExteriorFleet() {
  [AMBULANCE_URL, POLICE_CAR_URL].forEach((url) => useDiyGltf.preload(url));
}

function prepareClone(
  source: THREE.Object3D,
  targetHeight: number,
  maxLongest = 0,
) {
  const clone = source.clone(true);
  clone.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
  });
  const box = new THREE.Box3().setFromObject(clone);
  const size = box.getSize(new THREE.Vector3());
  let scale = targetHeight / Math.max(size.y, 0.01);
  if (maxLongest > 0) {
    const longest = Math.max(size.x, size.z) * scale;
    if (longest > maxLongest) scale *= maxLongest / longest;
  }
  clone.scale.setScalar(scale);
  const b2 = new THREE.Box3().setFromObject(clone);
  clone.position.x -= (b2.max.x + b2.min.x) / 2;
  clone.position.z -= (b2.max.z + b2.min.z) / 2;
  clone.position.y -= b2.min.y;
  return clone;
}

function FittedProp({
  url,
  targetHeight,
  position,
  rotationY = 0,
  maxLongest = 0,
}: {
  url: string;
  targetHeight: number;
  position: [number, number, number];
  rotationY?: number;
  maxLongest?: number;
}) {
  const { scene } = useDiyGltf(url);
  const obj = useMemo(
    () => prepareClone(scene, targetHeight, maxLongest),
    [scene, targetHeight, maxLongest],
  );
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={obj} />
    </group>
  );
}

/** Ambulances + police parked on the front plaza (exterior view only). */
export function HospitalExteriorFleet() {
  return (
    <group>
      {AMBULANCE_SPOTS.map((position, i) => (
        <FittedProp
          key={`ambulance-${i}`}
          url={AMBULANCE_URL}
          targetHeight={AMBULANCE_H}
          maxLongest={AMBULANCE_MAX}
          position={position}
          rotationY={FLEET_ROT_Y}
        />
      ))}

      <FittedProp
        url={POLICE_CAR_URL}
        targetHeight={POLICE_CAR_H}
        maxLongest={POLICE_CAR_MAX}
        position={POLICE_CAR_POS}
        rotationY={FLEET_ROT_Y}
      />
    </group>
  );
}
