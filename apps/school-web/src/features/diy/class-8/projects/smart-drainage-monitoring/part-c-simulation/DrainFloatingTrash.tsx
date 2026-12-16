'use client';

import { useMemo, useRef, type MutableRefObject } from 'react';

import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { DRAIN_MODELS } from './drainAssets';
import { NALA_LENGTH, NALA_WIDTH } from './drainRuntime';
import { useDiyGltf } from '@/features/diy/shared/models';

type TrashSpot = {
  url: string;
  x: number;
  z0: number;
  yaw: number;
  roll: number;
  pitch: number;
  size: number;
  bobPhase: number;
  driftSpeed: number;
};

type MaplePatch = {
  x: number;
  z0: number;
  yaw: number;
  size: number;
  bobPhase: number;
  driftSpeed: number;
  spin: number;
};

/** Mostly drink bottles / cans. */
const DRINK_URLS = [
  DRAIN_MODELS.redbull,
  DRAIN_MODELS.plasticWaterBottle,
  DRAIN_MODELS.plasticBottle,
  DRAIN_MODELS.whiskeyBottle,
  DRAIN_MODELS.redbull,
  DRAIN_MODELS.plasticWaterBottle,
] as const;

/** Extra plastic bottles that sit clearly on the water surface. */
const SURFACE_BOTTLE_URLS = [
  DRAIN_MODELS.plasticWaterBottle,
  DRAIN_MODELS.plasticBottle,
  DRAIN_MODELS.plasticWaterBottle,
  DRAIN_MODELS.plasticBottle,
] as const;

/** Polythene / plastic bags on the water surface. */
const POLYTHENE_URLS = [DRAIN_MODELS.plasticBag, DRAIN_MODELS.trashBag] as const;

function pushTrashSpot(
  spots: TrashSpot[],
  url: string,
  i: number,
  count: number,
  zSpan = 0.62,
  opts?: { flatOnWater?: boolean },
) {
  const t = i / Math.max(count, 1);
  const z0 = -NALA_LENGTH * (zSpan * 0.5) + t * NALA_LENGTH * zSpan;
  const side = i % 2 === 0 ? -1 : 1;
  const isCan = url === DRAIN_MODELS.redbull;
  const isBag = url === DRAIN_MODELS.trashBag || url === DRAIN_MODELS.plasticBag;
  const flat = opts?.flatOnWater ?? false;
  spots.push({
    url,
    x: side * (0.08 + (i % 6) * 0.12) + ((i % 5) - 2) * 0.03,
    z0,
    yaw: (i * 0.85) % (Math.PI * 2),
    // Bags lie flatter; bottles on their side
    roll: flat && isBag
      ? Math.PI / 2 + (i % 3) * 0.08 - 0.08
      : Math.PI / 2 + (i % 3) * 0.12 - 0.12,
    pitch: flat ? (i % 4) * 0.05 - 0.08 : (i % 5) * 0.08 - 0.16,
    size: isCan
      ? 0.72 + (i % 4) * 0.08
      : isBag
        ? 0.95 + (i % 4) * 0.12
        : 0.95 + (i % 5) * 0.12,
    bobPhase: i * 0.37,
    driftSpeed: 0.28 + (i % 5) * 0.1,
  });
}

/** Drinks + extra plastic bottles + polythene on top of the flood water. */
const TRASH_SPOTS: TrashSpot[] = (() => {
  const spots: TrashSpot[] = [];
  const drinkCount = 22;
  for (let i = 0; i < drinkCount; i++) {
    pushTrashSpot(spots, DRINK_URLS[i % DRINK_URLS.length]!, i, drinkCount);
  }
  // Extra plastic bottles floating on the surface
  const bottleCount = 16;
  for (let i = 0; i < bottleCount; i++) {
    pushTrashSpot(
      spots,
      SURFACE_BOTTLE_URLS[i % SURFACE_BOTTLE_URLS.length]!,
      drinkCount + i,
      drinkCount + bottleCount,
      0.58,
      { flatOnWater: true },
    );
  }
  // Polythene bags / plastic bags on top of water
  const polyCount = 14;
  for (let i = 0; i < polyCount; i++) {
    pushTrashSpot(
      spots,
      POLYTHENE_URLS[i % POLYTHENE_URLS.length]!,
      drinkCount + bottleCount + i,
      drinkCount + bottleCount + polyCount,
      0.6,
      { flatOnWater: true },
    );
  }
  return spots;
})();

/**
 * Exactly 5 scattered-maple-leaf patches sitting on top of the flood water.
 * Each GLB is already a cluster of maple leaves.
 */
const MAPLE_PATCHES: MaplePatch[] = [
  { x: -0.35, z0: -28, yaw: 0.2, size: 0.85, bobPhase: 0.1, driftSpeed: 0.42, spin: 0.08 },
  { x: 0.45, z0: -12, yaw: 1.1, size: 0.95, bobPhase: 0.8, driftSpeed: 0.48, spin: 0.11 },
  { x: -0.15, z0: 2, yaw: 2.0, size: 0.8, bobPhase: 1.5, driftSpeed: 0.45, spin: 0.09 },
  { x: 0.3, z0: 16, yaw: 2.8, size: 0.9, bobPhase: 2.2, driftSpeed: 0.5, spin: 0.1 },
  { x: -0.4, z0: 30, yaw: 3.6, size: 0.88, bobPhase: 3.0, driftSpeed: 0.44, spin: 0.07 },
];

function useFloatingProp(url: string, targetSize: number) {
  const { scene } = useDiyGltf(url);
  return useMemo(() => {
    let skinned = false;
    scene.traverse((c) => {
      if ((c as THREE.SkinnedMesh).isSkinnedMesh) skinned = true;
    });
    const root = skinned ? cloneSkinned(scene) : scene.clone(true);
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    root.scale.set(1, 1, 1);
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const scale = targetSize / Math.max(size.x, size.y, size.z, 0.01);
    root.scale.setScalar(scale);
    root.updateMatrixWorld(true);
    const fitted = new THREE.Box3().setFromObject(root);
    const center = fitted.getCenter(new THREE.Vector3());
    root.position.x -= center.x;
    root.position.y -= center.y;
    root.position.z -= center.z;
    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = true;
      mesh.renderOrder = 6;
    });
    return root;
  }, [scene, targetSize]);
}

function FloatingTrashItem({
  spot,
  surfaceYRef,
}: {
  spot: TrashSpot;
  surfaceYRef: MutableRefObject<number>;
}) {
  const group = useRef<THREE.Group>(null);
  const object = useFloatingProp(spot.url, spot.size);
  const halfW = (NALA_WIDTH - 1.35) * 0.5;
  const zSpan = NALA_LENGTH * 0.28;
  const zRef = useRef(spot.z0);

  useFrame(({ clock }, dt) => {
    if (!group.current) return;
    const t = clock.elapsedTime;
    zRef.current += spot.driftSpeed * dt;
    if (zRef.current > zSpan) zRef.current = -zSpan;

    const bob = Math.sin(t * 2.4 + spot.bobPhase) * 0.04;
    const sway = Math.sin(t * 0.45 + spot.bobPhase) * 0.06;
    const x = THREE.MathUtils.clamp(spot.x + sway, -halfW, halfW);

    group.current.position.x = x;
    group.current.position.y = surfaceYRef.current + 0.1 + bob;
    group.current.position.z = zRef.current;
    group.current.rotation.x = spot.pitch + Math.sin(t * 1.5 + spot.bobPhase) * 0.12;
    group.current.rotation.y = spot.yaw + t * 0.08;
    group.current.rotation.z = spot.roll + Math.cos(t * 1.2 + spot.bobPhase) * 0.1;
  });

  return (
    <group ref={group}>
      <primitive object={object} />
    </group>
  );
}

/** One scattered-maple patch lying flat on the water surface. */
function FloatingMaplePatch({
  spot,
  surfaceYRef,
}: {
  spot: MaplePatch;
  surfaceYRef: MutableRefObject<number>;
}) {
  const { scene } = useDiyGltf(DRAIN_MODELS.mapleLeaves);
  const group = useRef<THREE.Group>(null);
  const halfW = (NALA_WIDTH - 1.2) * 0.5;
  const zSpan = NALA_LENGTH * 0.3;
  const zRef = useRef(spot.z0);

  const object = useMemo(() => {
    const root = scene.clone(true);
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    root.scale.set(1, 1, 1);
    root.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    // Fit longest horizontal span so the leaf cluster reads on the canal.
    const scale = spot.size / Math.max(size.x, size.z, 0.01);
    root.scale.setScalar(scale);
    root.updateMatrixWorld(true);

    const fitted = new THREE.Box3().setFromObject(root);
    const center = fitted.getCenter(new THREE.Vector3());
    root.position.x -= center.x;
    root.position.y -= fitted.min.y;
    root.position.z -= center.z;

    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = true;
      mesh.renderOrder = 8;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        const mat = m as THREE.MeshStandardMaterial;
        if (!mat) continue;
        mat.transparent = true;
        mat.side = THREE.DoubleSide;
        mat.depthWrite = false;
        mat.needsUpdate = true;
      }
    });
    return root;
  }, [scene, spot.size]);

  useFrame(({ clock }, dt) => {
    if (!group.current) return;
    const t = clock.elapsedTime;
    zRef.current += spot.driftSpeed * dt;
    if (zRef.current > zSpan) zRef.current = -zSpan;

    const bob = Math.sin(t * 2.2 + spot.bobPhase) * 0.015;
    const sway = Math.sin(t * 0.4 + spot.bobPhase) * 0.07;
    const x = THREE.MathUtils.clamp(spot.x + sway, -halfW, halfW);

    // Sit on top of the flood water surface
    group.current.position.x = x;
    group.current.position.y = surfaceYRef.current + 0.04 + bob;
    group.current.position.z = zRef.current;
    group.current.rotation.x = Math.sin(t * 1.1 + spot.bobPhase) * 0.04;
    group.current.rotation.y = spot.yaw + t * spot.spin;
    group.current.rotation.z = Math.cos(t * 0.9 + spot.bobPhase) * 0.04;
  });

  return (
    <group ref={group}>
      <primitive object={object} />
    </group>
  );
}

/** Debris + 5 maple-leaf patches on top of the flood water. */
export function DrainFloatingTrash({
  surfaceYRef,
}: {
  surfaceYRef: MutableRefObject<number>;
}) {
  return (
    <>
      {TRASH_SPOTS.map((spot, i) => (
        <FloatingTrashItem key={`trash-${i}`} spot={spot} surfaceYRef={surfaceYRef} />
      ))}
      {MAPLE_PATCHES.map((spot, i) => (
        <FloatingMaplePatch key={`maple-${i}`} spot={spot} surfaceYRef={surfaceYRef} />
      ))}
    </>
  );
}
