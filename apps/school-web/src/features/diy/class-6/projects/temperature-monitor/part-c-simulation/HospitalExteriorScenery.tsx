'use client';

import { Suspense, useMemo } from 'react';
import * as THREE from 'three';
import { useDiyGltf } from '@/features/diy/shared/models';

const DOCTOR_URL = '/models/temperature-monitor/doctor_in_a_white_coat.glb';
const NURSE_BLUE_URL = '/models/temperature-monitor/nurse_in_light_blue_scrubs.glb';
const NURSE_URL = '/models/temperature-monitor/nurse.glb';
const MALL_URL = '/models/temperature-monitor/shopping_mall.glb';
const SHOP_URL = '/models/temperature-monitor/dagashiya_shop.glb';

const FLOOR_Y = 0.02;

/**
 * Props around the hospital — mall & snack shop sit farther out on the lawn;
 * doctor stays near the entrance plaza.
 */
const EXTERIOR_PROPS = [
  {
    key: 'mall',
    url: MALL_URL,
    targetHeight: 5.8,
    maxLongest: 11,
    position: [15.8, FLOOR_Y, 1.6] as [number, number, number],
    rotationY: -Math.PI / 2,
  },
  {
    key: 'shop',
    url: SHOP_URL,
    targetHeight: 3.4,
    maxLongest: 5.5,
    position: [-13.2, FLOOR_Y, -3.3] as [number, number, number],
    rotationY: Math.PI / 2,
  },
  {
    key: 'doctor',
    url: DOCTOR_URL,
    targetHeight: 1.08,
    maxLongest: 0.9,
    position: [4.3, FLOOR_Y, 2.7] as [number, number, number],
    rotationY: 2.35,
  },
  {
    key: 'nurse-1',
    url: NURSE_BLUE_URL,
    targetHeight: 1.0,
    maxLongest: 0.85,
    position: [2.2, FLOOR_Y, -2.7] as [number, number, number],
    rotationY: 1.6,
  },
  {
    key: 'nurse-2',
    url: NURSE_URL,
    targetHeight: 1.0,
    maxLongest: 0.85,
    position: [-2.2, FLOOR_Y, -4.0] as [number, number, number],
    rotationY: -1.6,
  },
  {
    key: 'doctor-2',
    url: DOCTOR_URL,
    targetHeight: 1.02,
    maxLongest: 0.85,
    position: [0.8, FLOOR_Y, -0.9] as [number, number, number],
    rotationY: 0.6,
  },
  {
    key: 'nurse-3',
    url: NURSE_URL,
    targetHeight: 0.98,
    maxLongest: 0.85,
    position: [1.5, FLOOR_Y, 0.2] as [number, number, number],
    rotationY: 2.9,
  },
  {
    key: 'nurse-4',
    url: NURSE_BLUE_URL,
    targetHeight: 0.98,
    maxLongest: 0.85,
    position: [-1.5, FLOOR_Y, -2.0] as [number, number, number],
    rotationY: -2.9,
  },
  {
    key: 'nurse-5',
    url: NURSE_URL,
    targetHeight: 0.98,
    maxLongest: 0.85,
    position: [2.0, FLOOR_Y, -4.2] as [number, number, number],
    rotationY: 1.9,
  },
  {
    key: 'nurse-6',
    url: NURSE_BLUE_URL,
    targetHeight: 1.0,
    maxLongest: 0.85,
    // Entrance-side nurse on the right
    position: [1.0, FLOOR_Y, -1.8] as [number, number, number],
    rotationY: 2.7,
  },
  {
    key: 'nurse-7',
    url: NURSE_URL,
    targetHeight: 0.98,
    maxLongest: 0.85,
    // Entrance-side nurse on the left (avoid ambulance column at x≈-9.85)
    position: [-3.2, FLOOR_Y, -1.2] as [number, number, number],
    rotationY: -0.2,
  },
  {
    key: 'doctor-3',
    url: DOCTOR_URL,
    targetHeight: 1.08,
    maxLongest: 0.9,
    // Another doctor near the shop side
    position: [-5.0, FLOOR_Y, 1.0] as [number, number, number],
    rotationY: 1.1,
  },
  {
    key: 'nurse-shop-1',
    url: NURSE_BLUE_URL,
    targetHeight: 1.0,
    maxLongest: 0.85,
    // Near dagashiya shop (left side)
    position: [-12.2, FLOOR_Y, -4.3] as [number, number, number],
    rotationY: 2.6,
  },
  {
    key: 'nurse-shop-2',
    url: NURSE_URL,
    targetHeight: 0.98,
    maxLongest: 0.85,
    position: [-11.0, FLOOR_Y, -2.6] as [number, number, number],
    rotationY: -2.4,
  },
  {
    key: 'nurse-mall-1',
    url: NURSE_URL,
    targetHeight: 0.98,
    maxLongest: 0.85,
    // Near shopping mall (right side)
    position: [14.3, FLOOR_Y, 2.9] as [number, number, number],
    rotationY: -1.9,
  },
  {
    key: 'nurse-mall-2',
    url: NURSE_BLUE_URL,
    targetHeight: 0.98,
    maxLongest: 0.85,
    position: [16.7, FLOOR_Y, 0.9] as [number, number, number],
    rotationY: -0.5,
  },
] as const;

export function preloadHospitalExteriorScenery() {
  [DOCTOR_URL, NURSE_URL, NURSE_BLUE_URL, MALL_URL, SHOP_URL].forEach((url) =>
    useDiyGltf.preload(url),
  );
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

/** Buildings + doctor placed around the hospital plaza (exterior view only). */
export function HospitalExteriorScenery({ people = true }: { people?: boolean }) {
  const props = people
    ? EXTERIOR_PROPS
    : EXTERIOR_PROPS.filter((prop) => prop.key === 'shop' || prop.key === 'mall');
  return (
    <Suspense fallback={null}>
      <group>
        {props.map((prop) => (
          <FittedProp
            key={prop.key}
            url={prop.url}
            targetHeight={prop.targetHeight}
            maxLongest={prop.maxLongest}
            position={prop.position}
            rotationY={prop.rotationY}
          />
        ))}
      </group>
    </Suspense>
  );
}
