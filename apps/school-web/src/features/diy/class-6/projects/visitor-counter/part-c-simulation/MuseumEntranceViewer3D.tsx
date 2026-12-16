'use client';

import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { DiyCanvas } from '@/features/diy/shared/simulation/DiyCanvas';
import { Html, OrbitControls, useAnimations } from '@react-three/drei';
import * as THREE from 'three';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { DiyModelsLoadingCover } from '@/features/diy/shared/DiyModelsLoadingCover';
import {
  GuardWalker,
} from '@/features/diy/class-6/projects/motion-detection-light/part-c-simulation/MotionCorridorActors';
import {
  DEFAULT_ROADSIDE_BUILDINGS,
  DEFAULT_ROADSIDE_TREES,
  RoadsideScenery,
  type SceneryPlacement,
} from '@/features/diy/shared/simulation/environment';
import {
  SceneReadySignal,
  useSimulationSceneGate,
} from '@/features/diy/shared/simulation/useSimulationSceneGate';
import { useSimulationAssetWaves } from '@/features/diy/shared/simulation/useSimulationAssetWaves';
import {
  preloadVisitorRestAssets,
  releaseVisitorRestAssets,
  warmupVisitorSimulationAssets,
} from './preloadVisitorSimulationAssets';
import { useDiyGltf } from '@/features/diy/shared/models';
import { DiyContactShadows } from '@/features/diy/shared/simulation/DiyContactShadows';

const MUSEUM_URL = '/models/visitor-counter/museum_interior.glb?v=interior-1';
const GIRL_URL = '/models/visitor-counter/girl.glb?v=stand-1';
const IDLE_PHONE_URL = '/models/visitor-counter/idle_talking_phone.glb?v=stand-1';
const CYBERPUNK_URL = '/models/visitor-counter/cyberpunk_women.glb?v=stand-1';
const OLD_RUSSIAN_URL = '/models/visitor-counter/old_russian_men.glb?v=stand-1';
const LOW_POLY_CARS_URL = '/models/common/low-poly_cars.glb?v=cars-1';
const CYBERPUNK_CAR_URL = '/models/common/cyberpunk_car.glb?v=cars-1';
const SCP_GUARD_URL = '/models/visitor-counter/scp_guard.glb?v=gate-1';
const WALKING_URL = '/models/visitor-counter/walking_2.glb?v=walk-1';
const STAIR_URL = '/models/visitor-counter/shrimple_stair.glb?v=gate-1';
const PORTAL_URL = '/models/visitor-counter/monumental_portal.glb?v=gate-1';
const MONUMENT_URL = '/models/visitor-counter/kyiv_motherland_monument_ukraine.glb?v=gate-1';

/** Send Visitor cycles these walking characters. */
export const VISITOR_MODELS = [
  {
    id: 'walking-2',
    label: 'Visitor',
    url: WALKING_URL,
  },
  {
    id: 'brandon',
    label: 'Brandon',
    url: '/models/visitor-counter/brandon_walking.glb?v=walk-restore-1',
  },
  {
    id: 'japanese-man',
    label: 'Japanese visitor',
    url: '/models/visitor-counter/walk-japanese-man.glb?v=walk-restore-1',
  },
  {
    id: 'nathan',
    label: 'Nathan',
    url: '/models/visitor-counter/nathan_walking_man.glb?v=walk-restore-1',
  },
] as const;

export type VisitorModelId = (typeof VISITOR_MODELS)[number]['id'];


/** Fitted museum depth along walk axis (local Z) after orienting the interior hall. */
const MUSEUM_DEPTH = 30;
/** Open main-gate / entrance plane facing the approach. */
export const GATE_Z = 5.4;
/** IR circuit sits on top of the monumental portal arch. */
const GATE_CIRCUIT_X = 0;
const GATE_CIRCUIT_Z = GATE_Z;
/** LCD on the right pillar of the main gate (museum entrance). */
const GATE_LCD_X = 1.85;
const GATE_LCD_Z = GATE_Z - 0.85;
/** Monumental portal — compact, a short step inside from the stairs. */
const PORTAL_HEIGHT = 2.85;
const PORTAL_WIDTH = 3.6;
/** Small gap from stair top, still at the museum entrance. */
const PORTAL_Z = GATE_Z - 0.9;
/** Sink pillars into the museum floor so bases aren’t hovering. */
const PORTAL_GROUND_SINK = 0.22;
/** Start well outside the monumental portal so visitors walk in through the arch. */
const PATH_START_Z = 12.5;
/** Enter past the gate / IR beam, then stop before interior statue pedestals. */
const PATH_END_Z = GATE_Z - 4.0;
const BEAM = { min: GATE_Z - 0.55, max: GATE_Z + 0.55 } as const;
const VISITOR_HEIGHT = 1.72;
/** Center entrance lane — clear of side pedestals and both guard aisles (±2.15). */
const PATH_X = 0;
/** Shared land height — visitor soles sit here. */
const LAND_Y = 0;
const SOLE_EPS = 0.015;
/** Walking visitors — slight lift above grass approach. */
const WALK_LIFT = 0.02;
/** Slight sink so interior floor blends with world ground. */
const MUSEUM_SINK = 0.08;

/** First-load view only — straight-on, a little back, zoom limits unchanged. */
const CAMERA_TARGET: [number, number, number] = [0, 3.2, GATE_Z - 1];
const CAMERA_POSITION: [number, number, number] = [0, 6.2, 36];

function MuseumCameraRig() {
  const controlsRef = useRef(null);
  const initialized = useRef(false);
  const { camera } = useThree();

  useLayoutEffect(() => {
    camera.position.set(...CAMERA_POSITION);
    camera.lookAt(...CAMERA_TARGET);
    camera.updateProjectionMatrix();
  }, [camera]);

  useFrame(() => {
    if (initialized.current) return;
    const controls = controlsRef.current as { target: THREE.Vector3; update: () => void } | null;
    if (!controls) return;
    controls.target.set(...CAMERA_TARGET);
    controls.update();
    initialized.current = true;
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan
      enableDamping
      dampingFactor={0.06}
      minDistance={8}
      maxDistance={48}
      minPolarAngle={0.25}
      maxPolarAngle={Math.PI / 2.05}
      target={CAMERA_TARGET}
      rotateSpeed={0.7}
    />
  );
}

/** Procedural grass albedo — mottled greens + short blade strokes (no external texture). */
function createGrassAlbedoTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const fallback = new THREE.CanvasTexture(canvas);
    return fallback;
  }

  // Deep base turf
  ctx.fillStyle = '#2f4a28';
  ctx.fillRect(0, 0, size, size);

  // Soft color patches (sun / shade / dry spots)
  for (let i = 0; i < 2200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 4 + Math.random() * 18;
    const tone = Math.random();
    const color =
      tone < 0.35
        ? 'rgba(62, 110, 48, 0.55)'
        : tone < 0.7
          ? 'rgba(40, 72, 34, 0.5)'
          : tone < 0.88
            ? 'rgba(88, 120, 52, 0.35)'
            : 'rgba(70, 92, 40, 0.4)';
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.6 + Math.random() * 0.5), Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Short blade strokes for grain
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const len = 2 + Math.random() * 5;
    const ang = -0.35 + Math.random() * 0.7;
    const bright = Math.random();
    ctx.strokeStyle =
      bright < 0.5 ? 'rgba(70, 120, 55, 0.35)' : bright < 0.85 ? 'rgba(30, 55, 28, 0.4)' : 'rgba(110, 145, 70, 0.28)';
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

/** Radial fade so the oval park blurs into the sky at the rim (not scene fog). */
function createParkEdgeAlphaMap() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  const cx = size / 2;
  const g = ctx.createRadialGradient(cx, cx, cx * 0.52, cx, cx, cx);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.45, '#ffffff');
  g.addColorStop(0.78, '#9a9a9a');
  g.addColorStop(1, '#000000');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.needsUpdate = true;
  return map;
}

/** Soft roughness variation so grass isn’t plastic-flat. */
function createGrassRoughnessTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  ctx.fillStyle = '#c8c8c8';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 1800; i++) {
    const g = 160 + Math.floor(Math.random() * 70);
    ctx.fillStyle = `rgb(${g},${g},${g})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 2 + Math.random() * 6, 2 + Math.random() * 6);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(28, 28);
  map.needsUpdate = true;
  return map;
}

function PlazaGround() {
  const grassMap = useMemo(() => createGrassAlbedoTexture(), []);
  const roughMap = useMemo(() => createGrassRoughnessTexture(), []);
  const edgeAlpha = useMemo(() => createParkEdgeAlphaMap(), []);

  useEffect(() => {
    return () => {
      grassMap.dispose();
      roughMap.dispose();
      edgeAlpha.dispose();
    };
  }, [grassMap, roughMap, edgeAlpha]);

  return (
    <group>
      {/* Oval lawn — same rounded park shape as auto-headlight (not a rectangle). */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, LAND_Y - 0.02, -15]}
        scale={[70, 90, 1]}
        receiveShadow
      >
        <circleGeometry args={[1, 80]} />
        <meshStandardMaterial
          map={grassMap}
          roughnessMap={roughMap}
          alphaMap={edgeAlpha}
          color="#9aab7a"
          roughness={0.92}
          metalness={0}
          transparent
          depthWrite={false}
        />
      </mesh>
      {/* Worn dirt approach path toward the museum gate */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, LAND_Y - 0.015, GATE_Z + 5.2]} receiveShadow>
        <planeGeometry args={[4.2, 14]} />
        <meshStandardMaterial color="#6b5a3e" roughness={0.98} metalness={0} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, LAND_Y - 0.014, GATE_Z + 5.2]} receiveShadow>
        <planeGeometry args={[3.2, 13]} />
        <meshStandardMaterial color="#7a6848" roughness={0.97} metalness={0} />
      </mesh>
    </group>
  );
}

/** Same tree/building sizes as auto-headlight; shifted in X so they clear the museum hall. */
const PARK_X_CLEAR = 8;

function shiftParkX(placements: readonly SceneryPlacement[]): SceneryPlacement[] {
  return placements.map((p) => {
    const x = p.position[0];
    const outward = x === 0 ? PARK_X_CLEAR : Math.sign(x) * PARK_X_CLEAR;
    return {
      ...p,
      position: [x + outward, LAND_Y, p.position[2]] as [number, number, number],
    };
  });
}

const MUSEUM_PARK_TREES = {
  stylized: shiftParkX(DEFAULT_ROADSIDE_TREES.stylized),
  monstera: shiftParkX(DEFAULT_ROADSIDE_TREES.monstera),
  mango: shiftParkX(DEFAULT_ROADSIDE_TREES.mango),
  animate: shiftParkX(DEFAULT_ROADSIDE_TREES.animate),
};

const MUSEUM_PARK_BUILDINGS = shiftParkX(DEFAULT_ROADSIDE_BUILDINGS);

function MuseumPlazaScenery() {
  return (
    <RoadsideScenery
      trees={MUSEUM_PARK_TREES}
      buildings={MUSEUM_PARK_BUILDINGS}
      buildingShadows
    />
  );
}

/**
 * Ground + scale a parked car. Cars are already Y-up (length along Z) —
 * do NOT apply character Z-up tipping (that stood them on the nose).
 */
function prepareParkedCar(source: THREE.Object3D, targetLength: number) {
  const root = source.clone(true);
  root.position.set(0, 0, 0);
  root.rotation.set(0, 0, 0);
  root.scale.set(1, 1, 1);
  root.updateMatrixWorld(true);

  let box = new THREE.Box3().setFromObject(root);
  let size = box.getSize(new THREE.Vector3());
  // Scale by horizontal length (max of X/Z), keep height proportional.
  const horiz = Math.max(size.x, size.z, 0.01);
  root.scale.setScalar(targetLength / horiz);
  root.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(root);
  // Plant wheels on local y=0 (parent sits on grass).
  root.position.y -= box.min.y;
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  });
  return root;
}

function MuseumSideCar({
  url,
  position,
  rotationY,
  size,
}: {
  url: string;
  position: [number, number, number];
  rotationY: number;
  size: number;
}) {
  const { scene } = useDiyGltf(url);
  const model = useMemo(() => prepareParkedCar(scene, size), [scene, size]);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={model} />
    </group>
  );
}

/** Parked cars on the left / right of the museum — clear of the wall. */
function MuseumSideCars() {
  return (
    <group>
      {/* Left (−X): low-poly cars */}
      <MuseumSideCar
        url={LOW_POLY_CARS_URL}
        position={[-12.5, LAND_Y, GATE_Z + 6.5]}
        rotationY={Math.PI / 2}
        size={5.5}
      />
      {/* Right (+X): cyberpunk car */}
      <MuseumSideCar
        url={CYBERPUNK_CAR_URL}
        position={[12.5, LAND_Y, GATE_Z + 6.8]}
        rotationY={-Math.PI / 2}
        size={4.2}
      />
    </group>
  );
}

/** Museum interior hall — entrance faces +Z approach, hall runs toward −Z. */
function MuseumBuilding() {
  const { scene } = useDiyGltf(MUSEUM_URL);
  const museum = useMemo(() => {
    const root = scene.clone(true);
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    root.scale.set(1, 1, 1);
    root.updateMatrixWorld(true);

    // Hall is long on −X; rotate so the short entrance end faces the +Z approach.
    root.rotation.y = -Math.PI / 2;
    root.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const scale = MUSEUM_DEPTH / Math.max(size.z, 0.01);
    root.scale.setScalar(scale);
    root.updateMatrixWorld(true);

    // Center on XZ, plant floor on land.
    let box2 = new THREE.Box3().setFromObject(root);
    const center = box2.getCenter(new THREE.Vector3());
    root.position.x -= center.x;
    root.position.z -= center.z;
    root.position.y -= box2.min.y - LAND_Y;
    root.updateMatrixWorld(true);

    // Align entrance (+Z front) to the gate plane, re-plant, slight sink.
    box2 = new THREE.Box3().setFromObject(root);
    root.position.z += GATE_Z - box2.max.z + 0.2;
    root.updateMatrixWorld(true);
    box2 = new THREE.Box3().setFromObject(root);
    root.position.y -= box2.min.y - LAND_Y;
    root.position.y -= MUSEUM_SINK;
    root.updateMatrixWorld(true);

    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = true;
    });
    return root;
  }, [scene]);

  return <primitive object={museum} />;
}

function useScaledGLTF(url: string, targetSize: number) {
  const { scene } = useDiyGltf(url);
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    clone.scale.setScalar(targetSize / Math.max(size.x, size.y, size.z, 0.01));
    const b2 = new THREE.Box3().setFromObject(clone);
    clone.position.x -= (b2.max.x + b2.min.x) / 2;
    clone.position.z -= (b2.max.z + b2.min.z) / 2;
    clone.position.y -= b2.min.y;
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
  sag = 0.06,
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
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p0, mid, p2]), 14, 0.008, 6, false);
  }, [from, to, sag]);

  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial color={color} roughness={0.45} metalness={0.2} />
    </mesh>
  );
}

/** SCP guard at a gate side (world ground). */
function GateCircuitGuard({
  position,
  rotationY = Math.PI * 1.05,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  const { scene, animations } = useDiyGltf(SCP_GUARD_URL);
  const modelRef = useRef<THREE.Group>(null);
  const prepared = useMemo(() => prepareVisitor(scene, 1.78), [scene]);
  const clips = useMemo(() => {
    const list = (animations ?? []).filter((c) => c.duration > 0.05);
    const preferred =
      list.find((c) => /relaxedidle/i.test(c.name)) ??
      list.find((c) => /paperidle/i.test(c.name)) ??
      list[0];
    if (!preferred) return [];
    return [toInPlaceClip(preferred, 'idle')];
  }, [animations]);
  const { actions } = useAnimations(clips, modelRef);

  useEffect(() => {
    const preferred = actions.idle ?? Object.values(actions)[0];
    if (!preferred) return;
    preferred.reset().fadeIn(0.15).play();
    preferred.setLoop(THREE.LoopRepeat, Infinity);
    return () => {
      preferred.fadeOut(0.1);
    };
  }, [actions]);

  useFrame(() => {
    const group = modelRef.current;
    if (!group) return;
    group.position.y = 0;
    group.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(prepared.root);
    group.position.y = position[1] + SOLE_EPS - box.min.y;
  });

  return (
    <group ref={modelRef} position={position} rotation={[0, rotationY, 0]}>
      <primitive object={prepared.root} />
    </group>
  );
}

function GateGuards() {
  return (
    <group>
      {/* Left guard stands clear of the IR circuit on the gate jamb. */}
      {/* Flank the monumental portal opening (clear of the walk lane). */}
      <GateCircuitGuard position={[-4.2, LAND_Y, GATE_Z + 1.1]} rotationY={Math.PI} />
      <GateCircuitGuard position={[4.2, LAND_Y, GATE_Z + 1.1]} rotationY={Math.PI} />
    </group>
  );
}

/** Arduino + IR + LED circuit — mounted on top of the monumental main gate. */
function GroundCircuit({ ledOn }: { ledOn: boolean }) {
  const arduino = useScaledGLTF('/models/common/arduino-uno.glb', 0.72);
  const ir = useScaledGLTF('/models/common/IR sensor.glb', 0.28);
  const led = useScaledGLTF('/models/common/led.glb', 0.2);
  const ledRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!ledRef.current) return;
    const t = clock.getElapsedTime();
    ledRef.current.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (!mat?.emissive) return;
      if (ledOn) {
        mat.emissive.set('#fbbf24');
        mat.emissiveIntensity = 2.0 + Math.sin(t * 8) * 0.5;
      } else {
        mat.emissive.set('#333');
        mat.emissiveIntensity = 0.12;
      }
    });
  });

  const padTop = 0.03;
  const topY = WALK_VISITOR_Y - PORTAL_GROUND_SINK + PORTAL_HEIGHT + 0.02;

  return (
    <group position={[GATE_CIRCUIT_X, topY, PORTAL_Z]}>
      <mesh position={[0, padTop / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.15, padTop, 0.58]} />
        <meshStandardMaterial color="#1e293b" metalness={0.45} roughness={0.4} />
      </mesh>

      <group position={[0, padTop, 0]}>
        <group position={[-0.12, 0, 0]}>
          <primitive object={arduino} />
        </group>
        <group position={[0.4, 0, 0.04]} rotation={[0, Math.PI, 0]}>
          <primitive object={ir} />
        </group>
        <group ref={ledRef} position={[0.32, 0, -0.14]}>
          <primitive object={led} />
        </group>
        <Wire from={[0.16, 0.05, 0.04]} to={[0.32, 0.05, 0.04]} color="#ef4444" sag={0.03} />
        <Wire from={[0.16, 0.05, 0.0]} to={[0.32, 0.05, 0.02]} color="#212121" sag={0.025} />
        <Wire from={[0.12, 0.05, -0.08]} to={[0.28, 0.05, -0.12]} color="#fbbf24" sag={0.03} />
        <Wire from={[0.12, 0.05, -0.12]} to={[0.28, 0.05, -0.16]} color="#64748b" sag={0.02} />
      </group>

      <Html position={[0, 0.38, 0]} center distanceFactor={12}>
        <div className="pointer-events-none rounded border border-slate-400/35 bg-slate-900/90 px-2 py-0.5 text-[9px] font-bold text-slate-100 whitespace-nowrap">
          IR Counter · Circuit
        </div>
      </Html>
    </group>
  );
}

/** People Entered LCD — right side of the main museum gate. */
function GateLcdMount({ line1, line2, ledOn }: { line1: string; line2: string; ledOn: boolean }) {
  const lcdY = WALK_VISITOR_Y + 2.35;
  return (
    <group position={[GATE_LCD_X, lcdY, GATE_LCD_Z]} rotation={[0, -0.15, 0]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.72, 0.36, 0.055]} />
        <meshStandardMaterial color="#0f172a" metalness={0.55} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0, 0.032]}>
        <boxGeometry args={[0.62, 0.26, 0.014]} />
        <meshStandardMaterial color="#042f2e" emissive="#0d9488" emissiveIntensity={0.55} />
      </mesh>
      <Html position={[0, 0, 0.04]} center distanceFactor={5.2} transform>
        <div
          className="pointer-events-none rounded border border-teal-500/30 bg-[#022c22]/95 px-2 py-1 font-mono text-teal-300"
          style={{ minWidth: 92 }}
        >
          <div className="text-[8px] uppercase tracking-wider text-teal-500/80">{line1}</div>
          <div className="text-lg font-black leading-none text-emerald-300">{line2}</div>
        </div>
      </Html>
      <mesh position={[0.28, 0.12, 0.04]}>
        <sphereGeometry args={[0.02, 10, 10]} />
        <meshStandardMaterial
          color={ledOn ? '#fbbf24' : '#334155'}
          emissive={ledOn ? '#fbbf24' : '#111'}
          emissiveIntensity={ledOn ? 2.2 : 0.08}
        />
      </mesh>
    </group>
  );
}

function prepareVisitor(source: THREE.Object3D, height = VISITOR_HEIGHT) {
  const root = skeletonClone(source);
  root.position.set(0, 0, 0);
  root.rotation.set(0, 0, 0);
  root.scale.set(1, 1, 1);
  root.updateMatrixWorld(true);

  // Some Sketchfab exports are Z-up — tip upright if height is along Z.
  let box = new THREE.Box3().setFromObject(root);
  let size = box.getSize(new THREE.Vector3());
  if (size.z > size.y * 1.35) {
    root.rotation.x = -Math.PI / 2;
    root.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(root);
    size = box.getSize(new THREE.Vector3());
  }

  root.scale.setScalar(height / Math.max(size.y, 0.01));
  root.updateMatrixWorld(true);

  // Plant soles at local y=0 (parent will sit on ground).
  const box2 = new THREE.Box3().setFromObject(root);
  root.position.y -= box2.min.y;

  let leftToe: THREE.Object3D | null = null;
  let rightToe: THREE.Object3D | null = null;
  let leftFoot: THREE.Object3D | null = null;
  let rightFoot: THREE.Object3D | null = null;

  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        const mat = m as THREE.MeshStandardMaterial;
        if (mat && 'opacity' in mat) {
          mat.transparent = false;
          mat.opacity = 1;
          mat.depthWrite = true;
          mat.side = THREE.FrontSide;
        }
      });
    }
    const n = child.name;
    if (!leftToe && /LeftToe|mixamorigLeftToe|l_toe|Left_Toe/i.test(n)) leftToe = child;
    if (!rightToe && /RightToe|mixamorigRightToe|r_toe|Right_Toe/i.test(n)) rightToe = child;
    if (!leftFoot && /LeftFoot|mixamorigLeftFoot|l_foot|Left_Foot|LeftAnkle/i.test(n) && !/Toe/i.test(n))
      leftFoot = child;
    if (!rightFoot && /RightFoot|mixamorigRightFoot|r_foot|Right_Foot|RightAnkle/i.test(n) && !/Toe/i.test(n))
      rightFoot = child;
  });

  return {
    root,
    leftToe: leftToe ?? leftFoot,
    rightToe: rightToe ?? rightFoot,
  };
}

/** Standing NPCs plant on the sunk museum lawn (not floating in air). */
const MUSEUM_NPC_Y = LAND_Y - MUSEUM_SINK + 1.15;
/** Guard patrol height on the checkered floor. */
const WALK_FLOOR_Y = MUSEUM_NPC_Y;
/** Walking visitor GLBs — same museum floor as standing NPCs. */
const WALK_VISITOR_Y = MUSEUM_NPC_Y;
/**
 * Gate stairs (shrimple_stair.glb) — visitors climb smoothly onto the museum floor.
 */
/** Slightly smaller stair run so the monumental gate reads as the main entrance. */
const STAIR_BOTTOM_Z = GATE_Z + 2.15;
const STAIR_TOP_Z = GATE_Z + 0.18;
const STAIR_WIDTH = 2.55;
const STAIR_RISE = (WALK_VISITOR_Y - (LAND_Y + WALK_LIFT)) * 0.92;
/** Exactly 4 treads from grass up to museum floor, then flat. */
const STAIR_STEP_COUNT = 4;
/** Start first step a little before the stair mesh so feet don’t clip. */
const STAIR_LIFT_START_Z = STAIR_BOTTOM_Z + 0.55;
/** Clearance above each tread / museum floor. */
const STAIR_SOLE_CLEARANCE = 0.22;

function onStairsAt(z: number) {
  return z < STAIR_LIFT_START_Z && z > STAIR_TOP_Z;
}

/**
 * 4 stair steps, then museum ground:
 * - outside: grass
 * - on stairs: discrete tread heights (1→4) + clearance
 * - past top: flat museum floor (no hover)
 */
function groundYAt(z: number) {
  const outsideY = LAND_Y + WALK_LIFT;
  // Museum floor — plant flush (standing NPCs use the same Y).
  const museumY = WALK_VISITOR_Y;

  // Past the stairs — museum ground only (no stair clearance hover).
  if (z <= STAIR_TOP_Z) return museumY;
  // Before the stairs — grass.
  if (z >= STAIR_LIFT_START_Z) return outsideY;

  const span = Math.max(STAIR_LIFT_START_Z - STAIR_TOP_Z, 0.01);
  const along = THREE.MathUtils.clamp((STAIR_LIFT_START_Z - z) / span, 0, 0.9999);
  // Bias slightly ahead so the lead foot is already on the next tread.
  const tread = Math.min(
    STAIR_STEP_COUNT - 1,
    Math.floor(along * STAIR_STEP_COUNT + 0.2),
  );
  // Steps 1..4 from grass up toward museum floor.
  const stepT = (tread + 1) / STAIR_STEP_COUNT;
  // Clearance only while still on stair treads; last step lands on museumY.
  if (tread >= STAIR_STEP_COUNT - 1) return museumY;
  return outsideY + stepT * (museumY - outsideY) + STAIR_SOLE_CLEARANCE;
}

/** Tall enough to read clearly beside the main gate. */
const MONUMENT_HEIGHT = 5.4;
/** Sink monument base into the checkered floor so it doesn’t hover. */
const MONUMENT_GROUND_SINK = 0.18;

/**
 * Motherland monument inside the museum hall.
 * Front faces the camera / entrance (+Z); planted on museum checkered floor.
 */
function GateSideMonument({
  x,
  z,
  rotationY,
}: {
  x: number;
  z: number;
  rotationY: number;
}) {
  const { scene } = useDiyGltf(MONUMENT_URL);
  const groupRef = useRef<THREE.Group>(null);
  const model = useMemo(() => {
    const root = scene.clone(true);
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    root.scale.set(1, 1, 1);
    root.updateMatrixWorld(true);

    // Do not Z-up tip — this statue is already Y-up; tipping floats the base.
    let box = new THREE.Box3().setFromObject(root);
    let size = box.getSize(new THREE.Vector3());

    root.scale.setScalar(MONUMENT_HEIGHT / Math.max(size.y, 0.01));
    root.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(root);
    root.position.x -= (box.max.x + box.min.x) / 2;
    root.position.z -= (box.max.z + box.min.z) / 2;
    root.position.y -= box.min.y;
    root.updateMatrixWorld(true);

    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
    });
    return root;
  }, [scene]);

  useFrame(() => {
    const group = groupRef.current;
    if (!group) return;
    group.position.set(x, 0, z);
    group.rotation.y = rotationY;
    group.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(group);
    if (!Number.isFinite(box.min.y)) {
      group.position.y = WALK_VISITOR_Y - MONUMENT_GROUND_SINK;
      return;
    }
    group.position.y = WALK_VISITOR_Y - MONUMENT_GROUND_SINK - box.min.y;
  });

  return (
    <group ref={groupRef} position={[x, WALK_VISITOR_Y - MONUMENT_GROUND_SINK, z]} rotation={[0, rotationY, 0]}>
      <primitive object={model} />
    </group>
  );
}

/** Left + right monuments inside the museum, facing the camera / main entrance. */
function MuseumGateMonuments() {
  return (
    <group>
      {/* Inside hall, clear of the walk lane — face +Z toward camera / gate */}
      <GateSideMonument x={-4.6} z={GATE_Z - 3.2} rotationY={0} />
      <GateSideMonument x={4.6} z={GATE_Z - 3.2} rotationY={0} />
    </group>
  );
}

/**
 * Monumental portal at the museum main gate.
 * Shrinked arch; pillars planted on museum checkered floor (not floating over grass).
 */
function MuseumMainPortal() {
  const { scene } = useDiyGltf(PORTAL_URL);
  const groupRef = useRef<THREE.Group>(null);
  const portal = useMemo(() => {
    const root = scene.clone(true);
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    root.scale.set(1, 1, 1);
    root.updateMatrixWorld(true);

    // Opening was sideways (along X) — yaw 90° so visitors walk through along −Z.
    root.rotation.y = Math.PI / 2;
    root.updateMatrixWorld(true);

    let box = new THREE.Box3().setFromObject(root);
    let size = box.getSize(new THREE.Vector3());

    // After yaw: X = arch width, Z = arch thickness, Y = height.
    root.scale.set(
      PORTAL_WIDTH / Math.max(size.x, 0.01),
      PORTAL_HEIGHT / Math.max(size.y, 0.01),
      Math.min(1.15 / Math.max(size.z, 0.01), PORTAL_WIDTH / Math.max(size.x, 0.01)),
    );
    root.updateMatrixWorld(true);

    // Center XZ locally; soles at local y=0 — parent group plants on museum floor.
    box = new THREE.Box3().setFromObject(root);
    root.position.x -= (box.max.x + box.min.x) / 2;
    root.position.z -= (box.max.z + box.min.z) / 2;
    root.position.y -= box.min.y;
    root.updateMatrixWorld(true);

    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      // Slightly darker gate (keep maps; dim base color only).
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const next = mats.map((m) => {
        const mat = (m as THREE.Material).clone() as THREE.MeshStandardMaterial;
        if (mat.color) mat.color.multiplyScalar(0.68);
        if ('roughness' in mat) mat.roughness = Math.min(1, (mat.roughness ?? 0.75) + 0.06);
        mat.needsUpdate = true;
        return mat;
      });
      mesh.material = next.length === 1 ? next[0]! : next;
    });
    return root;
  }, [scene]);

  // Absolute plant every frame — bases flush with museum floor (extra sink kills hover).
  useFrame(() => {
    const group = groupRef.current;
    if (!group) return;
    group.position.x = PATH_X;
    group.position.z = PORTAL_Z;
    group.position.y = 0;
    group.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(portal);
    if (!Number.isFinite(box.min.y)) {
      group.position.y = WALK_VISITOR_Y - PORTAL_GROUND_SINK;
      return;
    }
    // World sole = group.y + localMin; set equal to floor − sink.
    group.position.y = WALK_VISITOR_Y - PORTAL_GROUND_SINK - box.min.y;
  });

  return (
    <group ref={groupRef} position={[PATH_X, WALK_VISITOR_Y - PORTAL_GROUND_SINK, PORTAL_Z]}>
      <primitive object={portal} />
    </group>
  );
}

/** Main-gate stairs — fitted so top landing meets the museum checkered floor. */
function GateStairs() {
  const { scene } = useDiyGltf(STAIR_URL);
  const stairs = useMemo(() => {
    const root = scene.clone(true);
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    root.scale.set(1, 1, 1);
    root.updateMatrixWorld(true);

    let box = new THREE.Box3().setFromObject(root);
    let size = box.getSize(new THREE.Vector3());

    // Fit rise → museum floor, depth → stair zone, width → gate opening.
    const targetDepth = Math.max(STAIR_BOTTOM_Z - STAIR_TOP_Z, 0.5);
    root.scale.set(
      STAIR_WIDTH / Math.max(size.x, 0.01),
      STAIR_RISE / Math.max(size.y, 0.01),
      targetDepth / Math.max(size.z, 0.01),
    );
    root.updateMatrixWorld(true);

    box = new THREE.Box3().setFromObject(root);
    const center = box.getCenter(new THREE.Vector3());
    root.position.x = -center.x + PATH_X;
    root.position.y = LAND_Y + WALK_LIFT - box.min.y;
    root.position.z = (STAIR_BOTTOM_Z + STAIR_TOP_Z) / 2 - center.z;
    root.updateMatrixWorld(true);

    // Face climb toward the museum (−Z). If the mesh already climbs −Z, this is a no-op visually.
    root.rotation.y = Math.PI;
    root.updateMatrixWorld(true);

    // Re-center XZ and plant after yaw; snap top to museum floor height.
    box = new THREE.Box3().setFromObject(root);
    root.position.x += PATH_X - (box.max.x + box.min.x) / 2;
    root.position.z += (STAIR_BOTTOM_Z + STAIR_TOP_Z) / 2 - (box.max.z + box.min.z) / 2;
    root.position.y += LAND_Y + WALK_LIFT - box.min.y;
    root.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(root);
    root.position.y += WALK_VISITOR_Y - box.max.y;
    root.updateMatrixWorld(true);

    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      // Slightly darker stairs (keep material maps; just dim the base color).
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const next = mats.map((m) => {
        const mat = (m as THREE.Material).clone() as THREE.MeshStandardMaterial;
        if (mat.color) mat.color.multiplyScalar(0.72);
        if ('roughness' in mat) mat.roughness = Math.min(1, (mat.roughness ?? 0.8) + 0.08);
        mat.needsUpdate = true;
        return mat;
      });
      mesh.material = next.length === 1 ? next[0]! : next;
    });
    return root;
  }, [scene]);

  return <primitive object={stairs} />;
}

/**
 * 2× each of girl, idle-phone, and cyberpunk — scattered irregular spots inside the museum
 * (not lined up). Y is planted on museum ground in the NPC components.
 */
/** Outside plaza — soles on grass (same as walk approach), not floating. */
const OUTSIDE_NPC_Y = LAND_Y + WALK_LIFT;

/**
 * Standing crowd — irregular spots clear of:
 * - guard patrol aisles (x ≈ ±2.15)
 * - center visitor path (x ≈ 0)
 * - museum exhibits / statue pedestals (keep |x| away from hall center)
 * Inside: museum hall. Outside: plaza approach in front of the gate.
 */
const MUSEUM_STANDING_SPOTS: ReadonlyArray<{
  id: string;
  url: string;
  kind: 'static' | 'idle';
  zone: 'inside' | 'outside';
  x: number;
  z: number;
  rotationY: number;
  height: number;
}> = [
  // Inside museum
  { id: 'girl-a', url: GIRL_URL, kind: 'static', zone: 'inside', x: -3.95, z: GATE_Z - 5.4, rotationY: 0.55, height: 1.65 },
  { id: 'girl-b', url: GIRL_URL, kind: 'static', zone: 'inside', x: 3.85, z: GATE_Z - 13.6, rotationY: -2.2, height: 1.65 },
  { id: 'idle-a', url: IDLE_PHONE_URL, kind: 'idle', zone: 'inside', x: 3.95, z: GATE_Z - 6.8, rotationY: 2.35, height: 1.68 },
  { id: 'idle-b', url: IDLE_PHONE_URL, kind: 'idle', zone: 'inside', x: -3.95, z: GATE_Z - 15.8, rotationY: 0.85, height: 1.68 },
  { id: 'cyber-a', url: CYBERPUNK_URL, kind: 'static', zone: 'inside', x: 3.75, z: GATE_Z - 10.2, rotationY: -1.1, height: 1.7 },
  { id: 'cyber-b', url: CYBERPUNK_URL, kind: 'static', zone: 'inside', x: -3.95, z: GATE_Z - 11.5, rotationY: 1.25, height: 1.7 },
  // Outside plaza — face the museum entrance (−Z), modest gaps between people
  { id: 'russian-out-a', url: OLD_RUSSIAN_URL, kind: 'static', zone: 'outside', x: -5.4, z: GATE_Z + 7.2, rotationY: Math.PI, height: 1.72 },
  { id: 'russian-out-b', url: OLD_RUSSIAN_URL, kind: 'static', zone: 'outside', x: 5.6, z: GATE_Z + 8.0, rotationY: Math.PI, height: 1.72 },
  { id: 'girl-out-a', url: GIRL_URL, kind: 'static', zone: 'outside', x: -6.8, z: GATE_Z + 9.6, rotationY: Math.PI, height: 1.65 },
  { id: 'idle-out-a', url: IDLE_PHONE_URL, kind: 'idle', zone: 'outside', x: 7.0, z: GATE_Z + 9.2, rotationY: Math.PI, height: 1.68 },
  { id: 'cyber-out-a', url: CYBERPUNK_URL, kind: 'static', zone: 'outside', x: -4.2, z: GATE_Z + 10.8, rotationY: Math.PI, height: 1.7 },
];

function npcFloorY(zone: 'inside' | 'outside') {
  return zone === 'outside' ? OUTSIDE_NPC_Y : MUSEUM_NPC_Y;
}

/** Plant soles exactly on floor height (absolute — no float / no accumulate). */
function plantOnNpcGround(
  group: THREE.Group,
  subject: THREE.Object3D,
  floorY: number,
) {
  // Reset local Y, then lift so the subject's world sole sits on floorY.
  group.position.y = 0;
  subject.updateWorldMatrix(true, true);
  group.updateWorldMatrix(true, true);
  const box = new THREE.Box3().setFromObject(subject);
  if (!Number.isFinite(box.min.y)) {
    group.position.y = floorY;
    return;
  }
  group.position.y = floorY + SOLE_EPS - box.min.y;
}

/** Static standing NPC (girl / cyberpunk / old russian — no skeleton animation). */
function StandingStaticNpc({
  url,
  x,
  z,
  rotationY,
  height,
  zone,
}: {
  url: string;
  x: number;
  z: number;
  rotationY: number;
  height: number;
  zone: 'inside' | 'outside';
}) {
  const { scene } = useDiyGltf(url);
  const model = useMemo(() => prepareVisitor(scene, height).root, [scene, height]);
  const groupRef = useRef<THREE.Group>(null);
  const floorY = npcFloorY(zone);

  useFrame(() => {
    const group = groupRef.current;
    if (!group) return;
    plantOnNpcGround(group, model, floorY);
  });

  return (
    <group ref={groupRef} position={[x, floorY, z]} rotation={[0, rotationY, 0]}>
      <primitive object={model} />
    </group>
  );
}

/** Idle phone-talk NPC (skinned + loop anim). */
function StandingIdleNpc({
  url,
  x,
  z,
  rotationY,
  height,
  zone,
}: {
  url: string;
  x: number;
  z: number;
  rotationY: number;
  height: number;
  zone: 'inside' | 'outside';
}) {
  const { scene, animations } = useDiyGltf(url);
  const modelRef = useRef<THREE.Group>(null);
  const prepared = useMemo(() => prepareVisitor(scene, height), [scene, height]);
  const floorY = npcFloorY(zone);
  const clips = useMemo(
    () =>
      (animations ?? [])
        .filter((c) => c.duration > 0.05)
        .map((clip, i) => toInPlaceClip(clip, i === 0 ? 'idle' : `idle_${i}`)),
    [animations],
  );
  const { actions } = useAnimations(clips, modelRef);

  useEffect(() => {
    const preferred = actions.idle ?? Object.values(actions)[0];
    if (!preferred) return;
    preferred.reset().fadeIn(0.15).play();
    preferred.setLoop(THREE.LoopRepeat, Infinity);
    return () => {
      preferred.fadeOut(0.1);
    };
  }, [actions]);

  useFrame(() => {
    const group = modelRef.current;
    if (!group) return;
    plantOnNpcGround(group, prepared.root, floorY);
  });

  return (
    <group ref={modelRef} position={[x, floorY, z]} rotation={[0, rotationY, 0]}>
      <primitive object={prepared.root} />
    </group>
  );
}

function MuseumStandingCrowd() {
  return (
    <group>
      {MUSEUM_STANDING_SPOTS.map((spot) =>
        spot.kind === 'idle' ? (
          <StandingIdleNpc
            key={spot.id}
            url={spot.url}
            x={spot.x}
            z={spot.z}
            rotationY={spot.rotationY}
            height={spot.height}
            zone={spot.zone}
          />
        ) : (
          <StandingStaticNpc
            key={spot.id}
            url={spot.url}
            x={spot.x}
            z={spot.z}
            rotationY={spot.rotationY}
            height={spot.height}
            zone={spot.zone}
          />
        ),
      )}
    </group>
  );
}

/**
 * Two motion-detection FBX guards — right + left aisles.
 * Each walks into the hall, turns around, and walks back.
 */
function MuseumPatrolGuards() {
  return (
    <Suspense fallback={null}>
      <GuardWalker
        walking
        loop
        floorY={WALK_FLOOR_Y}
        centerX={2.15}
        startZ={GATE_Z - 2.5}
        endZ={GATE_Z - 12.0}
        timeScale={0.9}
      />
      <GuardWalker
        walking
        loop
        floorY={WALK_FLOOR_Y}
        centerX={-2.15}
        startZ={GATE_Z - 3.2}
        endZ={GATE_Z - 12.8}
        timeScale={0.88}
      />
    </Suspense>
  );
}

/** Keep Mixamo walk in place — parent drives the only path translation. */
function toInPlaceClip(clip: THREE.AnimationClip, name: string) {
  return new THREE.AnimationClip(
    name,
    clip.duration,
    clip.tracks
      .filter((t) => {
        if (!/\.position$/i.test(t.name)) return true;
        // Drop root locomotion on every common Mixamo / Sketchfab hip name.
        return !/(^|\.|:|_)(hips|hip|root|armature|pelvis|mixamorigHips)(\.|$)/i.test(t.name);
      })
      .map((t) => t.clone()),
  );
}

function findVisitorHips(root: THREE.Object3D | null): THREE.Object3D | null {
  if (!root) return null;
  let hips: THREE.Object3D | null = null;
  root.traverse((obj) => {
    if (hips) return;
    if (/mixamorighips|hips|pelvis/i.test(obj.name)) hips = obj;
  });
  return hips;
}

interface VisitorCharacterProps {
  modelUrl: string;
  walking: boolean;
}

function VisitorCharacter({ modelUrl, walking }: VisitorCharacterProps) {
  const modelRef = useRef<THREE.Group>(null);
  const leftToeRef = useRef<THREE.Object3D | null>(null);
  const rightToeRef = useRef<THREE.Object3D | null>(null);
  const hipsRef = useRef<THREE.Object3D | null>(null);
  const scratch = useRef(new THREE.Vector3());
  const walkStartedRef = useRef(false);
  const { scene, animations } = useDiyGltf(modelUrl);
  const model = useMemo(() => {
    const prepared = prepareVisitor(scene);
    leftToeRef.current = prepared.leftToe;
    rightToeRef.current = prepared.rightToe;
    hipsRef.current = findVisitorHips(prepared.root);
    return prepared.root;
  }, [scene]);

  // Exactly one in-place walk clip — never register multiple clips (that double-played).
  const clips = useMemo(() => {
    const list = (animations ?? []).filter((c) => c.duration > 0.05);
    const walk =
      list.find((c) => /walk/i.test(c.name) && !/run|idle/i.test(c.name)) ??
      list.find((c) => /mixamo/i.test(c.name)) ??
      list[0];
    if (!walk) return [];
    return [toInPlaceClip(walk, 'walk')];
  }, [animations]);

  const { actions, mixer } = useAnimations(clips, modelRef);

  useEffect(() => {
    if (!walking) {
      walkStartedRef.current = false;
      mixer?.stopAllAction();
      Object.values(actions).forEach((a) => a?.stop());
      return;
    }

    const preferred = actions.walk;
    if (!preferred) return;

    // Hard stop every other action so only one walk cycle runs.
    mixer?.stopAllAction();
    Object.values(actions).forEach((a) => {
      if (a && a !== preferred) a.stop();
    });

    if (walkStartedRef.current) {
      if (!preferred.isRunning()) preferred.play();
      return;
    }

    walkStartedRef.current = true;
    preferred.reset();
    preferred.setLoop(THREE.LoopRepeat, Infinity);
    preferred.clampWhenFinished = false;
    preferred.enabled = true;
    preferred.setEffectiveWeight(1);
    preferred.timeScale = 1;
    preferred.fadeIn(0.08).play();
  }, [actions, mixer, walking]);

  useFrame(() => {
    const group = modelRef.current;
    const parent = group?.parent;
    if (!group || !parent) return;
    model.position.x = 0;
    model.position.z = 0;

    // Slow the walk clip a bit while climbing the stairs.
    const walkAction = actions.walk;
    if (walkAction) {
      walkAction.timeScale = onStairsAt(parent.position.z) ? 0.72 : 1;
    }

    // Kill residual hip XZ root motion every frame (prevents “walking twice”).
    if (!hipsRef.current) hipsRef.current = findVisitorHips(model);
    if (hipsRef.current) {
      hipsRef.current.position.x = 0;
      hipsRef.current.position.z = 0;
    }

    // Parent-local sole plant — walk bob only; never pull soles below parent floor.
    group.position.y = 0;
    group.updateWorldMatrix(true, true);

    let minLocalY = Infinity;
    for (const toe of [leftToeRef.current, rightToeRef.current]) {
      if (!toe) continue;
      toe.getWorldPosition(scratch.current);
      parent.worldToLocal(scratch.current);
      if (scratch.current.y < minLocalY) minLocalY = scratch.current.y;
    }
    if (!Number.isFinite(minLocalY)) {
      minLocalY = 0;
    }

    // Extra lift on stairs so walk-bob toes don’t sink into the mesh.
    const maxLift = onStairsAt(parent.position.z) ? 0.22 : 0.08;
    group.position.y = THREE.MathUtils.clamp(SOLE_EPS - minLocalY, 0, maxLift);
  });

  return (
    <group ref={modelRef}>
      <primitive object={model} />
    </group>
  );
}

interface VisitorWalkerProps {
  walking: boolean;
  visitorIndex: number;
  onBeamState: (blocked: boolean) => void;
  onWalkComplete: () => void;
}

function VisitorWalker({ walking, visitorIndex, onBeamState, onWalkComplete }: VisitorWalkerProps) {
  const ref = useRef<THREE.Group>(null);
  const distAlong = useRef(0);
  const lastBlocked = useRef(false);
  const completed = useRef(false);
  const smoothedY = useRef(LAND_Y + WALK_LIFT);
  const onCompleteRef = useRef(onWalkComplete);
  const onBeamRef = useRef(onBeamState);
  onCompleteRef.current = onWalkComplete;
  onBeamRef.current = onBeamState;
  const model = VISITOR_MODELS[visitorIndex % VISITOR_MODELS.length]!;
  const pathLen = Math.max(PATH_START_Z - PATH_END_Z, 0.01);

  useFrame((_, delta) => {
    if (!ref.current) return;

    if (!walking) {
      ref.current.visible = false;
      distAlong.current = 0;
      lastBlocked.current = false;
      completed.current = false;
      smoothedY.current = LAND_Y + WALK_LIFT;
      return;
    }

    if (distAlong.current <= 0 && !completed.current) {
      smoothedY.current = groundYAt(PATH_START_Z);
    }

    const zProbe = PATH_START_Z - distAlong.current;
    // Slower forward speed on the stairs so the climb reads clearly.
    const speed = onStairsAt(zProbe) ? 0.7 : 1.35;
    distAlong.current = Math.min(pathLen, distAlong.current + speed * Math.min(delta, 0.05));
    const progress = distAlong.current / pathLen;
    const z = PATH_START_Z - distAlong.current;

    // Follow tread heights — snappier on stairs so 4 steps read clearly.
    const targetY = groundYAt(z);
    const blendRate = onStairsAt(z) ? 18 : 12;
    const blend = 1 - Math.exp(-blendRate * Math.min(delta, 0.05));
    smoothedY.current = THREE.MathUtils.lerp(smoothedY.current, targetY, blend);
    // Never settle below the stair surface target (prevents feet sinking while damping).
    const y = Math.max(smoothedY.current, targetY);
    ref.current.position.set(PATH_X, y, z);
    ref.current.rotation.set(0, Math.PI, 0);
    ref.current.visible = true;

    const blocked = z < BEAM.max && z > BEAM.min;
    if (blocked !== lastBlocked.current) {
      lastBlocked.current = blocked;
      onBeamRef.current(blocked);
    }

    if (progress >= 1 && !completed.current) {
      completed.current = true;
      ref.current.visible = false;
      onCompleteRef.current();
    }
  });

  return (
    <group ref={ref} visible={false} position={[PATH_X, LAND_Y, PATH_START_Z]}>
      <Suspense fallback={null}>
        <VisitorCharacter modelUrl={model.url} walking={walking} />
      </Suspense>
    </group>
  );
}

export interface MuseumEntranceViewer3DProps {
  lcdLine1: string;
  lcdLine2: string;
  ledOn: boolean;
  visitorWalking: boolean;
  /** Which visitor GLB to spawn (cycles on each Send Visitor). */
  visitorIndex?: number;
  onBeamState: (blocked: boolean) => void;
  onWalkComplete: () => void;
}

export function MuseumEntranceViewer3D({
  lcdLine1,
  lcdLine2,
  ledOn,
  visitorWalking,
  visitorIndex = 0,
  onBeamState,
  onWalkComplete,
}: MuseumEntranceViewer3DProps) {
  const { sceneReady, firstWaveReady, markSceneReady, markFirstWaveReady, coverVisible } =
    useSimulationSceneGate();

  useSimulationAssetWaves(
    warmupVisitorSimulationAssets,
    preloadVisitorRestAssets,
    firstWaveReady,
    releaseVisitorRestAssets,
  );

  return (
    <div className="relative h-full w-full min-h-[280px] overflow-hidden bg-[#87ceeb]">
      <DiyModelsLoadingCover visible={coverVisible} />
      <DiyCanvas
        style={{ width: '100%', height: '100%' }}
        camera={{ position: CAMERA_POSITION, fov: 52, near: 0.1, far: 280 }}
        shadows
        dpr={[1, 1.75]}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.2 }}
      >
      <color attach="background" args={['#87ceeb']} />
      <hemisphereLight args={['#fff8e1', '#3d5c3d', 0.55]} />
      <ambientLight intensity={0.7} color="#fff8e1" />
      <directionalLight
        position={[15, 25, 8]}
        intensity={1.25}
        color="#fffde7"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0002}
        shadow-camera-far={140}
        shadow-camera-left={-55}
        shadow-camera-right={55}
        shadow-camera-top={55}
        shadow-camera-bottom={-55}
      />
      <directionalLight position={[-8, 12, 6]} intensity={1.25} color="#fff4e0" />
      <directionalLight position={[0, 14, -6]} intensity={1.55} color="#eef4ff" />
      {/* Gallery fill lights — keep the museum hall bright and readable */}
      <pointLight position={[0, 5.8, GATE_Z - 3]} intensity={42} distance={32} decay={2} color="#fffaf2" />
      <pointLight position={[-3.2, 5.2, GATE_Z - 8]} intensity={34} distance={28} decay={2} color="#ffffff" />
      <pointLight position={[3.2, 5.2, GATE_Z - 8]} intensity={34} distance={28} decay={2} color="#ffffff" />
      <pointLight position={[0, 5.2, GATE_Z - 14]} intensity={40} distance={34} decay={2} color="#fff6e8" />
      <pointLight position={[0, 4.8, GATE_Z - 22]} intensity={36} distance={32} decay={2} color="#eef2ff" />
      <spotLight
        position={[0, 9, GATE_Z + 2]}
        angle={0.55}
        penumbra={0.45}
        intensity={28}
        distance={40}
        color="#fff8ef"
        castShadow={false}
      >
        <object3D attach="target" position={[0, 1.5, GATE_Z - 6]} />
      </spotLight>

      <Suspense fallback={null}>
        <PlazaGround />
        <MuseumBuilding />
        <MuseumMainPortal />
        <GateStairs />
        <SceneReadySignal onReady={markSceneReady} />
        <SceneReadySignal onReady={markFirstWaveReady} />
      </Suspense>
      {sceneReady && (
        <Suspense fallback={null}>
          <MuseumPlazaScenery />
          <MuseumSideCars />
          <MuseumGateMonuments />
          <MuseumStandingCrowd />
          <MuseumPatrolGuards />
          <GroundCircuit ledOn={ledOn} />
          <GateGuards />
          <GateLcdMount line1={lcdLine1} line2={lcdLine2} ledOn={ledOn} />
          <DiyContactShadows position={[0, LAND_Y + 0.01, -8]} opacity={0.22} scale={70} blur={2.4} />
        </Suspense>
      )}
      {sceneReady && visitorWalking ? (
        <VisitorWalker
          key={`${visitorIndex}-${visitorWalking}`}
          walking
          visitorIndex={visitorIndex}
          onBeamState={onBeamState}
          onWalkComplete={onWalkComplete}
        />
      ) : null}

      <MuseumCameraRig />
      </DiyCanvas>
    </div>
  );
}
