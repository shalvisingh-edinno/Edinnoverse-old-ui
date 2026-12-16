'use client';

import { Suspense, useEffect, useMemo, useRef } from 'react';

import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RainParticles } from '@/features/diy/shared/virtual-deployment-arena/three/ParticleEffects';
import { useRainAudio } from '@/features/diy/class-8/projects/flood-level-monitoring/part-c-simulation/useOceanWaveAudio';
import { useCanalWaterAudio } from './useCanalWaterAudio';
import { DRAIN_MODELS } from './drainAssets';
import { DrainSensorRig } from './DrainSensorRig';
import { DrainFloatingTrash } from './DrainFloatingTrash';
import { DrainWavySurface, FLOOD_WATER_COLOR } from './DrainWavySurface';
import {
  DRAIN_APARTMENTS,
  DRAIN_BACKDROP_TREES,
  DRAIN_DRIVING_CARS,
  DRAIN_OPPOSITE_APARTMENTS,
  DRAIN_OPPOSITE_SHOPS,
  DRAIN_SHOPS,
  DRAIN_STALLED_CAR,
  DRAIN_TREES,
  NALA_BED_Y,
  NALA_CENTER_X,
  NALA_LEFT_WALL_X,
  NALA_LENGTH,
  NALA_RIGHT_WALL_X,
  NALA_WALL_HEIGHT,
  NALA_WALL_THICKNESS,
  NALA_WIDTH,
  ROAD_GROUP_X,
  ROAD_LENGTH,
  ROAD_WIDTH,
  distanceToNalaWaterY,
} from './drainRuntime';
import { useDiyGltf } from '@/features/diy/shared/models';
import { SceneReadySignal } from '@/features/diy/shared/simulation/useSimulationSceneGate';

const FLOOR_Y = 0;
const ROAD_URL = DRAIN_MODELS.road;

function useGroundedModel(url: string, targetHeight: number) {
  const { scene } = useDiyGltf(url);
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    clone.scale.setScalar(targetHeight / Math.max(size.y, 0.001));
    clone.updateMatrixWorld(true);
    const fitted = new THREE.Box3().setFromObject(clone);
    const center = fitted.getCenter(new THREE.Vector3());
    clone.position.x -= center.x;
    clone.position.z -= center.z;
    clone.position.y -= fitted.min.y;
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    return clone;
  }, [scene, targetHeight]);
}

function prepareShopClone(source: THREE.Object3D, targetHeight: number, maxLongest: number) {
  const clone = source.clone(true);
  clone.scale.setScalar(1);
  clone.position.set(0, 0, 0);
  clone.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(clone);
  const size = box.getSize(new THREE.Vector3());
  const scale = Math.min(
    targetHeight / Math.max(size.y, 0.001),
    maxLongest / Math.max(size.x, size.z, 0.001),
  );
  clone.scale.setScalar(scale);
  clone.updateMatrixWorld(true);
  const fitted = new THREE.Box3().setFromObject(clone);
  const center = fitted.getCenter(new THREE.Vector3());
  clone.position.x -= center.x;
  clone.position.z -= center.z;
  clone.position.y -= fitted.min.y;
  clone.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  });
  return clone;
}

/** Sandy soil — same Class 8 disc look as color-sort / flood / parking. */
function createSoilTerrainTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = '#9a8f78';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 2800; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 3 + Math.random() * 22;
    const tone = Math.random();
    ctx.fillStyle =
      tone < 0.3
        ? 'rgba(120, 110, 92, 0.45)'
        : tone < 0.6
          ? 'rgba(168, 158, 135, 0.4)'
          : tone < 0.82
            ? 'rgba(90, 84, 70, 0.35)'
            : 'rgba(140, 128, 105, 0.38)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.55 + Math.random() * 0.5), Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 12000; i++) {
    const v = 90 + Math.floor(Math.random() * 70);
    ctx.fillStyle = `rgba(${v}, ${v - 8}, ${v - 18}, ${0.15 + Math.random() * 0.25})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 1 + Math.random() * 1.5, 1 + Math.random() * 1.5);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(18, 18);
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;
  return map;
}

/** Soft alpha only near the disc rim — fades into sky/fog like other sims. */
function createSoilEdgeAlpha() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.2, size / 2, size / 2, size / 2);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.78, '#ffffff');
  g.addColorStop(1, '#000000');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const map = new THREE.CanvasTexture(canvas);
  map.needsUpdate = true;
  return map;
}

function nalaHolePath() {
  const waterW = NALA_RIGHT_WALL_X - NALA_LEFT_WALL_X - NALA_WALL_THICKNESS + 0.05;
  const halfInner = waterW / 2;
  const x0 = NALA_CENTER_X - halfInner;
  const x1 = NALA_CENTER_X + halfInner;
  // Keep hole within the soil disc so the canal stays open through the ground.
  const z0 = -58;
  const z1 = 58;
  const hole = new THREE.Path();
  hole.moveTo(x0, z0);
  hole.lineTo(x1, z0);
  hole.lineTo(x1, z1);
  hole.lineTo(x0, z1);
  hole.closePath();
  return hole;
}

/**
 * Soft circular soil disc (Class 8 standard) with a nala cutout so water shows through.
 */
function SoilGround({ night }: { night: boolean }) {
  const terrainMap = useMemo(() => createSoilTerrainTexture(), []);
  const edgeAlpha = useMemo(() => createSoilEdgeAlpha(), []);

  const coreGeo = useMemo(() => {
    const radius = 68;
    const segs = 80;
    const shape = new THREE.Shape();
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const x = Math.cos(a) * radius;
      const y = Math.sin(a) * radius;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.holes.push(nalaHolePath());
    const geo = new THREE.ShapeGeometry(shape, 12);
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, []);

  useEffect(
    () => () => {
      terrainMap.dispose();
      edgeAlpha.dispose();
      coreGeo.dispose();
    },
    [terrainMap, edgeAlpha, coreGeo],
  );

  const color = night ? '#a89880' : '#c4b89a';

  return (
    <group name="drain-soil-ground">
      <mesh geometry={coreGeo} position={[0, FLOOR_Y - 0.05, 0]} receiveShadow>
        <meshStandardMaterial
          map={terrainMap}
          color={color}
          roughness={0.96}
          metalness={0.02}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh
        name="drain-soil-rim"
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, FLOOR_Y - 0.06, 0]}
        scale={[105, 105, 1]}
        receiveShadow
      >
        <circleGeometry args={[1, 80]} />
        <meshStandardMaterial
          map={terrainMap}
          alphaMap={edgeAlpha}
          color={color}
          roughness={0.97}
          metalness={0.01}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

function AsphaltRoad() {
  const { scene } = useDiyGltf(ROAD_URL);
  const segments = useMemo(() => {
    const proto = scene.clone(true);
    proto.position.set(0, 0, 0);
    proto.rotation.set(0, 0, 0);
    proto.scale.set(1, 1, 1);
    proto.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(proto);
    const size = box.getSize(new THREE.Vector3());
    const sx = ROAD_WIDTH / size.x;
    const sy = 0.05 / Math.max(size.y, 0.001);
    const segLen = size.z * sx;
    // Fog hides far ends — no need for full 220m of road meshes.
    const cover = Math.min(ROAD_LENGTH, 120);
    const count = Math.max(1, Math.ceil(cover / segLen));

    const pieces: THREE.Object3D[] = [];
    const startZ = -((count - 1) * segLen) / 2;
    for (let i = 0; i < count; i++) {
      const clone = proto.clone(true);
      clone.scale.set(sx, sy, sx);
      clone.updateMatrixWorld(true);
      const fitted = new THREE.Box3().setFromObject(clone);
      const center = fitted.getCenter(new THREE.Vector3());
      clone.position.x -= center.x;
      clone.position.z -= center.z;
      clone.position.y -= fitted.min.y;
      clone.position.z += startZ + i * segLen;
      clone.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.castShadow = false;
          mesh.receiveShadow = true;
        }
      });
      pieces.push(clone);
    }
    return pieces;
  }, [scene]);

  return (
    <group position={[ROAD_GROUP_X, FLOOR_Y, 0]}>
      {segments.map((seg, i) => (
        <primitive key={i} object={seg} />
      ))}
    </group>
  );
}

function RoadStripes() {
  const lines = useMemo(() => {
    const out: { z: number }[] = [];
    // Only near the camera / fog — long canal ends are hidden anyway.
    const span = 48;
    for (let z = -span; z < span; z += 7.5) {
      out.push({ z });
    }
    return out;
  }, []);
  return (
    <>
      {lines.map((line, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y + 0.015, line.z]}>
          <planeGeometry args={[0.12, 2.4]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.7} />
        </mesh>
      ))}
    </>
  );
}

/**
 * Canal water: same flood water-surface.glb tiles, full wall-to-wall + trash.
 */
function NalaDirtyWater({
  distanceCm,
  detailReady,
}: {
  distanceCm: number;
  detailReady: boolean;
}) {
  const fillRef = useRef<THREE.Mesh>(null);
  const surfaceYRef = useRef(distanceToNalaWaterY(distanceCm));

  // Inside brick walls, tucked slightly under lips so GLB reaches both banks.
  const waterW = NALA_RIGHT_WALL_X - NALA_LEFT_WALL_X - NALA_WALL_THICKNESS + 0.05;
  const waterL = NALA_LENGTH;

  useFrame((_, dt) => {
    const targetY = distanceToNalaWaterY(distanceCm);
    const next = THREE.MathUtils.damp(surfaceYRef.current, targetY, 5.5, dt);
    surfaceYRef.current = next;

    if (fillRef.current) {
      const fillTop = next - 0.05;
      const height = Math.max(0.28, fillTop - NALA_BED_Y);
      fillRef.current.scale.y = height;
      fillRef.current.position.y = NALA_BED_Y + height / 2;
    }
  });

  const startY = distanceToNalaWaterY(distanceCm);
  const startH = Math.max(0.28, startY - 0.05 - NALA_BED_Y);

  return (
    <group position={[NALA_CENTER_X, 0, 0]}>
      <mesh
        ref={fillRef}
        position={[0, NALA_BED_Y + startH / 2, 0]}
        scale={[1, startH, 1]}
        receiveShadow
      >
        <boxGeometry args={[waterW, 1, waterL]} />
        <meshStandardMaterial
          color={FLOOD_WATER_COLOR}
          transparent
          opacity={0.5}
          roughness={0.28}
          metalness={0.04}
          depthWrite={false}
        />
      </mesh>

      <DrainWavySurface
        width={waterW}
        length={Math.min(waterL, 105)}
        surfaceYRef={surfaceYRef}
      />
      {detailReady ? (
        <Suspense fallback={null}>
          <DrainFloatingTrash surfaceYRef={surfaceYRef} />
        </Suspense>
      ) : null}
    </group>
  );
}

function NalaChannelBed() {
  return (
    <>
      <mesh position={[NALA_CENTER_X, NALA_BED_Y - 0.08, 0]} receiveShadow>
        <boxGeometry args={[NALA_WIDTH - 0.05, 0.2, NALA_LENGTH]} />
        <meshStandardMaterial color="#1a3038" roughness={0.95} />
      </mesh>
      {/* Road-side concrete curb */}
      <mesh
        position={[NALA_LEFT_WALL_X - NALA_WALL_THICKNESS / 2 - 0.28, 0.1, 0]}
        receiveShadow
        castShadow
      >
        <boxGeometry args={[0.5, 0.32, NALA_LENGTH]} />
        <meshStandardMaterial color="#8b9099" roughness={0.9} />
      </mesh>
    </>
  );
}

/**
 * Continuous brick banks from damaged-wall.glb — segments overlap so there is
 * no visible gap along either side of the canal.
 */
function NalaBrickWalls() {
  const { scene } = useDiyGltf(DRAIN_MODELS.damagedWall);
  const { proto, step } = useMemo(() => {
    const clone = scene.clone(true);
    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    clone.scale.set(1, 1, 1);
    clone.updateMatrixWorld(true);

    const box0 = new THREE.Box3().setFromObject(clone);
    const size0 = box0.getSize(new THREE.Vector3());
    const scale = NALA_WALL_HEIGHT / Math.max(size0.y, 0.001);
    clone.scale.setScalar(scale);
    clone.updateMatrixWorld(true);

    const fitted = new THREE.Box3().setFromObject(clone);
    const size = fitted.getSize(new THREE.Vector3());
    const center = fitted.getCenter(new THREE.Vector3());
    clone.position.x -= center.x;
    clone.position.z -= center.z;
    clone.position.y -= fitted.min.y;

    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = false;
        mesh.receiveShadow = true;
        mesh.frustumCulled = true;
      }
    });

    // Longest horizontal span becomes the tiling length after we rotate ±90°.
    const along = Math.max(size.x, size.z, 0.5);
    // Slight overlap — continuous wall without doubling every segment.
    const stepLen = along * 0.88;
    return { proto: clone, step: stepLen };
  }, [scene]);

  const placements = useMemo(() => {
    // Cover fog range, not the full 220m mesh length.
    const cover = Math.min(NALA_LENGTH, 110);
    const count = Math.max(4, Math.ceil((cover + step * 2) / step));
    const startZ = -((count - 1) * step) / 2;
    const spots: {
      key: string;
      x: number;
      z: number;
      rotationY: number;
    }[] = [];
    for (let i = 0; i < count; i++) {
      const z = startZ + i * step;
      spots.push({
        key: `L-${i}`,
        x: NALA_LEFT_WALL_X,
        z,
        rotationY: Math.PI / 2,
      });
      spots.push({
        key: `R-${i}`,
        x: NALA_RIGHT_WALL_X,
        z,
        rotationY: -Math.PI / 2,
      });
    }
    return spots;
  }, [step]);

  return (
    <>
      {placements.map((spot) => (
        <group
          key={spot.key}
          position={[spot.x, 0, spot.z]}
          rotation={[0, spot.rotationY, 0]}
        >
          <primitive object={proto.clone(true)} />
        </group>
      ))}
    </>
  );
}

function StreetShop({
  url,
  targetHeight,
  maxLongest,
  position,
  rotationY,
}: Omit<(typeof DRAIN_SHOPS)[number], 'key'> | Omit<(typeof DRAIN_OPPOSITE_SHOPS)[number], 'key'>) {
  const { scene } = useDiyGltf(url);
  const model = useMemo(
    () => prepareShopClone(scene, targetHeight, maxLongest),
    [scene, targetHeight, maxLongest],
  );
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={model} />
    </group>
  );
}

function ApartmentBackdrop({
  position,
  rotationY,
  modelUrl,
  targetHeight,
  maxFootprint,
}: (typeof DRAIN_APARTMENTS)[number] | (typeof DRAIN_OPPOSITE_APARTMENTS)[number]) {
  const { scene } = useDiyGltf(modelUrl);
  const building = useMemo(() => {
    const clone = scene.clone(true);
    clone.scale.setScalar(1);
    clone.position.set(0, 0, 0);
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const scale = Math.min(
      targetHeight / Math.max(size.y, 0.001),
      maxFootprint / Math.max(size.x, size.z, 0.001),
    );
    clone.scale.setScalar(scale);
    clone.updateMatrixWorld(true);
    const fitted = new THREE.Box3().setFromObject(clone);
    const center = fitted.getCenter(new THREE.Vector3());
    clone.position.x -= center.x;
    clone.position.z -= center.z;
    clone.position.y -= fitted.min.y;
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    return clone;
  }, [scene, targetHeight, maxFootprint]);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={building} />
    </group>
  );
}

function StalledCar({ visible }: { visible: boolean }) {
  const car = useGroundedModel(DRAIN_STALLED_CAR.modelUrl, DRAIN_STALLED_CAR.size);
  // Stays mounted; mesh visibility is free (no first-overflow compile hitch).
  return (
    <group
      position={DRAIN_STALLED_CAR.position}
      rotation={[0, DRAIN_STALLED_CAR.rotationY, 0]}
      visible={visible}
    >
      <primitive object={car} />
    </group>
  );
}

function SidewalkStrip() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-5.8, FLOOR_Y + 0.02, 0]} receiveShadow>
      <planeGeometry args={[3.2, 120]} />
      <meshStandardMaterial color="#6b7280" roughness={0.88} />
    </mesh>
  );
}

/** Canal banks + behind houses/buildings — every tree kind from shared sims. */
function DrainTreeLine() {
  const all = useMemo(() => [...DRAIN_TREES, ...DRAIN_BACKDROP_TREES], []);
  return (
    <>
      {all.map((spot, i) => (
        <DrainTreeInstance key={`drain-tree-${i}`} spot={spot} />
      ))}
    </>
  );
}

function DrainTreeInstance({
  spot,
}: {
  spot: {
    url: string;
    position: [number, number, number];
    height: number;
    scale: number;
  };
}) {
  const tree = useGroundedModel(spot.url, spot.height);
  const object = useMemo(() => tree.clone(true), [tree]);
  return (
    <group position={spot.position} scale={spot.scale}>
      <primitive object={object} />
    </group>
  );
}

function DrivingCar({
  laneX,
  startZ,
  speed,
  direction,
  modelUrl,
}: (typeof DRAIN_DRIVING_CARS)[number]) {
  const group = useRef<THREE.Group>(null);
  const z = useRef<number>(startZ);
  const car = useGroundedModel(modelUrl, 2.35);
  const half = ROAD_LENGTH / 2 - 4;

  useFrame((_, delta) => {
    if (!group.current) return;
    z.current += speed * direction * delta;
    if (direction > 0 && z.current > half) z.current = -half;
    if (direction < 0 && z.current < -half) z.current = half;
    group.current.position.z = z.current;
  });

  return (
    <group
      ref={group}
      position={[laneX, 0, startZ]}
      rotation={[0, direction > 0 ? 0 : Math.PI, 0]}
    >
      <primitive object={car} />
    </group>
  );
}

export interface DrainEnvironmentProps {
  distanceCm: number;
  buzzerOn: boolean;
  night?: boolean;
  raining?: boolean;
  muted?: boolean;
  /** Trees / cars / apartments after first-wave cover hides. */
  detailReady?: boolean;
  /** Fires once this boundary's street models have loaded — the first view. */
  onMainReady?: () => void;
}

/** First-wave: shops | sidewalk | road | brick nala with dirty water. */
export function DrainEnvironment({
  distanceCm,
  buzzerOn,
  night = false,
  raining = false,
  muted = false,
  detailReady = false,
  onMainReady,
}: DrainEnvironmentProps) {
  useRainAudio({ raining, muted });
  useCanalWaterAudio({ active: true, raining, muted });
  const overflow = distanceCm < 28;

  return (
    <>
      <SoilGround night={night} />

      <Suspense fallback={null}>
        <SidewalkStrip />
        <AsphaltRoad />
        <RoadStripes />

        <NalaChannelBed />
        <NalaBrickWalls />
        <NalaDirtyWater distanceCm={distanceCm} detailReady={detailReady} />

        <DrainSensorRig buzzerOn={buzzerOn} />
        {/* Inside this boundary, so the loading cover waits for these models
            rather than lifting on bare ground while they download. */}
        {onMainReady ? <SceneReadySignal onReady={onMainReady} /> : null}

        {DRAIN_SHOPS.filter((s) => s.url.includes('smart-drainage-monitoring/shop')).map(
          ({ key, ...shop }) => (
            <StreetShop key={key} {...shop} />
          ),
        )}
        {DRAIN_OPPOSITE_SHOPS.filter((s) => s.url.includes('smart-drainage-monitoring/shop')).map(
          ({ key, ...shop }) => (
            <StreetShop key={key} {...shop} />
          ),
        )}

        {/* Own Suspense: detail loads must not hide the street/buzzer lights in this boundary (light count → recompile). */}
        {detailReady ? (
          <Suspense fallback={null}>
            {DRAIN_SHOPS.filter((s) => !s.url.includes('smart-drainage-monitoring/shop')).map(
              ({ key, ...shop }) => (
                <StreetShop key={key} {...shop} />
              ),
            )}
            {DRAIN_OPPOSITE_SHOPS.filter((s) => !s.url.includes('smart-drainage-monitoring/shop')).map(
              ({ key, ...shop }) => (
                <StreetShop key={key} {...shop} />
              ),
            )}
            <DrainTreeLine />
            {DRAIN_APARTMENTS.map((apt, i) => (
              <ApartmentBackdrop key={`apt-${i}`} {...apt} />
            ))}
            {DRAIN_OPPOSITE_APARTMENTS.map((apt, i) => (
              <ApartmentBackdrop key={`opp-apt-${i}`} {...apt} />
            ))}
            {DRAIN_DRIVING_CARS.map((car, i) => (
              <DrivingCar key={`drive-${i}`} {...car} />
            ))}
            <StalledCar visible={overflow} />
          </Suspense>
        ) : null}

        <pointLight
          position={[-6, 5, 8]}
          intensity={night ? 1.1 : 0}
          color="#ffe9a8"
          distance={18}
          decay={2}
        />
        <pointLight
          position={[6, 5, -8]}
          intensity={night ? 0.85 : 0}
          color="#ffe9a8"
          distance={16}
          decay={2}
        />
      </Suspense>

      <RainParticles
        intensity={raining ? 1.05 : 0}
        spread={90}
        count={420}
        position={[0, 0, 0]}
      />
    </>
  );
}
