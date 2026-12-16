'use client';

import { Suspense, useEffect, useMemo } from 'react';

import * as THREE from 'three';
import { fitGltfClone, RoadsideScenery } from '@/features/diy/shared/simulation/environment';
import { RADAR_MODELS } from './radarAssets';
import {
  AIRFIELD_ABANDONED_BUILDINGS,
  AIRFIELD_BUILDINGS,
  AIRFIELD_OLD_BUILDINGS,
  AIRFIELD_TREES,
  MODEL_FIT,
  RADAR_SKY_SUN_POS,
  SIDE_ROAD,
} from './radarRuntime';
import { RadarActors, type RadarActorsProps } from './RadarActors';
import { RadarSky } from './RadarSky';
import { useDiyGltf } from '@/features/diy/shared/models';

/** Keep textures in sRGB so the airport paint / tarmac stay correct. */
function fixAirfieldMaterials(root: THREE.Object3D) {
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = true;

    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (!mat) continue;
      const std = mat as THREE.MeshStandardMaterial;
      if (std.map) {
        std.map.colorSpace = THREE.SRGBColorSpace;
        std.map.needsUpdate = true;
      }
      if (std.emissiveMap) {
        std.emissiveMap.colorSpace = THREE.SRGBColorSpace;
      }
      if (std.transparent && (std.opacity ?? 1) >= 0.98) {
        std.transparent = false;
        std.depthWrite = true;
      }
      std.needsUpdate = true;
    }
  });
}

/** Asphalt runway — grey tarmac + white centre / edge markings (cockpit look-ahead). */
function createRunwayTexture() {
  const w = 512;
  const h = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#3a4048';
  ctx.fillRect(0, 0, w, h);

  // Speckle / wear
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const v = 48 + Math.floor(Math.random() * 40);
    ctx.fillStyle = `rgba(${v},${v + 2},${v + 4},${0.12 + Math.random() * 0.2})`;
    ctx.fillRect(x, y, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }

  // Edge lines
  ctx.fillStyle = '#f2f4f7';
  ctx.fillRect(28, 0, 14, h);
  ctx.fillRect(w - 42, 0, 14, h);

  // Dashed centre line
  const dashH = 90;
  const gap = 70;
  for (let y = 40; y < h; y += dashH + gap) {
    ctx.fillRect(w / 2 - 7, y, 14, dashH);
  }

  // Touchdown bars (pairs of short bars either side of centre)
  for (let row = 0; row < 4; row++) {
    const y = 280 + row * 220;
    ctx.fillRect(w / 2 - 95, y, 55, 18);
    ctx.fillRect(w / 2 + 40, y, 55, 18);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 1);
  map.anisotropy = 8;
  map.needsUpdate = true;
  return map;
}

function createGrassStripTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#5f7a45';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 2400; i++) {
    const g = 70 + Math.floor(Math.random() * 55);
    ctx.fillStyle = `rgb(${40 + (g % 30)},${g},${35 + (g % 20)})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(6, 18);
  map.needsUpdate = true;
  return map;
}

/**
 * Long asphalt runway under / ahead of the road Cessnas (yaw = π → look −Z).
 * Replaces the dirt strip in the cockpit windshield with aeroplane ground.
 */
function AirportRunway() {
  const asphalt = useMemo(() => createRunwayTexture(), []);
  const grass = useMemo(() => createGrassStripTexture(), []);

  useEffect(() => {
    return () => {
      asphalt.dispose();
      grass.dispose();
    };
  }, [asphalt, grass]);

  const x = SIDE_ROAD.x;
  const y = 0.04;
  /** Stretch ahead (−Z) and behind parked planes so taxi + takeoff stay on tarmac. */
  const length = 110;
  const width = 22;
  const zCenter = -8;

  return (
    <group>
      {/* Grass shoulders */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x - width * 0.72, y - 0.01, zCenter]} receiveShadow>
        <planeGeometry args={[14, length]} />
        <meshStandardMaterial map={grass} color="#6a8550" roughness={0.95} metalness={0.02} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x + width * 0.72, y - 0.01, zCenter]} receiveShadow>
        <planeGeometry args={[14, length]} />
        <meshStandardMaterial map={grass} color="#6a8550" roughness={0.95} metalness={0.02} />
      </mesh>

      {/* Main asphalt runway */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x, y, zCenter]} receiveShadow>
        <planeGeometry args={[width, length]} />
        <meshStandardMaterial
          map={asphalt}
          color="#9aa3ad"
          roughness={0.92}
          metalness={0.04}
          fog={false}
        />
      </mesh>
    </group>
  );
}

/** Sandy soil — same look as color-sorting / parking sims. */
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

function createSoilEdgeAlpha() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  // Soft fade near the rim — matches color-sorting / parking sims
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

function SoilGround() {
  const terrainMap = useMemo(() => createSoilTerrainTexture(), []);
  const edgeAlpha = useMemo(() => createSoilEdgeAlpha(), []);

  useEffect(() => {
    return () => {
      terrainMap.dispose();
      edgeAlpha.dispose();
    };
  }, [terrainMap, edgeAlpha]);

  const color = '#c4b89a';

  return (
    <group>
      {/* Solid soil under the airfield — a bit larger than before */}
      <mesh
        name="radar-soil-core"
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.05, 0]}
        receiveShadow
      >
        <circleGeometry args={[88, 80]} />
        <meshStandardMaterial
          map={terrainMap}
          color={color}
          roughness={0.96}
          metalness={0.02}
          fog={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Soft fade only at the outer ground edge into the sky */}
      <mesh
        name="radar-soil-rim"
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.06, 0]}
        scale={[118, 118, 1]}
        receiveShadow
      >
        <circleGeometry args={[1, 80]} />
        <meshStandardMaterial
          map={terrainMap}
          alphaMap={edgeAlpha}
          color={color}
          roughness={0.96}
          metalness={0.02}
          transparent
          depthWrite={false}
          fog={false}
        />
      </mesh>
    </group>
  );
}

function AirfieldGround() {
  const { scene } = useDiyGltf(RADAR_MODELS.airfield);
  const fitted = useMemo(() => {
    const root = fitGltfClone(scene, MODEL_FIT.airfield, {
      castShadow: true,
      receiveShadow: true,
      groundY: true,
    });
    // Stretch height so the terminal / building reads bigger.
    root.scale.y *= MODEL_FIT.airfieldHeightScale;
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    root.position.y -= box.min.y;
    fixAirfieldMaterials(root);
    return root;
  }, [scene]);

  return (
    <group position={[0, 0, -2]}>
      <primitive object={fitted} />
    </group>
  );
}

export type RadarEnvironmentProps = RadarActorsProps & {
  /** Cloud GLBs in the sky when Add Cloud is on. */
  cloudsActive?: boolean;
};

export function RadarEnvironment({ cloudsActive = false, ...props }: RadarEnvironmentProps) {
  return (
    <>
      <color attach="background" args={['#7eb4d4']} />
      <fog attach="fog" args={['#7eb4d4', 140, 320]} />
      <hemisphereLight args={['#c5d8e8', '#7a7368', 0.48]} />
      <directionalLight
        position={RADAR_SKY_SUN_POS}
        intensity={1.05}
        color="#ffe2b8"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-far={80}
        shadow-camera-left={-35}
        shadow-camera-right={35}
        shadow-camera-top={35}
        shadow-camera-bottom={-35}
      />
      <directionalLight intensity={0.32} position={[-8, 12, 6]} color="#cfe0ef" />
      <ambientLight intensity={0.42} />

      <RadarSky />
      <SoilGround />
      <AirportRunway />
      <AirfieldGround />
      <Suspense fallback={null}>
        <RoadsideScenery
          trees={AIRFIELD_TREES}
          buildings={AIRFIELD_BUILDINGS}
          oldBuildings={AIRFIELD_OLD_BUILDINGS}
          abandonedBuildings={AIRFIELD_ABANDONED_BUILDINGS}
          buildingShadows
        />
      </Suspense>
      <RadarActors {...props} cloudsActive={cloudsActive} />
    </>
  );
}

