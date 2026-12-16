'use client';

import { useEffect, useMemo } from 'react';
import { useAnimations } from '@react-three/drei';
import * as THREE from 'three';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { useDiyGltf } from '@/features/diy/shared/models';

const BED_URL = '/models/temperature-monitor/hospital_bed.glb';
const NURSE_BLUE_URL = '/models/temperature-monitor/nurse_in_light_blue_scrubs.glb';
const NURSE_URL = '/models/temperature-monitor/nurse.glb';
const PATIENT_URL = '/models/temperature-monitor/patient_hurt_holding_his_stomach.glb';
const PHYSICIAN_URL = '/models/temperature-monitor/white_coat_physician_with_stethoscope.glb';
const CLIPBOARD_URL = '/models/temperature-monitor/medical_professional_with_clipboard.glb';
const WHEELCHAIR_URL = '/models/temperature-monitor/wheelchair.glb';
const BENCH_URL = '/models/temperature-monitor/hospital_bench.glb';
const HR_MONITOR_URL = '/models/temperature-monitor/heart_rate_monitor.glb';
const LAB_MACHINE_URL = '/models/temperature-monitor/sci_fi_lab_machine.glb';
const HODA_SLEEP_URL = '/models/temperature-monitor/hoda_sleeping.glb';
const RECEPTION_URL = '/models/temperature-monitor/hospital_reception.glb';
/** UKSW hospital desk — placed opposite the nurse station (back-right corner). */
const UKSW_STATION_URL = '/models/temperature-monitor/rumah_sakit_uksw.glb?v=opt-webp-1';
const WALL_CURTAIN_URL = '/models/temperature-monitor/hospital_curtain_hanging.glb';
const BED_CURTAIN_URL = '/models/temperature-monitor/bed_curtain_vital_monitor.glb';

/** Tile height under hospital interior props. */
const FLOOR_Y = 0.02;

function lerpLightColor(from: string, to: string, t: number): string {
  return new THREE.Color(from).lerp(new THREE.Color(to), t).getStyle();
}

/**
 * Wide center aisle:
 * - LEFT: horizontal beds (long axis along X) in one straight line
 * - RIGHT: instruments
 * - CENTER: open for staff
 */
const LEFT_X = -2.15;
const RIGHT_X = 2.7;
/**
 * Horizontal beds — front slot removed (entrance wall conflict).
 */
const ROW_Z = [-4.7, -6.6, -8.5, -10.4] as const;
const GAP_Z = [-5.65, -7.55, -9.45] as const;

const BED_H = 0.9;
/** Bed length along X (into the aisle) after yaw π/2. */
const BED_MAX = 1.55;

/** Left — horizontal beds (native long axis is Z → yaw π/2). */
const BED_ROWS = [
  { url: BED_URL, position: [LEFT_X, FLOOR_Y, ROW_Z[0]] as [number, number, number], rotationY: Math.PI / 2, height: BED_H },
  { url: BED_URL, position: [LEFT_X, FLOOR_Y, ROW_Z[1]] as [number, number, number], rotationY: Math.PI / 2, height: BED_H },
  { url: BED_URL, position: [LEFT_X, FLOOR_Y, ROW_Z[2]] as [number, number, number], rotationY: Math.PI / 2, height: BED_H },
  { url: BED_URL, position: [LEFT_X, FLOOR_Y, ROW_Z[3]] as [number, number, number], rotationY: Math.PI / 2, height: BED_H },
] as const;

/**
 * Privacy curtains between beds — aisle side only (never into the left wall).
 */
const WALL_CURTAIN_SPOTS = [
  { position: [LEFT_X + 0.55, FLOOR_Y, GAP_Z[0]] as [number, number, number], rotationY: Math.PI / 2 },
  { position: [LEFT_X + 0.55, FLOOR_Y, GAP_Z[2]] as [number, number, number], rotationY: Math.PI / 2 },
] as const;

const BED_CURTAIN_SPOTS = [
  { position: [LEFT_X + 0.75, FLOOR_Y, GAP_Z[1]] as [number, number, number], rotationY: Math.PI / 2 },
] as const;

/** Right — instruments only, one straight line facing the beds. */
const HR_MONITOR_SPOTS = [
  { position: [RIGHT_X, FLOOR_Y, ROW_Z[0]] as [number, number, number], rotationY: -Math.PI / 2 },
  { position: [RIGHT_X, FLOOR_Y, ROW_Z[1]] as [number, number, number], rotationY: -Math.PI / 2 },
  { position: [RIGHT_X, FLOOR_Y, ROW_Z[2]] as [number, number, number], rotationY: -Math.PI / 2 },
  { position: [RIGHT_X, FLOOR_Y, ROW_Z[3]] as [number, number, number], rotationY: -Math.PI / 2 },
] as const;

const LAB_MACHINE_SPOTS = [
  { position: [RIGHT_X, FLOOR_Y, GAP_Z[0]] as [number, number, number], rotationY: -Math.PI / 2 },
  { position: [RIGHT_X, FLOOR_Y, GAP_Z[2]] as [number, number, number], rotationY: -Math.PI / 2 },
] as const;

const BENCH_SPOTS = [
  { position: [RIGHT_X - 0.1, FLOOR_Y, -12.5] as [number, number, number], rotationY: -Math.PI / 2 },
] as const;

/** Wheelchairs on the right with instruments. */
const WHEELCHAIR_SPOTS = [
  { position: [RIGHT_X - 0.55, FLOOR_Y, GAP_Z[1]] as [number, number, number], rotationY: 0.3 },
] as const;

/** Standing patient — center aisle (inside hospital only). */
const PATIENT_SPOTS = [
  { position: [0.2, FLOOR_Y, -3.6] as [number, number, number], rotationY: 0.5 },
  { position: [0.15, FLOOR_Y, -6.9] as [number, number, number], rotationY: -0.35 },
  { position: [0.25, FLOOR_Y, -9.8] as [number, number, number], rotationY: 2.2 },
] as const;

const NURSE_SPOTS = [
  { url: NURSE_BLUE_URL, position: [1.05, FLOOR_Y, -4.4] as [number, number, number], rotationY: -0.85 },
  { url: NURSE_URL, position: [1.15, FLOOR_Y, -7.5] as [number, number, number], rotationY: -2.1 },
  { url: NURSE_BLUE_URL, position: [0.95, FLOOR_Y, -10.6] as [number, number, number], rotationY: 0.55 },
] as const;

/** Nurses at the bedside — aisle side, facing each sleeping patient. */
const BED_NURSE_SPOTS = [
  { url: NURSE_URL, position: [-0.82, FLOOR_Y, ROW_Z[0] + 0.12] as [number, number, number], rotationY: Math.PI * 0.52 },
  { url: NURSE_BLUE_URL, position: [-0.88, FLOOR_Y, ROW_Z[1] - 0.08] as [number, number, number], rotationY: Math.PI * 0.48 },
  { url: NURSE_URL, position: [-0.84, FLOOR_Y, ROW_Z[2] + 0.15] as [number, number, number], rotationY: Math.PI * 0.55 },
  { url: NURSE_BLUE_URL, position: [-0.86, FLOOR_Y, ROW_Z[3] - 0.1] as [number, number, number], rotationY: Math.PI * 0.5 },
] as const;

const DOCTOR_SPOTS = [
  { url: PHYSICIAN_URL, position: [0.35, FLOOR_Y, -5.3] as [number, number, number], rotationY: 0.35 },
  { url: CLIPBOARD_URL, position: [0.55, FLOOR_Y, -8.8] as [number, number, number], rotationY: -0.95 },
  { url: PHYSICIAN_URL, position: [0.4, FLOOR_Y, -11.8] as [number, number, number], rotationY: 2.05 },
] as const;

/** Lying patients — Hoda on every bed; head toward the wall (−X). */
const MATTRESS_Y = FLOOR_Y + BED_H * 0.56;
const BED_SLEEPERS = [
  { url: HODA_SLEEP_URL, position: [LEFT_X, MATTRESS_Y, ROW_Z[0]] as [number, number, number], animated: false },
  { url: HODA_SLEEP_URL, position: [LEFT_X, MATTRESS_Y, ROW_Z[1]] as [number, number, number], animated: false },
  { url: HODA_SLEEP_URL, position: [LEFT_X, MATTRESS_Y, ROW_Z[2]] as [number, number, number], animated: false },
  { url: HODA_SLEEP_URL, position: [LEFT_X, MATTRESS_Y, ROW_Z[3]] as [number, number, number], animated: false },
] as const;

/**
 * Reception desk — back-left corner; yawed 90° right from aisle-facing.
 */
const RECEPTION_POS: [number, number, number] = [-2.95, FLOOR_Y, -14.2];
const RECEPTION_ROT_Y = -Math.PI;
const RECEPTION_H = 1.85;
const RECEPTION_MAX = 3.4;

/**
 * UKSW unit — same depth/height as the nurse station, opposite corner,
 * inset so the whole mesh stays inside the ward. Yaw 0 = gate faces +Z (camera).
 */
const UKSW_STATION_POS: [number, number, number] = [2.35, FLOOR_Y, -13.4];
const UKSW_STATION_ROT_Y = 0;
const UKSW_STATION_H = RECEPTION_H;
const UKSW_STATION_MAX = 2.6;

/** Standing character height — readable vs hospital room scale. */
const PERSON_H = 1.0;
const PERSON_MAX = 0.75;
const PATIENT_H = 0.9;
const WHEELCHAIR_H = 0.68;
const WHEELCHAIR_MAX = 0.7;
const BENCH_H = 0.8;
const BENCH_MAX = 1.6;
const HR_MONITOR_H = 1.15;
const HR_MONITOR_MAX = 0.6;
const LAB_MACHINE_H = 1.3;
const LAB_MACHINE_MAX = 1.0;
const WALL_CURTAIN_H = 1.9;
const WALL_CURTAIN_MAX = 1.0;
const BED_CURTAIN_H = 1.6;
const BED_CURTAIN_MAX = 0.9;
const SLEEPER_THICKNESS = 0.24;
const SLEEPER_LENGTH = 1.38;

export function preloadHospitalWardInterior() {
  [
    BED_URL,
    NURSE_BLUE_URL,
    NURSE_URL,
    PATIENT_URL,
    PHYSICIAN_URL,
    CLIPBOARD_URL,
    WHEELCHAIR_URL,
    BENCH_URL,
    HR_MONITOR_URL,
    LAB_MACHINE_URL,
    HODA_SLEEP_URL,
    RECEPTION_URL,
    UKSW_STATION_URL,
    WALL_CURTAIN_URL,
    BED_CURTAIN_URL,
  ].forEach((url) => useDiyGltf.preload(url));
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

/** Fit a lying figure on the mattress — lay upright models flat, align body to +X. */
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
    return { box, size: box.getSize(new THREE.Vector3()) };
  };

  let { size } = measure();

  // Upright sleep pose → rotate onto the mattress (body on XZ plane).
  if (size.y >= Math.max(size.x, size.z) * 0.75) {
    clone.rotation.x = -Math.PI / 2;
    clone.updateMatrixWorld(true);
    ({ size } = measure());
  }

  // Longest axis along +X to match horizontal beds (yaw π/2).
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

function useGroundedModel(url: string, targetHeight: number, maxLongest = 0) {
  const { scene } = useDiyGltf(url);
  return useMemo(
    () => prepareClone(scene, targetHeight, maxLongest, false),
    [scene, targetHeight, maxLongest],
  );
}

/** Skin/cloth in this GLB omitted metallicFactor (glTF default 1 → black figures). */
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
  const { scene } = useDiyGltf(UKSW_STATION_URL);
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
}: {
  url: string;
  targetHeight: number;
  position: [number, number, number];
  rotationY?: number;
  maxLongest?: number;
}) {
  const obj = useGroundedModel(url, targetHeight, maxLongest);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={obj} />
    </group>
  );
}

/** Plays GLB animation clips (characters + animated props like lab machines). */
function AnimatedCharacter({
  url,
  targetHeight,
  position,
  rotationY = 0,
  maxLongest = 0,
}: {
  url: string;
  targetHeight: number;
  position: [number, number, number];
  rotationY?: number;
  maxLongest?: number;
}) {
  const { scene, animations } = useDiyGltf(url);
  const root = useMemo(
    () => prepareClone(scene, targetHeight, maxLongest, true),
    [scene, targetHeight, maxLongest],
  );

  const { actions, names } = useAnimations(animations, root);
  useEffect(() => {
    if (!names.length) return;
    const playing = names.map((name) => {
      const action = actions[name];
      if (!action) return null;
      action.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.25).play();
      return action;
    });
    return () => {
      playing.forEach((action) => action?.fadeOut(0.15));
    };
  }, [actions, names]);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={root} />
    </group>
  );
}

/** Lying patient on a bed mattress — fit by body length; play sleep clip when present. */
function BedSleeper({
  url,
  position,
  animated = false,
}: {
  url: string;
  position: [number, number, number];
  animated?: boolean;
}) {
  const { scene, animations } = useDiyGltf(url);
  const root = useMemo(
    () => prepareSleeperClone(scene, SLEEPER_LENGTH, SLEEPER_THICKNESS, animated),
    [scene, animated],
  );

  const { actions, names } = useAnimations(animations, root);
  useEffect(() => {
    if (!animated || !names.length) return;
    const playing = names.map((name) => {
      const action = actions[name];
      if (!action) return null;
      action.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.2).play();
      return action;
    });
    return () => {
      playing.forEach((action) => action?.fadeOut(0.1));
    };
  }, [actions, names, animated]);

  return (
    <group position={position}>
      <primitive object={root} />
    </group>
  );
}

/**
 * Ward lights — mounted for the whole session, zeroed outside Inside View.
 * Mounting them with the ward changed numPointLights, which is in every
 * material's shader program key, so each Inside View toggle recompiled the scene.
 */
export function HospitalWardInteriorLights({
  heatFactor = 0,
  active,
}: {
  heatFactor?: number;
  active: boolean;
}) {
  const warm = Math.min(1, Math.max(0, heatFactor));
  const on = active ? 1 : 0;

  return (
    <group>
      <pointLight
        position={[0, 3.4, -5.5]}
        intensity={(1.0 + warm * 0.35) * on}
        distance={18}
        decay={2}
        color={lerpLightColor('#f8fafc', '#ffe082', warm * 0.75)}
      />
      <pointLight
        position={[-1.8, 3.0, -4]}
        intensity={(0.55 + warm * 0.3) * on}
        distance={11}
        decay={2}
        color={lerpLightColor('#e0f2fe', '#ffd54f', warm * 0.7)}
      />
      <pointLight
        position={[1.8, 3.0, -7]}
        intensity={(0.55 + warm * 0.25) * on}
        distance={11}
        decay={2}
        color={lerpLightColor('#fef9c3', '#ffb74d', warm * 0.8)}
      />
    </group>
  );
}

/**
 * Ward interior — only mounted during Hospital Inside View.
 * Furniture fills the hall; people stay clear of walls.
 * Its lights live in `HospitalWardInteriorLights` (always mounted).
 */
export function HospitalWardInterior() {
  return (
    <group>
      {BED_ROWS.map((bed, i) => (
        <FittedProp
          key={`bed-${i}-${bed.position.join(',')}`}
          url={bed.url}
          targetHeight={bed.height}
          position={bed.position}
          rotationY={bed.rotationY}
          maxLongest={BED_MAX}
        />
      ))}

      {BED_SLEEPERS.map((sleeper, i) => (
        <BedSleeper
          key={`sleeper-${i}-${sleeper.url}`}
          url={sleeper.url}
          position={sleeper.position}
          animated={sleeper.animated}
        />
      ))}

      {WALL_CURTAIN_SPOTS.map((spot, i) => (
        <FittedProp
          key={`wall-curtain-${i}`}
          url={WALL_CURTAIN_URL}
          targetHeight={WALL_CURTAIN_H}
          position={spot.position}
          rotationY={spot.rotationY}
          maxLongest={WALL_CURTAIN_MAX}
        />
      ))}

      {BED_CURTAIN_SPOTS.map((spot, i) => (
        <FittedProp
          key={`bed-curtain-${i}`}
          url={BED_CURTAIN_URL}
          targetHeight={BED_CURTAIN_H}
          position={spot.position}
          rotationY={spot.rotationY}
          maxLongest={BED_CURTAIN_MAX}
        />
      ))}

      {HR_MONITOR_SPOTS.map((spot, i) => (
        <FittedProp
          key={`hr-${i}`}
          url={HR_MONITOR_URL}
          targetHeight={HR_MONITOR_H}
          position={spot.position}
          rotationY={spot.rotationY}
          maxLongest={HR_MONITOR_MAX}
        />
      ))}

      {BENCH_SPOTS.map((spot, i) => (
        <FittedProp
          key={`bench-${i}`}
          url={BENCH_URL}
          targetHeight={BENCH_H}
          position={spot.position}
          rotationY={spot.rotationY}
          maxLongest={BENCH_MAX}
        />
      ))}

      {LAB_MACHINE_SPOTS.map((spot, i) => (
        <AnimatedCharacter
          key={`lab-machine-${i}`}
          url={LAB_MACHINE_URL}
          targetHeight={LAB_MACHINE_H}
          position={spot.position}
          rotationY={spot.rotationY}
          maxLongest={LAB_MACHINE_MAX}
        />
      ))}

      {WHEELCHAIR_SPOTS.map((spot, i) => (
        <FittedProp
          key={`wheelchair-${i}`}
          url={WHEELCHAIR_URL}
          targetHeight={WHEELCHAIR_H}
          position={spot.position}
          rotationY={spot.rotationY}
          maxLongest={WHEELCHAIR_MAX}
        />
      ))}

      {PATIENT_SPOTS.map((spot, i) => (
        <FittedProp
          key={`patient-${i}`}
          url={PATIENT_URL}
          targetHeight={PATIENT_H}
          position={spot.position}
          rotationY={spot.rotationY}
          maxLongest={PERSON_MAX}
        />
      ))}

      {NURSE_SPOTS.map((spot, i) => (
        <AnimatedCharacter
          key={`nurse-${i}-${spot.url}`}
          url={spot.url}
          targetHeight={PERSON_H}
          maxLongest={PERSON_MAX}
          position={spot.position}
          rotationY={spot.rotationY}
        />
      ))}

      {BED_NURSE_SPOTS.map((spot, i) => (
        <AnimatedCharacter
          key={`bed-nurse-${i}-${spot.url}`}
          url={spot.url}
          targetHeight={PERSON_H}
          maxLongest={PERSON_MAX}
          position={spot.position}
          rotationY={spot.rotationY}
        />
      ))}

      {DOCTOR_SPOTS.map((doc, i) => (
        <FittedProp
          key={`doc-${i}-${doc.position.join(',')}`}
          url={doc.url}
          targetHeight={PERSON_H}
          maxLongest={PERSON_MAX}
          position={doc.position}
          rotationY={doc.rotationY}
        />
      ))}
    </group>
  );
}

/**
 * Reception / nurse station — back-left inside the hospital,
 * plus UKSW unit opposite it at the back-right corner.
 */
export function HospitalReceptionStation() {
  return (
    <group>
      <FittedProp
        url={RECEPTION_URL}
        targetHeight={RECEPTION_H}
        maxLongest={RECEPTION_MAX}
        position={RECEPTION_POS}
        rotationY={RECEPTION_ROT_Y}
      />
      <RumahSakitRoom position={UKSW_STATION_POS} rotationY={UKSW_STATION_ROT_Y} />
    </group>
  );
}
