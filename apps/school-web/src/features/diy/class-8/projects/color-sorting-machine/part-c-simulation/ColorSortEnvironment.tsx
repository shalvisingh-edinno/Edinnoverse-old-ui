'use client';

import { lazy, Suspense, useEffect, useMemo } from 'react';

import * as THREE from 'three';
import { resolveModelUrl } from '@/features/diy/shared/models';
import { ENV_MODELS, fitGltfClone } from '@/features/diy/shared/simulation/environment/gltfFit';
import { RoadsideScenery } from '@/features/diy/shared/simulation/environment/RoadsideScenery';
import { COLOR_SORT_MODELS } from './colorSortAssets';
import { ColorSortActors, type ColorSortActorsProps } from './ColorSortActors';
import {
  FACTORY_INTERIOR_CONTAINERS,
  FACTORY_INTERIOR_TRUCKS,
  FACTORY_YARD_ABANDONED_BUILDINGS,
  FACTORY_YARD_BUILDINGS,
  FACTORY_YARD_CONTAINERS,
  FACTORY_YARD_OLD_BUILDINGS,
  FACTORY_YARD_REAL_TREES,
  FACTORY_YARD_SHOPS,
  FACTORY_YARD_TREES,
  FACTORY_YARD_TRUCKS,
  LIGHT_POLE_SPOTS,
  MODEL_FIT,
  WALL_LIGHT_SPOTS,
} from './colorSortRuntime';
import { useDiyGltf } from '@/features/diy/shared/models';

const ColorSortYardPeople = lazy(() =>
  import('./ColorSortYardPeople').then((mod) => ({ default: mod.ColorSortYardPeople })),
);

function FactoryRoom() {
  const { scene } = useDiyGltf(resolveModelUrl(COLOR_SORT_MODELS.factory));
  const model = useMemo(() => {
    const clone = fitGltfClone(scene, MODEL_FIT.factoryLongest, {
      castShadow: true,
      receiveShadow: true,
    });
    clone.scale.x *= 1.2;
    clone.scale.z *= 1.25;
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.frustumCulled = false;
    });
    return clone;
  }, [scene]);
  return <primitive object={model} position={[-0.2, 0, -0.35]} rotation={[0, Math.PI / 2, 0]} />;
}

function ConveyorMachine() {
  const { scene } = useDiyGltf(resolveModelUrl(COLOR_SORT_MODELS.conveyor));
  const model = useMemo(() => {
    const clone = fitGltfClone(scene, MODEL_FIT.conveyorLongest, {
      castShadow: true,
      receiveShadow: true,
    });
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.frustumCulled = false;
    });
    return clone;
  }, [scene]);
  return <primitive object={model} position={[0, 0, 0]} rotation={[0, Math.PI, 0]} />;
}

/** Sandy soil — opaque yard + soft rim fade (same look as parking / defence). */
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

/** Soft alpha only near the disc rim — ground stays solid under the factory. */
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

function SoilGround({ night }: { night: boolean }) {
  const terrainMap = useMemo(() => createSoilTerrainTexture(), []);
  const edgeAlpha = useMemo(() => createSoilEdgeAlpha(), []);

  useEffect(() => {
    return () => {
      terrainMap.dispose();
      edgeAlpha.dispose();
    };
  }, [terrainMap, edgeAlpha]);

  const color = night ? '#a89880' : '#c4b89a';

  return (
    <group>
      {/* Solid soil under the yard — always visible (no full-disc transparency). */}
      <mesh
        name="color-sort-soil-core"
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.05, 0]}
        receiveShadow
      >
        <circleGeometry args={[62, 80]} />
        <meshStandardMaterial
          map={terrainMap}
          color={color}
          roughness={0.96}
          metalness={0.02}
          fog={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Soft fade only at the outer ground edge into the sky. */}
      <mesh
        name="color-sort-soil-rim"
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.06, 0]}
        scale={[105, 105, 1]}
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

function LightPole({
  spot,
  lit,
}: {
  spot: (typeof LIGHT_POLE_SPOTS)[number];
  lit: boolean;
}) {
  const { scene } = useDiyGltf(ENV_MODELS.lightPole);
  const { model, emissives } = useMemo(() => {
    const clone = fitGltfClone(scene, MODEL_FIT.lightPoleHeight, {
      castShadow: true,
      receiveShadow: true,
    });
    const mats: THREE.MeshStandardMaterial[] = [];
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.frustumCulled = false;
      const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of list) {
        const std = mat as THREE.MeshStandardMaterial;
        if (std?.emissive) mats.push(std);
      }
    });
    return { model: clone, emissives: mats };
  }, [scene]);

  useEffect(() => {
    for (const mat of emissives) {
      if (lit) {
        mat.emissive.set('#ffe082');
        mat.emissiveIntensity = 1.15;
      } else {
        mat.emissive.set('#111111');
        mat.emissiveIntensity = 0.02;
      }
    }
  }, [emissives, lit]);

  const lampY = MODEL_FIT.lightPoleHeight * 0.88;

  return (
    <group position={[spot.x, spot.y, spot.z]} rotation={[0, spot.yaw, 0]}>
      <primitive object={model} />
      {/* Always mounted — toggling lamps by mount changed light counts and recompiled every shader on Day/Night. */}
      <spotLight
        position={[0, lampY, 0]}
        angle={0.85}
        penumbra={0.55}
        intensity={lit ? 14 : 0}
        color="#ffecb3"
        distance={26}
        decay={1.6}
        castShadow={false}
      >
        <object3D position={[0, -10, 0]} />
      </spotLight>
      <pointLight
        position={[0, lampY - 0.35, 0]}
        intensity={lit ? 4.8 : 0}
        color="#ffe082"
        distance={20}
        decay={1.7}
      />
    </group>
  );
}

function FactoryYardLights({ night }: { night: boolean }) {
  return (
    <Suspense fallback={null}>
      {LIGHT_POLE_SPOTS.map((spot, i) => (
        <LightPole key={`pole-${i}`} spot={spot} lit={night} />
      ))}
    </Suspense>
  );
}

function WallLight({
  spot,
  lit,
}: {
  spot: (typeof WALL_LIGHT_SPOTS)[number];
  lit: boolean;
}) {
  const { scene } = useDiyGltf(ENV_MODELS.wallLight);
  const { model, emissives } = useMemo(() => {
    const clone = fitGltfClone(scene, MODEL_FIT.wallLightLongest, {
      castShadow: true,
      receiveShadow: true,
      groundY: false,
    });
    const mats: THREE.MeshStandardMaterial[] = [];
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.frustumCulled = false;
      const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of list) {
        const std = mat as THREE.MeshStandardMaterial;
        if (std?.emissive) mats.push(std);
      }
    });
    return { model: clone, emissives: mats };
  }, [scene]);

  useEffect(() => {
    for (const mat of emissives) {
      if (lit) {
        mat.emissive.set('#fff3c4');
        mat.emissiveIntensity = 1.35;
      } else {
        mat.emissive.set('#111111');
        mat.emissiveIntensity = 0.02;
      }
    }
  }, [emissives, lit]);

  return (
    <group position={[spot.x, spot.y, spot.z]} rotation={[0, spot.yaw, 0]}>
      <primitive object={model} />
      {/* Always mounted at 0 intensity when off — see LightPole. */}
      <spotLight
        position={[0, 0, 0.15]}
        angle={0.95}
        penumbra={0.5}
        intensity={lit ? 11 : 0}
        color="#fff6e0"
        distance={14}
        decay={1.55}
        castShadow={false}
      >
        <object3D position={[0, -4, 6]} />
      </spotLight>
      <pointLight
        position={[0, -0.1, 0.35]}
        intensity={lit ? 3.6 : 0}
        color="#ffe9a8"
        distance={12}
        decay={1.65}
      />
    </group>
  );
}

function FactoryInteriorWallLights({ night }: { night: boolean }) {
  return (
    <Suspense fallback={null}>
      {WALL_LIGHT_SPOTS.map((spot, i) => (
        <WallLight key={`wall-light-${i}`} spot={spot} lit={night} />
      ))}
    </Suspense>
  );
}

/** Height-fit clone — same fitting as hospital mall / dagashiya shop. */
function prepareShopClone(source: THREE.Object3D, targetHeight: number, maxLongest = 0) {
  const clone = source.clone(true);
  clone.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
  });
  const box = new THREE.Box3().setFromObject(clone);
  const size = box.getSize(new THREE.Vector3());
  let scale = targetHeight / Math.max(size.y, 0.01);
  if (maxLongest > 0) {
    const longest = Math.max(size.x, size.z) * scale;
    if (longest > maxLongest) scale *= maxLongest / longest;
  }
  clone.scale.setScalar(scale);
  const b2 = new THREE.Box3().setFromObject(clone);
  clone.position.x -= (b2.max.x + b2.min.x) / 2;
  clone.position.z -= (b2.max.z + b2.min.z) / 2;
  clone.position.y -= b2.min.y;
  return clone;
}

function FactoryYardShop({
  url,
  targetHeight,
  maxLongest,
  position,
  rotationY,
}: {
  url: string;
  targetHeight: number;
  maxLongest: number;
  position: [number, number, number];
  rotationY: number;
}) {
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

function FactoryYardShops() {
  return (
    <Suspense fallback={null}>
      {FACTORY_YARD_SHOPS.map((shop) => (
        <FactoryYardShop
          key={shop.key}
          url={shop.url}
          targetHeight={shop.targetHeight}
          maxLongest={shop.maxLongest}
          position={shop.position}
          rotationY={shop.rotationY}
        />
      ))}
    </Suspense>
  );
}

/** One GLB → N grounded clones (truck / shipping containers). */
function FactoryCargoBatch({
  url,
  placements,
}: {
  url: string;
  placements: readonly {
    id: string;
    position: [number, number, number];
    rotationY: number;
    size: number;
  }[];
}) {
  const { scene } = useDiyGltf(resolveModelUrl(url));
  const clones = useMemo(
    () =>
      placements.map((p) =>
        fitGltfClone(scene, p.size, {
          castShadow: true,
          receiveShadow: true,
        }),
      ),
    [scene, placements],
  );

  return (
    <group>
      {clones.map((obj, i) => {
        const p = placements[i]!;
        return (
          <group key={p.id} position={p.position} rotation={[0, p.rotationY, 0]}>
            <primitive object={obj} />
          </group>
        );
      })}
    </group>
  );
}

function FactoryCargoProps() {
  return (
    <Suspense fallback={null}>
      <FactoryCargoBatch url={COLOR_SORT_MODELS.truckPack} placements={FACTORY_YARD_TRUCKS} />
      <FactoryCargoBatch
        url={COLOR_SORT_MODELS.shippingContainer}
        placements={FACTORY_YARD_CONTAINERS}
      />
      <FactoryCargoBatch
        url={COLOR_SORT_MODELS.truckPack}
        placements={FACTORY_INTERIOR_TRUCKS}
      />
      <FactoryCargoBatch
        url={COLOR_SORT_MODELS.shippingContainer}
        placements={FACTORY_INTERIOR_CONTAINERS}
      />
    </Suspense>
  );
}

/** Realistic common-API trees (`tree.glb`, detail, palm, grove) — one load per URL. */
function FactoryYardRealTreeBatch({
  url,
  placements,
}: {
  url: string;
  placements: readonly { position: [number, number, number]; height: number; yaw: number }[];
}) {
  const { scene } = useDiyGltf(url);
  const clones = useMemo(
    () =>
      placements.map((p) => {
        const clone = scene.clone(true);
        clone.traverse((child) => {
          const mesh = child as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          mesh.frustumCulled = false;
        });
        const box = new THREE.Box3().setFromObject(clone);
        const size = box.getSize(new THREE.Vector3());
        const scale = p.height / Math.max(size.y, 0.01);
        clone.scale.setScalar(scale);
        const b2 = new THREE.Box3().setFromObject(clone);
        clone.position.x -= (b2.max.x + b2.min.x) / 2;
        clone.position.z -= (b2.max.z + b2.min.z) / 2;
        clone.position.y -= b2.min.y;
        return clone;
      }),
    [scene, placements],
  );

  return (
    <group>
      {clones.map((obj, i) => {
        const p = placements[i]!;
        return (
          <group key={`${url}-${i}`} position={p.position} rotation={[0, p.yaw, 0]}>
            <primitive object={obj} />
          </group>
        );
      })}
    </group>
  );
}

function FactoryYardRealTrees() {
  const byUrl = useMemo(() => {
    const map = new Map<string, { position: [number, number, number]; height: number; yaw: number }[]>();
    for (const t of FACTORY_YARD_REAL_TREES) {
      const list = map.get(t.url) ?? [];
      list.push({ position: t.position, height: t.height, yaw: t.yaw });
      map.set(t.url, list);
    }
    return Array.from(map.entries());
  }, []);

  return (
    <Suspense fallback={null}>
      {byUrl.map(([url, placements]) => (
        <FactoryYardRealTreeBatch key={url} url={url} placements={placements} />
      ))}
    </Suspense>
  );
}

export type ColorSortEnvironmentProps = ColorSortActorsProps & {
  night?: boolean;
  /** Skip yard people / shops / trees until the factory is on screen. */
  deferYard?: boolean;
};

export function ColorSortEnvironment({
  night = false,
  deferYard = false,
  ...actors
}: ColorSortEnvironmentProps) {
  return (
    <group>
      <SoilGround night={night} />
      {!deferYard && (
        <Suspense fallback={null}>
          <RoadsideScenery
            trees={FACTORY_YARD_TREES}
            buildings={FACTORY_YARD_BUILDINGS}
            oldBuildings={FACTORY_YARD_OLD_BUILDINGS}
            abandonedBuildings={FACTORY_YARD_ABANDONED_BUILDINGS}
            buildingShadows
          />
          <FactoryYardShops />
          <FactoryYardRealTrees />
          <ColorSortYardPeople />
          <FactoryCargoProps />
        </Suspense>
      )}
      <FactoryYardLights night={night} />
      <FactoryRoom />
      <FactoryInteriorWallLights night={night} />
      <ConveyorMachine />
      <ColorSortActors {...actors} showWorkers={!deferYard} />
    </group>
  );
}
