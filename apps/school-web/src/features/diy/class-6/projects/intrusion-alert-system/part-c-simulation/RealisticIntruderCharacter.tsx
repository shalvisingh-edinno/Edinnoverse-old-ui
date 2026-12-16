'use client';

import { Suspense, useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { useAnimations } from '@react-three/drei';
import * as THREE from 'three';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { resolveModelUrl, useDiyCharacter } from '@/features/diy/shared/models';

/**
 * Ready Player Me + Mixamo:
 * - Walking (4).fbx → Walking.fbx
 * - Running Right Turn.fbx → Running.fbx
 *
 * Both FBXs stay mounted (no load hitch on swap), but only ONE is visible at a
 * time — never opacity-crossfade two skins (that looked like ghost duplicates).
 */
export const WALK_FBX_URL = '/models/intrusion-alert-system/Walking.fbx?v=cdn-s3-1';
export const RUN_FBX_URL = '/models/intrusion-alert-system/Running.fbx?v=cdn-s3-1';

const INTRUDER_HEIGHT = 1.78;
const SOLE_CLEARANCE = 0.04;
/** Ignore clip-loop wraps and noise when reading root-motion delta. */
const MAX_ROOT_STEP = 0.45;
/** Ease path speed for this many seconds after becoming the active loco. */
const STEP_RAMP_SEC = 0.28;

export interface IntruderStepRef {
  /** Distance the FBX root motion advanced this frame (meters). */
  applyStep: ((distanceMeters: number) => void) | null;
}

type LocoRole = 'walk' | 'run';

function findHips(root: THREE.Object3D): THREE.Object3D | null {
  let hips: THREE.Object3D | null = null;
  root.traverse((obj) => {
    if (!(obj as THREE.Bone).isBone) return;
    if (obj.name !== 'Hips') return;
    if (obj.children.some((c) => /Spine/i.test(c.name))) hips = obj;
    else if (!hips) hips = obj;
  });
  return hips;
}

function findSoles(root: THREE.Object3D) {
  let left: THREE.Object3D | null = null;
  let right: THREE.Object3D | null = null;
  root.traverse((child) => {
    if (!(child as THREE.Bone).isBone) return;
    if (!left && child.name === 'LeftToeBase') left = child;
    if (!right && child.name === 'RightToeBase') right = child;
  });
  if (!left || !right) {
    root.traverse((child) => {
      if (!(child as THREE.Bone).isBone) return;
      if (!left && child.name === 'LeftFoot') left = child;
      if (!right && child.name === 'RightFoot') right = child;
    });
  }
  return { left, right };
}

function prepareIntruder(source: THREE.Object3D, height: number) {
  const root = skeletonClone(source);
  root.position.set(0, 0, 0);
  root.rotation.set(0, 0, 0);
  root.scale.set(1, 1, 1);
  root.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  root.scale.setScalar(height / Math.max(size.y, 0.01));
  root.updateMatrixWorld(true);

  const grounded = new THREE.Box3().setFromObject(root);
  if (Number.isFinite(grounded.min.y)) {
    const center = grounded.getCenter(new THREE.Vector3());
    root.position.x -= center.x;
    root.position.z -= center.z;
    root.position.y -= grounded.min.y;
  }

  const hips = findHips(root);
  const bindHips = new THREE.Vector3();
  if (hips) bindHips.copy(hips.position);

  const soles = findSoles(root);

  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = false;
    mesh.frustumCulled = false;
    mesh.visible = true;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mats.forEach((mat, i) => {
      if (!mat || (mat as THREE.Material).type.includes('Standard')) return;
      const old = mat as THREE.MeshPhongMaterial;
      const next = new THREE.MeshStandardMaterial({
        color: old.color?.clone() ?? new THREE.Color('#cccccc'),
        map: old.map ?? null,
        normalMap: old.normalMap ?? null,
        roughness: 0.72,
        metalness: 0.04,
      });
      if (Array.isArray(mesh.material)) mesh.material[i] = next;
      else mesh.material = next;
    });
  });

  return { root, hips, bindHips, leftSole: soles.left, rightSole: soles.right };
}

function IntruderFbxBody({
  url,
  role,
  locoRef,
  floorY = 0,
  stepRef,
  holdRef,
}: {
  url: string;
  role: LocoRole;
  locoRef: MutableRefObject<LocoRole>;
  floorY?: number;
  stepRef?: MutableRefObject<IntruderStepRef>;
  holdRef?: MutableRefObject<boolean>;
}) {
  const modelRef = useRef<THREE.Group>(null);
  const hipsRef = useRef<THREE.Object3D | null>(null);
  const bindHipsRef = useRef(new THREE.Vector3());
  const leftSoleRef = useRef<THREE.Object3D | null>(null);
  const rightSoleRef = useRef<THREE.Object3D | null>(null);
  const scratch = useRef(new THREE.Vector3());
  const prevHipsLocal = useRef(new THREE.Vector3());
  const hasPrevHips = useRef(false);
  const wasActive = useRef(false);
  const rampT = useRef(0);

  const fbx = useDiyCharacter(resolveModelUrl(url));

  const person = useMemo(() => {
    const prepared = prepareIntruder(fbx, INTRUDER_HEIGHT);
    hipsRef.current = prepared.hips;
    bindHipsRef.current.copy(prepared.bindHips);
    leftSoleRef.current = prepared.leftSole;
    rightSoleRef.current = prepared.rightSole;
    hasPrevHips.current = false;
    return prepared.root;
  }, [fbx]);

  const clips = useMemo(() => {
    const usable = (fbx.animations ?? []).filter((c) => c.duration > 0.1);
    if (!usable.length) return [];
    const clip = usable[0]!.clone();
    clip.name = 'loco';
    return [clip];
  }, [fbx.animations]);

  const { actions } = useAnimations(clips, modelRef);
  const actionRef = useRef<THREE.AnimationAction | null>(null);

  // Keep both clips warm so the walk→run cut has no Suspense hitch.
  useEffect(() => {
    const loco = actions.loco ?? null;
    actionRef.current = loco;
    if (!loco) return;
    loco.reset().setLoop(THREE.LoopRepeat, Infinity).play();
    loco.timeScale = 1;
    loco.paused = false;
    return () => {
      loco.stop();
    };
  }, [actions, url]);

  useFrame((_, delta) => {
    const active = locoRef.current === role;
    const model = modelRef.current;
    if (model) model.visible = active;
    const clip = actionRef.current;
    if (clip && role === 'walk') {
      const hold = holdRef?.current ?? false;
      if (hold !== clip.paused) clip.paused = hold;
    }

    if (!active) {
      wasActive.current = false;
      hasPrevHips.current = false;
      return;
    }

    const dt = Math.min(delta, 0.05);
    if (!wasActive.current) {
      // Just became the visible loco — reset root-motion sampling + ease steps.
      hasPrevHips.current = false;
      rampT.current = 0;
      wasActive.current = true;
    }
    rampT.current = Math.min(STEP_RAMP_SEC, rampT.current + dt);
    const ramp = THREE.MathUtils.smoothstep(rampT.current / STEP_RAMP_SEC, 0, 1);

    const hips = hipsRef.current;
    if (hips) {
      if (hasPrevHips.current) {
        const localStep = hips.position.distanceTo(prevHipsLocal.current);
        const scale = model?.getWorldScale(scratch.current).x ?? 1;
        const step = localStep * Math.abs(scale) * ramp;
        if (step > 1e-5 && step < MAX_ROOT_STEP) {
          stepRef?.current.applyStep?.(step);
        }
      }
      prevHipsLocal.current.copy(hips.position);
      hasPrevHips.current = true;
      hips.position.copy(bindHipsRef.current);
    }

    if (!model) return;

    let minSole = Infinity;
    for (const sole of [leftSoleRef.current, rightSoleRef.current]) {
      if (!sole) continue;
      sole.getWorldPosition(scratch.current);
      if (scratch.current.y < minSole) minSole = scratch.current.y;
    }
    if (Number.isFinite(minSole)) {
      model.position.y += floorY + SOLE_CLEARANCE - minSole;
      model.position.y = THREE.MathUtils.clamp(model.position.y, -0.05, 0.45);
    }
  });

  return (
    <group ref={modelRef} visible={role === 'walk'}>
      <primitive object={person} />
    </group>
  );
}

export interface RealisticIntruderCharacterProps {
  active?: boolean;
  /** Buzzer on (at gate) / flee — shows Running.fbx only. */
  alarmActive?: boolean;
  floorY?: number;
  stepRef?: MutableRefObject<IntruderStepRef>;
  /** Freeze the walk once they have reached the room. */
  hold?: boolean;
}

/**
 * Walking.fbx on approach; Running.fbx when fleeing.
 * Both stay loaded; only the active one is visible (no ghost doubles).
 */
export function RealisticIntruderCharacter({
  active = false,
  alarmActive = false,
  floorY = 0,
  stepRef,
  hold = false,
}: RealisticIntruderCharacterProps) {
  const locoRef = useRef<LocoRole>('walk');
  const holdRef = useRef(hold);
  locoRef.current = active && alarmActive ? 'run' : 'walk';
  holdRef.current = hold;

  if (!active) return null;

  return (
    <Suspense fallback={null}>
      <IntruderFbxBody
        url={WALK_FBX_URL}
        role="walk"
        locoRef={locoRef}
        floorY={floorY}
        stepRef={stepRef}
        holdRef={holdRef}
      />
      <IntruderFbxBody
        url={RUN_FBX_URL}
        role="run"
        locoRef={locoRef}
        floorY={floorY}
        stepRef={stepRef}
      />
    </Suspense>
  );
}

export function preloadIntruderFbxs() {
  useDiyCharacter.preload(resolveModelUrl(WALK_FBX_URL));
  useDiyCharacter.preload(resolveModelUrl(RUN_FBX_URL));
}
