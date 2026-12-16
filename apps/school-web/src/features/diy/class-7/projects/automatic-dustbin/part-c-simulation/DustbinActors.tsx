'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useAnimations } from '@react-three/drei';

import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { DustbinPhase } from './dustbinTypes';
import { DUSTBIN_ORIGIN, GROUND_LITTER, RESIDENT_APPROACH, RESIDENT_START } from './dustbinTypes';
import { useDiyGltf } from '@/features/diy/shared/models';

const RESIDENT_MODEL_URL = '/models/common/bearded_man_-_low_poly_animated.glb';
const GARBAGE_BAG_URL = '/models/automatic-dustbin/garbage_bag.glb';

export interface ResidentState {
  x: number;
  z: number;
  hasBag: boolean;
  walking: boolean;
  /** Bending to pick litter from the ground */
  pickingUp?: boolean;
  /** 0–1 while bag is flying into the dustbin */
  throwProgress?: number;
}

export type ResidentLivePos = { x: number; z: number };

/** @param gripAtTop — origin at the knotted top so the bag can hang from a hand */
export function GarbageBag({
  position,
  scale = 1,
  gripAtTop = false,
}: {
  position: [number, number, number];
  scale?: number;
  gripAtTop?: boolean;
}) {
  const { scene } = useDiyGltf(GARBAGE_BAG_URL);
  const bag = useMemo(() => {
    const clone = scene.clone(true);
    // Carried bag reads clearer a bit larger than the old box (~0.28).
    const TARGET_SIZE = gripAtTop ? 0.38 : 0.3;
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const max = Math.max(size.x, size.y, size.z) || 1;
    clone.scale.setScalar(TARGET_SIZE / max);
    const fitted = new THREE.Box3().setFromObject(clone);
    const center = fitted.getCenter(new THREE.Vector3());
    clone.position.sub(center);
    if (gripAtTop) {
      // Put the grip point (top of bag) at local origin so it hangs under the hand.
      clone.position.y -= fitted.getSize(new THREE.Vector3()).y / 2;
    } else {
      clone.position.y += fitted.getSize(new THREE.Vector3()).y / 2;
    }
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    return clone;
  }, [scene, gripAtTop]);

  return (
    <group position={position} scale={scale}>
      <primitive object={bag} />
    </group>
  );
}

/** Animated bag arc from resident hands into the open dustbin */
export function FlyingGarbageBag({
  progress,
  fromX,
  fromZ,
}: {
  progress: number;
  fromX: number;
  fromZ: number;
}) {
  const t = Math.min(1, Math.max(0, progress));
  const arc = Math.sin(t * Math.PI);
  const x = THREE.MathUtils.lerp(fromX + 0.32, DUSTBIN_ORIGIN[0], t);
  const z = THREE.MathUtils.lerp(fromZ + 0.12, DUSTBIN_ORIGIN[2] + 0.05, t);
  const y = THREE.MathUtils.lerp(1.15, 0.7, t) + arc * 0.5;
  const rot = t * 1.8;
  return (
    <group position={[x, y, z]} rotation={[rot, t * 2.5, 0]}>
      <GarbageBag position={[0, 0, 0]} scale={1 - t * 0.15} />
    </group>
  );
}

function ResidentFigure({
  position,
  rotationY = 0,
  hasBag,
  throwing = false,
  walking = false,
  pickingUp = false,
}: {
  position: [number, number, number];
  rotationY?: number;
  hasBag: boolean;
  throwing?: boolean;
  walking?: boolean;
  pickingUp?: boolean;
}) {
  const bodyRef = useRef<THREE.Group>(null);
  const modelRoot = useRef<THREE.Group>(null);
  const bagAnchor = useRef<THREE.Group>(null);
  const handBoneRef = useRef<THREE.Object3D | null>(null);
  const rightArmRef = useRef<THREE.Object3D | null>(null);
  const rightForeArmRef = useRef<THREE.Object3D | null>(null);
  const rightShoulderRef = useRef<THREE.Object3D | null>(null);
  const armRest = useRef({
    arm: new THREE.Euler(),
    fore: new THREE.Euler(),
    shoulder: new THREE.Euler(),
    captured: false,
  });
  const scratchPos = useRef(new THREE.Vector3());
  const scratchQuat = useRef(new THREE.Quaternion());
  const scratchGround = useRef(new THREE.Vector3());
  const palmOffset = useRef(new THREE.Vector3());
  const parentQuat = useRef(new THREE.Quaternion());
  const carryQuat = useRef(new THREE.Quaternion());
  const localQuat = useRef(new THREE.Quaternion());
  const carryEuler = useRef(new THREE.Euler());
  const bodyEuler = useRef(new THREE.Euler());
  const { scene, animations } = useDiyGltf(RESIDENT_MODEL_URL);
  const person = useMemo(() => {
    const clone = cloneSkinned(scene);
    const TARGET_HEIGHT = 2.1;
    const NATIVE_MESH_HEIGHT = 11.136;
    clone.scale.setScalar(TARGET_HEIGHT / NATIVE_MESH_HEIGHT);
    clone.updateMatrixWorld(true);
    const fitted = new THREE.Box3().setFromObject(clone);
    if (Number.isFinite(fitted.min.y)) {
      const center = fitted.getCenter(new THREE.Vector3());
      clone.position.x -= center.x;
      clone.position.z -= center.z;
      clone.position.y -= fitted.min.y;
    }
    let hand: THREE.Object3D | null = null;
    let fingerGrip: THREE.Object3D | null = null;
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
      if (!fingerGrip && child.name.includes('RightHandMiddle1')) {
        fingerGrip = child;
      }
      if (
        !hand &&
        child.name.includes('RightHand') &&
        !/Thumb|Index|Middle|Ring|Pinky/i.test(child.name)
      ) {
        hand = child;
      }
      if (child.name.includes('RightArm') && !child.name.includes('Fore')) {
        rightArmRef.current = child;
      }
      if (child.name.includes('RightForeArm')) {
        rightForeArmRef.current = child;
      }
      if (child.name.includes('RightShoulder')) {
        rightShoulderRef.current = child;
      }
    });
    handBoneRef.current =
      fingerGrip ??
      hand ??
      clone.getObjectByName('mixamorig:RightHandMiddle1_38') ??
      clone.getObjectByName('mixamorig:RightHand_47') ??
      null;
    return clone;
  }, [scene]);
  const { actions } = useAnimations(animations, modelRoot);
  const showBag = hasBag || pickingUp;

  useEffect(() => {
    // Stay on idle/walk while throwing — only the arm is nudged in useFrame (no body bend).
    const next = pickingUp ? 'picking_up' : walking ? 'walk' : 'idle';
    const preferred = actions[next] ?? actions.idle ?? Object.values(actions)[0];
    if (!preferred) return;

    const already = preferred.isRunning();
    Object.values(actions).forEach((action) => {
      if (!action || action === preferred) return;
      action.fadeOut(0.2);
    });

    if (!already) preferred.reset().fadeIn(0.2).play();
    if (pickingUp) {
      preferred.setLoop(THREE.LoopOnce, 1);
      preferred.clampWhenFinished = true;
      preferred.timeScale = 0.9;
    } else {
      preferred.setLoop(THREE.LoopRepeat, Infinity);
      preferred.clampWhenFinished = false;
      preferred.timeScale = 1;
    }
    preferred.paused = false;
  }, [actions, walking, pickingUp]);

  useFrame(() => {
    if (!bodyRef.current) return;
    bodyRef.current.position.y = THREE.MathUtils.lerp(bodyRef.current.position.y, 0, 0.15);
    bodyRef.current.rotation.x = THREE.MathUtils.lerp(bodyRef.current.rotation.x, 0, 0.15);
    bodyRef.current.rotation.z = THREE.MathUtils.lerp(bodyRef.current.rotation.z, 0, 0.15);

    // Small arm reach toward the bin while throwing — body stays upright (idle pose).
    const arm = rightArmRef.current;
    const fore = rightForeArmRef.current;
    const shoulder = rightShoulderRef.current;
    if (arm && fore) {
      if (throwing) {
        if (!armRest.current.captured) {
          armRest.current.arm.copy(arm.rotation);
          armRest.current.fore.copy(fore.rotation);
          if (shoulder) armRest.current.shoulder.copy(shoulder.rotation);
          armRest.current.captured = true;
        }
        arm.rotation.x = THREE.MathUtils.lerp(arm.rotation.x, armRest.current.arm.x - 0.55, 0.2);
        arm.rotation.z = THREE.MathUtils.lerp(arm.rotation.z, armRest.current.arm.z - 0.2, 0.2);
        fore.rotation.x = THREE.MathUtils.lerp(fore.rotation.x, armRest.current.fore.x - 0.35, 0.2);
        if (shoulder) {
          shoulder.rotation.y = THREE.MathUtils.lerp(
            shoulder.rotation.y,
            armRest.current.shoulder.y - 0.12,
            0.18,
          );
        }
      } else {
        armRest.current.captured = false;
      }
    }

    const bag = bagAnchor.current;
    const hand = handBoneRef.current;
    if (!bag) return;
    bag.visible = showBag;
    if (!showBag || !hand) return;

    hand.updateWorldMatrix(true, false);
    hand.getWorldPosition(scratchPos.current);
    hand.getWorldQuaternion(scratchQuat.current);

    // Bag origin at knuckle of middle finger — just a small offset downward so it hangs.
    palmOffset.current
      .set(0, throwing ? -0.06 : -0.1, throwing ? 0.04 : 0.03)
      .applyQuaternion(scratchQuat.current);
    scratchPos.current.add(palmOffset.current);

    // Carry pose: hang the bag below the closed fist, mostly upright.
    bodyRef.current.getWorldQuaternion(parentQuat.current);
    bodyEuler.current.setFromQuaternion(parentQuat.current, 'YXZ');
    const hangTilt = throwing ? 0.28 : walking ? 0.18 : 0.08;
    const sideSwing = throwing ? 0.08 : walking ? 0.05 : 0.02;
    carryEuler.current.set(hangTilt, bodyEuler.current.y, sideSwing);
    carryQuat.current.setFromEuler(carryEuler.current);
    localQuat.current.copy(parentQuat.current).invert().multiply(carryQuat.current);

    if (pickingUp) {
      const pickAction = actions.picking_up;
      const duration = Math.max(pickAction?.getClip().duration ?? 1.2, 0.01);
      const t = pickAction ? THREE.MathUtils.clamp(pickAction.time / duration, 0, 1) : 0;
      const grab = THREE.MathUtils.smoothstep(t, 0.28, 0.58);

      scratchGround.current.set(GROUND_LITTER[0], GROUND_LITTER[1] + 0.12, GROUND_LITTER[2]);
      scratchGround.current.lerp(scratchPos.current, grab);
      bodyRef.current.worldToLocal(scratchGround.current);
      bag.position.copy(scratchGround.current);
      bag.quaternion.slerp(localQuat.current, 0.2 + grab * 0.8);
      bag.scale.setScalar(THREE.MathUtils.lerp(1.08, 1, grab));
    } else {
      bodyRef.current.worldToLocal(scratchPos.current);
      bag.position.lerp(scratchPos.current, 0.75);
      bag.quaternion.slerp(localQuat.current, 0.6);
      bag.scale.setScalar(throwing ? 1.05 : 1);
    }
  }, -1);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <group ref={bodyRef}>
        <group ref={modelRoot}>
          <primitive object={person} />
        </group>
        <group ref={bagAnchor} visible={showBag}>
          <GarbageBag position={[0, 0, 0]} scale={1} gripAtTop />
        </group>
      </group>
    </group>
  );
}

export function ResidentActor({
  resident,
  phase,
  livePos,
}: {
  resident: ResidentState;
  phase: DustbinPhase;
  livePos?: { current: ResidentLivePos };
}) {
  const group = useRef<THREE.Group>(null);
  const prev = useRef({ x: resident.x, z: resident.z });
  const throwing = phase === 'disposing' && resident.throwProgress != null;

  useFrame(() => {
    if (!group.current) return;
    const x = livePos?.current.x ?? resident.x;
    const z = livePos?.current.z ?? resident.z;
    const dx = x - prev.current.x;
    const dz = z - prev.current.z;
    group.current.position.x = x;
    group.current.position.z = z;

    if (resident.walking && dx * dx + dz * dz > 1e-8) {
      group.current.rotation.y = Math.atan2(dx, dz);
    } else if (phase === 'closing' && resident.walking) {
      const awayX = RESIDENT_START[0] - x;
      const awayZ = RESIDENT_START[2] - z;
      group.current.rotation.y = Math.atan2(awayX, awayZ);
    } else {
      group.current.rotation.y = Math.atan2(DUSTBIN_ORIGIN[0] - x, DUSTBIN_ORIGIN[2] - z);
    }
    prev.current = { x, z };
  });

  const showFlyingBag =
    resident.throwProgress != null && resident.throwProgress > 0.35 && resident.throwProgress < 1;

  const faceDustbinY = Math.atan2(
    DUSTBIN_ORIGIN[0] - resident.x,
    DUSTBIN_ORIGIN[2] - resident.z,
  );

  return (
    <>
      {showFlyingBag && (
        <FlyingGarbageBag progress={resident.throwProgress!} fromX={resident.x} fromZ={resident.z} />
      )}
      <group ref={group} position={[resident.x, 0, resident.z]} rotation={[0, faceDustbinY, 0]}>
        <ResidentFigure
          position={[0, 0, 0]}
          hasBag={resident.hasBag && !showFlyingBag}
          throwing={throwing}
          walking={resident.walking}
          pickingUp={!!resident.pickingUp}
        />
      </group>
    </>
  );
}

export function GroundLitter({ visible }: { visible: boolean }) {
  // Hidden rather than unmounted so the pickup doesn't re-clone the bag GLB.
  return (
    <group position={GROUND_LITTER} visible={visible}>
      <GarbageBag position={[0, 0, 0]} scale={1.05} />
      <mesh position={[0.08, 0.03, 0.12]} rotation={[-Math.PI / 2, 0, 0.4]}>
        <planeGeometry args={[0.55, 0.35]} />
        <meshStandardMaterial color="#b45309" transparent opacity={0.55} />
      </mesh>
    </group>
  );
}

export function MessyCornerBags({ visible, count = 4 }: { visible: boolean; count?: number }) {
  if (!visible) return null;
  const spots: [number, number, number][] = [
    [0.35, 0, 0.55],
    [-0.25, 0, 0.45],
    [0.15, 0, -0.35],
    [-0.4, 0, -0.25],
    [0.5, 0, -0.15],
  ];
  return (
    <group position={DUSTBIN_ORIGIN}>
      {spots.slice(0, count).map((pos, i) => (
        <GarbageBag key={i} position={pos} scale={0.85 + (i % 2) * 0.15} />
      ))}
      <mesh position={[0.05, 0.04, 0.15]} rotation={[-Math.PI / 2, 0, 0.3]}>
        <planeGeometry args={[0.8, 0.5]} />
        <meshStandardMaterial color="#b45309" transparent opacity={0.45} />
      </mesh>
    </group>
  );
}

export function SecondResident({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <group position={[3.2, 0, -5.8]}>
      <ResidentFigure position={[0, 0, 0]} rotationY={-2.2} hasBag={false} />
    </group>
  );
}

export const defaultResident = (): ResidentState => ({
  x: RESIDENT_START[0],
  z: RESIDENT_START[2],
  hasBag: true,
  walking: false,
});

export const patrolResident = (): ResidentState => ({
  x: RESIDENT_START[0],
  z: RESIDENT_START[2],
  hasBag: false,
  walking: false,
});

export const approachResident = (): ResidentState => ({
  x: RESIDENT_APPROACH[0],
  z: RESIDENT_APPROACH[2],
  hasBag: true,
  walking: false,
});

const BYSTANDER_DIR = '/models/automatic-dustbin';
const SOLE_EPSILON = 0.02;

const SOPHIA = `${BYSTANDER_DIR}/sophia_animated_003_-_animated_3d_woman.glb`;
const PAIR = `${BYSTANDER_DIR}/two_people_met.glb`;
const KID = `${BYSTANDER_DIR}/kid_maps_people_omg.glb`;
const COURTYARD_BYSTANDERS: {
  id: string;
  url: string;
  position: [number, number, number];
  yaw: number;
  height: number;
  /** Pair GLB needs hip/root positions so the two people stay apart. */
  keepPositions?: boolean;
}[] = [
  // Right lawn (road ~x 3.5 → buildings ~x 10)
  { id: 'sophia-1', url: SOPHIA, position: [8.9, 0, 10.8], yaw: -0.4, height: 1.62 },
  { id: 'sophia-2', url: SOPHIA, position: [8.9, 0, 2.0], yaw: Math.PI * 0.9, height: 1.62 },
  { id: 'sophia-3', url: SOPHIA, position: [7.5, 0, -12.4], yaw: 0.5, height: 1.62 },
  { id: 'kid-1', url: KID, position: [7.6, 0, 13.0], yaw: -0.35, height: 1.12 },
  { id: 'kid-2', url: KID, position: [7.6, 0, 4.2], yaw: 0.2, height: 1.12 },
  { id: 'pair-1', url: PAIR, position: [8.8, 0, -9.2], yaw: -0.8, height: 1.7, keepPositions: true },

  // Left lawn (buildings ~x -11 → road ~x -7.5)
  { id: 'sophia-4', url: SOPHIA, position: [-9.6, 0, 6.8], yaw: Math.PI / 2, height: 1.62 },
  { id: 'kid-3', url: KID, position: [-8.5, 0, 4.4], yaw: -0.6, height: 1.12 },
  { id: 'kid-4', url: KID, position: [-8.4, 0, -13.6], yaw: Math.PI * 0.2, height: 1.12 },
  { id: 'pair-2', url: PAIR, position: [-9.6, 0, 13.4], yaw: 0.2, height: 1.7, keepPositions: true },
  { id: 'pair-3', url: PAIR, position: [-9.7, 0, -0.2], yaw: Math.PI / 2, height: 1.7, keepPositions: true },
  { id: 'pair-4', url: PAIR, position: [-9.6, 0, -10.0], yaw: -0.15, height: 1.7, keepPositions: true },
];

function prepareBystanderClips(clips: THREE.AnimationClip[], keepPositions: boolean) {
  return clips.map((clip, i) => {
    const tracks = keepPositions
      ? clip.tracks
      : clip.tracks.filter((track) => !track.name.toLowerCase().endsWith('.position'));
    return new THREE.AnimationClip(clip.name || `bystander_${i}`, clip.duration, tracks);
  });
}

function fitBystander(source: THREE.Object3D, height: number) {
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

function CourtyardBystander({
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

/**
 * Background residents on the grass — clear of the road, bin, and Aarav’s path.
 * One element per person so a StaggeredMount can mount them separately: each
 * is a skinned clone plus an animation mixer, too much to set up in one frame.
 */
export function courtyardBystanderPieces() {
  return COURTYARD_BYSTANDERS.map((spot) => (
    <CourtyardBystander
      key={spot.id}
      url={spot.url}
      position={spot.position}
      yaw={spot.yaw}
      height={spot.height}
      keepPositions={spot.keepPositions}
    />
  ));
}

