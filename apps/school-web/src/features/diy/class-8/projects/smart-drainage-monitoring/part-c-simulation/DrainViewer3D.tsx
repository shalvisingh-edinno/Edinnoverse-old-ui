'use client';

import { Suspense, useEffect, useLayoutEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { DiyCanvas } from '@/features/diy/shared/simulation/DiyCanvas';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { DiyModelsLoadingCover } from '@/features/diy/shared/DiyModelsLoadingCover';
import { BrightNightStars } from '@/features/diy/shared/simulation/environment';
import { useSimulationSceneGate } from '@/features/diy/shared/simulation/useSimulationSceneGate';
import { useSimulationAssetWaves } from '@/features/diy/shared/simulation/useSimulationAssetWaves';
import { DrainEnvironment } from './DrainEnvironment';
import { DrainPeople } from './DrainPeople';
import { DrainSky } from './DrainSky';
import {
  DRAIN_CLOSE_CAMERA,
  DRAIN_FOG_FAR,
  DRAIN_FOG_NEAR,
  DRAIN_FRONT_CAMERA,
  DRAIN_SKY_MOON_POS,
  DRAIN_SKY_SUN_POS,
  type DrainCameraMode,
  type DrainTimeOfDay,
} from './drainRuntime';
import {
  preloadDrainRestAssets,
  releaseDrainRestAssets,
  warmupDrainSimulationAssets,
} from './preloadDrainSimulationAssets';
import { getDiyShadowsEnabled } from '@/features/diy/shared/simulation/devicePerformanceTier';

export interface DrainViewer3DProps {
  distanceCm: number;
  buzzerOn: boolean;
  cameraMode: DrainCameraMode;
  timeOfDay?: DrainTimeOfDay;
  raining?: boolean;
  muted?: boolean;
}

type OrbitApi = {
  target: THREE.Vector3;
  object: THREE.Object3D;
  update: () => void;
  minDistance: number;
  maxDistance: number;
  minPolarAngle: number;
  maxPolarAngle: number;
};

function CameraRig({ mode }: { mode: DrainCameraMode }) {
  const controlsRef = useRef<OrbitApi | null>(null);
  const { camera } = useThree();

  useLayoutEffect(() => {
    const preset = mode === 'drain' ? DRAIN_CLOSE_CAMERA : DRAIN_FRONT_CAMERA;
    camera.position.set(...preset.position);
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = preset.fov;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(...preset.target);
    const controls = controlsRef.current;
    if (!controls) return;
    controls.minPolarAngle = preset.minPolarAngle;
    controls.maxPolarAngle = preset.maxPolarAngle;
    controls.minDistance = preset.minDistance;
    controls.maxDistance = preset.maxDistance;
    controls.target.set(...preset.target);
    controls.update();
  }, [mode, camera]);

  useFrame(() => {
    controlsRef.current?.update();
  });

  return (
    <OrbitControls
      ref={controlsRef as never}
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      minDistance={DRAIN_FRONT_CAMERA.minDistance}
      maxDistance={DRAIN_FRONT_CAMERA.maxDistance}
      minPolarAngle={DRAIN_FRONT_CAMERA.minPolarAngle}
      maxPolarAngle={DRAIN_FRONT_CAMERA.maxPolarAngle}
    />
  );
}

function SceneModels(
  props: DrainViewer3DProps & {
    onFirstWave: () => void;
    onSceneReady: () => void;
    sceneReady: boolean;
  },
) {
  const {
    onFirstWave,
    onSceneReady,
    sceneReady,
    timeOfDay = 'day',
    cameraMode,
    raining = false,
    ...env
  } = props;
  const isDay = timeOfDay === 'day';
  const sky = raining ? (isDay ? '#5f7388' : '#0a1018') : isDay ? '#6ec0ea' : '#0c1424';
  const keyLight = isDay ? DRAIN_SKY_SUN_POS : DRAIN_SKY_MOON_POS;

  useEffect(() => {
    onFirstWave();
  }, [onFirstWave]);

  return (
    <>
      <color attach="background" args={[sky]} />
      <BrightNightStars count={900} visible={!isDay} />
      <fog attach="fog" args={[sky, DRAIN_FOG_NEAR, DRAIN_FOG_FAR]} />
      <ambientLight
        intensity={raining ? (isDay ? 0.4 : 0.26) : isDay ? 0.55 : 0.34}
        color={isDay ? '#ffffff' : '#c8d4f0'}
      />
      {/* Props, not args — args changes rebuild the light on every toggle. */}
      <hemisphereLight
        color={raining ? '#8fa6ba' : isDay ? '#f0e6d0' : '#3d5278'}
        groundColor="#3a3f46"
        intensity={raining ? 0.38 : isDay ? 0.5 : 0.34}
      />
      <directionalLight
        castShadow={getDiyShadowsEnabled()}
        intensity={raining ? (isDay ? 0.65 : 0.3) : isDay ? 1.35 : 0.45}
        position={keyLight}
        color={isDay ? '#fff4e0' : '#d8e4ff'}
        shadow-mapSize={[512, 512]}
        shadow-camera-far={60}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={24}
        shadow-camera-bottom={-24}
      />
      <Suspense fallback={null}>
        <DrainSky
          showSun={isDay && !raining}
          showMoon={!isDay && !raining}
          raining={raining}
          loadClouds={sceneReady}
        />
      </Suspense>
      <DrainEnvironment
        {...env}
        night={!isDay}
        raining={raining}
        detailReady={sceneReady}
        onMainReady={onSceneReady}
      />
      {sceneReady ? (
        <Suspense fallback={null}>
          <DrainPeople />
        </Suspense>
      ) : null}
      <CameraRig mode={cameraMode} />
    </>
  );
}

export function DrainViewer3D(props: DrainViewer3DProps) {
  const { coverVisible, markSceneReady, markFirstWaveReady, sceneReady, firstWaveReady } =
    useSimulationSceneGate({
      firstWaveTimeoutMs: 12000,
    });

  useSimulationAssetWaves(
    warmupDrainSimulationAssets,
    preloadDrainRestAssets,
    firstWaveReady,
    releaseDrainRestAssets,
  );

  return (
    <div className="relative h-full min-h-0 w-full flex-1 overflow-hidden">
      <DiyCanvas
        style={{ width: '100%', height: '100%' }}
        shadows
        dpr={[1, 1.25]}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          stencil: false,
        }}
        camera={{
          position: DRAIN_FRONT_CAMERA.position,
          fov: DRAIN_FRONT_CAMERA.fov,
          near: 0.2,
          far: 200,
        }}
        onCreated={({ camera, gl }) => {
          camera.lookAt(...DRAIN_FRONT_CAMERA.target);
          gl.toneMappingExposure = 1.12;
        }}
      >
        <Suspense fallback={null}>
          <SceneModels
            {...props}
            sceneReady={sceneReady}
            onFirstWave={markFirstWaveReady}
            onSceneReady={markSceneReady}
          />
        </Suspense>
      </DiyCanvas>
      <DiyModelsLoadingCover visible={coverVisible} accent="#38bdf8" />
    </div>
  );
}
