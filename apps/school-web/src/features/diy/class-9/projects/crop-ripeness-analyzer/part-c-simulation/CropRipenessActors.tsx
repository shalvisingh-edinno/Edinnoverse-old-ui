'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text, useAnimations } from '@react-three/drei';
import * as THREE from 'three';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { resolveModelUrl, useDiyCharacter, useDiyGltf } from '@/features/diy/shared/models';
import { fitGltfClone } from '@/features/diy/shared/simulation/environment/gltfFit';
import { CROP_RIPENESS_MODELS } from './cropRipenessAssets';
import {
  BELT,
  BELT_SURFACE_Y,
  CRATE_DROP_Y,
  CRATE_SPOTS,
  LAYOUT,
  MODEL_FIT,
  TRUCK_BED_LOCAL,
  PAD_SPOTS,
  PICKUP_THRESHOLD,
  RECHECK_SPOT,
  RIPENESS_HEX,
  RIPENESS_LABEL,
  RIPE_KINDS,
  SENSOR_RAIL,
  SENSOR_SPOTS,
  TOMATO_ON_BELT_Y,
  type CrateFills,
  type CropStoryStep,
  type RipenessKind,
} from './cropRipenessRuntime';

function tintObject(root: THREE.Object3D, hex: string, strength = 1) {
  const color = new THREE.Color(hex);
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const apply = (mat: THREE.Material) => {
      const next = mat.clone() as THREE.MeshStandardMaterial;
      if (strength >= 0.95 && 'map' in next) next.map = null;
      if ('color' in next && next.color instanceof THREE.Color) {
        if (strength >= 0.95) next.color.copy(color);
        else next.color.lerp(color, strength);
      }
      if ('emissive' in next) {
        next.emissive.copy(color).multiplyScalar(strength >= 0.95 ? 0.22 : 0.05);
      }
      next.needsUpdate = true;
      return next;
    };
    if (Array.isArray(mesh.material)) mesh.material = mesh.material.map(apply);
    else if (mesh.material) mesh.material = apply(mesh.material);
  });
}

/** Soft ripeness tint — unripe goes clearly green; ripe/partly keep more of the real tomato look. */
function tintTomato(root: THREE.Object3D, kind: RipenessKind) {
  const tint = new THREE.Color(RIPENESS_HEX[kind]);
  const strength = kind === 'unripe' ? 0.92 : kind === 'partly' ? 0.55 : kind === 'ripe' ? 0.62 : 0.35;
  const clearMap = kind === 'unripe';
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const apply = (mat: THREE.Material) => {
      const next = mat.clone() as THREE.MeshStandardMaterial;
      if (clearMap && 'map' in next) next.map = null;
      if ('color' in next && next.color instanceof THREE.Color) {
        if (clearMap) next.color.copy(tint);
        else next.color.lerp(tint, strength);
      }
      if ('emissive' in next) {
        next.emissive.copy(tint).multiplyScalar(kind === 'unripe' ? 0.12 : 0.04);
      }
      if ('roughness' in next) next.roughness = Math.min(next.roughness ?? 0.7, 0.72);
      next.needsUpdate = true;
      return next;
    };
    if (Array.isArray(mesh.material)) mesh.material = mesh.material.map(apply);
    else if (mesh.material) mesh.material = apply(mesh.material);
  });
}

function crateTintStrength(kind: Exclude<RipenessKind, 'recheck'>) {
  if (kind === 'unripe') return 0.82;
  if (kind === 'partly') return 0.45;
  return 0.4;
}

/** wooden-crates.glb ships a solid shell beside the slatted crate. Keep the net crate only. */
function keepNetCrateOnly(root: THREE.Object3D) {
  const meshes: THREE.Mesh[] = [];
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) meshes.push(mesh);
  });
  meshes.slice(0, -1).forEach((mesh) => mesh.removeFromParent());
  const leftover: THREE.Object3D[] = [];
  root.traverse((child) => {
    if (child !== root && /polysurface/i.test(child.name)) leftover.push(child);
  });
  leftover.forEach((child) => child.removeFromParent());
  // Re-center / re-ground on the visible net crate so tomatoes land inside.
  root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || !child.visible) return;
    let visible = true;
    let node: THREE.Object3D | null = child;
    while (node) {
      if (!node.visible) {
        visible = false;
        break;
      }
      node = node.parent;
    }
    if (visible) box.expandByObject(mesh);
  });
  if (box.isEmpty()) return;
  const center = box.getCenter(new THREE.Vector3());
  root.position.x -= center.x;
  root.position.z -= center.z;
  root.position.y -= box.min.y;
}

function fitMixamoCharacter(scene: THREE.Object3D, height: number, hideProps = false) {
  const clone = skeletonClone(scene) as THREE.Object3D;
  clone.rotation.set(0, 0, 0);
  clone.position.set(0, 0, 0);
  clone.scale.set(1, 1, 1);
  clone.updateMatrixWorld(true);
  const posed = new THREE.Box3().setFromObject(clone);
  const posedSize = posed.getSize(new THREE.Vector3());
  if (posedSize.y < posedSize.x * 0.65 && posedSize.y < posedSize.z * 0.65) {
    clone.rotation.x = -Math.PI / 2;
    clone.updateMatrixWorld(true);
  }
  const box0 = new THREE.Box3().setFromObject(clone);
  const size0 = box0.getSize(new THREE.Vector3());
  clone.scale.setScalar(height / Math.max(size0.y, 0.01));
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
    if (hideProps) {
      const skinned = mesh as THREE.SkinnedMesh;
      if (!skinned.isSkinnedMesh) mesh.visible = false;
    }
  });
  return clone;
}

function groundedClips(animations: THREE.AnimationClip[]) {
  return animations.map(
    (clip) =>
      new THREE.AnimationClip(
        clip.name,
        clip.duration,
        clip.tracks.filter((track) => !track.name.toLowerCase().endsWith('.position')),
      ),
  );
}

/**
 * walking.glb / pull_plant.glb keep Mixamo's Z-up hips (about −90° on X),
 * cancelled by an armature parent. The watering FBX hips parent is already
 * Y-up, so those hip keys lay the body on the floor. Lift them into Y-up.
 */
const HIPS_TO_Y_UP = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);

function clipsForWateringBody(animations: THREE.AnimationClip[]) {
  const key = new THREE.Quaternion();
  return animations.map((clip) => {
    const tracks = clip.tracks
      .filter((track) => !track.name.toLowerCase().endsWith('.position'))
      .map((track) => {
        if (!/hips/i.test(track.name) || !track.name.toLowerCase().endsWith('.quaternion')) {
          return track.clone();
        }
        const next = track.clone();
        const values = next.values;
        for (let i = 0; i < values.length; i += 4) {
          key.set(values[i]!, values[i + 1]!, values[i + 2]!, values[i + 3]!);
          key.premultiply(HIPS_TO_Y_UP);
          values[i] = key.x;
          values[i + 1] = key.y;
          values[i + 2] = key.z;
          values[i + 3] = key.w;
        }
        return next;
      });
    return new THREE.AnimationClip(clip.name, clip.duration, tracks);
  });
}

function ClipBody({
  scene,
  animations,
  active,
  loop,
  playKey = 0,
  hideProps = false,
  height = 1.85,
  timeScale = 1,
  retargetHips = false,
  onReady,
  onFinished,
  playback = 'play',
}: {
  scene: THREE.Object3D;
  animations: THREE.AnimationClip[];
  active: boolean;
  loop: boolean;
  playKey?: number;
  hideProps?: boolean;
  height?: number;
  timeScale?: number;
  /** GLB Mixamo clips played on the watering FBX body. */
  retargetHips?: boolean;
  onReady?: (root: THREE.Object3D) => void;
  onFinished?: () => void;
  /** holdStart freezes frame 0. holdEnd pauses wherever the clip is. */
  playback?: 'play' | 'holdStart' | 'holdEnd';
}) {
  const modelRoot = useRef<THREE.Group>(null);
  const person = useMemo(() => fitMixamoCharacter(scene, height, hideProps), [scene, hideProps, height]);
  const clips = useMemo(
    () => (retargetHips ? clipsForWateringBody(animations) : groundedClips(animations)),
    [animations, retargetHips],
  );
  const { actions, names, mixer } = useAnimations(clips, modelRoot);
  const lastPlayKey = useRef(playKey);

  useEffect(() => {
    onReady?.(person);
  }, [person, onReady]);

  useEffect(() => {
    const preferred =
      actions[names[0] ?? ''] ??
      actions['Armature|mixamo.com|Layer0'] ??
      Object.values(actions).find(Boolean) ??
      null;

    if (!active) {
      Object.values(actions).forEach((action) => {
        if (!action) return;
        action.fadeOut(0.12);
        action.setEffectiveWeight(0);
      });
      return () => {
        preferred?.stop();
      };
    }

    Object.values(actions).forEach((action) => {
      if (!action || action === preferred) return;
      action.fadeOut(0.1);
      action.setEffectiveWeight(0);
    });
    if (!preferred) return;

    if (playback === 'holdEnd') {
      preferred.paused = true;
      preferred.timeScale = 0;
      preferred.enabled = true;
      preferred.setEffectiveWeight(1);
      return () => {
        preferred.fadeOut(0.08);
      };
    }

    if (playback === 'holdStart') {
      preferred.reset();
      preferred.time = 0;
      preferred.enabled = true;
      preferred.setEffectiveWeight(1);
      preferred.setLoop(THREE.LoopOnce, 1);
      preferred.play();
      preferred.paused = true;
      preferred.timeScale = 0;
      return () => {
        preferred.fadeOut(0.08);
      };
    }

    const restarted = lastPlayKey.current !== playKey;
    lastPlayKey.current = playKey;
    preferred.paused = false;
    preferred.enabled = true;
    preferred.setEffectiveWeight(1);
    preferred.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
    preferred.clampWhenFinished = !loop;
    preferred.timeScale = timeScale;
    if (restarted || !preferred.isRunning()) {
      preferred.reset();
      preferred.time = 0;
      preferred.fadeIn(0.12).play();
    }

    return () => {
      preferred.fadeOut(0.08);
    };
  }, [actions, active, loop, mixer, names, playKey, playback, timeScale]);

  useEffect(() => {
    if (!active || loop || !onFinished) return;
    const handler = () => onFinished();
    mixer.addEventListener('finished', handler);
    return () => mixer.removeEventListener('finished', handler);
  }, [active, loop, mixer, onFinished]);

  return (
    <group ref={modelRoot} visible={active}>
      <primitive object={person} />
    </group>
  );
}

function MixamoClipActor({
  url,
  active,
  loop,
  playKey = 0,
  hideProps = false,
  height = 1.85,
  timeScale = 1,
  playback = 'play',
  onReady,
}: {
  url: string;
  active: boolean;
  loop: boolean;
  playKey?: number;
  hideProps?: boolean;
  height?: number;
  timeScale?: number;
  playback?: 'play' | 'holdStart' | 'holdEnd';
  onReady?: (root: THREE.Object3D) => void;
}) {
  const { scene, animations } = useDiyGltf(resolveModelUrl(url));
  return (
    <ClipBody
      scene={scene}
      animations={animations}
      active={active}
      loop={loop}
      playKey={playKey}
      hideProps={hideProps}
      height={height}
      timeScale={timeScale}
      playback={playback}
      onReady={onReady}
    />
  );
}

/** Watering character body, with another Mixamo clip, so walk and pick-up stay the same color. */
function WateringManClip({
  clipUrl,
  active,
  loop,
  playKey,
  height,
  timeScale = 1,
  onReady,
}: {
  clipUrl: string;
  active: boolean;
  loop: boolean;
  playKey: number;
  height: number;
  timeScale?: number;
  onReady?: (root: THREE.Object3D) => void;
}) {
  const body = useDiyCharacter(resolveModelUrl(CROP_RIPENESS_MODELS.watering));
  const { animations } = useDiyGltf(resolveModelUrl(clipUrl));
  return (
    <ClipBody
      scene={body}
      animations={animations}
      active={active}
      loop={loop}
      playKey={playKey}
      hideProps
      height={height}
      timeScale={timeScale}
      retargetHips
      onReady={onReady}
    />
  );
}

function FbxClipActor({
  url,
  active,
  loop,
  playKey = 0,
  height = 1.85,
  onFinished,
  playback = 'play',
}: {
  url: string;
  active: boolean;
  loop: boolean;
  playKey?: number;
  height?: number;
  onFinished?: () => void;
  playback?: 'play' | 'holdStart' | 'holdEnd';
}) {
  const source = useDiyCharacter(resolveModelUrl(url));
  return (
    <ClipBody
      scene={source}
      animations={source.animations ?? []}
      active={active}
      loop={loop}
      playKey={playKey}
      height={height}
      onFinished={onFinished}
      playback={playback}
    />
  );
}

function findRightHandBone(root: THREE.Object3D): THREE.Object3D | null {
  let found: THREE.Object3D | null = null;
  root.traverse((child) => {
    if (found) return;
    const name = child.name.toLowerCase();
    if (
      name.includes('righthand') &&
      !name.includes('index') &&
      !name.includes('thumb') &&
      !name.includes('pinky') &&
      !name.includes('ring') &&
      !name.includes('middle')
    ) {
      found = child;
    }
  });
  return found;
}

type CrateAnchor = {
  x: number;
  z: number;
  rimY: number;
  span: number;
  gripY: number;
  alongX: boolean;
};

/** Rim of the visible crate only — hidden solid shell must not stretch the handle. */
function measureCrateAnchor(root: THREE.Object3D): CrateAnchor {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || !child.visible) return;
    let node: THREE.Object3D | null = child;
    while (node) {
      if (!node.visible) return;
      node = node.parent;
    }
    const geom = mesh.geometry;
    if (!geom) return;
    if (!geom.boundingBox) geom.computeBoundingBox();
    const meshBox = geom.boundingBox;
    if (!meshBox) return;
    const worldBox = meshBox.clone().applyMatrix4(mesh.matrixWorld);
    box.union(worldBox);
  });
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const rimY = box.max.y;
  const alongX = size.x >= size.z;
  const half = (alongX ? size.x : size.z) * 0.46;
  return {
    x: center.x,
    z: center.z,
    rimY,
    span: half,
    gripY: rimY + half * 0.55,
    alongX,
  };
}

function CrateHandle({ anchor }: { anchor: CrateAnchor }) {
  return (
    <group
      position={[anchor.x, anchor.rimY, anchor.z]}
      rotation={[0, anchor.alongX ? 0 : Math.PI / 2, 0]}
    >
      <mesh castShadow>
        <torusGeometry args={[anchor.span, 0.006, 8, 24, Math.PI]} />
        <meshStandardMaterial color="#5c4630" metalness={0.35} roughness={0.45} />
      </mesh>
    </group>
  );
}

const FULL_CRATE_TOMATOES: [number, number, number][] = [
  [-0.07, 0.05, -0.05],
  [0.06, 0.05, -0.04],
  [-0.05, 0.05, 0.06],
  [0.07, 0.05, 0.05],
  [0, 0.12, 0],
  [-0.02, 0.12, 0.03],
];

function CrateTomatoes({ kind }: { kind: Exclude<RipenessKind, 'recheck'> }) {
  const { scene } = useDiyGltf(resolveModelUrl(CROP_RIPENESS_MODELS.tomato));
  const tomatoes = useMemo(
    () =>
      FULL_CRATE_TOMATOES.map((position) => {
        const clone = fitGltfClone(scene, MODEL_FIT.tomatoSettled, {
          castShadow: true,
          receiveShadow: true,
          groundY: true,
        });
        tintTomato(clone, kind);
        return { clone, position };
      }),
    [scene, kind],
  );
  return (
    <group>
      {tomatoes.map((tomato, index) => (
        <primitive key={index} object={tomato.clone} position={tomato.position} />
      ))}
    </group>
  );
}

function CarriedCrate({
  visible,
  kind,
  phase,
  groundPos,
  handBoneRef,
  releaseTarget,
  followWorld,
  useHand,
}: {
  visible: boolean;
  kind: Exclude<RipenessKind, 'recheck'>;
  phase: 'ground' | 'carry' | 'released';
  groundPos: [number, number, number];
  handBoneRef: { current: THREE.Object3D | null };
  releaseTarget: [number, number, number];
  followWorld?: [number, number, number] | null;
  useHand?: boolean;
}) {
  const { scene } = useDiyGltf(resolveModelUrl(CROP_RIPENESS_MODELS.woodenCrates));
  const fitted = useMemo(() => {
    const clone = fitGltfClone(scene, MODEL_FIT.woodenCrateLongest * 0.95, {
      castShadow: true,
      receiveShadow: true,
      groundY: false,
    });
    keepNetCrateOnly(clone);
    tintObject(clone, RIPENESS_HEX[kind], crateTintStrength(kind));
    return { model: clone, anchor: measureCrateAnchor(clone) };
  }, [scene, kind]);
  const { model, anchor } = fitted;

  const groupRef = useRef<THREE.Group>(null);
  const releaseState = useRef<{ start: THREE.Vector3; t0: number } | null>(null);
  const scratchPos = useRef(new THREE.Vector3());

  useEffect(() => {
    if (phase !== 'released') releaseState.current = null;
  }, [phase]);

  useFrame(() => {
    const g = groupRef.current;
    if (!g || !visible) return;
    if (phase === 'ground') {
      g.position.set(groundPos[0], groundPos[1], groundPos[2]);
      return;
    }
    if (phase === 'carry') {
      if (useHand) {
        const hand = handBoneRef.current;
        if (hand) {
          hand.updateWorldMatrix(true, false);
          hand.getWorldPosition(scratchPos.current);
          scratchPos.current.y -= anchor.gripY;
          const parent = g.parent;
          if (parent) {
            parent.updateWorldMatrix(true, false);
            parent.worldToLocal(scratchPos.current);
          }
          g.position.copy(scratchPos.current);
          return;
        }
      }
      if (followWorld) g.position.set(followWorld[0], followWorld[1], followWorld[2]);
      return;
    }
    if (!releaseState.current) {
      releaseState.current = { start: g.position.clone(), t0: performance.now() };
    }
    const { start, t0 } = releaseState.current;
    const t = Math.min(1, (performance.now() - t0) / 480);
    const ease = t * t * (3 - 2 * t);
    g.position.set(
      start.x + (releaseTarget[0] - start.x) * ease,
      start.y + (releaseTarget[1] - start.y) * ease + Math.sin(t * Math.PI) * 0.55,
      start.z + (releaseTarget[2] - start.z) * ease,
    );
  });

  if (!visible) return null;
  return (
    <group ref={groupRef} position={groundPos}>
      <primitive object={model} />
      <CrateTomatoes kind={kind} />
      <CrateHandle anchor={anchor} />
    </group>
  );
}

const SORT_CRATE_LABEL: Record<Exclude<RipenessKind, 'recheck'>, string> = {
  unripe: 'Unripe tomato',
  partly: 'Partly ripe tomato',
  ripe: 'Ripe tomato',
};

function SortingCrate({
  kind,
  full,
}: {
  kind: Exclude<RipenessKind, 'recheck'>;
  full: boolean;
}) {
  const { scene } = useDiyGltf(resolveModelUrl(CROP_RIPENESS_MODELS.woodenCrates));
  const fitted = useMemo(() => {
    const clone = fitGltfClone(scene, MODEL_FIT.woodenCrateLongest, {
      castShadow: true,
      receiveShadow: true,
    });
    keepNetCrateOnly(clone);
    clone.scale.x *= 1.85;
    clone.scale.y *= 1.7;
    keepNetCrateOnly(clone);
    tintObject(clone, RIPENESS_HEX[kind], crateTintStrength(kind));
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    return {
      model: clone,
      anchor: measureCrateAnchor(clone),
      labelZ: box.min.z - 0.01,
      labelY: box.min.y + size.y * 0.55,
      labelWidth: size.x * 0.92,
    };
  }, [scene, kind]);
  const spot = CRATE_SPOTS[kind];
  return (
    <group position={[spot.x, spot.y, spot.z]}>
      <primitive object={fitted.model} />
      <Text
        position={[0, fitted.labelY, fitted.labelZ]}
        rotation={[0, Math.PI, 0]}
        fontSize={0.034}
        color="#fff7ed"
        outlineWidth={0.002}
        outlineColor="#1c1917"
        anchorX="center"
        anchorY="middle"
        maxWidth={fitted.labelWidth}
        textAlign="center"
      >
        {SORT_CRATE_LABEL[kind]}
      </Text>
      {full ? <CrateHandle anchor={fitted.anchor} /> : null}
    </group>
  );
}

/** Short mount for the single sensor at the first belt stop. */
function SensorRail() {
  const spot = SENSOR_SPOTS.unripe;
  return (
    <group position={[spot.x, SENSOR_RAIL.y, spot.z]}>
      <mesh castShadow>
        <boxGeometry args={[0.28, 0.05, 0.05]} />
        <meshStandardMaterial color="#c0c7d1" metalness={0.75} roughness={0.28} />
      </mesh>
      <mesh castShadow position={[0, -0.22, 0]}>
        <boxGeometry args={[0.04, 0.4, 0.04]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.6} roughness={0.35} />
      </mesh>
    </group>
  );
}

/** Overhead color sensor aimed down at the belt, with a red detection beam. */
function OverheadSensor({
  kind,
  active,
  showBeam,
}: {
  kind: Exclude<RipenessKind, 'recheck'>;
  active: boolean;
  showBeam: boolean;
}) {
  const { scene } = useDiyGltf(resolveModelUrl(CROP_RIPENESS_MODELS.colorSensor));
  const model = useMemo(
    () =>
      fitGltfClone(scene, MODEL_FIT.sensorLongest, {
        castShadow: true,
        receiveShadow: true,
        groundY: false,
      }),
    [scene],
  );
  const spot = SENSOR_SPOTS[kind];
  const pad = PAD_SPOTS[kind];
  const beamLen = Math.max(0.08, spot.y - pad.y - 0.05);
  const pulse = useRef(0);

  useFrame((_, dt) => {
    pulse.current += dt;
  });

  const intensity = active ? 1.1 + Math.sin(pulse.current * 10) * 0.25 : 0.55;

  return (
    <group position={[spot.x, spot.y, spot.z]}>
      <mesh castShadow position={[0, 0.04, 0]}>
        <boxGeometry args={[0.1, 0.05, 0.1]} />
        <meshStandardMaterial color="#64748b" metalness={0.5} roughness={0.35} />
      </mesh>
      <primitive object={model} position={[0, -0.02, 0]} rotation={[Math.PI / 2, 0, 0]} />
      {showBeam ? (
        <mesh position={[0, -beamLen / 2, 0]}>
          <cylinderGeometry args={[0.008, 0.012, beamLen, 10]} />
          <meshStandardMaterial
            color="#ff2a2a"
            emissive="#ff2222"
            emissiveIntensity={intensity}
            transparent
            opacity={0.95}
            toneMapped={false}
          />
        </mesh>
      ) : null}
      <pointLight
        color="#ff4444"
        intensity={active ? 1.2 : 0}
        distance={1.4}
        position={[0, -0.15, 0]}
      />
    </group>
  );
}

/** Tomato follows the sorter's hand, then drops straight into the crate. */
const sorterCarry = { holding: false, released: false, x: 0, y: 0.75, z: 0 };
const _handPoint = new THREE.Vector3();
/** Set once the scanned tomato has reached the open end of the belt. */
const beltHandoff = { atEnd: false };

type SorterPhase = 'home' | 'approach' | 'pick' | 'carry' | 'aim' | 'return';

function SorterWorker({
  storyStep,
  kind,
  feedToken,
  onPhaseComplete,
}: {
  storyStep: CropStoryStep;
  kind: RipenessKind;
  feedToken: number;
  onPhaseComplete: (phase: CropStoryStep) => void;
}) {
  const [phase, setPhase] = useState<SorterPhase>('home');
  const phaseRef = useRef<SorterPhase>('home');
  const pos = useRef({ x: BELT.end.x, z: 0.32 });
  const groupRef = useRef<THREE.Group>(null);
  const aimDone = useRef(false);
  const returned = useRef(false);
  const wpRef = useRef(0);
  const walkHandRef = useRef<THREE.Object3D | null>(null);
  const pickHandRef = useRef<THREE.Object3D | null>(null);
  const dest = kind === 'recheck' ? RECHECK_SPOT : CRATE_SPOTS[kind];
  /** Beside the open end, off the belt and clear of the crate row. */
  const standAt = { x: BELT.end.x, z: 0.32 };
  /** Floor past the crates, away from the machine. */
  const outsideX = -2.55;
  const corridorZ = 0.52;
  const placeAt = { x: dest.x - 0.7, z: dest.z };
  const carryPath = [
    { x: standAt.x, z: corridorZ },
    { x: outsideX, z: corridorZ },
    { x: outsideX, z: dest.z },
    placeAt,
  ];
  const returnPath = [
    { x: outsideX, z: dest.z },
    { x: outsideX, z: corridorZ },
    { x: standAt.x, z: corridorZ },
    standAt,
  ];

  useEffect(() => {
    aimDone.current = false;
    returned.current = false;
    wpRef.current = 0;
    beltHandoff.atEnd = false;
    sorterCarry.holding = false;
    sorterCarry.released = false;
    if (storyStep === 'sorting') {
      phaseRef.current = 'approach';
      setPhase('approach');
      return;
    }
    phaseRef.current = 'home';
    setPhase('home');
  }, [storyStep, feedToken]);

  const onPickDone = useCallback(() => {
    if (phaseRef.current !== 'pick') return;
    sorterCarry.holding = true;
    wpRef.current = 0;
    phaseRef.current = 'carry';
    setPhase('carry');
  }, []);

  const onAimDone = useCallback(() => {
    if (phaseRef.current !== 'aim' || aimDone.current) return;
    aimDone.current = true;
    sorterCarry.holding = false;
    wpRef.current = 0;
    phaseRef.current = 'return';
    setPhase('return');
  }, []);

  useFrame((_, dt) => {
    const g = groupRef.current;
    if (!g) return;
    const current = phaseRef.current;
    const path = current === 'carry' ? carryPath : current === 'return' ? returnPath : null;
    const target = path
      ? path[Math.min(wpRef.current, path.length - 1)]!
      : current === 'aim'
        ? placeAt
        : standAt;
    const face =
      current === 'aim'
        ? { x: dest.x, z: dest.z }
        : path
          ? target
          : { x: BELT.end.x, z: BELT.end.z };
    const dx = target.x - pos.current.x;
    const dz = target.z - pos.current.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.03) {
      const step = Math.min(dist, 0.7 * dt);
      pos.current.x += (dx / dist) * step;
      pos.current.z += (dz / dist) * step;
    }
    g.position.set(pos.current.x, 0, pos.current.z);
    g.rotation.y = Math.atan2(face.x - pos.current.x, face.z - pos.current.z);

    if (current === 'approach' && dist < 0.08 && beltHandoff.atEnd) {
      phaseRef.current = 'pick';
      setPhase('pick');
    } else if (path && dist < 0.08) {
      if (wpRef.current < path.length - 1) {
        wpRef.current += 1;
      } else if (current === 'carry') {
        sorterCarry.holding = false;
        sorterCarry.released = true;
        wpRef.current = 0;
        phaseRef.current = 'return';
        setPhase('return');
      } else if (current === 'return' && !returned.current) {
        returned.current = true;
        onPhaseComplete('sorting');
      }
    }

    if (current === 'pick' || sorterCarry.holding) {
      g.updateMatrixWorld(true);
      const hand = current === 'pick' ? pickHandRef.current : walkHandRef.current;
      if (hand) {
        hand.getWorldPosition(_handPoint);
        g.parent?.worldToLocal(_handPoint);
        const reach = Math.hypot(
          _handPoint.x - BELT.end.x,
          _handPoint.y - TOMATO_ON_BELT_Y,
          _handPoint.z - BELT.end.z,
        );
        if (current !== 'pick' || sorterCarry.holding || reach < 0.42) {
          sorterCarry.holding = true;
          sorterCarry.x = _handPoint.x;
          sorterCarry.y = _handPoint.y - 0.03;
          sorterCarry.z = _handPoint.z;
        }
      }
    }
  });

  const sorting = storyStep === 'sorting';
  const picking = sorting && phase === 'pick';
  const dropping = sorting && phase === 'aim';
  const walking = sorting && (phase === 'carry' || phase === 'return');
  const body = useDiyCharacter(resolveModelUrl(CROP_RIPENESS_MODELS.pickingUp));
  const walkClip = useDiyGltf(resolveModelUrl(CROP_RIPENESS_MODELS.walking));
  const dropClip = useDiyCharacter(resolveModelUrl(CROP_RIPENESS_MODELS.aimingArm));
  const height = MODEL_FIT.workerHeight;

  return (
    <group ref={groupRef} position={[standAt.x, 0, standAt.z]}>
      <ClipBody
        scene={body}
        animations={body.animations ?? []}
        active={!picking && !dropping && !walking}
        loop={false}
        playKey={feedToken}
        hideProps
        height={height}
        playback="holdStart"
      />
      <ClipBody
        scene={body}
        animations={walkClip.animations}
        active={walking}
        loop
        playKey={feedToken}
        hideProps
        height={height}
        retargetHips
        timeScale={0.75}
        playback="play"
        onReady={(root) => {
          walkHandRef.current = findRightHandBone(root);
        }}
      />
      <ClipBody
        scene={body}
        animations={body.animations ?? []}
        active={picking}
        loop={false}
        playKey={feedToken}
        hideProps
        height={height}
        onFinished={onPickDone}
        onReady={(root) => {
          pickHandRef.current = findRightHandBone(root);
        }}
      />
      <ClipBody
        scene={body}
        animations={dropClip.animations ?? []}
        active={dropping}
        loop={false}
        playKey={feedToken}
        hideProps
        height={height}
        onFinished={onAimDone}
      />
    </group>
  );
}

function BeltResultScreen({
  kind,
  storyStep,
}: {
  kind: RipenessKind | null;
  storyStep: CropStoryStep;
}) {
  const ready = storyStep === 'sensing' || storyStep === 'sorting' || storyStep === 'dropped';
  const label = kind && ready ? RIPENESS_LABEL[kind] : 'READY';
  const color = kind && ready ? RIPENESS_HEX[kind] : '#cbd5e1';
  return (
    <group position={[0.82, 1.08, 0]} rotation={[0, -Math.PI / 2, 0]}>
      <mesh castShadow>
        <boxGeometry args={[0.42, 0.24, 0.025]} />
        <meshStandardMaterial color="#0b1220" roughness={0.4} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0, 0.014]}>
        <planeGeometry args={[0.36, 0.18]} />
        <meshStandardMaterial color="#06281a" emissive="#064e3b" emissiveIntensity={0.35} />
      </mesh>
      <Text
        position={[0, 0, 0.02]}
        fontSize={0.048}
        color={color}
        anchorX="center"
        anchorY="middle"
        maxWidth={0.34}
        textAlign="center"
      >
        {label}
      </Text>
    </group>
  );
}

function ActiveTomato({
  kind,
  storyStep,
  feedToken,
  scanIndex,
  onPhaseComplete,
}: {
  kind: RipenessKind;
  storyStep: CropStoryStep;
  feedToken: number;
  scanIndex: number;
  onPhaseComplete: (phase: CropStoryStep) => void;
}) {
  const { scene } = useDiyGltf(resolveModelUrl(CROP_RIPENESS_MODELS.tomato));
  const model = useMemo(() => {
    const clone = fitGltfClone(scene, MODEL_FIT.tomatoLongest, {
      castShadow: true,
      receiveShadow: true,
      groundY: true,
    });
    tintTomato(clone, kind);
    return clone;
  }, [scene, kind]);

  const groupRef = useRef<THREE.Group>(null);
  const reportedRef = useRef<CropStoryStep | null>(null);
  const senseTimerRef = useRef<number | null>(null);

  useEffect(() => {
    reportedRef.current = null;
    if (senseTimerRef.current != null) {
      window.clearTimeout(senseTimerRef.current);
      senseTimerRef.current = null;
    }
    if (groupRef.current) {
      groupRef.current.position.set(BELT.start.x, BELT.start.y, BELT.start.z);
      groupRef.current.rotation.set(0, 0, 0);
    }
  }, [kind, feedToken]);

  useEffect(() => {
    reportedRef.current = null;
    if (senseTimerRef.current != null) {
      window.clearTimeout(senseTimerRef.current);
      senseTimerRef.current = null;
    }
  }, [scanIndex]);

  useEffect(() => {
    return () => {
      if (senseTimerRef.current != null) window.clearTimeout(senseTimerRef.current);
    };
  }, []);

  useFrame((_, dt) => {
    const g = groupRef.current;
    if (!g) return;
    const pad = PAD_SPOTS.unripe;
    const crate = kind === 'recheck' ? RECHECK_SPOT : CRATE_SPOTS[kind];
    const onPad = new THREE.Vector3(pad.x, TOMATO_ON_BELT_Y, pad.z);
    const beltEnd = new THREE.Vector3(BELT.end.x, TOMATO_ON_BELT_Y, BELT.end.z);
    const target = new THREE.Vector3(BELT.start.x, BELT.start.y, BELT.start.z);
    let speed = 0;

    if (storyStep === 'feeding') {
      beltHandoff.atEnd = false;
      target.copy(onPad);
      speed = 1.05;
    } else if (storyStep === 'sensing') {
      target.copy(onPad);
      speed = 0;
      if (reportedRef.current !== 'sensing') {
        reportedRef.current = 'sensing';
        senseTimerRef.current = window.setTimeout(() => onPhaseComplete('sensing'), 1200);
      }
    } else if (storyStep === 'sorting') {
      if (sorterCarry.holding) {
        target.set(sorterCarry.x, sorterCarry.y, sorterCarry.z);
        speed = 14;
      } else if (sorterCarry.released) {
        target.set(crate.x, CRATE_DROP_Y, crate.z);
        speed = 9;
      } else {
        target.copy(beltEnd);
        speed = 1.15;
        if (g.position.distanceTo(beltEnd) < 0.07) beltHandoff.atEnd = true;
      }
    } else if (storyStep === 'dropped') {
      target.set(crate.x, CRATE_DROP_Y, crate.z);
      speed = 2.15;
    }

    const inHand = storyStep === 'sorting' && sorterCarry.holding;
    const handScale = inHand ? 0.72 : 1;
    g.scale.setScalar(THREE.MathUtils.lerp(g.scale.x, handScale, 1 - Math.exp(-12 * dt)));

    if (speed > 0) {
      g.position.lerp(target, 1 - Math.exp(-speed * dt));
      if (g.position.distanceTo(target) < 0.055) {
        g.position.copy(target);
        if (storyStep === 'feeding' && reportedRef.current !== 'feeding') {
          reportedRef.current = 'feeding';
          onPhaseComplete('feeding');
        } else if (storyStep === 'dropped' && reportedRef.current !== 'dropped') {
          reportedRef.current = 'dropped';
          onPhaseComplete('dropped');
        }
      }
    } else {
      g.position.lerp(target, 1 - Math.exp(-10 * dt));
    }

    g.rotation.y += dt * (storyStep === 'feeding' ? 2.4 : 0.4);
  });

  return (
    <group ref={groupRef} position={[BELT.start.x, BELT.start.y, BELT.start.z]}>
      <primitive object={model} />
    </group>
  );
}

function SettledTomatoes({
  fills,
  rechecked,
}: {
  fills: CrateFills;
  rechecked: number;
}) {
  const { scene } = useDiyGltf(resolveModelUrl(CROP_RIPENESS_MODELS.tomato));
  const template = useMemo(() => {
    const byKind = {} as Record<RipenessKind, THREE.Object3D>;
    for (const kind of [...RIPE_KINDS, 'recheck'] as RipenessKind[]) {
      const clone = fitGltfClone(scene, MODEL_FIT.tomatoSettled, {
        castShadow: true,
        receiveShadow: true,
        groundY: true,
      });
      tintTomato(clone, kind);
      byKind[kind] = clone;
    }
    return byKind;
  }, [scene]);

  const items = useMemo(() => {
    const list: { key: string; object: THREE.Object3D; x: number; y: number; z: number }[] = [];
    /** Pack tomatoes tightly in the crate interior (color-sort style). */
    const cell = MODEL_FIT.tomatoSettled * 0.72;
    const cols = 2;
    const rows = 2;
    const perLayer = cols * rows;
    for (const kind of RIPE_KINDS) {
      const n = Math.round(fills[kind] / 20);
      const crate = CRATE_SPOTS[kind];
      for (let i = 0; i < n; i++) {
        const object = template[kind].clone(true);
        tintTomato(object, kind);
        const col = i % cols;
        const row = Math.floor(i / cols) % rows;
        const layer = Math.floor(i / perLayer);
        list.push({
          key: `${kind}-${i}`,
          object,
          x: crate.x + (col - (cols - 1) / 2) * cell,
          y: CRATE_DROP_Y + layer * (MODEL_FIT.tomatoSettled * 0.65),
          z: crate.z + (row - (rows - 1) / 2) * cell,
        });
      }
    }
    for (let i = 0; i < Math.min(rechecked, 6); i++) {
      const object = template.recheck.clone(true);
      tintTomato(object, 'recheck');
      list.push({
        key: `recheck-${i}`,
        object,
        x: RECHECK_SPOT.x + ((i % 2) - 0.5) * cell,
        y: CRATE_DROP_Y + Math.floor(i / 2) * (MODEL_FIT.tomatoSettled * 0.65),
        z: RECHECK_SPOT.z,
      });
    }
    return list;
  }, [fills, rechecked, template]);

  return (
    <>
      {items.map((item) => (
        <primitive key={item.key} object={item.object} position={[item.x, item.y, item.z]} />
      ))}
    </>
  );
}

function ClearanceWorker({
  x,
  z,
  visible,
  pose,
  playKey,
  facingYaw = Math.PI,
  crateVisible,
  crateKind,
  cratePhase,
  crateGroundPos,
  crateReleaseTarget,
}: {
  x: number;
  z: number;
  visible: boolean;
  pose: 'walk' | 'pick' | 'place' | 'idle' | 'throw';
  playKey: number;
  facingYaw?: number;
  crateVisible: boolean;
  crateKind: Exclude<RipenessKind, 'recheck'>;
  cratePhase: 'ground' | 'carry' | 'released';
  crateGroundPos: [number, number, number];
  crateReleaseTarget: [number, number, number];
}) {
  const walkHandRef = useRef<THREE.Object3D | null>(null);
  const handBoneRef = useRef<THREE.Object3D | null>(null);
  const onWalkReady = useCallback((root: THREE.Object3D) => {
    walkHandRef.current = findRightHandBone(root);
  }, []);
  useFrame(() => {
    handBoneRef.current = walkHandRef.current;
  });
  const carryFollow: [number, number, number] | null =
    cratePhase === 'carry'
      ? [x + Math.sin(facingYaw) * 0.22, 0.55, z + Math.cos(facingYaw) * 0.28]
      : null;

  return (
    <>
      <group position={[x, 0, z]} rotation={[0, facingYaw, 0]} visible={visible}>
        <WateringManClip
          clipUrl={CROP_RIPENESS_MODELS.walking}
          active={visible && pose === 'walk'}
          loop
          playKey={playKey}
          height={MODEL_FIT.handlerHeight}
          timeScale={1}
          onReady={onWalkReady}
        />
        <WateringManClip
          clipUrl={CROP_RIPENESS_MODELS.pullPlant}
          active={visible && pose === 'pick'}
          loop={false}
          playKey={playKey}
          height={MODEL_FIT.handlerHeight}
        />
        <FbxClipActor
          url={CROP_RIPENESS_MODELS.watering}
          active={visible && (pose === 'place' || pose === 'throw')}
          loop={false}
          playKey={playKey}
          height={MODEL_FIT.handlerHeight}
        />
      </group>
      <CarriedCrate
        visible={visible && crateVisible}
        kind={crateKind}
        phase={cratePhase}
        groundPos={crateGroundPos}
        handBoneRef={handBoneRef}
        releaseTarget={crateReleaseTarget}
        followWorld={carryFollow}
        useHand={cratePhase === 'carry'}
      />
    </>
  );
}

function ParkedCrate({
  position,
  kind,
}: {
  position: [number, number, number];
  kind: Exclude<RipenessKind, 'recheck'>;
}) {
  const { scene } = useDiyGltf(resolveModelUrl(CROP_RIPENESS_MODELS.woodenCrates));
  const fitted = useMemo(() => {
    const clone = fitGltfClone(scene, MODEL_FIT.woodenCrateLongest * 0.95, {
      castShadow: true,
      receiveShadow: true,
    });
    keepNetCrateOnly(clone);
    tintObject(clone, RIPENESS_HEX[kind], crateTintStrength(kind));
    return { model: clone, anchor: measureCrateAnchor(clone) };
  }, [scene, kind]);
  return (
    <group position={position}>
      <primitive object={fitted.model} />
      <CrateTomatoes kind={kind} />
      <CrateHandle anchor={fitted.anchor} />
    </group>
  );
}

export interface CropRipenessActorsProps {
  activeKind: RipenessKind | null;
  feedToken: number;
  storyStep: CropStoryStep;
  scanIndex: number;
  fills: CrateFills;
  rechecked: number;
  oledLine: string;
  ledOn: boolean;
  ripeningCount: number;
  holdingCount: number;
  dispatchCount: number;
  clearanceVisible: boolean;
  clearanceX: number;
  clearanceZ: number;
  clearancePlayKey: number;
  clearanceYaw: number;
  clearancePose: 'walk' | 'pick' | 'place' | 'idle' | 'throw';
  flyingCrateKind: Exclude<RipenessKind, 'recheck'>;
  flyingCratePhase: 'ground' | 'carry' | 'released';
  flyingCrateVisible: boolean;
  flyingCrateGround: [number, number, number];
  flyingCrateTarget: [number, number, number];
  bedLoads: Array<Exclude<RipenessKind, 'recheck'>>;
  onPhaseComplete: (phase: CropStoryStep) => void;
}

/** Crates parented to the pickup so they stay on the bed floor and leave with the truck. */
export function TruckBedCargo({
  loads,
}: {
  loads: Array<Exclude<RipenessKind, 'recheck'>>;
}) {
  return (
    <>
      {loads.map((kind, i) => (
        <ParkedCrate
          key={`bed-${kind}-${i}`}
          kind={kind}
          position={[
            TRUCK_BED_LOCAL[0] + (i - (loads.length - 1) / 2) * 0.36,
            TRUCK_BED_LOCAL[1],
            TRUCK_BED_LOCAL[2],
          ]}
        />
      ))}
    </>
  );
}

export function CropRipenessActors(props: CropRipenessActorsProps) {
  const {
    activeKind,
    feedToken,
    storyStep,
    scanIndex,
    fills,
    rechecked,
    ripeningCount,
    holdingCount,
    dispatchCount,
    onPhaseComplete,
  } = props;
  const showActive = activeKind != null && storyStep !== 'idle';

  return (
    <group>
      {RIPE_KINDS.map((kind) => (
        <SortingCrate key={kind} kind={kind} full={fills[kind] >= PICKUP_THRESHOLD} />
      ))}
      <SensorRail />
      <OverheadSensor kind="unripe" active={storyStep === 'sensing'} showBeam={storyStep === 'sensing'} />
      <BeltResultScreen kind={activeKind} storyStep={storyStep} />
      <Suspense fallback={null}>
        <SorterWorker
          storyStep={storyStep}
          kind={activeKind ?? 'unripe'}
          feedToken={feedToken}
          onPhaseComplete={onPhaseComplete}
        />
      </Suspense>
      <SettledTomatoes fills={fills} rechecked={rechecked} />
      {showActive && activeKind ? (
        <ActiveTomato
          key={`${activeKind}-${feedToken}`}
          kind={activeKind}
          storyStep={storyStep}
          feedToken={feedToken}
          scanIndex={scanIndex}
          onPhaseComplete={onPhaseComplete}
        />
      ) : null}
      <ClearanceWorker
        x={props.clearanceX}
        z={props.clearanceZ}
        visible={props.clearanceVisible}
        pose={props.clearancePose}
        playKey={props.clearancePlayKey}
        facingYaw={props.clearanceYaw}
        crateVisible={props.flyingCrateVisible}
        crateKind={props.flyingCrateKind}
        cratePhase={props.flyingCratePhase}
        crateGroundPos={props.flyingCrateGround}
        crateReleaseTarget={props.flyingCrateTarget}
      />
      {Array.from({ length: ripeningCount }).map((_, i) => (
        <ParkedCrate
          key={`rip-${i}`}
          kind="unripe"
          position={[LAYOUT.ripeningRack[0] + i * 0.55, 0, LAYOUT.ripeningRack[2]]}
        />
      ))}
      {Array.from({ length: holdingCount }).map((_, i) => (
        <ParkedCrate
          key={`hold-${i}`}
          kind="partly"
          position={[LAYOUT.holdingRack[0] + i * 0.55, 0, LAYOUT.holdingRack[2]]}
        />
      ))}
      {Array.from({ length: dispatchCount }).map((_, i) => (
        <ParkedCrate
          key={`pack-${i}`}
          kind="ripe"
          position={[LAYOUT.dispatch[0] + i * 0.58, 0, LAYOUT.dispatch[2]]}
        />
      ))}
    </group>
  );
}

useDiyGltf.preload(resolveModelUrl(CROP_RIPENESS_MODELS.walking));
useDiyGltf.preload(resolveModelUrl(CROP_RIPENESS_MODELS.pullPlant));
useDiyCharacter.preload(resolveModelUrl(CROP_RIPENESS_MODELS.watering));
useDiyCharacter.preload(resolveModelUrl(CROP_RIPENESS_MODELS.pickingUp));
useDiyCharacter.preload(resolveModelUrl(CROP_RIPENESS_MODELS.aimingArm));
