'use client';

import { Suspense, useEffect, useLayoutEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { DiyCanvas } from '@/features/diy/shared/simulation/DiyCanvas';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { DiyModelsLoadingCover } from '@/features/diy/shared/DiyModelsLoadingCover';
import { BrightNightStars } from '@/features/diy/shared/simulation/environment';
import {
  SceneReadySignal,
  useSimulationSceneGate,
} from '@/features/diy/shared/simulation/useSimulationSceneGate';
import { useSimulationAssetWaves } from '@/features/diy/shared/simulation/useSimulationAssetWaves';
import { ColorSortEnvironment } from './ColorSortEnvironment';
import { ColorSortSky } from './ColorSortSky';
import {
  COLOR_SORT_EXTERIOR_CAMERA,
  COLOR_SORT_INTERIOR_CAMERA,
  COLOR_SORT_SKY_MOON_POS,
  COLOR_SORT_SKY_SUN_POS,
  type BucketCounts,
  type ColorSortCameraMode,
  type ColorSortStoryStep,
  type ColorSortTimeOfDay,
  type PackageColor,
} from './colorSortRuntime';
import {
  preloadColorSortRestAssets,
  releaseColorSortRestAssets,
  warmupColorSortSimulationAssets,
} from './preloadColorSortSimulationAssets';
import { DiyContactShadows } from '@/features/diy/shared/simulation/DiyContactShadows';
import { getDiyShadowsEnabled } from '@/features/diy/shared/simulation/devicePerformanceTier';

export interface ColorSortViewer3DProps {
  activeColor: PackageColor | null;
  feedToken: number;
  storyStep: ColorSortStoryStep;
  servoAngle: number;
  bucketCounts: BucketCounts;
  cameraMode?: ColorSortCameraMode;
  timeOfDay?: ColorSortTimeOfDay;
  onPhaseComplete: (phase: ColorSortStoryStep) => void;
}

type OrbitApi = {
  target: THREE.Vector3;
  update: () => void;
  minDistance: number;
  maxDistance: number;
  minPolarAngle: number;
  maxPolarAngle: number;
  minAzimuthAngle: number;
  maxAzimuthAngle: number;
};

function applyCameraPreset(
  camera: THREE.Camera,
  controls: OrbitApi | null,
  mode: ColorSortCameraMode,
) {
  const preset = mode === 'exterior' ? COLOR_SORT_EXTERIOR_CAMERA : COLOR_SORT_INTERIOR_CAMERA;
  camera.position.set(...preset.position);
  if (camera instanceof THREE.PerspectiveCamera) {
    camera.fov = preset.fov;
    camera.updateProjectionMatrix();
  }
  camera.lookAt(...preset.target);
  if (!controls) return;
  // Keep camera above the ground — same clamp as parking / farm sims.
  controls.minPolarAngle = mode === 'exterior' ? 0.25 : 0.28;
  controls.maxPolarAngle = Math.PI / 2 - 0.04;
  controls.minAzimuthAngle = -Infinity;
  controls.maxAzimuthAngle = Infinity;
  controls.minDistance = preset.minDistance;
  controls.maxDistance = preset.maxDistance;
  controls.target.set(...preset.target);
  // Target must stay above the soil so orbit never swings under the plane.
  if (controls.target.y < 0.4) controls.target.y = 0.4;
  controls.update();
}

function CameraRig({ mode }: { mode: ColorSortCameraMode }) {
  const controlsRef = useRef<OrbitApi | null>(null);
  const { camera } = useThree();
  const exterior = mode === 'exterior';
  const preset = exterior ? COLOR_SORT_EXTERIOR_CAMERA : COLOR_SORT_INTERIOR_CAMERA;

  useLayoutEffect(() => {
    applyCameraPreset(camera, controlsRef.current, mode);
  }, [camera, mode]);

  return (
    <OrbitControls
      key={exterior ? 'exterior-front-gate' : 'interior'}
      ref={(node) => {
        controlsRef.current = node as unknown as OrbitApi | null;
        if (node) applyCameraPreset(camera, node as unknown as OrbitApi, mode);
      }}
      makeDefault
      enablePan={false}
      enableZoom
      enableDamping
      dampingFactor={0.05}
      zoomSpeed={1.05}
      minPolarAngle={exterior ? 0.25 : 0.28}
      maxPolarAngle={Math.PI / 2 - 0.04}
      target={preset.target}
      minDistance={preset.minDistance}
      maxDistance={preset.maxDistance}
    />
  );
}

function SceneContent(
  props: ColorSortViewer3DProps & {
    onSceneReady: () => void;
    onFirstWave: () => void;
    deferYard: boolean;
  },
) {
  const {
    onSceneReady,
    onFirstWave,
    deferYard,
    cameraMode = 'exterior',
    timeOfDay = 'day',
    ...envProps
  } = props;
  const isDay = timeOfDay === 'day';
  const sky = isDay ? '#87ceeb' : '#0c1424';
  const keyLight = isDay ? COLOR_SORT_SKY_SUN_POS : COLOR_SORT_SKY_MOON_POS;

  return (
    <>
      <color attach="background" args={[sky]} />
      {/* No scene fog — factory / trees stay clear. Ground rim fades via soil alpha only. */}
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
        intensity={isDay ? 1.35 : 0.55}
        position={keyLight}
        color={isDay ? '#fff4e0' : '#d8e4ff'}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-far={40}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
      />
      <directionalLight
        intensity={isDay ? 0.45 : 0.28}
        position={isDay ? [-8, 12, 6] : [10, 10, 8]}
        color={isDay ? '#e3f2fd' : '#9eb0d0'}
      />
      <Suspense fallback={null}>
        <ColorSortSky isDay={isDay} />
        <ColorSortEnvironment {...envProps} night={!isDay} deferYard={deferYard} />
        <SceneReadySignal onReady={onFirstWave} />
      </Suspense>
      <DiyContactShadows
        opacity={isDay ? 0.38 : 0.28}
        scale={20}
        blur={2.4}
        far={8}
        resolution={256}
        color="#3a3228"
      />
      <CameraRig mode={cameraMode} />
      <SceneReadySignal onReady={onSceneReady} />
    </>
  );
}

export function ColorSortViewer3D(props: ColorSortViewer3DProps) {
  const { coverVisible, markSceneReady, markFirstWaveReady, firstWaveReady } =
    useSimulationSceneGate({
      firstWaveTimeoutMs: 25000,
    });
  const cameraMode = props.cameraMode ?? 'exterior';

  useSimulationAssetWaves(
    warmupColorSortSimulationAssets,
    preloadColorSortRestAssets,
    firstWaveReady,
    releaseColorSortRestAssets,
  );

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl">
      <DiyCanvas
        shadows
        dpr={[1, 1.5]}
        camera={{
          position: COLOR_SORT_EXTERIOR_CAMERA.position,
          fov: COLOR_SORT_EXTERIOR_CAMERA.fov,
          near: 0.1,
          far: 280,
        }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        onCreated={({ camera, gl }) => {
          camera.lookAt(...COLOR_SORT_EXTERIOR_CAMERA.target);
          gl.toneMappingExposure = 1.12;
        }}
      >
        <SceneContent
          {...props}
          cameraMode={cameraMode}
          deferYard={false}
          onSceneReady={markSceneReady}
          onFirstWave={markFirstWaveReady}
        />
      </DiyCanvas>
      <DiyModelsLoadingCover visible={coverVisible} />
    </div>
  );
}
