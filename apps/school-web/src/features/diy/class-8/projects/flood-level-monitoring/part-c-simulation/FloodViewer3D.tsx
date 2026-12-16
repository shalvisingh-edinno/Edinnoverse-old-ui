'use client';

import { Suspense, useEffect, useLayoutEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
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
import { FloodEnvironment } from './FloodEnvironment';
import { FloodSky } from './FloodSky';
import {
  FLOOD_CANAL_CAMERA,
  FLOOD_FRONT_CAMERA,
  FLOOD_LIFEGUARD_CAMERA,
  FLOOD_SENSOR_CAMERA,
  FLOOD_SKY_MOON_POS,
  FLOOD_SKY_SUN_POS,
  type FloodCameraMode,
  type FloodGuardMode,
  type FloodTimeOfDay,
} from './floodRuntime';
import {
  preloadFloodRestAssets,
  releaseFloodRestAssets,
  warmupFloodSimulationAssets,
} from './preloadFloodSimulationAssets';
import { getDiyShadowsEnabled } from '@/features/diy/shared/simulation/devicePerformanceTier';

export interface FloodViewer3DProps {
  distanceCm: number;
  greenOn: boolean;
  yellowOn: boolean;
  redOn: boolean;
  buzzerOn: boolean;
  cameraMode: FloodCameraMode;
  timeOfDay?: FloodTimeOfDay;
  raining?: boolean;
  lowWave?: boolean;
  highWave?: boolean;
  floodCoverage?: number;
  peopleFlee?: boolean;
  peopleRunHard?: boolean;
  guardMode?: FloodGuardMode;
  cameraShake?: number;
  sirenOn?: boolean;
  muted?: boolean;
  stormSeed?: number;
  missionBurst?: boolean;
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

function cameraPreset(mode: FloodCameraMode) {
  if (mode === 'sensor') return FLOOD_SENSOR_CAMERA;
  if (mode === 'lifeguard') return FLOOD_LIFEGUARD_CAMERA;
  if (mode === 'canal') return FLOOD_CANAL_CAMERA;
  return FLOOD_FRONT_CAMERA;
}

function CameraRig({
  mode,
  shake = 0,
}: {
  mode: FloodCameraMode;
  shake?: number;
}) {
  const controlsRef = useRef<OrbitApi | null>(null);
  const { camera } = useThree();
  const basePos = useRef(new THREE.Vector3());

  useLayoutEffect(() => {
    const preset = cameraPreset(mode);
    camera.position.set(...preset.position);
    basePos.current.set(...preset.position);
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

  useFrame((state) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const preset = cameraPreset(mode);
    if (shake > 0.05) {
      const t = state.clock.elapsedTime;
      const amp = 0.08 * shake;
      camera.position.set(
        basePos.current.x + Math.sin(t * 55) * amp,
        basePos.current.y + Math.cos(t * 48) * amp * 0.7,
        basePos.current.z + Math.sin(t * 62) * amp * 0.5,
      );
    }
    const dist = camera.position.distanceTo(controls.target);
    if (dist > preset.maxDistance) {
      const dir = camera.position.clone().sub(controls.target).normalize();
      camera.position.copy(controls.target).addScaledVector(dir, preset.maxDistance);
    }
    controls.update();
  });

  return (
    <OrbitControls
      ref={controlsRef as never}
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      minDistance={FLOOD_FRONT_CAMERA.minDistance}
      maxDistance={FLOOD_FRONT_CAMERA.maxDistance}
      minPolarAngle={FLOOD_FRONT_CAMERA.minPolarAngle}
      maxPolarAngle={FLOOD_FRONT_CAMERA.maxPolarAngle}
    />
  );
}

function ToneMapping({ isDay }: { isDay: boolean }) {
  const { gl } = useThree();
  useEffect(() => {
    gl.toneMappingExposure = isDay ? 1.2 : 1.0;
  }, [gl, isDay]);
  return null;
}

function LightningFlash({
  raining,
  muted,
  stormSeed = 0.5,
}: {
  raining: boolean;
  muted: boolean;
  stormSeed?: number;
}) {
  const { gl } = useThree();
  const nextFlash = useRef(2 + stormSeed * 4);
  const flashRef = useRef<THREE.AmbientLight>(null);
  const flashLeft = useRef(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const a = new Audio('/sounds/flood-level-monitoring/rain.mp3');
    a.volume = 0;
    audioRef.current = a;
    return () => {
      a.pause();
      audioRef.current = null;
    };
  }, []);

  useFrame((_, dt) => {
    if (!raining) {
      flashLeft.current = 0;
      if (flashRef.current) flashRef.current.intensity = 0;
      return;
    }
    nextFlash.current -= dt;
    if (nextFlash.current <= 0) {
      flashLeft.current = 0.12 + stormSeed * 0.08;
      nextFlash.current = 3.5 + stormSeed * 6 + Math.random() * 4;
      if (!muted) {
        window.setTimeout(() => {
          const a = audioRef.current;
          if (!a) return;
          a.currentTime = 0;
          a.volume = 0.35;
          void a.play().catch(() => undefined);
          window.setTimeout(() => {
            a.pause();
          }, 400);
        }, 280 + stormSeed * 200);
      }
    }
    if (flashLeft.current > 0) {
      flashLeft.current -= dt;
      gl.setClearColor('#dbeafe', 1);
    }
    // Drive the flash by intensity, never by mounting.
    if (flashRef.current) {
      flashRef.current.intensity = raining && flashLeft.current > 0 ? 2.8 : 0;
    }
  });

  /*
   * Stays mounted. Returning null between strikes meant this light left and
   * rejoined the scene on every flash — and numHemiLights/ambient participates
   * in each material's shader program cache key, so every lightning strike
   * could force a full shader recompile mid-storm.
   */
  return <ambientLight ref={flashRef} intensity={0} color="#e8f1ff" />;
}

function MissionBurst({ active }: { active: boolean }) {
  const points = useRef<THREE.Points>(null);
  const life = useRef(0);

  useEffect(() => {
    if (active) life.current = 1.4;
  }, [active]);

  useFrame((_, dt) => {
    if (!points.current || life.current <= 0) return;
    life.current -= dt;
    const mat = points.current.material as THREE.PointsMaterial;
    mat.opacity = Math.max(0, life.current / 1.4);
    points.current.rotation.y += dt * 0.8;
    points.current.position.y += dt * 0.6;
  });

  const positions = useRef<Float32Array>();
  if (!positions.current) {
    const arr = new Float32Array(180);
    for (let i = 0; i < 60; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 8;
      arr[i * 3 + 1] = Math.random() * 4;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 8;
    }
    positions.current = arr;
  }

  if (!active && life.current <= 0) return null;

  return (
    <points ref={points} position={[8, 2, 4]}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions.current, 3]}
        />
      </bufferGeometry>
      <pointsMaterial color="#7dd3fc" size={0.18} transparent opacity={0.9} depthWrite={false} />
    </points>
  );
}

function SceneModels(
  props: FloodViewer3DProps & {
    onFirstWave: () => void;
    onSceneReady: () => void;
    deferredScenery: boolean;
  },
) {
  const {
    onFirstWave,
    onSceneReady,
    deferredScenery,
    timeOfDay = 'day',
    cameraMode,
    cameraShake = 0,
    stormSeed = 0.5,
    missionBurst = false,
    ...env
  } = props;
  const isDay = timeOfDay === 'day';
  const raining = Boolean(props.raining);
  const peopleFlee = Boolean(props.peopleFlee);
  const peopleRunHard = Boolean(props.peopleRunHard);
  const sky = raining ? (isDay ? '#5f7388' : '#0a1018') : isDay ? '#5eb6e8' : '#0c1424';
  const keyLight = isDay ? FLOOD_SKY_SUN_POS : FLOOD_SKY_MOON_POS;
  // Night Watch: keep ambient low so LEDs / meter read as the brightest signals.
  const nightAmbient = raining ? 0.18 : 0.22;
  const nightKey = raining ? 0.22 : 0.32;

  useEffect(() => {
    onFirstWave();
  }, [onFirstWave]);

  return (
    <>
      <color attach="background" args={[sky]} />
      <ToneMapping isDay={isDay && !raining} />
      <BrightNightStars count={4200} visible={!isDay} />
      <fog attach="fog" args={[sky, raining ? 48 : 52, raining ? 92 : 98]} />
      <ambientLight
        intensity={raining ? (isDay ? 0.4 : nightAmbient) : isDay ? 0.58 : nightAmbient}
        color={isDay ? '#ffffff' : '#9eb0d0'}
      />
      {/* Props, not args — args changes rebuild the light on every toggle. */}
      <hemisphereLight
        color={raining ? '#8fa6ba' : isDay ? '#cfe9fb' : '#2a3a58'}
        groundColor={isDay ? '#6a7a55' : '#12110e'}
        intensity={raining ? 0.4 : isDay ? 0.55 : 0.28}
      />
      <directionalLight
        castShadow={getDiyShadowsEnabled()}
        intensity={raining ? (isDay ? 0.7 : nightKey) : isDay ? 1.45 : nightKey}
        position={keyLight}
        color={isDay ? '#fff4e0' : '#c5d4f5'}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-far={80}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
      />
      <directionalLight
        intensity={raining ? (isDay ? 0.28 : 0.12) : isDay ? 0.4 : 0.14}
        position={isDay ? [-10, 12, 6] : [8, 10, 6]}
        color={isDay ? '#e3f2fd' : '#7a8eb0'}
      />
      <Suspense fallback={null}>
        <FloodSky isDay={isDay} raining={raining} loadClouds={deferredScenery} />
      </Suspense>
      <LightningFlash raining={raining} muted={Boolean(props.muted)} stormSeed={stormSeed} />
      <FloodEnvironment
        {...env}
        night={!isDay}
        raining={raining}
        peopleFlee={peopleFlee}
        peopleRunHard={peopleRunHard}
        deferredScenery={deferredScenery}
      />
      <MissionBurst active={missionBurst} />
      <CameraRig mode={cameraMode} shake={cameraShake} />
      <SceneReadySignal onReady={onSceneReady} />
    </>
  );
}

export function FloodViewer3D(props: FloodViewer3DProps) {
  const { coverVisible, markSceneReady, markFirstWaveReady, firstWaveReady } = useSimulationSceneGate({
    firstWaveTimeoutMs: 12000,
  });

  useSimulationAssetWaves(
    warmupFloodSimulationAssets,
    preloadFloodRestAssets,
    firstWaveReady,
    releaseFloodRestAssets,
  );

  return (
    <div className="relative h-full min-h-0 w-full flex-1 overflow-hidden">
      <DiyCanvas
        style={{ width: '100%', height: '100%' }}
        shadows
        dpr={[1, 1.5]}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        camera={{
          position: FLOOD_FRONT_CAMERA.position,
          fov: FLOOD_FRONT_CAMERA.fov,
          near: 0.2,
          far: 220,
        }}
        onCreated={({ camera, gl }) => {
          camera.lookAt(...FLOOD_FRONT_CAMERA.target);
          gl.toneMappingExposure = 1.2;
        }}
      >
        <Suspense fallback={null}>
          <SceneModels
            {...props}
            // Was a constant `true`, which mounted the "deferred" scenery at t=0
            // alongside the first wave. Everything it gates has its own Suspense.
            deferredScenery={!coverVisible}
            onFirstWave={markFirstWaveReady}
            onSceneReady={markSceneReady}
          />
        </Suspense>
      </DiyCanvas>
      <DiyModelsLoadingCover visible={coverVisible} accent="#60a5fa" />
    </div>
  );
}
