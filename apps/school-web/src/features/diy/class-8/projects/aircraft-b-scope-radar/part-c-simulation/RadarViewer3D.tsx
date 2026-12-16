'use client';

import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { DiyCanvas } from '@/features/diy/shared/simulation/DiyCanvas';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { DiyModelsLoadingCover } from '@/features/diy/shared/DiyModelsLoadingCover';
import {
  SceneReadySignal,
  useSimulationSceneGate,
} from '@/features/diy/shared/simulation/useSimulationSceneGate';
import { useSimulationAssetWaves } from '@/features/diy/shared/simulation/useSimulationAssetWaves';
import { fitGltfClone } from '@/features/diy/shared/simulation/environment';
import { RadarEnvironment } from './RadarEnvironment';
import { RADAR_MODELS } from './radarAssets';
import {
  COCKPIT_SEAT_LOCAL,
  cockpitHidePlaneKey,
  MODEL_FIT,
  RADAR_FRONT_CAMERA,
  RADAR_SIDE_CAMERA,
  RADAR_TOWER_CAMERA,
  type PlanePose,
  type RadarCameraMode,
  type RadarStoryStep,
} from './radarRuntime';
import {
  preloadRadarRestAssets,
  releaseRadarRestAssets,
  warmupRadarSimulationAssets,
} from './preloadRadarSimulationAssets';
import { useDiyGltf } from '@/features/diy/shared/models';

export interface RadarViewer3DProps {
  cameraMode: RadarCameraMode;
  storyStep: RadarStoryStep;
  servoDeg: number;
  scanning: boolean;
  alert: boolean;
  planes: PlanePose[];
  cloudsActive?: boolean;
  cloudDir?: 'top' | 'left' | 'right';
}

type OrbitApi = {
  target: THREE.Vector3;
  update: () => void;
  enabled: boolean;
  minDistance: number;
  maxDistance: number;
  minPolarAngle: number;
  maxPolarAngle: number;
  minAzimuthAngle: number;
  maxAzimuthAngle: number;
};

const ORBIT_LIMITS = {
  minPolar: 0.12,
  maxPolar: Math.PI / 2.02,
} as const;

function cameraPreset(mode: RadarCameraMode) {
  if (mode === 'tower') return RADAR_TOWER_CAMERA;
  if (mode === 'side') return RADAR_SIDE_CAMERA;
  // follow1 / follow2 use front distance limits; position is driven per-frame
  return RADAR_FRONT_CAMERA;
}

function isCockpitMode(mode: RadarCameraMode) {
  return mode === 'cockpit1' || mode === 'cockpit2';
}

function isFollowMode(mode: RadarCameraMode) {
  return mode === 'follow1' || mode === 'follow2';
}

/** Chase / focus — target follows the plane; orbit/zoom stay free for the learner. */
const FOLLOW_CAM = {
  back: 16,
  up: 7,
  lookUp: 1.2,
  targetLerp: 0.14,
  minDistance: 4,
  maxDistance: 70,
} as const;

/**
 * DIY kit glued to the X-Wing console screen (child of cockpit GLB group).
 * Local coords are relative to the fitted cockpit mesh root.
 */
function CockpitDiyCircuit({
  alert,
  lit,
  lightRef,
}: {
  alert: boolean;
  lit: boolean;
  /** Lives in the always-visible cockpit light group — see CockpitSeatShell. */
  lightRef: RefObject<THREE.PointLight>;
}) {
  const ledRef = useRef<THREE.MeshStandardMaterial>(null);
  const oledRef = useRef<THREE.MeshStandardMaterial>(null);
  const { scene: arduinoScene } = useDiyGltf('/models/common/arduino-uno.glb');

  const arduino = useMemo(() => {
    const root = arduinoScene.clone(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const longest = Math.max(size.x, size.y, size.z) || 1;
    root.scale.setScalar(0.1 / longest);
    root.updateMatrixWorld(true);
    const box2 = new THREE.Box3().setFromObject(root);
    const c = box2.getCenter(new THREE.Vector3());
    root.position.set(-c.x, -box2.min.y, -c.z);
    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) mesh.frustumCulled = false;
    });
    return root;
  }, [arduinoScene]);

  useFrame(({ clock }) => {
    // Hard red blink when planes are too close
    const blink = alert && Math.sin(clock.elapsedTime * 18) > -0.15;
    if (ledRef.current) {
      ledRef.current.color.set(blink ? '#ff0000' : alert ? '#ff1744' : '#69f0ae');
      ledRef.current.emissive.set(blink ? '#ff0000' : alert ? '#ff1744' : '#00c853');
      ledRef.current.emissiveIntensity = blink ? 4.5 : alert ? 1.6 : 0.45;
    }
    if (oledRef.current) {
      oledRef.current.color.set(blink ? '#ff0000' : alert ? '#ff1744' : '#69f0ae');
      oledRef.current.emissive.set(blink ? '#ff0000' : alert ? '#d50000' : '#00e676');
      oledRef.current.emissiveIntensity = blink ? 3.2 : alert ? 1.4 : 0.65;
    }
    if (lightRef.current) lightRef.current.intensity = lit ? (blink ? 3.2 : alert ? 0.55 : 0.08) : 0;
  });

  return (
    /*
     * Stuck on the blank front console screen (right of the X-Wing icon).
     * Mesh-local — must stay on the panel face (not through the windshield).
     */
    <group position={[0.12, 0.32, 0.18]} rotation={[-0.42, 0.05, 0]} scale={0.15}>
      {/* Screen plate — covers the blank display bezel */}
      <mesh position={[0, -0.01, 0.02]}>
        <boxGeometry args={[0.34, 0.01, 0.28]} />
        <meshStandardMaterial color="#05070c" roughness={0.55} metalness={0.2} />
      </mesh>
      <mesh position={[0, -0.006, 0.012]}>
        <boxGeometry args={[0.26, 0.008, 0.18]} />
        <meshStandardMaterial color="#0a0e14" roughness={0.5} metalness={0.3} />
      </mesh>

      <mesh position={[0, 0.004, 0]} receiveShadow>
        <boxGeometry args={[0.2, 0.006, 0.13]} />
        <meshStandardMaterial color="#1b5e20" roughness={0.78} metalness={0.05} />
      </mesh>

      <group position={[-0.03, 0.008, 0.015]} rotation={[0, Math.PI / 2, 0]}>
        <primitive object={arduino} />
      </group>

      <group position={[0.055, 0.014, -0.035]}>
        <mesh>
          <boxGeometry args={[0.055, 0.012, 0.028]} />
          <meshStandardMaterial color="#1565c0" roughness={0.55} />
        </mesh>
        <mesh position={[-0.014, 0.01, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.01, 0.01, 0.012, 14]} />
          <meshStandardMaterial color="#cfd8dc" metalness={0.45} roughness={0.3} />
        </mesh>
        <mesh position={[0.014, 0.01, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.01, 0.01, 0.012, 14]} />
          <meshStandardMaterial color="#cfd8dc" metalness={0.45} roughness={0.3} />
        </mesh>
      </group>

      <mesh position={[-0.015, 0.016, -0.048]}>
        <boxGeometry args={[0.06, 0.01, 0.032]} />
        <meshStandardMaterial color="#111" roughness={0.4} />
      </mesh>
      <mesh position={[-0.015, 0.022, -0.048]}>
        <boxGeometry args={[0.048, 0.003, 0.022]} />
        <meshStandardMaterial
          ref={oledRef}
          color="#69f0ae"
          emissive="#00e676"
          emissiveIntensity={0.65}
          toneMapped={false}
        />
      </mesh>

      <mesh position={[0.08, 0.022, 0.035]}>
        <cylinderGeometry args={[0.007, 0.009, 0.016, 10]} />
        <meshStandardMaterial
          ref={ledRef}
          color="#69f0ae"
          emissive="#00c853"
          emissiveIntensity={0.45}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0.08, 0.01, 0.035]}>
        <cylinderGeometry args={[0.01, 0.01, 0.005, 10]} />
        <meshStandardMaterial color="#455a64" roughness={0.55} />
      </mesh>
    </group>
  );
}

/**
 * Floor + forward nose plate — blocks the road visible through the open U under the dash.
 */
function CockpitCabinTub() {
  return (
    <group position={[0, -0.38, 0]}>
      {/* Main base under the console hole */}
      <mesh position={[0.02, -0.3, 0.62]} receiveShadow>
        <boxGeometry args={[1.4, 0.1, 1.25]} />
        <meshStandardMaterial color="#1a1f28" roughness={0.82} metalness={0.12} />
      </mesh>
      <mesh position={[0.02, -0.24, 0.55]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.2, 1.05]} />
        <meshStandardMaterial color="#2a3340" roughness={0.9} />
      </mesh>
      {/* Forward lip (agge) — covers road ahead under the windshield sill */}
      <mesh position={[0.02, -0.22, 1.05]} rotation={[-0.35, 0, 0]} receiveShadow>
        <boxGeometry args={[1.35, 0.06, 0.85]} />
        <meshStandardMaterial color="#1e2530" roughness={0.5} metalness={0.3} />
      </mesh>
      <mesh position={[0.02, -0.16, 1.45]} rotation={[-0.12, 0, 0]} receiveShadow>
        <boxGeometry args={[1.55, 0.07, 1.1]} />
        <meshStandardMaterial color="#6b7280" roughness={0.52} metalness={0.4} />
      </mesh>
      <mesh position={[0.02, -0.1, 2.0]} rotation={[-0.06, 0, 0]} receiveShadow>
        <boxGeometry args={[1.0, 0.05, 0.7]} />
        <meshStandardMaterial color="#9ca3af" roughness={0.45} metalness={0.45} />
      </mesh>
      {/* Pedestal / stick base in footwell */}
      <mesh position={[0.02, -0.2, 0.4]} castShadow>
        <boxGeometry args={[0.28, 0.14, 0.4]} />
        <meshStandardMaterial color="#222830" roughness={0.7} />
      </mesh>
    </group>
  );
}

/**
 * First-seat cabin locked inside the Cessna — eye camera + enclosed tub + console.
 * Not visible from exterior camera tools (Front / Side / Tower).
 */
function CockpitSeatShell({
  active,
  alert,
  plane,
}: {
  active: boolean;
  alert: boolean;
  plane: PlanePose | undefined;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const cockpitLightsRef = useRef<THREE.Group>(null);
  const eyeRef = useRef<THREE.Group>(null);
  const circuitLightRef = useRef<THREE.PointLight>(null);
  const { camera } = useThree();
  const { scene } = useDiyGltf(RADAR_MODELS.xwingCockpit);
  const worldPos = useMemo(() => new THREE.Vector3(), []);
  const worldQuat = useMemo(() => new THREE.Quaternion(), []);
  const forward = useMemo(() => new THREE.Vector3(), []);
  const lookAt = useMemo(() => new THREE.Vector3(), []);
  const up = useMemo(() => new THREE.Vector3(), []);

  const fitted = useMemo(() => {
    const root = fitGltfClone(scene, MODEL_FIT.xwingCockpit, {
      castShadow: false,
      receiveShadow: false,
      groundY: false,
    });
    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.frustumCulled = false;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        if (!mat) continue;
        const std = mat as THREE.MeshStandardMaterial;
        if (std.map) {
          std.map.colorSpace = THREE.SRGBColorSpace;
          std.map.needsUpdate = true;
        }
        std.needsUpdate = true;
      }
    });
    return root;
  }, [scene]);

  useFrame(() => {
    const g = groupRef.current;
    if (!g) return;
    if (!active || !plane) {
      g.visible = false;
      return;
    }
    g.visible = true;
    g.position.set(plane.position[0], plane.position[1], plane.position[2]);
    g.rotation.set(plane.pitch, plane.yaw, plane.bank);
    // Lights ride in a sibling group so they are never hidden; keep it in sync.
    cockpitLightsRef.current?.position.copy(g.position);
    cockpitLightsRef.current?.rotation.copy(g.rotation);

    // Locked pilot eye — realistic inside-the-aeroplane view
    const eye = eyeRef.current;
    if (!eye) return;
    eye.updateWorldMatrix(true, false);
    eye.getWorldPosition(worldPos);
    eye.getWorldQuaternion(worldQuat);
    forward.set(0, 0, 1).applyQuaternion(worldQuat);
    up.set(0, 1, 0).applyQuaternion(worldQuat);
    lookAt.copy(worldPos).addScaledVector(forward, 4.5).addScaledVector(up, -0.85);

    camera.position.copy(worldPos);
    camera.up.copy(up);
    camera.lookAt(lookAt);
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = 52;
      camera.near = 0.03;
      camera.far = 320;
      camera.updateProjectionMatrix();
    }
  });

  const cockpitLit = active && Boolean(plane);

  return (
    <>
      {/*
        Cockpit lights live outside the group whose visibility is toggled each
        frame. projectObject() skips hidden subtrees before it collects lights,
        so leaving them inside changed numPointLights whenever the cockpit view
        came and went — recompiling every shader in the scene. This group carries
        the same transform (synced in useFrame) and stays visible; intensity
        alone turns the lights off.
      */}
      <group ref={cockpitLightsRef}>
        <group position={[COCKPIT_SEAT_LOCAL.side, COCKPIT_SEAT_LOCAL.up, COCKPIT_SEAT_LOCAL.forward]}>
          <ambientLight intensity={cockpitLit ? 0.5 : 0} />
          <pointLight
            position={[0, 0.12, -0.15]}
            intensity={cockpitLit ? 0.65 : 0}
            distance={2.8}
            color="#ffe0b8"
          />
          <pointLight
            position={[0.15, 0.02, 0.25]}
            intensity={cockpitLit ? 0.22 : 0}
            distance={1.8}
            color="#90caf9"
          />
          {/* Console LED glow — same transform chain as CockpitDiyCircuit below. */}
          <group position={[0, -0.34, 0.28]} scale={0.82}>
            <group position={[0.12, 0.32, 0.18]} rotation={[-0.42, 0.05, 0]} scale={0.15}>
              <pointLight
                ref={circuitLightRef}
                position={[0.08, 0.04, 0.035]}
                intensity={0}
                distance={0.55}
                color="#ff0000"
              />
            </group>
          </group>
        </group>
      </group>
      <group ref={groupRef} visible={false}>
      <group position={[COCKPIT_SEAT_LOCAL.side, COCKPIT_SEAT_LOCAL.up, COCKPIT_SEAT_LOCAL.forward]}>
        <group ref={eyeRef} />

        <CockpitCabinTub />

        {/* Smaller console, pulled closer to the pilot eye */}
        <group position={[0, -0.34, 0.28]} scale={0.82}>
          <primitive object={fitted} />
          <Suspense fallback={null}>
            <CockpitDiyCircuit alert={alert} lit={cockpitLit} lightRef={circuitLightRef} />
          </Suspense>
        </group>
      </group>
      </group>
    </>
  );
}

/** Owns OrbitControls outside Suspense — Class 6/7 pattern. */
function CameraRig({
  mode,
  planes,
}: {
  mode: RadarCameraMode;
  planes: PlanePose[];
}) {
  const controlsRef = useRef<OrbitApi | null>(null);
  const { camera } = useThree();
  const followKey = mode === 'follow1' ? 'plane-1' : mode === 'follow2' ? 'plane-2' : null;
  const followPlane = followKey ? planes.find((p) => p.key === followKey) : undefined;
  const preset = cameraPreset(isCockpitMode(mode) || isFollowMode(mode) ? 'front' : mode);
  const cockpitKey = mode === 'cockpit1' ? 'plane-1' : mode === 'cockpit2' ? 'plane-2' : null;
  const cockpitPlane = cockpitKey ? planes.find((p) => p.key === cockpitKey) : undefined;
  const cockpitActive = Boolean(isCockpitMode(mode) && cockpitPlane);
  const inCockpit = isCockpitMode(mode);
  const inFollow = isFollowMode(mode);
  const followLook = useRef(new THREE.Vector3());

  useLayoutEffect(() => {
    const controls = controlsRef.current;

    if (inCockpit) {
      // First-seat is driven by CockpitSeatShell; orbit off so you stay inside
      if (controls) controls.enabled = false;
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.near = 0.05;
        camera.far = 320;
        camera.updateProjectionMatrix();
      }
      return;
    }

    if (inFollow) {
      if (controls) {
        controls.enabled = true;
        controls.minDistance = FOLLOW_CAM.minDistance;
        controls.maxDistance = FOLLOW_CAM.maxDistance;
        controls.minPolarAngle = ORBIT_LIMITS.minPolar;
        controls.maxPolarAngle = ORBIT_LIMITS.maxPolar;
        controls.minAzimuthAngle = -Infinity;
        controls.maxAzimuthAngle = Infinity;
      }
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.fov = 58;
        camera.near = 0.2;
        camera.far = 320;
        camera.updateProjectionMatrix();
      }
      camera.up.set(0, 1, 0);
      // Snap once behind the plane — after that orbit/zoom are free
      if (followPlane) {
        const [x, y, z] = followPlane.position;
        const yaw = followPlane.yaw;
        camera.position.set(
          x - Math.sin(yaw) * FOLLOW_CAM.back,
          y + FOLLOW_CAM.up,
          z - Math.cos(yaw) * FOLLOW_CAM.back,
        );
        const lookX = x;
        const lookY = y + FOLLOW_CAM.lookUp;
        const lookZ = z;
        if (controls) {
          controls.target.set(lookX, lookY, lookZ);
          controls.update();
        } else {
          camera.lookAt(lookX, lookY, lookZ);
        }
      }
      return;
    }

    const view = cameraPreset(mode);
    if (controls) {
      controls.enabled = true;
      controls.minDistance = view.minDistance;
      controls.maxDistance = view.maxDistance;
      controls.minPolarAngle = ORBIT_LIMITS.minPolar;
      controls.maxPolarAngle = ORBIT_LIMITS.maxPolar;
      controls.minAzimuthAngle = -Infinity;
      controls.maxAzimuthAngle = Infinity;
      controls.target.set(...view.target);
      if (controls.target.y < 0.4) controls.target.y = 0.4;
    }

    camera.position.set(...view.position);
    camera.up.set(0, 1, 0);
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = view.fov;
      camera.near = 0.2;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(...view.target);
    controls?.update();
  }, [camera, mode, inCockpit, inFollow, followPlane?.key]);

  useFrame(() => {
    if (!inFollow || !followPlane) return;
    const controls = controlsRef.current;
    const [x, y, z] = followPlane.position;
    // Only track the look-at point — keep user orbit (left/right) and zoom
    followLook.current.set(x, y + FOLLOW_CAM.lookUp, z);
    if (controls) {
      controls.target.lerp(followLook.current, FOLLOW_CAM.targetLerp);
      controls.update();
    } else {
      camera.lookAt(followLook.current);
    }
  });

  return (
    <>
      <OrbitControls
        ref={controlsRef as never}
        makeDefault
        enablePan={!inCockpit}
        enableZoom={!inCockpit}
        enableRotate={!inCockpit}
        enableDamping
        dampingFactor={0.08}
        zoomSpeed={1.25}
        rotateSpeed={0.85}
        panSpeed={0.7}
        minPolarAngle={ORBIT_LIMITS.minPolar}
        maxPolarAngle={ORBIT_LIMITS.maxPolar}
        minDistance={inFollow ? FOLLOW_CAM.minDistance : preset.minDistance}
        maxDistance={inFollow ? FOLLOW_CAM.maxDistance : preset.maxDistance}
        target={preset.target}
      />
      <Suspense fallback={null}>
        <CockpitSeatShell
          active={cockpitActive}
          alert={Boolean(cockpitPlane?.cockpitAlert)}
          plane={cockpitPlane}
        />
      </Suspense>
    </>
  );
}

function SceneModels(
  props: Omit<RadarViewer3DProps, 'cameraMode'> & {
    hidePlaneKey: string | null;
    onFirstWave: () => void;
    onSceneReady: () => void;
  },
) {
  const { onFirstWave, onSceneReady, storyStep, hidePlaneKey, cloudsActive = false, ...envProps } =
    props;

  return (
    <>
      <SceneReadySignal onReady={onFirstWave} />
      <RadarEnvironment
        {...envProps}
        storyStep={storyStep}
        cloudsActive={cloudsActive}
        hidePlaneKey={hidePlaneKey}
      />
      <SceneReadySignal onReady={onSceneReady} />
    </>
  );
}

export function RadarViewer3D(props: RadarViewer3DProps) {
  const { coverVisible, markSceneReady, markFirstWaveReady, firstWaveReady } =
    useSimulationSceneGate({
      firstWaveTimeoutMs: 25000,
    });
  const { cameraMode, planes, ...sceneProps } = props;
  const hidePlaneKey = cockpitHidePlaneKey(cameraMode);

  useSimulationAssetWaves(
    warmupRadarSimulationAssets,
    preloadRadarRestAssets,
    firstWaveReady,
    releaseRadarRestAssets,
  );

  return (
    <div className="relative h-full min-h-0 w-full flex-1 overflow-hidden">
      <DiyCanvas
        style={{ width: '100%', height: '100%' }}
        shadows
        dpr={[1, 1.5]}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        camera={{
          position: RADAR_FRONT_CAMERA.position,
          fov: RADAR_FRONT_CAMERA.fov,
          near: 0.2,
          far: 320,
        }}
        onCreated={({ camera, gl }) => {
          camera.lookAt(...RADAR_FRONT_CAMERA.target);
          gl.toneMappingExposure = 1.18;
        }}
      >
        <Suspense fallback={null}>
          <SceneModels
            {...sceneProps}
            planes={planes}
            hidePlaneKey={hidePlaneKey}
            onFirstWave={markFirstWaveReady}
            onSceneReady={markSceneReady}
          />
        </Suspense>
        <CameraRig mode={cameraMode} planes={planes} />
      </DiyCanvas>
      <DiyModelsLoadingCover visible={coverVisible} accent="#a78bfa" />
    </div>
  );
}

