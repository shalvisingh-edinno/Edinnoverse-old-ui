import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useAnimations } from '@react-three/drei';

import * as THREE from 'three';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { HIGHWAY_ROADSIDE_PEOPLE } from './engineRuntime';
import { useDiyGltf } from '@/features/diy/shared/models';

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

function RoadsidePerson({
  url,
  position,
  yaw,
  height,
}: {
  url: string;
  position: [number, number, number];
  yaw: number;
  height: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const { scene, animations } = useDiyGltf(url);
  const person = useMemo(() => fitPerson(scene, height), [scene, height]);
  const clips = useMemo(
    () =>
      (animations ?? []).map((clip, i) => {
        const tracks = clip.tracks.filter((t) => !t.name.toLowerCase().endsWith('.position'));
        return new THREE.AnimationClip(clip.name || `road_person_${i}`, clip.duration, tracks);
      }),
    [animations],
  );
  const { actions } = useAnimations(clips, groupRef);

  useEffect(() => {
    const first = Object.values(actions)[0];
    if (!first) return;
    first.reset().play();
    first.setLoop(THREE.LoopRepeat, Infinity);
    first.timeScale = 0.85;
  }, [actions]);

  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <group ref={groupRef}>
        <primitive object={person} />
      </group>
    </group>
  );
}

/** Low-MB bystanders by the highway buildings — deferred so first paint stays fast. */
export function EngineRoadsidePeople() {
  return (
    <Suspense fallback={null}>
      <group name="highway-roadside-people">
        {HIGHWAY_ROADSIDE_PEOPLE.map((p) => (
          <RoadsidePerson key={p.id} url={p.url} position={p.position} yaw={p.yaw} height={p.height} />
        ))}
      </group>
    </Suspense>
  );
}
