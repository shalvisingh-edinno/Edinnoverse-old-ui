'use client';

import { Suspense, useLayoutEffect, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { DiyModelsLoadingCover } from '@/features/diy/shared/DiyModelsLoadingCover';
import { DiyKtx2Support } from '@/features/diy/shared/models';
import { BrightNightStars } from '@/features/diy/shared/simulation/environment';
import {
  SceneReadySignal,
  useSimulationSceneGate,
} from '@/features/diy/shared/simulation/useSimulationSceneGate';
import { useSimulationAssetWaves } from '@/features/diy/shared/simulation/useSimulationAssetWaves';
import { CropRipenessEnvironment, type CropRipenessEnvironmentProps } from './CropRipenessEnvironment';
import { CropRipenessSky } from './CropRipenessSky';
import {
  CAMERAS,
  CROP_SKY_MOON_POS,
  CROP_SKY_SUN_POS,
  type CropCameraMode,
  type CropLighting,
} from './cropRipenessRuntime';
import {
  preloadCropRipenessRestAssets,
  releaseCropRipenessSimulationAssets,
  warmupCropRipenessSimulationAssets,
} from './preloadCropRipenessSimulationAssets';

export interface CropRipenessViewer3DProps extends CropRipenessEnvironmentProps {
  cameraMode: CropCameraMode;
  lighting: CropLighting;
  sceneBanner: string | null;
}

type OrbitApi = {
  target: THREE.Vector3;
  update: () => void;
  minDistance: number;
  maxDistance: number;
  minPolarAngle: number;
  maxPolarAngle: number;
};

function applyCameraPreset(camera: THREE.Camera, controls: OrbitApi | null, mode: CropCameraMode) {
  const preset = CAMERAS[mode];
  camera.position.set(...preset.position);
  if (camera instanceof THREE.PerspectiveCamera) {
    camera.fov = preset.fov;
    camera.updateProjectionMatrix();
  }
  camera.lookAt(...preset.target);
  if (!controls) return;
  controls.minPolarAngle = 0.12;
  controls.maxPolarAngle = Math.PI / 2 - 0.02;
  controls.minDistance = preset.minDistance;
  controls.maxDistance = preset.maxDistance;
  controls.target.set(...preset.target);
  if (controls.target.y < 0.4) controls.target.y = 0.4;
  controls.update();
}

function CameraRig({ mode }: { mode: CropCameraMode }) {
  const controlsRef = useRef<OrbitApi | null>(null);
  const { camera } = useThree();
  const preset = CAMERAS[mode];
  const presetKey = `${mode}:${preset.position.join(',')}:${preset.target.join(',')}:${preset.fov}`;

  useLayoutEffect(() => {
    applyCameraPreset(camera, controlsRef.current, mode);
  }, [camera, mode, presetKey]);

  return (
    <OrbitControls
      key={mode}
      ref={(node) => {
        controlsRef.current = node as unknown as OrbitApi | null;
      }}
      makeDefault
      enablePan
      enableZoom
      enableRotate
      enableDamping
      dampingFactor={0.08}
      target={preset.target}
      minDistance={preset.minDistance}
      maxDistance={preset.maxDistance}
      minPolarAngle={0.12}
      maxPolarAngle={Math.PI / 2 - 0.02}
    />
  );
}

function SceneContent(
  props: CropRipenessViewer3DProps & {
    onSceneReady: () => void;
    onFirstWave: () => void;
    showRest: boolean;
  },
) {
  const { cameraMode, lighting, onSceneReady, onFirstWave, showRest, sceneBanner: _banner, ...env } = props;
  const isDay = lighting === 'day';
  const sky = isDay ? '#87ceeb' : '#0c1424';
  const keyLight = isDay ? CROP_SKY_SUN_POS : CROP_SKY_MOON_POS;

  return (
    <>
      <DiyKtx2Support />
      <color attach="background" args={[sky]} />
      <BrightNightStars count={3800} visible={!isDay} />
      <ambientLight intensity={isDay ? 0.82 : 0.5} color={isDay ? '#fff8ee' : '#c8d4f0'} />
      <hemisphereLight
        args={[isDay ? '#d6eaf8' : '#3d5278', isDay ? '#8a7f6a' : '#1a1814', isDay ? 0.55 : 0.38]}
      />
      <directionalLight
        castShadow={isDay}
        intensity={isDay ? 1.28 : 0.5}
        position={keyLight}
        color={isDay ? '#fff4e0' : '#d8e4ff'}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-far={40}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
      />
      <directionalLight intensity={isDay ? 0.42 : 0.26} position={[-8, 10, 6]} color="#e3f2fd" />
      <Suspense fallback={null}>
        <CropRipenessEnvironment {...env} showRest={showRest} />
        <CropRipenessSky isDay={isDay} />
        <SceneReadySignal onReady={onFirstWave} />
      </Suspense>
      <ContactShadows
        position={[0, -0.2, 0]}
        opacity={isDay ? 0.18 : 0.12}
        scale={18}
        blur={2.4}
        far={4}
        frames={1}
        resolution={256}
        color="#1a2e14"
      />
      <CameraRig mode={cameraMode} />
      <SceneReadySignal onReady={onSceneReady} />
    </>
  );
}

export function CropRipenessViewer3D(props: CropRipenessViewer3DProps) {
  const { coverVisible, markSceneReady, markFirstWaveReady, firstWaveReady } = useSimulationSceneGate({
    firstWaveTimeoutMs: 12000,
  });

  useSimulationAssetWaves(
    warmupCropRipenessSimulationAssets,
    preloadCropRipenessRestAssets,
    firstWaveReady,
    releaseCropRipenessSimulationAssets,
  );

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{
          position: CAMERAS.packing.position,
          fov: CAMERAS.packing.fov,
          near: 0.1,
          far: 280,
        }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        onCreated={({ camera, gl }) => {
          camera.lookAt(...CAMERAS.packing.target);
          gl.toneMappingExposure = 1.1;
        }}
      >
        <SceneContent
          {...props}
          showRest={!coverVisible}
          onSceneReady={markSceneReady}
          onFirstWave={markFirstWaveReady}
        />
      </Canvas>
      <DiyModelsLoadingCover visible={coverVisible} />
      {props.sceneBanner ? (
        <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center px-3">
          <div className="rounded-xl border border-amber-300/50 bg-amber-950/85 px-4 py-2 text-xs font-black uppercase tracking-wide text-amber-100 shadow-lg">
            {props.sceneBanner}
          </div>
        </div>
      ) : null}
    </div>
  );
}
