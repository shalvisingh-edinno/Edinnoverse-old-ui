'use client';

import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useAnimations } from '@react-three/drei';

import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { loadDiyCharacter, resolveModelUrl, useDiyCharacter } from '@/features/diy/shared/models';
import { fitGltfClone } from '@/features/diy/shared/simulation/environment';
import { FLOOD_MODELS } from './floodAssets';
import { FloodEnclosureCircuit } from './FloodMonitorCircuit';
import { useOceanWaveAudio, useRainAudio, useFloodSirenAudio } from './useOceanWaveAudio';
import {
  CANAL_WATER_LENGTH,
  FLOOD_BEACH_PACKS,
  FLOOD_POLE,
  FLOOD_STATION,
  RIVER_CLOVER,
  RIVER_FLOWERS,
  SEA_SURFACE_Y,
  SEA_WIDTH,
  SHORE_X,
  distanceToWaterSurfaceY,
  type FloodGuardMode,
  type RiverBankSpot,
} from './floodRuntime';
import { useDiyGltf } from '@/features/diy/shared/models';

function FittedProp({
  url,
  size,
  position,
  rotationY = 0,
  groundY = true,
}: {
  url: string;
  size: number;
  position: [number, number, number];
  rotationY?: number;
  groundY?: boolean;
}) {
  const { scene } = useDiyGltf(url);
  const object = useMemo(
    () =>
      fitGltfClone(scene, size, {
        castShadow: true,
        receiveShadow: true,
        groundY,
      }),
    [scene, size, groundY],
  );
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={object} />
    </group>
  );
}

const _bankDummy = new THREE.Object3D();

/**
 * Bake a fitted GLB (world transforms applied) into one InstancedMesh.
 * Raw mesh.geometry without matrixWorld was stretching stones into thin planes.
 */
function InstancedBankProps({ url, spots }: { url: string; spots: readonly RiverBankSpot[] }) {
  const { scene } = useDiyGltf(url);
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const prepared = useMemo(() => {
    const fitted = fitGltfClone(scene, 1, { castShadow: false, receiveShadow: false });
    fitted.updateMatrixWorld(true);

    const geos: THREE.BufferGeometry[] = [];
    let material: THREE.Material | null = null;

    fitted.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh || !mesh.geometry) return;
      const geo = mesh.geometry.clone();
      geo.applyMatrix4(mesh.matrixWorld);
      geos.push(geo);
      if (!material) {
        const src = mesh.material;
        material = (Array.isArray(src) ? src[0]! : src).clone();
      }
    });

    if (!geos.length || !material) return null;

    const merged =
      geos.length === 1 ? geos[0]! : mergeGeometries(geos, false) ?? geos[0]!;
    merged.computeBoundingBox();
    const box = merged.boundingBox!;
    const center = box.getCenter(new THREE.Vector3());
    merged.translate(-center.x, -box.min.y, -center.z);

    return { geometry: merged, material };
  }, [scene]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh || !prepared) return;
    for (let i = 0; i < spots.length; i++) {
      const spot = spots[i]!;
      _bankDummy.position.set(spot.position[0], spot.position[1], spot.position[2]);
      _bankDummy.rotation.set(0, spot.rotationY, 0);
      _bankDummy.scale.setScalar(spot.size);
      _bankDummy.updateMatrix();
      mesh.setMatrixAt(i, _bankDummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [prepared, spots]);

  if (!prepared || spots.length === 0) return null;

  return (
    <instancedMesh
      ref={meshRef}
      args={[prepared.geometry, prepared.material, spots.length]}
      castShadow
      receiveShadow
      frustumCulled={false}
    />
  );
}

/**
 * Beach shoreline flora on the land side only.
 * Shore rocks / stones removed from the scene (Phase 1).
 */
function ShorelineFlora({ includeFlowers = true }: { includeFlowers?: boolean }) {
  return (
    <group name="shoreline-flora">
      <InstancedBankProps url={FLOOD_MODELS.cloverGrass} spots={RIVER_CLOVER} />
      {/* Own boundary: flowers load after the cover, and suspending the shared
          one would blank the sea and circuit pole until they arrive. */}
      {includeFlowers ? (
        <Suspense fallback={null}>
          <InstancedBankProps url={FLOOD_MODELS.flower} spots={RIVER_FLOWERS} />
        </Suspense>
      ) : null}
    </group>
  );
}

/** Utility pole beside the sea with weatherproof Arduino enclosure. */
function DistributionPoleWithCircuit({
  greenOn,
  yellowOn,
  redOn,
  buzzerOn,
}: {
  greenOn: boolean;
  yellowOn: boolean;
  redOn: boolean;
  buzzerOn: boolean;
}) {
  const { scene } = useDiyGltf(FLOOD_MODELS.pole);
  const pole = useMemo(
    () =>
      fitGltfClone(scene, FLOOD_POLE.size, {
        castShadow: true,
        receiveShadow: true,
      }),
    [scene],
  );

  return (
    <group position={FLOOD_POLE.position} rotation={[0, FLOOD_POLE.rotationY, 0]}>
      <primitive object={pole} />
      <group
        position={[FLOOD_POLE.boxX, FLOOD_POLE.boxY, FLOOD_POLE.boxZ]}
        rotation={[0, FLOOD_POLE.boxRotationY, 0]}
      >
        <Suspense fallback={null}>
          <FloodEnclosureCircuit
            greenOn={greenOn}
            yellowOn={yellowOn}
            redOn={redOn}
            buzzerOn={buzzerOn}
          />
        </Suspense>
      </group>
    </group>
  );
}

const GUARD_HEIGHT = 1.85;
const SOLE_EPSILON = 0.015;
const BEACH_FLOOR_Y = 0;

function findHips(root: THREE.Object3D | null): THREE.Object3D | null {
  if (!root) return null;
  let hips: THREE.Object3D | null = null;
  root.traverse((obj) => {
    if (hips) return;
    if (/mixamorighips|hips/i.test(obj.name)) hips = obj;
  });
  return hips;
}

function normalizeBone(name: string) {
  return name.toLowerCase().replace(/^.*[:|]/, '').replace(/[^a-z0-9]/g, '');
}

/**
 * Retarget a Mixamo clip onto the guard rig (Hand Raising FBX → walking guard).
 * Drops root translation so the beach parent owns world motion.
 */
function retargetClip(clip: THREE.AnimationClip, rig: THREE.Object3D, name: string) {
  const exact = new Set<string>();
  const normalized = new Map<string, string>();
  rig.traverse((node) => {
    if (!node.name) return;
    exact.add(node.name);
    const key = normalizeBone(node.name);
    if (!normalized.has(key)) normalized.set(key, node.name);
  });

  const tracks: THREE.KeyframeTrack[] = [];
  clip.tracks.forEach((track) => {
    const dot = track.name.lastIndexOf('.');
    if (dot < 0) return;
    const target = track.name.slice(0, dot);
    const property = track.name.slice(dot + 1);
    if (property === 'position') return;

    const bone = exact.has(target) ? target : normalized.get(normalizeBone(target));
    if (!bone) return;

    const copy = track.clone();
    copy.name = `${bone}.${property}`;
    tracks.push(copy);
  });

  return tracks.length ? new THREE.AnimationClip(name, clip.duration, tracks) : null;
}

/** Yaw from a world point toward another (XZ plane). */
function yawToward(from: THREE.Vector3, toX: number, toZ: number) {
  return Math.atan2(toX - from.x, toZ - from.z);
}

/** Keep Mixamo hip Y bob; clear XZ so the beach parent drives the path. */
function clearHipsRootMotionXZ(hips: THREE.Object3D | null) {
  if (!hips) return;
  hips.position.x = 0;
  hips.position.z = 0;
}

/** Same Mixamo guard prep as Class 6 motion-detection-light. */
function prepareFloodGuard(source: THREE.Object3D, height = GUARD_HEIGHT) {
  const root = skeletonClone(source);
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
    const center = box2.getCenter(new THREE.Vector3());
    root.position.x -= center.x;
    root.position.z -= center.z;
    root.position.y -= box2.min.y;
  }

  return { root, leftToe: soles[0] ?? null, rightToe: soles[1] ?? null };
}

function findNamedBone(root: THREE.Object3D, patterns: RegExp[]): THREE.Object3D | null {
  let found: THREE.Object3D | null = null;
  root.traverse((child) => {
    if (found) return;
    const n = child.name || '';
    if (patterns.some((re) => re.test(n))) found = child;
  });
  return found;
}

function findNeckBone(root: THREE.Object3D): THREE.Object3D | null {
  return (
    findNamedBone(root, [/mixamorig:?Neck/i]) ??
    findNamedBone(root, [/neck_06/i]) ??
    findNamedBone(root, [/neck/i])
  );
}

function findHeadBone(root: THREE.Object3D): THREE.Object3D | null {
  return (
    findNamedBone(root, [/mixamorig:?Head$/i]) ??
    findNamedBone(root, [/head_07/i]) ??
    findNamedBone(root, [/jaw_09/i]) ??
    findNamedBone(root, [/head/i])
  );
}

/** Fit a static prop GLB to an absolute world size (not bone-scaled). */
function fitToWorldSize(source: THREE.Object3D, worldSize: number) {
  const clone = source.clone(true);
  clone.position.set(0, 0, 0);
  clone.rotation.set(0, 0, 0);
  clone.scale.set(1, 1, 1);
  clone.updateMatrixWorld(true);
  const size = new THREE.Box3().setFromObject(clone).getSize(new THREE.Vector3());
  clone.scale.setScalar(worldSize / Math.max(size.x, size.y, size.z, 0.001));
  clone.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(clone);
  clone.position.sub(box.getCenter(new THREE.Vector3()));
  clone.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = false;
  });
  return clone;
}

const _whistlePos = new THREE.Vector3();
const _whistleFwd = new THREE.Vector3();
const _whistleUp = new THREE.Vector3(0, 1, 0);
const _whistleBodyQ = new THREE.Quaternion();
const _capPos = new THREE.Vector3();
const _capFwd = new THREE.Vector3();
const _capUp = new THREE.Vector3(0, 1, 0);
const _capBodyQ = new THREE.Quaternion();
const _moveScratch = new THREE.Vector3();
const _soleScratch = new THREE.Vector3();

function stepToward(
  pos: THREE.Vector3,
  yawRef: { current: number },
  target: THREE.Vector3,
  speed: number,
  dt: number,
  arrive = 0.4,
): boolean {
  _moveScratch.copy(target).sub(pos);
  _moveScratch.y = 0;
  const dist = _moveScratch.length();
  if (dist <= arrive) return false;
  _moveScratch.normalize();
  pos.addScaledVector(_moveScratch, Math.min(dist, speed * dt));
  yawRef.current = Math.atan2(_moveScratch.x, _moveScratch.z);
  return true;
}

/**
 * Both whistle GLBs (pipeline meshopt). Hang on collar; blow at mouth on critical/evac.
 * Position is bone world → lifeguard local each frame.
 */
function LifeguardWhistle({
  person,
  bodyRef,
  blowing,
}: {
  person: THREE.Object3D;
  bodyRef: RefObject<THREE.Group | null>;
  blowing: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const { scene: neckScene } = useDiyGltf(FLOOD_MODELS.whistle);
  const { scene: blowScene } = useDiyGltf(FLOOD_MODELS.whistleBlow);
  const hangWhistle = useMemo(() => fitToWorldSize(neckScene, 0.16), [neckScene]);
  const blowWhistle = useMemo(() => fitToWorldSize(blowScene, 0.15), [blowScene]);
  const neckBone = useMemo(() => findNeckBone(person), [person]);
  const headBone = useMemo(() => findHeadBone(person), [person]);

  useLayoutEffect(() => {
    // Mixamo collar / mouth orientation for the motion-detection guard.
    hangWhistle.rotation.set(0.35, 0, Math.PI / 2);
    hangWhistle.position.set(0, -0.02, 0);
    blowWhistle.rotation.set(0.1, Math.PI, 0);
    blowWhistle.position.set(0, 0, 0);
  }, [hangWhistle, blowWhistle]);

  useLayoutEffect(() => {
    hangWhistle.visible = !blowing;
    blowWhistle.visible = blowing;
  }, [hangWhistle, blowWhistle, blowing]);

  useFrame(() => {
    const group = groupRef.current;
    const body = bodyRef.current;
    if (!group || !body) return;

    const bone = blowing ? headBone ?? neckBone : neckBone ?? headBone;
    if (bone) {
      bone.updateWorldMatrix(true, false);
      bone.getWorldPosition(_whistlePos);
    } else {
      _whistlePos.set(0, blowing ? 1.62 : 1.48, 0.08);
      body.localToWorld(_whistlePos);
    }

    body.getWorldQuaternion(_whistleBodyQ);
    _whistleFwd.set(0, 0, 1).applyQuaternion(_whistleBodyQ).normalize();
    if (blowing) {
      // At the mouth (slightly above the lips) while critical / evacuating.
      _whistlePos.addScaledVector(_whistleUp, 0.02).addScaledVector(_whistleFwd, 0.12);
      body.worldToLocal(_whistlePos);
      group.position.copy(_whistlePos);
      group.rotation.set(0, Math.PI, 0);
    } else {
      // Pendant on the chest below the Mixamo neck bone.
      _whistlePos.addScaledVector(_whistleUp, -0.14).addScaledVector(_whistleFwd, 0.09);
      body.worldToLocal(_whistlePos);
      group.position.copy(_whistlePos);
      group.rotation.set(0, 0, 0);
    }
  });

  return (
    <group ref={groupRef}>
      {!blowing ? (
        <>
          <mesh rotation={[Math.PI / 2.4, 0, 0]} position={[0, 0.055, -0.01]}>
            <torusGeometry args={[0.06, 0.0045, 8, 24]} />
            <meshStandardMaterial color="#1e293b" roughness={0.85} metalness={0.1} />
          </mesh>
          <mesh position={[0, -0.025, 0.012]}>
            <cylinderGeometry args={[0.004, 0.004, 0.08, 8]} />
            <meshStandardMaterial color="#111827" roughness={0.9} />
          </mesh>
        </>
      ) : null}
      <primitive object={hangWhistle} />
      <primitive object={blowWhistle} />
    </group>
  );
}

/**
 * Officer captain cap — follows the Mixamo head bone in guard-local space each frame.
 */
function LifeguardCap({
  person,
  bodyRef,
}: {
  person: THREE.Object3D;
  bodyRef: RefObject<THREE.Group | null>;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const { scene } = useDiyGltf(FLOOD_MODELS.officerCap);
  const cap = useMemo(() => fitToWorldSize(scene, 0.32), [scene]);
  const headBone = useMemo(() => findHeadBone(person), [person]);

  useLayoutEffect(() => {
    // +180° from previous yaw so the brim faces the correct way.
    cap.rotation.set(-0.15, Math.PI / 2 + Math.PI, 0);
    cap.position.set(0, 0, 0);
  }, [cap]);

  useFrame(() => {
    const group = groupRef.current;
    const body = bodyRef.current;
    if (!group || !body) return;

    if (headBone) {
      headBone.updateWorldMatrix(true, false);
      headBone.getWorldPosition(_capPos);
    } else {
      _capPos.set(0, 1.7, 0);
      body.localToWorld(_capPos);
    }

    body.getWorldQuaternion(_capBodyQ);
    _capFwd.set(0, 0, 1).applyQuaternion(_capBodyQ).normalize();
    // Sit on the crown — slightly forward so the brim isn't behind the skull.
    _capPos.addScaledVector(_capUp, 0.12).addScaledVector(_capFwd, 0.08);
    body.worldToLocal(_capPos);
    group.position.copy(_capPos);
    group.rotation.set(0, 0, 0);
  });

  return (
    <group ref={groupRef}>
      <primitive object={cap} />
    </group>
  );
}

/** Beach officer — yellow: stop facing circuit; red: hand-raise + whistle; then run inland. */
function Lifeguard({ mode = 'patrol' }: { mode?: FloodGuardMode }) {
  const groupRef = useRef<THREE.Group>(null);
  const animRef = useRef<THREE.Group>(null);
  const leftToeRef = useRef<THREE.Object3D | null>(null);
  const rightToeRef = useRef<THREE.Object3D | null>(null);
  const hipsRef = useRef<THREE.Object3D | null>(null);
  const guardFbx = useDiyCharacter(FLOOD_MODELS.lifeguard);
  const person = useMemo(() => {
    const prepared = prepareFloodGuard(guardFbx);
    leftToeRef.current = prepared.leftToe;
    rightToeRef.current = prepared.rightToe;
    hipsRef.current = findHips(prepared.root);
    return prepared.root;
  }, [guardFbx]);
  const blowing = mode === 'critical' || mode === 'evac';

  // Load Hand Raising off the Suspense path — the 4.8MB FBX was freezing the
  // beach scene. With optimized assets this is the 0.6MB GLB conversion.
  const [raiseClip, setRaiseClip] = useState<THREE.AnimationClip | null>(null);
  useEffect(() => {
    let cancelled = false;
    const disposeMeshes = (root: THREE.Object3D) => {
      root.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.geometry?.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => m?.dispose?.());
        }
      });
    };
    loadDiyCharacter(resolveModelUrl(FLOOD_MODELS.handRaising)).then(
      (fbx) => {
        if (cancelled) {
          disposeMeshes(fbx);
          return;
        }
        const src = (fbx.animations ?? []).find((c) => c.duration > 0.05) ?? fbx.animations?.[0];
        const raised = src ? retargetClip(src, person, 'raiseHand') : null;
        setRaiseClip(raised);
        // Keep only the clip — dispose the heavy mesh payload.
        disposeMeshes(fbx);
      },
      () => {
        if (!cancelled) setRaiseClip(null);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [person]);

  const clips = useMemo(() => {
    const list: THREE.AnimationClip[] = [];
    const walkSrc = (guardFbx.animations ?? []).find((c) => c.duration > 0.05);
    if (walkSrc) {
      const walk = walkSrc.clone();
      walk.name = 'walk';
      list.push(walk);
    }
    if (raiseClip) list.push(raiseClip);
    return list;
  }, [guardFbx.animations, raiseClip]);

  const { actions } = useAnimations(clips, animRef);
  const pos = useRef(new THREE.Vector3(...FLOOD_STATION.officer));
  const yaw = useRef(FLOOD_STATION.officerYaw);
  const patrolToEnd = useRef(true);
  const target = useRef(new THREE.Vector3());

  useEffect(() => {
    const walk = actions.walk;
    const raise = actions.raiseHand;
    if (!walk && !raise) return;

    if (mode === 'critical') {
      walk?.fadeOut(0.2);
      if (raise) {
        raise.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.2).play();
        raise.timeScale = 1;
      }
      return;
    }

    raise?.fadeOut(0.15);
    if (walk) {
      if (!walk.isRunning()) {
        walk.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.15).play();
      }
      walk.timeScale = mode === 'warning' ? 0 : 0.95;
    }
  }, [actions, mode]);

  useFrame((_, dt) => {
    const group = groupRef.current;
    const model = animRef.current;
    if (!group) return;

    let moving = false;
    if (mode === 'warning') {
      // Face the distribution-pole circuit while Yellow LED is on.
      const pole = FLOOD_POLE.position;
      yaw.current = yawToward(pos.current, pole[0], pole[2]);
    } else if (mode === 'critical') {
      // Opposite of warning — face beach people so the hand-raise reads as a signal.
      const pole = FLOOD_POLE.position;
      yaw.current = yawToward(pos.current, pole[0], pole[2]) + Math.PI;
    } else if (mode === 'evac') {
      target.current.set(...FLOOD_STATION.officerShelter);
      moving = stepToward(pos.current, yaw, target.current, 3.6, dt);
    } else if (mode === 'safeReturn') {
      target.current.set(...FLOOD_STATION.officer);
      moving = stepToward(pos.current, yaw, target.current, 2.6, dt, 0.35);
      if (!moving) {
        yaw.current = FLOOD_STATION.officerYaw;
        patrolToEnd.current = true;
      }
    } else {
      if (patrolToEnd.current) target.current.set(...FLOOD_STATION.officerPatrolEnd);
      else target.current.set(...FLOOD_STATION.officer);
      moving = stepToward(pos.current, yaw, target.current, 1.45, dt);
      if (!moving) patrolToEnd.current = !patrolToEnd.current;
    }

    group.position.copy(pos.current);
    group.rotation.set(0, yaw.current, 0);

    if (!hipsRef.current) hipsRef.current = findHips(person);
    clearHipsRootMotionXZ(hipsRef.current);
    person.position.x = 0;
    person.position.z = 0;

    if (model) {
      let minToe = Infinity;
      for (const toe of [leftToeRef.current, rightToeRef.current]) {
        if (!toe) continue;
        toe.getWorldPosition(_soleScratch);
        if (_soleScratch.y < minToe) minToe = _soleScratch.y;
      }
      if (Number.isFinite(minToe)) {
        model.position.y += BEACH_FLOOR_Y + SOLE_EPSILON - minToe;
        model.position.y = THREE.MathUtils.clamp(model.position.y, -0.2, 0.35);
      }
    }

    const walk = actions.walk;
    if (walk && mode !== 'critical') {
      const want =
        mode === 'warning' ? 0 : mode === 'evac' ? 1.85 : mode === 'safeReturn' ? 1.55 : moving ? 0.95 : 0.85;
      walk.timeScale = THREE.MathUtils.lerp(walk.timeScale, want, 1 - Math.exp(-8 * dt));
    }
  });

  return (
    <group ref={groupRef} position={FLOOD_STATION.officer} rotation={[0, FLOOD_STATION.officerYaw, 0]}>
      <group ref={animRef}>
        <primitive object={person} />
      </group>
      <Suspense fallback={null}>
        <LifeguardCap person={person} bodyRef={groupRef} />
        <LifeguardWhistle person={person} bodyRef={groupRef} blowing={blowing} />
      </Suspense>
    </group>
  );
}

/**
 * Full sea with zigzag shoreline + white foam wash,
 * and morph wave tiles on the open water.
 */
function shoreZigzag(t: number, phase = 0) {
  return (
    Math.sin(t * Math.PI * 6.5 + phase) * 2.1 +
    Math.sin(t * Math.PI * 14.0 + phase * 1.4) * 1.05 +
    Math.sin(t * Math.PI * 2.4 + phase * 0.6) * 1.55 +
    Math.sin(t * Math.PI * 23.0 + phase * 2.1) * 0.45
  );
}

function WavySea({
  distanceCm,
  lowWave = false,
  highWave = false,
  raining = false,
  floodCoverage = 0,
  muted = false,
}: {
  distanceCm: number;
  lowWave?: boolean;
  highWave?: boolean;
  raining?: boolean;
  floodCoverage?: number;
  muted?: boolean;
}) {
  const { scene, animations } = useDiyGltf(FLOOD_MODELS.water);
  const mixersRef = useRef<THREE.AnimationMixer[]>([]);
  const surfaceRef = useRef<THREE.Group>(null);
  const surgeRef = useRef<THREE.Group>(null);
  const fillRef = useRef<THREE.Mesh>(null);
  const shoreRef = useRef<THREE.Mesh>(null);
  const foamRef = useRef<THREE.Mesh>(null);
  const washRef = useRef<THREE.Mesh>(null);
  const surgeStartRef = useRef<number | null>(null);
  const lowWaveDone = useRef(false);
  const surgeActive = lowWave || highWave || raining || floodCoverage > 0.02;

  useOceanWaveAudio({
    active: true,
    heavyWave: highWave || floodCoverage > 0.3,
    raining,
    muted,
    intensity: 0.45 + (raining ? 0.25 : 0) + (highWave ? 0.3 : 0) + (lowWave ? 0.15 : 0) + floodCoverage * 0.35,
  });
  useRainAudio({ raining, muted, intensity: raining ? 0.55 + floodCoverage * 0.2 : 0 });

  useEffect(() => {
    if (lowWave || highWave || raining) {
      surgeStartRef.current = performance.now() * 0.001;
      if (lowWave) lowWaveDone.current = false;
    } else if (floodCoverage <= 0.02) {
      surgeStartRef.current = null;
    }
  }, [lowWave, highWave, raining, floodCoverage]);

  const midZ = -8;
  const seaEdgeX = SHORE_X - 0.35;
  const seaFarX = seaEdgeX - SEA_WIDTH;
  const seaMidX = (seaFarX + seaEdgeX) * 0.5;
  const seaW = seaEdgeX - seaFarX;
  const seaLen = Math.max(CANAL_WATER_LENGTH + 60, 170);
  const halfW = seaW * 0.5;
  const halfL = seaLen * 0.5;

  const TILE = 24;
  const step = TILE * 0.48;
  const colCount = Math.max(2, Math.ceil(seaW / step) + 2);
  const rowCount = Math.max(2, Math.ceil(seaLen / step) + 2);

  const { seaBodyGeo, shoreCapGeo, washGeo, foamGeo } = useMemo(() => {
    const segs = 72;

    const makeShoreShape = (edgeOffset: number) => {
      const body = new THREE.Shape();
      body.moveTo(-halfW, -halfL);
      body.lineTo(-halfW, halfL);
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const z = halfL - t * seaLen;
        body.lineTo(halfW + shoreZigzag(t) + edgeOffset, z);
      }
      body.lineTo(-halfW, -halfL);
      return body;
    };

    /** Thin ribbon along zigzag: outerOffset further aage onto sand than innerOffset. */
    const makeRibbon = (outerOffset: number, innerOffset: number, phase = 0) => {
      const shape = new THREE.Shape();
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const z = halfL - t * seaLen;
        const x = halfW + shoreZigzag(t, phase) + outerOffset;
        if (i === 0) shape.moveTo(x, z);
        else shape.lineTo(x, z);
      }
      for (let i = segs; i >= 0; i--) {
        const t = i / segs;
        const z = halfL - t * seaLen;
        const x = halfW + shoreZigzag(t, phase) + innerOffset;
        shape.lineTo(x, z);
      }
      const geo = new THREE.ShapeGeometry(shape, 8);
      geo.rotateX(-Math.PI / 2);
      return geo;
    };

    // Teal sea edge stays behind the white foam (tips must not poke onto sand).
    const body = makeShoreShape(0.4);
    const extrude = new THREE.ExtrudeGeometry(body, {
      depth: 1,
      bevelEnabled: false,
      curveSegments: 1,
    });
    extrude.rotateX(-Math.PI / 2);

    const cap = new THREE.ShapeGeometry(body, 12);
    cap.rotateX(-Math.PI / 2);

    // White foam sits aage of the teal zigzag so it hides the sharp tips.
    const wash = makeRibbon(4.8, -0.8, 0);
    const foam = makeRibbon(6.8, 3.4, 0);

    return {
      seaBodyGeo: extrude,
      shoreCapGeo: cap,
      washGeo: wash,
      foamGeo: foam,
    };
  }, [halfW, halfL, seaLen]);

  // Every tile is the same wave: fit, scale its morphs and restyle it once,
  // then clone that template — clones share its geometry and materials.
  // Doing it per tile cloned ~100 copies of the morph-target buffers and
  // re-measured quantized vertices each time, a multi-second main-thread stall
  // right as the scene first appears.
  const tileTemplate = useMemo(() => {
    const MORPH_Y_AMP = 12;
    const clone = scene.clone(true);
    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    clone.scale.set(1, 1, 1);

    clone.updateMatrixWorld(true);
    const box0 = new THREE.Box3();
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh || !mesh.geometry) return;
      mesh.geometry.computeBoundingBox();
      if (!mesh.geometry.boundingBox) return;
      const b = mesh.geometry.boundingBox.clone();
      b.applyMatrix4(mesh.matrixWorld);
      box0.union(b);
    });
    const size0 = box0.isEmpty()
      ? new THREE.Box3().setFromObject(clone).getSize(new THREE.Vector3())
      : box0.getSize(new THREE.Vector3());

    clone.scale.set(
      TILE / Math.max(size0.x, 0.01),
      1.65 / Math.max(size0.y, 0.01),
      TILE / Math.max(size0.z, 0.01),
    );
    clone.updateMatrixWorld(true);

    const box1 = new THREE.Box3().setFromObject(clone);
    const c = box1.getCenter(new THREE.Vector3());
    clone.position.x -= c.x;
    clone.position.z -= c.z;
    clone.position.y -= box1.min.y;

    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh || !mesh.geometry) return;
      mesh.frustumCulled = false;
      mesh.renderOrder = 3;

      const morphPos = mesh.geometry.morphAttributes?.position;
      if (morphPos?.length) {
        mesh.geometry = mesh.geometry.clone();
        const amps = mesh.geometry.morphAttributes.position!;
        for (const attr of amps) {
          const arr = attr.array as Float32Array;
          for (let i = 1; i < arr.length; i += 3) arr[i]! *= MORPH_Y_AMP;
          attr.needsUpdate = true;
        }
        mesh.morphTargetInfluences = mesh.morphTargetInfluences?.length
          ? mesh.morphTargetInfluences
          : new Array(amps.length).fill(0);
      }

      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const next = mats.map((mat) => {
        const std = (mat as THREE.MeshStandardMaterial).clone();
        std.transparent = true;
        std.opacity = 0.92;
        std.roughness = 0.26;
        std.metalness = 0.04;
        std.color?.set('#3ea9b8');
        std.depthWrite = false;
        std.needsUpdate = true;
        return std;
      });
      mesh.material = next.length === 1 ? next[0]! : next;
    });
    return clone;
  }, [scene]);

  const tiles = useMemo(() => {
    const list: { object: THREE.Object3D; x: number; z: number }[] = [];
    const startX = -halfW + TILE * 0.35;
    const startZ = -halfL + TILE * 0.3;
    // Hide morph-tile tips behind the white foam — no teal jagged past foam.
    const maxTileX = halfW - TILE * 0.48;

    for (let ix = 0; ix < colCount; ix++) {
      for (let iz = 0; iz < rowCount; iz++) {
        const lx = startX + ix * step;
        const lz = startZ + iz * step;
        if (lx > maxTileX) continue;
        list.push({ object: tileTemplate.clone(true), x: lx, z: lz });
      }
    }
    return list;
  }, [tileTemplate, colCount, rowCount, halfW, halfL, step]);

  useEffect(() => {
    const mixers: THREE.AnimationMixer[] = [];
    tiles.forEach((tile, i) => {
      const mixer = new THREE.AnimationMixer(tile.object);
      for (const clip of animations) {
        const action = mixer.clipAction(clip);
        action.reset();
        action.setLoop(THREE.LoopRepeat, Infinity);
        action.enabled = true;
        action.setEffectiveWeight(1);
        action.timeScale = 0.85;
        // Stagger phases so crests don't move in lockstep across the sea.
        action.time = (i * 0.19) % Math.max(clip.duration, 0.01);
        action.play();
      }
      mixers.push(mixer);
    });
    mixersRef.current = mixers;
    return () => {
      for (const mixer of mixers) {
        mixer.stopAllAction();
        mixer.uncacheRoot(mixer.getRoot());
      }
      mixersRef.current = [];
    };
  }, [tiles, animations]);

  useFrame((state, dt) => {
    for (const mixer of mixersRef.current) mixer.update(dt);
    const targetY = distanceToWaterSurfaceY(distanceCm) + floodCoverage * 1.35;
    const floodT =
      1 -
      (Math.min(100, Math.max(5, distanceCm)) - 5) / 95;
    for (const mixer of mixersRef.current) {
      mixer.timeScale = 0.95 + floodT * 0.25 + (highWave ? 0.2 : 0) + floodCoverage * 0.35;
    }

    const t = state.clock.elapsedTime;
    let surgeX: number;
    let surgeRate: number;
    let heightBoost = floodCoverage * 0.55;

    if (lowWave && surgeStartRef.current != null && !lowWaveDone.current) {
      // Single wash up to ~half beach, then recede (water level stays via cm state).
      const elapsed = Math.max(0, performance.now() * 0.001 - surgeStartRef.current);
      const cycle = Math.sin(Math.min(1, elapsed / 3.2) * Math.PI);
      surgeX = cycle * 5.2;
      surgeRate = 3.2;
      heightBoost += cycle * 0.12;
      if (elapsed > 3.4) lowWaveDone.current = true;
    } else if (highWave && surgeStartRef.current != null) {
      // Sustained tide from the horizon — not a splash.
      const elapsed = Math.max(0, performance.now() * 0.001 - surgeStartRef.current);
      const rise = Math.min(1, elapsed / 8);
      surgeX = 1.2 + rise * 6.5 + Math.sin(elapsed * 0.35) * 0.4;
      surgeRate = 1.6;
      heightBoost += rise * 0.28;
    } else if (floodCoverage > 0.02) {
      surgeX = 4 + floodCoverage * 18;
      surgeRate = 2.2;
    } else if (raining && surgeStartRef.current != null) {
      const elapsed = Math.max(0, performance.now() * 0.001 - surgeStartRef.current);
      const wash =
        Math.sin(elapsed * 0.7) * 0.72 +
        Math.sin(elapsed * 0.7 * 1.35 + 0.85) * 0.2;
      const maxAage = 9.2 + floodT * 2.2;
      const n = (wash + 1) * 0.5;
      surgeX = -1.4 + n * (maxAage + 1.4);
      surgeRate = 2.9;
      heightBoost += (0.35 + n * 0.65) * (0.05 + floodT * 0.1);
    } else {
      const surgeAmp = 0.85 + floodT * 1.05;
      const surge =
        Math.sin(t * 0.85) * surgeAmp +
        Math.sin(t * 1.65) * (0.24 + floodT * 0.22);
      surgeX = THREE.MathUtils.clamp(surge, -0.8, 2.0);
      surgeRate = 4.2;
    }

    const follow = 1 - Math.exp(-surgeRate * Math.min(dt, 0.05));
    const soft = 1 - Math.exp(-2.8 * Math.min(dt, 0.05));

    if (fillRef.current) {
      const fillH = Math.min(0.16 + floodCoverage * 0.9, Math.max(0.1, (targetY + heightBoost) * 0.22));
      fillRef.current.scale.y = THREE.MathUtils.lerp(
        fillRef.current.scale.y || fillH,
        fillH,
        soft,
      );
      fillRef.current.position.y = 0;
    }
    const topY = Math.max(
      SEA_SURFACE_Y,
      Math.min(0.16 + floodCoverage * 1.1, 0.1 + (targetY + heightBoost) * 0.08),
    );
    if (shoreRef.current) {
      shoreRef.current.position.y = THREE.MathUtils.lerp(shoreRef.current.position.y, topY, soft);
    }
    if (surfaceRef.current) {
      surfaceRef.current.position.y = THREE.MathUtils.lerp(
        surfaceRef.current.position.y,
        topY + 0.01,
        soft,
      );
    }
    if (surgeRef.current) {
      surgeRef.current.position.x = THREE.MathUtils.lerp(
        surgeRef.current.position.x,
        surgeX,
        follow,
      );
    }
    const foamY = Math.max(0.05, Math.min(0.14 + floodCoverage * 0.8, 0.05 + (targetY + heightBoost) * 0.08));
    if (washRef.current) washRef.current.position.y = foamY;
    if (foamRef.current) {
      foamRef.current.position.y = foamY + 0.012;
      const mat = foamRef.current.material as THREE.MeshStandardMaterial;
      if (mat) {
        mat.opacity = surgeActive
          ? 0.78 + floodT * 0.12 + Math.sin(t * 1.35) * 0.08
          : 0.62 + floodT * 0.22 + Math.sin(t * 1.9) * 0.1;
      }
    }
  });

  const startY = distanceToWaterSurfaceY(distanceCm);
  // Keep shore layers thin — no tall step wall at the zigzag.
  const thinFill = Math.min(0.16, Math.max(0.1, startY * 0.22));
  const sheetY = Math.max(SEA_SURFACE_Y, thinFill);

  return (
    <group name="wavy-sea" position={[seaMidX, 0, midZ]}>
      <group ref={surgeRef}>
        {/* Thin sea volume — avoids thick staircase edge */}
        <mesh
          ref={fillRef}
          geometry={seaBodyGeo}
          position={[0, 0, 0]}
          scale={[1, thinFill, 1]}
          receiveShadow
        >
          <meshStandardMaterial color="#3ea9b8" roughness={0.28} metalness={0.04} />
        </mesh>
        <mesh
          ref={shoreRef}
          geometry={shoreCapGeo}
          position={[0, sheetY, 0]}
          renderOrder={2}
        >
          <meshStandardMaterial color="#3ea9b8" roughness={0.26} metalness={0.04} />
        </mesh>
        <group ref={surfaceRef} position={[0, sheetY + 0.01, 0]}>
          {tiles.map((tile, i) => (
            <group key={i} position={[tile.x, 0, tile.z]}>
              <primitive object={tile.object} />
            </group>
          ))}
        </group>
        {/* Zigzag wash + white foam on the shore — same as before */}
        <mesh
          ref={washRef}
          geometry={washGeo}
          position={[0, sheetY + 0.008, 0]}
          renderOrder={3}
        >
          <meshStandardMaterial
            color="#3ea9b8"
            transparent
            opacity={0.88}
            roughness={0.28}
            metalness={0.04}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh
          ref={foamRef}
          geometry={foamGeo}
          position={[0, sheetY + 0.016, 0]}
          renderOrder={4}
        >
          <meshStandardMaterial
            color="#f5fffe"
            transparent
            opacity={0.72}
            roughness={0.85}
            metalness={0}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>
    </group>
  );
}

/** Beach loungers / chairs from CDN pack — palms hidden so they don't block Coastal Overview. */
function BeachPackProps() {
  const { scene } = useDiyGltf(FLOOD_MODELS.beachPack);
  const clones = useMemo(() => {
    return FLOOD_BEACH_PACKS.map((spot) => {
      const object = fitGltfClone(scene, spot.size, {
        castShadow: true,
        receiveShadow: true,
      });
      object.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (!mesh.isMesh || !mesh.material) return;
        const label = `${mesh.name} ${mesh.parent?.name ?? ''}`.toLowerCase();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        const isPalm =
          /palm|corn|leaf|frond|foliage|tree/.test(label) ||
          mats.some((m) => /palm|corn|leaf|frond/.test((m.name || '').toLowerCase()));
        // Keep chairs / loungers; drop oversized plant cards that blocked the shore.
        if (isPalm) {
          mesh.visible = false;
          return;
        }
        const needsCutout =
          /chair|lounge|umbrell|towel|buoy|ring/.test(label) === false &&
          /leaf|frond/.test(label);
        if (!needsCutout) return;
        const nextMats = mats.map((mat) => {
          const std = (mat as THREE.MeshStandardMaterial).clone();
          std.alphaTest = 0.4;
          std.transparent = false;
          std.depthWrite = true;
          std.side = THREE.DoubleSide;
          std.color?.set('#ffffff');
          if (std.map) {
            std.map.colorSpace = THREE.SRGBColorSpace;
            std.map.needsUpdate = true;
          }
          std.needsUpdate = true;
          return std;
        });
        mesh.material = nextMats.length === 1 ? nextMats[0]! : nextMats;
      });
      return object;
    });
  }, [scene]);

  return (
    <>
      {FLOOD_BEACH_PACKS.map((spot, i) => (
        <group key={i} position={spot.position} rotation={[0, spot.rotationY, 0]}>
          <primitive object={clones[i]!} />
        </group>
      ))}
    </>
  );
}

export interface FloodActorsProps {
  distanceCm: number;
  greenOn: boolean;
  yellowOn: boolean;
  redOn: boolean;
  buzzerOn: boolean;
  raining?: boolean;
  lowWave?: boolean;
  highWave?: boolean;
  floodCoverage?: number;
  guardMode?: FloodGuardMode;
  night?: boolean;
  muted?: boolean;
  sirenOn?: boolean;
  /** Beach pack / flora extras after first-paint cover. */
  deferredScenery?: boolean;
}

export function FloodActors({
  distanceCm,
  greenOn,
  yellowOn,
  redOn,
  buzzerOn,
  raining = false,
  lowWave = false,
  highWave = false,
  floodCoverage = 0,
  guardMode = 'patrol',
  night = false,
  muted = false,
  sirenOn = false,
  deferredScenery = false,
}: FloodActorsProps) {
  useFloodSirenAudio(sirenOn, muted);

  return (
    <>
      <Suspense fallback={null}>
        <ShorelineFlora includeFlowers={deferredScenery} />
        <WavySea
          distanceCm={distanceCm}
          lowWave={lowWave}
          highWave={highWave}
          raining={raining}
          floodCoverage={floodCoverage}
          muted={muted}
        />
        <DistributionPoleWithCircuit
          greenOn={greenOn}
          yellowOn={yellowOn}
          redOn={redOn}
          buzzerOn={buzzerOn}
        />
      </Suspense>
      <Suspense fallback={null}>
        <Lifeguard mode={guardMode} />
      </Suspense>
      {deferredScenery ? (
        <Suspense fallback={null}>
          <BeachPackProps />
        </Suspense>
      ) : null}
    </>
  );
}















