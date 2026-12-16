'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useAnimations } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { useDiyCharacter } from '@/features/diy/shared/models';

export const GUARD_MODEL_URL = '/models/motion-detection-light/guard-walking.fbx?v=fixed-2026-08-06b';
export const CORRIDOR_LENGTH = 18;
export const CORRIDOR_CENTER_X = 0;
/** Hallway slab top after HighSchoolBuilding fit (Object_27 ray hit). */
export const CORRIDOR_FLOOR_Y = 0.87;

const GUARD_HEIGHT = 1.85;
const WALK_DURATION = 7.2;
const SOLE_EPSILON = 0.015;
const ZONE_Z = { min: -2.2, max: 1.6 } as const;

export interface GuardWalkerProps {
  walking: boolean;
  corridorLength?: number;
  /** Override hallway floor height (museum uses a different plant Y). */
  floorY?: number;
  /** Override corridor center X (museum aisle offset). */
  centerX?: number;
  /** Optional explicit path ends; defaults from corridorLength. */
  startZ?: number;
  endZ?: number;
  /**
   * When true, patrol ping-pongs: walk to the end, turn around, walk back, and repeat.
   */
  loop?: boolean;
  /** Walk clip playback speed — motion detection uses 0.85. */
  timeScale?: number;
  onEnterZone?: () => void;
  onLeaveZone?: () => void;
  onWalkComplete?: () => void;
}

function findHips(root: THREE.Object3D | null): THREE.Object3D | null {
  if (!root) return null;
  let hips: THREE.Object3D | null = null;
  root.traverse((obj) => {
    if (hips) return;
    if (/mixamorighips|hips/i.test(obj.name)) hips = obj;
  });
  return hips;
}

/** Keep Mixamo hip Y bob; clear XZ so the corridor parent drives the path. */
function clearHipsRootMotionXZ(hips: THREE.Object3D | null) {
  if (!hips) return;
  hips.position.x = 0;
  hips.position.z = 0;
}

function prepareGuard(source: THREE.Object3D, height = GUARD_HEIGHT) {
  const root = cloneSkinned(source);
  root.position.set(0, 0, 0);
  root.rotation.set(0, 0, 0);
  root.scale.set(1, 1, 1);

  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  root.scale.setScalar(height / Math.max(size.y, 0.01));
  root.updateMatrixWorld(true);

  let leftToe: THREE.Object3D | null = null;
  let rightToe: THREE.Object3D | null = null;
  let leftFoot: THREE.Object3D | null = null;
  let rightFoot: THREE.Object3D | null = null;

  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = false;
      mesh.frustumCulled = false;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((mat, i) => {
        if (!mat || (mat as THREE.Material).type.includes('Standard')) return;
        const old = mat as THREE.MeshPhongMaterial;
        const next = new THREE.MeshStandardMaterial({
          color: old.color ?? '#cccccc',
          map: old.map ?? null,
          roughness: 0.78,
          metalness: 0.04,
        });
        if (Array.isArray(mesh.material)) mesh.material[i] = next;
        else mesh.material = next;
      });
    }
    // Toe bases sit near the sole — ankles would sink the feet into the floor.
    if (!leftToe && /LeftToeBase|LeftToe_End/i.test(child.name)) leftToe = child;
    if (!rightToe && /RightToeBase|RightToe_End/i.test(child.name)) rightToe = child;
    if (!leftFoot && /LeftFoot/i.test(child.name) && !/Toe/i.test(child.name)) leftFoot = child;
    if (!rightFoot && /RightFoot/i.test(child.name) && !/Toe/i.test(child.name)) rightFoot = child;
  });

  const soles: Array<THREE.Object3D | null> = [leftToe ?? leftFoot, rightToe ?? rightFoot];
  const scratch = new THREE.Vector3();
  let minSole = Infinity;
  for (const sole of soles) {
    if (!sole) continue;
    sole.getWorldPosition(scratch);
    if (scratch.y < minSole) minSole = scratch.y;
  }
  if (Number.isFinite(minSole)) {
    root.position.y -= minSole;
  } else {
    const box2 = new THREE.Box3().setFromObject(root);
    const center = box2.getCenter(new THREE.Vector3());
    root.position.x -= center.x;
    root.position.z -= center.z;
    root.position.y -= box2.min.y;
  }

  return { root, leftToe: soles[0] ?? null, rightToe: soles[1] ?? null };
}

/** Night guard patrols the school corridor — PIR zone near center. */
export function GuardWalker({
  walking,
  corridorLength = CORRIDOR_LENGTH,
  floorY = CORRIDOR_FLOOR_Y,
  centerX = CORRIDOR_CENTER_X,
  startZ: startZProp,
  endZ: endZProp,
  loop = false,
  timeScale = 0.85,
  onEnterZone,
  onLeaveZone,
  onWalkComplete,
}: GuardWalkerProps) {
  const rootRef = useRef<THREE.Group>(null);
  const modelRef = useRef<THREE.Group>(null);
  const leftToeRef = useRef<THREE.Object3D | null>(null);
  const rightToeRef = useRef<THREE.Object3D | null>(null);
  const hipsRef = useRef<THREE.Object3D | null>(null);
  const scratch = useRef(new THREE.Vector3());
  const startTime = useRef<number | null>(null);
  const inZone = useRef(false);
  const leftZone = useRef(false);
  const completed = useRef(false);
  /** 1 = start→end (−Z), −1 = end→start (+Z). */
  const directionRef = useRef(1);
  const progressRef = useRef(0);

  const onEnterRef = useRef(onEnterZone);
  const onLeaveRef = useRef(onLeaveZone);
  const onCompleteRef = useRef(onWalkComplete);
  onEnterRef.current = onEnterZone;
  onLeaveRef.current = onLeaveZone;
  onCompleteRef.current = onWalkComplete;

  const pathStartZ = startZProp ?? corridorLength / 2 - 1.2;
  const pathEndZ = endZProp ?? -(corridorLength / 2 - 1.2);

  const guardFbx = useDiyCharacter(GUARD_MODEL_URL);
  const person = useMemo(() => {
    const prepared = prepareGuard(guardFbx);
    leftToeRef.current = prepared.leftToe;
    rightToeRef.current = prepared.rightToe;
    hipsRef.current = findHips(prepared.root);
    return prepared.root;
  }, [guardFbx]);

  const clips = useMemo(() => {
    return (guardFbx.animations ?? []).map((clip, i) => {
      const next = clip.clone();
      next.name = i === 0 ? 'walk' : `walk_${i}`;
      return next;
    });
  }, [guardFbx.animations]);

  const { actions } = useAnimations(clips, modelRef);

  useEffect(() => {
    if (!walking) {
      Object.values(actions).forEach((a) => a?.fadeOut(0.12));
      return;
    }

    const preferred = actions.walk ?? Object.values(actions)[0];
    if (!preferred) return;

    Object.values(actions).forEach((action) => {
      if (!action || action === preferred) return;
      action.fadeOut(0.12);
    });

    preferred.reset().fadeIn(0.1).play();
    preferred.setLoop(THREE.LoopRepeat, Infinity);
    preferred.timeScale = timeScale;
    return () => {
      preferred.fadeOut(0.06);
    };
  }, [actions, walking, timeScale]);

  useFrame(({ clock }, delta) => {
    const root = rootRef.current;
    const model = modelRef.current;
    if (!root) return;

    if (!walking) {
      root.visible = false;
      startTime.current = null;
      inZone.current = false;
      leftZone.current = false;
      completed.current = false;
      directionRef.current = 1;
      progressRef.current = 0;
      return;
    }

    if (startTime.current === null) {
      startTime.current = clock.getElapsedTime();
      inZone.current = false;
      leftZone.current = false;
      completed.current = false;
      directionRef.current = 1;
      progressRef.current = 0;
    }

    const span = pathStartZ - pathEndZ;
    let progress: number;

    if (loop) {
      progressRef.current += (delta / WALK_DURATION) * directionRef.current;
      if (progressRef.current >= 1) {
        progressRef.current = 1;
        directionRef.current = -1;
        inZone.current = false;
        leftZone.current = false;
      } else if (progressRef.current <= 0) {
        progressRef.current = 0;
        directionRef.current = 1;
        inZone.current = false;
        leftZone.current = false;
      }
      progress = progressRef.current;
    } else {
      progress = Math.min((clock.getElapsedTime() - startTime.current) / WALK_DURATION, 1);
    }

    const z = pathStartZ - progress * span;

    root.position.set(centerX, floorY, z);
    // Face travel direction: into hall outbound, back toward gate on return.
    root.rotation.y = directionRef.current > 0 ? Math.PI : 0;
    root.visible = true;

    if (!hipsRef.current) hipsRef.current = findHips(person);
    clearHipsRootMotionXZ(hipsRef.current);
    person.position.x = 0;
    person.position.z = 0;

    // Plant soles after mixer (same approach as motion-detection corridor — keeps guard visible).
    if (model) {
      let minToe = Infinity;
      for (const toe of [leftToeRef.current, rightToeRef.current]) {
        if (!toe) continue;
        toe.getWorldPosition(scratch.current);
        if (scratch.current.y < minToe) minToe = scratch.current.y;
      }
      if (Number.isFinite(minToe)) {
        model.position.y += floorY + SOLE_EPSILON - minToe;
        // Prevent runaway drift if a frame samples bad bone matrices.
        model.position.y = THREE.MathUtils.clamp(model.position.y, -0.2, 0.35);
      }
    }

    const zone = z > ZONE_Z.min && z < ZONE_Z.max;
    if (zone && !inZone.current) {
      inZone.current = true;
      queueMicrotask(() => onEnterRef.current?.());
    } else if (!zone && inZone.current && !leftZone.current) {
      leftZone.current = true;
      queueMicrotask(() => onLeaveRef.current?.());
    }

    if (!loop && progress >= 1 && !completed.current) {
      completed.current = true;
      root.visible = false;
      queueMicrotask(() => onCompleteRef.current?.());
    }
  });

  return (
    <group ref={rootRef} position={[centerX, floorY, pathStartZ]} visible={walking}>
      <group ref={modelRef}>
        <primitive object={person} />
      </group>
    </group>
  );
}
