'use client';

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useAnimations } from '@react-three/drei';

import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { fitGltfClone } from '@/features/diy/shared/simulation/environment';
import { ENGINE_MODELS } from './engineAssets';
import { EngineCabinCircuit } from './EngineCabinCircuit';
import {
  CAR_START,
  MODEL_FIT,
  ROAD_SEGMENTS,
  type EngineStoryStep,
} from './engineRuntime';
import { useDiyGltf, useDiyCharacter } from '@/features/diy/shared/models';
import { SceneReadySignal } from '@/features/diy/shared/simulation/useSimulationSceneGate';

/** Spawn for Entering Car FBX — root motion: open door → sit. Planted on ground. */
const ENTER_ORIGIN = new THREE.Vector3(1.7, -0.06, 0.2);
const CABIN_DROP = 0.85;
const IN_CAR_HEIGHT = 1.28;
/**
 * Driver seat in Opel local space (hood is +Z after fit).
 * Low + rearward so she sits in the cabin, not on the hood.
 */
const SEAT_LOCAL: [number, number, number] = [0.36, -0.48, -0.42];
/**
 * Exit starts IN the seat (same side as enter). Root motion of Exiting Car
 * walks her out the door — do not spawn already outside.
 * Start on / near ground; DriverPerson lifts her as she steps out.
 */
const EXIT_LOCAL: [number, number, number] = [0.36, -0.02, -0.38];
/** How high she rises above ground once clear of the door. */
const EXIT_LIFT = 0.34;
/** Face car forward while seated. */
const SEAT_YAW = Math.PI;
/** Exit facing — keep this; do not change direction. */
const EXIT_YAW = 0;

function personWorldPos(
  carPosition: [number, number, number],
  carYaw: number,
  local: THREE.Vector3,
): [number, number, number] {
  const offset = local.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), carYaw);
  return [
    carPosition[0] + offset.x,
    carPosition[1] + offset.y,
    carPosition[2] + offset.z,
  ];
}

function HighwayRoad() {
  const { scene } = useDiyGltf(ENGINE_MODELS.road);
  const tiles = useMemo(
    () =>
      ROAD_SEGMENTS.map((seg) => ({
        ...seg,
        object: fitGltfClone(scene, MODEL_FIT.road, {
          castShadow: false,
          receiveShadow: true,
        }),
      })),
    [scene],
  );

  return (
    <group name="highway-road">
      {tiles.map((t) => (
        <group key={t.key} position={t.position}>
          <primitive object={t.object} />
        </group>
      ))}
    </group>
  );
}

/** Take 001: doors + hood open ~12.0→12.5s (matches Sketchfab open pose). */
const DOOR_OPEN_START = 11.95;
const DOOR_OPEN_POSE = 12.508;

function brightenOpelMaterials(root: THREE.Object3D) {
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const raw of mats) {
      const m = raw as THREE.MeshStandardMaterial;
      if (!m || !('color' in m)) continue;
      if (m.map) {
        m.map.colorSpace = THREE.SRGBColorSpace;
        m.map.anisotropy = 4;
      }
      if (m.emissiveMap) {
        m.emissiveMap.colorSpace = THREE.SRGBColorSpace;
        // bodyMAT ships with emissive texture for paint punch — keep it visible
        m.emissiveIntensity = Math.max(m.emissiveIntensity || 0, 0.85);
      }
      const name = (m.name || '').toLowerCase();
      if (name.includes('body') || name.includes('matte')) {
        m.color.multiplyScalar(1.12);
        m.envMapIntensity = 1.4;
        if (typeof m.roughness === 'number') m.roughness = Math.max(0.18, m.roughness * 0.85);
      }
      if (name.includes('glass')) {
        m.transparent = true;
        m.opacity = Math.min(m.opacity || 0.7, 0.55);
      }
      m.needsUpdate = true;
    }
  });
}

/**
 * Opel GT — play authored Take 001 for door + hood (same as the real GLB open pose).
 * Mixer is bound to the clone so gates actually move. Holds open; reverse-closes.
 */
function OpelCar({
  doorOpen,
}: {
  doorOpen: boolean;
}) {
  const phaseRef = useRef<'closed' | 'opening' | 'open' | 'closing'>('closed');
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const actionRef = useRef<THREE.AnimationAction | null>(null);
  const { scene, animations } = useDiyGltf(ENGINE_MODELS.car);

  const car = useMemo(() => {
    const root = skeletonClone(scene);
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    root.scale.set(1, 1, 1);
    root.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const longest = Math.max(size.x, size.y, size.z, 0.01);
    root.scale.setScalar(MODEL_FIT.car / longest);
    root.updateMatrixWorld(true);

    const box2 = new THREE.Box3().setFromObject(root);
    const center = box2.getCenter(new THREE.Vector3());
    root.position.x -= center.x;
    root.position.z -= center.z;
    root.position.y -= box2.min.y;

    brightenOpelMaterials(root);
    return root;
  }, [scene]);

  useEffect(() => {
    const mixer = new THREE.AnimationMixer(car);
    const clip = animations?.[0];
    mixerRef.current = mixer;
    if (!clip) {
      actionRef.current = null;
      return () => {
        mixer.stopAllAction();
        mixerRef.current = null;
      };
    }
    const action = mixer.clipAction(clip);
    action.enabled = true;
    action.setLoop(THREE.LoopOnce, 1);
    action.clampWhenFinished = true;
    action.play();
    action.paused = true;
    action.time = 0;
    actionRef.current = action;
    phaseRef.current = 'closed';
    return () => {
      mixer.stopAllAction();
      mixerRef.current = null;
      actionRef.current = null;
    };
  }, [car, animations]);

  useEffect(() => {
    const action = actionRef.current;
    if (!action) return;

    if (doorOpen) {
      if (phaseRef.current === 'open' || phaseRef.current === 'opening') return;
      phaseRef.current = 'opening';
      action.time = DOOR_OPEN_START;
      action.timeScale = 12;
      action.paused = false;
    } else {
      if (phaseRef.current === 'closed') {
        action.time = 0;
        action.paused = true;
        return;
      }
      if (phaseRef.current === 'closing') return;
      phaseRef.current = 'closing';
      action.time = DOOR_OPEN_POSE;
      action.timeScale = -12;
      action.paused = false;
    }
  }, [doorOpen, car]);

  useFrame((_, delta) => {
    const mixer = mixerRef.current;
    const action = actionRef.current;
    if (mixer) mixer.update(delta);
    if (!action) return;

    if (phaseRef.current === 'opening') {
      if (action.time >= DOOR_OPEN_POSE) {
        action.time = DOOR_OPEN_POSE;
        action.paused = true;
        action.timeScale = 1;
        phaseRef.current = 'open';
      }
    } else if (phaseRef.current === 'closing') {
      if (action.time <= DOOR_OPEN_START) {
        action.time = 0;
        action.paused = true;
        action.timeScale = 1;
        phaseRef.current = 'closed';
      }
    } else if (phaseRef.current === 'open') {
      action.time = DOOR_OPEN_POSE;
      action.paused = true;
    } else {
      action.time = 0;
      action.paused = true;
    }
  });

  return <primitive object={car} />;
}

function fitPerson(source: THREE.Object3D, height: number, keepRootXZ = false) {
  const root = skeletonClone(source);
  root.position.set(0, 0, 0);
  root.rotation.set(0, 0, 0);
  root.scale.set(1, 1, 1);
  root.updateMatrixWorld(true);
  root.traverse((child) => {
    const skinned = child as THREE.SkinnedMesh;
    if (skinned.isSkinnedMesh) skinned.skeleton?.bones.forEach((b) => b.updateMatrixWorld(true));
  });
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  root.scale.setScalar(height / Math.max(size.y, 0.01));
  root.updateMatrixWorld(true);
  const box2 = new THREE.Box3().setFromObject(root);
  // Keep authored XZ for Mixamo root motion (door → seat); only plant on ground.
  if (!keepRootXZ) {
    const center = box2.getCenter(new THREE.Vector3());
    root.position.x -= center.x;
    root.position.z -= center.z;
  }
  root.position.y -= box2.min.y;
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.frustumCulled = false;
  });
  return root;
}

function DriverPerson({
  url,
  playing,
  position,
  yaw,
  /** Keep Mixamo root motion (door open → sit / sit → exit). */
  keepPositions = true,
  /** Drop into cabin by end of clip (enter) or start sunk (exit). */
  cabinDrop = 0,
  cabinMode = 'enter',
  /** When not playing, hold the last frame (seated) instead of frame 0. */
  holdEnd = false,
  /** Exit only: rise this much above start Y as she steps out. */
  exitLift = 0,
  height = MODEL_FIT.personHeight,
  onComplete,
  onProgress,
}: {
  url: string;
  playing: boolean;
  position: [number, number, number];
  yaw: number;
  keepPositions?: boolean;
  cabinDrop?: number;
  cabinMode?: 'enter' | 'exit';
  holdEnd?: boolean;
  exitLift?: number;
  height?: number;
  onComplete?: () => void;
  /** 0–1 clip progress while playing. */
  onProgress?: (t: number) => void;
}) {
  const fbx = useDiyCharacter(url);
  const groupRef = useRef<THREE.Group>(null);
  const sinkRef = useRef<THREE.Group>(null);
  const doneRef = useRef(false);
  const person = useMemo(
    () => fitPerson(fbx, height, keepPositions),
    [fbx, height, keepPositions],
  );
  const clips = useMemo(() => {
    const list = fbx.animations ?? [];
    return list.map((clip, i) => {
      const tracks = keepPositions
        ? clip.tracks
        : clip.tracks.filter((t) => !t.name.toLowerCase().endsWith('.position'));
      return new THREE.AnimationClip(clip.name || `driver_${i}`, clip.duration, tracks);
    });
  }, [fbx.animations, keepPositions]);
  const { actions } = useAnimations(clips, groupRef);

  useEffect(() => {
    doneRef.current = false;
    const first = Object.values(actions)[0];
    if (!first) {
      if (playing) onComplete?.();
      return;
    }
    if (playing) {
      first.reset().fadeIn(0.05).play();
      first.setLoop(THREE.LoopOnce, 1);
      first.clampWhenFinished = true;
      first.timeScale = 1;
    } else {
      first.stop();
      first.reset();
      const dur = first.getClip().duration;
      first.time = holdEnd ? Math.max(0, dur - 0.02) : 0;
      first.paused = true;
      first.play();
      first.paused = true;
    }
  }, [actions, playing, holdEnd, onComplete]);

  useFrame(() => {
    const sink = sinkRef.current;
    if (sink) {
      if (cabinMode === 'exit' && exitLift > 0) {
        // Start on ground; lift above asphalt as she clears the door.
        if (!playing) {
          sink.position.y = 0;
        } else {
          const first = Object.values(actions)[0];
          if (first) {
            const dur = Math.max(first.getClip().duration, 0.001);
            const t = Math.min(1, first.time / dur);
            const liftT = Math.max(0, (t - 0.2) / 0.8);
            sink.position.y = exitLift * liftT * liftT;
          }
        }
      } else if (cabinDrop > 0) {
        if (!playing) {
          sink.position.y =
            holdEnd || cabinMode === 'exit' ? -cabinDrop : cabinMode === 'enter' ? 0 : -cabinDrop;
        } else {
          const first = Object.values(actions)[0];
          if (first) {
            const dur = Math.max(first.getClip().duration, 0.001);
            const t = Math.min(1, first.time / dur);
            const seatT =
              cabinMode === 'enter'
                ? Math.max(0, (t - 0.15) / 0.85)
                : Math.max(0, 1 - (t - 0.15) / 0.85);
            const eased = seatT * seatT;
            sink.position.y = -cabinDrop * eased;
          }
        }
      }
    }

    if (!playing || doneRef.current) return;
    const first = Object.values(actions)[0];
    if (!first) return;
    const dur = Math.max(first.getClip().duration, 0.001);
    onProgress?.(Math.min(1, first.time / dur));
    if (first.time >= dur - 0.05) {
      doneRef.current = true;
      onProgress?.(1);
      onComplete?.();
    }
  });

  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <group ref={sinkRef}>
        <group ref={groupRef}>
          <primitive object={person} />
        </group>
      </group>
    </group>
  );
}

function SteamPuff({ active }: { active: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.visible = active;
    if (!active) return;
    const t = clock.elapsedTime;
    ref.current.position.y = 1.15 + Math.sin(t * 2) * 0.08;
    ref.current.scale.setScalar(0.35 + Math.sin(t * 3) * 0.06);
  });
  return (
    <mesh ref={ref} position={[0.35, 1.15, 1.4]} visible={false}>
      <sphereGeometry args={[0.35, 10, 10]} />
      <meshStandardMaterial color="#e8eef5" transparent opacity={0.45} depthWrite={false} />
    </mesh>
  );
}

export interface EngineActorsProps {
  storyStep: EngineStoryStep;
  carPosition: [number, number, number];
  carYaw: number;
  overheating: boolean;
  /** Part B warning LED — blinks on the in-car circuit when true. */
  ledOn: boolean;
  buzzerOn: boolean;
  doorOpen: boolean;
  personAnimating: boolean;
  onEnterComplete: () => void;
  onExitComplete: () => void;
  /** Sync Opel door to Entering/Exiting Car FBX progress (0–1). */
  onPersonProgress?: (t: number) => void;
  /** Fires once the road and car have loaded — the first view's content. */
  onRoadReady?: () => void;
}

export function EngineActors({
  storyStep,
  carPosition,
  carYaw,
  overheating,
  ledOn,
  buzzerOn,
  doorOpen,
  personAnimating,
  onEnterComplete,
  onExitComplete,
  onPersonProgress,
  onRoadReady,
}: EngineActorsProps) {
  const enterOrigin = personWorldPos(carPosition, carYaw, ENTER_ORIGIN);
  const enterYaw = carYaw + Math.PI * 0.5 + Math.PI;

  const showIdleOutside =
    (storyStep === 'outside' || storyStep === 'cooldown') && !personAnimating;
  const showEntering = storyStep === 'entering';
  const showExiting = storyStep === 'exiting';
  /** Stay seated in cabin after enter until she exits (ready → drive → stop). */
  const showSeated =
    storyStep === 'ready' || storyStep === 'driving' || storyStep === 'stopped';

  return (
    <>
      {/* Road + car — own Suspense so driver FBX never blanks the highway */}
      <Suspense fallback={null}>
        <HighwayRoad />
        <group position={carPosition} rotation={[0, carYaw, 0]}>
          <OpelCar doorOpen={doorOpen} />
          <SteamPuff active={overheating} />
          <Suspense fallback={null}>
            <EngineCabinCircuit ledOn={ledOn} buzzerOn={buzzerOn} />
          </Suspense>
        </group>
        {/* Inside this boundary, so the loading cover waits for the road and car
            rather than lifting on bare ground while they download. */}
        {onRoadReady ? <SceneReadySignal onReady={onRoadReady} /> : null}
      </Suspense>

      {/*
        Keep both driver FBX in the tree (hidden) so Enter/Exit never hit a loading gate.
      */}
      <Suspense fallback={null}>
        <group visible={false} position={[0, -50, 0]}>
          <DriverPerson
            url={ENGINE_MODELS.entering}
            playing={false}
            position={[0, 0, 0]}
            yaw={0}
            keepPositions={false}
          />
          <DriverPerson
            url={ENGINE_MODELS.exiting}
            playing={false}
            position={[0, 0, 0]}
            yaw={0}
            keepPositions={false}
          />
        </group>

        <group position={carPosition} rotation={[0, carYaw, 0]}>
          {showSeated ? (
            <group position={SEAT_LOCAL} rotation={[0, SEAT_YAW, 0]}>
              <DriverPerson
                url={ENGINE_MODELS.exiting}
                playing={false}
                position={[0, 0, 0]}
                yaw={0}
                keepPositions={false}
                cabinDrop={0}
                height={IN_CAR_HEIGHT}
              />
            </group>
          ) : null}

          {showExiting ? (
            <group position={EXIT_LOCAL} rotation={[0, EXIT_YAW, 0]}>
              <DriverPerson
                url={ENGINE_MODELS.exiting}
                playing={personAnimating}
                position={[0, 0, 0]}
                yaw={0}
                keepPositions
                cabinDrop={0}
                cabinMode="exit"
                exitLift={EXIT_LIFT}
                height={IN_CAR_HEIGHT}
                onProgress={onPersonProgress}
                onComplete={personAnimating ? onExitComplete : undefined}
              />
            </group>
          ) : null}
        </group>

        {showIdleOutside ? (
          <DriverPerson
            url={ENGINE_MODELS.entering}
            playing={false}
            position={enterOrigin}
            yaw={enterYaw}
            keepPositions={false}
          />
        ) : null}

        {showEntering ? (
          <DriverPerson
            url={ENGINE_MODELS.entering}
            playing={personAnimating}
            position={enterOrigin}
            yaw={enterYaw}
            keepPositions
            cabinDrop={CABIN_DROP}
            cabinMode="enter"
            height={IN_CAR_HEIGHT}
            onProgress={onPersonProgress}
            onComplete={personAnimating ? onEnterComplete : undefined}
          />
        ) : null}
      </Suspense>

      {storyStep === 'outside' || storyStep === 'cooldown' ? (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[CAR_START.position[0], 0.04, CAR_START.position[2]]}
        >
          <circleGeometry args={[2.2, 20]} />
          <meshBasicMaterial color="#000" transparent opacity={0.14} depthWrite={false} />
        </mesh>
      ) : null}
    </>
  );
}
