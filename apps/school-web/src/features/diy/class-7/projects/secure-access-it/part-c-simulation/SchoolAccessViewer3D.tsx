'use client';

import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { DiyCanvas } from '@/features/diy/shared/simulation/DiyCanvas';
import { Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { DiyModelsLoadingCover } from '@/features/diy/shared/DiyModelsLoadingCover';
import { DeployLedOutput } from '@/features/diy/shared/virtual-deployment-arena/hardware/DeployLedOutput';
import {
  RoadsideScenery,
  type SceneryPlacement,
} from '@/features/diy/shared/simulation/environment';
import {
  SceneReadySignal,
  useSimulationSceneGate,
} from '@/features/diy/shared/simulation/useSimulationSceneGate';
import { useSimulationAssetWaves } from '@/features/diy/shared/simulation/useSimulationAssetWaves';
import { LcdScreenMesh } from './LcdScreenMesh';
import {
  ClassroomGateDoor,
  ClassroomGateWallSeals,
  KeypadDoorLock,
  SchoolStudentActor,
  TeacherAtDoor,
  AmbientCrowdStudents,
} from './SchoolAccessActors';
import type { CameraPresetId, LabChiefMood, VisitorState } from './controlRoomTypes';
import {
  CAMERA_PRESETS,
  CLASSROOM_GATE_POS,
  CLASSROOM_GATE_YAW,
  CLASSROOM_HEIGHT,
  CLASSROOM_ORIGIN,
  CLASSROOM_YAW,
  DOOR_CENTER_X,
  DOOR_LOCK_POS,
  DOOR_LOCK_YAW,
  DOOR_Z,
  HALL_CEILING_Y,
  KEYPAD_LAYOUT,
  PANEL_ORIGIN,
  PANEL_YAW,
  SCHOOL_FLOOR_Y,
  TEACHER_POS,
  TEACHER_YAW,
} from './controlRoomTypes';
import { SECURE_ACCESS_MODELS } from './secureAccessAssets';
import {
  preloadSecureAccessRestAssets,
  releaseSecureAccessRestAssets,
  warmupSecureAccessSimulationAssets,
} from './preloadSecureAccessSimulationAssets';
import { useDiyGltf } from '@/features/diy/shared/models';

const SCHOOL_URL = SECURE_ACCESS_MODELS.school;
const DAY_SKY = '#87ceeb';
/** Same road asset the Auto Headlight world uses, so both campuses match. */
const CAMPUS_ROAD_URL = '/models/auto-headlight-system/road.glb?v=fixed-2026-08-06b';

const SCHOOL_CAMPUS_TREES = {
  stylized: [
    { position: [-30, 0, 20], rotationY: 0.3, size: 5.8 },
    { position: [30, 0, 18], rotationY: -0.5, size: 6.0 },
    { position: [-30, 0, -18], rotationY: 1.0, size: 5.6 },
    { position: [30, 0, -20], rotationY: 0.7, size: 5.9 },
  ] as const satisfies readonly SceneryPlacement[],
  monstera: [
    { position: [-28, 0, 26], rotationY: 0.6, size: 3.6 },
    { position: [28, 0, 24], rotationY: -0.9, size: 3.8 },
  ] as const satisfies readonly SceneryPlacement[],
  mango: [
    { position: [-31, 0, 12], rotationY: 0.8, size: 6.4 },
    { position: [31, 0, 10], rotationY: -1.1, size: 6.6 },
  ] as const satisfies readonly SceneryPlacement[],
  animate: [
    { position: [-29, 0, -30], rotationY: 0.4, size: 5.0 },
    { position: [29, 0, -32], rotationY: -0.5, size: 5.2 },
  ] as const satisfies readonly SceneryPlacement[],
} as const;

const SCHOOL_CAMPUS_BUILDINGS = [
  { position: [-38, 0, 16], rotationY: Math.PI / 2, size: 15 },
  { position: [-39, 0, 0], rotationY: Math.PI / 2 + 0.06, size: 13 },
  { position: [38, 0, 14], rotationY: -Math.PI / 2, size: 15 },
  { position: [39, 0, -2], rotationY: -Math.PI / 2 + 0.08, size: 14 },
] as const satisfies readonly SceneryPlacement[];

const SCHOOL_CAMPUS_OLD_BUILDINGS = [
  { position: [-42, 0, -16], rotationY: Math.PI / 2 + 0.12, size: 12 },
  { position: [42, 0, -18], rotationY: -Math.PI / 2 - 0.1, size: 11 },
] as const satisfies readonly SceneryPlacement[];

const SCHOOL_CAMPUS_ABANDONED_BUILDINGS = [
  { position: [-40, 0, 30], rotationY: Math.PI / 2 - 0.08, size: 13 },
  { position: [41, 0, 28], rotationY: -Math.PI / 2 + 0.14, size: 12 },
] as const satisfies readonly SceneryPlacement[];

function fitClone(source: THREE.Object3D, targetSize: number, mode: 'center' | 'ground' = 'ground') {
  const root = source.clone(true);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  root.scale.setScalar(targetSize / Math.max(size.x, size.y, size.z, 0.01));
  root.updateMatrixWorld(true);
  const box2 = new THREE.Box3().setFromObject(root);
  const center = box2.getCenter(new THREE.Vector3());
  root.position.x -= center.x;
  root.position.z -= center.z;
  if (mode === 'ground') root.position.y -= box2.min.y;
  else root.position.y -= center.y;
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
  });
  return root;
}

function useFittedGLTF(url: string, targetSize: number, mode: 'center' | 'ground' = 'ground') {
  const { scene } = useDiyGltf(url);
  return useMemo(() => fitClone(scene, targetSize, mode), [scene, targetSize, mode]);
}

/** Orbit limits per view — a shared clamp let the wide school shot fight the controls. */
const CAMERA_LIMITS: Record<
  CameraPresetId,
  { minDistance: number; maxDistance: number; minPolar: number; maxPolar: number }
> = {
  // Overview limits for the school campus (allows wide pullback like motion-detection).
  // Limit the maximum zoom-out so the sky doesn't dominate the view.
  school: { minDistance: 8, maxDistance: 80, minPolar: 0.12, maxPolar: Math.PI / 2.02 },
  // Corridor shot looks ~10 units down the hall — allow that reach without
  // OrbitControls yanking the camera back toward the door wall.
  door: { minDistance: 2.5, maxDistance: 18, minPolar: Math.PI / 4.2, maxPolar: Math.PI / 2.02 },
  keypad: { minDistance: 0.8, maxDistance: 3.8, minPolar: Math.PI / 3.8, maxPolar: Math.PI / 2.02 },
  classroom: { minDistance: 2, maxDistance: 12, minPolar: Math.PI / 5, maxPolar: Math.PI / 2.05 },
};

/**
 * Owns OrbitControls so the rig can never be unmounted by a sibling Suspense —
 * losing the controls left the view frozen with no way to orbit.
 */
function CameraRig({ preset }: { preset: CameraPresetId }) {
  const controlsRef = useRef<{
    target: THREE.Vector3;
    update: () => void;
    minDistance: number;
    maxDistance: number;
    minPolarAngle: number;
    maxPolarAngle: number;
  } | null>(null);
  const { camera } = useThree();

  useLayoutEffect(() => {
    const view = CAMERA_PRESETS[preset];
    const limits = CAMERA_LIMITS[preset];
    const controls = controlsRef.current;

    // Widen the clamp before moving, otherwise the incoming position is rejected.
    if (controls) {
      controls.minDistance = limits.minDistance;
      controls.maxDistance = limits.maxDistance;
      controls.minPolarAngle = limits.minPolar;
      controls.maxPolarAngle = limits.maxPolar;
      controls.target.set(...view.target);
    }

    camera.position.set(...view.position);
    camera.lookAt(...view.target);
    camera.updateProjectionMatrix();
    controls?.update();
  }, [camera, preset]);

  return (
    <OrbitControls
      ref={controlsRef as never}
      makeDefault
      enablePan
      enableDamping
      dampingFactor={0.06}
      rotateSpeed={0.8}
      minDistance={CAMERA_LIMITS[preset].minDistance}
      maxDistance={CAMERA_LIMITS[preset].maxDistance}
      minPolarAngle={CAMERA_LIMITS[preset].minPolar}
      maxPolarAngle={CAMERA_LIMITS[preset].maxPolar}
    />
  );
}

function HighSchoolBuilding() {
  const { scene } = useDiyGltf(SCHOOL_URL);
  const school = useMemo(() => {
    // The GLB is rigged: a plain clone leaves the copies bound to the source
    // skeleton and renders the building ~1.24x oversized, which throws every
    // measured floor and doorway coordinate off.
    const root = skeletonClone(scene);
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    root.scale.setScalar(38 / Math.max(box.getSize(new THREE.Vector3()).x, box.getSize(new THREE.Vector3()).z, 0.01));
    root.updateMatrixWorld(true);
    const box2 = new THREE.Box3().setFromObject(root);
    const center = box2.getCenter(new THREE.Vector3());
    root.position.x -= center.x;
    root.position.z -= center.z;
    root.position.y -= box2.min.y;
    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.receiveShadow = true;
    });
    return root;
  }, [scene]);
  return <primitive object={school} />;
}

/**
 * Campus ground styled to match the Auto Headlight world: one large dark-green
 * field plus the same road GLB running past the school.
 */
function CampusRoad({ length, positionZ }: { length: number; positionZ: number }) {
  const { scene } = useDiyGltf(CAMPUS_ROAD_URL);
  const road = useMemo(() => {
    const clone = scene.clone(true);
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());

    // Uniform scale only — stretching the road warps its lane markings.
    const lengthAlongZ = size.z >= size.x;
    const lengthSize = lengthAlongZ ? size.z : size.x;
    clone.scale.setScalar(length / (lengthSize || 1));
    if (!lengthAlongZ) clone.rotation.y = Math.PI / 2;
    clone.updateMatrixWorld(true);

    const box2 = new THREE.Box3().setFromObject(clone);
    const center = box2.getCenter(new THREE.Vector3());
    clone.position.x -= center.x;
    clone.position.z -= center.z;
    clone.position.y -= box2.min.y;

    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.receiveShadow = true;
    });
    return clone;
  }, [scene, length]);

  return (
    <group position={[0, 0, positionZ]} rotation={[0, Math.PI / 2, 0]}>
      <primitive object={road} />
    </group>
  );
}

/**
 * Left-side pickup column. Yaw +90° faces −X (the other way from the
 * previous heading). Same X, stepped along Z for a vertical line.
 */
const BUS_COLUMN_X = -24.6;
const BUS_YAW = Math.PI / 2;
const BUS_HEIGHT = 2.55;
const BUS_MAX_LENGTH = 8.4;
const BUS_SPOTS_Z = [16.8, 20.6, 24.4, 28.2] as const;

function fitSchoolBus(source: THREE.Object3D) {
  const clone = source.clone(true);
  clone.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(clone);
  const size = box.getSize(new THREE.Vector3());
  let scale = BUS_HEIGHT / Math.max(size.y, 0.01);
  const longest = Math.max(size.x, size.z) * scale;
  if (longest > BUS_MAX_LENGTH) scale *= BUS_MAX_LENGTH / longest;
  clone.scale.setScalar(scale);
  clone.updateMatrixWorld(true);
  const box2 = new THREE.Box3().setFromObject(clone);
  const center = box2.getCenter(new THREE.Vector3());
  clone.position.x -= center.x;
  clone.position.z -= center.z;
  clone.position.y -= box2.min.y;
  clone.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
  });
  return clone;
}

function SchoolBusLine() {
  const { scene } = useDiyGltf(SECURE_ACCESS_MODELS.schoolBus);
  const bus = useMemo(() => fitSchoolBus(scene), [scene]);
  return (
    <group>
      {BUS_SPOTS_Z.map((z) => (
        <group key={z} position={[BUS_COLUMN_X, 0, z]} rotation={[0, BUS_YAW, 0]}>
          <primitive object={bus.clone()} />
        </group>
      ))}
    </group>
  );
}


function createSoftCircleTexture(size = 512, color = '#2f4a32') {
  const cvs = document.createElement('canvas');
  cvs.width = cvs.height = size;
  const ctx = cvs.getContext('2d')!;
  const grd = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size / 2);
  grd.addColorStop(0, color);
  grd.addColorStop(0.6, color);
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(cvs);
  tex.needsUpdate = true;
  return tex;
}

function DayCampusGround() {
  // Build the ground as overlapping soft circles so the silhouette is organic
  // and corners fade out rather than being a hard rectangle.
  // Bigger, more blended blobs to give a larger apparent ground area.
  const spots = [
    { x: 0, z: 0, r: 92 },
    { x: -36, z: 20, r: 48 },
    { x: 36, z: 18, r: 50 },
    { x: -12, z: 34, r: 40 },
    { x: 18, z: -10, r: 38 },
    { x: 48, z: 6, r: 36 },
  ];
  const tex = useMemo(() => createSoftCircleTexture(1024, '#2f4a32'), []);

  return (
    <group>
      {/* Soft blended grass blobs */}
      {spots.map((s, i) => (
        <mesh
          key={i}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[s.x, -0.08, s.z]}
          receiveShadow
          renderOrder={i}
        >
          <circleGeometry args={[s.r, 64]} />
          <meshStandardMaterial map={tex} transparent depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      ))}

      {/* Small near-ground fill under the far doorway so corridor doesn't black-hole */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.08, 18]} receiveShadow>
        <circleGeometry args={[12, 64]} />
        <meshStandardMaterial color="#8a939e" roughness={0.88} />
      </mesh>

      <Suspense fallback={null}>
        <CampusRoad length={100} positionZ={26} />
        <SchoolBusLine />
      </Suspense>
    </group>
  );
}

/**
 * The hall is enclosed by the storey above, so daylight never reaches it —
 * without these the door view renders almost black.
 */
function HallLighting() {
  return (
    <group>
      {[0, 4.6, DOOR_CENTER_X, 13.5].map((x) => (
        <pointLight
          key={x}
          position={[x, HALL_CEILING_Y - 0.35, DOOR_Z - 2.1]}
          intensity={2.4}
          distance={9}
          decay={1.5}
          color="#fff4dc"
        />
      ))}
      {/* Spills through the doorway so the classroom beyond is not a black hole. */}
      <pointLight
        position={[DOOR_CENTER_X, SCHOOL_FLOOR_Y + 2.1, DOOR_Z + 2.4]}
        intensity={2.2}
        distance={10}
        decay={1.5}
        color="#eaf2ff"
      />
      <pointLight
        position={[PANEL_ORIGIN[0], PANEL_ORIGIN[1] + 0.5, PANEL_ORIGIN[2] - 0.9]}
        intensity={1.1}
        distance={3.4}
        decay={1.6}
        color="#ffffff"
      />
      {/* Soft fill over the desks once the student walks inside. */}
      <pointLight
        position={[CLASSROOM_ORIGIN[0], SCHOOL_FLOOR_Y + 2.15, CLASSROOM_ORIGIN[2]]}
        intensity={2.6}
        distance={8}
        decay={1.4}
        color="#fff6e8"
      />
      <pointLight
        position={[CLASSROOM_ORIGIN[0] - 1.6, SCHOOL_FLOOR_Y + 1.9, CLASSROOM_ORIGIN[2] + 1.2]}
        intensity={1.4}
        distance={5}
        decay={1.5}
        color="#e8f0ff"
      />
    </group>
  );
}

/**
 * Real classroom interior (desks, chairs, board) seated just past the school
 * doorway — what the student walks into after a correct password.
 */
function ClassroomInterior() {
  const { scene } = useDiyGltf(SECURE_ACCESS_MODELS.classroom);
  const room = useMemo(() => {
    const root = skeletonClone(scene);
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    root.scale.set(1, 1, 1);
    root.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    root.scale.setScalar(CLASSROOM_HEIGHT / Math.max(size.y, 0.01));
    root.updateMatrixWorld(true);

    const box2 = new THREE.Box3().setFromObject(root);
    const center = box2.getCenter(new THREE.Vector3());
    // Plant on the floor and centre in XZ so the doorway lines up with the aisle.
    root.position.x -= center.x;
    root.position.z -= center.z;
    root.position.y -= box2.min.y;

    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((mat) => {
        const std = mat as THREE.MeshStandardMaterial;
        if (std && 'color' in std) {
          std.side = THREE.DoubleSide;
          if (std.map) {
            std.map.colorSpace = THREE.SRGBColorSpace;
            std.map.needsUpdate = true;
          }
          std.needsUpdate = true;
        }
      });
    });
    return root;
  }, [scene]);

  return (
    <group position={CLASSROOM_ORIGIN} rotation={[0, CLASSROOM_YAW, 0]}>
      <primitive object={room} />
    </group>
  );
}

function InteractiveKeypad3D({
  onKeyPress,
  highlightKey,
}: {
  onKeyPress: (key: string) => void;
  highlightKey: string | null;
}) {
  const keyW = 0.09;
  const keyH = 0.09;
  const gap = 0.022;
  const startX = -((4 * keyW + 3 * gap) / 2) + keyW / 2;
  const startY = 0.02;

  return (
    <group position={[0, 0, 0.045]}>
      {KEYPAD_LAYOUT.map((row, ri) =>
        row.map((key, ci) => {
          const active = highlightKey === key;
          const x = startX + ci * (keyW + gap);
          const y = startY + (3 - ri) * (keyH + gap);
          return (
            <mesh
              key={key}
              position={[x, y, 0.02]}
              onClick={(e) => {
                e.stopPropagation();
                onKeyPress(key);
              }}
              onPointerOver={() => {
                document.body.style.cursor = 'pointer';
              }}
              onPointerOut={() => {
                document.body.style.cursor = 'auto';
              }}
            >
              <boxGeometry args={[keyW, keyH, 0.032]} />
              <meshStandardMaterial
                color={active ? '#c084fc' : '#37474f'}
                emissive={active ? '#a855f7' : '#000000'}
                emissiveIntensity={active ? 1.2 : 0}
              />
            </mesh>
          );
        }),
      )}
    </group>
  );
}

function AccessSystemRig({
  lcdLine1,
  lcdLine2,
  ledOn,
  buzzerActive,
  highlightKey,
  onKeyPress,
}: {
  lcdLine1: string;
  lcdLine2: string;
  ledOn: boolean;
  buzzerActive: boolean;
  highlightKey: string | null;
  onKeyPress: (key: string) => void;
}) {
  const arduino = useFittedGLTF(SECURE_ACCESS_MODELS.arduino, 0.24, 'ground');
  const keypad = useFittedGLTF(SECURE_ACCESS_MODELS.keypadPanel, 0.55, 'center');
  const lcd = useFittedGLTF(SECURE_ACCESS_MODELS.lcd, 0.65, 'center');
  const buzzer = useFittedGLTF(SECURE_ACCESS_MODELS.buzzer, 0.35, 'center');
  const buzzerRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!buzzerRef.current) return;
    const scale = buzzerActive ? 1 + Math.sin(state.clock.elapsedTime * 24) * 0.1 : 1;
    buzzerRef.current.scale.setScalar(scale);
  });

  return (
    <group position={PANEL_ORIGIN} rotation={[0, PANEL_YAW, 0]} scale={0.52}>
      {/* Backing plate on the hall wall — local +Z faces the corridor. */}
      <mesh position={[0, 0, -0.015]} receiveShadow>
        <boxGeometry args={[0.62, 0.48, 0.03]} />
        <meshStandardMaterial color="#1b5e20" roughness={0.75} metalness={0.05} />
      </mesh>
      {/*
        Desk layout tipped onto the wall. After Rx(-90°), local +Y becomes local -Z
        (into the classroom). Keep every part at y <= 0 so they sit on the hall side
        with the Arduino, LED, buzzer and LCD all visible together.
      */}
      <group position={[0, 0, 0.035]} rotation={[-Math.PI / 2, 0, 0]}>
        <group position={[0, -0.1, 0.16]}>
          <primitive object={lcd.clone()} />
          <LcdScreenMesh line1={lcdLine1} line2={lcdLine2} />
        </group>
        <group position={[0, -0.1, 0.02]}>
          <group rotation={[0, 0, Math.PI / 2]} scale={0.85}>
            <primitive object={keypad.clone()} />
          </group>
          <InteractiveKeypad3D onKeyPress={onKeyPress} highlightKey={highlightKey} />
        </group>
        <group position={[0, -0.1, -0.16]}>
          <primitive object={arduino.clone()} />
        </group>
        <group position={[0.22, -0.12, 0.08]}>
          <DeployLedOutput state={ledOn ? 'on' : 'off'} scale={0.75} />
        </group>
        <group ref={buzzerRef} position={[-0.22, -0.12, 0.08]}>
          <primitive object={buzzer.clone()} />
        </group>
        <Line
          points={[new THREE.Vector3(-0.08, -0.06, -0.04), new THREE.Vector3(-0.04, -0.06, -0.1)]}
          color="#7c4dff"
          lineWidth={1.5}
        />
        <Line
          points={[new THREE.Vector3(0.08, -0.06, -0.04), new THREE.Vector3(0.04, -0.06, -0.1)]}
          color="#e53935"
          lineWidth={1.5}
        />
      </group>
    </group>
  );
}

type ToastTone = 'info' | 'good' | 'bad';

const TOAST_TONES: Record<ToastTone, string> = {
  info: 'border-sky-300/40 bg-slate-900/85 text-sky-50',
  good: 'border-emerald-300/50 bg-emerald-950/85 text-emerald-50',
  bad: 'border-rose-300/50 bg-rose-950/85 text-rose-50',
};

/**
 * Replaces the labels that used to float above the models — they blocked the
 * view of the corridor and scaled badly as the camera moved.
 */
function SceneToast({ message, tone }: { message: string; tone: ToastTone }) {
  const [shown, setShown] = useState<{ text: string; tone: ToastTone } | null>(null);

  useEffect(() => {
    if (!message) return;
    setShown({ text: message, tone });
    const timer = setTimeout(() => setShown(null), 2800);
    return () => clearTimeout(timer);
  }, [message, tone]);

  return (
    <div className="pointer-events-none absolute inset-x-0 top-3 z-20 flex justify-center px-3">
      <div
        className={`rounded-full border px-4 py-1.5 text-center text-[11px] font-semibold shadow-lg backdrop-blur-sm transition-all duration-300 sm:text-xs ${
          shown ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'
        } ${TOAST_TONES[shown?.tone ?? tone]}`}
      >
        {shown?.text ?? '\u00a0'}
      </div>
    </div>
  );
}

export interface SchoolAccessViewer3DProps {
  lcdLine1: string;
  lcdLine2: string;
  ledOn: boolean;
  doorOpen: boolean;
  buzzerActive: boolean;
  highlightKey: string | null;
  visitor: VisitorState | null;
  walkPosRef?: MutableRefObject<{ x: number; z: number }>;
  chiefMood: LabChiefMood;
  cameraPreset: CameraPresetId;
  onKeyPress: (key: string) => void;
}

function SchoolAccessScene({
  lcdLine1,
  lcdLine2,
  ledOn,
  doorOpen,
  buzzerActive,
  highlightKey,
  visitor,
  walkPosRef,
  chiefMood,
  onKeyPress,
}: SchoolAccessViewer3DProps) {
  return (
    <>
      <HallLighting />
      <ClassroomInterior />
      <ClassroomGateDoor
        position={CLASSROOM_GATE_POS}
        rotationY={CLASSROOM_GATE_YAW}
        open={doorOpen}
      />
      <ClassroomGateWallSeals />
      <KeypadDoorLock
        position={DOOR_LOCK_POS}
        rotationY={DOOR_LOCK_YAW}
        highlightKey={highlightKey}
        unlocked={doorOpen}
      />
      <TeacherAtDoor position={TEACHER_POS} rotationY={TEACHER_YAW} mood={chiefMood} />
      <AccessSystemRig
        lcdLine1={lcdLine1}
        lcdLine2={lcdLine2}
        ledOn={ledOn}
        buzzerActive={buzzerActive}
        highlightKey={highlightKey}
        onKeyPress={onKeyPress}
      />
      {visitor ? (
        <SchoolStudentActor
          key={visitor.id}
          variant={visitor.variant}
          anim={visitor.anim}
          x={visitor.x}
          z={visitor.z}
          faceX={DOOR_LOCK_POS[0]}
          faceZ={DOOR_LOCK_POS[2]}
          pushTick={visitor.pushTick}
          walkPosRef={walkPosRef}
        />
      ) : null}
    </>
  );
}

export function SchoolAccessViewer3D(props: SchoolAccessViewer3DProps) {
  const { sceneReady, firstWaveReady, markSceneReady, markFirstWaveReady, coverVisible } =
    useSimulationSceneGate();
  const toastTone: ToastTone =
    props.buzzerActive || props.chiefMood === 'denied'
      ? 'bad'
      : props.doorOpen || props.chiefMood === 'approved'
        ? 'good'
        : 'info';

  useSimulationAssetWaves(
    warmupSecureAccessSimulationAssets,
    preloadSecureAccessRestAssets,
    firstWaveReady,
    releaseSecureAccessRestAssets,
  );

  return (
    <div className="relative h-full w-full min-h-[280px] overflow-hidden bg-[#87ceeb]">
      <DiyModelsLoadingCover visible={coverVisible} />
      {!coverVisible && <SceneToast message={props.visitor?.label ?? ''} tone={toastTone} />}
      <DiyCanvas
        style={{ width: '100%', height: '100%' }}
        camera={{ position: CAMERA_PRESETS.school.position, fov: 48, near: 0.1, far: 420 }}
        dpr={[1, 1.75]}
        shadows
        gl={{ toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.08 }}
      >
        <color attach="background" args={[DAY_SKY]} />
        {/* Fog pulled in closer so distant sky is less visible at tighter school shots. */}
        <fog attach="fog" args={['#b8d4e8', 60, 240]} />
        <ambientLight intensity={0.55} color="#fff8e1" />
        <directionalLight position={[18, 28, 12]} intensity={1.15} color="#fff8e1" castShadow={false} />
        <hemisphereLight args={['#87ceeb', '#4a6741', 0.42]} />

        <CameraRig preset={props.cameraPreset} />

        <Suspense fallback={null}>
          <DayCampusGround />
          <HighSchoolBuilding />
          <SceneReadySignal onReady={markSceneReady} />
        </Suspense>

        {sceneReady && (
          <Suspense fallback={null}>
            <SchoolAccessScene {...props} />
            <SceneReadySignal onReady={markFirstWaveReady} />
          </Suspense>
        )}

        {/* Decor only — kept in its own boundary so it can never gate the gate view. */}
        {sceneReady && (
          <Suspense fallback={null}>
            <RoadsideScenery
              trees={SCHOOL_CAMPUS_TREES}
              buildings={SCHOOL_CAMPUS_BUILDINGS}
              oldBuildings={SCHOOL_CAMPUS_OLD_BUILDINGS}
              abandonedBuildings={SCHOOL_CAMPUS_ABANDONED_BUILDINGS}
              buildingShadows={false}
            />
            <AmbientCrowdStudents />
          </Suspense>
        )}
      </DiyCanvas>
    </div>
  );
}

