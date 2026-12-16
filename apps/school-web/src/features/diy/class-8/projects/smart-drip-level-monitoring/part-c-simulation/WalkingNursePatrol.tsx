'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Html, useAnimations } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { SMART_DRIP_MODELS } from './smartDripAssets';
import {
  buildNurseApproachRoute,
  buildNurseReturnRoute,
  FLOOR_Y,
  getWardBedSpot,
  NURSE_STATION_FACE_Y,
  NURSE_STATION_X,
  NURSE_STATION_Z,
} from './dripWardLayout';
import { useNurseWalkAudio } from './useNurseWalkAudio';
import { useDiyCharacter } from '@/features/diy/shared/models';

const NURSE_HEIGHT = 1.65;
/** World units / second — brisk ward walk so she reaches beds without lag. */
const WALK_SPEED = 1.2;
/**
 * Mixamo Standard Walk stride (metres per cycle) at NURSE_HEIGHT.
 * Must match WALK_SPEED so feet don't skate.
 */
const STRIDE_PER_CYCLE = 1.15;
const SOLE_EPSILON = 0.015;
/** Radians / second while pivoting — keep moving, don't freeze mid-aisle. */
const TURN_SPEED = 9;
const MIN_STAND_HOLD = 1.4;
const MAX_STAND_HOLD = 2.8;
/** Snap face and walk when the turn is small; only slow-turn for sharp corners. */
const SNAP_TURN_RAD = 0.55;

type PatrolPhase = 'idle' | 'walk' | 'turn' | 'waitRefill' | 'stand';

function findHips(root: THREE.Object3D | null): THREE.Object3D | null {
  if (!root) return null;
  let hips: THREE.Object3D | null = null;
  root.traverse((obj) => {
    if (hips) return;
    if (/mixamorighips|hips/i.test(obj.name)) hips = obj;
  });
  return hips;
}

function clearHipsRootMotionXZ(hips: THREE.Object3D | null) {
  if (!hips) return;
  hips.position.x = 0;
  hips.position.z = 0;
}

function pickWalkClip(clips: THREE.AnimationClip[]) {
  if (!clips.length) return null;
  const ranked = [...clips].sort((a, b) => {
    const score = (name: string) => {
      const n = name.toLowerCase();
      if (/standard.*walk|walk.*standard/.test(n)) return 4;
      if (n === 'walk' || n.includes('walking')) return 3;
      if (n.includes('walk')) return 2;
      return 1;
    };
    return score(b.name) - score(a.name);
  });
  return ranked[0] ?? clips[0]!;
}

/** Standing Torch Light (or any Mixamo standing clip) for refill at the drip. */
function pickStandingClip(clips: THREE.AnimationClip[]) {
  if (!clips.length) return null;
  const ranked = [...clips].sort((a, b) => {
    const score = (name: string) => {
      const n = name.toLowerCase();
      if (/torch|light|standing/.test(n)) return 5;
      if (/idle|stand/.test(n)) return 4;
      if (/walk/.test(n)) return 0;
      return 2;
    };
    return score(b.name) - score(a.name);
  });
  return ranked[0] ?? clips[0]!;
}

function walkAnimTimeScale(clipDuration: number) {
  if (clipDuration <= 0) return 1;
  // cycles/sec × clip length → playback rate so one stride matches WALK_SPEED
  const scale = (WALK_SPEED / STRIDE_PER_CYCLE) * clipDuration;
  return THREE.MathUtils.clamp(scale, 0.75, 1.45);
}

function travelYaw(from: THREE.Vector3, to: THREE.Vector3) {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  if (Math.abs(dx) + Math.abs(dz) < 0.001) return null;
  return Math.atan2(dx, dz);
}

function lerpAngle(from: number, to: number, t: number) {
  const delta = THREE.MathUtils.euclideanModulo(to - from + Math.PI, Math.PI * 2) - Math.PI;
  return from + delta * t;
}

function angleDelta(a: number, b: number) {
  return Math.abs(THREE.MathUtils.euclideanModulo(b - a + Math.PI, Math.PI * 2) - Math.PI);
}

function prepareNurse(source: THREE.Object3D, height = NURSE_HEIGHT) {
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
    root.position.x -= (box2.max.x + box2.min.x) / 2;
    root.position.z -= (box2.max.z + box2.min.z) / 2;
    root.position.y -= box2.min.y;
  }

  return { root, leftToe: soles[0] ?? null, rightToe: soles[1] ?? null };
}

/**
 * Nurse Priya — walks to empty drip, waits for Refill, plays standing-torch pose once.
 */
export function WalkingNursePatrol({
  alertBedId = null,
  nurseEnabled = false,
  refillRequest = 0,
  muted = false,
  home,
  onArrived,
  onRefillComplete,
  assistCloud = null,
}: {
  alertBedId?: string | null;
  /** After Send Nurse — respond to empty drips. */
  nurseEnabled?: boolean;
  /** Incremented when user taps Refill — plays standing pose at the bed. */
  refillRequest?: number;
  muted?: boolean;
  /** Where she waits. Class 8 uses the aisle station. */
  home?: { x: number; z: number; faceY: number };
  onArrived?: (bedId: string) => void;
  onRefillComplete?: (bedId: string) => string | null | void;
  /** Speech cloud shown once she is at the bed. */
  assistCloud?: string | null;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const modelRef = useRef<THREE.Group>(null);
  const leftToeRef = useRef<THREE.Object3D | null>(null);
  const rightToeRef = useRef<THREE.Object3D | null>(null);
  const hipsRef = useRef<THREE.Object3D | null>(null);
  const scratch = useRef(new THREE.Vector3());
  const phaseRef = useRef<PatrolPhase>('idle');
  const segmentTravelYaw = useRef(0);
  const turnTargetYaw = useRef(0);
  const dwellTimer = useRef(0);
  const homeX = home?.x ?? NURSE_STATION_X;
  const homeZ = home?.z ?? NURSE_STATION_Z;
  const homeFace = home?.faceY ?? NURSE_STATION_FACE_Y;
  const facingY = useRef(homeFace);
  const walkActionRef = useRef<THREE.AnimationAction | null>(null);
  const standActionRef = useRef<THREE.AnimationAction | null>(null);
  const walkClipDuration = useRef(1);
  const standClipDuration = useRef(2.5);
  const footstepsOnRef = useRef(false);
  const [footstepsOn, setFootstepsOn] = useState(false);
  const respondingTo = useRef<string | null>(null);
  const refillTarget = useRef<{ x: number; z: number; faceY: number; bedId: string } | null>(
    null,
  );
  /** Remaining aisle/head-rail points — never cut through beds. */
  const routeQueue = useRef<Array<{ x: number; z: number; faceY: number }>>([]);
  /** Standing pose plays once per refill click. */
  const standPlayedFor = useRef<string | null>(null);
  const lastRefillRequest = useRef(0);
  const arrivedNotifiedFor = useRef<string | null>(null);
  const refillCallbackSent = useRef(false);
  const segmentTo = useRef(new THREE.Vector3());
  const onRefillRef = useRef(onRefillComplete);
  onRefillRef.current = onRefillComplete;
  const onArrivedRef = useRef(onArrived);
  onArrivedRef.current = onArrived;

  useNurseWalkAudio(footstepsOn, muted);

  const syncFootsteps = (moving: boolean) => {
    if (footstepsOnRef.current === moving) return;
    footstepsOnRef.current = moving;
    setFootstepsOn(moving);
  };

  const standingFbx = useDiyCharacter(SMART_DRIP_MODELS.nurseStanding);
  const walkFbx = useDiyCharacter(SMART_DRIP_MODELS.nurseWalking);

  // Walk FBX owns the skinned mesh — walk clip binds cleanly (no skate from
  // retargeting onto a different Mixamo bind pose). Standing clip shares Mixamo bones.
  const person = useMemo(() => {
    const prepared = prepareNurse(walkFbx);
    leftToeRef.current = prepared.leftToe;
    rightToeRef.current = prepared.rightToe;
    hipsRef.current = findHips(prepared.root);
    return prepared.root;
  }, [walkFbx]);

  const clips = useMemo(() => {
    const walkSrc = pickWalkClip(walkFbx.animations ?? []);
    const standSrc =
      pickStandingClip(standingFbx.animations ?? []) ?? standingFbx.animations?.[0] ?? null;
    const out: THREE.AnimationClip[] = [];
    if (walkSrc) {
      const walk = walkSrc.clone();
      walk.name = 'walk';
      walkClipDuration.current = Math.max(walk.duration, 0.5);
      out.push(walk);
    }
    if (standSrc) {
      const stand = standSrc.clone();
      stand.name = 'stand';
      standClipDuration.current = Math.max(stand.duration, MIN_STAND_HOLD);
      out.push(stand);
    }
    return out;
  }, [standingFbx.animations, walkFbx.animations]);

  const { actions } = useAnimations(clips, modelRef);

  useEffect(() => {
    const walk = actions.walk ?? null;
    const stand = actions.stand ?? null;
    walkActionRef.current = walk;
    standActionRef.current = stand;
    if (walk) {
      walk.reset().play();
      walk.setLoop(THREE.LoopRepeat, Infinity);
      walk.timeScale = 0;
      walk.weight = 1;
    }
    if (stand) {
      stand.reset().play();
      stand.setLoop(THREE.LoopOnce, 1);
      stand.clampWhenFinished = true;
      stand.timeScale = 0;
      stand.weight = 0;
    }
    return () => {
      walk?.fadeOut(0.1);
      stand?.fadeOut(0.1);
      walkActionRef.current = null;
      standActionRef.current = null;
    };
  }, [actions]);

  const plantFeet = (model: THREE.Group) => {
    let minToe = Infinity;
    for (const toe of [leftToeRef.current, rightToeRef.current]) {
      if (!toe) continue;
      toe.getWorldPosition(scratch.current);
      if (scratch.current.y < minToe) minToe = scratch.current.y;
    }
    if (Number.isFinite(minToe)) {
      model.position.y += FLOOR_Y + SOLE_EPSILON - minToe;
      model.position.y = THREE.MathUtils.clamp(model.position.y, -0.2, 0.35);
    }
  };

  const setWalkAnim = (on: boolean) => {
    const walkAction = walkActionRef.current;
    const standAction = standActionRef.current;
    if (standAction) {
      standAction.weight = 0;
      standAction.timeScale = 0;
      standAction.paused = true;
    }
    if (!walkAction) return;
    walkAction.enabled = true;
    walkAction.weight = 1;
    if (on) {
      walkAction.paused = false;
      if (!walkAction.isRunning()) walkAction.reset().play();
      walkAction.setLoop(THREE.LoopRepeat, Infinity);
      walkAction.timeScale = walkAnimTimeScale(walkClipDuration.current);
    } else {
      // Planted stance — don't freeze mid-stride (reads as slide/glitch)
      walkAction.timeScale = 0;
      walkAction.paused = true;
      walkAction.time = 0;
    }
  };

  const playStandingAnim = () => {
    const walkAction = walkActionRef.current;
    const standAction = standActionRef.current;
    if (walkAction) {
      walkAction.timeScale = 0;
      walkAction.weight = 0;
    }
    if (!standAction) {
      return Math.min(Math.max(standClipDuration.current, MIN_STAND_HOLD), MAX_STAND_HOLD);
    }
    standAction.reset();
    standAction.setLoop(THREE.LoopOnce, 1);
    standAction.clampWhenFinished = true;
    standAction.enabled = true;
    standAction.paused = false;
    standAction.weight = 1;
    standAction.timeScale = 1;
    standAction.play();
    return Math.min(Math.max(standAction.getClip().duration, MIN_STAND_HOLD), MAX_STAND_HOLD);
  };

  const finishWalkSegment = () => {
    if (refillTarget.current && respondingTo.current) {
      advanceRouteOrBend();
    } else if (routeQueue.current.length) {
      advanceRouteOrBend();
    } else {
      const root = rootRef.current;
      if (root) {
        root.position.set(homeX, FLOOR_Y, homeZ);
        root.rotation.y = homeFace;
      }
      phaseRef.current = 'idle';
      setWalkAnim(false);
    }
  };

  const beginWalkSegment = (from: THREE.Vector3, to: THREE.Vector3) => {
    const yaw = travelYaw(from, to);
    segmentTo.current.copy(to);
    segmentTravelYaw.current = yaw ?? facingY.current;

    // Already at target — skip tiny segments so she never "walks in place"
    if (from.distanceTo(to) < 0.04) {
      if (rootRef.current) {
        rootRef.current.position.set(to.x, FLOOR_Y, to.z);
      }
      if (yaw !== null) {
        facingY.current = yaw;
        if (rootRef.current) rootRef.current.rotation.y = yaw;
      }
      finishWalkSegment();
      return;
    }

    if (yaw !== null && angleDelta(facingY.current, yaw) > SNAP_TURN_RAD) {
      // Sharp corner — pivot while still walking (no freeze / late start)
      turnTargetYaw.current = yaw;
      phaseRef.current = 'turn';
      setWalkAnim(true);
      return;
    }

    if (yaw !== null) {
      facingY.current = yaw;
      if (rootRef.current) rootRef.current.rotation.y = yaw;
    }

    phaseRef.current = 'walk';
    setWalkAnim(true);
  };

  const advanceRouteOrBend = () => {
    const root = rootRef.current;
    if (!root) return;

    const next = routeQueue.current.shift();
    if (next) {
      beginWalkSegment(
        root.position.clone(),
        new THREE.Vector3(next.x, FLOOR_Y, next.z),
      );
      return;
    }

    // Arrived at bed head — wait for Refill click (do not play standing pose yet)
    const target = refillTarget.current;
    if (!target) {
      phaseRef.current = 'idle';
      setWalkAnim(false);
      return;
    }
    root.position.set(target.x, FLOOR_Y, target.z);
    root.rotation.y = target.faceY;
    facingY.current = target.faceY;
    phaseRef.current = 'waitRefill';
    setWalkAnim(false);
    if (arrivedNotifiedFor.current !== target.bedId) {
      arrivedNotifiedFor.current = target.bedId;
      onArrivedRef.current?.(target.bedId);
    }
  };

  const startStandingForRefill = () => {
    const target = refillTarget.current;
    const root = rootRef.current;
    if (!target || !root) return;
    if (standPlayedFor.current === target.bedId) return;
    if (phaseRef.current === 'stand') return;

    root.position.set(target.x, FLOOR_Y, target.z);
    root.rotation.y = target.faceY;
    facingY.current = target.faceY;
    standPlayedFor.current = target.bedId;
    refillCallbackSent.current = false;
    standClipDuration.current = playStandingAnim();
    phaseRef.current = 'stand';
    dwellTimer.current = 0;
  };

  const startResponseToBed = (bedId: string) => {
    const spot = getWardBedSpot(bedId);
    if (!spot || !rootRef.current) return;
    if (
      respondingTo.current === bedId &&
      (phaseRef.current === 'walk' ||
        phaseRef.current === 'turn' ||
        phaseRef.current === 'waitRefill' ||
        phaseRef.current === 'stand')
    ) {
      return;
    }

    respondingTo.current = bedId;
    standPlayedFor.current = null;
    refillCallbackSent.current = false;
    arrivedNotifiedFor.current = null;
    refillTarget.current = {
      bedId,
      x: spot.nurseStop.x,
      z: spot.nurseStop.z,
      faceY: spot.nurseStop.faceY,
    };

    const from = rootRef.current.position;
    const route = buildNurseApproachRoute(from.x, from.z, bedId);
    routeQueue.current = route.length
      ? route
      : [{ x: spot.nurseStop.x, z: spot.nurseStop.z, faceY: spot.nurseStop.faceY }];
    advanceRouteOrBend();
  };

  useFrame((_, delta) => {
    const root = rootRef.current;
    const model = modelRef.current;
    if (!root) return;

    if (!hipsRef.current) hipsRef.current = findHips(person);
    clearHipsRootMotionXZ(hipsRef.current);
    person.position.x = 0;
    person.position.z = 0;

    // Wait at nurse station until Send Nurse
    if (!nurseEnabled) {
      phaseRef.current = 'idle';
      root.position.set(homeX, FLOOR_Y, homeZ);
      root.rotation.y = homeFace;
      facingY.current = homeFace;
      setWalkAnim(false);
      respondingTo.current = null;
      refillTarget.current = null;
      routeQueue.current = [];
      standPlayedFor.current = null;
      arrivedNotifiedFor.current = null;
      refillCallbackSent.current = false;
      lastRefillRequest.current = refillRequest;
      if (model) plantFeet(model);
      syncFootsteps(false);
      return;
    }

    // Refill button — keep request pending until at bed; standing pose once
    if (refillRequest > lastRefillRequest.current) {
      if (phaseRef.current === 'waitRefill' && refillTarget.current) {
        lastRefillRequest.current = refillRequest;
        startStandingForRefill();
      }
      // else: do not consume — wait until nurse reaches waitRefill
    }

    // Between jobs, a call sends her out from wherever she is. Do not interrupt a bed she is already walking to.
    if (
      alertBedId &&
      respondingTo.current == null &&
      (phaseRef.current === 'idle' || phaseRef.current === 'walk' || phaseRef.current === 'turn')
    ) {
      startResponseToBed(alertBedId);
    } else if (phaseRef.current === 'idle' && !alertBedId) {
      root.position.set(homeX, FLOOR_Y, homeZ);
      root.rotation.y = homeFace;
      facingY.current = homeFace;
      setWalkAnim(false);
    }

    if (phaseRef.current === 'turn') {
      // Pivot toward segment while advancing — no in-place freeze
      const stepTurn = Math.min(1, delta * TURN_SPEED);
      facingY.current = lerpAngle(facingY.current, turnTargetYaw.current, stepTurn);
      root.rotation.y = facingY.current;

      const to = segmentTo.current;
      const dx = to.x - root.position.x;
      const dz = to.z - root.position.z;
      const rem = Math.hypot(dx, dz);
      const step = WALK_SPEED * delta;

      if (rem <= step || rem < 0.03) {
        root.position.set(to.x, FLOOR_Y, to.z);
        facingY.current = turnTargetYaw.current;
        root.rotation.y = turnTargetYaw.current;
        segmentTravelYaw.current = turnTargetYaw.current;
        finishWalkSegment();
      } else {
        root.position.x += (dx / rem) * step;
        root.position.z += (dz / rem) * step;
        root.position.y = FLOOR_Y;
        const walkAction = walkActionRef.current;
        if (walkAction) {
          walkAction.timeScale = walkAnimTimeScale(walkClipDuration.current);
        }
        if (angleDelta(facingY.current, turnTargetYaw.current) < 0.06) {
          facingY.current = turnTargetYaw.current;
          root.rotation.y = turnTargetYaw.current;
          segmentTravelYaw.current = turnTargetYaw.current;
          phaseRef.current = 'walk';
          setWalkAnim(true);
        }
      }
    } else if (phaseRef.current === 'waitRefill') {
      setWalkAnim(false);
      const target = refillTarget.current;
      if (target) {
        root.position.set(target.x, FLOOR_Y, target.z);
        root.rotation.y = target.faceY;
        facingY.current = target.faceY;
      }
    } else if (phaseRef.current === 'stand') {
      dwellTimer.current += delta;
      const target = refillTarget.current;
      if (target) {
        root.position.set(target.x, FLOOR_Y, target.z);
        root.rotation.y = target.faceY;
        facingY.current = target.faceY;
      }
      const hold = Math.min(Math.max(standClipDuration.current, MIN_STAND_HOLD), MAX_STAND_HOLD);
      if (dwellTimer.current >= hold && target && !refillCallbackSent.current) {
        refillCallbackSent.current = true;
        const bedId = target.bedId;
        const standAction = standActionRef.current;
        if (standAction) {
          standAction.paused = true;
          standAction.timeScale = 0;
          standAction.weight = 0;
          standAction.stop();
        }
        respondingTo.current = null;
        refillTarget.current = null;
        routeQueue.current = [];
        arrivedNotifiedFor.current = null;
        dwellTimer.current = 0;
        setWalkAnim(false);
        const nextBed = onRefillRef.current?.(bedId);
        if (nextBed) {
          startResponseToBed(nextBed);
        } else {
          routeQueue.current = buildNurseReturnRoute(
            root.position.x,
            root.position.z,
            homeX,
            homeZ,
            homeFace,
          );
          advanceRouteOrBend();
        }
      }
    } else if (phaseRef.current === 'walk') {
      // Constant velocity; timeScale matched to stride so feet plant with travel
      const to = segmentTo.current;
      const dx = to.x - root.position.x;
      const dz = to.z - root.position.z;
      const rem = Math.hypot(dx, dz);
      const step = WALK_SPEED * Math.min(delta, 0.05);

      if (rem <= step || rem < 0.03) {
        root.position.set(to.x, FLOOR_Y, to.z);
        root.rotation.y = segmentTravelYaw.current;
        facingY.current = segmentTravelYaw.current;
        finishWalkSegment();
      } else {
        root.position.x += (dx / rem) * step;
        root.position.z += (dz / rem) * step;
        root.position.y = FLOOR_Y;
        root.rotation.y = segmentTravelYaw.current;
        facingY.current = segmentTravelYaw.current;
        const walkAction = walkActionRef.current;
        if (walkAction) {
          const want = walkAnimTimeScale(walkClipDuration.current);
          if (walkAction.timeScale !== want || !walkAction.isRunning()) {
            setWalkAnim(true);
          }
        }
      }
    }

    if (model) plantFeet(model);
    syncFootsteps(phaseRef.current === 'walk' || phaseRef.current === 'turn');
  });

  return (
    <group
      ref={rootRef}
      position={[homeX, FLOOR_Y, homeZ]}
      rotation={[0, homeFace, 0]}
    >
      <group ref={modelRef}>
        <primitive object={person} />
      </group>
      {assistCloud ? (
        <Html
          position={[0.12, NURSE_HEIGHT - 0.08, 0]}
          sprite
          occlude={false}
          distanceFactor={2.2}
          zIndexRange={[100000, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div
            style={{
              position: 'relative',
              transform: 'translate(-50%, -100%)',
              marginBottom: 2,
              padding: '6px 10px',
              background: '#ffffff',
              color: '#0f172a',
              borderRadius: 14,
              fontFamily: 'system-ui, sans-serif',
              fontSize: 13,
              fontWeight: 800,
              lineHeight: 1.15,
              whiteSpace: 'nowrap',
              boxShadow: '0 6px 14px rgba(15, 23, 42, 0.4)',
              border: '2px solid #cbd5e1',
            }}
          >
            {assistCloud}
            <span
              style={{
                position: 'absolute',
                left: '50%',
                bottom: -6,
                width: 10,
                height: 10,
                background: '#ffffff',
                borderRight: '2px solid #cbd5e1',
                borderBottom: '2px solid #cbd5e1',
                transform: 'translateX(-50%) rotate(45deg)',
              }}
            />
          </div>
        </Html>
      ) : null}
    </group>
  );
}

useDiyCharacter.preload(SMART_DRIP_MODELS.nurseStanding);
useDiyCharacter.preload(SMART_DRIP_MODELS.nurseWalking);
