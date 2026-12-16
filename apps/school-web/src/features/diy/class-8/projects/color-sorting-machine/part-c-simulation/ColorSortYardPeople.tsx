'use client';

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useAnimations } from '@react-three/drei';

import * as THREE from 'three';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { FACTORY_YARD_PEOPLE } from './colorSortRuntime';
import { useDiyGltf } from '@/features/diy/shared/models';

const SOLE_EPSILON = 0.02;

function prepareBystanderClips(clips: THREE.AnimationClip[], keepPositions: boolean) {
  return clips.map((clip, i) => {
    const tracks = keepPositions
      ? clip.tracks
      : clip.tracks.filter((track) => !track.name.toLowerCase().endsWith('.position'));
    return new THREE.AnimationClip(clip.name || `yard_person_${i}`, clip.duration, tracks);
  });
}

function fitBystander(source: THREE.Object3D, height: number) {
  const root = skeletonClone(source);
  root.position.set(0, 0, 0);
  root.rotation.set(0, 0, 0);
  root.scale.set(1, 1, 1);
  root.updateMatrixWorld(true);
  root.traverse((child) => {
    const skinned = child as THREE.SkinnedMesh;
    if (skinned.isSkinnedMesh) skinned.skeleton?.bones.forEach((b) => b.updateMatrixWorld(true));
  });

  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  root.scale.setScalar(height / Math.max(size.y, 0.01));
  root.updateMatrixWorld(true);

  const box2 = new THREE.Box3().setFromObject(root);
  const center = box2.getCenter(new THREE.Vector3());
  root.position.x -= center.x;
  root.position.z -= center.z;
  root.position.y -= box2.min.y;

  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
  });
  return root;
}

function plantSoles(rig: THREE.Object3D) {
  rig.updateMatrixWorld(true);
  rig.traverse((child) => {
    const skinned = child as THREE.SkinnedMesh;
    if (skinned.isSkinnedMesh) {
      skinned.skeleton?.update();
      skinned.updateMatrixWorld(true);
    }
  });
  const box = new THREE.Box3().setFromObject(rig);
  if (!Number.isFinite(box.min.y)) return;
  const parent = rig.parent;
  if (!parent) {
    rig.position.y -= box.min.y - SOLE_EPSILON;
    return;
  }
  parent.updateMatrixWorld(true);
  const floorWorldY = new THREE.Vector3(0, 0, 0).applyMatrix4(parent.matrixWorld).y;
  rig.position.y += floorWorldY + SOLE_EPSILON - box.min.y;
}

function YardPerson({
  url,
  position,
  yaw,
  height,
  keepPositions = false,
}: {
  url: string;
  position: [number, number, number];
  yaw: number;
  height: number;
  keepPositions?: boolean;
}) {
  const { scene, animations } = useDiyGltf(url);
  const groupRef = useRef<THREE.Group>(null);
  const plantedRef = useRef(false);
  const person = useMemo(() => fitBystander(scene, height), [scene, height]);
  const clips = useMemo(
    () => prepareBystanderClips(animations ?? [], keepPositions),
    [animations, keepPositions],
  );
  const { actions } = useAnimations(clips, groupRef);

  useEffect(() => {
    plantedRef.current = false;
    const first = Object.values(actions)[0];
    if (first) {
      first.reset().fadeIn(0.15).play();
      first.setLoop(THREE.LoopRepeat, Infinity);
      first.timeScale = 0.9;
    }
    const id = requestAnimationFrame(() => {
      if (groupRef.current) {
        plantSoles(groupRef.current);
        plantedRef.current = true;
      }
    });
    return () => cancelAnimationFrame(id);
  }, [actions]);

  useFrame(() => {
    if (plantedRef.current || !groupRef.current) return;
    plantSoles(groupRef.current);
    plantedRef.current = true;
  });

  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <group ref={groupRef}>
        <primitive object={person} />
      </group>
    </group>
  );
}

/** Animated people outside the factory — same assets as parking / dustbin. */
export function ColorSortYardPeople() {
  return (
    <Suspense fallback={null}>
      <group name="factory-yard-people">
        {FACTORY_YARD_PEOPLE.map((p) => (
          <YardPerson
            key={p.id}
            url={p.url}
            position={p.position}
            yaw={p.yaw}
            height={p.height}
            keepPositions={'keepPositions' in p ? Boolean(p.keepPositions) : false}
          />
        ))}
      </group>
    </Suspense>
  );
}
