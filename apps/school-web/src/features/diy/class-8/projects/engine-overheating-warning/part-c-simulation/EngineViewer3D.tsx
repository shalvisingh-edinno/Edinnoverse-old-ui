'use client';

import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { DiyCanvas } from '@/features/diy/shared/simulation/DiyCanvas';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { DiyModelsLoadingCover } from '@/features/diy/shared/DiyModelsLoadingCover';
import { BrightNightStars } from '@/features/diy/shared/simulation/environment';
import { useSimulationSceneGate } from '@/features/diy/shared/simulation/useSimulationSceneGate';
import { useSimulationAssetWaves } from '@/features/diy/shared/simulation/useSimulationAssetWaves';
import { EngineEnvironment } from './EngineEnvironment';
import { EngineSky } from './EngineSky';
import {
  ENGINE_DRIVE_CAMERA,
  ENGINE_FRONT_CAMERA,
  ENGINE_SKY_MOON_POS,
  ENGINE_SKY_SUN_POS,
  type EngineCameraMode,
  type EngineStoryStep,
  type EngineTimeOfDay,
} from './engineRuntime';
import {
  preloadEngineRestAssets,
  releaseEngineRestAssets,
  warmupEngineSimulationAssets,
} from './preloadEngineSimulationAssets';
import { DiyContactShadows } from '@/features/diy/shared/simulation/DiyContactShadows';
import { getDiyShadowsEnabled } from '@/features/diy/shared/simulation/devicePerformanceTier';

export interface EngineViewer3DProps {
  storyStep: EngineStoryStep;
  carPosition: [number, number, number];
  carYaw: number;
  overheating: boolean;
  ledOn: boolean;
  buzzerOn: boolean;
  cameraMode: EngineCameraMode;
  timeOfDay?: EngineTimeOfDay;
  doorOpen: boolean;
  personAnimating: boolean;
  onEnterComplete: () => void;
  onExitComplete: () => void;
  onPersonProgress?: (t: number) => void;
}

type OrbitApi = {
  target: THREE.Vector3;
  update: () => void;
  minDistance: number;
  maxDistance: number;
  minPolarAngle: number;
  maxPolarAngle: number;
};

/**
 * Front = fixed establishing shot.
 * Follow = orbit target sticks to the car; camera offset is free so the student
 * can drag to look any direction while driving.
 */
function CameraRig({
  mode,
  carPosition,
}: {
  mode: EngineCameraMode;
  carPosition: [number, number, number];
}) {
  const controlsRef = useRef<OrbitApi | null>(null);
  const { camera } = useThree();
  const look = useMemo(() => new THREE.Vector3(), []);
  const prevTarget = useMemo(() => new THREE.Vector3(Number.NaN, 0, 0), []);
  const followBootstrapped = useRef(false);

  useLayoutEffect(() => {
    if (mode !== 'front') return;
    followBootstrapped.current = false;
    const preset = ENGINE_FRONT_CAMERA;
    camera.position.set(...preset.position);
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = preset.fov;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(...preset.target);
    const controls = controlsRef.current;
    if (!controls) return;
    controls.minPolarAngle = 0.22;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = preset.minDistance;
    controls.maxDistance = preset.maxDistance;
    controls.target.set(...preset.target);
    controls.update();
  }, [mode, camera]);

  useLayoutEffect(() => {
    if (mode !== 'follow') return;
    followBootstrapped.current = false;
  }, [mode]);

  useFrame(() => {
    if (mode !== 'follow') return;
    const controls = controlsRef.current;
    if (!controls) return;
    const [x, y, z] = carPosition;
    look.set(x, y + ENGINE_DRIVE_CAMERA.lookUp, z);

    controls.minDistance = 3;
    controls.maxDistance = 36;
    controls.minPolarAngle = 0.18;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;

    if (!followBootstrapped.current || Number.isNaN(prevTarget.x)) {
      // First follow frame — park behind the car once, then leave orbit free.
      camera.position.set(x + 4.2, y + ENGINE_DRIVE_CAMERA.up, z + ENGINE_DRIVE_CAMERA.back);
      controls.target.copy(look);
      prevTarget.copy(look);
      followBootstrapped.current = true;
      controls.update();
      return;
    }

    // Carry the camera with the car so the user's chosen view angle is preserved.
    const dx = look.x - prevTarget.x;
    const dy = look.y - prevTarget.y;
    const dz = look.z - prevTarget.z;
    controls.target.copy(look);
    camera.position.x += dx;
    camera.position.y += dy;
    camera.position.z += dz;
    prevTarget.copy(look);
    controls.update();
  });

  return (
    <OrbitControls
      ref={controlsRef as never}
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
    />
  );
}

function ToneMapping({ isDay }: { isDay: boolean }) {
  const { gl } = useThree();
  useEffect(() => {
    gl.toneMappingExposure = isDay ? 1.25 : 1.05;
  }, [gl, isDay]);
  return null;
}

function SceneModels(
  props: EngineViewer3DProps & { onFirstWave: () => void; onSceneReady: () => void },
) {
  const {
    onFirstWave,
    onSceneReady,
    timeOfDay = 'day',
    cameraMode,
    carPosition,
    ...env
  } = props;
  const isDay = timeOfDay === 'day';
  const sky = isDay ? '#87ceeb' : '#0c1424';
  const keyLight = isDay ? ENGINE_SKY_SUN_POS : ENGINE_SKY_MOON_POS;

  useEffect(() => {
    onFirstWave();
  }, [onFirstWave]);

  return (
    <>
      <color attach="background" args={[sky]} />
      <ToneMapping isDay={isDay} />
      <BrightNightStars count={4500} visible={!isDay} />
      <ambientLight intensity={isDay ? 0.62 : 0.42} color={isDay ? '#ffffff' : '#c8d4f0'} />
      {/* Props, not args — args changes rebuild the light on every toggle. */}
      <hemisphereLight
        color={isDay ? '#d6eaf8' : '#3d5278'}
        groundColor={isDay ? '#8a7f6a' : '#1a1814'}
        intensity={isDay ? 0.55 : 0.4}
      />
      <directionalLight
        castShadow={getDiyShadowsEnabled()}
        intensity={isDay ? 1.55 : 0.55}
        position={keyLight}
        color={isDay ? '#fff4e0' : '#d8e4ff'}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-far={140}
        shadow-camera-left={-50}
        shadow-camera-right={50}
        shadow-camera-top={50}
        shadow-camera-bottom={-50}
      />
      <directionalLight
        intensity={isDay ? 0.45 : 0.28}
        position={isDay ? [-10, 14, -8] : [10, 10, 8]}
        color={isDay ? '#e3f2fd' : '#9eb0d0'}
      />
      <Suspense fallback={null}>
        <EngineSky isDay={isDay} />
      </Suspense>
      <EngineEnvironment {...env} carPosition={carPosition} night={!isDay} onRoadReady={onSceneReady} />
      <DiyContactShadows
        position={[0, 0.01, -40]}
        opacity={isDay ? 0.35 : 0.22}
        scale={120}
        blur={2.4}
        far={40}
      />
      <CameraRig mode={cameraMode} carPosition={carPosition} />
    </>
  );
}

export function EngineViewer3D(props: EngineViewer3DProps) {
  const { coverVisible, markSceneReady, markFirstWaveReady, firstWaveReady } =
    useSimulationSceneGate({
      firstWaveTimeoutMs: 22000,
    });

  useSimulationAssetWaves(
    warmupEngineSimulationAssets,
    preloadEngineRestAssets,
    firstWaveReady,
    releaseEngineRestAssets,
  );

  return (
    <div className="relative h-full min-h-0 w-full flex-1 overflow-hidden">
      <DiyCanvas
        style={{ width: '100%', height: '100%' }}
        shadows
        dpr={[1, 1.5]}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        camera={{
          position: ENGINE_FRONT_CAMERA.position,
          fov: ENGINE_FRONT_CAMERA.fov,
          near: 0.2,
          far: 280,
        }}
        onCreated={({ camera, gl }) => {
          camera.lookAt(...ENGINE_FRONT_CAMERA.target);
          gl.toneMappingExposure = 1.25;
        }}
      >
        <Suspense fallback={null}>
          <SceneModels
            {...props}
            onFirstWave={markFirstWaveReady}
            onSceneReady={markSceneReady}
          />
        </Suspense>
      </DiyCanvas>
      <DiyModelsLoadingCover visible={coverVisible} accent="#f97316" />
    </div>
  );
}
