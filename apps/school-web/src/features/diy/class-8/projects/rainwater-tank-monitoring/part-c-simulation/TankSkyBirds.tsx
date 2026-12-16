'use client';

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useAnimations } from '@react-three/drei';

import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { useDiyGltf } from '@/features/diy/shared/models';

/** Same bird.glb as Class 7 smart-rainwater-conservation. */
export const TANK_BIRD_URL = '/models/smart-rainwater-conservation/bird.glb';

const FLYING_BIRD_SPOTS = [
  { center: [2.0, 9.5, 6.0] as [number, number, number], phase: 0.9, radius: 3.2, size: 2.2 },
  { center: [-4.0, 9.0, 4.0] as [number, number, number], phase: 3.4, radius: 2.8, size: 2.0 },
  { center: [6.0, 10.5, -4.0] as [number, number, number], phase: 2.1, radius: 3.0, size: 2.2 },
  { center: [-6.5, 9.8, -8.0] as [number, number, number], phase: 1.2, radius: 2.6, size: 1.9 },
  { center: [10.0, 11.0, 2.0] as [number, number, number], phase: 4.0, radius: 2.4, size: 2.0 },
] as const;

function FlyingBird({
  center,
  phase,
  radius,
  size,
  visible,
}: {
  center: [number, number, number];
  phase: number;
  radius: number;
  size: number;
  visible: boolean;
}) {
  const { scene, animations } = useDiyGltf(TANK_BIRD_URL);
  const groupRef = useRef<THREE.Group>(null);

  const root = useMemo(() => {
    const clone = skeletonClone(scene);
    clone.scale.setScalar(1);
    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    clone.updateMatrixWorld(true);

    clone.traverse((child) => {
      const skinned = child as THREE.SkinnedMesh;
      if (skinned.isSkinnedMesh) {
        skinned.skeleton?.bones.forEach((b) => b.updateMatrixWorld(true));
        skinned.computeBoundingBox?.();
      }
    });
    clone.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(clone);
    const dims = box.getSize(new THREE.Vector3());
    const longest = Math.max(dims.x, dims.y, dims.z, 0.01);
    clone.scale.setScalar(size / longest);
    clone.updateMatrixWorld(true);

    const fitted = new THREE.Box3().setFromObject(clone);
    const centerBox = fitted.getCenter(new THREE.Vector3());
    clone.position.x -= centerBox.x;
    clone.position.y -= centerBox.y;
    clone.position.z -= centerBox.z;

    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = false;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        const m = mat as THREE.MeshStandardMaterial;
        if (!m) continue;
        m.fog = false;
        m.side = THREE.DoubleSide;
        if (m.map) {
          m.color.set(0xffffff);
          m.map.colorSpace = THREE.SRGBColorSpace;
        }
        m.needsUpdate = true;
      }
    });
    return clone;
  }, [scene, size]);

  const { actions, names } = useAnimations(animations, root);
  useEffect(() => {
    if (!names.length) return;
    const playing = names.map((name) => {
      const action = actions[name];
      if (!action) return null;
      action.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.15).play();
      return action;
    });
    return () => {
      playing.forEach((action) => action?.fadeOut(0.1));
    };
  }, [actions, names]);

  useFrame(({ clock }) => {
    const g = groupRef.current;
    if (!g || !visible) return;
    const t = clock.elapsedTime * 0.55 + phase;
    g.position.x = center[0] + Math.cos(t) * radius;
    g.position.z = center[2] + Math.sin(t) * radius;
    g.position.y = center[1] + Math.sin(t * 1.7) * 0.55;
    g.rotation.y = -t + Math.PI / 2;
  });

  return (
    <group ref={groupRef} position={center}>
      <primitive object={root} />
    </group>
  );
}

/** Circling birds — same bird.glb / flight pattern as Class 7 smart rainwater. */
export function TankSkyBirds({ visible = true }: { visible?: boolean }) {
  // Stays mounted; toggling mesh visibility is free (no remount / reload on Day/Rain).
  return (
    <Suspense fallback={null}>
      <group visible={visible}>
        {FLYING_BIRD_SPOTS.map((spot, i) => (
          <FlyingBird
            key={`fly-bird-${i}`}
            center={spot.center}
            phase={spot.phase}
            radius={spot.radius}
            size={spot.size}
            visible={visible}
          />
        ))}
      </group>
    </Suspense>
  );
}
