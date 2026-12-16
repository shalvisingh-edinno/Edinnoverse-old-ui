'use client';

import { Suspense, useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { useAnimations } from '@react-three/drei';

import * as THREE from 'three';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { SOIL_DRYNESS_SCENE_MODELS } from '@/features/diy/class-7/projects/soil-dryness-detection/soilDrynessAssets';
import { useDiyGltf } from '@/features/diy/shared/models';

const SKIN = '#e8b896';

/**
 * Stadium foundations sit at y=0; Al Wakrah pitch (Object_96 field mesh) sits ~0.38
 * after STADIUM_SIZE=95 scale. Characters must stand on this grass layer.
 */
export const PITCH_SURFACE_Y = 0.38;
/** Sole clearance for Mixamo match players — keep tiny so feet kiss the turf. */
const FOOT_CLEARANCE = 0.01;
const BALL_DIAMETER = 0.36;

/** Watering groundsman — soil-dryness / common catalog (`bearded_man_…glb`). */
const GROUNDSMAN_URL = SOIL_DRYNESS_SCENE_MODELS.walkingMan;
/** Tall on the pitch so he reads clearly with the can. */
const GROUNDSMAN_HEIGHT = 2.45;
/** Known bind-pose height for this Mixamo low-poly (same as dustbin resident). */
const GROUNDSMAN_NATIVE_HEIGHT = 11.136;
const GROUNDSMAN_WALK_SPEED = 2.8;
const GROUNDSMAN_WALK_ANIM = 0.95;

const SOUNDS = '/sounds/soil-dryness-detection';

export const SOIL_DRYNESS_MODELS = {
  ...SOIL_DRYNESS_SCENE_MODELS,
  walkingMan: GROUNDSMAN_URL,
  /** Match / groundsman SFX under public/sounds (not models/). */
  kickSound: `${SOUNDS}/soccer-ball-kick.mp3`,
  crowdCheer: `${SOUNDS}/crowd-cheering.mp3`,
  walkSound: `${SOUNDS}/footsteps.mp3`,
} as const;

let groundsmanWalkAudio: HTMLAudioElement | null = null;
/** Slightly faster than the source clip; keep below ~1.3 so it doesn’t rush. */
const GROUNDSMAN_FOOTSTEP_RATE = 1.2;

function ensureGroundsmanWalkAudio() {
  if (typeof window === 'undefined') return null;
  if (!groundsmanWalkAudio) {
    const a = new Audio(SOIL_DRYNESS_MODELS.walkSound);
    a.loop = true;
    a.preload = 'auto';
    a.volume = 0.55;
    groundsmanWalkAudio = a;
  }
  groundsmanWalkAudio.playbackRate = GROUNDSMAN_FOOTSTEP_RATE;
  return groundsmanWalkAudio;
}

function setGroundsmanWalkSound(playing: boolean) {
  try {
    const a = ensureGroundsmanWalkAudio();
    if (!a) return;
    if (playing) {
      if (a.paused) void a.play().catch(() => undefined);
    } else {
      a.pause();
      a.currentTime = 0;
    }
  } catch {
    /* autoplay / missing file — ignore */
  }
}

let crowdCheerAudio: HTMLAudioElement | null = null;

function playBallKickSound() {
  try {
    const a = new Audio(SOIL_DRYNESS_MODELS.kickSound);
    a.volume = 0.6;
    void a.play().catch(() => {});
  } catch {
    /* autoplay / missing file — ignore */
  }
}

function playCrowdCheerSound() {
  stopCrowdCheerSound();
  try {
    const a = new Audio(SOIL_DRYNESS_MODELS.crowdCheer);
    a.volume = 0.5;
    crowdCheerAudio = a;
    void a.play().catch(() => {});
  } catch {
    /* ignore */
  }
}

function stopCrowdCheerSound() {
  if (!crowdCheerAudio) return;
  try {
    crowdCheerAudio.pause();
    crowdCheerAudio.currentTime = 0;
  } catch {
    /* ignore */
  }
  crowdCheerAudio = null;
}

/** Outfield Mixamo players (GLB) — goalkeepers use the diving GLB separately. */
export const MATCH_PLAYER_MODELS = [
  SOIL_DRYNESS_MODELS.runForward,
  SOIL_DRYNESS_MODELS.dribble,
  SOIL_DRYNESS_MODELS.kick,
  SOIL_DRYNESS_MODELS.runLookBack,
  SOIL_DRYNESS_MODELS.runningRightTurn,
  SOIL_DRYNESS_MODELS.runBackward,
  SOIL_DRYNESS_MODELS.runningSlide,
  SOIL_DRYNESS_MODELS.knee,
  SOIL_DRYNESS_MODELS.strongGesture,
  SOIL_DRYNESS_MODELS.runningBackward,
] as const;

/** Stadium + first-wave players (also used while Assemble / Blocks is open). */
export function preloadMatchAssets() {
  useDiyGltf.preload(SOIL_DRYNESS_MODELS.stadium);
  useDiyGltf.preload(SOIL_DRYNESS_MODELS.football);
  useDiyGltf.preload(SOIL_DRYNESS_MODELS.wateringCan);
  useDiyGltf.preload(GROUNDSMAN_URL);
  useDiyGltf.preload(SOIL_DRYNESS_MODELS.goalkeeperDive);
  useDiyGltf.preload(SOIL_DRYNESS_MODELS.dribble);
  useDiyGltf.preload(SOIL_DRYNESS_MODELS.runForward);
}

/** Mixamo hip/root motion slides characters — strip root bone position tracks only. */
function stripRootMotion(clips: THREE.AnimationClip[]) {
  return clips.map((clip) => {
    const tracks = clip.tracks.filter((track) => {
      if (!/\.position$/i.test(track.name)) return true;
      return !/(^|\.|:)(hips|mixamorighips|root|pelvis|armature)(\.|$)/i.test(track.name);
    });
    return new THREE.AnimationClip(clip.name, clip.duration, tracks);
  });
}

/** Keep hips from drifting in XZ after the mixer updates. */
function pinHipsInPlace(hips: THREE.Object3D | null) {
  if (!hips) return;
  hips.position.x = 0;
  hips.position.z = 0;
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

function prepareHumanoid(source: THREE.Object3D, height = 1.8) {
  const root = skeletonClone(source);
  root.position.set(0, 0, 0);
  root.rotation.set(0, 0, 0);
  root.scale.set(1, 1, 1);

  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  root.scale.setScalar(height / (size.y || 1));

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
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mats.forEach((mat, i) => {
      if (!mat) return;
      if ((mat as THREE.Material).type.includes('Standard')) {
        const std = mat as THREE.MeshStandardMaterial;
        if (std.map) {
          std.map.colorSpace = THREE.SRGBColorSpace;
          std.map.needsUpdate = true;
        }
        if (std.color && std.map) std.color.setRGB(1, 1, 1);
        return;
      }
      const old = mat as THREE.MeshPhongMaterial;
      const next = new THREE.MeshStandardMaterial({
        color: old.color ?? '#cccccc',
        map: old.map ?? null,
        roughness: 0.72,
        metalness: 0.04,
      });
      if (next.map) {
        next.map.colorSpace = THREE.SRGBColorSpace;
        next.map.needsUpdate = true;
      }
      if (Array.isArray(mesh.material)) mesh.material[i] = next;
      else mesh.material = next;
    });
  });

  return root;
}

function useFootballModel() {
  const { scene } = useDiyGltf(SOIL_DRYNESS_MODELS.football);
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    clone.scale.setScalar(BALL_DIAMETER / (Math.max(size.x, size.y, size.z) || 1));
    const box2 = new THREE.Box3().setFromObject(clone);
    const center = box2.getCenter(new THREE.Vector3());
    clone.position.sub(center);
    const box3 = new THREE.Box3().setFromObject(clone);
    clone.position.y -= box3.min.y;

    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.frustumCulled = true;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((mat) => {
        if (!mat) return;
        const m = mat as THREE.MeshStandardMaterial;
        m.side = THREE.DoubleSide;
        if ('color' in m && m.color) m.color.set('#f5f5f5');
        if ('roughness' in m) m.roughness = 0.35;
        m.needsUpdate = true;
      });
    });
    return clone;
  }, [scene]);
}

/** Match-player height. */
const PLAYER_MATCH_HEIGHT = 1.7;

type PlayerSlot = {
  id: string;
  url: string;
  /** Home position on pitch (x, z) — avoids centre Arduino / soil patch */
  home: [number, number];
  /** Patrol radius while waiting / after pass */
  roam: number;
  phase: number;
  /** When true, clip loops forever (used for run-forward ambient runners). */
  alwaysAnimate?: boolean;
  /** Clip is a run/dribble — move the group on the ground (root motion is stripped). */
  locomotes?: boolean;
};

/**
 * Spread across both halves — attackers sit near each goal mouth (±X ends).
 * Locomoting clips move on the pitch; gesture clips stay planted.
 */
const MATCH_PLAYERS: PlayerSlot[] = [
  { id: 'p1', url: SOIL_DRYNESS_MODELS.dribble, home: [-1.5, 2.2], roam: 0.45, phase: 0.2, locomotes: true },
  { id: 'p2', url: SOIL_DRYNESS_MODELS.kick, home: [2.0, 1.5], roam: 0.45, phase: 1.4 },
  { id: 'p3', url: SOIL_DRYNESS_MODELS.runLookBack, home: [10.2, -1.8], roam: 0.35, phase: 0.8, locomotes: true },
  { id: 'p4', url: SOIL_DRYNESS_MODELS.runningRightTurn, home: [9.6, 2.0], roam: 0.35, phase: 2.1, locomotes: true },
  { id: 'p5', url: SOIL_DRYNESS_MODELS.runBackward, home: [-10.0, 1.6], roam: 0.35, phase: 1.0, locomotes: true },
  { id: 'p6', url: SOIL_DRYNESS_MODELS.runningSlide, home: [3.2, -3.0], roam: 0.45, phase: 2.6, locomotes: true },
  { id: 'p7', url: SOIL_DRYNESS_MODELS.knee, home: [-3.0, -2.2], roam: 0.45, phase: 0.5 },
  { id: 'p8', url: SOIL_DRYNESS_MODELS.strongGesture, home: [-9.8, -2.0], roam: 0.35, phase: 1.8 },
  { id: 'p9', url: SOIL_DRYNESS_MODELS.runningBackward, home: [10.4, 0.4], roam: 0.3, phase: 0.3, locomotes: true },
  { id: 'p10', url: SOIL_DRYNESS_MODELS.dribble, home: [0.4, -0.6], roam: 0.45, phase: 2.9, locomotes: true },
];

/**
 * Ambient run-forward players — always looping; homes filled at mount with spacing.
 * Pose indices: MATCH_PLAYERS.length .. MATCH_PLAYERS.length + RUNNER_COUNT - 1
 */
const RUNNER_COUNT = 4;
const RUNNER_MIN_SPACING = 2.6;
/** Keep players on the grass, clear of goals / soil patch. */
const PITCH_BOUNDS = { x: 9.5, z: 5.2 } as const;

function buildAlwaysRunPlayers(homes: [number, number][]): PlayerSlot[] {
  return homes.map((home, i) => ({
    id: `run-${i}`,
    url: SOIL_DRYNESS_MODELS.runForward,
    home,
    roam: 0,
    phase: 0.2 + i * 0.7,
    alwaysAnimate: true,
    locomotes: true,
  }));
}

/**
 * Pick random homes with a little space between runners and other actors.
 */
function pickSpacedHomes(
  count: number,
  avoid: readonly (readonly [number, number])[],
): [number, number][] {
  const placed: [number, number][] = [];
  const blocked = avoid.map(([x, z]) => [x, z] as [number, number]);

  for (let i = 0; i < count; i++) {
    let found: [number, number] | null = null;
    for (let attempt = 0; attempt < 50; attempt++) {
      const x = (Math.random() * 2 - 1) * PITCH_BOUNDS.x;
      const z = (Math.random() * 2 - 1) * PITCH_BOUNDS.z;
      // Stay off the soil / Arduino corner.
      if (Math.hypot(x - 4.8, z - 7.6) < 3.8) continue;
      if (Math.abs(x) < 1.2 && Math.abs(z) < 1.2) continue;
      const ok = [...blocked, ...placed].every(
        ([ax, az]) => Math.hypot(x - ax, z - az) >= RUNNER_MIN_SPACING,
      );
      if (ok) {
        found = [x, z];
        break;
      }
    }
    placed.push(found ?? [-5 + i * 3.2, ((i % 2) * 2 - 1) * 3.5]);
  }
  return placed;
}

/**
 * Goals are on the ±X ends (left/right in the default camera view).
 * −X is the net beside the walking man; +X is the opposite / second net.
 * Larger |x| = closer to / into the net.
 */
const GOAL_LINE_X = 17.5;
/** How far past the keeper the ball sits on a scored goal. */
const NET_DEPTH = 2.15;
/** How far in front of the keeper a normal pass lands (still near the net). */
const GK_FRONT_OFFSET = 1.05;
const GOALKEEPER_SLOTS = [
  /** Near walking man (−X / right-hand net in default view). */
  { id: 'gk-near-groundsman', x: -GOAL_LINE_X, z: 0, facingY: Math.PI / 2 },
  /** Opposite / second net (+X). */
  { id: 'gk-far-net', x: GOAL_LINE_X, z: 0, facingY: -Math.PI / 2 },
] as const;

/** Pose layout: outfield → runners → goalkeepers. */
const RUNNER_POSE_START = MATCH_PLAYERS.length;
const GK_POSE_NEAR = RUNNER_POSE_START + RUNNER_COUNT;
const GK_POSE_FAR = GK_POSE_NEAR + 1;
const R0 = RUNNER_POSE_START;
const R1 = RUNNER_POSE_START + 1;
const R2 = RUNNER_POSE_START + 2;
const R3 = RUNNER_POSE_START + 3;
/** Outfield player nearest pitch centre — ball waits here until everyone has loaded. */
const CENTER_PLAYER_INDEX = 9; // p10 home ≈ [0.4, -0.6]

/**
 * Straight passes — both goalkeepers get the ball often (near net + second net).
 * Kick-off always begins from the centre player.
 */
const PASS_CHAIN = [
  CENTER_PLAYER_INDEX, 3,
  4, GK_POSE_NEAR,
  R0, 3,
  2, GK_POSE_FAR,
  R1, CENTER_PLAYER_INDEX,
  5, GK_POSE_NEAR,
  1, GK_POSE_FAR,
  R3, CENTER_PLAYER_INDEX,
  7, GK_POSE_NEAR,
  R0, GK_POSE_FAR,
  6, R1,
  R2, GK_POSE_NEAR,
  3, GK_POSE_FAR,
  R3, 2,
] as const;

const HOLD_TIME = 0.55;
/** Slightly longer hold at the keeper so the body-block reads clearly. */
const GK_HOLD_TIME = 1.05;
/** Fast straight ground pass. */
const PASS_TIME = 0.45;
/** Chance a pass aimed at a keeper becomes a goal into the net (either net). */
const GOAL_CHANCE = 0.42;
/** Crowd cheer plays this long after a goal, then kick-off restarts from centre. */
const CHEER_DURATION = 3.4;
/** Ground speed while chasing / receiving (m/s). */
const LOCO_SPEED = 2.8;
const LOCO_SPEED_IDLE_RETURN = 1.8;
/** Personal orbit radius around the ball — varies so players don't stack on one line. */
const BALL_ORBIT_BASE = 2.1;
/** Minimum gap between any two outfield bodies while moving. */
const PLAYER_GAP = 2.35;
/** Golden-angle step so each index gets a unique approach bearing. */
const ORBIT_GOLDEN = 2.399963;

/**
 * Unique point beside the ball for this player — spreads runners around, not on one ray.
 */
function ballOrbitTarget(ballX: number, ballZ: number, index: number) {
  const angle = index * ORBIT_GOLDEN;
  const radius = BALL_ORBIT_BASE + (index % 4) * 0.55;
  return {
    x: ballX + Math.cos(angle) * radius,
    z: ballZ + Math.sin(angle) * radius,
  };
}

/**
 * Push away from other pose bodies so runners keep a visible gap.
 */
function applySeparation(
  x: number,
  z: number,
  selfIndex: number,
  poses: PlayerPose[],
  strength: number,
) {
  let ox = 0;
  let oz = 0;
  for (let i = 0; i < poses.length; i++) {
    if (i === selfIndex) continue;
    // Skip goalkeeper slots (they stay on the goal line).
    if (i >= GK_POSE_NEAR) continue;
    const other = poses[i];
    if (!other) continue;
    const dx = x - other.x;
    const dz = z - other.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.05 || d >= PLAYER_GAP) continue;
    const push = ((PLAYER_GAP - d) / PLAYER_GAP) * strength;
    ox += (dx / d) * push;
    oz += (dz / d) * push;
  }
  return { x: x + ox, z: z + oz };
}

type PlayerPose = {
  x: number;
  z: number;
  facing: number;
};

type BallState = {
  x: number;
  z: number;
  /** Player currently holding / about to receive. */
  holder: number;
};

/**
 * Mixamo GLB player. Root motion is stripped, so locomoting clips move via code.
 * Always-run + run/dribble players chase unique orbit slots around the ball and keep gaps.
 */
function ProgressiveGltfPlayer({
  slot,
  surfaceY,
  poseRef,
  ballRef,
  index,
  active = true,
  trackPose = true,
  onReady,
}: {
  slot: PlayerSlot;
  surfaceY: number;
  poseRef: MutableRefObject<PlayerPose[]>;
  ballRef: MutableRefObject<BallState>;
  index: number;
  active?: boolean;
  trackPose?: boolean;
  onReady?: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const engagedRef = useRef(false);
  const livePos = useRef({ x: slot.home[0], z: slot.home[1] });
  const { scene, animations } = useDiyGltf(slot.url);
  const readySent = useRef(false);
  useEffect(() => {
    if (readySent.current) return;
    readySent.current = true;
    onReady?.();
  }, [onReady, scene]);
  const alwaysOn = Boolean(slot.alwaysAnimate);
  const locomotes = Boolean(slot.locomotes || slot.alwaysAnimate);

  const prepared = useMemo(() => {
    const root = prepareHumanoid(scene, PLAYER_MATCH_HEIGHT);
    const mixer = new THREE.AnimationMixer(root);
    const clips = stripRootMotion(animations ?? []);
    const clip = clips[0];
    let action: THREE.AnimationAction | null = null;
    if (clip) {
      action = mixer.clipAction(clip);
      action.setLoop(THREE.LoopRepeat, Infinity);
      action.timeScale = alwaysOn ? 1.05 : 0.92 + (index % 4) * 0.04;
      action.time = (slot.phase * 0.65) % Math.max(clip.duration, 0.1);
      action.play();
      if (alwaysOn) {
        action.paused = false;
      } else {
        action.paused = true;
        action.timeScale = 0;
      }
    }
    return { root, hips: findHips(root), mixer, action };
  }, [scene, animations, index, slot.phase, alwaysOn]);

  useEffect(() => {
    return () => {
      prepared.mixer.stopAllAction();
      prepared.mixer.uncacheRoot(prepared.root);
    };
  }, [prepared]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const group = groupRef.current;
    if (!group) return;

    if (!active) {
      prepared.mixer.update(alwaysOn ? dt * 0.05 : 0);
      return;
    }

    const ball = ballRef.current;
    const holding = ball.holder === index;
    const engaged = alwaysOn || holding;
    let returningHome = false;

    if (locomotes && !alwaysOn && !holding) {
      const dxHome = slot.home[0] - livePos.current.x;
      const dzHome = slot.home[1] - livePos.current.z;
      returningHome = Math.hypot(dxHome, dzHome) > 0.35;
    }

    if (!alwaysOn) {
      const shouldPlay = engaged || returningHome;
      if (shouldPlay !== engagedRef.current) {
        engagedRef.current = shouldPlay;
        const action = prepared.action;
        if (action) {
          if (shouldPlay) {
            action.paused = false;
            action.timeScale = returningHome && !holding ? 0.85 : 0.92 + (index % 4) * 0.04;
            action.reset().play();
          } else {
            action.paused = true;
            action.timeScale = 0;
            action.time = 0;
          }
        }
      }
    }

    if (engaged || returningHome || alwaysOn) {
      prepared.mixer.update(dt);
    } else {
      prepared.mixer.update(0);
    }
    pinHipsInPlace(prepared.hips);

    let x = locomotes ? livePos.current.x : slot.home[0];
    let z = locomotes ? livePos.current.z : slot.home[1];

    if (locomotes) {
      if (alwaysOn || holding) {
        // Unique slot around the ball — not the same chase line for everyone.
        const target = ballOrbitTarget(ball.x, ball.z, index);
        const dx = target.x - x;
        const dz = target.z - z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.08) {
          const speed = holding ? LOCO_SPEED * 0.85 : LOCO_SPEED;
          const step = Math.min(dist, speed * dt);
          x += (dx / dist) * step;
          z += (dz / dist) * step;
        }
      } else {
        // Idle locomotor: jog back toward home so they don't freeze mid-pitch.
        const dx = slot.home[0] - x;
        const dz = slot.home[1] - z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.12) {
          const step = Math.min(dist, LOCO_SPEED_IDLE_RETURN * dt);
          x += (dx / dist) * step;
          z += (dz / dist) * step;
        }
      }

      const separated = applySeparation(x, z, index, poseRef.current, 0.55);
      x = separated.x;
      z = separated.z;
      x = THREE.MathUtils.clamp(x, -PITCH_BOUNDS.x, PITCH_BOUNDS.x);
      z = THREE.MathUtils.clamp(z, -PITCH_BOUNDS.z, PITCH_BOUNDS.z);
      livePos.current = { x, z };
    }

    const faceX = ball.x - x;
    const faceZ = ball.z - z;
    const facing =
      Math.hypot(faceX, faceZ) > 0.08 ? Math.atan2(faceX, faceZ) : group.rotation.y;

    group.position.set(x, surfaceY, z);
    group.rotation.y = facing;
    if (trackPose) {
      poseRef.current[index] = { x, z, facing };
    }
  });

  return (
    <group ref={groupRef} position={[slot.home[0], surfaceY, slot.home[1]]} visible={active}>
      <group position={[0, FOOT_CLEARANCE, 0]}>
        <primitive object={prepared.root} />
      </group>
    </group>
  );
}

/**
 * One shared match ball — waits at the centre player until `matchReady`,
 * then runs passes / goals / kick-off restarts.
 */
function PassingMatchBall({
  poses,
  ballRef,
  surfaceY,
  active = true,
  matchReady = false,
}: {
  poses: MutableRefObject<PlayerPose[]>;
  ballRef: MutableRefObject<BallState>;
  surfaceY: number;
  active?: boolean;
  /** False while outfield players are still spawning — ball stays at centre player. */
  matchReady?: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  const ball = useFootballModel();
  const state = useRef({
    chainIndex: 0,
    phaseStart: 0,
    mode: 'wait' as 'wait' | 'hold' | 'pass' | 'goal' | 'restart',
    goalSign: 1,
    shotIsGoal: false,
    started: false,
  });
  const from = useRef({ x: 0, z: 0 });
  const to = useRef({ x: 0, z: 0 });

  useEffect(() => {
    return () => stopCrowdCheerSound();
  }, []);

  useEffect(() => {
    if (!active) stopCrowdCheerSound();
  }, [active]);

  useFrame(({ clock }) => {
    if (!active || !ref.current || poses.current.length === 0) return;

    const t = clock.getElapsedTime();
    const s = state.current;
    ref.current.rotation.set(0, 0, 0);

    const centerPose =
      poses.current[CENTER_PLAYER_INDEX] ??
      ({ x: 0, z: 0, facing: 0 } as PlayerPose);

    // Until every player has loaded — ball stays with the centre player.
    if (!matchReady || s.mode === 'wait') {
      if (matchReady && !s.started) {
        s.started = true;
        s.mode = 'hold';
        s.chainIndex = 0;
        s.phaseStart = t;
        s.shotIsGoal = false;
      } else if (!matchReady) {
        s.mode = 'wait';
        s.started = false;
        const x = centerPose.x;
        const z = centerPose.z;
        ref.current.position.set(x, surfaceY + 0.02, z);
        ballRef.current = { x, z, holder: CENTER_PLAYER_INDEX };
        return;
      }
    }

    if (s.phaseStart === 0) s.phaseStart = t;

    if (s.mode === 'goal') {
      const u = Math.min(1, (t - s.phaseStart) / 0.55);
      const x = from.current.x + (to.current.x - from.current.x) * u;
      const z = from.current.z + (to.current.z - from.current.z) * u;
      ref.current.position.set(x, surfaceY + 0.02, z);
      ballRef.current = { x, z, holder: -1 };

      if (t - s.phaseStart >= CHEER_DURATION) {
        stopCrowdCheerSound();
        s.mode = 'restart';
        s.phaseStart = t;
      }
      return;
    }

    if (s.mode === 'restart') {
      // Kick-off from centre player after a goal.
      const cx = centerPose.x;
      const cz = centerPose.z;
      ref.current.position.set(cx, surfaceY + 0.02, cz);
      ballRef.current = { x: cx, z: cz, holder: CENTER_PLAYER_INDEX };
      s.chainIndex = 0;
      s.shotIsGoal = false;
      s.mode = 'hold';
      s.phaseStart = t;
      from.current = { x: cx, z: cz };
      return;
    }

    const fromIdx = PASS_CHAIN[s.chainIndex % PASS_CHAIN.length];
    const toIdx = PASS_CHAIN[(s.chainIndex + 1) % PASS_CHAIN.length];
    const fromPose = poses.current[fromIdx] ?? poses.current[0];
    const toPose = poses.current[toIdx] ?? poses.current[0];

    if (s.mode === 'hold') {
      const dx = toPose.x - fromPose.x;
      const dz = toPose.z - fromPose.z;
      const len = Math.hypot(dx, dz) || 1;
      const x = fromPose.x + (dx / len) * 0.48;
      const z = fromPose.z + (dz / len) * 0.48;
      ref.current.position.set(x, surfaceY + 0.02, z);
      ballRef.current = { x, z, holder: fromIdx };

      const holdFor =
        fromIdx === GK_POSE_NEAR || fromIdx === GK_POSE_FAR ? GK_HOLD_TIME : HOLD_TIME;

      if (t - s.phaseStart >= holdFor) {
        from.current = { x, z };
        const aimingNear = toIdx === GK_POSE_NEAR;
        const aimingFar = toIdx === GK_POSE_FAR;
        const aimingGk = aimingNear || aimingFar;
        const goalSign = aimingNear ? -1 : 1;

        if (aimingGk) {
          s.shotIsGoal = Math.random() < GOAL_CHANCE;
          s.goalSign = goalSign;
          if (s.shotIsGoal) {
            to.current = {
              x: goalSign * (GOAL_LINE_X + NET_DEPTH),
              z: (Math.random() - 0.5) * 1.4,
            };
          } else {
            to.current = {
              x: goalSign * (GOAL_LINE_X - GK_FRONT_OFFSET),
              z: (Math.random() - 0.5) * 1.0,
            };
          }
        } else {
          s.shotIsGoal = false;
          to.current = {
            x: toPose.x - (dx / len) * 0.48,
            z: toPose.z - (dz / len) * 0.48,
          };
        }
        playBallKickSound();
        s.mode = 'pass';
        s.phaseStart = t;
      }
      return;
    }

    const passDur = s.shotIsGoal ? PASS_TIME * 1.15 : PASS_TIME;
    const u = Math.min(1, (t - s.phaseStart) / passDur);
    const x = from.current.x + (to.current.x - from.current.x) * u;
    const z = from.current.z + (to.current.z - from.current.z) * u;
    ref.current.position.set(x, surfaceY + 0.02, z);
    ballRef.current = {
      x,
      z,
      holder: s.shotIsGoal ? -1 : u > 0.35 ? toIdx : fromIdx,
    };

    if (u >= 1) {
      if (s.shotIsGoal) {
        playCrowdCheerSound();
        from.current = { x, z };
        to.current = { x, z };
        s.mode = 'goal';
        s.phaseStart = t;
        s.shotIsGoal = false;
        return;
      }
      s.mode = 'hold';
      s.chainIndex = (s.chainIndex + 1) % PASS_CHAIN.length;
      s.phaseStart = t;
    }
  });

  return (
    <group ref={ref} position={[0, surfaceY, 0]} visible={active}>
      <primitive object={ball} />
    </group>
  );
}

const GK_HEIGHT = 1.9;
/** Plant soles on turf (tiny sink so shoes don't hover). */
const GK_FOOT_Y = -0.01;
/** Body-block when the ball is this close / being held by this keeper. */
const GK_ENGAGE_RADIUS = 3.2;

/**
 * Fit Shannon body-block GK. Do not recolour or strip maps —
 * kit colours come from baseColorTexture on the converted GLB.
 */
function prepareDivingGoalkeeper(source: THREE.Object3D, height = GK_HEIGHT) {
  const root = skeletonClone(source);
  root.position.set(0, 0, 0);
  root.rotation.set(0, 0, 0);
  root.scale.set(1, 1, 1);
  root.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const rawH = Math.max(size.y, 0.01);
  root.scale.setScalar(height / rawH);
  root.updateMatrixWorld(true);

  const fitted = new THREE.Box3().setFromObject(root);
  if (Number.isFinite(fitted.min.y)) {
    const center = fitted.getCenter(new THREE.Vector3());
    root.position.x -= center.x;
    root.position.z -= center.z;
    root.position.y -= fitted.min.y;
  }

  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = false;
    mesh.visible = true;

    const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
    const fixed = mats.map((mat) => {
      // Clone so the two keepers don't share mutable state; keep maps as-is.
      const cloned = mat.clone();
      cloned.needsUpdate = true;
      const std = cloned as THREE.MeshStandardMaterial;
      if (std.map) {
        std.map.colorSpace = THREE.SRGBColorSpace;
        std.map.needsUpdate = true;
      }
      // Ensure texture multiplies cleanly (never grey out the kit).
      if (std.color) std.color.setRGB(1, 1, 1);
      if (std.metalness != null) std.metalness = Math.min(std.metalness ?? 0, 0.15);
      return cloned;
    });
    mesh.material = Array.isArray(mesh.material) ? fixed : fixed[0]!;
  });

  return { root, hips: findHips(root) };
}

/**
 * Local Shannon GK — body-blocks when the ball is passed to them, idle otherwise.
 * Mixer is bound to the cloned skeleton (useAnimations on a parent group often misses bones).
 */
function DivingGoalkeeper({
  x,
  z,
  facingY,
  surfaceY,
  ballRef,
  poseIndex,
  active = true,
}: {
  x: number;
  z: number;
  facingY: number;
  surfaceY: number;
  ballRef: MutableRefObject<BallState>;
  /** Index in the shared pose / pass-chain array. */
  poseIndex: number;
  active?: boolean;
}) {
  const engagedRef = useRef(false);
  const { scene, animations } = useDiyGltf(SOIL_DRYNESS_MODELS.goalkeeperDive);

  const prepared = useMemo(() => {
    const { root, hips } = prepareDivingGoalkeeper(scene, GK_HEIGHT);
    const mixer = new THREE.AnimationMixer(root);
    const clip = animations[0];
    let action: THREE.AnimationAction | null = null;
    if (clip) {
      action = mixer.clipAction(clip);
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
      action.play();
      action.paused = true;
      action.timeScale = 0;
      action.time = 0;
    }
    return { root, hips, mixer, action };
  }, [scene, animations]);

  useEffect(() => {
    return () => {
      prepared.mixer.stopAllAction();
      prepared.mixer.uncacheRoot(prepared.root);
    };
  }, [prepared]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!active) {
      prepared.mixer.update(0);
      return;
    }

    const ball = ballRef.current;
    const dist = Math.hypot(ball.x - x, ball.z - z);
    // Perform body-block when this keeper has / is receiving the ball.
    const engaged = ball.holder === poseIndex || dist <= GK_ENGAGE_RADIUS;

    if (engaged !== engagedRef.current) {
      engagedRef.current = engaged;
      const action = prepared.action;
      if (action) {
        if (engaged) {
          action.reset();
          action.paused = false;
          action.timeScale = 0.95;
          action.setLoop(THREE.LoopOnce, 1);
          action.clampWhenFinished = true;
          action.play();
        } else {
          action.paused = true;
          action.timeScale = 0;
          action.time = 0;
        }
      }
    }

    if (engaged) {
      prepared.mixer.update(dt);
      pinHipsInPlace(prepared.hips);
    } else {
      prepared.mixer.update(0);
      pinHipsInPlace(prepared.hips);
    }
  });

  return (
    <group position={[x, surfaceY, z]} rotation={[0, facingY, 0]} visible={active}>
      <group position={[0, GK_FOOT_Y, 0]}>
        <primitive object={prepared.root} />
      </group>
    </group>
  );
}

/**
 * Match stays mounted for the whole arena session.
 * All outfield / runner GLBs start loading together (no staggered spawn).
 * When `active` is false (cloudy / watering), players stay loaded but hidden.
 */
export function RealisticFootballMatch({
  active = true,
  floorY,
  onAllPlayersReady,
  onFirstWaveReady,
}: {
  active?: boolean;
  floorY: number;
  /** Fires once after every outfield + runner GLB has resolved. */
  onAllPlayersReady?: () => void;
  /** Same as all-ready — arena loader dismisses when the full squad is up. */
  onFirstWaveReady?: () => void;
}) {
  const surfaceY = Math.max(floorY, PITCH_SURFACE_Y);
  const [matchReady, setMatchReady] = useState(false);
  const readySent = useRef(false);
  const loadedCount = useRef(0);

  /** Random spaced homes for run-forward players (stable for this mount). */
  const runners = useMemo(() => {
    const avoid: [number, number][] = [
      ...MATCH_PLAYERS.map((p) => p.home),
      ...GOALKEEPER_SLOTS.map((gk) => [gk.x, gk.z] as [number, number]),
      [4.8, 7.6],
      [0, 0],
    ];
    return buildAlwaysRunPlayers(pickSpacedHomes(RUNNER_COUNT, avoid));
  }, []);

  const totalOutfield = MATCH_PLAYERS.length + runners.length;
  const notifyPlayerReady = useMemo(
    () => () => {
      loadedCount.current += 1;
      if (readySent.current || loadedCount.current < totalOutfield) return;
      readySent.current = true;
      setMatchReady(true);
      onFirstWaveReady?.();
      onAllPlayersReady?.();
    },
    [onFirstWaveReady, onAllPlayersReady, totalOutfield],
  );

  const poses = useRef<PlayerPose[]>([]);
  if (poses.current.length === 0) {
    poses.current = [
      ...MATCH_PLAYERS.map((p) => ({ x: p.home[0], z: p.home[1], facing: 0 })),
      ...runners.map((p) => ({ x: p.home[0], z: p.home[1], facing: 0 })),
      ...GOALKEEPER_SLOTS.map((gk) => ({ x: gk.x, z: gk.z, facing: gk.facingY })),
    ];
  }

  const ballRef = useRef<BallState>({
    x: MATCH_PLAYERS[CENTER_PLAYER_INDEX]?.home[0] ?? 0,
    z: MATCH_PLAYERS[CENTER_PLAYER_INDEX]?.home[1] ?? 0,
    holder: CENTER_PLAYER_INDEX,
  });

  return (
    <group>
      {MATCH_PLAYERS.map((slot, index) => (
          <Suspense key={slot.id} fallback={null}>
            <ProgressiveGltfPlayer
              slot={slot}
              surfaceY={surfaceY}
              poseRef={poses}
              ballRef={ballRef}
              index={index}
              active={active}
              onReady={notifyPlayerReady}
            />
          </Suspense>
      ))}
      {runners.map((slot, i) => (
          <Suspense key={slot.id} fallback={null}>
            <ProgressiveGltfPlayer
              slot={slot}
              surfaceY={surfaceY}
              poseRef={poses}
              ballRef={ballRef}
              index={RUNNER_POSE_START + i}
              active={active}
              trackPose
              onReady={notifyPlayerReady}
            />
          </Suspense>
      ))}
      {/* Goalkeepers mount with the match — both nets (±X). */}
      {GOALKEEPER_SLOTS.map((gk, i) => (
        <Suspense key={gk.id} fallback={null}>
          <DivingGoalkeeper
            x={gk.x}
            z={gk.z}
            facingY={gk.facingY}
            surfaceY={surfaceY}
            ballRef={ballRef}
            poseIndex={GK_POSE_NEAR + i}
            active={active}
          />
        </Suspense>
      ))}
      {/* Ball sits with centre player until everyone is loaded, then match starts. */}
      <Suspense fallback={null}>
        <PassingMatchBall
          poses={poses}
          ballRef={ballRef}
          surfaceY={surfaceY}
          active={active}
          matchReady={matchReady}
        />
      </Suspense>
    </group>
  );
}

/**
 * Fit bearded Mixamo walker (same asset as dustbin resident).
 * Fixed native height avoids skinned Box3 cost; grip uses RightHand bone.
 */
function prepareBeardedWalker(source: THREE.Object3D, height = GROUNDSMAN_HEIGHT) {
  const root = skeletonClone(source);
  root.position.set(0, 0, 0);
  root.rotation.set(0, 0, 0);
  root.scale.setScalar(height / GROUNDSMAN_NATIVE_HEIGHT);
  root.updateMatrixWorld(true);

  const fitted = new THREE.Box3().setFromObject(root);
  if (Number.isFinite(fitted.min.y)) {
    const center = fitted.getCenter(new THREE.Vector3());
    root.position.x -= center.x;
    root.position.z -= center.z;
    root.position.y -= fitted.min.y;
  }

  let hand: THREE.Object3D | null = null;
  let fingerGrip: THREE.Object3D | null = null;
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = true;
      mesh.visible = true;
    }
    if (!fingerGrip && child.name.includes('RightHandMiddle1')) fingerGrip = child;
    if (
      !hand &&
      child.name.includes('RightHand') &&
      !/Thumb|Index|Middle|Ring|Pinky/i.test(child.name)
    ) {
      hand = child;
    }
  });
  hand =
    fingerGrip ??
    hand ??
    root.getObjectByName('mixamorig:RightHandMiddle1_38') ??
    root.getObjectByName('mixamorig:RightHand_47') ??
    null;

  return { root, hand };
}

/** Fit watering_can.glb — large, spout along +Z so character-facing orient works. */
const WATERING_CAN_SIZE = 1.05;

function prepareWateringCan(source: THREE.Object3D, longest = WATERING_CAN_SIZE) {
  const root = source.clone(true);
  root.position.set(0, 0, 0);
  root.rotation.set(0, 0, 0);
  root.scale.set(1, 1, 1);
  root.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const max = Math.max(size.x, size.y, size.z, 0.01);
  root.scale.setScalar(longest / max);
  root.updateMatrixWorld(true);

  const fitted = new THREE.Box3().setFromObject(root);
  const center = fitted.getCenter(new THREE.Vector3());
  // Origin at handle; spout points +Z in local space (forward when held).
  root.position.set(-center.x, -center.y + longest * 0.12, -center.z + longest * 0.08);
  root.rotation.set(0, 0, 0);

  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = true;
  });

  return root;
}

function CanPourStream({ pouringRef }: { pouringRef: MutableRefObject<boolean> }) {
  const drops = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    const g = drops.current;
    if (!g) return;
    g.visible = pouringRef.current;
    if (!pouringRef.current) return;
    for (const child of g.children) {
      child.position.y -= delta * (1.8 + Math.random());
      if (child.position.y < -0.85) {
        child.position.y = 0.05;
        child.position.x = (Math.random() - 0.5) * 0.12;
        child.position.z = 0.18 + Math.random() * 0.08;
      }
    }
  });
  return (
    <group ref={drops} position={[0.12, 0.02, 0.35]} visible={false}>
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} position={[(i % 3) * 0.05 - 0.05, -i * 0.08, 0.25]}>
          <sphereGeometry args={[0.028, 6, 6]} />
          <meshBasicMaterial color="#4fc3f7" transparent opacity={0.85} />
        </mesh>
      ))}
    </group>
  );
}

type WaterPhase = 'idle' | 'walk' | 'pour' | 'exit';

/** Fallback grip at right-hand height if bone is missing. */
const FALLBACK_HAND_LOCAL = new THREE.Vector3(0.38, 1.05, 0.18);

/** How long he stays pouring at each pitch spot (seconds). */
const POUR_HOLD_SEC = 2.35;

/**
 * Spread watering points inside the green so he tours the pitch while Water is on.
 * Kept inside PITCH_BOUNDS so he never walks into the stands.
 */
const WATER_POUR_SPOTS: readonly { x: number; z: number }[] = [
  { x: -6.2, z: -2.4 },
  { x: -2.8, z: 2.6 },
  { x: 0.4, z: -1.8 },
  { x: 3.6, z: 2.4 },
  { x: 6.4, z: -2.1 },
  { x: 1.8, z: 0.6 },
  { x: -4.8, z: 0.2 },
  { x: 5.2, z: 1.5 },
  { x: -1.2, z: -3.2 },
  { x: 4.0, z: -3.0 },
];

/**
 * Groundsman waits off-pitch. On Water he walks to several pitch spots, pours
 * at each, then moves on — until Stop watering sends him home.
 * Players stay off until he is fully outside.
 */
export function RealisticWateringGroundsman({
  active,
  floorY,
  patchPosition,
  onPitchBusyChange,
  onPouringChange,
}: {
  active: boolean;
  floorY: number;
  patchPosition: [number, number, number];
  /** True while he is on/entering/leaving the pitch — keep match players hidden. */
  onPitchBusyChange?: (busy: boolean) => void;
  /** True only while can is pouring — drives moisture increase. */
  onPouringChange?: (pouring: boolean) => void;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const modelRoot = useRef<THREE.Group>(null);
  const canRef = useRef<THREE.Group>(null);
  const phaseRef = useRef<WaterPhase>('idle');
  const spotIndexRef = useRef(0);
  const pourTimerRef = useRef(0);
  const walkingRef = useRef(false);
  const pouringRef = useRef(false);
  const pourReportedRef = useRef(false);
  const walkAppliedRef = useRef(false);
  /** Facing kept from the walk-in so pour matches movement direction. */
  const faceYawRef = useRef(0);
  const busyRef = useRef(false);
  const handRef = useRef<THREE.Object3D | null>(null);
  const actionsRef = useRef<ReturnType<typeof useAnimations>['actions']>({});
  const scratchPos = useRef(new THREE.Vector3());
  const targetSpot = useRef(new THREE.Vector3());
  const gripEuler = useRef(new THREE.Euler());
  const onBusyRef = useRef(onPitchBusyChange);
  onBusyRef.current = onPitchBusyChange;
  const onPourRef = useRef(onPouringChange);
  onPourRef.current = onPouringChange;

  const setBusy = (busy: boolean) => {
    if (busyRef.current === busy) return;
    busyRef.current = busy;
    onBusyRef.current?.(busy);
  };

  const setPouring = (pouring: boolean) => {
    pouringRef.current = pouring;
    if (pourReportedRef.current === pouring) return;
    pourReportedRef.current = pouring;
    onPourRef.current?.(pouring);
  };

  const { scene, animations } = useDiyGltf(GROUNDSMAN_URL);
  const { scene: canScene } = useDiyGltf(SOIL_DRYNESS_MODELS.wateringCan);

  const person = useMemo(() => {
    const prepared = prepareBeardedWalker(scene, GROUNDSMAN_HEIGHT);
    handRef.current = prepared.hand;
    return prepared.root;
  }, [scene]);
  const canModel = useMemo(() => prepareWateringCan(canScene, WATERING_CAN_SIZE), [canScene]);

  const { actions } = useAnimations(animations, modelRoot);
  actionsRef.current = actions;

  const surface = Math.max(floorY, PITCH_SURFACE_Y);
  /** Clearly outside the green — further past the touchline. */
  const home = useMemo(() => new THREE.Vector3(-18.5, surface, 8.0), [surface]);

  const setTargetFromSpot = (index: number) => {
    const spot = WATER_POUR_SPOTS[index % WATER_POUR_SPOTS.length]!;
    targetSpot.current.set(spot.x, surface, spot.z);
  };

  useEffect(() => {
    const idle = actions.idle ?? actions.Idle ?? Object.values(actions).find(Boolean);
    if (!idle) return;
    Object.values(actions).forEach((a) => {
      if (a && a !== idle) a.fadeOut(0.12);
    });
    idle.reset().fadeIn(0.12).play();
    idle.setLoop(THREE.LoopRepeat, Infinity);
    idle.timeScale = 1;
    walkAppliedRef.current = false;
  }, [actions]);

  useEffect(() => {
    if (active) {
      if (phaseRef.current === 'idle' || phaseRef.current === 'exit') {
        spotIndexRef.current = 0;
        setTargetFromSpot(0);
        phaseRef.current = 'walk';
        pourTimerRef.current = 0;
        setPouring(false);
        walkingRef.current = true;
        setBusy(true);
      }
    } else if (phaseRef.current === 'walk' || phaseRef.current === 'pour') {
      phaseRef.current = 'exit';
      pourTimerRef.current = 0;
      setPouring(false);
      walkingRef.current = true;
      setBusy(true);
    }
    // surface captured via setTargetFromSpot / home in useFrame
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  useEffect(() => {
    ensureGroundsmanWalkAudio();
    const unlock = () => {
      if (walkingRef.current) setGroundsmanWalkSound(true);
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      setGroundsmanWalkSound(false);
      pourReportedRef.current = false;
      onPourRef.current?.(false);
    };
  }, []);

  useFrame((_, delta) => {
    const root = rootRef.current;
    const can = canRef.current;
    if (!root) return;
    root.visible = true;

    if (walkingRef.current !== walkAppliedRef.current) {
      walkAppliedRef.current = walkingRef.current;
      setGroundsmanWalkSound(walkingRef.current);
      const act = actionsRef.current;
      const walk = act.walk ?? act.Walk ?? Object.values(act).find(Boolean);
      const idle = act.idle ?? act.Idle ?? Object.values(act).find(Boolean);
      if (walkingRef.current) {
        idle?.fadeOut(0.15);
        if (walk) {
          walk.enabled = true;
          walk.setLoop(THREE.LoopRepeat, Infinity);
          walk.timeScale = GROUNDSMAN_WALK_ANIM;
          walk.reset().fadeIn(0.15).play();
        }
      } else {
        walk?.fadeOut(0.15);
        if (idle) {
          idle.enabled = true;
          idle.setLoop(THREE.LoopRepeat, Infinity);
          idle.timeScale = 1;
          idle.reset().fadeIn(0.15).play();
        }
      }
    }

    const phase = phaseRef.current;
    const showCan = phase !== 'idle';
    const pouring = phase === 'pour';

    if (can) {
      can.visible = showCan;
      if (showCan) {
        const hand = handRef.current;
        if (hand) {
          hand.updateWorldMatrix(true, false);
          hand.getWorldPosition(scratchPos.current);
          root.worldToLocal(scratchPos.current);
          can.position.copy(scratchPos.current);
          can.position.x += 0.12;
          can.position.y -= 0.02;
          can.position.z += 0.05;
        } else {
          can.position.copy(FALLBACK_HAND_LOCAL);
        }
        gripEuler.current.set(pouring ? 1.15 : 0.35, 0, pouring ? 0.08 : 0.05);
        can.rotation.copy(gripEuler.current);
      }
    }

    const dt = Math.min(delta, 0.05);
    const stepToward = (target: THREE.Vector3) => {
      const dx = target.x - root.position.x;
      const dz = target.z - root.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.08) {
        root.position.x = target.x;
        root.position.z = target.z;
        root.position.y = surface;
        return true;
      }
      const step = Math.min(dist, GROUNDSMAN_WALK_SPEED * dt);
      root.position.x += (dx / dist) * step;
      root.position.z += (dz / dist) * step;
      root.position.y = surface;
      // Face the direction of travel so pour continues the same way.
      faceYawRef.current = Math.atan2(dx, dz);
      root.rotation.y = faceYawRef.current;
      return false;
    };

    if (phase === 'idle') {
      root.position.set(home.x, surface, home.z);
      root.rotation.y = Math.atan2(-home.x, -home.z);
      walkingRef.current = false;
      setPouring(false);
      return;
    }

    if (phase === 'walk') {
      setPouring(false);
      walkingRef.current = true;
      if (stepToward(targetSpot.current)) {
        phaseRef.current = 'pour';
        pourTimerRef.current = 0;
        walkingRef.current = false;
        setPouring(true);
      }
      return;
    }

    if (phase === 'pour') {
      root.position.set(targetSpot.current.x, surface, targetSpot.current.z);
      // Keep walk-in facing — pour forward in the same direction he was moving.
      root.rotation.y = faceYawRef.current;
      setPouring(true);
      pourTimerRef.current += dt;
      if (pourTimerRef.current >= POUR_HOLD_SEC) {
        spotIndexRef.current = (spotIndexRef.current + 1) % WATER_POUR_SPOTS.length;
        setTargetFromSpot(spotIndexRef.current);
        phaseRef.current = 'walk';
        pourTimerRef.current = 0;
        setPouring(false);
        walkingRef.current = true;
      }
      return;
    }

    if (phase === 'exit') {
      setPouring(false);
      walkingRef.current = true;
      if (stepToward(home)) {
        phaseRef.current = 'idle';
        walkingRef.current = false;
        spotIndexRef.current = 0;
        // Only now — man is fully outside — let players resume.
        setBusy(false);
      }
    }
  });

  return (
    <group ref={rootRef} position={[home.x, surface, home.z]}>
      <group ref={modelRoot}>
        <primitive object={person} />
      </group>
      <group ref={canRef} visible={false}>
        <primitive object={canModel} />
        <CanPourStream pouringRef={pouringRef} />
      </group>
    </group>
  );
}

/** Lightweight procedural player — reused by other Class 6 sims. */
export function RealisticFootballPlayer({
  kitColor,
  shortsColor = '#0d47a1',
  skinTone = SKIN,
}: {
  kitColor: string;
  shortsColor?: string;
  skinTone?: string;
}) {
  const leftLeg = useRef<THREE.Group>(null);
  const rightLeg = useRef<THREE.Group>(null);
  const leftArm = useRef<THREE.Group>(null);
  const rightArm = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const swing = Math.sin(t * 7) * 0.5;
    if (leftLeg.current) leftLeg.current.rotation.x = swing;
    if (rightLeg.current) rightLeg.current.rotation.x = -swing;
    if (leftArm.current) leftArm.current.rotation.x = -swing * 0.4;
    if (rightArm.current) rightArm.current.rotation.x = swing * 0.35;
  });

  return (
    <group>
      <mesh position={[0, 1.48, 0]}>
        <sphereGeometry args={[0.13, 16, 16]} />
        <meshStandardMaterial color={skinTone} roughness={0.78} />
      </mesh>
      <mesh position={[0, 1.05, 0]}>
        <boxGeometry args={[0.36, 0.44, 0.2]} />
        <meshStandardMaterial color={kitColor} roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.62, 0]}>
        <boxGeometry args={[0.34, 0.38, 0.18]} />
        <meshStandardMaterial color={shortsColor} roughness={0.8} />
      </mesh>
      <group ref={leftArm} position={[-0.22, 1.15, 0]}>
        <mesh position={[0, -0.22, 0]}>
          <boxGeometry args={[0.1, 0.4, 0.1]} />
          <meshStandardMaterial color={kitColor} roughness={0.75} />
        </mesh>
      </group>
      <group ref={rightArm} position={[0.22, 1.15, 0]}>
        <mesh position={[0, -0.22, 0]}>
          <boxGeometry args={[0.1, 0.4, 0.1]} />
          <meshStandardMaterial color={kitColor} roughness={0.75} />
        </mesh>
      </group>
      <group ref={leftLeg} position={[-0.1, 0.42, 0]}>
        <mesh position={[0, -0.22, 0]}>
          <boxGeometry args={[0.12, 0.42, 0.12]} />
          <meshStandardMaterial color={skinTone} roughness={0.8} />
        </mesh>
      </group>
      <group ref={rightLeg} position={[0.1, 0.42, 0]}>
        <mesh position={[0, -0.22, 0]}>
          <boxGeometry args={[0.12, 0.42, 0.12]} />
          <meshStandardMaterial color={skinTone} roughness={0.8} />
        </mesh>
      </group>
    </group>
  );
}
