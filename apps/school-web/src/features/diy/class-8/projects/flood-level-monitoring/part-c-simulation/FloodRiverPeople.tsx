'use client';

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useAnimations } from '@react-three/drei';

import * as THREE from 'three';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  FLOOD_RIVER_PEOPLE,
  type FloodRiverPersonSpot,
} from './floodRuntime';
import { useDiyGltf } from '@/features/diy/shared/models';

const WALK_SPEED = 1.55;
const RUN_SPEED = 3.4;
const ARRIVE = 0.45;

function fitPerson(source: THREE.Object3D, height: number) {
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
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = true;
  });
  return root;
}

/** Keep walk in place — parent group carries world motion. */
function toInPlaceClip(clip: THREE.AnimationClip, name: string) {
  const tracks = clip.tracks.filter((t) => !t.name.toLowerCase().endsWith('.position'));
  return new THREE.AnimationClip(name, clip.duration, tracks.length ? tracks : clip.tracks);
}

function RiverWalker({
  spot,
  flee,
  runHard,
}: {
  spot: FloodRiverPersonSpot;
  flee: boolean;
  runHard: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const animRef = useRef<THREE.Group>(null);
  const pos = useRef(new THREE.Vector3(...spot.home));
  const yaw = useRef(0);
  const patrolToEnd = useRef(true);
  const target = useRef(new THREE.Vector3());
  const scratch = useRef(new THREE.Vector3());
  const { scene, animations } = useDiyGltf(spot.url);
  const person = useMemo(() => fitPerson(scene, spot.height), [scene, spot.height]);

  const clips = useMemo(() => {
    const list = (animations ?? []).filter((c) => c.duration > 0.05);
    const walk =
      list.find((c) => /walk/i.test(c.name) && !/run|idle/i.test(c.name)) ??
      list.find((c) => /mixamo/i.test(c.name)) ??
      list[0];
    if (!walk) return [];
    return [toInPlaceClip(walk, 'walk')];
  }, [animations]);

  const { actions } = useAnimations(clips, animRef);

  useEffect(() => {
    const walk = actions.walk;
    if (!walk) return;
    walk.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.1).play();
    walk.timeScale = 1;
  }, [actions]);

  useFrame((_, dt) => {
    const group = groupRef.current;
    if (!group) return;

    if (flee) {
      target.current.set(...spot.shelter);
    } else if (patrolToEnd.current) {
      target.current.set(...spot.patrolEnd);
    } else {
      target.current.set(...spot.home);
    }

    const speed = flee && runHard ? RUN_SPEED : flee ? RUN_SPEED * 0.85 : WALK_SPEED;
    scratch.current.copy(target.current).sub(pos.current);
    scratch.current.y = 0;
    const dist = scratch.current.length();

    if (dist > ARRIVE) {
      scratch.current.normalize();
      pos.current.addScaledVector(scratch.current, Math.min(dist, speed * dt));
      yaw.current = Math.atan2(scratch.current.x, scratch.current.z);
    } else if (!flee) {
      patrolToEnd.current = !patrolToEnd.current;
    }

    group.position.copy(pos.current);
    group.rotation.y = yaw.current;

    const walk = actions.walk;
    if (walk) {
      // Tourist GLBs only contain a single walk clip — urgency via playback rate.
      walk.timeScale = flee && runHard ? 1.85 : flee ? 1.45 : 0.95;
    }
  });

  return (
    <group ref={groupRef} position={spot.home}>
      <group ref={animRef}>
        <primitive object={person} />
      </group>
    </group>
  );
}

export type FloodRiverPeopleProps = {
  /** Rain / heavy wave / critical — head for buildings. */
  flee?: boolean;
  /** Faster run (heavy rain or critical flood). */
  runHard?: boolean;
};

/**
 * Animated walkers on the banks — Suspense so they never block first paint.
 * Flee toward buildings on critical alert (LED-stage driven), not on rain alone.
 */
export function FloodRiverPeople({ flee = false, runHard = false }: FloodRiverPeopleProps) {
  return (
    <Suspense fallback={null}>
      <group name="flood-river-people">
        {FLOOD_RIVER_PEOPLE.map((spot) => (
          <RiverWalker key={spot.id} spot={spot} flee={flee} runHard={runHard} />
        ))}
      </group>
    </Suspense>
  );
}
