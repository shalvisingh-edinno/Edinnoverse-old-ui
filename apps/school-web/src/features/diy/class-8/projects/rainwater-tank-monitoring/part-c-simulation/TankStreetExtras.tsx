'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useAnimations } from '@react-three/drei';

import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { DRIVING_CARS, ROAD_LENGTH, STREET_PEOPLE } from './tankRuntime';
import { TankStreetDecor } from './TankEnvironment';
import { useDiyGltf } from '@/features/diy/shared/models';

const SOLE_EPSILON = 0.01;
const CAR_SIZE = 2.45;

function useScaledClone(url: string, targetSize: number) {
  const { scene } = useDiyGltf(url);
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    clone.scale.setScalar(targetSize / Math.max(size.x, size.y, size.z));
    const b2 = new THREE.Box3().setFromObject(clone);
    clone.position.sub(b2.getCenter(new THREE.Vector3()));
    clone.position.y += b2.getSize(new THREE.Vector3()).y / 2;
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    return clone;
  }, [scene, targetSize]);
}

function DrivingCar({
  laneX,
  startZ,
  speed,
  direction,
  modelUrl,
}: (typeof DRIVING_CARS)[number]) {
  const group = useRef<THREE.Group>(null);
  const z = useRef(startZ as number);
  const car = useScaledClone(modelUrl, CAR_SIZE);
  const half = ROAD_LENGTH / 2 - 3;

  useFrame((_, delta) => {
    if (!group.current) return;
    z.current += speed * direction * delta;
    if (direction > 0 && z.current > half) z.current = -half;
    if (direction < 0 && z.current < -half) z.current = half;
    group.current.position.z = z.current;
  });

  return (
    <group
      ref={group}
      position={[laneX, 0, startZ]}
      rotation={[0, direction > 0 ? 0 : Math.PI, 0]}
    >
      <primitive object={car} />
    </group>
  );
}

function prepareClips(clips: THREE.AnimationClip[], keepPositions: boolean) {
  return clips.map((clip, i) => {
    const tracks = keepPositions
      ? clip.tracks
      : clip.tracks.filter((track) => !track.name.toLowerCase().endsWith('.position'));
    return new THREE.AnimationClip(clip.name || `person_${i}`, clip.duration, tracks);
  });
}

function fitPerson(source: THREE.Object3D, height: number) {
  const root = cloneSkinned(source);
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

function StreetPerson({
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
  const person = useMemo(() => fitPerson(scene, height), [scene, height]);
  const clips = useMemo(
    () => prepareClips(animations ?? [], keepPositions),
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

/** Cars + courtyard people + shops/trees/stones — after sceneReady (second wave). */
export function TankStreetExtras() {
  return (
    <>
      <TankStreetDecor />
      {DRIVING_CARS.map((car, i) => (
        <DrivingCar key={`car-${i}`} {...car} />
      ))}
      {STREET_PEOPLE.map((spot) => (
        <StreetPerson
          key={spot.id}
          url={spot.url}
          position={spot.position}
          yaw={spot.yaw}
          height={spot.height}
          keepPositions={'keepPositions' in spot ? spot.keepPositions : false}
        />
      ))}
    </>
  );
}
