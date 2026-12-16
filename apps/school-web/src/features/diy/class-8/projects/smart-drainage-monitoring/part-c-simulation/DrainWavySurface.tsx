'use client';

import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';

import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { DRAIN_MODELS } from './drainAssets';
import { useDiyGltf } from '@/features/diy/shared/models';

/** Same teal as flood-level-monitoring WavySea. */
export const FLOOD_WATER_COLOR = '#3ea9b8';

/**
 * Flood-style water-surface GLB — full canal width strips, sparse along Z.
 * (~20–30 tiles) instead of thousands of tiny overlapping clones.
 */
export function DrainWavySurface({
  width,
  length,
  surfaceYRef,
}: {
  width: number;
  length: number;
  surfaceYRef: MutableRefObject<number>;
}) {
  const { scene, animations } = useDiyGltf(DRAIN_MODELS.waterSurface);
  const groupRef = useRef<THREE.Group>(null);
  const mixersRef = useRef<THREE.AnimationMixer[]>([]);

  // One strip spans the full width; longer Z tiles keep draw-call count low.
  const TILE_W = width * 1.08;
  const TILE_L = Math.max(width * 3.2, 11);
  const stepZ = TILE_L * 0.58;
  const halfL = length * 0.5;
  const rowCount = Math.max(3, Math.ceil(length / stepZ) + 1);

  const tiles = useMemo(() => {
    const list: { object: THREE.Object3D; z: number }[] = [];
    const MORPH_Y_AMP = 9;

    // Fit once, then clone — avoid re-bounding every tile.
    const proto = scene.clone(true);
    proto.position.set(0, 0, 0);
    proto.rotation.set(0, 0, 0);
    proto.scale.set(1, 1, 1);
    proto.updateMatrixWorld(true);

    const box0 = new THREE.Box3();
    proto.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh || !mesh.geometry) return;
      mesh.geometry.computeBoundingBox();
      if (!mesh.geometry.boundingBox) return;
      const b = mesh.geometry.boundingBox.clone();
      b.applyMatrix4(mesh.matrixWorld);
      box0.union(b);
    });
    const size0 = box0.isEmpty()
      ? new THREE.Box3().setFromObject(proto).getSize(new THREE.Vector3())
      : box0.getSize(new THREE.Vector3());

    proto.scale.set(
      TILE_W / Math.max(size0.x, 0.01),
      1.65 / Math.max(size0.y, 0.01),
      TILE_L / Math.max(size0.z, 0.01),
    );
    proto.updateMatrixWorld(true);

    const box1 = new THREE.Box3().setFromObject(proto);
    const c = box1.getCenter(new THREE.Vector3());
    proto.position.x -= c.x;
    proto.position.z -= c.z;
    proto.position.y -= box1.min.y;

    proto.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh || !mesh.geometry) return;
      mesh.frustumCulled = true;
      mesh.renderOrder = 4;

      const morphPos = mesh.geometry.morphAttributes?.position;
      if (morphPos?.length) {
        mesh.geometry = mesh.geometry.clone();
        const amps = mesh.geometry.morphAttributes.position!;
        for (const attr of amps) {
          const arr = attr.array as Float32Array;
          for (let i = 1; i < arr.length; i += 3) arr[i]! *= MORPH_Y_AMP;
          attr.needsUpdate = true;
        }
        mesh.morphTargetInfluences = mesh.morphTargetInfluences?.length
          ? mesh.morphTargetInfluences
          : new Array(amps.length).fill(0);
      }

      const srcMat = Array.isArray(mesh.material) ? mesh.material[0]! : mesh.material;
      const std = srcMat.clone() as THREE.MeshStandardMaterial;
      std.transparent = true;
      std.opacity = 0.9;
      std.roughness = 0.24;
      std.metalness = 0.05;
      std.color?.set(FLOOD_WATER_COLOR);
      std.depthWrite = false;
      std.needsUpdate = true;
      mesh.material = std;
    });

    const startZ = -halfL + TILE_L * 0.28;
    for (let iz = 0; iz < rowCount; iz++) {
      const lz = startZ + iz * stepZ;
      if (lz > halfL + TILE_L * 0.2) continue;
      const clone = proto.clone(true);
      // Fresh morph buffers so each strip animates independently.
      clone.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (!mesh.isMesh || !mesh.geometry) return;
        const morphPos = mesh.geometry.morphAttributes?.position;
        if (!morphPos?.length) return;
        mesh.geometry = mesh.geometry.clone();
        mesh.morphTargetInfluences = mesh.morphTargetInfluences?.length
          ? [...mesh.morphTargetInfluences]
          : new Array(morphPos.length).fill(0);
      });
      list.push({ object: clone, z: lz });
    }
    return list;
  }, [scene, rowCount, halfL, stepZ, TILE_W, TILE_L]);

  useEffect(() => {
    const mixers: THREE.AnimationMixer[] = [];
    tiles.forEach((tile, i) => {
      const mixer = new THREE.AnimationMixer(tile.object);
      for (const clip of animations ?? []) {
        const action = mixer.clipAction(clip);
        action.reset();
        action.setLoop(THREE.LoopRepeat, Infinity);
        action.enabled = true;
        action.setEffectiveWeight(1);
        action.timeScale = 0.85;
        action.time = (i * 0.22) % Math.max(clip.duration, 0.01);
        action.play();
      }
      mixers.push(mixer);
    });
    mixersRef.current = mixers;
    return () => {
      for (const mixer of mixers) {
        mixer.stopAllAction();
        mixer.uncacheRoot(mixer.getRoot());
      }
      mixersRef.current = [];
    };
  }, [tiles, animations]);

  useFrame((_, dt) => {
    for (const mixer of mixersRef.current) mixer.update(dt);
    if (groupRef.current) {
      groupRef.current.position.y = surfaceYRef.current;
    }
  });

  return (
    <group ref={groupRef} position={[0, surfaceYRef.current, 0]}>
      <mesh position={[0, -0.12, 0]} receiveShadow>
        <boxGeometry args={[width * 0.995, 0.16, length]} />
        <meshStandardMaterial
          color={FLOOD_WATER_COLOR}
          transparent
          opacity={0.55}
          roughness={0.3}
          metalness={0.04}
          depthWrite={false}
        />
      </mesh>
      {tiles.map((tile, i) => (
        <group key={`flood-wave-${i}`} position={[0, 0.02, tile.z]}>
          <primitive object={tile.object} />
        </group>
      ))}
    </group>
  );
}
