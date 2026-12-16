'use client';

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { useAnimations } from '@react-three/drei';

import * as THREE from 'three';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { RADAR_MODELS } from './radarAssets';
import {
  AIRPORT_PEOPLE,
  AIRPORT_VISITORS,
  MODEL_FIT,
} from './radarRuntime';
import { useDiyGltf } from '@/features/diy/shared/models';

const SOLE_EPSILON = 0.02;
const PILOT_TINTS = ['#4a6fa5', '#6b5b4a', '#3d5c4a', '#5a4a6b', undefined] as const;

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

function prepareClips(clips: THREE.AnimationClip[], keepPositions: boolean) {
  return clips.map((clip, i) => {
    const tracks = keepPositions
      ? clip.tracks
      : clip.tracks.filter((track) => !track.name.toLowerCase().endsWith('.position'));
    return new THREE.AnimationClip(clip.name || `airport_visitor_${i}`, clip.duration, tracks);
  });
}

/** One GLTF load → five clones (cheap). */
function AirportPilots() {
  const { scene } = useDiyGltf(RADAR_MODELS.pilot);
  const people = useMemo(
    () =>
      AIRPORT_PEOPLE.map((p, i) => {
        const root = fitPerson(scene, p.height ?? MODEL_FIT.pilotHeight);
        const tint = PILOT_TINTS[i % PILOT_TINTS.length];
        if (tint) {
          root.traverse((child) => {
            const mesh = child as THREE.Mesh;
            if (!mesh.isMesh || !mesh.material) return;
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            mesh.material = mats.map((m) => {
              const next = (m as THREE.Material).clone();
              const std = next as THREE.MeshStandardMaterial;
              if ('color' in std && std.color) {
                std.color.lerp(new THREE.Color(tint), 0.22);
              }
              return next;
            });
          });
        }
        return { ...p, object: root };
      }),
    [scene],
  );

  return (
    <group name="airport-pilots">
      {people.map((p) => (
        <group key={p.id} position={p.position} rotation={[0, p.yaw, 0]}>
          <primitive object={p.object} />
        </group>
      ))}
    </group>
  );
}

function AirportVisitor({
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

/** Mount visitors after idle so they never block cover / first paint. */
function DeferredVisitors() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const show = () => {
      if (!cancelled) setReady(true);
    };

    const ric = window.requestIdleCallback?.bind(window);
    if (ric) {
      const id = ric(show, { timeout: 2000 });
      return () => {
        cancelled = true;
        window.cancelIdleCallback?.(id);
      };
    }

    const t = window.setTimeout(show, 900);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, []);

  if (!ready) return null;

  return (
    <Suspense fallback={null}>
      <group name="airport-visitors">
        {AIRPORT_VISITORS.map((p) => (
          <AirportVisitor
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

/** 5 PS1 pilots (one GLB) + 5 visitors deferred after idle. */
export function RadarAirportPeople() {
  return (
    <group name="airport-people">
      <Suspense fallback={null}>
        <AirportPilots />
      </Suspense>
      <DeferredVisitors />
    </group>
  );
}

