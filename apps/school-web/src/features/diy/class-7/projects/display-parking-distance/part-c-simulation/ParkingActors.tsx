'use client';

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useAnimations } from '@react-three/drei';

import * as THREE from 'three';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { ENTRANCE_GATE_POS, PARKING_BYSTANDER_MODELS, PARKING_GATE_SCALE, type SelectedCar, type LightingMode } from './parkingTypes';
import { useDiyGltf } from '@/features/diy/shared/models';

type CarMountLayout = {
  headlight: { y: number; z: number; x: number };
  tailLight: { y: number; z: number; x: number };
  rearSensor: { y: number; z: number };
  sideSensor: { y: number; x: number };
};

/** Derive bumper / lamp mounts from car length (forward = −Z, centered origin). */
function getPlayerCarMounts(carType: SelectedCar, carLength: number): CarMountLayout {
  const halfLen = carLength / 2;
  const inset = 0.05;

  if (carType === 'town_car') {
    return {
      headlight: { y: 0.86, z: -(halfLen - inset), x: 0.66 },
      tailLight: { y: 0.9, z: halfLen - inset, x: 0.68 },
      rearSensor: { y: 0.8, z: halfLen - inset - 0.02 },
      sideSensor: { y: 0.76, x: 0.92 },
    };
  }

  return {
    headlight: { y: 0.7, z: -(halfLen - inset), x: 0.54 },
    tailLight: { y: 0.74, z: halfLen - inset, x: 0.56 },
    rearSensor: { y: 0.66, z: halfLen - inset - 0.02 },
    sideSensor: { y: 0.64, x: 0.78 },
  };
}

/** @deprecated use getPlayerCarMounts — kept for parked-car sensor fallback */
function measureCarMounts(pivot: THREE.Object3D): CarMountLayout {
  pivot.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(pivot);
  const size = box.getSize(new THREE.Vector3());
  const minY = box.min.y;
  const height = size.y;
  const halfW = size.x * 0.5;
  const frontZ = box.min.z;
  const rearZ = box.max.z;

  return {
    headlight: { y: minY + height * 0.48, z: frontZ + 0.06, x: halfW * 0.62 },
    tailLight: { y: minY + height * 0.52, z: rearZ - 0.06, x: halfW * 0.62 },
    rearSensor: { y: minY + height * 0.31, z: rearZ - 0.03 },
    sideSensor: { y: minY + height * 0.33, x: halfW * 0.82 },
  };
}

/** Per-car model rotation (town car GLB faces +Z; mini cooper already faces −Z). */
const CAR_MODEL_ROTATION_Y: Record<SelectedCar, number> = {
  town_car: Math.PI,
  mini_cooper: 0,
};

/** Tuned lamp positions per player car (local space, forward = −Z). */
const CAR_MOUNT_LAYOUT: Record<SelectedCar, CarMountLayout> = {
  town_car: getPlayerCarMounts('town_car', 4.8),
  mini_cooper: getPlayerCarMounts('mini_cooper', 3.8),
};

/** Rear sensor for player cars (town car / mini cooper). */
export function CarPlayerRearSensor({
  carType,
  distanceText,
  status = 'safe',
  showWaves = true,
}: {
  carType: SelectedCar;
  distanceText?: string;
  status?: 'safe' | 'caution' | 'danger';
  showWaves?: boolean;
}) {
  const { y, z } = CAR_MOUNT_LAYOUT[carType].rearSensor;
  return (
    <CarBumperSensor
      position={[0, y, z]}
      distanceText={distanceText}
      status={status}
      showWaves={showWaves}
    />
  );
}

/** Rear bumper sensor position for fleet / generic GLB cars scaled to `carLength`. */
function getFleetRearSensorOffset(carLength: number): [number, number, number] {
  return [0, 0.52 + carLength * 0.075, carLength * 0.505];
}

/** Side bumper sensor position for fleet / generic GLB cars. */
function getFleetSideSensorOffset(carLength: number, side: 'left' | 'right'): [number, number, number] {
  const x = carLength * 0.21 * (side === 'left' ? 1 : -1);
  return [x, 0.52 + carLength * 0.068, 0];
}

function RealisticHeadlight({ x, y, z, on }: { x: number; y: number; z: number; on: boolean }) {
  const k = on ? 1 : 0;
  return (
    <group position={[x, y, z]}>
      <group visible={on}>
        {/* Housing recessed in bumper */}
        <mesh>
          <boxGeometry args={[0.14, 0.075, 0.03]} />
          <meshStandardMaterial color="#141414" roughness={0.9} metalness={0.2} />
        </mesh>
        {/* Bright glass lens — flush with bumper face, no forward offset */}
        <mesh rotation={[0, Math.PI, 0]}>
          <circleGeometry args={[0.05, 20]} />
          <meshBasicMaterial color="#ffffff" toneMapped={false} />
        </mesh>
        {/* Soft glow ring */}
        <mesh rotation={[0, Math.PI, 0]}>
          <ringGeometry args={[0.048, 0.068, 20]} />
          <meshBasicMaterial color="#fffef0" transparent opacity={0.45} toneMapped={false} />
        </mesh>
      </group>
      {/* Lights stay outside the hidden group at 0 intensity: light counts are part
          of every material's shader cache key, so dropping them recompiles the scene. */}
      {/* Local fill so lens reads bright at night */}
      <pointLight position={[0, 0, 0]} intensity={4.5 * k} distance={1.0} decay={2} color="#ffffff" />
      <spotLight
        angle={0.32}
        penumbra={0.5}
        intensity={30 * k}
        distance={45}
        decay={1.2}
        color="#fffaf0"
        castShadow={false}
      />
    </group>
  );
}

function RealisticTailLight({ x, y, z, on }: { x: number; y: number; z: number; on: boolean }) {
  return (
    <group position={[x, y, z]}>
      <group visible={on}>
        <mesh>
          <boxGeometry args={[0.13, 0.06, 0.025]} />
          <meshStandardMaterial color="#2a0606" roughness={0.75} metalness={0.1} />
        </mesh>
        <mesh position={[0, 0, 0.01]}>
          <planeGeometry args={[0.11, 0.048]} />
          <meshBasicMaterial color="#ff2200" toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0, 0.012]}>
          <circleGeometry args={[0.028, 14]} />
          <meshBasicMaterial color="#ff4400" toneMapped={false} />
        </mesh>
      </group>
      {/* Kept out of the hidden group at 0 intensity — see RealisticHeadlight. */}
      <pointLight position={[0, 0, 0.02]} color="#ff2200" intensity={on ? 2.4 : 0} distance={2.5} decay={1.8} />
    </group>
  );
}

// No `return null` when off: lamps toggle with Day/Night, brake and reverse, and
// dropping their lights would recompile every shader in the scene.
function CarHeadlights({ on, layout }: { on: boolean; layout: CarMountLayout }) {
  const { y, z, x } = layout.headlight;
  return (
    <group>
      <RealisticHeadlight x={-x} y={y} z={z} on={on} />
      <RealisticHeadlight x={x} y={y} z={z} on={on} />
    </group>
  );
}

function CarTailLights({ on, layout }: { on: boolean; layout: CarMountLayout }) {
  const { y, z, x } = layout.tailLight;
  return (
    <group>
      <RealisticTailLight x={-x} y={y} z={z} on={on} />
      <RealisticTailLight x={x} y={y} z={z} on={on} />
    </group>
  );
}

export const CAR_MODELS = {
  townCar: '/models/display-parking-distance/2003_lincoln_town_car.glb',
  miniCooper: '/models/display-parking-distance/f1_mini_cooper.glb',
  gates: '/models/display-parking-distance/parking_garage_entrance_gates.glb',
  securityGuard: '/models/display-parking-distance/security_guard__rigged_3d_model.glb',
} as const;

function prepMeshes(root: THREE.Object3D) {
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      const m = mat as THREE.MeshStandardMaterial;
      if (!m) continue;
      if (m.map) {
        m.color.set(0xffffff);
        m.map.colorSpace = THREE.SRGBColorSpace;
      }
      m.needsUpdate = true;
    }
  });
}

/** Turn off emissive head/tail lamps baked into GLB models — parked cars stay dark. */
function suppressBuiltInVehicleLights(root: THREE.Object3D) {
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      const m = mat as THREE.MeshStandardMaterial;
      if (!m?.emissive) continue;
      m.emissive.setHex(0x000000);
      m.emissiveIntensity = 0;
      m.needsUpdate = true;
    }
  });
}

/** Creates a centered pivot group so the model rotates and translates around its exact geometric center */
function createCenteredCarPivot(
  rawScene: THREE.Object3D,
  targetLength: number,
  elevation = 0.52,
  initialRotationY = 0,
  suppressLights = false,
): THREE.Group {
  const inner = rawScene.clone(true);
  inner.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(inner);
  const size = box.getSize(new THREE.Vector3());
  const longest = Math.max(size.x, size.y, size.z, 0.01);
  const scale = targetLength / longest;
  inner.scale.setScalar(scale);
  inner.updateMatrixWorld(true);

  const fitted = new THREE.Box3().setFromObject(inner);
  const center = fitted.getCenter(new THREE.Vector3());
  inner.position.set(-center.x, -(fitted.min.y - elevation), -center.z);
  prepMeshes(inner);
  if (suppressLights) {
    suppressBuiltInVehicleLights(inner);
  }

  const pivot = new THREE.Group();
  if (initialRotationY !== 0) {
    inner.rotation.y = initialRotationY;
  }
  pivot.add(inner);
  return pivot;
}

/** Fits human model to target height standing on ground */
function createCenteredHumanPivot(rawScene: THREE.Object3D, targetHeight: number, elevation = 0.02): { pivot: THREE.Group; root: THREE.Object3D } {
  const inner = skeletonClone(rawScene);
  inner.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(inner);
  const size = box.getSize(new THREE.Vector3());
  const height = Math.max(size.y, 0.01);
  inner.scale.setScalar(targetHeight / height);
  inner.updateMatrixWorld(true);

  const fitted = new THREE.Box3().setFromObject(inner);
  const center = fitted.getCenter(new THREE.Vector3());
  inner.position.set(-center.x, -(fitted.min.y - elevation), -center.z);
  prepMeshes(inner);

  const pivot = new THREE.Group();
  pivot.add(inner);
  return { pivot, root: inner };
}

/** Ultrasonic sensor mounted on a car's rear bumper (not ground level). */
export function CarMountedRearSensor({
  carLength,
  distanceText,
  status = 'safe',
  showWaves = true,
}: {
  carLength: number;
  distanceText?: string;
  status?: 'safe' | 'caution' | 'danger';
  showWaves?: boolean;
}) {
  const position = useMemo(() => getFleetRearSensorOffset(carLength), [carLength]);
  return (
    <CarBumperSensor
      position={position}
      distanceText={distanceText}
      status={status}
      showWaves={showWaves}
    />
  );
}

/** Ultrasonic Sensor Module mounted on a car bumper */
export function CarBumperSensor({
  position = [0, 0.84, 2.4],
  rotation = [0, 0, 0],
  distanceText,
  status = 'safe',
  showWaves = true,
}: {
  position?: [number, number, number];
  rotation?: [number, number, number];
  distanceText?: string;
  status?: 'safe' | 'caution' | 'danger';
  showWaves?: boolean;
}) {
  const pulseRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (pulseRef.current && showWaves) {
      const s = 1 + (clock.getElapsedTime() * 2.5) % 1.5;
      pulseRef.current.scale.set(s, s, s);
      const mat = (pulseRef.current.children[0] as THREE.Mesh)?.material as THREE.MeshBasicMaterial;
      if (mat) mat.opacity = Math.max(0, 0.65 - (s - 1) * 0.4);
    }
  });

  const colorHex = status === 'danger' ? '#ef4444' : status === 'caution' ? '#3b82f6' : '#22c55e';

  return (
    <group position={position} rotation={rotation}>
      {/* Sensor PCB Bracket */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.22, 0.09, 0.03]} />
        <meshStandardMaterial color="#0284c7" roughness={0.3} />
      </mesh>
      {/* Left Transducer */}
      <mesh position={[-0.06, 0, 0.025]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.032, 0.032, 0.04, 16]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.2} />
      </mesh>
      {/* Right Transducer */}
      <mesh position={[0.06, 0, 0.025]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.032, 0.032, 0.04, 16]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.2} />
      </mesh>
      {/* Proximity Status LED */}
      <mesh position={[0, 0.03, 0.02]}>
        <sphereGeometry args={[0.018, 12, 12]} />
        <meshStandardMaterial color={colorHex} emissive={colorHex} emissiveIntensity={2.5} />
      </mesh>

      {/* Pulsing Ultrasonic Echo Waves */}
      {showWaves && (
        <group ref={pulseRef} position={[0, 0, 0.15]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.08, 0.11, 16]} />
            <meshBasicMaterial color={colorHex} transparent opacity={0.6} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}
    </group>
  );
}

/** Parked fleet car instance with guaranteed ground clearance & closed doors */
function ParkedFleetCar({
  url,
  length = 4.5,
  elevation = 0.52,
}: {
  url: string;
  length?: number;
  elevation?: number;
}) {
  const { scene } = useDiyGltf(url);
  const pivot = useMemo(() => {
    return createCenteredCarPivot(scene, length, elevation, 0, true);
  }, [scene, length, elevation]);

  return <primitive object={pivot} />;
}

/** Static parked cars neatly parked in left and right bays rotated 90° horizontally */
export function ParkedFleet({
  isReversingInTargetBay = false,
  targetBayDistanceCm = 60,
}: {
  isReversingInTargetBay?: boolean;
  targetBayDistanceCm?: number;
}) {
  const sideClearanceLeft = Math.max(28, Math.round(targetBayDistanceCm * 0.75 + 15));
  const sideClearanceRight = Math.max(32, Math.round(targetBayDistanceCm * 0.8 + 18));

  return (
    <group name="parked-fleet">
      {/* --- LEFT HORIZONTAL ROW (x = -7.5, parked against left wall to leave wide center) --- */}

      {/* Bay L1 (Rear Bay Left) - White Town Car */}
      <group position={[-7.5, 0, -3.2]} rotation={[0, Math.PI / 2, 0]}>
        <ParkedFleetCar url={CAR_MODELS.townCar} length={4.8} />
        <CarMountedRearSensor carLength={4.8} distanceText="Bay L1: 10 cm" status="safe" showWaves={false} />
        {isReversingInTargetBay && (
          <CarBumperSensor
            position={getFleetSideSensorOffset(4.8, 'left')}
            rotation={[0, -Math.PI / 2, 0]}
            distanceText={`Side: ${sideClearanceLeft} cm`}
            status={sideClearanceLeft < 30 ? 'caution' : 'safe'}
          />
        )}
      </group>

      {/* Bay L2 (Middle Bay Left) - Red Mini Cooper */}
      <group position={[-7.5, 0, -0.5]} rotation={[0, Math.PI / 2, 0]}>
        <ParkedFleetCar url={CAR_MODELS.miniCooper} length={3.8} />
        <CarMountedRearSensor carLength={3.8} distanceText="Bay L2: 10 cm" status="safe" showWaves={false} />
      </group>

      {/* Bay L3 (Front Bay Left) - White Town Car */}
      <group position={[-7.5, 0, 2.2]} rotation={[0, Math.PI / 2, 0]}>
        <ParkedFleetCar url={CAR_MODELS.townCar} length={4.8} />
        <CarMountedRearSensor carLength={4.8} distanceText="Bay L3: 10 cm" status="safe" showWaves={false} />
      </group>

      {/* --- RIGHT HORIZONTAL ROW (x = 7.5, parked against right wall to leave wide center) --- */}

      {/* Bay R1 (Rear Bay Right) - Red Mini Cooper */}
      <group position={[7.5, 0, -3.2]} rotation={[0, -Math.PI / 2, 0]}>
        <ParkedFleetCar url={CAR_MODELS.miniCooper} length={3.8} />
        <CarMountedRearSensor carLength={3.8} distanceText="Bay R1: 10 cm" status="safe" showWaves={false} />
        {isReversingInTargetBay && (
          <CarBumperSensor
            position={getFleetSideSensorOffset(3.8, 'right')}
            rotation={[0, Math.PI / 2, 0]}
            distanceText={`Side: ${sideClearanceRight} cm`}
            status={sideClearanceRight < 30 ? 'caution' : 'safe'}
          />
        )}
      </group>

      {/* Bay R2 (Middle Bay Right) - White Town Car */}
      <group position={[7.5, 0, -0.5]} rotation={[0, -Math.PI / 2, 0]}>
        <ParkedFleetCar url={CAR_MODELS.townCar} length={4.8} />
        <CarMountedRearSensor carLength={4.8} distanceText="Bay R2: 10 cm" status="safe" showWaves={false} />
      </group>

      {/* Bay R3 (Front Bay Right) - Red Mini Cooper */}
      <group position={[7.5, 0, 2.2]} rotation={[0, -Math.PI / 2, 0]}>
        <ParkedFleetCar url={CAR_MODELS.miniCooper} length={3.8} />
        <CarMountedRearSensor carLength={3.8} distanceText="Bay R3: 10 cm" status="safe" showWaves={false} />
      </group>
    </group>
  );
}

/** Animated Lincoln Town Car model with ONLY wheel/tire rotating animation (doors/trunk stay closed) */
export function LincolnTownCarModel({
  isMoving = false,
  isReversing = false,
  length = 4.8,
}: {
  isMoving?: boolean;
  isReversing?: boolean;
  length?: number;
}) {
  const { scene } = useDiyGltf(CAR_MODELS.townCar);
  const wheelRefs = useRef<THREE.Object3D[]>([]);

  const pivot = useMemo(() => {
    // town car model front points toward +Z by default in original geometry, so rotate PI to align with -Z (standard forward)
    const p = createCenteredCarPivot(scene, length, 0.52, Math.PI, true);
    const wheels: THREE.Object3D[] = [];
    p.traverse((node) => {
      if (/wheel|tire|tyre|rim/i.test(node.name)) {
        wheels.push(node);
      }
    });
    wheelRefs.current = wheels;
    return p;
  }, [scene, length]);

  useFrame((_, delta) => {
    if (isMoving && wheelRefs.current.length > 0) {
      const rotDelta = (isReversing ? -delta * 8.5 : delta * 8.5);
      for (const w of wheelRefs.current) {
        w.rotation.x += rotDelta;
      }
    }
  });

  return <primitive object={pivot} />;
}

/** Animated F1 Mini Cooper model with ONLY wheel/tire rotating animation (doors/trunk stay closed) */
export function MiniCooperModel({
  isMoving = false,
  isReversing = false,
  length = 3.8,
}: {
  isMoving?: boolean;
  isReversing?: boolean;
  length?: number;
}) {
  const { scene } = useDiyGltf(CAR_MODELS.miniCooper);
  const wheelRefs = useRef<THREE.Object3D[]>([]);

  const pivot = useMemo(() => {
    const p = createCenteredCarPivot(scene, length, 0.52, 0, true);
    const wheels: THREE.Object3D[] = [];
    p.traverse((node) => {
      if (/wheel|tire|tyre|rim/i.test(node.name)) {
        wheels.push(node);
      }
    });
    wheelRefs.current = wheels;
    return p;
  }, [scene, length]);

  useFrame((_, delta) => {
    if (isMoving && wheelRefs.current.length > 0) {
      const rotDelta = (isReversing ? -delta * 9.5 : delta * 9.5);
      for (const w of wheelRefs.current) {
        w.rotation.x += rotDelta;
      }
    }
  });

  return <primitive object={pivot} />;
}

/** Active Car driving & reversing with multi-directional ultrasonic sensors */
export function ActiveReversingCar({
  carType,
  position,
  rotationY,
  pitch = 0,
  lighting,
  brakeLights,
  isMoving,
  isReversing,
  isParked,
  showRearSensor = true,
  distanceCm,
  redLed,
  blueLed,
  active = true,
}: {
  carType: SelectedCar;
  position: [number, number, number];
  rotationY: number;
  pitch?: number;
  lighting: LightingMode;
  brakeLights: boolean;
  isMoving: boolean;
  isReversing: boolean;
  isParked: boolean;
  showRearSensor?: boolean;
  distanceCm: number;
  redLed: boolean;
  blueLed: boolean;
  /** Hidden (not unmounted) between drives so its lamp lights never leave the scene. */
  active?: boolean;
}) {
  const modelUrl = carType === 'town_car' ? CAR_MODELS.townCar : CAR_MODELS.miniCooper;
  const carLength = carType === 'town_car' ? 4.8 : 3.8;
  const { scene } = useDiyGltf(modelUrl);
  const wheelRefs = useRef<THREE.Object3D[]>([]);

  const { pivot, mounts } = useMemo(() => {
    const initialRotY = CAR_MODEL_ROTATION_Y[carType];
    const p = createCenteredCarPivot(scene, carLength, 0.52, initialRotY, true);
    const wheels: THREE.Object3D[] = [];
    p.traverse((node) => {
      if (/wheel|tire|tyre|rim/i.test(node.name)) {
        wheels.push(node);
      }
    });
    wheelRefs.current = wheels;
    return { pivot: p, mounts: getPlayerCarMounts(carType, carLength) };
  }, [scene, carLength, carType]);

  useFrame((_, delta) => {
    if (isMoving && wheelRefs.current.length > 0) {
      const rotDelta = isReversing ? -delta * 9.5 : delta * 9.5;
      for (const w of wheelRefs.current) {
        w.rotation.x += rotDelta;
      }
    }
  });

  const roundedDist = Math.max(0, Math.round(distanceCm));
  const sensorStatus = redLed ? 'danger' : blueLed ? 'caution' : 'safe';
  const sideLeftCm = Math.max(28, Math.round(distanceCm * 0.75 + 15));
  const sideRightCm = Math.max(32, Math.round(distanceCm * 0.8 + 18));
  const isNight = lighting === 'night';
  const headlightsOn = active && isNight;
  const tailLightsOn = active && (isNight || brakeLights || isReversing);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <group rotation={[pitch, 0, 0]}>
        {/* Lamps sit outside this group: a hidden ancestor would drop their lights. */}
        <group visible={active}>
        <primitive object={pivot} />

        {showRearSensor && (
          <CarBumperSensor
            position={[0, mounts.rearSensor.y, mounts.rearSensor.z]}
            distanceText={`Rear: ${roundedDist} cm`}
            status={sensorStatus}
            showWaves={isReversing || isParked}
          />
        )}

        {showRearSensor && isReversing && (
          <CarBumperSensor
            position={[mounts.sideSensor.x, mounts.sideSensor.y, 0]}
            rotation={[0, Math.PI / 2, 0]}
            distanceText={`Left: ${sideLeftCm} cm`}
            status={sideLeftCm < 30 ? 'caution' : 'safe'}
          />
        )}

        {showRearSensor && isReversing && (
          <CarBumperSensor
            position={[-mounts.sideSensor.x, mounts.sideSensor.y, 0]}
            rotation={[0, -Math.PI / 2, 0]}
            distanceText={`Right: ${sideRightCm} cm`}
            status={sideRightCm < 30 ? 'caution' : 'safe'}
          />
        )}

        {showRearSensor && isReversing && !isNight && (
          <group position={[0, mounts.tailLight.y - 0.02, mounts.tailLight.z]}>
            {([-0.42, 0.42] as const).map((side) => (
              <mesh key={side} position={[side, 0, 0.015]}>
                <circleGeometry args={[0.022, 12]} />
                <meshBasicMaterial color="#ffffff" toneMapped={false} />
              </mesh>
            ))}
          </group>
        )}
        </group>

        <CarHeadlights on={headlightsOn} layout={mounts} />
        <CarTailLights on={tailLightsOn} layout={mounts} />
      </group>
    </group>
  );
}

/** Boom gate with animated barrier arms — reused for ground entrance and ramp mouth. */
export function EntranceGate({
  gateOpen,
  position = ENTRANCE_GATE_POS,
  rotationY = 0,
  scale = PARKING_GATE_SCALE,
}: {
  gateOpen: boolean;
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
}) {
  const { scene } = useDiyGltf(CAR_MODELS.gates);
  const plankLeftRef = useRef<THREE.Object3D | null>(null);
  const plankRightRef = useRef<THREE.Object3D | null>(null);

  const pivot = useMemo(() => {
    const p = createCenteredCarPivot(scene, scale, 0);
    plankLeftRef.current = null;
    plankRightRef.current = null;
    p.traverse((node) => {
      if (node.name === 'Plank_thing') {
        plankLeftRef.current = node;
      }
      if (node.name === 'Plank_thing001') {
        plankRightRef.current = node;
      }
    });
    return p;
  }, [scene, scale]);

  useFrame((_, delta) => {
    // When closed, barrier arms are down (horizontal, rotY = 0).
    // When open, barrier arms rotate upward (-PI/2 on left, PI/2 on right).
    const targetLeft = gateOpen ? -Math.PI / 2 : 0;
    const targetRight = gateOpen ? Math.PI / 2 : 0;

    if (plankLeftRef.current) {
      plankLeftRef.current.rotation.y = THREE.MathUtils.damp(
        plankLeftRef.current.rotation.y,
        targetLeft,
        6.0,
        delta,
      );
    }
    if (plankRightRef.current) {
      plankRightRef.current.rotation.y = THREE.MathUtils.damp(
        plankRightRef.current.rotation.y,
        targetRight,
        6.0,
        delta,
      );
    }
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={pivot} />
    </group>
  );
}

/** Security Guard 3D Model with idle animation overseeing the parking garage */
export function SecurityGuard({ parkingSuccess }: { parkingSuccess: boolean }) {
  const { scene, animations } = useDiyGltf(CAR_MODELS.securityGuard);

  const { pivot, root } = useMemo(() => {
    // Elevate guard by 0.52m so feet rest directly on the elevated garage floor
    return createCenteredHumanPivot(scene, 1.85, 0.52);
  }, [scene]);

  const mixer = useMemo(() => {
    if (!animations || animations.length === 0) return null;
    try {
      const m = new THREE.AnimationMixer(root);
      const clip = animations[0];
      if (clip) {
        const action = m.clipAction(clip);
        action.play();
      }
      return m;
    } catch {
      return null;
    }
  }, [root, animations]);

  useFrame((_, delta) => {
    if (mixer) {
      mixer.update(delta);
    }
  });

  return (
    <group position={[2.6, 0, -5.5]} rotation={[0, -Math.PI / 3, 0]}>
      <primitive object={pivot} />
    </group>
  );
}

const BYSTANDER_SOLE_EPSILON = 0.02;

const SOPHIA = PARKING_BYSTANDER_MODELS[0];
const PAIR = PARKING_BYSTANDER_MODELS[1];
const KID = PARKING_BYSTANDER_MODELS[2];
const GENTLEMAN = PARKING_BYSTANDER_MODELS[3];
const GIRL = PARKING_BYSTANDER_MODELS[4];

/** Residents on the building lawns — clear of the parking garage & drive lanes. */
const PARKING_BYSTANDERS: {
  id: string;
  url: string;
  position: [number, number, number];
  yaw: number;
  height: number;
  keepPositions?: boolean;
}[] = [
  // Left building row (buildings x ≈ -28)
  { id: 'sophia-left-a', url: SOPHIA, position: [-21, 0, 10], yaw: -Math.PI / 2, height: 1.62 },
  { id: 'sophia-left-b', url: SOPHIA, position: [-20.5, 0, 26], yaw: -Math.PI / 2 + 0.2, height: 1.62 },
  { id: 'sophia-left-c', url: SOPHIA, position: [-21, 0, 40], yaw: -Math.PI / 2, height: 1.62 },
  { id: 'kid-left-a', url: KID, position: [-19.5, 0, 14], yaw: 0.3, height: 1.12 },
  { id: 'kid-left-b', url: KID, position: [-19.5, 0, 32], yaw: -0.2, height: 1.12 },
  { id: 'gentleman-left-a', url: GENTLEMAN, position: [-20, 0, 18], yaw: Math.PI * 0.75, height: 1.68 },
  { id: 'girl-left-a', url: GIRL, position: [-20, 0, 36], yaw: -Math.PI / 2, height: 1.58 },
  { id: 'pair-left-a', url: PAIR, position: [-21.5, 0, 22], yaw: -0.4, height: 1.7, keepPositions: true },

  // Right building row (buildings x ≈ 28)
  { id: 'sophia-right-a', url: SOPHIA, position: [21, 0, 8], yaw: Math.PI / 2, height: 1.62 },
  { id: 'sophia-right-b', url: SOPHIA, position: [20.5, 0, 24], yaw: Math.PI / 2 + 0.15, height: 1.62 },
  { id: 'sophia-right-c', url: SOPHIA, position: [21, 0, 38], yaw: Math.PI / 2, height: 1.62 },
  { id: 'kid-right-a', url: KID, position: [19.5, 0, 28], yaw: 0.4, height: 1.12 },
  { id: 'gentleman-right-a', url: GENTLEMAN, position: [20, 0, 34], yaw: Math.PI * 0.85, height: 1.68 },
  { id: 'girl-right-a', url: GIRL, position: [19.5, 0, 42], yaw: Math.PI / 2, height: 1.58 },
  { id: 'pair-right-a', url: PAIR, position: [21.5, 0, 12], yaw: 0.6, height: 1.7, keepPositions: true },

  // Old buildings at x ≈ ±26 — front lawns only
  { id: 'kid-old-left', url: KID, position: [-19, 0, -2], yaw: -Math.PI / 3, height: 1.12 },
  { id: 'girl-old-right', url: GIRL, position: [19, 0, 2], yaw: Math.PI / 3, height: 1.58 },
  { id: 'pair-old-left', url: PAIR, position: [-20.5, 0, 4], yaw: -0.5, height: 1.7, keepPositions: true },
];

function prepareBystanderClips(clips: THREE.AnimationClip[], keepPositions: boolean) {
  return clips.map((clip, i) => {
    const tracks = keepPositions
      ? clip.tracks
      : clip.tracks.filter((track) => !track.name.toLowerCase().endsWith('.position'));
    return new THREE.AnimationClip(clip.name || `bystander_${i}`, clip.duration, tracks);
  });
}

function fitBystander(source: THREE.Object3D, height: number) {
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
  const center = box2.getCenter(new THREE.Vector3());
  root.position.x -= center.x;
  root.position.z -= center.z;
  root.position.y -= box2.min.y;

  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
  });
  return root;
}

function plantBystanderSoles(rig: THREE.Object3D) {
  rig.updateMatrixWorld(true);
  rig.traverse((child) => {
    const skinned = child as THREE.SkinnedMesh;
    if (skinned.isSkinnedMesh) {
      skinned.skeleton?.update();
      skinned.updateMatrixWorld(true);
    }
  });
  const box = new THREE.Box3().setFromObject(rig);
  if (!Number.isFinite(box.min.y)) return;
  const parent = rig.parent;
  if (!parent) {
    rig.position.y -= box.min.y - BYSTANDER_SOLE_EPSILON;
    return;
  }
  parent.updateMatrixWorld(true);
  const floorWorldY = new THREE.Vector3(0, 0, 0).applyMatrix4(parent.matrixWorld).y;
  rig.position.y += floorWorldY + BYSTANDER_SOLE_EPSILON - box.min.y;
}

function ParkingBystander({
  url,
  position,
  yaw,
  height,
  keepPositions = false,
}: {
  url: string;
  position: [number, number, number];
  yaw: number;
  height: number;
  keepPositions?: boolean;
}) {
  const { scene, animations } = useDiyGltf(url);
  const groupRef = useRef<THREE.Group>(null);
  const plantedRef = useRef(false);
  const person = useMemo(() => fitBystander(scene, height), [scene, height]);
  const clips = useMemo(
    () => prepareBystanderClips(animations ?? [], keepPositions),
    [animations, keepPositions],
  );
  const { actions } = useAnimations(clips, groupRef);

  useEffect(() => {
    plantedRef.current = false;
    const first = Object.values(actions)[0];
    if (first) {
      first.reset().fadeIn(0.15).play();
      first.setLoop(THREE.LoopRepeat, Infinity);
      first.timeScale = 0.9;
    }
    const id = requestAnimationFrame(() => {
      if (groupRef.current) {
        plantBystanderSoles(groupRef.current);
        plantedRef.current = true;
      }
    });
    return () => cancelAnimationFrame(id);
  }, [actions]);

  useFrame(() => {
    if (plantedRef.current || !groupRef.current) return;
    plantBystanderSoles(groupRef.current);
    plantedRef.current = true;
  });

  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <group ref={groupRef}>
        <primitive object={person} />
      </group>
    </group>
  );
}

/** Animated residents on building lawns — clear of the parking garage. */
export function ParkingBystanders() {
  return (
    <>
      {PARKING_BYSTANDERS.map((spot) => (
        <ParkingBystander
          key={spot.id}
          url={spot.url}
          position={spot.position}
          yaw={spot.yaw}
          height={spot.height}
          keepPositions={spot.keepPositions}
        />
      ))}
    </>
  );
}
