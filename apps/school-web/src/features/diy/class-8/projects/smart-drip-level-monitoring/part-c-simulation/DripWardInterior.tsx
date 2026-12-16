'use client';

import { useEffect, useMemo, useRef, type MutableRefObject, type ReactNode, type Ref, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';

import * as THREE from 'three';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { resolveModelUrl, useDiyCharacter } from '@/features/diy/shared/models';
import { SMART_DRIP_MODELS } from './smartDripAssets';
import {
  BED_H,
  BED_MAX,
  DRIP_HEAD_LOCAL,
  DRIP_HEAD_LOCAL_ROT_Y,
  DRIP_SENSOR_Y,
  DRIP_STAND_H,
  FLOOR_Y,
  WARD_BED_SPOTS,
  type WardBedSpot,
} from './dripWardLayout';
import { WalkingNursePatrol } from './WalkingNursePatrol';
import {
  isBuzzerOn,
  isLedOn,
  WARD_DRIP_FULL_CM,
  type WardDripLevels,
} from './dripWardRuntime';
import { DRIP_FULL_LEVEL_CM } from './dripProgramExecution';
import { useDiyGltf } from '@/features/diy/shared/models';

/**
 * IV pole height (world metres). Base footprint is fitted separately so a wide
 * wheeled base cannot crush the height (that made stands look bed-height).
 */
const DRIP_H = DRIP_STAND_H;
const DRIP_BASE_MAX = 0.52;
const BED_CURTAIN_H = 1.6;
/** Fabric breadth only — track length stays at GLB proportions (height fit). */
const BED_CURTAIN_WIDTH = 1.18;
const SLEEPER_THICKNESS = 0.24;
const SLEEPER_LENGTH = 1.88;
/**
 * Bed-local: head is −Z, feet +Z. The sleeper’s right side is +X
 * (shoulder, not the aisle curtain).
 */
const BEDSIDE_TABLE_LOCAL: [number, number, number] = [0.42, 0, -0.18];
const BEDSIDE_TABLE_H = 0.78;
/** Lying flat on the near edge of the table, where the patient's hand can reach. */
const ALARM_PANEL_LOCAL: [number, number, number] = [0.28, BEDSIDE_TABLE_H, -0.04];
const ALARM_PANEL_H = 0.11;
const ALARM_PANEL_LONG = 0.11;
/** Medicine boxes, sitting together in the middle of the tabletop. */
const MEDICINE_BOX_LOCAL: [number, number, number] = [0.42, BEDSIDE_TABLE_H, 0.02];
const MEDICINE_BOX_H = 0.11;
const MEDICINE_BOX_LONG = 0.24;
/** Bottle and packs, centered on the tabletop along its length. */
const MEDICINE_LOCAL: [number, number, number] = [0.42, BEDSIDE_TABLE_H, -0.18];
const MEDICINE_H = 0.14;
const MEDICINE_LONG = 0.3;

export const RECEPTION_POS: [number, number, number] = [-2.95, FLOOR_Y, -14.2];
const RECEPTION_ROT_Y = -Math.PI;
/** Carpet behind the desk, staff side, facing the beds. */
export const RECEPTION_NURSE_HOME = {
  x: RECEPTION_POS[0] + 1.85,
  z: RECEPTION_POS[2] - 1.55,
  faceY: 0,
} as const;
/** Staff-side view of the three reception laptops. */
export const RECEPTION_DESK_LOOK = {
  position: [RECEPTION_POS[0], 1.02, RECEPTION_POS[2] - 1.72] as [number, number, number],
  target: [RECEPTION_POS[0], 0.74, RECEPTION_POS[2] - 0.05] as [number, number, number],
};
const RECEPTION_H = 1.85;
const RECEPTION_MAX = 3.4;
const UKSW_STATION_POS: [number, number, number] = [2.35, FLOOR_Y, -13.4];
const UKSW_STATION_ROT_Y = 0;
const UKSW_STATION_H = RECEPTION_H;
const UKSW_STATION_MAX = 2.6;

export function preloadDripWardInterior() {
  [
    SMART_DRIP_MODELS.bed,
    SMART_DRIP_MODELS.sleeper,
    SMART_DRIP_MODELS.salineStand,
    SMART_DRIP_MODELS.bedCurtain,
    SMART_DRIP_MODELS.reception,
    SMART_DRIP_MODELS.ukswStation,
  ].forEach((url) => useDiyGltf.preload(resolveModelUrl(url)));
  useDiyCharacter.preload(resolveModelUrl(SMART_DRIP_MODELS.nurseWalking));
  useDiyCharacter.preload(resolveModelUrl(SMART_DRIP_MODELS.nurseStanding));
}

function prepareClone(
  source: THREE.Object3D,
  targetHeight: number,
  maxLongest = 0,
  skinned = false,
) {
  const clone = skinned ? skeletonClone(source) : source.clone(true);
  clone.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
  });
  const box = new THREE.Box3().setFromObject(clone);
  const size = box.getSize(new THREE.Vector3());
  let scale = targetHeight / Math.max(size.y, 0.01);
  if (maxLongest > 0) {
    const longest = Math.max(size.x, size.z) * scale;
    if (longest > maxLongest) scale *= maxLongest / longest;
  }
  clone.scale.setScalar(scale);
  const b2 = new THREE.Box3().setFromObject(clone);
  clone.position.x -= (b2.max.x + b2.min.x) / 2;
  clone.position.z -= (b2.max.z + b2.min.z) / 2;
  clone.position.y -= b2.min.y;
  return clone;
}

/** Stretch IV stand tall without letting the wheeled base crush height. */
function prepareDripClone(
  source: THREE.Object3D,
  targetHeight: number,
  maxBase = DRIP_BASE_MAX,
) {
  const clone = source.clone(true);
  clone.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
  });
  const box = new THREE.Box3().setFromObject(clone);
  const size = box.getSize(new THREE.Vector3());
  const xz = maxBase / Math.max(size.x, size.z, 0.01);
  const y = targetHeight / Math.max(size.y, 0.01);
  clone.scale.set(xz, y, xz);
  clone.updateMatrixWorld(true);
  const b2 = new THREE.Box3().setFromObject(clone);
  clone.position.x -= (b2.max.x + b2.min.x) / 2;
  clone.position.z -= (b2.max.z + b2.min.z) / 2;
  clone.position.y -= b2.min.y;
  return clone;
}

function prepareSleeperClone(
  source: THREE.Object3D,
  targetLength: number,
  targetThickness: number,
  skinned = false,
) {
  const clone = skinned ? skeletonClone(source) : source.clone(true);
  clone.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
  });

  const measure = () => {
    const box = new THREE.Box3().setFromObject(clone);
    return { size: box.getSize(new THREE.Vector3()) };
  };

  let { size } = measure();
  if (size.y >= Math.max(size.x, size.z) * 0.75) {
    clone.rotation.x = -Math.PI / 2;
    clone.updateMatrixWorld(true);
    ({ size } = measure());
  }
  if (size.z > size.x * 1.05) {
    clone.rotation.y += Math.PI / 2;
    clone.updateMatrixWorld(true);
    ({ size } = measure());
  }

  const longest = Math.max(size.x, size.z, 0.01);
  let scale = targetLength / longest;
  if (size.y * scale > targetThickness) {
    scale *= targetThickness / Math.max(size.y * scale, 0.01);
  }
  clone.scale.setScalar(scale);
  clone.updateMatrixWorld(true);

  const b2 = new THREE.Box3().setFromObject(clone);
  clone.position.x -= (b2.max.x + b2.min.x) / 2;
  clone.position.z -= (b2.max.z + b2.min.z) / 2;
  clone.position.y -= b2.min.y;
  return clone;
}

function prepareCurtainClone(
  source: THREE.Object3D,
  targetHeight: number,
  targetWidth: number,
) {
  const clone = source.clone(true);
  clone.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
  });

  const box = new THREE.Box3().setFromObject(clone);
  const size = box.getSize(new THREE.Vector3());
  /** Uniform scale from height — preserves GLB track length proportions. */
  const heightScale = targetHeight / Math.max(size.y, 0.01);
  clone.scale.setScalar(heightScale);
  clone.updateMatrixWorld(true);

  const fitted = new THREE.Box3().setFromObject(clone);
  const fittedSize = fitted.getSize(new THREE.Vector3());
  /** Long horizontal axis = track length (GLB) — never stretch. Short axis = fabric width. */
  const widthAxis: 'x' | 'z' =
    fittedSize.x <= fittedSize.z ? 'x' : 'z';
  const currentWidth =
    widthAxis === 'x' ? fittedSize.x : fittedSize.z;
  const widthScale = targetWidth / Math.max(currentWidth, 0.01);
  if (widthAxis === 'x') clone.scale.x *= widthScale;
  else clone.scale.z *= widthScale;
  clone.updateMatrixWorld(true);

  /** Ground Y; center only the width axis (avoid sliding track length forward/back). */
  const grounded = new THREE.Box3().setFromObject(clone);
  if (widthAxis === 'x') {
    clone.position.x -= (grounded.max.x + grounded.min.x) / 2;
  } else {
    clone.position.z -= (grounded.max.z + grounded.min.z) / 2;
  }
  clone.position.y -= grounded.min.y;
  return clone;
}

/**
 * The curtain file also contains the vital-signs stand. Pull that stand out
 * and sit it on the floor so it can be placed beside the drip.
 */
function takeVitalMonitor(fitted: THREE.Object3D) {
  const meshes: THREE.Mesh[] = [];
  fitted.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) meshes.push(mesh);
  });
  if (meshes.length < 2) return null;
  const monitor = meshes.reduce((best, mesh) =>
    (mesh.geometry.attributes.position?.count ?? 0) >
    (best.geometry.attributes.position?.count ?? 0)
      ? mesh
      : best,
  );
  fitted.updateMatrixWorld(true);
  const holder = new THREE.Group();
  monitor.matrixWorld.decompose(holder.position, holder.quaternion, holder.scale);
  monitor.removeFromParent();
  monitor.position.set(0, 0, 0);
  monitor.rotation.set(0, 0, 0);
  monitor.scale.set(1, 1, 1);
  holder.add(monitor);
  holder.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(holder);
  holder.position.x -= (box.max.x + box.min.x) / 2;
  holder.position.z -= (box.max.z + box.min.z) / 2;
  holder.position.y -= box.min.y;
  return holder;
}

/** Beside the IV pole, on the side away from the nurse. */
const MONITOR_AT_DRIP: [number, number, number] = [
  DRIP_HEAD_LOCAL[0] - 0.46,
  0,
  DRIP_HEAD_LOCAL[2],
];

/** Drop a thin spike (alarm antenna) so the panel body sets the size. */
function dropThinSpikes(root: THREE.Object3D) {
  const meshes: THREE.Mesh[] = [];
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) meshes.push(mesh);
  });
  root.updateMatrixWorld(true);
  meshes.forEach((mesh) => {
    const size = new THREE.Box3().setFromObject(mesh).getSize(new THREE.Vector3());
    const dims = [size.x, size.y, size.z].sort((a, b) => b - a);
    if (dims[0] > dims[1] * 2.2 && dims[1] < dims[0] * 0.25) {
      mesh.parent?.remove(mesh);
    }
  });
}

/** Pull scattered prop pieces into one row sitting on the ground. */
function clusterOnGround(root: THREE.Object3D) {
  root.updateMatrixWorld(true);
  const holders: THREE.Object3D[] = [];
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    const holder = mesh.parent ?? mesh;
    if (!holders.includes(holder)) holders.push(holder);
  });
  const group = new THREE.Group();
  const pieces = holders.map((holder) => {
    const size = new THREE.Box3().setFromObject(holder).getSize(new THREE.Vector3());
    group.attach(holder);
    return { holder, size };
  });
  const cellX = Math.max(...pieces.map((piece) => piece.size.x), 0.01);
  const cellZ = Math.max(...pieces.map((piece) => piece.size.z), 0.01);
  const gap = Math.min(cellX, cellZ) * 0.08;
  pieces.forEach(({ holder }, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    holder.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(holder);
    const center = box.getCenter(new THREE.Vector3());
    holder.position.x += (col - 0.5) * (cellX + gap) - center.x;
    holder.position.y -= box.min.y;
    holder.position.z += (row - 0.5) * (cellZ + gap) - center.z;
  });
  return group;
}

function fitGrounded(
  clone: THREE.Object3D,
  targetHeight: number,
  maxLongest = 0,
) {
  const box = new THREE.Box3().setFromObject(clone);
  const size = box.getSize(new THREE.Vector3());
  let scale = targetHeight / Math.max(size.y, 0.01);
  if (maxLongest > 0) {
    const longest = Math.max(size.x, size.z) * scale;
    if (longest > maxLongest) scale *= maxLongest / longest;
  }
  clone.scale.setScalar(scale);
  clone.updateMatrixWorld(true);
  const b2 = new THREE.Box3().setFromObject(clone);
  clone.position.x -= (b2.max.x + b2.min.x) / 2;
  clone.position.z -= (b2.max.z + b2.min.z) / 2;
  clone.position.y -= b2.min.y;
  return clone;
}

function useGroundedModel(url: string, targetHeight: number, maxLongest = 0) {
  const { scene } = useDiyGltf(url);
  return useMemo(
    () => prepareClone(scene, targetHeight, maxLongest, false),
    [scene, targetHeight, maxLongest],
  );
}

function useDripStandModel(url: string, targetHeight: number, maxBase = DRIP_BASE_MAX) {
  const { scene } = useDiyGltf(url);
  return useMemo(
    () => prepareDripClone(scene, targetHeight, maxBase),
    [scene, targetHeight, maxBase],
  );
}

const RUMAH_KEEP_METAL = /chrome|besi|glass/i;
const RUMAH_SKIN_CLOTH = /skin|eyelash|fingernail|toenail|tongue|scalp|polytail|cornea|jeans|camisole|sneaker/i;

function applyRumahSakitLook(root: THREE.Object3D) {
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.frustumCulled = false;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mats.forEach((mat) => {
      const std = mat as THREE.MeshStandardMaterial;
      if (!std?.isMeshStandardMaterial) return;
      const name = `${std.name} ${mesh.name}`;
      if (RUMAH_KEEP_METAL.test(name)) return;
      if (std.map || RUMAH_SKIN_CLOTH.test(name)) {
        std.metalness = 0;
        std.needsUpdate = true;
      }
    });
  });
}

function RumahSakitRoom({
  position,
  rotationY,
}: {
  position: [number, number, number];
  rotationY: number;
}) {
  const { scene } = useDiyGltf(SMART_DRIP_MODELS.ukswStation);
  const fit = useMemo(() => {
    applyRumahSakitLook(scene);
    scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(scene);
    const size = box.getSize(new THREE.Vector3());
    let scale = UKSW_STATION_H / Math.max(size.y, 0.01);
    const longest = Math.max(size.x, size.z) * scale;
    if (longest > UKSW_STATION_MAX) scale *= UKSW_STATION_MAX / longest;
    return {
      scale,
      offset: [
        -((box.max.x + box.min.x) / 2),
        -box.min.y,
        -((box.max.z + box.min.z) / 2),
      ] as [number, number, number],
    };
  }, [scene]);

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={fit.scale}>
      <group position={fit.offset}>
        <primitive object={scene} />
      </group>
    </group>
  );
}

function FittedProp({
  url,
  targetHeight,
  position,
  rotationY = 0,
  maxLongest = 0,
  children,
}: {
  url: string;
  targetHeight: number;
  position: [number, number, number];
  rotationY?: number;
  maxLongest?: number;
  children?: ReactNode;
}) {
  const obj = useGroundedModel(url, targetHeight, maxLongest);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={obj} />
      {children}
    </group>
  );
}

const ALARM_WIRES: { color: string; points: [number, number, number][] }[] = [
  {
    color: '#ef4444',
    points: [
      [0.006, 0.008, 0.02],
      [-0.002, 0.018, 0.004],
      [-0.012, 0.01, -0.01],
    ],
  },
  {
    color: '#0f172a',
    points: [
      [-0.008, 0.008, 0.02],
      [-0.016, 0.016, 0.002],
      [-0.012, 0.008, -0.01],
    ],
  },
  {
    color: '#facc15',
    points: [
      [0.008, 0.008, 0.018],
      [0.018, 0.018, 0],
      [0.012, 0.01, -0.02],
    ],
  },
  {
    color: '#64748b',
    points: [
      [-0.002, 0.008, 0.018],
      [0.006, 0.016, -0.004],
      [0.012, 0.008, -0.02],
    ],
  },
];

function AlarmWire({
  color,
  points,
}: {
  color: string;
  points: [number, number, number][];
}) {
  const geometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(
      points.map((point) => new THREE.Vector3(...point)),
    );
    return new THREE.TubeGeometry(curve, 12, 0.0015, 5, false);
  }, [color, points]);
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial color={color} roughness={0.4} metalness={0.2} />
    </mesh>
  );
}

/** Small bedside circuit sitting on the alarm: touch sensor, LED, and buzzer. */
function AlarmCircuit({
  alertRef,
  callRef,
}: {
  alertRef: MutableRefObject<boolean>;
  callRef: MutableRefObject<boolean>;
}) {
  const led = useRef<THREE.MeshStandardMaterial>(null);
  const buzz = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(({ clock }) => {
    const alert = alertRef.current || callRef.current;
    const on = alert && Math.sin(clock.elapsedTime * 12) > 0;
    if (led.current) {
      led.current.color.set(alert ? '#ef4444' : '#7f1d1d');
      led.current.emissive.set(on ? '#ff1744' : '#1a0505');
      led.current.emissiveIntensity = on ? 2.4 : 0.04;
    }
    if (buzz.current) {
      buzz.current.emissive.set(on ? '#fbbf24' : '#000000');
      buzz.current.emissiveIntensity = on ? 0.9 : 0;
    }
  });

  return (
    <group position={[0, 0.014, 0]}>
      <mesh position={[0, 0.002, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.052, 0.004, 0.096]} />
        <meshStandardMaterial color="#166534" roughness={0.62} />
      </mesh>
      <mesh position={[0, 0.008, 0.03]} castShadow>
        <boxGeometry args={[0.028, 0.01, 0.02]} />
        <meshStandardMaterial color="#1e293b" roughness={0.55} metalness={0.2} />
      </mesh>
      <mesh position={[-0.007, 0.014, 0.03]}>
        <cylinderGeometry args={[0.004, 0.004, 0.004, 10]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.4} roughness={0.35} />
      </mesh>
      <mesh position={[0.007, 0.014, 0.03]}>
        <cylinderGeometry args={[0.004, 0.004, 0.004, 10]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.4} roughness={0.35} />
      </mesh>
      <mesh position={[-0.012, 0.014, -0.01]} castShadow>
        <cylinderGeometry args={[0.006, 0.006, 0.014, 12]} />
        <meshStandardMaterial
          ref={led}
          color="#7f1d1d"
          emissive="#1a0505"
          emissiveIntensity={0.04}
          roughness={0.28}
        />
      </mesh>
      <mesh position={[0.012, 0.012, -0.022]} castShadow>
        <cylinderGeometry args={[0.011, 0.011, 0.008, 16]} />
        <meshStandardMaterial
          ref={buzz}
          color="#0f172a"
          roughness={0.42}
          metalness={0.4}
        />
      </mesh>
      <mesh position={[0.012, 0.017, -0.022]}>
        <cylinderGeometry args={[0.006, 0.006, 0.002, 12]} />
        <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.3} />
      </mesh>
      {ALARM_WIRES.map((wire) => (
        <AlarmWire key={wire.color} color={wire.color} points={wire.points} />
      ))}
    </group>
  );
}

function TableAlarm({
  url,
  position,
  alertRef,
  callRef,
  groupRef,
}: {
  url: string;
  position: [number, number, number];
  alertRef: MutableRefObject<boolean>;
  callRef: MutableRefObject<boolean>;
  groupRef: RefObject<THREE.Group | null>;
}) {
  const { scene } = useDiyGltf(url);
  const obj = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
    });
    dropThinSpikes(clone);
    clone.rotation.x = Math.PI / 2;
    clone.updateMatrixWorld(true);
    return fitGrounded(clone, ALARM_PANEL_H, ALARM_PANEL_LONG);
  }, [scene]);
  return (
    <group ref={groupRef as Ref<THREE.Group>} position={position}>
      <primitive object={obj} />
      <AlarmCircuit alertRef={alertRef} callRef={callRef} />
    </group>
  );
}

function TableMedicineBoxes({
  url,
  position,
}: {
  url: string;
  position: [number, number, number];
}) {
  const { scene } = useDiyGltf(url);
  const obj = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
    });
    return fitGrounded(clusterOnGround(clone), MEDICINE_BOX_H, MEDICINE_BOX_LONG);
  }, [scene]);
  return (
    <group position={position}>
      <primitive object={obj} />
    </group>
  );
}

function FittedDripStand({
  url,
  targetHeight,
  position,
  rotationY = 0,
}: {
  url: string;
  targetHeight: number;
  position: [number, number, number];
  rotationY?: number;
}) {
  const obj = useDripStandModel(url, targetHeight);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={obj} />
    </group>
  );
}

function BedCurtainProp({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  const { scene } = useDiyGltf(SMART_DRIP_MODELS.bedCurtain);
  const parts = useMemo(() => {
    const curtain = prepareCurtainClone(scene, BED_CURTAIN_H, BED_CURTAIN_WIDTH);
    const monitor = takeVitalMonitor(curtain);
    return { curtain, monitor };
  }, [scene]);

  return (
    <>
      <group position={position} rotation={[0, rotationY, 0]}>
        <primitive object={parts.curtain} />
      </group>
      {parts.monitor ? (
        <group position={MONITOR_AT_DRIP}>
          <primitive object={parts.monitor} />
        </group>
      ) : null}
    </>
  );
}

/** Turn one bone so `tip` moves toward a world point. The rest of the body stays put. */
function reachBoneToward(
  bone: THREE.Object3D,
  tip: THREE.Object3D,
  target: THREE.Vector3,
  weight: number,
) {
  const parent = bone.parent;
  if (!parent || weight <= 0) return;
  bone.updateWorldMatrix(true, true);
  const origin = bone.getWorldPosition(new THREE.Vector3());
  const current = tip.getWorldPosition(new THREE.Vector3()).sub(origin);
  const desired = target.clone().sub(origin);
  if (current.lengthSq() < 1e-6 || desired.lengthSq() < 1e-6) return;
  const delta = new THREE.Quaternion().setFromUnitVectors(current.normalize(), desired.normalize());
  const parentQ = parent.getWorldQuaternion(new THREE.Quaternion());
  const localDelta = parentQ.clone().invert().multiply(delta).multiply(parentQ);
  const before = bone.quaternion.clone();
  bone.quaternion.premultiply(localDelta);
  bone.quaternion.slerp(before, 1 - weight);
}

function FbxBedPatient({
  url,
  layFlat = false,
  reach = false,
  alarmRef,
  onReach,
}: {
  url: string;
  layFlat?: boolean;
  reach?: boolean;
  alarmRef?: RefObject<THREE.Group | null>;
  onReach?: (touching: boolean) => void;
}) {
  const fbx = useDiyCharacter(resolveModelUrl(url));
  const bedRef = useRef<THREE.Group>(null);
  const holderRef = useRef<THREE.Group>(null);
  const reachRef = useRef(false);
  const reachAmount = useRef(0);
  const returning = useRef(false);
  const onReachRef = useRef(onReach);
  onReachRef.current = onReach;
  const anchorRef = useRef<THREE.Object3D[]>([]);
  const person = useMemo(() => {
    const root = skeletonClone(fbx) as THREE.Group;
    const anchors: THREE.Object3D[] = [];
    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;
      }
      if (/(hips|spine1|head|leftfoot|rightfoot)$/i.test(child.name)) {
        anchors.push(child);
      }
    });
    anchorRef.current = anchors;
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const scale = 1.12 / Math.max(size.y, 0.01);
    root.scale.setScalar(scale);
    return root;
  }, [fbx]);

  const mixer = useMemo(() => new THREE.AnimationMixer(person), [person]);

  useEffect(() => {
    const clip = (fbx.animations ?? []).find((item) => item.duration > 0.05);
    if (!clip) return;
    const action = mixer.clipAction(clip);
    action.reset().setLoop(THREE.LoopRepeat, Infinity).play();
    return () => {
      mixer.stopAllAction();
    };
  }, [fbx.animations, mixer]);

  useFrame((_, delta) => {
    mixer.update(Math.min(delta, 0.05));
    const bed = bedRef.current;
    const anchors = anchorRef.current;
    if (!bed || anchors.length === 0) return;

    person.updateMatrixWorld(true);
    const bedWorld = bed.getWorldPosition(new THREE.Vector3());
    const bedQuat = bed.getWorldQuaternion(new THREE.Quaternion());
    const point = new THREE.Vector3();
    let lowY = Number.POSITIVE_INFINITY;
    const hips = anchors.find((bone) => /hips$/i.test(bone.name)) ?? anchors[0]!;
    hips.getWorldPosition(point);
    const centerX = point.x;
    const centerZ = point.z;
    for (const bone of anchors) {
      bone.getWorldPosition(point);
      lowY = Math.min(lowY, point.y);
    }
    const holder = holderRef.current;
    const target = layFlat && holder ? holder : person;
    // Mattress contact — the posed skeleton was staying at standing hip height.
    const shift = new THREE.Vector3(
      bedWorld.x - centerX,
      bedWorld.y + 0.04 - lowY,
      bedWorld.z - centerZ,
    );
    target.position.add(shift.applyQuaternion(bedQuat.invert()));

    let touching = false;
    const alarm = alarmRef?.current;
    if (!reach) {
      returning.current = false;
      reachAmount.current = 0;
    } else if (returning.current) {
      reachAmount.current = Math.max(0, reachAmount.current - delta / 1.8);
    } else {
      reachAmount.current = Math.min(1, reachAmount.current + delta / 3.4);
    }
    if (reachAmount.current > 0.001 && alarm) {
      let leftShoulder: THREE.Object3D | undefined;
      let leftArm: THREE.Object3D | undefined;
      let leftFore: THREE.Object3D | undefined;
      let leftHand: THREE.Object3D | undefined;
      person.traverse((child) => {
        if (/leftshoulder$/i.test(child.name)) leftShoulder = child;
        else if (/leftarm$/i.test(child.name)) leftArm = child;
        else if (/leftforearm$/i.test(child.name)) leftFore = child;
        else if (/lefthand$/i.test(child.name)) leftHand = child;
      });
      if (leftHand) {
        const alarmPoint = alarm.getWorldPosition(new THREE.Vector3());
        alarmPoint.y += 0.05;
        const amount = reachAmount.current;
        if (!leftHand.userData.restPosition) {
          leftHand.userData.restPosition = leftHand.position.clone();
        }
        leftHand.position.copy(leftHand.userData.restPosition as THREE.Vector3);
        if (leftShoulder) reachBoneToward(leftShoulder, leftHand, alarmPoint, amount * 0.95);
        person.updateMatrixWorld(true);
        if (leftArm) reachBoneToward(leftArm, leftHand, alarmPoint, amount);
        person.updateMatrixWorld(true);
        if (leftFore) reachBoneToward(leftFore, leftHand, alarmPoint, amount);
        person.updateMatrixWorld(true);
        const handPos = leftHand.getWorldPosition(new THREE.Vector3());
        const parent = leftHand.parent;
        if (parent) {
          parent.updateWorldMatrix(true, false);
          const parentInv = new THREE.Matrix4().copy(parent.matrixWorld).invert();
          const targetLocal = alarmPoint.clone().applyMatrix4(parentInv);
          const handLocal = handPos.clone().applyMatrix4(parentInv);
          leftHand.position.add(targetLocal.sub(handLocal).multiplyScalar(amount * 1.35));
          person.updateMatrixWorld(true);
        }
        const distance = leftHand.getWorldPosition(new THREE.Vector3()).distanceTo(alarmPoint);
        touching = distance < 0.12;
        if (touching && !returning.current) returning.current = true;
      }
    }
    if (touching !== reachRef.current) {
      reachRef.current = touching;
      onReachRef.current?.(touching);
    }
  });

  useEffect(() => {
    return () => {
      if (reachRef.current) {
        reachRef.current = false;
        onReachRef.current?.(false);
      }
    };
  }, []);

  return (
    <group ref={bedRef}>
      <group ref={holderRef} rotation={layFlat ? [-Math.PI / 2, 0, 0] : [0, 0, 0]}>
        <primitive object={person} />
      </group>
    </group>
  );
}

function BedSleeper({
  url,
  position,
  rotationY = 0,
}: {
  url: string;
  position: [number, number, number];
  rotationY?: number;
}) {
  const { scene } = useDiyGltf(url);
  const root = useMemo(
    () => prepareSleeperClone(scene, SLEEPER_LENGTH, SLEEPER_THICKNESS, false),
    [scene],
  );

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={root} />
    </group>
  );
}

/** Ultrasonic + blinking LED on the drip stand (circuit: IF warning → LED). */
function DripStandSensor({
  distanceCm,
  warningLevel,
}: {
  distanceCm: number;
  warningLevel: number;
}) {
  const ledRef = useRef<THREE.MeshStandardMaterial>(null);
  const ledOn = isLedOn(distanceCm, warningLevel);
  const critical = isBuzzerOn(distanceCm);
  const fill = THREE.MathUtils.clamp(
    (distanceCm - DRIP_FULL_LEVEL_CM) / (WARD_DRIP_FULL_CM - DRIP_FULL_LEVEL_CM),
    0.08,
    1,
  );

  useFrame(({ clock }) => {
    const mat = ledRef.current;
    if (!mat) return;
    if (!ledOn) {
      mat.emissive.set('#111111');
      mat.emissiveIntensity = 0.05;
      mat.color.set('#64748b');
      return;
    }
    const blink = 0.5 + 0.5 * Math.sin(clock.getElapsedTime() * (critical ? 14 : 8));
    mat.emissive.set(critical ? '#ff1744' : '#ff5252');
    mat.emissiveIntensity = 0.4 + blink * 2.4;
    mat.color.set(critical ? '#ff1744' : '#ef5350');
  });

  return (
    <group position={DRIP_HEAD_LOCAL} rotation={[0, DRIP_HEAD_LOCAL_ROT_Y, 0]}>
      {/* Fluid bottle level — lower ultrasonic distance → less fluid */}
      <mesh position={[0.02, DRIP_SENSOR_Y - 0.22, 0.02]} castShadow>
        <cylinderGeometry args={[0.045, 0.05, 0.28 * fill, 12]} />
        <meshStandardMaterial
          color={critical ? '#fecaca' : ledOn ? '#fde68a' : '#bae6fd'}
          transparent
          opacity={0.85}
          roughness={0.25}
          metalness={0.05}
        />
      </mesh>
      {/* Ultrasonic module on stand */}
      <mesh position={[0.08, DRIP_SENSOR_Y, 0]} castShadow>
        <boxGeometry args={[0.06, 0.035, 0.04]} />
        <meshStandardMaterial color="#1e293b" roughness={0.55} metalness={0.2} />
      </mesh>
      <mesh position={[0.08, DRIP_SENSOR_Y, 0.025]}>
        <cylinderGeometry args={[0.012, 0.012, 0.01, 12]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.4} roughness={0.35} />
      </mesh>
      <mesh position={[0.08, DRIP_SENSOR_Y, -0.025]}>
        <cylinderGeometry args={[0.012, 0.012, 0.01, 12]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.4} roughness={0.35} />
      </mesh>
      {/* Alert LED — blinks when distance ≤ warning (Part B IF_WARNING_LED) */}
      <mesh position={[0.08, DRIP_SENSOR_Y + 0.1, 0]} castShadow>
        <sphereGeometry args={[0.028, 12, 12]} />
        <meshStandardMaterial
          ref={ledRef}
          color="#64748b"
          emissive="#111111"
          emissiveIntensity={0.05}
          roughness={0.35}
        />
      </mesh>
      {/* LED glow light lives in DripWardLights (viewer), always mounted. */}
    </group>
  );
}

function WardBedUnit({
  spot,
  distanceCm,
  warningLevel,
  bedsideTableUrl,
  alarmPanelUrl,
  medicineBoxUrl,
  medicineUrl,
  patientSleepUrl,
  assistanceOn,
  onHandTouch,
}: {
  spot: WardBedSpot;
  distanceCm: number;
  warningLevel: number;
  bedsideTableUrl?: string;
  alarmPanelUrl?: string;
  medicineBoxUrl?: string;
  medicineUrl?: string;
  patientSleepUrl?: string;
  patientCallUrl?: string;
  assistanceOn?: boolean;
  onHandTouch?: (touching: boolean) => void;
}) {
  const calling = Boolean(assistanceOn) && isLedOn(distanceCm, warningLevel);
  const patientYaw = spot.side === 'left' ? Math.PI / 2 : -Math.PI / 2;
  const alarmRef = useRef<THREE.Group>(null);
  const touchRef = useRef(false);
  const callRef = useRef(false);
  callRef.current = calling;
  const sensorOnAlarm = Boolean(alarmPanelUrl);
  return (
    <group>
      <group position={spot.bedPosition} rotation={[0, spot.bedRotationY, 0]}>
        <FittedProp
          url={SMART_DRIP_MODELS.bed}
          targetHeight={BED_H}
          position={[0, 0, 0]}
          maxLongest={BED_MAX}
        />
        <FittedDripStand
          url={SMART_DRIP_MODELS.salineStand}
          targetHeight={DRIP_H}
          position={DRIP_HEAD_LOCAL}
          rotationY={DRIP_HEAD_LOCAL_ROT_Y}
        />
        {sensorOnAlarm ? null : (
          <DripStandSensor distanceCm={distanceCm} warningLevel={warningLevel} />
        )}
        <BedCurtainProp
          position={spot.curtainBedLocal}
          rotationY={spot.curtainLocalRotationY}
        />
        {bedsideTableUrl ? (
          <FittedProp
            url={bedsideTableUrl}
            targetHeight={BEDSIDE_TABLE_H}
            position={BEDSIDE_TABLE_LOCAL}
            maxLongest={0.72}
          />
        ) : null}
        {alarmPanelUrl ? (
          <TableAlarm
            url={alarmPanelUrl}
            position={ALARM_PANEL_LOCAL}
            alertRef={touchRef}
            callRef={callRef}
            groupRef={alarmRef}
          />
        ) : null}
        {medicineBoxUrl ? (
          <TableMedicineBoxes url={medicineBoxUrl} position={MEDICINE_BOX_LOCAL} />
        ) : null}
        {medicineUrl ? (
          <FittedProp
            url={medicineUrl}
            targetHeight={MEDICINE_H}
            position={MEDICINE_LOCAL}
            rotationY={Math.PI / 2}
            maxLongest={MEDICINE_LONG}
          />
        ) : null}
      </group>
      {patientSleepUrl ? (
        <group position={spot.sleeperPosition} rotation={[0, patientYaw, 0]}>
          <FbxBedPatient
            url={patientSleepUrl}
            reach={calling}
            alarmRef={alarmRef}
            onReach={(touching) => {
              touchRef.current = touching;
              onHandTouch?.(touching);
            }}
          />
        </group>
      ) : (
        <BedSleeper
          url={SMART_DRIP_MODELS.sleeper}
          position={spot.sleeperPosition}
          rotationY={spot.sleeperRotationY ?? 0}
        />
      )}
    </group>
  );
}

/** Ward beds — drip sensors blink on empty; nurse walks to refill. */
export function DripWardInterior({
  alertFactor: _alertFactor = 0,
  wardLevels,
  warningLevel = 20,
  alertBedId = null,
  nurseEnabled = false,
  refillRequest = 0,
  muted = false,
  bedSpots = WARD_BED_SPOTS,
  bedsideTableUrl,
  alarmPanelUrl,
  medicineBoxUrl,
  medicineUrl,
  patientSleepUrl,
  patientCallUrl,
  assistanceOn = false,
  nurseHome,
  onNurseArrived,
  onNurseRefill,
  onAlarmTouch,
  assistCloud = null,
}: {
  alertFactor?: number;
  wardLevels?: WardDripLevels;
  warningLevel?: number;
  alertBedId?: string | null;
  nurseEnabled?: boolean;
  refillRequest?: number;
  muted?: boolean;
  bedSpots?: readonly WardBedSpot[];
  bedsideTableUrl?: string;
  alarmPanelUrl?: string;
  medicineBoxUrl?: string;
  medicineUrl?: string;
  patientSleepUrl?: string;
  patientCallUrl?: string;
  assistanceOn?: boolean;
  nurseHome?: { x: number; z: number; faceY: number };
  onNurseArrived?: (bedId: string) => void;
  onNurseRefill?: (bedId: string) => void;
  onAlarmTouch?: (touching: boolean, bedId?: string | null) => void;
  assistCloud?: string | null;
}) {
  // Ward + bed LED lights are in DripWardLights (viewer): this subtree mounts
  // per camera switch, and mounting lights would recompile every shader.
  const touchedBeds = useRef(new Set<string>());
  const onAlarmTouchRef = useRef(onAlarmTouch);
  onAlarmTouchRef.current = onAlarmTouch;

  return (
    <group>
      {bedSpots.map((spot) => (
        <WardBedUnit
          key={spot.id}
          spot={spot}
          distanceCm={wardLevels?.[spot.id] ?? WARD_DRIP_FULL_CM}
          warningLevel={warningLevel}
          bedsideTableUrl={bedsideTableUrl}
          alarmPanelUrl={alarmPanelUrl}
          medicineBoxUrl={medicineBoxUrl}
          medicineUrl={medicineUrl}
          patientSleepUrl={patientSleepUrl}
          patientCallUrl={patientCallUrl}
          assistanceOn={assistanceOn}
          onHandTouch={(touching) => {
            if (touching) touchedBeds.current.add(spot.id);
            else touchedBeds.current.delete(spot.id);
            const touchingIds = Array.from(touchedBeds.current);
            onAlarmTouchRef.current?.(touchingIds.length > 0, touchingIds[touchingIds.length - 1] ?? null);
          }}
        />
      ))}

      <WalkingNursePatrol
        alertBedId={alertBedId}
        nurseEnabled={nurseEnabled}
        refillRequest={refillRequest}
        muted={muted}
        home={nurseHome}
        onArrived={onNurseArrived}
        onRefillComplete={onNurseRefill}
        assistCloud={assistCloud}
      />
    </group>
  );
}

/** Landscape laptop glass on the curved desk, facing the staff carpet (+local Z). */
const DESK_SCREENS: { position: [number, number, number]; yaw: number }[] = [
  { position: [-1.257, 0.698, 0.83], yaw: 0.77 },
  { position: [0.094, 0.698, 0.192], yaw: -0.248 },
  { position: [1.069, 0.696, 0.789], yaw: -1.136 },
];

function useDeskAlertTexture(lines: readonly string[]) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 400;
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    return { canvas, map };
  }, []);

  useEffect(() => {
    const { canvas, map } = texture;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#0b4f86';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#dbeafe';
    ctx.font = '700 42px sans-serif';
    ctx.fillText('NURSE STATION', 36, 64);
    const shown = lines.slice(0, 4);
    if (shown.length === 0) {
      ctx.fillStyle = '#bbf7d0';
      ctx.font = '700 72px sans-serif';
      ctx.fillText('All patients safe', 36, 230);
    } else {
      const fontSize = shown.length === 1 ? 78 : 52;
      ctx.font = `700 ${fontSize}px sans-serif`;
      ctx.fillStyle = '#fee2e2';
      shown.forEach((line, index) => {
        ctx.fillText(line, 36, 170 + index * (fontSize + 8));
      });
    }
    map.needsUpdate = true;
  }, [lines, texture]);

  return texture.map;
}

function DeskAlertScreens({ lines }: { lines: readonly string[] }) {
  const map = useDeskAlertTexture(lines);
  return (
    <>
      {DESK_SCREENS.map((screen) => (
        <mesh
          key={screen.position.join(',')}
          position={screen.position}
          rotation={[0, screen.yaw, 0]}
        >
          <planeGeometry args={[0.4, 0.2]} />
          <meshBasicMaterial
            map={map}
            toneMapped={false}
            polygonOffset
            polygonOffsetFactor={-4}
            polygonOffsetUnits={-4}
          />
        </mesh>
      ))}
    </>
  );
}

export function DripReceptionStation({
  scale = 1,
  alerts,
  offset = [0, 0, 0],
  widthScale = 1,
}: {
  scale?: number;
  alerts?: readonly string[];
  /** Slide the station inside the hospital shell. Class 8 leaves this at zero. */
  offset?: [number, number, number];
  /** Narrow the station on X only. 1 keeps the Class 8 width. */
  widthScale?: number;
}) {
  const receptionPos: [number, number, number] = [
    RECEPTION_POS[0] + offset[0],
    RECEPTION_POS[1] + offset[1],
    RECEPTION_POS[2] + offset[2],
  ];
  const ukswPos: [number, number, number] = [
    UKSW_STATION_POS[0] + offset[0],
    UKSW_STATION_POS[1] + offset[1],
    UKSW_STATION_POS[2] + offset[2],
  ];
  return (
    <group>
      <group position={receptionPos} scale={[widthScale, 1, 1]}>
        <FittedProp
          url={SMART_DRIP_MODELS.reception}
          targetHeight={RECEPTION_H * scale}
          maxLongest={RECEPTION_MAX * scale}
          position={[0, 0, 0]}
          rotationY={RECEPTION_ROT_Y}
        >
          {alerts ? <DeskAlertScreens lines={alerts} /> : null}
        </FittedProp>
      </group>
      <group position={ukswPos} scale={[widthScale, 1, 1]}>
        <RumahSakitRoom position={[0, 0, 0]} rotationY={UKSW_STATION_ROT_Y} />
      </group>
    </group>
  );
}
