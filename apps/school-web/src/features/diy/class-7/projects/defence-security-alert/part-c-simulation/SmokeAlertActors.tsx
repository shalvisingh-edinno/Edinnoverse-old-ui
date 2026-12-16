'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text, useAnimations } from '@react-three/drei';

import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { SmokePhase } from './smokeAlertTypes';
import { useDiyGltf } from '@/features/diy/shared/models';

/**
 * Bunker deck height. The room floor is a flat 11.4 m slab, and the base's
 * terrain ramps from 0.52 at the gate up to ~0.69 at the far end of that
 * footprint, so the deck has to clear 0.69 or the ramp erupts through the
 * floor. Everything standing on the deck uses this; the courtyard concrete
 * outside sits lower at COURTYARD_Y.
 */
export const ACTOR_SURFACE_Y = 0.78;
/** Flat courtyard concrete on military_base.glb (measured by raycast sampling). */
export const COURTYARD_Y = 0.52;
/** Narrow point just outside the open door (world space) — only used briefly while entering */
const DOOR_THRESHOLD: [number, number, number] = [0, ACTOR_SURFACE_Y, 0.35];

const POLISH_SOLDIER_URL = '/models/defence-security-alert/polish_soldier.glb';
const SOLDIER_URL = '/models/defence-security-alert/soldier.glb';
/** Same walk clip as the automatic-dustbin man — used only as an animation donor (never shown). */
const WALK_DONOR_URL = '/models/common/bearded_man_-_low_poly_animated.glb';


/** Stable identity so non-retargeting roles never build a mixer. */
const EMPTY_CLIPS: THREE.AnimationClip[] = [];

type WalkBoneMap = { src: string; dst: string; sign?: number; weight?: number };

/** Mixamo (dustbin man) → polish_soldier bone pairs */
const POLISH_WALK_BONE_MAP: WalkBoneMap[] = [
  { src: 'mixamorig:LeftUpLeg_58', dst: 'Bone.007_base_soldier1', sign: 1, weight: 1 },
  { src: 'mixamorig:LeftLeg_57', dst: 'Bone.008_base_soldier1', sign: 1, weight: 1 },
  { src: 'mixamorig:LeftFoot_56', dst: 'Bone.009_base_soldier1', sign: 1, weight: 0.7 },
  { src: 'mixamorig:RightUpLeg_63', dst: 'Bone.010_base_soldier1', sign: 1, weight: 1 },
  { src: 'mixamorig:RightLeg_62', dst: 'Bone.011_base_soldier1', sign: 1, weight: 1 },
  { src: 'mixamorig:RightFoot_61', dst: 'Bone.012_base_soldier1', sign: 1, weight: 0.7 },
  { src: 'mixamorig:LeftArm_25', dst: 'Bone.004_base_soldier1', sign: 1, weight: 0.85 },
  { src: 'mixamorig:RightArm_49', dst: 'Bone.035_base_soldier1', sign: 1, weight: 0.85 },
];

function findBone(root: THREE.Object3D, name: string): THREE.Bone | null {
  let found: THREE.Bone | null = null;
  root.traverse((obj) => {
    if (found) return;
    const bone = obj as THREE.Bone;
    if (bone.isBone && bone.name === name) found = bone;
  });
  if (found) return found;
  const byName = root.getObjectByName(name);
  return (byName as THREE.Bone) ?? null;
}

function useSoldierModel(url: string, targetHeight: number, skinned: boolean) {
  const { scene } = useDiyGltf(url);
  return useMemo(() => {
    const clone = skinned ? cloneSkinned(scene) : scene.clone(true);
    clone.scale.setScalar(1);
    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    clone.updateMatrixWorld(true);

    clone.traverse((child) => {
      const skinnedMesh = child as THREE.SkinnedMesh;
      if (skinnedMesh.isSkinnedMesh) {
        skinnedMesh.skeleton?.bones.forEach((b) => b.updateMatrixWorld(true));
        skinnedMesh.computeBoundingBox?.();
      }
    });
    clone.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const height = Math.max(size.y, 0.001);
    clone.scale.setScalar(targetHeight / height);
    clone.updateMatrixWorld(true);

    clone.traverse((child) => {
      const skinnedMesh = child as THREE.SkinnedMesh;
      if (skinnedMesh.isSkinnedMesh) {
        skinnedMesh.skeleton?.bones.forEach((b) => b.updateMatrixWorld(true));
      }
    });
    clone.updateMatrixWorld(true);

    const fitted = new THREE.Box3().setFromObject(clone);
    const center = fitted.getCenter(new THREE.Vector3());
    clone.position.x -= center.x;
    clone.position.z -= center.z;
    clone.position.y -= fitted.min.y;
    clone.position.y += 0.02;

    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;
      }
    });
    return clone;
  }, [scene, targetHeight, skinned]);
}

type RetargetLink = {
  src: THREE.Bone;
  dst: THREE.Bone;
  restSrc: THREE.Quaternion;
  restDst: THREE.Quaternion;
  sign: number;
  weight: number;
  /** Local axis to apply the Mixamo swing on the destination bone */
  axis: 'x' | 'z';
};

/**
 * Visible soldier GLB + the automatic-dustbin man's Mixamo `walk` clip.
 * Coast-guard uses the same walk action/timing as Aarav walking to the dustbin.
 */
function MilitaryCharacter({
  role,
  walking = false,
  running = false,
}: {
  role: 'vikram' | 'officer' | 'soldier';
  walking?: boolean;
  running?: boolean;
  cheering?: boolean;
  alert?: boolean;
}) {
  const donorRoot = useRef<THREE.Group>(null);
  const bob = useRef<THREE.Group>(null);
  const links = useRef<RetargetLink[]>([]);
  const hipsBone = useRef<THREE.Bone | null>(null);
  const qDelta = useRef(new THREE.Quaternion());
  const qTmp = useRef(new THREE.Quaternion());
  const euler = useRef(new THREE.Euler());
  const axisX = useRef(new THREE.Vector3(1, 0, 0));
  const axisZ = useRef(new THREE.Vector3(0, 0, 1));

  const useRetarget = role !== 'soldier';
  const modelUrl = useRetarget ? POLISH_SOLDIER_URL : SOLDIER_URL;
  const boneMap = POLISH_WALK_BONE_MAP;
  const destAxis: 'x' | 'z' = 'x';
  const model = useSoldierModel(modelUrl, useRetarget ? 1.85 : 1.78, useRetarget);

  const { scene: donorScene, animations: donorAnims } = useDiyGltf(WALK_DONOR_URL);
  // Only retargeting roles read the donor skeleton. Cloning it for the rest
  // meant six extra skinned clones plus six animation mixers per scene.
  const donor = useMemo(() => {
    if (!useRetarget) return null;
    const clone = cloneSkinned(donorScene);
    clone.visible = false;
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.visible = false;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
      }
    });
    return clone;
  }, [donorScene, useRetarget]);

  const { actions } = useAnimations(useRetarget ? donorAnims : EMPTY_CLIPS, donorRoot);

  useEffect(() => {
    if (!useRetarget || !donor) {
      links.current = [];
      return;
    }
    const next: RetargetLink[] = [];
    for (const map of boneMap) {
      const src = findBone(donor, map.src);
      const dst = findBone(model, map.dst);
      if (!src || !dst) continue;
      next.push({
        src,
        dst,
        restSrc: src.quaternion.clone(),
        restDst: dst.quaternion.clone(),
        sign: map.sign ?? 1,
        weight: map.weight ?? 1,
        axis: destAxis,
      });
    }
    links.current = next;
    hipsBone.current = findBone(donor, 'mixamorig:Hips_64');
  }, [donor, model, useRetarget, boneMap, destAxis]);

  useEffect(() => {
    if (!useRetarget) return;
    // Same playback as DustbinActors ResidentFigure walk → dustbin
    const walk = actions.walk;
    const idle = actions.idle;
    const preferred = walking || running ? walk : idle;
    if (!preferred) return;

    Object.values(actions).forEach((action) => {
      if (!action || action === preferred) return;
      action.fadeOut(0.15);
    });

    preferred.reset().fadeIn(0.12).play();
    preferred.setLoop(THREE.LoopRepeat, Infinity);
    preferred.clampWhenFinished = false;
    preferred.timeScale = running ? 1.25 : walking ? 1.1 : 1;
    preferred.paused = false;
  }, [actions, walking, running, useRetarget]);

  useFrame(() => {
    if (!useRetarget) return;

    // Match dustbin man hip bob while the shared walk clip plays
    if (bob.current) {
      if ((walking || running) && hipsBone.current) {
        bob.current.position.y = Math.max(0, (hipsBone.current.position.y - 1) * 0.025);
      } else {
        bob.current.position.y = THREE.MathUtils.lerp(bob.current.position.y, 0, 0.2);
      }
    }

    if (!(walking || running) || links.current.length === 0) {
      for (const link of links.current) {
        link.dst.quaternion.copy(link.restDst);
      }
      return;
    }

    // Copy the dustbin-man walk limb swing onto this soldier's bones
    for (const link of links.current) {
      qDelta.current.copy(link.restSrc).invert().multiply(link.src.quaternion);
      euler.current.setFromQuaternion(qDelta.current, 'XYZ');
      // Mixamo walk stride lives mainly on local X — same signal Aarav uses toward the bin
      const swing = euler.current.x * link.sign * link.weight;
      const axis = link.axis === 'z' ? axisZ.current : axisX.current;
      qTmp.current.setFromAxisAngle(axis, swing);
      link.dst.quaternion.copy(link.restDst).multiply(qTmp.current);
    }
  });

  return (
    <group>
      {useRetarget && donor && (
        <group ref={donorRoot} visible={false} position={[0, -50, 0]}>
          <primitive object={donor} />
        </group>
      )}
      <group ref={bob}>
        <group rotation={[0, useRetarget ? 0 : Math.PI, 0]}>
          <primitive object={model} />
        </group>
      </group>
    </group>
  );
}

type Vec3Tuple = [number, number, number];

/**
 * Path: home → unique approach spot (spread in front of door) → door threshold → interior spot.
 * While door is closed they wait at their own approach spot (no stacking).
 * After door opens they enter one-by-one using entryDelay.
 */
function MobileActor({
  home,
  approachSpot,
  bunkerSpot,
  phase,
  doorOpen,
  role,
  label,
  labelColor,
  inspectsRoom = false,
  entryDelay = 0,
}: {
  home: Vec3Tuple;
  approachSpot: Vec3Tuple;
  bunkerSpot: Vec3Tuple;
  phase: SmokePhase;
  doorOpen: boolean;
  role: 'vikram' | 'officer' | 'soldier';
  label?: string;
  labelColor?: string;
  inspectsRoom?: boolean;
  /** Seconds to wait after door opens before this actor starts entering */
  entryDelay?: number;
}) {
  const root = useRef<THREE.Group>(null);
  const progress = useRef(0);
  const enterWait = useRef(0);
  const prevPos = useRef(new THREE.Vector3(...home));
  const homeVec = useRef(new THREE.Vector3(...home));
  const approachVec = useRef(new THREE.Vector3(...approachSpot));
  const insideVec = useRef(new THREE.Vector3(...bunkerSpot));
  const thresholdVec = useRef(new THREE.Vector3(...DOOR_THRESHOLD));
  const initialized = useRef(false);
  const doorWasOpen = useRef(false);

  useEffect(() => {
    homeVec.current.set(...home);
    approachVec.current.set(...approachSpot);
    insideVec.current.set(...bunkerSpot);
  }, [home, approachSpot, bunkerSpot]);

  useEffect(() => {
    if (phase === 'idle') {
      progress.current = 0;
      enterWait.current = 0;
      initialized.current = false;
      doorWasOpen.current = false;
    }
  }, [phase]);

  useFrame((_, delta) => {
    if (!root.current) return;

    if (!initialized.current) {
      root.current.position.set(home[0], ACTOR_SURFACE_Y, home[2]);
      prevPos.current.set(home[0], ACTOR_SURFACE_Y, home[2]);
      initialized.current = true;
    }

    const inspecting = phase === 'inspecting' && inspectsRoom;
    const rushing = phase === 'alert';
    const inside = phase === 'cleared' || phase === 'complete';

    // Reset stagger timer when door first opens during a rush
    if (doorOpen && !doorWasOpen.current) {
      enterWait.current = 0;
    }
    doorWasOpen.current = doorOpen;

    // Progress: 0 home → 0.5 approach (spread) → 0.65 threshold → 1 inside
    let targetProgress = 0;
    if (inspecting) {
      targetProgress = doorOpen ? 0.85 : 0.5;
    } else if (rushing) {
      if (!doorOpen) {
        targetProgress = 0.5; // wait at unique approach spot
      } else {
        enterWait.current += delta;
        targetProgress = enterWait.current >= entryDelay ? 1 : 0.5;
      }
    } else if (inside) {
      targetProgress = 1;
    }

    const speed =
      rushing && progress.current < 0.5
        ? 0.65
        : rushing && doorOpen && progress.current >= 0.5
          ? 0.48
          : inspecting
            ? 0.4
            : inside
              ? 0.38
              : 2.8;

    if (progress.current < targetProgress) {
      progress.current = Math.min(targetProgress, progress.current + delta * speed);
    } else if (phase === 'idle' || (phase === 'monitoring' && !inspecting)) {
      progress.current = THREE.MathUtils.lerp(progress.current, 0, delta * 2.2);
    }

    const p = progress.current;
    const pos = root.current.position;

    if (p <= 0.5) {
      // Home → unique approach spot (soldiers stay separated)
      pos.lerpVectors(homeVec.current, approachVec.current, p / 0.5);
    } else if (p <= 0.65) {
      // Approach → door threshold (file through doorway)
      const t = (p - 0.5) / 0.15;
      pos.lerpVectors(approachVec.current, thresholdVec.current, t);
    } else {
      // Threshold → unique interior spot
      const t = (p - 0.65) / 0.35;
      pos.lerpVectors(thresholdVec.current, insideVec.current, t);
    }
    // Keep feet on the military-base deck (path waypoints use y=0)
    pos.y = ACTOR_SURFACE_Y;

    const dx = pos.x - prevPos.current.x;
    const dz = pos.z - prevPos.current.z;
    if (dx * dx + dz * dz > 1e-6) {
      const yaw = Math.atan2(dx, dz);
      root.current.rotation.y = THREE.MathUtils.lerp(root.current.rotation.y, yaw, 0.2);
    } else if (p >= 0.5 && p < 0.52) {
      // Face the door while waiting
      root.current.rotation.y = THREE.MathUtils.lerp(root.current.rotation.y, Math.PI, 0.08);
    }
    prevPos.current.copy(pos);
  });

  const isInspecting = phase === 'inspecting' && inspectsRoom;
  const rushing = phase === 'alert';
  const running = rushing && !doorOpen;
  const walking = (isInspecting && doorOpen) || (rushing && doorOpen) || phase === 'cleared';
  const cheering = phase === 'complete';
  const settledInside = phase === 'cleared' || phase === 'complete';

  return (
    <group ref={root}>
      <MilitaryCharacter
        role={role}
        walking={walking}
        running={running}
        cheering={cheering}
        alert={settledInside && !cheering}
      />
      {label && (
        <Text position={[0, 1.95, 0]} fontSize={0.07} color={labelColor ?? '#e2e8f0'} anchorX="center">
          {label}
        </Text>
      )}
    </group>
  );
}

export function VikramActor({ phase, doorOpen }: { phase: SmokePhase; doorOpen: boolean; alert?: boolean }) {
  return (
    <MobileActor
      home={[-4.2, 0, 4.9]}
      approachSpot={[-2.2, 0, 3.6]}
      bunkerSpot={[0.55, 0, -1.6]}
      phase={phase}
      doorOpen={doorOpen}
      role="vikram"
      label="Vikram"
      labelColor="#bef264"
      entryDelay={0.15}
    />
  );
}

export function OfficerActor({ phase, doorOpen }: { phase: SmokePhase; doorOpen: boolean; alert?: boolean }) {
  return (
    <MobileActor
      home={[-2.6, 0, 5.0]}
      approachSpot={[-0.4, 0, 3.8]}
      bunkerSpot={[-0.55, 0, -1.7]}
      phase={phase}
      doorOpen={doorOpen}
      role="officer"
      label="Officer"
      labelColor="#d9f99d"
      inspectsRoom
      entryDelay={0}
    />
  );
}

/** Spread homes + approach spots so the squad never stacks on / blocks the room */
const PATROL_ROUTES: {
  home: Vec3Tuple;
  approachSpot: Vec3Tuple;
  bunkerSpot: Vec3Tuple;
  entryDelay: number;
}[] = [
  { home: [4.6, 0, 5.0], approachSpot: [2.4, 0, 3.5], bunkerSpot: [0.85, 0, -2.0], entryDelay: 0.45 },
  { home: [5.2, 0, 3.2], approachSpot: [2.8, 0, 4.0], bunkerSpot: [-0.7, 0, -2.1], entryDelay: 0.75 },
  { home: [-4.8, 0, 4.0], approachSpot: [-2.6, 0, 3.9], bunkerSpot: [0.2, 0, -2.3], entryDelay: 1.05 },
];

export function PatrolSquad({ phase, doorOpen }: { phase: SmokePhase; doorOpen: boolean; alert?: boolean }) {
  return (
    <>
      {PATROL_ROUTES.map((route, i) => (
        <MobileActor
          key={i}
          home={route.home}
          approachSpot={route.approachSpot}
          bunkerSpot={route.bunkerSpot}
          phase={phase}
          doorOpen={doorOpen}
          role="soldier"
          entryDelay={route.entryDelay}
        />
      ))}
    </>
  );
}

/**
 * Army men stationed inside the room at all times. Spots avoid the bed
 * (front-left), the stairs, and the sensor bench so nothing intersects.
 */
const ROOM_GUARD_POSTS: { position: Vec3Tuple; yaw: number; label?: string }[] = [
  { position: [2.6, ACTOR_SURFACE_Y, -2.4], yaw: Math.PI, label: 'Guard' },
  { position: [1.2, ACTOR_SURFACE_Y, -5.0], yaw: Math.PI * 0.86 },
  { position: [-1.5, ACTOR_SURFACE_Y, -5.6], yaw: Math.PI * 1.12 },
];

/** Room detail — breathing sway so stationed men don't look like statues. */
function StationedGuard({
  position,
  yaw,
  label,
  seed,
  alert,
}: {
  position: Vec3Tuple;
  yaw: number;
  label?: string;
  seed: number;
  alert: boolean;
}) {
  const sway = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!sway.current) return;
    const t = state.clock.elapsedTime;
    const rate = alert ? 2.2 : 1.1;
    sway.current.rotation.y = Math.sin(t * rate * 0.35 + seed) * (alert ? 0.13 : 0.06);
    sway.current.position.y = Math.sin(t * rate + seed) * 0.012;
  });

  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <group ref={sway}>
        <MilitaryCharacter role="soldier" />
      </group>
      {label && (
        <Text position={[0, 1.95, 0]} fontSize={0.07} color="#bef264" anchorX="center">
          {label}
        </Text>
      )}
    </group>
  );
}

export function RoomGuards({ alert = false }: { alert?: boolean }) {
  return (
    <>
      {ROOM_GUARD_POSTS.map((post, i) => (
        <StationedGuard
          key={i}
          position={post.position}
          yaw={post.yaw}
          label={post.label}
          seed={i * 1.7}
          alert={alert}
        />
      ))}
    </>
  );
}

/**
 * Courtyard patrol using `solider_walk.glb`.
 *
 * Unlike the other soldiers here, this model ships its own baked walk cycle, so
 * it needs none of the Mixamo donor retargeting above — the clip just plays.
 * The figure paces a straight beat across the forecourt in front of the
 * ammunition room, turning at each end.
 */
const PATROL_WALK_URL = '/models/defence-security-alert/solider_walk.glb';


export function CourtyardPatrolWalker({
  /** Endpoints of the beat, in world XZ. */
  from = [-4.5, 6.6] as [number, number],
  to = [4.5, 6.6] as [number, number],
  speed = 0.85,
  height = 1.8,
  label = 'Patrol',
}: {
  from?: [number, number];
  to?: [number, number];
  speed?: number;
  height?: number;
  label?: string;
}) {
  const root = useRef<THREE.Group>(null);
  const rig = useRef<THREE.Group>(null);
  const { scene, animations } = useDiyGltf(PATROL_WALK_URL);

  const model = useMemo(() => {
    const clone = cloneSkinned(scene);
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    clone.scale.setScalar(height / Math.max(size.y, 1e-4));
    clone.updateMatrixWorld(true);

    const fitted = new THREE.Box3().setFromObject(clone);
    const center = fitted.getCenter(new THREE.Vector3());
    clone.position.x -= center.x;
    clone.position.z -= center.z;
    clone.position.y -= fitted.min.y;

    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      // Skinned bounds go stale as the clip plays; culling them pops the model.
      mesh.frustumCulled = false;
    });
    return clone;
  }, [scene, height]);

  const { actions } = useAnimations(animations, rig);

  useEffect(() => {
    const walk = Object.values(actions)[0];
    if (!walk) return;
    walk.reset().setLoop(THREE.LoopRepeat, Infinity).play();
  }, [actions]);

  const legLength = useMemo(() => Math.hypot(to[0] - from[0], to[1] - from[1]), [from, to]);

  useFrame((state) => {
    if (!root.current || legLength < 0.01) return;
    // Ping-pong along the beat: 0→1 out, 1→0 back.
    const cycle = ((state.clock.elapsedTime * speed) / legLength) % 2;
    const outbound = cycle < 1;
    const t = outbound ? cycle : 2 - cycle;

    root.current.position.set(
      THREE.MathUtils.lerp(from[0], to[0], t),
      ACTOR_SURFACE_Y,
      THREE.MathUtils.lerp(from[1], to[1], t),
    );
    root.current.rotation.y = Math.atan2(
      (to[0] - from[0]) * (outbound ? 1 : -1),
      (to[1] - from[1]) * (outbound ? 1 : -1),
    );
  });

  return (
    <group ref={root}>
      <group ref={rig}>
        <primitive object={model} />
      </group>
      <Text position={[0, 1.95, 0]} fontSize={0.065} color="#a3e635" anchorX="center">
        {label}
      </Text>
    </group>
  );
}

/**
 * Soldiers who evacuate the smoke-filled ammunition room.
 *
 * Both wait inside while the blast door is shut and only break for the exit
 * once the room has smoke AND the door is opened, then run out along +Z and
 * stop once clear in the courtyard.
 */
export const ESCAPE_RUN_URL = '/models/defence-security-alert/escape_run.glb';
export const ESCAPE_SLOW_RUN_URL = '/models/defence-security-alert/escape_slow_run.glb';

/**
 * Deliberately not preloaded at module scope. These two are ~3.7 MB of the
 * simulation's download and are only ever needed after smoke is triggered, so
 * eager-loading them delayed the first frame for a case most viewers never hit.
 * The arena calls this when smoke starts, which is well before the door opens.
 */
export function preloadEscapeRunners() {
  useDiyGltf.preload(ESCAPE_RUN_URL);
  useDiyGltf.preload(ESCAPE_SLOW_RUN_URL);
}

/** Safe mark out in the courtyard, well past the door plane at ROOM_FRONT_Z. */
const ESCAPE_END_Z = 7.4;

export function EscapeRunner({
  smokeIntensity,
  doorOpen,
  url = ESCAPE_RUN_URL,
  x = -1.15,
  startZ = -3.2,
  speed = 3.0,
  delay = 0,
  height = 1.8,
  label = 'Evacuating',
}: {
  smokeIntensity: number;
  doorOpen: boolean;
  url?: string;
  x?: number;
  startZ?: number;
  speed?: number;
  /** Seconds to hold after the door opens, so the pair don't move as one. */
  delay?: number;
  height?: number;
  label?: string;
}) {
  const root = useRef<THREE.Group>(null);
  const rig = useRef<THREE.Group>(null);
  const progress = useRef(0);
  const waited = useRef(0);
  const { scene, animations } = useDiyGltf(url);

  const model = useMemo(() => {
    const clone = cloneSkinned(scene);
    clone.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    clone.scale.setScalar(height / Math.max(size.y, 1e-4));
    clone.updateMatrixWorld(true);

    // Re-centre on the feet so he stands on the deck whatever the FBX pivot was.
    const fitted = new THREE.Box3().setFromObject(clone);
    const center = fitted.getCenter(new THREE.Vector3());
    clone.position.x -= center.x;
    clone.position.z -= center.z;
    clone.position.y -= fitted.min.y;

    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      // Skinned bounds go stale as the clip plays; culling them pops the model.
      mesh.frustumCulled = false;
    });
    return clone;
  }, [scene, height]);

  /**
   * The export carries an empty "Take 001" beside the real clip, and Mixamo
   * bakes forward travel into the hips. Pick the clip that actually animates and
   * strip its horizontal root motion so he runs in place while we drive the
   * ground position — otherwise he drifts off the path.
   */
  const runClip = useMemo(() => {
    const source = animations
      .filter((clip) => clip.tracks.length > 0 && clip.duration > 0)
      .sort((a, b) => b.duration - a.duration)[0];
    if (!source) return null;

    const clip = source.clone();
    for (const track of clip.tracks) {
      if (!track.name.endsWith('.position') || !/hips/i.test(track.name)) continue;
      const values = track.values as Float32Array;
      // Keep the vertical bounce, zero the X/Z travel.
      for (let i = 0; i < values.length; i += 3) {
        values[i] = 0;
        values[i + 2] = 0;
      }
    }
    return clip;
  }, [animations]);

  const clips = useMemo(() => (runClip ? [runClip] : []), [runClip]);
  const { actions } = useAnimations(clips, rig);

  const smoky = smokeIntensity > 0.05;
  const evacuating = smoky && doorOpen;

  useEffect(() => {
    const run = Object.values(actions)[0];
    if (!run) return;
    run.reset().setLoop(THREE.LoopRepeat, Infinity).play();
    run.paused = true;
  }, [actions]);

  // Send them back inside once the room is clear and the door shuts, so a later
  // drill replays the escape instead of leaving them out in the courtyard.
  // Once he clears the doorway he is out of the story: standing him at the end
  // of the path left a frozen T-pose parked outside the room.
  const [escaped, setEscaped] = useState(false);

  useEffect(() => {
    if (!smoky && !doorOpen) {
      progress.current = 0;
      waited.current = 0;
      setEscaped(false);
    }
  }, [smoky, doorOpen]);

  const distance = ESCAPE_END_Z - startZ;

  useFrame((_, delta) => {
    if (!root.current) return;

    if (evacuating && waited.current < delay) waited.current += delta;
    const released = evacuating && waited.current >= delay;
    const running = released && progress.current < 1;
    if (running) {
      progress.current = Math.min(1, progress.current + (delta * speed) / distance);
      if (progress.current >= 1) setEscaped(true);
    }

    root.current.position.set(
      x,
      ACTOR_SURFACE_Y,
      THREE.MathUtils.lerp(startZ, ESCAPE_END_Z, progress.current),
    );
    // Mixamo bind pose faces +Z, which is already the way out through the door.
    root.current.rotation.y = 0;

    // Only cycle the legs while he is actually covering ground.
    const action = Object.values(actions)[0];
    if (action) action.paused = !running;
  });

  if (escaped) return null;

  return (
    <group ref={root}>
      <group ref={rig}>
        <primitive object={model} />
      </group>
      <Text position={[0, 1.95, 0]} fontSize={0.065} color="#fca5a5" anchorX="center">
        {label}
      </Text>
    </group>
  );
}
