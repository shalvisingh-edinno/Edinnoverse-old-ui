'use client';

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Line, OrbitControls, Stars, useAnimations } from '@react-three/drei';
import * as THREE from 'three';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { ClientCanvas } from '@/components/three/ClientCanvas';
import { DiyModelsLoadingCover } from '@/features/diy/shared/DiyModelsLoadingCover';
import type { AssemblyLayoutSnapshot } from '@/features/diy/shared/assembly/assemblySnapshot';
import {
  SceneReadySignal,
  useSimulationSceneGate,
} from '@/features/diy/shared/simulation/useSimulationSceneGate';
import { useSimulationAssetWaves } from '@/features/diy/shared/simulation/useSimulationAssetWaves';
import { OBSTACLE_ROVER_CIRCUIT_LAYOUT } from '../circuitLayout';
import {
  preloadObstacleRestAssets,
  releaseObstacleRestAssets,
  warmupObstacleSimulationAssets,
} from './preloadObstacleSimulationAssets';
import type { MarsObstacle, ObstacleType, RoverState } from './useMarsRoverSim';
import { obstacleHalfExtents, ROVER_RADIUS, MOON_PLAY_RADIUS } from './useMarsRoverSim';
import { useDiyGltf } from '@/features/diy/shared/models';

const UNIT_TO_CM = 10;
const MAX_RANGE_CM = 300;
const SURFACE_Y = 0;

const MODELS = {
  moon: '/models/obstacle-alert-system/moon-giordano-bruno-crater.glb',
  rover: '/models/obstacle-alert-system/curiosity_rover_clean.glb',
  rock: '/models/obstacle-alert-system/rock_10.glb',
  boulder: '/models/obstacle-alert-system/boulder.glb',
  debris: '/models/obstacle-alert-system/debris-rocks.glb',
  astronaut: '/models/obstacle-alert-system/animated_floating_astronaut_in_space_suit_loop.glb?v=fixed-2026-08-06b',
} as const;

const OBSTACLE_URL: Record<ObstacleType, string> = {
  rock: MODELS.rock,
  boulder: MODELS.boulder,
  debris: MODELS.debris,
  astronaut: MODELS.astronaut,
};

const OBSTACLE_SIZE: Record<ObstacleType, number> = {
  rock: 2.4,
  boulder: 3.6,
  debris: 2.9,
  astronaut: 2.15,
};

/** Single large moon crater surface. */
const MOON_SIZE = 90;

/** Meshes used to plant the rover on crater height. */
const moonHitMeshes: THREE.Object3D[] = [];
const moonRaycaster = new THREE.Raycaster();
const moonRayOrigin = new THREE.Vector3();
const moonRayDir = new THREE.Vector3(0, -1, 0);

function sampleMoonHeight(x: number, z: number, fallback = SURFACE_Y): number {
  if (moonHitMeshes.length === 0) return fallback;
  moonRayOrigin.set(x, 120, z);
  moonRaycaster.set(moonRayOrigin, moonRayDir);
  moonRaycaster.far = 200;
  const hits = moonRaycaster.intersectObjects(moonHitMeshes, false);
  return hits[0]?.point.y ?? fallback;
}


function measureForwardDistanceCm(rover: RoverState, obstacles: MarsObstacle[]): number {
  const fx = Math.sin(rover.heading);
  const fz = Math.cos(rover.heading);
  const ox = rover.x + fx * 0.9;
  const oz = rover.z + fz * 0.9;
  const maxUnits = MAX_RANGE_CM / UNIT_TO_CM;

  let best = maxUnits;
  for (const o of obstacles) {
    const { hx, hz } = obstacleHalfExtents(o);
    const cx = Math.max(o.x - hx, Math.min(ox, o.x + hx));
    const cz = Math.max(o.z - hz, Math.min(oz, o.z + hz));
    const dx = cx - ox;
    const dz = cz - oz;
    if (dx * fx + dz * fz < -0.05) continue;
    const lateral = Math.abs(dx * fz - dz * fx);
    if (lateral > Math.max(hx, hz) + ROVER_RADIUS) continue;
    const dist = Math.hypot(dx, dz);
    if (dist < best) best = dist;
  }
  return Math.round(Math.min(MAX_RANGE_CM, Math.max(0, best * UNIT_TO_CM)));
}

/** Fit GLB so longest axis = targetSize; plant bottom on y=0. Keeps original materials. */
function fitGrounded(source: THREE.Object3D, targetSize: number, skinned = false) {
  const root = skinned ? skeletonClone(source) : source.clone(true);
  root.position.set(0, 0, 0);
  root.rotation.set(0, 0, 0);
  root.scale.set(1, 1, 1);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  root.scale.setScalar(targetSize / Math.max(size.x, size.y, size.z, 0.01));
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

/** Drop rover root translation so wheels stay on the crater (Keep rotation / suspension). */
function stripRoverRootMotion(clips: THREE.AnimationClip[]) {
  return clips.map((clip) => {
    const tracks = clip.tracks.filter((track) => {
      if (!/\.position$/i.test(track.name)) return true;
      return !/(^|\.|:)_?root_p(\.|$)/i.test(track.name);
    });
    return new THREE.AnimationClip(clip.name, clip.duration, tracks);
  });
}

const ROVER_SURFACE_CLEARANCE = 0.18;
const _roverPlantBox = new THREE.Box3();

function useScaledClone(url: string, targetSize: number) {
  const { scene } = useDiyGltf(url);
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    clone.scale.setScalar(targetSize / Math.max(size.x, size.y, size.z, 0.01));
    const b2 = new THREE.Box3().setFromObject(clone);
    clone.position.sub(b2.getCenter(new THREE.Vector3()));
    clone.position.y += b2.getSize(new THREE.Vector3()).y / 2;
    clone.traverse((c) => {
      const m = c as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });
    return clone;
  }, [scene, targetSize]);
}

function MoonSurface() {
  const groupRef = useRef<THREE.Group>(null);
  const { scene } = useDiyGltf(MODELS.moon);
  const moon = useMemo(() => fitGrounded(scene, MOON_SIZE), [scene]);

  useEffect(() => {
    const root = groupRef.current;
    if (!root) return;
    root.updateMatrixWorld(true);
    moonHitMeshes.length = 0;
    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) moonHitMeshes.push(mesh);
    });
    return () => {
      moonHitMeshes.length = 0;
    };
  }, [moon]);

  return (
    <group ref={groupRef}>
      <primitive object={moon} position={[0, SURFACE_Y, 0]} />
    </group>
  );
}

/** Curiosity — plant bbox on y=0; surface height comes from moon raycast. */
function ObstacleGlb({ type, scale, x, z }: { type: ObstacleType; scale: number; x: number; z: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const { scene } = useDiyGltf(OBSTACLE_URL[type]);
  const model = useMemo(
    () => fitGrounded(scene, OBSTACLE_SIZE[type] * scale),
    [scene, type, scale],
  );

  useFrame(() => {
    if (!groupRef.current) return;
    groupRef.current.position.y = sampleMoonHeight(x, z, SURFACE_Y) + 0.03;
  });

  return (
    <group ref={groupRef} position={[x, SURFACE_Y, z]}>
      <primitive object={model} />
    </group>
  );
}

function AstronautObstacle({ scale, x, z }: { scale: number; x: number; z: number }) {
  const wrapRef = useRef<THREE.Group>(null);
  const modelRoot = useRef<THREE.Group>(null);
  const { scene, animations } = useDiyGltf(MODELS.astronaut);
  // Real provided GLB — skeleton clone keeps skins + textures (metal/rough after pipeline)
  const person = useMemo(
    () => fitGrounded(scene, OBSTACLE_SIZE.astronaut * scale, true),
    [scene, scale],
  );
  const { actions } = useAnimations(animations, modelRoot);

  useEffect(() => {
    const preferred =
      actions.Animation ??
      actions.float ??
      actions['Take 001'] ??
      Object.values(actions)[0];
    if (!preferred) return;
    preferred.reset().fadeIn(0.15).play();
    preferred.setLoop(THREE.LoopRepeat, Infinity);
    preferred.paused = false;
    return () => {
      preferred.fadeOut(0.08);
    };
  }, [actions]);

  useFrame(() => {
    if (!wrapRef.current) return;
    // Slight lift so soles rest on crater, not inside it
    wrapRef.current.position.y = sampleMoonHeight(x, z, SURFACE_Y) + 0.04;
  });

  return (
    <group ref={wrapRef} position={[x, SURFACE_Y, z]}>
      <group ref={modelRoot}>
        <primitive object={person} />
      </group>
    </group>
  );
}

function ObstacleMesh({ obstacle }: { obstacle: MarsObstacle }) {
  if (obstacle.type === 'astronaut') {
    return <AstronautObstacle scale={obstacle.scale} x={obstacle.x} z={obstacle.z} />;
  }
  return <ObstacleGlb type={obstacle.type} scale={obstacle.scale} x={obstacle.x} z={obstacle.z} />;
}

function CircuitPart({
  modelUrl,
  targetSize,
  position,
  rotation,
  ledOn,
  buzzerOn,
  id,
}: {
  modelUrl: string;
  targetSize: number;
  position: [number, number, number];
  rotation?: [number, number, number];
  ledOn: boolean;
  buzzerOn: boolean;
  id: string;
}) {
  const clone = useScaledClone(modelUrl, targetSize);
  return (
    <group position={position} rotation={rotation ?? [0, 0, 0]}>
      <primitive object={clone} />
      <pointLight intensity={(id === 'led' && ledOn) ? 4.5 : 0} color="#ff1744" distance={2.2} />
      {id === 'led' && (
        <mesh position={[0, 0.14, 0]}>
          <sphereGeometry args={[0.08, 12, 12]} />
          <meshBasicMaterial color={ledOn ? '#ff1744' : '#37474f'} />
        </mesh>
      )}
      {/* Kept mounted and hidden so the first buzz doesn't compile a new program. */}
      {id === 'buzzer' && (
        <mesh position={[0, 0.16, 0]} visible={buzzerOn}>
          <ringGeometry args={[0.1, 0.18, 16]} />
          <meshBasicMaterial color="#ffeb3b" transparent opacity={0.85} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
}

const ROVER_DECK_Y = 0.95;

function MarsRoverCircuit({
  ledOn,
  buzzerOn,
  layout = OBSTACLE_ROVER_CIRCUIT_LAYOUT,
}: {
  ledOn: boolean;
  buzzerOn: boolean;
  layout?: AssemblyLayoutSnapshot;
}) {
  const components = useMemo(
    () =>
      OBSTACLE_ROVER_CIRCUIT_LAYOUT.components.map((def) => {
        const fromUser = layout.components.find((c) => c.id === def.id);
        return {
          ...def,
          modelUrl: fromUser?.modelUrl ?? def.modelUrl,
          rotation: (fromUser?.rotation ?? def.rotation) as [number, number, number] | undefined,
        };
      }),
    [layout],
  );

  return (
    <group position={[0, ROVER_DECK_Y, 0]}>
      {components.map((entry) => (
        <CircuitPart
          key={entry.id}
          id={entry.id}
          modelUrl={entry.modelUrl}
          targetSize={entry.scale ?? 1}
          position={entry.position as [number, number, number]}
          rotation={entry.rotation}
          ledOn={ledOn}
          buzzerOn={buzzerOn}
        />
      ))}
    </group>
  );
}

function CuriosityRover({
  rover,
  ledOn,
  buzzerOn,
  circuitLayout,
}: {
  rover: RoverState;
  ledOn: boolean;
  buzzerOn: boolean;
  circuitLayout?: AssemblyLayoutSnapshot;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const modelRoot = useRef<THREE.Group>(null);
  const { scene, animations } = useDiyGltf(MODELS.rover);
  const model = useMemo(() => fitGrounded(scene, 4.6), [scene]);
  const clips = useMemo(() => stripRoverRootMotion(animations), [animations]);
  const { actions } = useAnimations(clips, modelRoot);
  const driving = rover.speed > 0.5;

  useEffect(() => {
    const clip =
      actions['Take 01'] ??
      actions['Take 001'] ??
      actions.Animation ??
      Object.values(actions)[0];
    if (!clip) return;
    clip.reset().fadeIn(0.15).play();
    clip.setLoop(THREE.LoopRepeat, Infinity);
    return () => {
      clip.fadeOut(0.08);
    };
  }, [actions]);

  useEffect(() => {
    const clip =
      actions['Take 01'] ??
      actions['Take 001'] ??
      actions.Animation ??
      Object.values(actions)[0];
    if (!clip) return;
    clip.paused = !driving;
    clip.timeScale = driving ? 1 : 0;
  }, [actions, driving]);

  useFrame(() => {
    const group = groupRef.current;
    const root = modelRoot.current;
    if (!group || !root) return;

    // Keep animated root from drifting through the crater mesh
    root.traverse((obj) => {
      if (obj.name !== '_root_p') return;
      obj.position.y = Math.max(0, obj.position.y);
    });

    const surfaceY = sampleMoonHeight(rover.x, rover.z, SURFACE_Y);
    group.position.y = surfaceY;
    group.updateWorldMatrix(true, true);
    _roverPlantBox.setFromObject(root);
    if (Number.isFinite(_roverPlantBox.min.y)) {
      // Lift so the lowest wheel sits on the moon surface + clearance
      group.position.y += surfaceY - _roverPlantBox.min.y + ROVER_SURFACE_CLEARANCE;
    }
  });

  return (
    <group ref={groupRef} position={[rover.x, SURFACE_Y, rover.z]} rotation={[0, rover.heading, 0]}>
      <group ref={modelRoot}>
        <primitive object={model} />
      </group>
      <MarsRoverCircuit ledOn={ledOn} buzzerOn={buzzerOn} layout={circuitLayout} />
    </group>
  );
}

function DistanceRay({
  rover,
  distanceCm,
  show,
}: {
  rover: RoverState;
  distanceCm: number;
  show: boolean;
}) {
  // Hidden rather than unmounted — remounting the Line recompiles its shader on each detection.
  const len = Math.min(distanceCm / UNIT_TO_CM, MAX_RANGE_CM / UNIT_TO_CM);
  const fx = Math.sin(rover.heading);
  const fz = Math.cos(rover.heading);
  const start: [number, number, number] = [rover.x + fx * 1.1, 0.7, rover.z + fz * 1.1];
  const end: [number, number, number] = [start[0] + fx * len, start[1], start[2] + fz * len];
  return <Line points={[start, end]} color="#29b6f6" lineWidth={2} transparent opacity={0.85} visible={show} />;
}

function RoverOrbitControls({
  rover,
  placeToolActive,
}: {
  rover: RoverState;
  placeToolActive: boolean;
}) {
  const controlsRef = useRef<{ target: THREE.Vector3; update: () => void } | null>(null);
  const target = useMemo(() => new THREE.Vector3(0, 0.6, 0), []);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.target.lerp(target.set(rover.x, 0.6, rover.z), 1 - Math.exp(-3 * delta));
    controls.update();
  });

  return (
    <OrbitControls
      ref={controlsRef as never}
      enablePan={!placeToolActive}
      enableZoom
      enableRotate={!placeToolActive}
      enableDamping
      dampingFactor={0.06}
      minDistance={5}
      maxDistance={70}
      minPolarAngle={0.12}
      maxPolarAngle={Math.PI / 2.15}
      target={[rover.x, 0.6, rover.z]}
      makeDefault
    />
  );
}

function PlaceClickPlane({ onClick }: { onClick?: (x: number, z: number) => void }) {
  if (!onClick) return null;
  const size = MOON_PLAY_RADIUS * 2;
  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, SURFACE_Y + 0.04, 0]}
      onClick={(e) => {
        e.stopPropagation();
        const { x, z } = e.point;
        if (Math.hypot(x, z) > MOON_PLAY_RADIUS) return;
        onClick(x, z);
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'crosshair';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}

function MarsScene({
  rover,
  obstacles,
  ledOn,
  buzzerOn,
  activeTool,
  circuitLayout,
  measuredDistanceCm,
  onTerrainClick,
  onDistanceMeasured,
  sceneReady,
  markSceneReady,
  markFirstWaveReady,
}: {
  rover: RoverState;
  obstacles: MarsObstacle[];
  ledOn: boolean;
  buzzerOn: boolean;
  activeTool: ObstacleType | null;
  circuitLayout?: AssemblyLayoutSnapshot;
  measuredDistanceCm: number;
  onTerrainClick?: (x: number, z: number) => void;
  onDistanceMeasured: (cm: number) => void;
  sceneReady: boolean;
  markSceneReady: () => void;
  markFirstWaveReady: () => void;
}) {
  const onDistanceRef = useRef(onDistanceMeasured);
  onDistanceRef.current = onDistanceMeasured;
  const lastCmRef = useRef<number | null>(null);

  useFrame(() => {
    const cm = measureForwardDistanceCm(rover, obstacles);
    if (lastCmRef.current !== cm) {
      lastCmRef.current = cm;
      onDistanceRef.current(cm);
    }
  });

  return (
    <>
      <RoverOrbitControls rover={rover} placeToolActive={Boolean(activeTool)} />
      <color attach="background" args={['#050508']} />
      <fog attach="fog" args={['#050508', 50, 110]} />
      <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={0.35} />
      <ambientLight intensity={0.55} color="#e8eaf6" />
      <directionalLight
        position={[18, 28, 12]}
        intensity={1.45}
        color="#fff8e1"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-far={90}
        shadow-camera-left={-45}
        shadow-camera-right={45}
        shadow-camera-top={45}
        shadow-camera-bottom={-45}
      />
      <hemisphereLight args={['#90caf9', '#1a237e', 0.35]} />

      <Suspense fallback={null}>
        <MoonSurface />
        <SceneReadySignal onReady={markSceneReady} />
      </Suspense>

      <PlaceClickPlane onClick={activeTool ? onTerrainClick : undefined} />

      {sceneReady && obstacles.map((o) => (
        <Suspense key={o.id} fallback={null}>
          <ObstacleMesh obstacle={o} />
        </Suspense>
      ))}

      {sceneReady && (
        <Suspense fallback={null}>
          <CuriosityRover
            rover={rover}
            ledOn={ledOn}
            buzzerOn={buzzerOn}
            circuitLayout={circuitLayout}
          />
          <SceneReadySignal onReady={markFirstWaveReady} />
        </Suspense>
      )}

      <DistanceRay
        rover={rover}
        distanceCm={measuredDistanceCm}
        show={measuredDistanceCm < MAX_RANGE_CM}
      />

      {activeTool && (
        <Html center position={[rover.x, 2.8, rover.z]}>
          <div
            className="whitespace-nowrap rounded px-2 py-1 text-xs font-bold"
            style={{ background: 'rgba(0,0,0,0.7)', color: '#fff' }}
          >
            Click moon surface to place {activeTool}
          </div>
        </Html>
      )}
    </>
  );
}

export interface MarsEnvironmentProps {
  rover: RoverState;
  obstacles: MarsObstacle[];
  ledOn: boolean;
  buzzerOn: boolean;
  activeTool: ObstacleType | null;
  circuitLayout?: AssemblyLayoutSnapshot;
  measuredDistanceCm: number;
  onTerrainClick?: (x: number, z: number) => void;
  onDistanceMeasured: (cm: number) => void;
}

export function MarsEnvironment(props: MarsEnvironmentProps) {
  const { sceneReady, firstWaveReady, markSceneReady, markFirstWaveReady, coverVisible } =
    useSimulationSceneGate();

  useSimulationAssetWaves(
    warmupObstacleSimulationAssets,
    preloadObstacleRestAssets,
    firstWaveReady,
    releaseObstacleRestAssets,
  );

  return (
    <div className="relative h-full w-full min-h-[280px] overflow-hidden bg-[#050508]">
      <DiyModelsLoadingCover visible={coverVisible} />
      <ClientCanvas shadows camera={{ position: [8, 14, 22], fov: 48 }} containerClassName="h-full w-full">
        <Suspense fallback={null}>
          <MarsScene
            {...props}
            sceneReady={sceneReady}
            markSceneReady={markSceneReady}
            markFirstWaveReady={markFirstWaveReady}
          />
        </Suspense>
      </ClientCanvas>
    </div>
  );
}
