'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';

import * as THREE from 'three';
import { fitGltfClone } from '@/features/diy/shared/simulation/environment';
import { RADAR_MODELS } from './radarAssets';
import { RadarAirportPeople } from './RadarAirportPeople';
import {
  CONTROL_TOWER_POS,
  CRJ900_LINE,
  MODEL_FIT,
  PARKED_PLANES,
  RADAR_SENSOR_POS,
  SIDE_ROAD,
  SIDE_ROAD_SEGMENTS,
  WHITE_ALIGNED_PLANES,
  allPlanePoses,
  cloudFieldOffset,
  servoDegToYaw,
  type CloudDirection,
  type PlanePose,
  type RadarStoryStep,
  type Vec3,
} from './radarRuntime';
import { useDiyGltf } from '@/features/diy/shared/models';

function paintAirframeWhite(root: THREE.Object3D) {
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const next = mats.map((mat) => {
      const cloned = (mat as THREE.MeshStandardMaterial).clone();
      if ('color' in cloned && cloned.color) cloned.color.set('#f4f6f8');
      if ('metalness' in cloned) cloned.metalness = 0.12;
      if ('roughness' in cloned) cloned.roughness = 0.42;
      cloned.needsUpdate = true;
      return cloned;
    });
    mesh.material = next.length === 1 ? next[0]! : next;
  });
}

function FittedModel({
  url,
  longest,
  position,
  rotationY = 0,
  rotationX = 0,
  castShadow = true,
}: {
  url: string;
  longest: number;
  position: Vec3;
  rotationY?: number;
  rotationX?: number;
  castShadow?: boolean;
}) {
  const { scene } = useDiyGltf(url);
  const fitted = useMemo(
    () => fitGltfClone(scene, longest, { castShadow, receiveShadow: true }),
    [scene, longest, castShadow],
  );
  return (
    <group position={position} rotation={[rotationX, rotationY, 0]}>
      <primitive object={fitted} />
    </group>
  );
}

/** Shared mesh by kind (cessna / fighter). */
function AircraftMesh({
  kind = 'fighter',
  position,
  yaw,
  pitch = 0,
  bank = 0,
  size,
  white = false,
  /** Own-plane ghost while sitting in cockpit — see you’re inside this Cessna. */
  ghost = false,
  /** DIY circuit nested in cabin (Cessna only). */
  cabinCircuit = false,
  cabinAlert = false,
  hidden = false,
}: {
  kind?: 'cessna' | 'fighter';
  position: Vec3;
  yaw: number;
  pitch?: number;
  bank?: number;
  size: number;
  white?: boolean;
  ghost?: boolean;
  cabinCircuit?: boolean;
  cabinAlert?: boolean;
  /** Hide the airframe but keep the cabin light mounted (cockpit view). */
  hidden?: boolean;
}) {
  const url = kind === 'cessna' ? RADAR_MODELS.aircraftCessna : RADAR_MODELS.aircraft;
  const { scene } = useDiyGltf(url);
  const fitted = useMemo(() => {
    const root = fitGltfClone(scene, size, { castShadow: !ghost, receiveShadow: !ghost });
    if (white) paintAirframeWhite(root);
    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.frustumCulled = false;
      if (!ghost) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mesh.material = mats.map((mat) => {
        const cloned = (mat as THREE.MeshStandardMaterial).clone();
        cloned.transparent = true;
        cloned.opacity = 0.2;
        cloned.depthWrite = false;
        cloned.needsUpdate = true;
        return cloned;
      });
      if (Array.isArray(mesh.material) && mesh.material.length === 1) {
        mesh.material = mesh.material[0]!;
      }
    });
    return root;
  }, [scene, size, white, ghost]);
  return (
    <group position={position} rotation={[pitch, yaw, bank]}>
      <primitive object={fitted} visible={!hidden} />
      {cabinCircuit && kind === 'cessna' ? <PlaneCabinCircuit alert={cabinAlert} hidden={hidden} /> : null}
    </group>
  );
}

/** DIY radar board — sits in the Cessna cabin (local space), not on the ground. */
function PlaneCabinCircuit({ alert, hidden = false }: { alert: boolean; hidden?: boolean }) {
  const ledRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame(({ clock }) => {
    const blink = alert && Math.sin(clock.elapsedTime * 18) > -0.15;
    if (ledRef.current) {
      ledRef.current.color.set(blink ? '#ff0000' : alert ? '#ff1744' : '#69f0ae');
      ledRef.current.emissive.set(blink ? '#ff0000' : alert ? '#ff1744' : '#00c853');
      ledRef.current.emissiveIntensity = blink ? 4.8 : alert ? 1.8 : 0.35;
    }
    if (lightRef.current) {
      lightRef.current.intensity = hidden ? 0 : blink ? 4.5 : alert ? 0.8 : 0;
      lightRef.current.color.set(blink ? '#ff0000' : '#ff1744');
    }
  });

  return (
    /* Child of airframe group — dash / cabin shelf inside the Cessna */
    <group position={[0.02, 0.58, 0.42]} rotation={[0.2, 0, 0]} scale={0.42}>
      <group visible={!hidden}>
      <mesh castShadow>
        <boxGeometry args={[0.28, 0.03, 0.38]} />
        <meshStandardMaterial color="#1b5e20" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.045, -0.05]}>
        <boxGeometry args={[0.2, 0.035, 0.12]} />
        <meshStandardMaterial
          ref={ledRef as never}
          color="#69f0ae"
          emissive="#00c853"
          emissiveIntensity={0.35}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[-0.06, 0.045, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 0.03, 10]} />
        <meshStandardMaterial color="#90a4ae" metalness={0.4} />
      </mesh>
      <mesh position={[0.06, 0.045, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 0.03, 10]} />
        <meshStandardMaterial color="#90a4ae" metalness={0.4} />
      </mesh>
      </group>
      {/* Outside the hidden group: dropping it would change numPointLights and recompile every shader. */}
      <pointLight ref={lightRef} position={[0, 0.14, 0]} intensity={0} distance={4.5} color="#ff0000" />
    </group>
  );
}

/** DIY ultrasonic + board on the tower cab — “cockpit” sensor station. */
function TowerCockpitCircuit({
  servoDeg,
  distanceCm,
  alert,
}: {
  servoDeg: number;
  distanceCm: number;
  alert: boolean;
}) {
  const boardPos: Vec3 = [
    CONTROL_TOWER_POS[0] + 0.55,
    CONTROL_TOWER_POS[1] + 3.35,
    CONTROL_TOWER_POS[2] + 0.35,
  ];
  return (
    <group position={boardPos} rotation={[0, Math.PI * 0.35, 0]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.55, 0.04, 0.9]} />
        <meshStandardMaterial color="#1b5e20" roughness={0.7} metalness={0.1} />
      </mesh>
      <mesh position={[0, 0.06, 0.12]}>
        <boxGeometry args={[0.28, 0.08, 0.18]} />
        <meshStandardMaterial color="#263238" roughness={0.55} />
      </mesh>
      {/* OLED strip */}
      <mesh position={[0, 0.09, -0.18]}>
        <boxGeometry args={[0.36, 0.02, 0.16]} />
        <meshStandardMaterial
          color={alert ? '#ff5252' : '#69f0ae'}
          emissive={alert ? '#ff1744' : '#00e676'}
          emissiveIntensity={0.85}
          toneMapped={false}
        />
      </mesh>
      {/* Ultrasonic “eyes” */}
      <mesh position={[-0.12, 0.08, 0.38]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 0.05, 12]} />
        <meshStandardMaterial color="#90a4ae" metalness={0.4} roughness={0.35} />
      </mesh>
      <mesh position={[0.12, 0.08, 0.38]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 0.05, 12]} />
        <meshStandardMaterial color="#90a4ae" metalness={0.4} roughness={0.35} />
      </mesh>
      {/* Tiny servo indicator */}
      <mesh position={[0.2, 0.1, 0.05]} rotation={[0, ((90 - servoDeg) * Math.PI) / 180, 0]}>
        <boxGeometry args={[0.02, 0.02, 0.14]} />
        <meshStandardMaterial color="#ffeb3b" />
      </mesh>
      {/* Keep distance reading driving LED brightness */}
      <pointLight
        position={[0, 0.2, 0]}
        intensity={alert ? 1.4 : Math.max(0.15, 1.2 - distanceCm / 80)}
        distance={2.5}
        color={alert ? '#ff5252' : '#69f0ae'}
      />
    </group>
  );
}

function Crj900Line() {
  return (
    <>
      {CRJ900_LINE.map((spot) => (
        <FittedModel
          key={spot.key}
          url={RADAR_MODELS.aircraftCrj900}
          longest={MODEL_FIT.aircraftCrj900}
          position={spot.position}
          rotationY={spot.yaw}
        />
      ))}
    </>
  );
}

/**
 * Keep only the GLB’s own cloud textures — no solid white planes.
 * Specular-glossiness Dubai clouds often lose alpha if we force Standard mats.
 */
function prepareCloudRoot(scene: THREE.Object3D, longest: number): THREE.Object3D {
  const root = fitGltfClone(scene, longest, {
    castShadow: false,
    receiveShadow: false,
    groundY: false,
  });
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = false;
    mesh.renderOrder = 900;

    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const next = mats.map((mat) => {
      const src = mat as THREE.MeshStandardMaterial & {
        map?: THREE.Texture | null;
        emissiveMap?: THREE.Texture | null;
        alphaMap?: THREE.Texture | null;
        opacity?: number;
      };
      const map = src.map ?? src.emissiveMap ?? null;
      if (!map) {
        // No texture → hide (never show a blank white quad).
        return new THREE.MeshBasicMaterial({ visible: false });
      }
      map.colorSpace = THREE.SRGBColorSpace;
      map.needsUpdate = true;
      // Soft grey tint — distant sky clouds, not bright foreground sheets
      const baseOpacity = typeof src.opacity === 'number' ? src.opacity : 1;
      const opacity = Math.min(0.9, Math.max(0.55, baseOpacity < 0.2 ? 0.75 : baseOpacity * 0.9));
      return new THREE.MeshBasicMaterial({
        map,
        color: '#d0d6dc',
        transparent: true,
        opacity,
        depthWrite: false,
        depthTest: false,
        side: THREE.DoubleSide,
        toneMapped: false,
        fog: false,
      });
    });
    mesh.material = next.length === 1 ? next[0]! : next;
  });
  return root;
}

/**
 * Same two GLBs only — spread across the full sky (behind / above the field).
 */
const DUBAI_CLOUD_SPOTS = [
  { position: [-28, 22, -26] as [number, number, number], yaw: 0.2, scale: 1.05 },
  { position: [-8, 26, -30] as [number, number, number], yaw: -0.4, scale: 0.95 },
  { position: [12, 24, -28] as [number, number, number], yaw: 0.7, scale: 1 },
  { position: [32, 20, -24] as [number, number, number], yaw: -1.0, scale: 0.9 },
  { position: [-36, 28, -18] as [number, number, number], yaw: 1.2, scale: 0.85 },
  { position: [4, 30, -36] as [number, number, number], yaw: -0.2, scale: 1.1 },
  { position: [24, 27, -32] as [number, number, number], yaw: 0.55, scale: 0.88 },
  { position: [-18, 18, -34] as [number, number, number], yaw: -0.75, scale: 1 },
] as const;

const TEST_CLOUD_SPOTS = [
  { position: [-22, 19, -20] as [number, number, number], yaw: 0.35, scale: 1.1 },
  { position: [0, 23, -22] as [number, number, number], yaw: -0.5, scale: 1 },
  { position: [18, 21, -26] as [number, number, number], yaw: 0.9, scale: 0.95 },
  { position: [-40, 24, -28] as [number, number, number], yaw: -1.1, scale: 1.05 },
  { position: [38, 22, -20] as [number, number, number], yaw: 0.25, scale: 1 },
  { position: [-12, 29, -38] as [number, number, number], yaw: 0.6, scale: 0.9 },
  { position: [8, 17, -18] as [number, number, number], yaw: -0.85, scale: 1.15 },
  { position: [28, 25, -40] as [number, number, number], yaw: 1.35, scale: 0.92 },
] as const;

function SkyClouds({
  cloudDir = 'top',
  visible = true,
}: {
  cloudDir?: 'top' | 'left' | 'right';
  visible?: boolean;
}) {
  const dubai = useDiyGltf(RADAR_MODELS.dubaiClouds);
  const puff = useDiyGltf(RADAR_MODELS.cloudTest);
  const offset = cloudFieldOffset(cloudDir);

  const dubaiTemplate = useMemo(
    () => prepareCloudRoot(dubai.scene, MODEL_FIT.dubaiClouds),
    [dubai.scene],
  );
  const puffTemplate = useMemo(
    () => prepareCloudRoot(puff.scene, MODEL_FIT.cloudTest),
    [puff.scene],
  );
  // Cloned once: cloning in render re-built all 16 clouds on every re-render.
  const dubaiClouds = useMemo(
    () => DUBAI_CLOUD_SPOTS.map(() => dubaiTemplate.clone(true)),
    [dubaiTemplate],
  );
  const puffClouds = useMemo(
    () => TEST_CLOUD_SPOTS.map(() => puffTemplate.clone(true)),
    [puffTemplate],
  );

  return (
    <group position={offset} visible={visible}>
      {DUBAI_CLOUD_SPOTS.map((spot, i) => (
        <group
          key={`dubai-cloud-${i}`}
          position={spot.position}
          rotation={[0, spot.yaw, 0]}
          scale={spot.scale}
        >
          <primitive object={dubaiClouds[i]!} />
        </group>
      ))}
      {TEST_CLOUD_SPOTS.map((spot, i) => (
        <group
          key={`test-cloud-${i}`}
          position={spot.position}
          rotation={[0.15, spot.yaw, 0]}
          scale={spot.scale}
        >
          <primitive object={puffClouds[i]!} />
        </group>
      ))}
    </group>
  );
}

function SideRoads() {
  const { scene } = useDiyGltf(RADAR_MODELS.road);
  const fitted = useMemo(
    () =>
      fitGltfClone(scene, MODEL_FIT.road, {
        castShadow: false,
        receiveShadow: true,
      }),
    [scene],
  );
  const scale: [number, number, number] = [SIDE_ROAD.widthScale, 1, 1];
  // Built once per GLB: cloning here in render re-created every segment's
  // materials on each RadarActors re-render.
  const segments = useMemo(
    () =>
      SIDE_ROAD_SEGMENTS.map((spot) => {
        const clone = fitted.clone(true);
        if (spot.opacity < 0.999) {
          clone.traverse((child) => {
            const mesh = child as THREE.Mesh;
            if (!mesh.isMesh || !mesh.material) return;
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            const next = mats.map((mat) => {
              const m = (mat as THREE.MeshStandardMaterial).clone();
              m.transparent = true;
              m.opacity = spot.opacity;
              m.depthWrite = spot.opacity > 0.55;
              m.needsUpdate = true;
              return m;
            });
            mesh.material = next.length === 1 ? next[0]! : next;
          });
        }
        return clone;
      }),
    [fitted],
  );

  return (
    <group>
      {/* Continuous asphalt underlay so seams don’t break the “infinite” read. */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[SIDE_ROAD.x, SIDE_ROAD.y - 0.04, 0]}
        receiveShadow
      >
        <planeGeometry args={[MODEL_FIT.road * 0.55 * SIDE_ROAD.widthScale, SIDE_ROAD.count * SIDE_ROAD.spacing]} />
        <meshStandardMaterial color="#3a3d42" roughness={0.95} metalness={0.05} />
      </mesh>
      {SIDE_ROAD_SEGMENTS.map((spot, i) => (
        <group
          key={spot.key}
          position={spot.position}
          rotation={[0, SIDE_ROAD.rotationY, 0]}
          scale={scale}
        >
          <primitive object={segments[i]!} />
        </group>
      ))}
    </group>
  );
}

function ScanBeam({
  servoDeg,
  alert,
  visible,
}: {
  servoDeg: number;
  alert: boolean;
  visible: boolean;
}) {
  const yaw = servoDegToYaw(servoDeg);
  return (
    <group
      position={[RADAR_SENSOR_POS[0], 0.9, RADAR_SENSOR_POS[2]]}
      rotation={[0, yaw, 0]}
      visible={visible}
    >
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -5]}>
        <planeGeometry args={[1.6, 10]} />
        <meshBasicMaterial
          color={alert ? '#ff5252' : '#69f0ae'}
          transparent
          opacity={alert ? 0.16 : 0.07}
          depthWrite={false}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

export interface RadarActorsProps {
  storyStep: RadarStoryStep;
  servoDeg: number;
  scanning: boolean;
  alert: boolean;
  planes: PlanePose[];
  cloudsActive?: boolean;
  cloudDir?: CloudDirection;
  /** Hide this plane's airframe while in its first-seat cockpit view. */
  hidePlaneKey?: string | null;
}

export function RadarActors({
  servoDeg,
  scanning,
  alert,
  planes,
  cloudsActive = false,
  cloudDir = 'top',
  hidePlaneKey = null,
}: RadarActorsProps) {
  const flyingKeys = useMemo(() => new Set(planes.map((p) => p.key)), [planes]);
  const distanceCm = (() => {
    let best = 100;
    for (const p of planes) {
      if (!p.active || p.airborne) continue;
      const d = Math.hypot(
        p.position[0] - RADAR_SENSOR_POS[0],
        p.position[2] - RADAR_SENSOR_POS[2],
      );
      best = Math.min(best, d * 3.2);
    }
    return best;
  })();

  return (
    <>
      <SideRoads />

      {/* Hidden rather than unmounted so Add Cloud doesn't re-clone the GLBs. */}
      <SkyClouds cloudDir={cloudDir} visible={cloudsActive} />

      <FittedModel
        url={RADAR_MODELS.controlTower}
        longest={MODEL_FIT.controlTower}
        position={CONTROL_TOWER_POS}
        rotationY={Math.PI * 0.35}
      />

      <TowerCockpitCircuit
        servoDeg={servoDeg}
        distanceCm={scanning ? distanceCm : 100}
        alert={alert}
      />

      <ScanBeam servoDeg={servoDeg} alert={alert} visible={scanning} />

      {/* Road aircraft — hide each while its fly path is active */}
      {PARKED_PLANES.map((p) => {
        if (flyingKeys.has(p.key)) return null;
        return (
          <AircraftMesh
            key={p.key}
            kind={p.kind}
            position={p.position}
            yaw={p.yaw}
            size={p.size}
            cabinCircuit={p.kind === 'cessna'}
          />
        );
      })}

      {WHITE_ALIGNED_PLANES.map((p) => (
        <AircraftMesh
          key={p.key}
          position={p.position}
          yaw={p.yaw}
          size={p.size}
          white
        />
      ))}

      <Crj900Line />

      <RadarAirportPeople />

      {planes.map((p) => {
        const inOwnCockpit = hidePlaneKey === p.key;
        const size =
          p.kind === 'cessna'
            ? p.key === 'plane-2'
              ? MODEL_FIT.aircraftCessna * 0.92
              : MODEL_FIT.aircraftCessna
            : MODEL_FIT.aircraft;
        return (
          <group key={p.key}>
            {/* Hide own airframe in first-seat — cabin shell is the interior.
                Hidden, not unmounted, so its cabin light keeps the light count stable. */}
            <AircraftMesh
              kind={p.kind}
              position={p.position}
              yaw={p.yaw}
              pitch={p.pitch}
              bank={p.bank}
              size={size}
              cabinCircuit={p.kind === 'cessna'}
              cabinAlert={p.cockpitAlert}
              hidden={inOwnCockpit}
            />
            {!p.airborne ? (
              <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                position={[p.position[0], SIDE_ROAD.y + 0.01, p.position[2]]}
              >
                <circleGeometry args={[1.2, 16]} />
                <meshBasicMaterial color="#000" transparent opacity={0.12} depthWrite={false} />
              </mesh>
            ) : null}
          </group>
        );
      })}
    </>
  );
}

/** Derive mover poses — Aeroplane 1 / 2 have independent clocks. */
export function positionsAtElapsed(
  _fogElapsed: number,
  fly1: boolean,
  elapsed1: number,
  fly2 = false,
  elapsed2 = 0,
  _fogActive = false,
) {
  const planes = allPlanePoses(elapsed1, fly1, elapsed2, fly2);
  return {
    planes,
    aircraftPos: planes[0]?.position ?? ([0, 0, 0] as Vec3),
    aircraftActive: true,
  };
}

