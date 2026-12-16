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
import { TankEnvironment } from './TankEnvironment';
import { TankSky } from './TankSky';
import { TankSkyBirds } from './TankSkyBirds';
import { TankSkyClouds } from './TankSkyClouds';
import { TankStreetExtras } from './TankStreetExtras';
import {
  TANK_CLOSE_CAMERA,
  TANK_FOG_FAR,
  TANK_FOG_NEAR,
  TANK_FRONT_CAMERA,
  TANK_SKY_MOON_POS,
  TANK_SKY_SUN_POS,
  type TankCameraMode,
  type TankTimeOfDay,
} from './tankRuntime';
import {
  preloadTankRestAssets,
  releaseTankRestAssets,
  warmupTankSimulationAssets,
} from './preloadTankSimulationAssets';
import { getDiyShadowsEnabled } from '@/features/diy/shared/simulation/devicePerformanceTier';

export interface TankViewer3DProps {
  distanceCm: number;
  ledOn: boolean;
  buzzerOn: boolean;
  cameraMode: TankCameraMode;
  timeOfDay?: TankTimeOfDay;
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

/** Soft sky dome only — no hard ground ring / fog wall. */
function ParkEndSkyHaze({ color }: { color: string }) {
  return (
    <group name="park-end-haze">
      <mesh renderOrder={-10}>
        <sphereGeometry args={[170, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
        <meshBasicMaterial color={color} side={THREE.BackSide} depthWrite={false} fog={false} />
      </mesh>
      <mesh position={[0, 10, 0]} renderOrder={-7}>
        <cylinderGeometry args={[100, 130, 36, 48, 1, true]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.06}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function CameraRig({ mode }: { mode: TankCameraMode }) {
  const controlsRef = useRef<OrbitApi | null>(null);
  const { camera } = useThree();

  useLayoutEffect(() => {
    const preset = mode === 'tank' ? TANK_CLOSE_CAMERA : TANK_FRONT_CAMERA;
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
      dampingFactor={0.06}
      minDistance={TANK_FRONT_CAMERA.minDistance}
      maxDistance={TANK_FRONT_CAMERA.maxDistance}
      minPolarAngle={TANK_FRONT_CAMERA.minPolarAngle}
      maxPolarAngle={TANK_FRONT_CAMERA.maxPolarAngle}
      target={[-2, 1.8, -6]}
    />
  );
}

function SceneModels(
  props: TankViewer3DProps & {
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
  // Soft cloudy blue when raining — stay bright, not dark.
  const sky = raining
    ? isDay
      ? '#8eb6d0'
      : '#1a2438'
    : isDay
      ? '#87ceeb'
      : '#0c1424';
  const keyLight = isDay ? TANK_SKY_SUN_POS : TANK_SKY_MOON_POS;

  useEffect(() => {
    onFirstWave();
  }, [onFirstWave]);

  return (
    <>
      <color attach="background" args={[sky]} />
      <ParkEndSkyHaze color={sky} />
      <BrightNightStars count={1400} visible={!isDay} />
      <fog attach="fog" args={[sky, TANK_FOG_NEAR, TANK_FOG_FAR]} />
      <ambientLight
        intensity={raining ? (isDay ? 0.62 : 0.34) : isDay ? 0.58 : 0.36}
        color={isDay ? '#ffffff' : '#c8d4f0'}
      />
      {/* Props, not args — args changes rebuild the light on every toggle. */}
      <hemisphereLight
        color={raining ? '#c5d8e8' : isDay ? '#cfe9fb' : '#3d5278'}
        groundColor={isDay ? '#5a7a4a' : '#1a1814'}
        intensity={raining ? 0.58 : isDay ? 0.55 : 0.36}
      />
      <directionalLight
        castShadow={getDiyShadowsEnabled()}
        intensity={raining ? (isDay ? 1.05 : 0.4) : isDay ? 1.35 : 0.48}
        position={keyLight}
        color={isDay ? '#fff4e0' : '#d8e4ff'}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-far={90}
        shadow-camera-left={-40}
        shadow-camera-right={40}
        shadow-camera-top={40}
        shadow-camera-bottom={-40}
      />
      <Suspense fallback={null}>
        {/* Sun + moon stay mounted; Night only toggles visibility (fast). */}
        <TankSky showSun={isDay && !raining} showMoon={!isDay} />
      </Suspense>
      <TankEnvironment {...env} night={!isDay} raining={raining} onMainReady={onSceneReady} />
      {sceneReady ? (
        <>
          {/* Clouds/birds stay mounted and toggle visibility; own Suspense so a
              cloud load can never hide the sun/moon lights above. */}
          <Suspense fallback={null}>
            <TankSkyClouds visible={isDay && raining} />
          </Suspense>
          <Suspense fallback={null}>
            <TankSkyBirds visible={isDay && !raining} />
            <TankStreetExtras />
          </Suspense>
        </>
      ) : null}
      <CameraRig mode={cameraMode} />
    </>
  );
}

export function TankViewer3D(props: TankViewer3DProps) {
  const { coverVisible, markSceneReady, markFirstWaveReady, sceneReady, firstWaveReady } =
    useSimulationSceneGate({
      firstWaveTimeoutMs: 18000,
    });

  useSimulationAssetWaves(
    warmupTankSimulationAssets,
    preloadTankRestAssets,
    firstWaveReady,
    releaseTankRestAssets,
  );

  return (
    <div className="relative h-full min-h-0 w-full flex-1 overflow-hidden">
      <DiyCanvas
        style={{ width: '100%', height: '100%' }}
        shadows
        dpr={[1, 1.5]}
        gl={{ antialias: true, powerPreference: 'high-performance', stencil: true }}
        camera={{
          position: TANK_FRONT_CAMERA.position,
          fov: TANK_FRONT_CAMERA.fov,
          near: 0.1,
          far: 280,
        }}
        onCreated={({ camera, gl }) => {
          camera.lookAt(...TANK_FRONT_CAMERA.target);
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 0.88;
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
      <DiyModelsLoadingCover visible={coverVisible} accent="#34d399" />
    </div>
  );
}
