'use client';

import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { DiyCanvas } from '@/features/diy/shared/simulation/DiyCanvas';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { DiyModelsLoadingCover } from '@/features/diy/shared/DiyModelsLoadingCover';
import {
  BrightNightStars,
  RoadsideScenery,
  type SceneryPlacement,
} from '@/features/diy/shared/simulation/environment';
import {
  SceneReadySignal,
  useSimulationSceneGate,
} from '@/features/diy/shared/simulation/useSimulationSceneGate';
import { useSimulationAssetWaves } from '@/features/diy/shared/simulation/useSimulationAssetWaves';
import {
  preloadIntrusionRestAssets,
  releaseIntrusionRestAssets,
  warmupIntrusionSimulationAssets,
} from './preloadIntrusionSimulationAssets';
import {
  IntrusionSky,
  INTRUSION_SKY_MOON_POS,
  INTRUSION_SKY_SUN_POS,
} from './IntrusionSky';
import {
  preloadIntruderFbxs,
  RealisticIntruderCharacter,
  type IntruderStepRef,
} from './RealisticIntruderCharacter';
import { useDiyGltf } from '@/features/diy/shared/models';

const ROOM_URL =
  '/models/intrusion-alert-system/fnaf_sb_east_arcade_security_room.glb?v=cdn-s3-1';

const NIGHT_SKY = '#05070e';
const DAY_SKY = '#6ec0ea';

export type IntrusionTimeOfDay = 'day' | 'night';

/** Fitted room depth ≈ 20u — walk path along local Z. */
const ROOM_DEPTH = 20;
/**
 * Walkable floor of the fitted arcade GLB (ray hits on `FNAFSBWALLSWALLOFFICE`).
 * The old 1.389 value floated the intruder ~1.2 m above the ground.
 */
export const ROOM_FLOOR_Y = 0.178;

/**
 * Indoor path on the arcade floor toward the grey security-booth doorway
 * (room mesh spans ≈ −10…+10; booth door faces +Z).
 * X is nudged toward the open centre of the doorway so he doesn't clip the jamb.
 * Entry in the open floor → booth gate; buzzer → reverse the same path.
 */
const BUILDING_ENTRY = { x: 0.85, z: 7.4 } as const;
const SECURITY_ROOM_GATE = { x: 0.75, z: 2.35 } as const;
/** Feet on the room floor. */
const FEET_Y = ROOM_FLOOR_Y + 0.02;
/** PIR trips when the intruder reaches the security-booth doorway. */
const PIR_TRIP_RADIUS = 1.15;

export type IntrusionCameraMode = 'gate' | 'sensor' | 'security-room';

/**
 * Gate View — OUTSIDE the security building: full campus / building overview.
 */
const GATE_CAMERA: {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
} = {
  position: [16, 10, 22],
  target: [0, 2.2, 0],
  fov: 48,
};

/**
 * Sensor View — outside the booth, looking at the Intrusion Alert Panel / PIR.
 */
const SENSOR_CAMERA: {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
} = {
  position: [0.4, ROOM_FLOOR_Y + 1.55, 5.8],
  target: [-3.0, ROOM_FLOOR_Y + 0.85, 2.4],
  fov: 50,
};

/**
 * Inside Security Room — hallway doorway framing (was the old Gate View).
 */
const SECURITY_ROOM_CAMERA: {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
} = {
  position: [4.6, ROOM_FLOOR_Y + 1.75, 7.8],
  target: [0.7, ROOM_FLOOR_Y + 0.95, 2.3],
  fov: 46,
};

const SECURITY_TREES = {
  stylized: [
    { position: [-14, 0, 18], rotationY: 0.3, size: 5.8 },
    { position: [15, 0, 16], rotationY: -0.5, size: 6.0 },
    { position: [-16, 0, 6], rotationY: 1.0, size: 5.5 },
    { position: [16, 0, 4], rotationY: 0.6, size: 5.7 },
    { position: [-15, 0, -8], rotationY: -0.2, size: 5.6 },
    { position: [15.5, 0, -10], rotationY: 1.2, size: 5.9 },
  ] as const satisfies readonly SceneryPlacement[],
  monstera: [
    { position: [-13, 0, 22], rotationY: 0.5, size: 3.6 },
    { position: [14, 0, 21], rotationY: -0.8, size: 3.8 },
    { position: [-14, 0, -14], rotationY: 1.1, size: 3.5 },
    { position: [14.5, 0, -16], rotationY: 0.2, size: 3.7 },
  ] as const satisfies readonly SceneryPlacement[],
  mango: [
    { position: [-17, 0, 12], rotationY: 0.9, size: 6.8 },
    { position: [17.5, 0, 10], rotationY: -1.1, size: 7.0 },
    { position: [-17, 0, -4], rotationY: 0.4, size: 6.5 },
    { position: [17, 0, -6], rotationY: 1.4, size: 6.7 },
  ] as const satisfies readonly SceneryPlacement[],
  animate: [
    { position: [-14.5, 0, 24], rotationY: 0.35, size: 5.0 },
    { position: [15, 0, 24], rotationY: -0.45, size: 5.2 },
    { position: [-12, 0, -18], rotationY: 0.9, size: 4.8 },
    { position: [12.5, 0, -18], rotationY: -0.7, size: 5.0 },
  ] as const satisfies readonly SceneryPlacement[],
} as const;

const SECURITY_BUILDINGS = [
  { position: [-22, 0, 14], rotationY: Math.PI / 2, size: 14 },
  { position: [-23, 0, 0], rotationY: Math.PI / 2 + 0.06, size: 12 },
  { position: [-22.5, 0, -14], rotationY: Math.PI / 2 - 0.04, size: 15 },
  { position: [22, 0, 12], rotationY: -Math.PI / 2, size: 14 },
  { position: [23, 0, -2], rotationY: -Math.PI / 2 + 0.08, size: 13 },
  { position: [22.5, 0, -16], rotationY: -Math.PI / 2, size: 16 },
] as const satisfies readonly SceneryPlacement[];

type OrbitControlsApi = {
  target: THREE.Vector3;
  update: () => void;
  enableDamping: boolean;
  minDistance: number;
  maxDistance: number;
  minPolarAngle: number;
  maxPolarAngle: number;
};

function ToneExposure({ day }: { day: boolean }) {
  const { gl } = useThree();
  useLayoutEffect(() => {
    gl.toneMappingExposure = day ? 1.12 : 1.0;
  }, [day, gl]);
  return null;
}

function CameraRig({ mode }: { mode: IntrusionCameraMode }) {
  const controlsRef = useRef<OrbitControlsApi | null>(null);
  const { camera } = useThree();

  const presetFor = (m: IntrusionCameraMode) => {
    if (m === 'gate') return GATE_CAMERA;
    if (m === 'sensor') return SENSOR_CAMERA;
    return SECURITY_ROOM_CAMERA;
  };

  const limitsFor = (m: IntrusionCameraMode) => {
    if (m === 'gate') {
      return { minDistance: 10, maxDistance: 55, minPolar: 0.2, maxPolar: Math.PI / 2.05 };
    }
    if (m === 'sensor') {
      return { minDistance: 1.6, maxDistance: 12, minPolar: 0.35, maxPolar: Math.PI / 2.05 };
    }
    // Inside security room (doorway framing)
    return { minDistance: 3.2, maxDistance: 18, minPolar: 0.35, maxPolar: Math.PI / 2.05 };
  };

  const snapToMode = (controls: OrbitControlsApi | null) => {
    const preset = presetFor(mode);
    const limits = limitsFor(mode);
    camera.position.set(...preset.position);
    if ('fov' in camera) {
      (camera as THREE.PerspectiveCamera).fov = preset.fov;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(...preset.target);
    if (!controls) return;
    controls.enableDamping = false;
    controls.target.set(...preset.target);
    controls.minDistance = limits.minDistance;
    controls.maxDistance = limits.maxDistance;
    controls.minPolarAngle = limits.minPolar;
    controls.maxPolarAngle = limits.maxPolar;
    controls.update();
    controls.enableDamping = true;
  };

  useLayoutEffect(() => {
    snapToMode(controlsRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera, mode]);

  useFrame(() => {
    controlsRef.current?.update();
  });

  const limits = limitsFor(mode);
  const outdoor = mode === 'gate';

  return (
    <OrbitControls
      key={mode}
      ref={(node) => {
        controlsRef.current = node as unknown as OrbitControlsApi | null;
        if (node) snapToMode(node as unknown as OrbitControlsApi);
      }}
      makeDefault
      enablePan={!outdoor}
      enableDamping
      dampingFactor={0.08}
      minPolarAngle={limits.minPolar}
      maxPolarAngle={limits.maxPolar}
      minDistance={limits.minDistance}
      maxDistance={limits.maxDistance}
      target={presetFor(mode).target}
      rotateSpeed={0.7}
      zoomSpeed={0.95}
    />
  );
}

function useScaledGLTF(url: string, targetSize: number) {
  const { scene } = useDiyGltf(url);
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    clone.scale.setScalar(targetSize / Math.max(size.x, size.y, size.z, 0.01));
    const box2 = new THREE.Box3().setFromObject(clone);
    const center = box2.getCenter(new THREE.Vector3());
    clone.position.sub(center);
    clone.position.y += box2.getSize(new THREE.Vector3()).y / 2;
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    });
    return clone;
  }, [scene, targetSize]);
}

function Wire({
  from,
  to,
  color,
  sag = 0.1,
}: {
  from: [number, number, number];
  to: [number, number, number];
  color: string;
  sag?: number;
}) {
  const geometry = useMemo(() => {
    const p0 = new THREE.Vector3(...from);
    const p2 = new THREE.Vector3(...to);
    const mid = p0.clone().lerp(p2, 0.5);
    mid.y += sag;
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p0, mid, p2]), 16, 0.01, 6, false);
  }, [from, to, sag]);

  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial color={color} roughness={0.45} metalness={0.2} />
    </mesh>
  );
}

function ArduinoBoard() {
  const { scene } = useDiyGltf('/models/common/arduino-uno.glb');
  const obj = useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    clone.scale.setScalar(1.1 / Math.max(box.max.x - box.min.x, 0.01));
    const box2 = new THREE.Box3().setFromObject(clone);
    clone.position.x -= (box2.max.x + box2.min.x) / 2;
    clone.position.z -= (box2.max.z + box2.min.z) / 2;
    clone.position.y -= box2.min.y;
    return clone;
  }, [scene]);
  return <primitive object={obj} />;
}

function LEDModel({ ledOn }: { ledOn: boolean }) {
  const obj = useScaledGLTF('/models/common/led.glb', 0.26);
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    ref.current.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (!mat?.emissive) return;
      if (ledOn) {
        mat.emissive.set('#ff1744');
        mat.emissiveIntensity = 2.2 + Math.sin(t * 12) * 0.6;
      } else {
        mat.emissive.set('#333');
        mat.emissiveIntensity = 0.15;
      }
    });
  });
  return (
    <group ref={ref} position={[0.48, 0.04, 0]}>
      <primitive object={obj} />
    </group>
  );
}

function BuzzerModel({ active }: { active: boolean }) {
  const obj = useScaledGLTF('/models/common/Buzzer.glb', 0.32);
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current || !active) return;
    const t = clock.getElapsedTime();
    ref.current.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (!mat?.emissive) return;
      mat.emissive.set('#fbbf24');
      mat.emissiveIntensity = 0.8 + Math.sin(t * 18) * 0.5;
    });
  });
  return (
    <group ref={ref} position={[0.95, 0.04, 0]}>
      <primitive object={obj} />
    </group>
  );
}

function PIRModel({ active }: { active: boolean }) {
  const obj = useScaledGLTF('/models/common/PIR sensor.glb', 0.34);
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    ref.current.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (!mat?.emissive) return;
      mat.emissive.set('#ef4444');
      mat.emissiveIntensity = active ? 1.4 + Math.sin(t * 7) * 0.3 : 0.2;
    });
  });
  return (
    <group ref={ref} position={[-0.48, 0.04, 0]}>
      <primitive object={obj} />
    </group>
  );
}

function SecurityConsole({
  ledOn,
  buzzerOn,
  motionDetected,
}: {
  ledOn: boolean;
  buzzerOn: boolean;
  motionDetected: boolean;
}) {
  return (
    <group position={[-3.2, ROOM_FLOOR_Y, 2.4]} rotation={[0, Math.PI / 2, 0]}>
      <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.9, 0.08, 0.95]} />
        <meshStandardMaterial color="#1e293b" roughness={0.35} metalness={0.55} />
      </mesh>
      <mesh position={[-0.85, 0.19, 0]} castShadow>
        <boxGeometry args={[0.08, 0.38, 0.08]} />
        <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.4} />
      </mesh>
      <mesh position={[0.85, 0.19, 0]} castShadow>
        <boxGeometry args={[0.08, 0.38, 0.08]} />
        <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.4} />
      </mesh>
      <group position={[0, 0.44, 0]}>
        <ArduinoBoard />
        <PIRModel active={motionDetected} />
        <LEDModel ledOn={ledOn} />
        <BuzzerModel active={buzzerOn} />
        <Wire from={[-0.38, 0.06, 0.08]} to={[-0.12, 0.08, 0.08]} color="#ef4444" />
        <Wire from={[0.12, 0.08, 0.06]} to={[0.38, 0.06, 0.06]} color="#f44336" />
        <Wire from={[0.12, 0.08, -0.06]} to={[0.82, 0.06, -0.06]} color="#fbbf24" />
      </group>
    </group>
  );
}

function AlarmStrobes({ active }: { active: boolean }) {
  const ref1 = useRef<THREE.PointLight>(null);
  const ref2 = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    if (!active) {
      // Dim rather than unmount — see below.
      if (ref1.current) ref1.current.intensity = 0;
      if (ref2.current) ref2.current.intensity = 0;
      return;
    }
    const pulse = Math.sin(clock.getElapsedTime() * 14) > 0 ? 1 : 0.15;
    if (ref1.current) ref1.current.intensity = pulse * 3.2;
    if (ref2.current) ref2.current.intensity = pulse * 3.2;
  });

  // Deliberately no `if (!active) return null`: removing these lights changes
  // numPointLights, which is in every material's shader program cache key, so
  // the whole scene recompiled the first time the alarm fired.
  return (
    <>
      <pointLight
        ref={ref1}
        position={[0, ROOM_FLOOR_Y + 3.2, 2]}
        color="#ff1744"
        distance={18}
        decay={1.4}
        intensity={0}
      />
      <pointLight
        ref={ref2}
        position={[0, ROOM_FLOOR_Y + 3.0, -4]}
        color="#ff5252"
        distance={14}
        decay={1.5}
        intensity={0}
      />
    </>
  );
}

/** Arcade security room from GLB — grounded and centered for the patrol path. */
function SecurityRoom() {
  // Room GLB is EXT_meshopt_compression — must enable Draco+Meshopt or chairs/props corrupt.
  const { scene } = useDiyGltf(ROOM_URL);
  const room = useMemo(() => {
    const root = scene.clone(true);
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    root.scale.set(1, 1, 1);
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const scale = ROOM_DEPTH / Math.max(size.z, 0.01);
    root.scale.setScalar(scale);
    root.updateMatrixWorld(true);
    const box2 = new THREE.Box3().setFromObject(root);
    const center = box2.getCenter(new THREE.Vector3());
    root.position.x -= center.x;
    root.position.z -= center.z;
    root.position.y -= box2.min.y;
    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      mesh.visible = true;
      // Furniture props are small — avoid frustum drops after fit/scale.
      mesh.frustumCulled = false;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        const m = mat as THREE.MeshStandardMaterial;
        if (!m) continue;
        const label = `${m.name || ''} ${mesh.name || ''}`;
        const isGlass = /glass|window|vent|shaft/i.test(label);
        // Opaque props with base-color alpha can punch holes if marked transparent.
        if (!isGlass && m.transparent && (m.opacity ?? 1) >= 0.98) {
          m.transparent = false;
          m.opacity = 1;
          m.depthWrite = true;
        }
        // Interior-set faces point inward — DoubleSide keeps walls/roof visible from Gate View.
        m.side = THREE.DoubleSide;
        m.needsUpdate = true;
      }
    });
    return root;
  }, [scene]);

  return <primitive object={room} />;
}

/**
 * The FNAF security-room GLB is an open interior set (no solid roof / front walls).
 * This shell closes the building for outdoor Gate View while leaving a front door
 * for the intruder path.
 */
function SecurityBuildingShell() {
  const W = 17.6;
  const D = 19.6;
  const H = 4.05;
  const T = 0.24;
  const doorW = 2.6;
  const doorH = 2.55;
  const sideW = (W - doorW) / 2;

  return (
    <group>
      <mesh position={[0, H + T / 2, 0]} receiveShadow>
        <boxGeometry args={[W + T * 2, T, D + T * 2]} />
        <meshStandardMaterial color="#8b949e" roughness={0.88} metalness={0.08} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, H / 2, -D / 2 - T / 2]} receiveShadow>
        <boxGeometry args={[W + T * 2, H, T]} />
        <meshStandardMaterial color="#d5dbe2" roughness={0.92} metalness={0.04} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[-W / 2 - T / 2, H / 2, 0]} receiveShadow>
        <boxGeometry args={[T, H, D]} />
        <meshStandardMaterial color="#d5dbe2" roughness={0.92} metalness={0.04} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[W / 2 + T / 2, H / 2, 0]} receiveShadow>
        <boxGeometry args={[T, H, D]} />
        <meshStandardMaterial color="#d5dbe2" roughness={0.92} metalness={0.04} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[-(doorW / 2 + sideW / 2), H / 2, D / 2 + T / 2]} receiveShadow>
        <boxGeometry args={[sideW, H, T]} />
        <meshStandardMaterial color="#d5dbe2" roughness={0.92} metalness={0.04} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[doorW / 2 + sideW / 2, H / 2, D / 2 + T / 2]} receiveShadow>
        <boxGeometry args={[sideW, H, T]} />
        <meshStandardMaterial color="#d5dbe2" roughness={0.92} metalness={0.04} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, doorH + (H - doorH) / 2, D / 2 + T / 2]} receiveShadow>
        <boxGeometry args={[doorW, H - doorH, T]} />
        <meshStandardMaterial color="#d5dbe2" roughness={0.92} metalness={0.04} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function createGrassAlbedoTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = '#2f4a28';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 2200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 4 + Math.random() * 18;
    const tone = Math.random();
    ctx.fillStyle =
      tone < 0.35
        ? 'rgba(62, 110, 48, 0.55)'
        : tone < 0.7
          ? 'rgba(40, 72, 34, 0.5)'
          : tone < 0.88
            ? 'rgba(88, 120, 52, 0.35)'
            : 'rgba(70, 92, 40, 0.4)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.6 + Math.random() * 0.5), Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const len = 2 + Math.random() * 5;
    const ang = -0.35 + Math.random() * 0.7;
    const bright = Math.random();
    ctx.strokeStyle =
      bright < 0.5
        ? 'rgba(70, 120, 55, 0.35)'
        : bright < 0.85
          ? 'rgba(30, 55, 28, 0.4)'
          : 'rgba(110, 145, 70, 0.28)';
    ctx.lineWidth = 0.8 + Math.random() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(ang) * len, y - Math.cos(ang) * len);
    ctx.stroke();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(28, 28);
  map.anisotropy = 8;
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;
  return map;
}

/** Soft alpha near the disc rim — fades into sky/fog so the lawn reads as infinite. */
function createGrassEdgeAlpha() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.22, size / 2, size / 2, size / 2);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.72, '#ffffff');
  g.addColorStop(0.9, '#666666');
  g.addColorStop(1, '#000000');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const map = new THREE.CanvasTexture(canvas);
  map.needsUpdate = true;
  return map;
}

/**
 * Campus lawn — same soft circular disc + rim fade as tank / drain / color-sort.
 */
function OutdoorGround({ night = false }: { night?: boolean }) {
  const grassMap = useMemo(() => createGrassAlbedoTexture(), []);
  const edgeAlpha = useMemo(() => createGrassEdgeAlpha(), []);

  useEffect(
    () => () => {
      grassMap.dispose();
      edgeAlpha.dispose();
    },
    [grassMap, edgeAlpha],
  );

  // Night tints cooler/darker; day keeps the grass albedo bright.
  const color = night ? '#7a9a6a' : '#ffffff';

  return (
    <group name="intrusion-lawn-ground">
      {/* Solid core under the building / path */}
      <mesh
        name="intrusion-lawn-core"
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.03, 4]}
        receiveShadow
      >
        <circleGeometry args={[72, 80]} />
        <meshStandardMaterial
          map={grassMap}
          color={color}
          roughness={0.95}
          metalness={0.02}
          fog={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Soft fade at the outer edge into sky/fog */}
      <mesh
        name="intrusion-lawn-rim"
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.04, 4]}
        scale={[118, 118, 1]}
        receiveShadow
      >
        <circleGeometry args={[1, 80]} />
        <meshStandardMaterial
          map={grassMap}
          alphaMap={edgeAlpha}
          color={color}
          roughness={0.97}
          metalness={0.01}
          transparent
          depthWrite={false}
          fog={false}
        />
      </mesh>
      <RoadsideScenery
        trees={SECURITY_TREES}
        buildings={SECURITY_BUILDINGS}
        buildingShadows={false}
      />
    </group>
  );
}

interface IntruderWalkerProps {
  walking: boolean;
  /** Part B buzzer — speeds flee; PIR trip also starts flee so the path always completes. */
  buzzerOn: boolean;
  onEnterZone: () => void;
  onLeaveZone: () => void;
  onWalkComplete: () => void;
  visible?: boolean;
}

function IntruderWalker({
  walking,
  buzzerOn,
  onEnterZone,
  onLeaveZone,
  onWalkComplete,
  visible = true,
}: IntruderWalkerProps) {
  const ref = useRef<THREE.Group>(null);
  const pos = useRef(new THREE.Vector3(BUILDING_ENTRY.x, FEET_Y, BUILDING_ENTRY.z));
  const fleeingRef = useRef(false);
  const trippedRef = useRef(false);
  const completed = useRef(false);
  const [fleeing, setFleeing] = useState(false);
  const scratch = useRef(new THREE.Vector3());
  const stepRef = useRef<IntruderStepRef>({ applyStep: null });

  const onEnterRef = useRef(onEnterZone);
  const onLeaveRef = useRef(onLeaveZone);
  const onCompleteRef = useRef(onWalkComplete);
  onEnterRef.current = onEnterZone;
  onLeaveRef.current = onLeaveZone;
  onCompleteRef.current = onWalkComplete;

  const applyPose = (x: number, z: number, faceTarget: { x: number; z: number }) => {
    pos.current.set(x, FEET_Y, z);
    if (!ref.current) return;
    ref.current.position.set(x, FEET_Y, z);
    const dx = faceTarget.x - x;
    const dz = faceTarget.z - z;
    if (dx * dx + dz * dz > 1e-6) {
      ref.current.rotation.y = Math.atan2(dx, dz);
    }
  };

  // Distance comes from the FBX hips root-motion track (no hardcoded walk speed).
  stepRef.current.applyStep = (distanceMeters: number) => {
    if (!walking || !visible) return;

    // Reach the gate → fire PIR (Part B may turn the buzzer on).
    if (!trippedRef.current) {
      const toGate = Math.hypot(
        pos.current.x - SECURITY_ROOM_GATE.x,
        pos.current.z - SECURITY_ROOM_GATE.z,
      );
      if (toGate < PIR_TRIP_RADIUS) {
        trippedRef.current = true;
        queueMicrotask(() => onEnterRef.current());
      }
    }

    // Buzzer on at the gate → Running.fbx + flee back the same path.
    if (buzzerOn && trippedRef.current && !fleeingRef.current) {
      fleeingRef.current = true;
      queueMicrotask(() => setFleeing(true));
    }

    const isFleeing = fleeingRef.current;
    // Hold at the gate until the buzzer sounds.
    if (trippedRef.current && !isFleeing && !buzzerOn) {
      applyPose(SECURITY_ROOM_GATE.x, SECURITY_ROOM_GATE.z, BUILDING_ENTRY);
      return;
    }

    const target = isFleeing ? BUILDING_ENTRY : SECURITY_ROOM_GATE;
    scratch.current.set(target.x - pos.current.x, 0, target.z - pos.current.z);
    const dist = scratch.current.length();

    if (dist > 0.12 && distanceMeters > 1e-5) {
      scratch.current.normalize();
      const move = Math.min(dist, distanceMeters);
      pos.current.x += scratch.current.x * move;
      pos.current.z += scratch.current.z * move;
      pos.current.y = FEET_Y;
      applyPose(pos.current.x, pos.current.z, target);
    } else if (dist <= 0.12) {
      applyPose(
        target.x,
        target.z,
        isFleeing ? SECURITY_ROOM_GATE : BUILDING_ENTRY,
      );
      if (isFleeing && !completed.current) {
        completed.current = true;
        queueMicrotask(() => onLeaveRef.current());
        queueMicrotask(() => onCompleteRef.current());
      }
    } else {
      applyPose(pos.current.x, pos.current.z, target);
    }
  };

  useEffect(() => {
    if (!walking) {
      applyPose(BUILDING_ENTRY.x, BUILDING_ENTRY.z, SECURITY_ROOM_GATE);
      fleeingRef.current = false;
      trippedRef.current = false;
      completed.current = false;
      setFleeing(false);
      return;
    }
    fleeingRef.current = false;
    trippedRef.current = false;
    completed.current = false;
    setFleeing(false);
    applyPose(BUILDING_ENTRY.x, BUILDING_ENTRY.z, SECURITY_ROOM_GATE);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [walking]);

  useFrame(() => {
    if (!ref.current) return;
    ref.current.visible = visible;
    if (!visible) return;
    if (!walking) {
      applyPose(
        pos.current.x,
        pos.current.z,
        fleeingRef.current ? SECURITY_ROOM_GATE : BUILDING_ENTRY,
      );
    }
  });

  return (
    <>
      {/*
        The light sits in a sibling group with the same transform rather than
        inside the hidden one. projectObject() skips hidden subtrees before it
        collects lights, so toggling this group's visibility moved
        numPointLights and recompiled every material in the scene.
      */}
      <group position={[BUILDING_ENTRY.x, FEET_Y, BUILDING_ENTRY.z]}>
        <pointLight
          position={[0, 2.8, 0.5]}
          intensity={visible ? 3.5 : 0}
          distance={16}
          color="#fff8e7"
        />
      </group>
      <group ref={ref} visible={visible} position={[BUILDING_ENTRY.x, FEET_Y, BUILDING_ENTRY.z]}>
      <Suspense
        fallback={
          <mesh position={[0, 1.1, 0]} frustumCulled={false}>
            <boxGeometry args={[0.9, 2.1, 0.9]} />
            <meshStandardMaterial color="#ff6d00" emissive="#ff6d00" emissiveIntensity={0.8} fog={false} />
          </mesh>
        }
      >
        <RealisticIntruderCharacter
          active={visible}
          alarmActive={buzzerOn || fleeing}
          floorY={FEET_Y}
          stepRef={stepRef}
        />
      </Suspense>
      </group>
    </>
  );
}

export interface BankCorridorViewer3DProps {
  ledOn: boolean;
  buzzerOn: boolean;
  motionDetected: boolean;
  /** Show / animate the intruder (walking or idle after path until reset). */
  intruderVisible?: boolean;
  intruderWalking: boolean;
  /** Bumps on each Send Intruder so the FBX walker remounts cleanly. */
  intruderRunId?: number;
  cameraMode?: IntrusionCameraMode;
  timeOfDay?: IntrusionTimeOfDay;
  onEnterZone: () => void;
  onLeaveZone: () => void;
  onWalkComplete: () => void;
}

export function BankCorridorViewer3D({
  ledOn,
  buzzerOn,
  motionDetected,
  intruderVisible = false,
  intruderWalking,
  intruderRunId = 0,
  cameraMode = 'gate',
  timeOfDay = 'day',
  onEnterZone,
  onLeaveZone,
  onWalkComplete,
}: BankCorridorViewer3DProps) {
  const alarmActive = ledOn && buzzerOn;
  const isDay = timeOfDay === 'day';
  const sky = isDay ? DAY_SKY : NIGHT_SKY;
  const keyLight = isDay ? INTRUSION_SKY_SUN_POS : INTRUSION_SKY_MOON_POS;
  const { sceneReady, firstWaveReady, markSceneReady, markFirstWaveReady, coverVisible } =
    useSimulationSceneGate();

  useSimulationAssetWaves(
    warmupIntrusionSimulationAssets,
    preloadIntrusionRestAssets,
    firstWaveReady,
    releaseIntrusionRestAssets,
  );
  useEffect(() => {
    preloadIntruderFbxs();
  }, []);

  return (
    <div className="relative h-full w-full min-h-[280px] overflow-hidden bg-[#05070e]">
      <DiyModelsLoadingCover visible={coverVisible} />
      <DiyCanvas
        style={{ width: '100%', height: '100%' }}
        camera={{ position: GATE_CAMERA.position, fov: GATE_CAMERA.fov, near: 0.1, far: 280 }}
        shadows
        dpr={[1, 1.75]}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: isDay ? 1.12 : 1.0,
        }}
      >
        <color attach="background" args={[sky]} />
        <fog attach="fog" args={[sky, isDay ? 70 : 55, isDay ? 160 : 130]} />
        <ToneExposure day={isDay} />
        <BrightNightStars count={4500} visible={!isDay} />

        <ambientLight intensity={isDay ? 0.62 : 0.42} color={isDay ? '#ffffff' : '#dfe7f2'} />
        <directionalLight
          position={keyLight}
          intensity={isDay ? 1.35 : 0.45}
          color={isDay ? '#fff4e0' : '#d8e4ff'}
          castShadow={false}
        />
        {/* Props, not args — args changes rebuild the light on every Day/Night toggle. */}
        <hemisphereLight
          color={isDay ? '#f0e6d0' : '#90caf9'}
          groundColor={isDay ? '#6a7a4a' : '#1a237e'}
          intensity={isDay ? 0.5 : 0.34}
        />
        <pointLight
          position={[0, ROOM_FLOOR_Y + 2.8, 2]}
          intensity={isDay ? 0.85 : 1.35}
          color="#ffffff"
          distance={22}
          decay={1.4}
        />
        <pointLight
          position={[2.5, ROOM_FLOOR_Y + 2.4, 6.5]}
          intensity={isDay ? 0.9 : 1.8}
          color="#fff8e7"
          distance={16}
          decay={1.2}
        />

        <Suspense fallback={null}>
          <IntrusionSky showSun={isDay} showMoon={!isDay} />
          <OutdoorGround night={!isDay} />
          <SecurityBuildingShell />
          <SecurityRoom />
          <SceneReadySignal onReady={markSceneReady} />
          <SceneReadySignal onReady={markFirstWaveReady} />
        </Suspense>
        {sceneReady && (
          <Suspense fallback={null}>
            <SecurityConsole ledOn={ledOn} buzzerOn={buzzerOn} motionDetected={motionDetected} />
            <AlarmStrobes active={alarmActive} />
          </Suspense>
        )}
        {/* Mounted unconditionally — never gated behind other assets loading. */}
        <IntruderWalker
          key={intruderRunId}
          visible={intruderVisible}
          walking={intruderWalking}
          buzzerOn={buzzerOn}
          onEnterZone={onEnterZone}
          onLeaveZone={onLeaveZone}
          onWalkComplete={onWalkComplete}
        />

        <CameraRig mode={cameraMode} />
      </DiyCanvas>
    </div>
  );
}
