'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, useAnimations } from '@react-three/drei';

import * as THREE from 'three';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { DriverState } from './ambulanceBayTypes';
import { DRIVER_WAITING, MR_ARORA_POS, PRIMARY_AMBULANCE_POS, STATION_ORIGIN } from './ambulanceBayTypes';
import { ALCOHOL_MODELS } from './alcoholAssets';
import { useDiyGltf, useDiyCharacter } from '@/features/diy/shared/models';

const PERSON_HEIGHT = 1.7;
const SOLE_EPSILON = 0.008;

function inPlaceClips(clips: THREE.AnimationClip[]) {
  return clips.map(
    (clip, i) =>
      new THREE.AnimationClip(
        clip.name || `clip_${i}`,
        clip.duration,
        clip.tracks.filter((track) => !track.name.toLowerCase().endsWith('.position')),
      ),
  );
}

function fitGrounded(source: THREE.Object3D, height: number) {
  const root = skeletonClone(source);
  root.position.set(0, 0, 0);
  root.rotation.set(0, 0, 0);
  root.scale.set(1, 1, 1);
  root.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(root);
  root.scale.setScalar(height / Math.max(box.getSize(new THREE.Vector3()).y, 0.01));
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

/** Mixamo FBX: keep embedded color maps + material colors (do not flatten to white). */
function prepareFbxPerson(source: THREE.Object3D, height: number) {
  const root = skeletonClone(source);
  root.position.set(0, 0, 0);
  root.rotation.set(0, 0, 0);
  root.scale.set(1, 1, 1);
  root.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(root);
  root.scale.setScalar(height / Math.max(box.getSize(new THREE.Vector3()).y, 0.01));
  root.updateMatrixWorld(true);

  root.traverse((child) => {
    const mesh = child as THREE.SkinnedMesh;
    if (!mesh.isMesh) return;
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const converted = mats.map((mat) => {
      const old = mat as THREE.MeshPhongMaterial | THREE.MeshStandardMaterial | null;
      const map = old && 'map' in old ? old.map : null;
      if (map) {
        map.colorSpace = THREE.SRGBColorSpace;
        map.anisotropy = 8;
        map.needsUpdate = true;
      }
      const color = old && 'color' in old && old.color ? old.color.clone() : new THREE.Color('#c8b9a6');
      return new THREE.MeshStandardMaterial({
        name: old?.name,
        color: map ? new THREE.Color('#ffffff') : color,
        map: map ?? null,
        roughness: 0.62,
        metalness: 0.04,
        side: THREE.DoubleSide,
        transparent: !!old && 'transparent' in old ? !!old.transparent : false,
        opacity: old && 'opacity' in old ? (old.opacity ?? 1) : 1,
      });
    });
    mesh.material = Array.isArray(mesh.material) ? converted : converted[0];
  });

  const box2 = new THREE.Box3().setFromObject(root);
  const center = box2.getCenter(new THREE.Vector3());
  root.position.x -= center.x;
  root.position.z -= center.z;
  root.position.y -= box2.min.y;
  root.updateMatrixWorld(true);
  return root;
}

function fitLayingPerson(source: THREE.Object3D, bodyLength: number) {
  const root = skeletonClone(source);
  root.position.set(0, 0, 0);
  root.rotation.set(0, 0, 0);
  root.scale.set(1, 1, 1);
  root.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const along = Math.max(size.x, size.z, 0.01);
  root.scale.setScalar(bodyLength / along);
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

function fitLongest(source: THREE.Object3D, longest: number, ground = true) {
  const root = source.clone(true);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  root.scale.setScalar(longest / Math.max(size.x, size.y, size.z, 0.01));
  root.updateMatrixWorld(true);
  const box2 = new THREE.Box3().setFromObject(root);
  const center = box2.getCenter(new THREE.Vector3());
  root.position.x -= center.x;
  root.position.z -= center.z;
  if (ground) root.position.y -= box2.min.y;
  else root.position.y -= center.y;
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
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

function FloatingNameTag({
  title,
  subtitle,
  accent,
}: {
  title: string;
  subtitle?: string;
  accent: string;
}) {
  return (
    <Html position={[0, 1.95, 0]} center sprite distanceFactor={7} style={{ pointerEvents: 'none' }}>
      <div style={{ position: 'relative', filter: 'drop-shadow(0 3px 8px rgba(15,23,42,0.35))' }}>
        <div
          style={{
            background: accent,
            color: '#fff',
            borderRadius: 28,
            padding: subtitle ? '8px 18px 10px' : '7px 16px',
            minWidth: 118,
            textAlign: 'center',
            fontFamily: 'system-ui, sans-serif',
            lineHeight: 1.15,
          }}
        >
          <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: 0.4 }}>{title}</div>
          {subtitle ? (
            <div style={{ marginTop: 3, fontSize: 9, fontWeight: 600, opacity: 0.92 }}>{subtitle}</div>
          ) : null}
        </div>
        <div
          style={{
            position: 'absolute',
            left: '22%',
            bottom: -7,
            width: 16,
            height: 16,
            borderRadius: '50%',
            background: accent,
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: '32%',
            bottom: -14,
            width: 10,
            height: 10,
            borderRadius: '50%',
            background: accent,
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: '40%',
            bottom: -18,
            width: 6,
            height: 6,
            borderRadius: '50%',
            background: accent,
          }}
        />
      </div>
    </Html>
  );
}

export function CoordinatorActor({ subtitle = 'Ambulance coordinator' }: { subtitle?: string }) {
  const { scene, animations } = useDiyGltf(ALCOHOL_MODELS.clipboardMedic);
  const groupRef = useRef<THREE.Group>(null);
  const person = useMemo(() => fitGrounded(scene, PERSON_HEIGHT), [scene]);
  const clips = useMemo(() => inPlaceClips(animations ?? []), [animations]);
  const { actions } = useAnimations(clips, groupRef);

  useEffect(() => {
    const first = Object.values(actions)[0];
    if (!first) return;
    if (!first.isRunning()) first.reset().fadeIn(0.2).play();
    first.setLoop(THREE.LoopRepeat, Infinity);
    first.timeScale = 0.85;
    const id = requestAnimationFrame(() => {
      if (groupRef.current) plantSoles(groupRef.current);
    });
    return () => cancelAnimationFrame(id);
  }, [actions]);

  return (
    <group position={MR_ARORA_POS} rotation={[0, 0.35, 0]}>
      <group ref={groupRef}>
        <primitive object={person} />
      </group>
      <FloatingNameTag title="MR. ARORA" subtitle={subtitle} accent="#1e3a8a" />
    </group>
  );
}

export function DriverActor({ driver }: { driver: DriverState }) {
  const wrapRef = useRef<THREE.Group>(null);
  const modelRef = useRef<THREE.Group>(null);
  const initialized = useRef(false);
  const walkingRef = useRef(false);
  const [walking, setWalking] = useState(false);

  const fbx = useDiyCharacter(ALCOHOL_MODELS.driverWalk);
  const person = useMemo(() => prepareFbxPerson(fbx, PERSON_HEIGHT), [fbx]);
  const clips = useMemo(() => inPlaceClips(fbx.animations ?? []), [fbx.animations]);
  const { actions } = useAnimations(clips, modelRef);

  useEffect(() => {
    if (driver.status === 'waiting') {
      initialized.current = false;
      walkingRef.current = false;
      setWalking(false);
    }
  }, [driver.id, driver.status]);

  useEffect(() => {
    const walk = Object.values(actions)[0];
    if (!walk) return;
    walk.reset().play();
    walk.setLoop(THREE.LoopRepeat, Infinity);
    walk.timeScale = walking ? 1 : 0;
    if (!walking) walk.time = 0;
  }, [actions, walking]);

  useFrame((_, delta) => {
    if (!wrapRef.current || driver.hidden) return;

    if (!initialized.current) {
      const startX = driver.status === 'approaching' ? DRIVER_WAITING[0] : driver.x;
      const startZ = driver.status === 'approaching' ? DRIVER_WAITING[1] : driver.z;
      wrapRef.current.position.set(startX, 0, startZ);
      initialized.current = true;
    }

    const dx = driver.x - wrapRef.current.position.x;
    const dz = driver.z - wrapRef.current.position.z;
    const dist = Math.hypot(dx, dz);

    const moveStatus =
      driver.status === 'approaching' ||
      driver.status === 'returning' ||
      driver.status === 'walking-to-ambulance' ||
      driver.status === 'denied';

    const shouldWalk = moveStatus && dist > 0.08;
    if (shouldWalk !== walkingRef.current) {
      walkingRef.current = shouldWalk;
      setWalking(shouldWalk);
    }

    const speed =
      driver.status === 'walking-to-ambulance'
        ? 1.55
        : driver.status === 'returning'
          ? 1.35
          : 1.45;
    if (dist > 0.001 && driver.status !== 'waiting' && driver.status !== 'at-station' && driver.status !== 'boarding') {
      const step = Math.min(1, (speed * delta) / dist);
      wrapRef.current.position.x += dx * step;
      wrapRef.current.position.z += dz * step;
    } else if (driver.status === 'waiting' || driver.status === 'at-station' || driver.status === 'boarding') {
      wrapRef.current.position.x = THREE.MathUtils.lerp(wrapRef.current.position.x, driver.x, Math.min(1, delta * 8));
      wrapRef.current.position.z = THREE.MathUtils.lerp(wrapRef.current.position.z, driver.z, Math.min(1, delta * 8));
    }

    let faceX = driver.x;
    let faceZ = driver.z;
    if (shouldWalk) {
      faceX = driver.x;
      faceZ = driver.z;
    } else if (driver.status === 'waiting' || driver.status === 'returning') {
      faceX = MR_ARORA_POS[0];
      faceZ = MR_ARORA_POS[2];
    } else if (driver.status === 'walking-to-ambulance' || driver.status === 'boarding') {
      faceX = PRIMARY_AMBULANCE_POS[0];
      faceZ = PRIMARY_AMBULANCE_POS[2];
    } else if (driver.status === 'at-station' || driver.status === 'approaching') {
      faceX = STATION_ORIGIN[0];
      faceZ = STATION_ORIGIN[2];
    }

    const targetYaw = Math.atan2(faceX - wrapRef.current.position.x, faceZ - wrapRef.current.position.z);
    wrapRef.current.rotation.y = THREE.MathUtils.lerp(wrapRef.current.rotation.y, targetYaw, Math.min(1, delta * 6));
  });

  if (driver.hidden || driver.status === 'in-ambulance') return null;

  return (
    <group ref={wrapRef}>
      <group ref={modelRef}>
        <primitive object={person} />
      </group>
      <FloatingNameTag title="DRIVER" subtitle={driver.label} accent="#0369a1" />
    </group>
  );
}

function LoopingFigure({
  url,
  height,
  position,
  yaw,
  timeScale = 0.9,
  plant = true,
  laying = false,
  bodyLength = 1.68,
  groundBias = 0,
}: {
  url: string;
  height: number;
  position: [number, number, number];
  yaw: number;
  timeScale?: number;
  plant?: boolean;
  laying?: boolean;
  bodyLength?: number;
  groundBias?: number;
}) {
  const { scene, animations } = useDiyGltf(url);
  const groupRef = useRef<THREE.Group>(null);
  const plantedRef = useRef(false);
  const plantFramesRef = useRef(0);
  const person = useMemo(
    () => (laying ? fitLayingPerson(scene, bodyLength) : fitGrounded(scene, height)),
    [scene, height, laying, bodyLength],
  );
  const clips = useMemo(() => inPlaceClips(animations ?? []), [animations]);
  const { actions } = useAnimations(clips, groupRef);

  useEffect(() => {
    plantedRef.current = false;
    plantFramesRef.current = 0;
    const first = Object.values(actions)[0];
    if (first) {
      first.reset().fadeIn(0.15).play();
      first.setLoop(THREE.LoopRepeat, Infinity);
      first.timeScale = timeScale;
    }
  }, [actions, timeScale]);

  useFrame(() => {
    if (!groupRef.current || !plant) return;
    if (plantedRef.current) return;
    plantFramesRef.current += 1;
    if (plantFramesRef.current < 4) return;
    plantSoles(groupRef.current);
    groupRef.current.position.y += groundBias;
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

function FittedProp({
  url,
  longest,
  position,
  yaw = 0,
}: {
  url: string;
  longest: number;
  position: [number, number, number];
  yaw?: number;
}) {
  const { scene } = useDiyGltf(url);
  const obj = useMemo(() => fitLongest(scene, longest), [scene, longest]);
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <primitive object={obj} />
    </group>
  );
}

export function HospitalAmbientSet() {
  return (
    <group>
      {/* Stretcher long along X; patient rotated 90° to lie along the bed. */}
      <FittedProp url={ALCOHOL_MODELS.stretcher} longest={2.2} position={[-6.85, 0, 1.05]} yaw={Math.PI / 2} />
      <LoopingFigure
        url={ALCOHOL_MODELS.vomiting}
        height={1.62}
        laying
        bodyLength={1.68}
        position={[-6.85, 0.14, 1.05]}
        yaw={Math.PI}
        plant={false}
      />
      <LoopingFigure
        url={ALCOHOL_MODELS.clipboardMedic}
        height={1.68}
        position={[-5.55, 0, 1.5]}
        yaw={Math.atan2(-6.85 - -5.55, 1.05 - 1.5)}
        plant
      />
    </group>
  );
}

export function BreathStandProp() {
  const { scene } = useDiyGltf(ALCOHOL_MODELS.stand);
  const stand = useMemo(() => fitLongest(scene, 2.35), [scene]);
  return (
    <group position={[2.2, 0, 3.55]} rotation={[0, 0, 0]}>
      <primitive object={stand} />
    </group>
  );
}

export function ParkedFleetAmbulances() {
  const spots: [number, number, number][] = [
    [-9.85, 0.02, 4.35],
    [-9.85, 0.02, 1.23],
    [-9.85, 0.02, -1.89],
    [-9.85, 0.02, -5.01],
  ];
  return (
    <group>
      {spots.map((pos, i) => (
        <FittedProp
          key={i}
          url={ALCOHOL_MODELS.fleetAmbulance}
          longest={3.05}
          position={pos}
          yaw={Math.PI / 2}
        />
      ))}
    </group>
  );
}

function fitAmbulanceVan(scene: THREE.Object3D, longest = 3.35) {
  const root = fitLongest(scene, longest);
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) mesh.frustumCulled = false;
  });
  return root;
}

/** Driver-side cab door — swings open when the driver is beside the van, closes after boarding. */
function AmbulanceCabGate({ open }: { open: boolean }) {
  const hingeRef = useRef<THREE.Group>(null);
  const angleRef = useRef(0);
  const target = open ? Math.PI * 0.72 : 0;

  useFrame((_, delta) => {
    if (!hingeRef.current) return;
    angleRef.current = THREE.MathUtils.damp(angleRef.current, target, 8, delta);
    hingeRef.current.rotation.y = angleRef.current;
  });

  return (
    <group ref={hingeRef} position={[-1.05, 0.72, 0.92]}>
      {/* Panel hangs toward the rear from the front hinge. */}
      <mesh position={[0.02, 0.52, -0.46]} castShadow receiveShadow>
        <boxGeometry args={[0.07, 1.08, 0.92]} />
        <meshStandardMaterial color="#f4f4f5" roughness={0.55} metalness={0.12} />
      </mesh>
      <mesh position={[0.025, 0.52, -0.46]} castShadow>
        <boxGeometry args={[0.02, 0.16, 0.92]} />
        <meshStandardMaterial color="#dc2626" roughness={0.45} metalness={0.08} />
      </mesh>
      <mesh position={[-0.02, 0.58, -0.18]}>
        <boxGeometry args={[0.05, 0.1, 0.08]} />
        <meshStandardMaterial color="#111827" roughness={0.4} metalness={0.35} />
      </mesh>
      <mesh position={[0.02, 0.92, -0.46]}>
        <boxGeometry args={[0.02, 0.28, 0.42]} />
        <meshStandardMaterial color="#1e293b" roughness={0.25} metalness={0.4} transparent opacity={0.55} />
      </mesh>
    </group>
  );
}

export function RealisticAmbulance({
  position,
  departing,
  homePosition,
  doorOpen = false,
  headlightsOn = false,
}: {
  position: [number, number, number];
  departing: boolean;
  bayIndex?: number;
  homePosition: [number, number, number];
  driverInCab?: boolean;
  doorOpen?: boolean;
  headlightsOn?: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  const home = useRef(new THREE.Vector3(...homePosition));
  const lightPhase = useRef(0);
  const { scene } = useDiyGltf(ALCOHOL_MODELS.fleetAmbulance);
  const van = useMemo(() => fitAmbulanceVan(scene), [scene]);
  const facingYaw = 0;
  const gateOpen = doorOpen && !departing;

  useEffect(() => {
    home.current.set(...homePosition);
    if (ref.current) ref.current.position.set(...homePosition);
  }, [homePosition]);

  useEffect(() => {
    if (departing) return;
    home.current.set(...homePosition);
    if (ref.current) {
      ref.current.position.set(...homePosition);
      ref.current.rotation.y = facingYaw;
    }
  }, [departing, homePosition]);

  useFrame((s) => {
    lightPhase.current = s.clock.elapsedTime;
    if (!ref.current) return;
    ref.current.rotation.y = facingYaw;
    if (departing) {
      ref.current.position.z += 0.055;
      ref.current.position.x = THREE.MathUtils.lerp(ref.current.position.x, home.current.x, 0.08);
    }
  });

  const lightsOn = headlightsOn || departing;
  const flash = departing
    ? 0.95 + Math.sin(lightPhase.current * 10) * 0.45
    : lightsOn
      ? 0.55 + Math.sin(lightPhase.current * 4) * 0.15
      : 0.22;

  return (
    <group ref={ref} position={position} rotation={[0, facingYaw, 0]}>
      <primitive object={van} />
      <AmbulanceCabGate open={gateOpen} />
      {/* Mounted always, dimmed instead of unmounted: light counts are part of
          every material's shader program cache key, so gating these on state
          recompiled every shader in the scene on the first toggle. */}
          <spotLight
            position={[1.65, 0.55, 0.4]}
            angle={0.45}
            penumbra={0.5}
            intensity={lightsOn ? 2.2 : 0}
            distance={14}
            color="#fff7d6"
          />
          <spotLight
            position={[1.65, 0.55, -0.4]}
            angle={0.45}
            penumbra={0.5}
            intensity={lightsOn ? 2.2 : 0}
            distance={14}
            color="#fff7d6"
          />
          <pointLight position={[2.1, 0.6, 0]} color="#fef3c7" intensity={lightsOn ? 1.4 : 0} distance={8} />
      <pointLight position={[0, 1.55, 0.45]} color="#ef4444" intensity={flash * 1.5} distance={5} />
      <pointLight position={[0, 1.55, -0.45]} color="#3b82f6" intensity={flash * 1.0} distance={4} />
    </group>
  );
}

