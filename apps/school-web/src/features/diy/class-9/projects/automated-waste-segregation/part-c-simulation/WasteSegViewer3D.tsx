'use client';

import { Suspense, useLayoutEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { DiyCanvas } from '@/features/diy/shared/simulation/DiyCanvas';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { DiyModelsLoadingCover } from '@/features/diy/shared/DiyModelsLoadingCover';
import { BrightNightStars } from '@/features/diy/shared/simulation/environment';
import {
  SceneReadySignal,
  useSimulationSceneGate,
} from '@/features/diy/shared/simulation/useSimulationSceneGate';
import { useSimulationAssetWaves } from '@/features/diy/shared/simulation/useSimulationAssetWaves';
import { WasteSegEnvironment } from './WasteSegEnvironment';
import { WasteSegSky } from './WasteSegSky';
import type { WasteSegActorsProps } from './WasteSegActors';
import {
  CAMERAS,
  WASTE_SEG_SKY_MOON_POS,
  WASTE_SEG_SKY_SUN_POS,
  type WasteSegCameraMode,
  type WasteSegLighting,
} from './wasteSegRuntime';
import {
  preloadWasteSegRestAssets,
  releaseWasteSegSimulationAssets,
  warmupWasteSegSimulationAssets,
} from './preloadWasteSegSimulationAssets';

export interface WasteSegViewer3DProps extends WasteSegActorsProps {
  cameraMode?: WasteSegCameraMode;
  lighting?: WasteSegLighting;
  /** World XZ for follow-cam (resident). */
  followX?: number;
  followZ?: number;
}

type OrbitApi = {
  target: THREE.Vector3;
  update: () => void;
  minDistance: number;
  maxDistance: number;
  minPolarAngle: number;
  maxPolarAngle: number;
};

function applyCameraPreset(
  camera: THREE.Camera,
  controls: OrbitApi | null,
  mode: WasteSegCameraMode,
) {
  const preset = CAMERAS[mode];
  camera.position.set(...preset.position);
  if (camera instanceof THREE.PerspectiveCamera) {
    camera.fov = preset.fov;
    camera.updateProjectionMatrix();
  }
  camera.lookAt(...preset.target);
  if (!controls) return;
  controls.minPolarAngle = 0.25;
  controls.maxPolarAngle = Math.PI / 2 - 0.04;
  controls.minDistance = preset.minDistance;
  controls.maxDistance = preset.maxDistance;
  controls.target.set(...preset.target);
  if (controls.target.y < 0.3) controls.target.y = 0.3;
  controls.update();
}

function CameraRig({
  mode,
  followX = 5.2,
  followZ = 2,
}: {
  mode: WasteSegCameraMode;
  followX?: number;
  followZ?: number;
}) {
  const controlsRef = useRef<OrbitApi | null>(null);
  const { camera } = useThree();
  const preset = CAMERAS[mode];
  const goalPos = useRef(new THREE.Vector3());
  const goalTarget = useRef(new THREE.Vector3());

  useLayoutEffect(() => {
    if (mode === 'follow') return;
    applyCameraPreset(camera, controlsRef.current, mode);
  }, [camera, mode]);

  useFrame(() => {
    if (mode !== 'follow') return;
    // Side / elevated 3/4 tracking the resident so the walk stays in frame.
    goalPos.current.set(followX - 3.2, 2.85, followZ + 4.6);
    goalTarget.current.set(followX, 1.05, followZ);
    camera.position.lerp(goalPos.current, 0.1);
    const controls = controlsRef.current;
    if (controls) {
      controls.target.lerp(goalTarget.current, 0.12);
      controls.minDistance = preset.minDistance;
      controls.maxDistance = preset.maxDistance;
      controls.update();
    } else {
      camera.lookAt(goalTarget.current);
    }
  });

  return (
    <OrbitControls
      key={mode === 'follow' ? 'follow' : mode}
      ref={(node) => {
        controlsRef.current = node as unknown as OrbitApi | null;
        if (node && mode !== 'follow') {
          applyCameraPreset(camera, node as unknown as OrbitApi, mode);
        }
      }}
      makeDefault
      enablePan={false}
      enableZoom
      enableDamping
      dampingFactor={0.05}
      minPolarAngle={0.25}
      maxPolarAngle={Math.PI / 2 - 0.04}
      target={preset.target}
      minDistance={preset.minDistance}
      maxDistance={preset.maxDistance}
    />
  );
}

function SceneContent(
  props: WasteSegViewer3DProps & {
    onSceneReady: () => void;
    onFirstWave: () => void;
    showBackdrop: boolean;
  },
) {
  const {
    onSceneReady,
    onFirstWave,
    showBackdrop,
    cameraMode = 'overview',
    lighting = 'day',
    followX,
    followZ,
    ...envProps
  } = props;
  const isDay = lighting === 'day';
  const sky = isDay ? '#6ec0ea' : '#0c1424';
  const keyLight = isDay ? WASTE_SEG_SKY_SUN_POS : WASTE_SEG_SKY_MOON_POS;

  return (
    <>
      <color attach="background" args={[sky]} />
      {!isDay && <BrightNightStars count={4200} />}
      <fog attach="fog" args={[sky, 28, 70]} />
      <hemisphereLight
        args={[isDay ? '#f0e6d0' : '#3d5278', '#3a3f46', isDay ? 0.52 : 0.34]}
      />
      <ambientLight
        intensity={isDay ? 0.55 : 0.32}
        color={isDay ? '#ffffff' : '#c8d4f0'}
      />
      <directionalLight
        castShadow={isDay}
        intensity={isDay ? 1.35 : 0.45}
        position={keyLight}
        color={isDay ? '#fff4e0' : '#d8e4ff'}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-far={45}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
      />
      <Suspense fallback={null}>
        <WasteSegSky isDay={isDay} />
        <WasteSegEnvironment {...envProps} night={!isDay} showBackdrop={showBackdrop} />
        <SceneReadySignal onReady={onFirstWave} />
      </Suspense>
      <ContactShadows opacity={0.3} scale={28} blur={2.2} far={10} resolution={256} color="#3a3228" />
      <CameraRig mode={cameraMode} followX={followX} followZ={followZ} />
      <SceneReadySignal onReady={onSceneReady} />
    </>
  );
}

export function WasteSegViewer3D(props: WasteSegViewer3DProps) {
  const { coverVisible, markSceneReady, markFirstWaveReady, firstWaveReady } =
    useSimulationSceneGate({
      firstWaveTimeoutMs: 25000,
    });
  const cameraMode = props.cameraMode ?? 'overview';

  useSimulationAssetWaves(
    warmupWasteSegSimulationAssets,
    preloadWasteSegRestAssets,
    firstWaveReady,
    releaseWasteSegSimulationAssets,
  );

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl">
      <DiyCanvas
        shadows
        dpr={[1, 1.5]}
        camera={{
          position: CAMERAS.overview.position,
          fov: CAMERAS.overview.fov,
          near: 0.1,
          far: 200,
        }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
        onCreated={({ camera }) => {
          camera.lookAt(...CAMERAS.overview.target);
        }}
      >
        <SceneContent
          {...props}
          cameraMode={cameraMode}
          showBackdrop={!coverVisible}
          onSceneReady={markSceneReady}
          onFirstWave={markFirstWaveReady}
        />
      </DiyCanvas>
      <DiyModelsLoadingCover visible={coverVisible} />
    </div>
  );
}
