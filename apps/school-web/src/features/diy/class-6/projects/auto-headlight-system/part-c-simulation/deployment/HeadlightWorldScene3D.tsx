'use client';

import { Suspense, memo, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { DiyCanvas } from '@/features/diy/shared/simulation/DiyCanvas';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { DiyModelsLoadingCover } from '@/features/diy/shared/DiyModelsLoadingCover';
import { useDiyGltf } from '@/features/diy/shared/models';
import {
  BrightNightStars,
  ENV_MODELS,
  fitGltfClone,
  RoadsideScenery,
} from '@/features/diy/shared/simulation/environment';
import {
  getDiyShadowMapSize,
  getDiyShadowsEnabled,
} from '@/features/diy/shared/simulation/devicePerformanceTier';
import {
  SceneReadySignal,
  useSimulationSceneGate,
} from '@/features/diy/shared/simulation/useSimulationSceneGate';
import { useSimulationAssetWaves } from '@/features/diy/shared/simulation/useSimulationAssetWaves';
import { carZForDriveProgress } from './driveSimulation';
import {
  preloadHeadlightRestAssets,
  releaseHeadlightRestAssets,
  warmupHeadlightSimulationAssets,
} from './preloadHeadlightSimulationAssets';
import { DriveProvider, useDriveStateRef } from './useDriveSimulation';

const CAR_URL = '/models/auto-headlight-system/lamborghini-countach-lpi-800-4.glb?v=fixed-2026-08-06b';
const ROAD_URL = '/models/auto-headlight-system/road.glb?v=fixed-2026-08-06b';
const STREET_ROAD_URL = '/models/auto-headlight-system/street-road.glb?v=fixed-2026-08-06b';
const STREET_LIGHT_URL = '/models/common/environment/street-light.glb';

const STREET_LIGHT_X = 9.5;
/** Uniform road scale boost — a little wider, no stretch. */
const ROAD_SCALE_BOOST = 1.2;

/** Poles along both sides from near the start to the end of the drive path (z ≈ 6 → −56). */
function buildStreetLightSlots(): Array<{ pos: [number, number, number]; rotY: number }> {
  const slots: Array<{ pos: [number, number, number]; rotY: number }> = [];
  const spacing = 10;
  const zStart = 12;
  const zEnd = -58;
  for (let z = zStart; z >= zEnd; z -= spacing) {
    slots.push({ pos: [-STREET_LIGHT_X, 0, z], rotY: 0 });
    slots.push({ pos: [STREET_LIGHT_X, 0, z - 5], rotY: Math.PI });
  }
  return slots;
}

const STREET_LIGHT_SLOTS = buildStreetLightSlots();
const NIGHT_STAR_COUNT = 4500;

const _box = new THREE.Box3();
const _size = new THREE.Vector3();
const _center = new THREE.Vector3();

function groundAndShadow(clone: THREE.Object3D, castShadow = true) {
  _box.setFromObject(clone);
  _box.getCenter(_center);
  clone.position.x -= _center.x;
  clone.position.z -= _center.z;
  clone.position.y -= _box.min.y;

  clone.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
  });
}

/** Uniform fit for cars / lamps (longest axis → targetLongest). */
function prepareClone(scene: THREE.Object3D, targetLongest: number, castShadow = true) {
  const clone = scene.clone(true);
  _box.setFromObject(clone);
  _box.getSize(_size);
  clone.scale.setScalar(targetLongest / (Math.max(_size.x, _size.y, _size.z) || 1));
  groundAndShadow(clone, castShadow);
  return clone;
}

/** Road: uniform scale (no stretch) — length match + small width boost. */
function prepareRoadClone(scene: THREE.Object3D, length: number) {
  const clone = scene.clone(true);
  _box.setFromObject(clone);
  _box.getSize(_size);

  const lengthAlongZ = _size.z >= _size.x;
  const lengthSize = lengthAlongZ ? _size.z : _size.x;
  const scale = (length / (lengthSize || 1)) * ROAD_SCALE_BOOST;
  clone.scale.setScalar(scale);
  if (!lengthAlongZ) clone.rotation.y = Math.PI / 2;

  groundAndShadow(clone, getDiyShadowsEnabled());
  return clone;
}

function usePreparedGLTF(url: string, size: number, castShadow = true) {
  const { scene } = useDiyGltf(url);
  return useMemo(() => prepareClone(scene, size, castShadow), [scene, size, castShadow]);
}

function usePreparedRoad(url: string, length: number) {
  const { scene } = useDiyGltf(url);
  return useMemo(() => prepareRoadClone(scene, length), [scene, length]);
}

function OrbitFollowCar({ driving, driveDone }: { driving: boolean; driveDone: boolean }) {
  const drive = useDriveStateRef();
  const controlsRef = useRef<{ target: THREE.Vector3; update: () => void } | null>(null);
  const target = useMemo(() => new THREE.Vector3(0, 0.7, 0), []);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.target.lerp(target.set(0, 0.7, carZForDriveProgress(drive.current.progress)), 1 - Math.exp(-3 * delta));
    controls.update();
  });

  return (
    <OrbitControls
      ref={controlsRef as never}
      enablePan
      enableDamping
      dampingFactor={0.06}
      minDistance={5}
      maxDistance={28}
      minPolarAngle={0.12}
      maxPolarAngle={Math.PI / 2.05}
      target={[0, 0.7, 0]}
      autoRotate={!driving && !driveDone}
      autoRotateSpeed={0.35}
      makeDefault
    />
  );
}

/** Car length ≈ 4.2 scene units (~m). Near pool covers ~40 cm (0.4 u) past the bumper. */
const HEADLIGHT_NEAR_M = 0.4;

function HeadlightBeams({ active }: { active: boolean }) {
  // Always mounted — toggling intensity avoids remount stall on Night / street-light clicks.
  const bumperZ = -2.05;
  const nearPoolZ = bumperZ - HEADLIGHT_NEAR_M * 0.5;
  const on = active ? 1 : 0;

  return (
    // No `visible` here on purpose. Every child is a light and each already
    // scales its intensity by `on`, so hiding the group added nothing — but it
    // did drop three lights out of projectObject()'s count, changing
    // numSpotLights/numPointLights and recompiling every shader in the scene on
    // the first headlight click. Intensity alone switches the beams off.
    <group>
      {([-0.55, 0.55] as const).map((x) => (
        <spotLight
          key={`beam-${x}`}
          position={[x, 0.62, bumperZ + 0.15]}
          angle={0.55}
          penumbra={0.45}
          intensity={78 * on}
          color="#fff8e8"
          distance={42}
          decay={1.35}
          castShadow={false}
          shadow-mapSize={[512, 512]}
          shadow-bias={-0.0002}
        >
          <object3D position={[x * 0.08, -0.85, -22]} />
        </spotLight>
      ))}
      <spotLight
        position={[0, 0.55, bumperZ + 0.08]}
        angle={0.95}
        penumbra={0.35}
        intensity={55 * on}
        color="#fff6e0"
        distance={HEADLIGHT_NEAR_M + 2.2}
        decay={1.2}
      >
        <object3D position={[0, -0.55, -HEADLIGHT_NEAR_M - 0.6]} />
      </spotLight>
      <pointLight
        position={[0, 0.48, nearPoolZ]}
        intensity={14 * on}
        color="#fff2d0"
        distance={HEADLIGHT_NEAR_M + 1.8}
        decay={1.4}
      />
    </group>
  );
}

function ToneExposure({ value }: { value: number }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    gl.toneMappingExposure = value;
  }, [gl, value]);
  return null;
}

/**
 * Same common `the_moon.glb` as motion detection — small disc, high in the sky,
 * well past roadside buildings (buildings sit ~x ±21, z to −50).
 */
const MOON_POS: [number, number, number] = [8, 22, -86];
const MOON_SIZE = 2.4;
const NIGHT_SKY = '#05070e';
const MOON_URL = ENV_MODELS.moon;

function NightMoon({ visible }: { visible: boolean }) {
  const { scene } = useDiyGltf(MOON_URL);
  const moon = useMemo(() => {
    const root = fitGltfClone(scene, MOON_SIZE, {
      groundY: false,
      castShadow: false,
      receiveShadow: false,
    });
    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.frustumCulled = false;
      const oldList = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const next = oldList.map((mat) => {
        const old = mat as THREE.MeshStandardMaterial | THREE.MeshBasicMaterial | null;
        const map = old && 'map' in old ? old.map : null;
        if (map) map.colorSpace = THREE.SRGBColorSpace;
        return new THREE.MeshBasicMaterial({
          color: '#ffffff',
          map,
          fog: false,
          toneMapped: false,
        });
      });
      mesh.material = Array.isArray(mesh.material) ? next : next[0]!;
    });
    return root;
  }, [scene]);

  return (
    <group position={MOON_POS} visible={visible}>
      <primitive object={moon} />
    </group>
  );
}

function PorscheCar({
  headlightsOn,
  driving,
  nightMode,
}: {
  headlightsOn: boolean;
  driving: boolean;
  nightMode: boolean;
}) {
  const drive = useDriveStateRef();
  const groupRef = useRef<THREE.Group>(null);
  const car = usePreparedGLTF(CAR_URL, 4.2);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    groupRef.current.position.z = carZForDriveProgress(drive.current.progress);
    groupRef.current.position.y = driving ? Math.sin(clock.getElapsedTime() * 14) * 0.012 : 0;
  });

  return (
    <group ref={groupRef} position={[0, 0, 6]}>
      {/* Countach faces −Z natively; do not flip 180° (that was for the old Porsche). */}
      <group rotation={[0, 0, 0]}>
        <primitive object={car} />
      </group>
      {/* Mounted always, dimmed to zero — see the moon light below. */}
      <pointLight
        position={[0, 0.8, 0]}
        intensity={nightMode && !headlightsOn ? 0.3 : 0}
        color="#a8bdd8"
        distance={5}
      />
      <HeadlightBeams active={headlightsOn} />
    </group>
  );
}

/** Shared street-light GLB clone; the glowing head is material-only (lights are pooled). */
function StreetLightModel({
  position,
  lit,
  rotationY,
}: {
  position: [number, number, number];
  lit: boolean;
  rotationY: number;
}) {
  const lamp = usePreparedGLTF(STREET_LIGHT_URL, 5.2, false);
  const emissives = useMemo(() => {
    const mats: THREE.MeshStandardMaterial[] = [];
    lamp.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      list.forEach((mat) => {
        const std = mat as THREE.MeshStandardMaterial;
        if (std?.emissive) mats.push(std);
      });
    });
    return mats;
  }, [lamp]);

  useEffect(() => {
    for (const mat of emissives) {
      if (lit) {
        mat.emissive.set('#ffe082');
        mat.emissiveIntensity = 1.1;
      } else {
        mat.emissive.set('#111');
        mat.emissiveIntensity = 0.03;
      }
    }
  }, [emissives, lit]);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={lamp} />
    </group>
  );
}

/**
 * Fixed pool of lamp lights, re-positioned onto the poles nearest the camera.
 *
 * Each lamp light has `distance` 22–28, so poles further away contributed
 * nothing on screen anyway — but all 32 of them still entered every material's
 * shader and every frame's lighting loop. A constant-size pool keeps the look
 * while holding the shader permutation (and per-frame cost) steady.
 */
const LAMP_POOL_SIZE = 12;
const LAMP_SPOT_INTENSITY = 16;
const LAMP_POINT_INTENSITY = 5.5;
const LAMP_POOL_REFRESH_S = 0.35;

function LampLightPool({ lit }: { lit: boolean }) {
  const spots = useRef<Array<THREE.SpotLight | null>>([]);
  const points = useRef<Array<THREE.PointLight | null>>([]);
  const nextRefresh = useRef(0);

  // Force a reassign on the next frame whenever the lamps switch on/off.
  useEffect(() => {
    nextRefresh.current = 0;
  }, [lit]);

  useFrame(({ camera, clock }) => {
    const now = clock.getElapsedTime();
    if (now < nextRefresh.current) return;
    nextRefresh.current = now + LAMP_POOL_REFRESH_S;

    if (!lit) {
      for (let i = 0; i < LAMP_POOL_SIZE; i++) {
        const spot = spots.current[i];
        const point = points.current[i];
        if (spot) spot.intensity = 0;
        if (point) point.intensity = 0;
      }
      return;
    }

    const nearest = [...STREET_LIGHT_SLOTS]
      .sort((a, b) => {
        const da = (a.pos[0] - camera.position.x) ** 2 + (a.pos[2] - camera.position.z) ** 2;
        const db = (b.pos[0] - camera.position.x) ** 2 + (b.pos[2] - camera.position.z) ** 2;
        return da - db;
      })
      .slice(0, LAMP_POOL_SIZE);

    for (let i = 0; i < LAMP_POOL_SIZE; i++) {
      const slot = nearest[i];
      const spot = spots.current[i];
      const point = points.current[i];
      if (!slot) {
        if (spot) spot.intensity = 0;
        if (point) point.intensity = 0;
        continue;
      }
      if (spot) {
        spot.position.set(slot.pos[0], 5.1, slot.pos[2]);
        spot.intensity = LAMP_SPOT_INTENSITY;
      }
      if (point) {
        point.position.set(slot.pos[0], 4.6, slot.pos[2]);
        point.intensity = LAMP_POINT_INTENSITY;
      }
    }
  });

  return (
    <group>
      {Array.from({ length: LAMP_POOL_SIZE }, (_, i) => (
        <group key={`lamp-light-${i}`}>
          <spotLight
            ref={(node) => {
              spots.current[i] = node;
            }}
            angle={0.9}
            penumbra={0.55}
            intensity={0}
            color="#ffecb3"
            distance={28}
            decay={1.6}
          />
          <pointLight
            ref={(node) => {
              points.current[i] = node;
            }}
            intensity={0}
            color="#ffe082"
            distance={22}
            decay={1.7}
          />
        </group>
      ))}
    </group>
  );
}

function RoadSegment({ url, length, positionZ }: { url: string; length: number; positionZ: number }) {
  const road = usePreparedRoad(url, length);
  return (
    <group position={[0, 0, positionZ]}>
      <primitive object={road} />
    </group>
  );
}

function WorldScene({
  headlightsOn,
  driving,
  timeOfDay,
  streetLightsOn,
}: {
  headlightsOn: boolean;
  driving: boolean;
  timeOfDay: 'day' | 'night';
  streetLightsOn: boolean;
}) {
  const isDay = timeOfDay === 'day';
  const lampsLit = !isDay && streetLightsOn;
  const shadowMap = getDiyShadowMapSize();

  return (
    <>
      <ambientLight
        intensity={isDay ? 0.55 : lampsLit ? 0.28 : headlightsOn ? 0.14 : 0.07}
        color={isDay ? '#fff8e1' : lampsLit ? '#e8d4a8' : '#8896b0'}
      />
      <hemisphereLight
        args={[
          isDay ? '#fff8e1' : lampsLit ? '#dcc890' : '#6a7898',
          isDay ? '#3d5c3d' : '#1a1f28',
          isDay ? 0.48 : lampsLit ? 0.28 : 0.2,
        ]}
      />
      {/* castShadow stays constant: flipping it re-compiles every material. */}
      <directionalLight
        position={[15, 25, 8]}
        intensity={isDay ? 1.15 : lampsLit ? 0.22 : headlightsOn ? 0.18 : 0.06}
        color={isDay ? '#fffde7' : lampsLit ? '#e8d4a8' : '#c5d0e6'}
        castShadow={getDiyShadowsEnabled()}
        shadow-mapSize={[shadowMap, shadowMap]}
      />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.08, -15]} receiveShadow>
        <planeGeometry args={[140, 180]} />
        <meshStandardMaterial color={isDay ? '#2f4a32' : lampsLit ? '#1a1814' : '#12161e'} roughness={0.96} />
      </mesh>

      <RoadSegment url={ROAD_URL} length={48} positionZ={2} />
      <RoadSegment url={STREET_ROAD_URL} length={55} positionZ={-38} />

      {STREET_LIGHT_SLOTS.map(({ pos, rotY }) => (
        <StreetLightModel
          key={`${pos[0]}-${pos[2]}`}
          position={pos}
          lit={lampsLit}
          rotationY={rotY}
        />
      ))}
      <LampLightPool lit={lampsLit} />

      <PorscheCar headlightsOn={headlightsOn} driving={driving} nightMode={!isDay} />
    </>
  );
}

export interface HeadlightWorldScene3DProps {
  driveRef: React.MutableRefObject<import('./useDriveSimulation').DriveState>;
  drivePhase: 'idle' | 'driving' | 'done';
  headlightsOn: boolean;
  driving: boolean;
  timeOfDay: 'day' | 'night';
  streetLightsOn: boolean;
}

function HeadlightWorldScene3DInner({
  driveRef,
  drivePhase,
  headlightsOn,
  driving,
  timeOfDay,
  streetLightsOn,
}: HeadlightWorldScene3DProps) {
  const exposure = timeOfDay === 'day' ? 1.1 : streetLightsOn ? 1.05 : headlightsOn ? 1.35 : 0.92;
  const { sceneReady, firstWaveReady, markSceneReady, markFirstWaveReady, coverVisible } =
    useSimulationSceneGate();
  const isDay = timeOfDay === 'day';
  // Stable WebGL options — never rebuild the renderer when Day/Night toggles.
  const glConfig = useMemo(
    () => ({
      antialias: true,
      powerPreference: 'high-performance' as WebGLPowerPreference,
      toneMapping: THREE.ACESFilmicToneMapping,
    }),
    [],
  );

  useSimulationAssetWaves(
    warmupHeadlightSimulationAssets,
    preloadHeadlightRestAssets,
    firstWaveReady,
    releaseHeadlightRestAssets,
  );

  return (
    <DriveProvider driveRef={driveRef}>
      <div className="relative h-full w-full min-h-[280px] overflow-hidden bg-[#0a1628]">
        <DiyModelsLoadingCover visible={coverVisible} />
        <DiyCanvas
          style={{ width: '100%', height: '100%' }}
          shadows
          dpr={[1, 1.5]}
          camera={{ position: [-7, 4.5, 16], fov: 50, near: 0.1, far: 280 }}
          gl={glConfig}
        >
          <ToneExposure value={exposure} />
          <color attach="background" args={[isDay ? '#64b5f6' : NIGHT_SKY]} />
          <fog
            attach="fog"
            args={[
              isDay ? '#87ceeb' : streetLightsOn ? '#2a2418' : NIGHT_SKY,
              isDay ? 35 : 28,
              isDay ? 90 : 130,
            ]}
          />
          {/* Meshes are safe to hide — visibility does not affect shader programs. */}
          <group visible={!isDay}>
            <BrightNightStars count={NIGHT_STAR_COUNT} />
          </group>
          {/*
            The moon light must NOT live inside that group. WebGLRenderer's
            projectObject() returns early on visible === false *before* it
            collects lights, so hiding the group drops this light from
            numPointLights — and light counts are part of every material's
            program cache key. Day↔Night would recompile every shader in the
            scene, which is the multi-second freeze on the first toggle.
            Staying mounted at zero intensity keeps the count constant.
          */}
          <pointLight
            position={MOON_POS}
            color="#e8eeff"
            intensity={isDay ? 0 : 0.9}
            distance={130}
            decay={1.3}
          />

          <Suspense fallback={null}>
            <NightMoon visible={!isDay} />
            <WorldScene
              headlightsOn={headlightsOn}
              driving={driving}
              timeOfDay={timeOfDay}
              streetLightsOn={streetLightsOn}
            />
            <SceneReadySignal onReady={markSceneReady} />
            <SceneReadySignal onReady={markFirstWaveReady} />
          </Suspense>
          {sceneReady && (
            <Suspense fallback={null}>
              <RoadsideScenery buildingShadows={false} />
            </Suspense>
          )}
          <OrbitFollowCar driving={driving} driveDone={drivePhase === 'done'} />
        </DiyCanvas>
      </div>
    </DriveProvider>
  );
}

/** Memo — parent drive UI ticks must not reconcile the whole WebGL tree. */
export const HeadlightWorldScene3D = memo(HeadlightWorldScene3DInner);
