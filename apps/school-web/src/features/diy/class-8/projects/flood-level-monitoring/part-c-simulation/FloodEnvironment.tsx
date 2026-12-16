'use client';

import { Suspense, useEffect, useMemo } from 'react';

import * as THREE from 'three';
import {
  ENV_MODELS,
  RoadsideScenery,
  fitGltfClone,
} from '@/features/diy/shared/simulation/environment';
import { RainParticles } from '@/features/diy/shared/virtual-deployment-arena/three/ParticleEffects';
import { FloodActors, type FloodActorsProps } from './FloodActors';
import { FloodRiverPeople } from './FloodRiverPeople';
import {
  FLOOD_BUILDINGS,
  FLOOD_LIGHT_POLES,
  FLOOD_OLD_BUILDINGS,
  FLOOD_RIVER_TREES,
  FLOOD_TREES,
} from './floodRuntime';
import { useDiyGltf } from '@/features/diy/shared/models';
import { StaggeredMount } from '@/features/diy/shared/simulation/StaggeredMount';

const POLE_HEIGHT = 4.2;

const RIVER_TREE_URLS: Record<string, string> = {
  realTree: ENV_MODELS.realTree,
  realTreeDetail: ENV_MODELS.realTreeDetail,
  palmTree: ENV_MODELS.palmTree,
  treeGrove: ENV_MODELS.treeGrove,
};

/** Circular sand ground (same soft disc shape as other sims — sand color, not soil). */
function createSandTerrainTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = '#e8d9b8';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 2 + Math.random() * 18;
    const tone = Math.random();
    ctx.fillStyle =
      tone < 0.28
        ? 'rgba(210, 190, 150, 0.5)'
        : tone < 0.55
          ? 'rgba(240, 228, 200, 0.45)'
          : tone < 0.8
            ? 'rgba(196, 176, 140, 0.4)'
            : 'rgba(255, 246, 228, 0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.5 + Math.random() * 0.55), Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 14000; i++) {
    const v = 180 + Math.floor(Math.random() * 55);
    ctx.fillStyle = `rgba(${v}, ${v - 12}, ${v - 35}, ${0.12 + Math.random() * 0.22})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 1 + Math.random() * 1.4, 1 + Math.random() * 1.4);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(16, 16);
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;
  return map;
}

function createSandEdgeAlpha() {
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
  const terrainMap = useMemo(() => createSandTerrainTexture(), []);
  const edgeAlpha = useMemo(() => createSandEdgeAlpha(), []);

  useEffect(() => {
    return () => {
      terrainMap.dispose();
      edgeAlpha.dispose();
    };
  }, [terrainMap, edgeAlpha]);

  // Light beach sand — kept inland so open sea isn’t patched with bare sand.
  const color = night ? '#d4c4a4' : '#efe2c4';
  const center: [number, number, number] = [14, -0.05, -8];

  return (
    <group name="flood-sand-ground">
      <mesh
        name="flood-sand-core"
        rotation={[-Math.PI / 2, 0, 0]}
        position={center}
        receiveShadow
      >
        <circleGeometry args={[48, 80]} />
        <meshStandardMaterial
          map={terrainMap}
          color={color}
          roughness={0.97}
          metalness={0.01}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh
        name="flood-sand-rim"
        rotation={[-Math.PI / 2, 0, 0]}
        position={[center[0], -0.06, center[2]]}
        scale={[72, 72, 1]}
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
        />
      </mesh>
    </group>
  );
}

function LightPole({
  spot,
  lit,
}: {
  spot: (typeof FLOOD_LIGHT_POLES)[number];
  lit: boolean;
}) {
  const { scene } = useDiyGltf(ENV_MODELS.lightPole);
  const { model, emissives } = useMemo(() => {
    const clone = fitGltfClone(scene, POLE_HEIGHT, { castShadow: false, receiveShadow: false });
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

  const lampY = POLE_HEIGHT * 0.88;

  return (
    <group position={[spot.x, spot.y, spot.z]} rotation={[0, spot.yaw, 0]}>
      <primitive object={model} />
      {/* Always mounted — toggling lamps by mount changed light counts and recompiled every shader on Day/Night. */}
      <spotLight
        position={[0, lampY, 0]}
        angle={0.85}
        penumbra={0.55}
        intensity={lit ? 12 : 0}
        color="#ffecb3"
        distance={24}
        decay={1.6}
        castShadow={false}
      >
        <object3D position={[0, -10, 0]} />
      </spotLight>
      <pointLight
        position={[0, lampY - 0.35, 0]}
        intensity={lit ? 4.2 : 0}
        color="#ffe082"
        distance={18}
        decay={1.7}
      />
    </group>
  );
}

/** Mixed riverbank trees — real / palm / grove (shared ENV_MODELS). */
function RiverbankTrees() {
  const byUrl = useMemo(() => {
    const groups = new Map<string, typeof FLOOD_RIVER_TREES>();
    for (const spot of FLOOD_RIVER_TREES) {
      const url = RIVER_TREE_URLS[spot.url];
      if (!url) continue;
      const list = groups.get(url) ?? [];
      list.push(spot);
      groups.set(url, list);
    }
    return [...groups.entries()];
  }, []);

  return (
    <group name="riverbank-trees">
      {byUrl.map(([url, spots]) => (
        <RiverTreeBatch key={url} url={url} spots={spots} />
      ))}
    </group>
  );
}

function RiverTreeBatch({
  url,
  spots,
}: {
  url: string;
  spots: typeof FLOOD_RIVER_TREES;
}) {
  const { scene } = useDiyGltf(url);
  const clones = useMemo(
    () =>
      spots.map((spot) =>
        fitGltfClone(scene, spot.size, {
          castShadow: false,
          receiveShadow: false,
        }),
      ),
    [scene, spots],
  );

  return (
    <group>
      {clones.map((obj, i) => {
        const spot = spots[i]!;
        return (
          <group key={i} position={spot.position} rotation={[0, spot.rotationY, 0]}>
            <primitive object={obj} />
          </group>
        );
      })}
    </group>
  );
}

export type FloodEnvironmentProps = FloodActorsProps & {
  night?: boolean;
  peopleFlee?: boolean;
  peopleRunHard?: boolean;
  /** Mount trees / buildings / beach people after first-paint cover lifts. */
  deferredScenery?: boolean;
};

export function FloodEnvironment({
  night = false,
  raining = false,
  peopleFlee = false,
  peopleRunHard = false,
  deferredScenery = false,
  ...actors
}: FloodEnvironmentProps) {
  return (
    <>
      <SoilGround night={night} />
      <Suspense fallback={null}>
        {FLOOD_LIGHT_POLES.map((spot, i) => (
          <LightPole key={i} spot={spot} lit={night} />
        ))}
      </Suspense>
      {/* Scenery and beach people mount one piece at a time once the cover is
          down. Together they are ~230 meshes and 1.2M+ triangles; mounted in
          one commit they froze the page for 2–8 s right after it appeared. */}
      <StaggeredMount
        enabled={deferredScenery}
        pieces={[
          <RiverbankTrees key="riverbank-trees" />,
          <FloodRiverPeople key="river-people" flee={peopleFlee} runHard={peopleRunHard} />,
          <RoadsideScenery
            key="roadside"
            trees={FLOOD_TREES}
            buildings={FLOOD_BUILDINGS}
            oldBuildings={FLOOD_OLD_BUILDINGS}
            buildingShadows
          />,
        ]}
      />
      <FloodActors {...actors} raining={raining} night={night} deferredScenery={deferredScenery} />
      <RainParticles
        intensity={raining ? 1 : 0}
        spread={150}
        count={720}
        position={[8, 0, -2]}
      />
    </>
  );
}
