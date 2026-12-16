'use client';

import { Suspense, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls, useAnimations } from '@react-three/drei';
import * as THREE from 'three';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { ClientCanvas } from '@/components/three/ClientCanvas';
import { DiyModelsLoadingCover } from '@/features/diy/shared/DiyModelsLoadingCover';
import { fitGltfClone, ENV_MODELS } from '@/features/diy/shared/simulation/environment/gltfFit';
import { BrightNightStars } from '@/features/diy/shared/simulation/environment';
import {
  SceneReadySignal,
  useSimulationSceneGate,
} from '@/features/diy/shared/simulation/useSimulationSceneGate';
import { useSimulationAssetWaves } from '@/features/diy/shared/simulation/useSimulationAssetWaves';
import {
  getUploadPanelOpen,
  subscribeUploadPanelOpen,
} from '@/features/diy/shared/push-to-hardware/uploadPanelStore';
import { RAINWATER_FARM_MODELS } from './farmModels';
import {
  preloadRainwaterRestAssets,
  releaseRainwaterRestAssets,
  warmupRainwaterSimulationAssets,
} from './preloadRainwaterSimulationAssets';
import { useDiyGltf } from '@/features/diy/shared/models';
import { getDiyShadowsEnabled } from '@/features/diy/shared/simulation/devicePerformanceTier';

/** Enable Draco + Meshopt — pipeline-optimized farm GLBs require MeshoptDecoder. */
function useFarmGltf(url: string) {
  return useDiyGltf(url);
}

const FLOOR_Y = 0;
/** Open farm field — oval park lawn (Class 6 museum / outdoor sim shape). */
const FIELD_RADIUS = 1;
const FIELD_OVAL_SCALE: [number, number, number] = [34, 30, 1];
const RIVERDELL_SIZE = 11;

/**
 * One low-poly farm house faces Riverdell on the +X farm road.
 * Slight negative Y seats it a little into the ground.
 */
const HOUSE_ROW_X = 12.5;
const HOUSE_FACE_INWARD = -Math.PI / 2;
const TRACTOR_FARM_GROUND_Y = FLOOR_Y - 0.7;
const HOUSE_SIZE = 11.5;
/** Extra sink for the tractor mesh inside the low-poly farm GLB (it floats above its own path). */
const TRACTOR_MESH_SINK = 0.85;

/** Windmill pumps at the four field corners. */
const WINDMILL_SIZE = 6.2;
const WINDMILL_CORNERS: { position: [number, number, number]; rotationY: number }[] = [
  { position: [-22, FLOOR_Y, -18], rotationY: 0.4 },
  { position: [22, FLOOR_Y, -18], rotationY: -0.35 },
  { position: [-22, FLOOR_Y, 18], rotationY: 0.55 },
  { position: [22, FLOOR_Y, 18], rotationY: -0.5 },
];

/** Lit windmill on the left — sits in the default camera view (cam ≈ [12,7,11] → [1.5,1,0]). */
const CAMERA_LEFT_WINDMILL_POS: [number, number, number] = [-9.5, FLOOR_Y, 7.5];
const CAMERA_LEFT_WINDMILL_SIZE = 6.8;
const CAMERA_LEFT_WINDMILL_ROT_Y = 0.65;

const SCARECROW_SIZE = 2.4;
/** Water storage beside the Riverdell hut row. */
const WATER_CONTAINER_SIZE = 2.2;
const WATER_CONTAINER_POS: [number, number, number] = [2.4, FLOOR_Y + 0.4, -2.4];
const WATER_CONTAINER_ROT_Y = 0;
const MANHOLE_COVER_SIZE = 1.2;
/** Cover position relative to the water container (fine-tuned to the tank rim). */
const MANHOLE_COVER_LOCAL: [number, number, number] = [-0.18, 0.82, 0.12];
/** Stored water — fill the barrel; X/Z tuned so the column sits in the cavity (not empty side). */
const WATER_VOLUME_LOCAL: [number, number, number] = [-0.18, 0.39, 0.12];
const WATER_VOLUME_RADIUS = 0.53;
const WATER_VOLUME_MAX_H = 0.62;

/** Two provided houses on the farm road (different models — not duplicated). */
const ROAD_HOUSE_SIZE = 5.0;
const ROAD_VILLAGE_HOUSE_POS: [number, number, number] = [HOUSE_ROW_X + 1.2, FLOOR_Y, -10];
const ROAD_FISHER_HUT_POS: [number, number, number] = [HOUSE_ROW_X + 1.2, FLOOR_Y, 10];
const ROAD_MARKET_STALL_SIZE = 3.2;
/** Clear of house roofs — on the dirt road in front of the low-poly farm. */
const ROAD_MARKET_STALL_POS: [number, number, number] = [HOUSE_ROW_X - 5.5, FLOOR_Y, 4.5];

/** Extra fisher’s huts scattered around the open field. */
const FISHER_HUT_SIZE = 4.6;
const EXTRA_FISHER_HUT_SPOTS: { position: [number, number, number]; rotationY: number; size: number }[] = [
  { position: [-18.5, FLOOR_Y, -14.0], rotationY: 0.55, size: FISHER_HUT_SIZE },
  { position: [-17.2, FLOOR_Y, 12.5], rotationY: -0.85, size: FISHER_HUT_SIZE * 0.92 },
  { position: [18.8, FLOOR_Y, -15.5], rotationY: 2.3, size: FISHER_HUT_SIZE * 1.05 },
  { position: [17.5, FLOOR_Y, 14.2], rotationY: -2.0, size: FISHER_HUT_SIZE * 0.95 },
  { position: [-12.0, FLOOR_Y, -16.5], rotationY: 1.15, size: FISHER_HUT_SIZE * 0.88 },
  { position: [3.5, FLOOR_Y, 16.8], rotationY: Math.PI, size: FISHER_HUT_SIZE },
  { position: [-6.5, FLOOR_Y, 15.5], rotationY: 0.2, size: FISHER_HUT_SIZE * 0.9 },
  { position: [8.2, FLOOR_Y, -16.0], rotationY: -1.4, size: FISHER_HUT_SIZE * 0.98 },
  { position: [-20.5, FLOOR_Y, 2.5], rotationY: 1.75, size: FISHER_HUT_SIZE * 0.85 },
  { position: [20.0, FLOOR_Y, 1.0], rotationY: -0.35, size: FISHER_HUT_SIZE * 1.02 },
];

/** Common environment trees (same GLBs as Class 6 sims) — left & right of the field. */
const TREE_SPOTS: { url: string; size: number; position: [number, number, number]; rotationY: number }[] = [
  { url: ENV_MODELS.stylizedTree, size: 4.2, position: [-20, FLOOR_Y, -10], rotationY: 0.2 },
  { url: ENV_MODELS.mangoTree, size: 4.5, position: [-21, FLOOR_Y, -2], rotationY: 0.7 },
  { url: ENV_MODELS.monsteraTree, size: 4.0, position: [-20.5, FLOOR_Y, 6], rotationY: -0.35 },
  { url: ENV_MODELS.mangoTree, size: 4.3, position: [-19.5, FLOOR_Y, 14], rotationY: 0.5 },
  { url: ENV_MODELS.stylizedTree, size: 4.1, position: [20, FLOOR_Y, -12], rotationY: -0.4 },
  { url: ENV_MODELS.mangoTree, size: 4.6, position: [21, FLOOR_Y, -3], rotationY: 0.9 },
  { url: ENV_MODELS.monsteraTree, size: 3.9, position: [20.5, FLOOR_Y, 5], rotationY: 0.25 },
  { url: ENV_MODELS.stylizedTree, size: 4.4, position: [19.8, FLOOR_Y, 13], rotationY: -0.6 },
];

/** Common-folder sun / moon (LMS `models/common/environment/…`). */
const SUN_URL = ENV_MODELS.sun;
const MOON_URL = ENV_MODELS.moon;
const DEFAULT_CAMERA_POS: [number, number, number] = [12, 7.2, 11];
const DEFAULT_CAMERA_TARGET: [number, number, number] = [1.5, 1.0, 0];
const NIGHT_SKY = '#0c1424';

/** Celestial body in the far sky ahead of the default camera (Class 6 outdoor style). */
function computeSkyCelestialPosition(opts?: {
  distance?: number;
  height?: number;
  side?: number;
}): [number, number, number] {
  const cam = new THREE.Vector3(...DEFAULT_CAMERA_POS);
  const target = new THREE.Vector3(...DEFAULT_CAMERA_TARGET);
  const view = target.clone().sub(cam).normalize();
  const right = new THREE.Vector3().crossVectors(view, new THREE.Vector3(0, 1, 0)).normalize();
  const pos = target
    .clone()
    .addScaledVector(view, opts?.distance ?? 52)
    .add(new THREE.Vector3(0, opts?.height ?? 24, 0))
    .addScaledVector(right, opts?.side ?? 2);
  return [pos.x, pos.y, pos.z];
}

const SKY_SUN_POS = computeSkyCelestialPosition({ distance: 50, height: 22, side: 3 });
const SKY_MOON_POS = computeSkyCelestialPosition({ distance: 54, height: 26, side: -6 });
/** Small sky disc — not a huge glowing ball. */
const SKY_SUN_DIAMETER = 2.5;
const SKY_MOON_SIZE = 2.4;

export type FarmTimeOfDay = 'day' | 'night';
export type FarmCameraView = 'farm' | 'storage-tank';

const FARM_CAMERA_PRESETS: Record<
  FarmCameraView,
  { position: [number, number, number]; target: [number, number, number] }
> = {
  farm: {
    position: DEFAULT_CAMERA_POS,
    target: DEFAULT_CAMERA_TARGET,
  },
  'storage-tank': {
    position: [
      WATER_CONTAINER_POS[0] + 2.6,
      WATER_CONTAINER_POS[1] + 2.4,
      WATER_CONTAINER_POS[2] + 3.2,
    ],
    target: [
      WATER_CONTAINER_POS[0],
      WATER_CONTAINER_POS[1] + 0.85,
      WATER_CONTAINER_POS[2],
    ],
  },
};

/** Amla fruit plants — edge of clover crop + field ground corners. */
const AMLA_SIZE = 2.4;
const AMLA_SPOTS: { position: [number, number, number]; rotationY: number }[] = [
  // Along the outer edge of the clover crop bed
  { position: [-15.2, FLOOR_Y, -4.0], rotationY: 0.2 },
  { position: [-15.5, FLOOR_Y, -0.5], rotationY: -0.4 },
  { position: [-15.0, FLOOR_Y, 3.0], rotationY: 0.7 },
  { position: [-14.8, FLOOR_Y, 6.0], rotationY: -0.15 },
  // Field ground corners (near windmills) — 3 plants each
  { position: [-20.5, FLOOR_Y, -16.5], rotationY: 0.3 },
  { position: [-19.2, FLOOR_Y, -15.0], rotationY: -0.9 },
  { position: [-21.0, FLOOR_Y, -14.2], rotationY: 1.2 },
  { position: [20.5, FLOOR_Y, -16.5], rotationY: -0.4 },
  { position: [19.0, FLOOR_Y, -15.2], rotationY: 0.8 },
  { position: [21.2, FLOOR_Y, -14.5], rotationY: -1.1 },
  { position: [-20.5, FLOOR_Y, 16.5], rotationY: 0.55 },
  { position: [-19.0, FLOOR_Y, 15.0], rotationY: -0.7 },
  { position: [-21.2, FLOOR_Y, 14.5], rotationY: 1.4 },
  { position: [20.5, FLOOR_Y, 16.5], rotationY: -0.25 },
  { position: [19.2, FLOOR_Y, 15.2], rotationY: 0.95 },
  { position: [21.0, FLOOR_Y, 14.2], rotationY: -1.3 },
];

/** Standing farmer (turk_koylu) — on open grass, not on Riverdell / road paths. */
const FARMER_SIZE = 1.85;
const PEOPLE_GROUND_Y = FLOOR_Y - 0.08;
const FARMER_SPOTS: { position: [number, number, number]; rotationY: number }[] = [
  { position: [-10.5, PEOPLE_GROUND_Y, 7.5], rotationY: 0.85 },
  { position: [7.5, PEOPLE_GROUND_Y, -7.0], rotationY: -0.5 },
  { position: [-3.5, PEOPLE_GROUND_Y, 9.0], rotationY: Math.PI * 0.15 },
];

/** Animated farmer_animation.glb — on open grass, clear of barn / fenced yards. */
const ANIM_FARMER_HEIGHT = 1.95;
const ANIM_FARMER_SPOTS: { position: [number, number, number]; rotationY: number }[] = [
  { position: [-11.5, FLOOR_Y, 5.0], rotationY: 0.4 },
  { position: [-9.0, FLOOR_Y, -5.5], rotationY: -0.7 },
  { position: [6.0, FLOOR_Y, 10.5], rotationY: Math.PI * 0.9 },
];

/**
 * One bullock cart only — front-left ground corner / rim of the oval lawn
 * (blurred ground end toward camera), then walks a short stretch along that edge.
 */
const BULLOCK_CART_SIZE = 5.5;
const BULLOCK_PATH_START: [number, number, number] = [-14.5, FLOOR_Y, 12.0];
const BULLOCK_PATH_END: [number, number, number] = [-13.0, FLOOR_Y, 14.2];
/** Model walk axis is +X; −90° aims toward camera / ground-end front (+Z). */
const BULLOCK_MODEL_FORWARD_Y = -Math.PI / 2;
const BULLOCK_SPEED = 0.12;

/** Low-poly tractor on the farm road / field. */
const FIELD_TRACTOR_SIZE = 3.4;
const FIELD_TRACTOR_SPOTS: { position: [number, number, number]; rotationY: number }[] = [
  { position: [9.5, FLOOR_Y - 0.05, -4.5], rotationY: 0.55 },
];

/** Village swings — left & right of the default camera view (not stacked). */
const SWING_SIZE = 2.9;
const SWING_GARLAND_SIZE = 3.3;
const SWING_SPOTS: { url: string; size: number; position: [number, number, number]; rotationY: number }[] = [
  {
    url: RAINWATER_FARM_MODELS.swingWithGarland,
    size: SWING_GARLAND_SIZE,
    position: [-6.5, FLOOR_Y, 10.5],
    rotationY: 0.45,
  },
  {
    url: RAINWATER_FARM_MODELS.swing,
    size: SWING_SIZE,
    position: [11.5, FLOOR_Y, 9.0],
    rotationY: -0.55,
  },
];

/**
 * Extra lit swings — open grass pockets clear of Riverdell, crop beds, rocks, huts.
 */
const LIGHT_SWING_SIZE = 2.75;
const LIGHT_SWING_SPOTS: { url: string; size: number; position: [number, number, number]; rotationY: number }[] = [
  {
    url: RAINWATER_FARM_MODELS.swing,
    size: LIGHT_SWING_SIZE,
    position: [-9.2, FLOOR_Y, -2.8],
    rotationY: 0.9,
  },
  {
    url: RAINWATER_FARM_MODELS.swingWithGarland,
    size: LIGHT_SWING_SIZE * 1.08,
    position: [6.8, FLOOR_Y, -7.8],
    rotationY: -1.1,
  },
  {
    url: RAINWATER_FARM_MODELS.swing,
    size: LIGHT_SWING_SIZE * 0.95,
    position: [-1.2, FLOOR_Y, 8.2],
    rotationY: 0.25,
  },
  {
    url: RAINWATER_FARM_MODELS.swingWithGarland,
    size: LIGHT_SWING_SIZE,
    position: [8.8, FLOOR_Y, 2.2],
    rotationY: -0.7,
  },
];

/**
 * bird.glb flyers — skinned + animated. Must use SkeletonUtils (not scene.clone)
 * or the mesh collapses and is invisible.
 * Spots: open sky + around tree tops + over stone piles.
 */
const FLYING_BIRD_SIZE = 2.4;
const TREE_CANOPY_BIRD_SIZE = 1.9;
const STONE_BIRD_SIZE = 1.65;

/** Photogrammetry stones — more piles, 6+ rocks each. */
const ROCK_SIZE = 1.7;
const ROCK_CLUSTER_CENTERS: [number, number, number][] = [
  [-8.5, FLOOR_Y, -7.2],
  // Was [7.2, 5.2] — sat under the market stall; moved to open grass
  [4.2, FLOOR_Y, 8.8],
  [-14.0, FLOOR_Y, 10.5],
  [14.5, FLOOR_Y, -9.5],
  [-4.5, FLOOR_Y, 11.0],
  [10.5, FLOOR_Y, 11.5],
  [-16.5, FLOOR_Y, -12.0],
  [3.0, FLOOR_Y, -10.5],
];
const ROCKS_PER_CLUSTER = 6;
const ROCK_SPOTS: { position: [number, number, number]; rotationY: number; size: number }[] =
  ROCK_CLUSTER_CENTERS.flatMap(([cx, cy, cz], clusterIdx) =>
    Array.from({ length: ROCKS_PER_CLUSTER }, (_, i) => {
      const a = (i / ROCKS_PER_CLUSTER) * Math.PI * 2 + clusterIdx * 0.4;
      const r = 0.5 + (i % 3) * 0.38;
      return {
        position: [cx + Math.cos(a) * r, cy, cz + Math.sin(a) * r] as [number, number, number],
        rotationY: a * 1.3 + i * 0.7,
        size: ROCK_SIZE * (0.55 + (i % 5) * 0.12),
      };
    }),
  );

const FLYING_BIRD_SPOTS: {
  center: [number, number, number];
  phase: number;
  radius: number;
  size: number;
}[] = [
  // Open sky toward default camera (keep clear of market stall roof)
  { center: [2.0, 9.5, 7.0], phase: 0.9, radius: 3.2, size: FLYING_BIRD_SIZE },
  { center: [-3.5, 9.0, 5.0], phase: 3.4, radius: 2.6, size: FLYING_BIRD_SIZE * 0.95 },
  { center: [1.5, 10.5, -6.0], phase: 2.1, radius: 2.8, size: FLYING_BIRD_SIZE },
  // Circling tree canopies (left + right)
  ...TREE_SPOTS.map((tree, i) => ({
    center: [
      tree.position[0],
      4.5 + (i % 3) * 0.35,
      tree.position[2],
    ] as [number, number, number],
    phase: i * 0.75,
    radius: 1.05 + (i % 3) * 0.25,
    size: TREE_CANOPY_BIRD_SIZE,
  })),
  // Circling above stone piles
  ...ROCK_CLUSTER_CENTERS.map((rock, i) => ({
    center: [rock[0], 2.35 + (i % 3) * 0.25, rock[2]] as [number, number, number],
    phase: i * 0.85 + 0.4,
    radius: 1.2 + (i % 2) * 0.25,
    size: STONE_BIRD_SIZE,
  })),
];

/**
 * Clover crop — dense beds (nearest spacing) near huts + stones + main field.
 */
const CLOVER_SIZE = 1.15;
type CloverBed = { originX: number; originZ: number; rows: number; cols: number; stepX: number; stepZ: number };
const CLOVER_BEDS: CloverBed[] = [
  // Main crop strip
  { originX: -13.5, originZ: -5.5, rows: 8, cols: 10, stepX: 0.58, stepZ: 0.55 },
  { originX: -13.8, originZ: 1.0, rows: 7, cols: 9, stepX: 0.58, stepZ: 0.55 },
  // Near fisher’s hut
  { originX: ROAD_FISHER_HUT_POS[0] - 7.5, originZ: ROAD_FISHER_HUT_POS[2] - 1.5, rows: 5, cols: 7, stepX: 0.55, stepZ: 0.52 },
  // Near village house
  { originX: ROAD_VILLAGE_HOUSE_POS[0] - 7.5, originZ: ROAD_VILLAGE_HOUSE_POS[2] - 0.5, rows: 5, cols: 6, stepX: 0.55, stepZ: 0.52 },
  // Around stone piles
  { originX: -10.2, originZ: -9.0, rows: 5, cols: 6, stepX: 0.52, stepZ: 0.5 },
  { originX: -15.8, originZ: 8.5, rows: 5, cols: 6, stepX: 0.52, stepZ: 0.5 },
  { originX: -6.0, originZ: 9.2, rows: 4, cols: 6, stepX: 0.52, stepZ: 0.5 },
  // Keep clear of market stall (~[HOUSE_ROW_X-5.5, 4.5]) — no scarecrow/crop on the counter
  { originX: 2.0, originZ: -11.0, rows: 4, cols: 5, stepX: 0.52, stepZ: 0.5 },
];
const CLOVER_SPOTS: { position: [number, number, number]; rotationY: number; size: number }[] =
  CLOVER_BEDS.flatMap((bed, bedIdx) =>
    Array.from({ length: bed.rows * bed.cols }, (_, i) => {
      const row = Math.floor(i / bed.cols);
      const col = i % bed.cols;
      const jitterX = ((row * 3 + col + bedIdx) % 5) * 0.025 - 0.05;
      const jitterZ = ((col * 2 + row + bedIdx) % 4) * 0.025 - 0.04;
      return {
        position: [
          bed.originX + col * bed.stepX + jitterX,
          FLOOR_Y,
          bed.originZ + row * bed.stepZ + jitterZ,
        ] as [number, number, number],
        rotationY: (col * 0.7 + row * 0.4 + bedIdx) % (Math.PI * 2),
        size: CLOVER_SIZE * (0.9 + ((col + row) % 3) * 0.04),
      };
    }),
  );

/** One scarecrow planted in the center of each clover crop bed. */
const SCARECROW_AT_CLOVER_SPOTS: { position: [number, number, number]; rotationY: number; size: number }[] =
  CLOVER_BEDS.map((bed, i) => ({
    position: [
      bed.originX + ((bed.cols - 1) * bed.stepX) / 2,
      FLOOR_Y,
      bed.originZ + ((bed.rows - 1) * bed.stepZ) / 2,
    ] as [number, number, number],
    rotationY: 0.35 + i * 0.55,
    size: SCARECROW_SIZE * (0.92 + (i % 3) * 0.05),
  }));

/**
 * Flower crop — dense beds near huts + stone piles (not by the farm road).
 * Tight spacing so plants sit nearest each other.
 */
const FLOWER_SIZE = 1.0;
type FlowerBed = { originX: number; originZ: number; rows: number; cols: number; stepX: number; stepZ: number };
const FLOWER_BEDS: FlowerBed[] = [
  // Near fisher’s hut (road +Z)
  { originX: ROAD_FISHER_HUT_POS[0] - 4.5, originZ: ROAD_FISHER_HUT_POS[2] - 2.0, rows: 5, cols: 7, stepX: 0.55, stepZ: 0.52 },
  { originX: ROAD_FISHER_HUT_POS[0] - 4.2, originZ: ROAD_FISHER_HUT_POS[2] + 1.2, rows: 4, cols: 6, stepX: 0.55, stepZ: 0.52 },
  // Near village house (road −Z)
  { originX: ROAD_VILLAGE_HOUSE_POS[0] - 4.5, originZ: ROAD_VILLAGE_HOUSE_POS[2] - 1.5, rows: 5, cols: 6, stepX: 0.55, stepZ: 0.52 },
  // Around stone piles
  { originX: -10.0, originZ: -8.5, rows: 5, cols: 6, stepX: 0.52, stepZ: 0.5 },
  { originX: -15.5, originZ: 9.0, rows: 5, cols: 6, stepX: 0.52, stepZ: 0.5 },
  { originX: -5.8, originZ: 9.5, rows: 4, cols: 6, stepX: 0.52, stepZ: 0.5 },
  { originX: 8.8, originZ: 9.8, rows: 4, cols: 5, stepX: 0.52, stepZ: 0.5 },
  { originX: 1.2, originZ: -11.5, rows: 4, cols: 5, stepX: 0.52, stepZ: 0.5 },
  { originX: -17.8, originZ: -13.2, rows: 4, cols: 5, stepX: 0.5, stepZ: 0.5 },
];
const FLOWER_SPOTS: { position: [number, number, number]; rotationY: number; size: number }[] =
  FLOWER_BEDS.flatMap((bed, bedIdx) =>
    Array.from({ length: bed.rows * bed.cols }, (_, i) => {
      const row = Math.floor(i / bed.cols);
      const col = i % bed.cols;
      const jitterX = ((row * 2 + col + bedIdx) % 5) * 0.025 - 0.05;
      const jitterZ = ((col * 3 + row) % 4) * 0.025 - 0.04;
      return {
        position: [
          bed.originX + col * bed.stepX + jitterX,
          FLOOR_Y,
          bed.originZ + row * bed.stepZ + jitterZ,
        ] as [number, number, number],
        rotationY: (col * 0.55 + row * 0.35 + bedIdx * 0.4) % (Math.PI * 2),
        size: FLOWER_SIZE * (0.9 + ((col + row) % 3) * 0.04),
      };
    }),
  );

interface FarmSceneProps {
  raining: boolean;
  gateOpen: boolean;
  tankFill: number;
  irrigating: boolean;
  timeOfDay: FarmTimeOfDay;
  cameraView: FarmCameraView;
}

function FarmCameraRig({ view }: { view: FarmCameraView }) {
  const { camera } = useThree();
  const controls = useThree(
    (s) => s.controls as { target: THREE.Vector3; update: () => void } | null,
  );
  const goalPos = useRef(new THREE.Vector3());
  const goalTarget = useRef(new THREE.Vector3());
  const animating = useRef(false);

  useEffect(() => {
    const p = FARM_CAMERA_PRESETS[view];
    goalPos.current.set(...p.position);
    goalTarget.current.set(...p.target);
    animating.current = true;
  }, [view]);

  useFrame(() => {
    if (!animating.current) return;
    camera.position.lerp(goalPos.current, 0.14);
    if (controls) {
      controls.target.lerp(goalTarget.current, 0.16);
      controls.update();
    }
    const posDone = camera.position.distanceTo(goalPos.current) < 0.06;
    const tgtDone = !controls || controls.target.distanceTo(goalTarget.current) < 0.06;
    if (posDone && tgtDone) {
      camera.position.copy(goalPos.current);
      if (controls) {
        controls.target.copy(goalTarget.current);
        controls.update();
      }
      animating.current = false;
    }
  });

  return null;
}

function FittedModel({
  url,
  size,
  position,
  rotationY = 0,
  sinkMeshName,
  sinkMeshY = 0,
  hideMeshName,
  preserveGltfColors = false,
  disableFog = false,
}: {
  url: string;
  size: number;
  position: [number, number, number];
  rotationY?: number;
  /** Lower meshes whose name matches this (case-insensitive), e.g. floating tractor. */
  sinkMeshName?: string;
  sinkMeshY?: number;
  /** Hide meshes whose name matches (e.g. brown ground plate in a diorama). */
  hideMeshName?: string;
  /** Keep original GLB albedo — no env tint / color multiply. */
  preserveGltfColors?: boolean;
  /** Keep sky props (birds) crisp against fog / haze. */
  disableFog?: boolean;
}) {
  const { scene } = useFarmGltf(url);
  const object = useMemo(() => {
    const clone = fitGltfClone(scene, size, {
      castShadow: !disableFog,
      receiveShadow: !disableFog,
    });
    if (sinkMeshName && sinkMeshY !== 0) {
      const re = new RegExp(sinkMeshName, 'i');
      clone.traverse((child) => {
        if (!re.test(child.name)) return;
        child.position.y -= sinkMeshY;
      });
    }
    if (hideMeshName) {
      const re = new RegExp(hideMeshName, 'i');
      clone.traverse((child) => {
        if (!re.test(child.name)) return;
        child.visible = false;
      });
    }
    if (preserveGltfColors || disableFog) {
      clone.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (!mesh.isMesh) return;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const mat of mats) {
          const m = mat as THREE.MeshStandardMaterial;
          if (!m) continue;
          if (disableFog) {
            m.fog = false;
            mesh.frustumCulled = false;
          }
          if (preserveGltfColors) {
            // Only neutralize color multiply when a texture carries the look.
            // Solid-color GLBs (e.g. cow materials) must keep their authored color.
            if (m.map) {
              m.color.set(0xffffff);
              m.map.colorSpace = THREE.SRGBColorSpace;
            }
            if ('envMapIntensity' in m) m.envMapIntensity = 0;
          }
          m.needsUpdate = true;
        }
      });
    }
    return clone;
  }, [scene, size, sinkMeshName, sinkMeshY, hideMeshName, preserveGltfColors, disableFog]);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={object} />
    </group>
  );
}

/** Animated bird.glb flyer — SkeletonUtils + clip so skinned wings stay visible. */
function FlyingBird({
  center,
  phase,
  radius,
  size = FLYING_BIRD_SIZE,
}: {
  center: [number, number, number];
  phase: number;
  radius: number;
  size?: number;
}) {
  const { scene, animations } = useFarmGltf(RAINWATER_FARM_MODELS.bird);
  const groupRef = useRef<THREE.Group>(null);

  const root = useMemo(() => {
    const clone = skeletonClone(scene);
    clone.scale.setScalar(1);
    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    clone.updateMatrixWorld(true);

    clone.traverse((child) => {
      const skinned = child as THREE.SkinnedMesh;
      if (skinned.isSkinnedMesh) {
        skinned.skeleton?.bones.forEach((b) => b.updateMatrixWorld(true));
        skinned.computeBoundingBox?.();
      }
    });
    clone.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(clone);
    const dims = box.getSize(new THREE.Vector3());
    const longest = Math.max(dims.x, dims.y, dims.z, 0.01);
    clone.scale.setScalar(size / longest);
    clone.updateMatrixWorld(true);

    const fitted = new THREE.Box3().setFromObject(clone);
    const centerBox = fitted.getCenter(new THREE.Vector3());
    clone.position.x -= centerBox.x;
    clone.position.y -= centerBox.y;
    clone.position.z -= centerBox.z;

    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = false;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        const m = mat as THREE.MeshStandardMaterial;
        if (!m) continue;
        m.fog = false;
        m.side = THREE.DoubleSide;
        if (m.map) {
          m.color.set(0xffffff);
          m.map.colorSpace = THREE.SRGBColorSpace;
        }
        m.needsUpdate = true;
      }
    });
    return clone;
  }, [scene, size]);

  const { actions, names } = useAnimations(animations, root);
  useEffect(() => {
    if (!names.length) return;
    const playing = names.map((name) => {
      const action = actions[name];
      if (!action) return null;
      action.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.15).play();
      return action;
    });
    return () => {
      playing.forEach((action) => action?.fadeOut(0.1));
    };
  }, [actions, names]);

  useFrame(({ clock }) => {
    const g = groupRef.current;
    if (!g) return;
    const t = clock.elapsedTime * 0.55 + phase;
    g.position.x = center[0] + Math.cos(t) * radius;
    g.position.z = center[2] + Math.sin(t) * radius;
    g.position.y = center[1] + Math.sin(t * 1.7) * 0.55;
    // Face tangent of the flight circle
    g.rotation.y = -t + Math.PI / 2;
  });

  return (
    <group ref={groupRef} position={center}>
      <primitive object={root} />
    </group>
  );
}

/**
 * Skinned + animated farm prop (farmer_animation / bullock cart).
 * Fits by height and plants soles on the ground.
 */
function AnimatedFarmActor({
  url,
  height,
  position,
  rotationY = 0,
  fitLongest = false,
}: {
  url: string;
  height: number;
  position: [number, number, number];
  rotationY?: number;
  /** When true, fit by longest axis (wide carts) instead of height. */
  fitLongest?: boolean;
}) {
  const { scene, animations } = useFarmGltf(url);

  const root = useMemo(() => {
    const clone = skeletonClone(scene);
    clone.scale.setScalar(1);
    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    clone.updateMatrixWorld(true);

    clone.traverse((child) => {
      const skinned = child as THREE.SkinnedMesh;
      if (skinned.isSkinnedMesh) {
        skinned.skeleton?.bones.forEach((b) => b.updateMatrixWorld(true));
        skinned.computeBoundingBox?.();
      }
    });
    clone.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(clone);
    const dims = box.getSize(new THREE.Vector3());
    const basis = fitLongest
      ? Math.max(dims.x, dims.y, dims.z, 0.01)
      : Math.max(dims.y, 0.01);
    clone.scale.setScalar(height / basis);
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
    return clone;
  }, [scene, height, fitLongest]);

  const { actions, names } = useAnimations(animations, root);
  useEffect(() => {
    if (!names.length) return;
    const playing = names.map((name) => {
      const action = actions[name];
      if (!action) return null;
      action.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.2).play();
      return action;
    });
    return () => {
      playing.forEach((action) => action?.fadeOut(0.12));
    };
  }, [actions, names]);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={root} />
    </group>
  );
}

/** One bullock cart near front-left corner — walks straight toward camera. */
function BullockCartPatrol() {
  const { scene, animations } = useFarmGltf(RAINWATER_FARM_MODELS.farmerBullockCart);
  const groupRef = useRef<THREE.Group>(null);
  const progress = useRef(0);

  const root = useMemo(() => {
    const clone = skeletonClone(scene);
    clone.scale.setScalar(1);
    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    clone.updateMatrixWorld(true);

    clone.traverse((child) => {
      const skinned = child as THREE.SkinnedMesh;
      if (skinned.isSkinnedMesh) {
        skinned.skeleton?.bones.forEach((b) => b.updateMatrixWorld(true));
        skinned.computeBoundingBox?.();
      }
    });
    clone.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(clone);
    const dims = box.getSize(new THREE.Vector3());
    const longest = Math.max(dims.x, dims.y, dims.z, 0.01);
    clone.scale.setScalar(BULLOCK_CART_SIZE / longest);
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
    return clone;
  }, [scene]);

  const { actions, names } = useAnimations(animations, root);
  useEffect(() => {
    if (!names.length) return;
    const playing = names.map((name) => {
      const action = actions[name];
      if (!action) return null;
      action.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.2).play();
      return action;
    });
    return () => {
      playing.forEach((action) => action?.fadeOut(0.12));
    };
  }, [actions, names]);

  useFrame((_, dt) => {
    const g = groupRef.current;
    if (!g) return;
    progress.current = (progress.current + dt * BULLOCK_SPEED) % 1;
    const t = progress.current;
    // Straight path through the open grass toward the camera (+Z)
    g.position.x = THREE.MathUtils.lerp(BULLOCK_PATH_START[0], BULLOCK_PATH_END[0], t);
    g.position.y = FLOOR_Y;
    g.position.z = THREE.MathUtils.lerp(BULLOCK_PATH_START[2], BULLOCK_PATH_END[2], t);
    g.rotation.y = BULLOCK_MODEL_FORWARD_Y;
  });

  return (
    <group ref={groupRef} position={BULLOCK_PATH_START} rotation={[0, BULLOCK_MODEL_FORWARD_Y, 0]}>
      <primitive object={root} />
    </group>
  );
}

/** Procedural grass albedo — mottled greens + short blade strokes (same as museum sim). */
function createGrassAlbedoTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = '#2f4a28';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 2200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 4 + Math.random() * 18;
    const tone = Math.random();
    const color =
      tone < 0.35
        ? 'rgba(62, 110, 48, 0.55)'
        : tone < 0.7
          ? 'rgba(40, 72, 34, 0.5)'
          : tone < 0.88
            ? 'rgba(88, 120, 52, 0.35)'
            : 'rgba(70, 92, 40, 0.4)';
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.6 + Math.random() * 0.5), Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const len = 2 + Math.random() * 5;
    const ang = -0.35 + Math.random() * 0.7;
    const bright = Math.random();
    ctx.strokeStyle =
      bright < 0.5 ? 'rgba(70, 120, 55, 0.35)' : bright < 0.85 ? 'rgba(30, 55, 28, 0.4)' : 'rgba(110, 145, 70, 0.28)';
    ctx.lineWidth = 0.8 + Math.random() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(ang) * len, y - Math.cos(ang) * len);
    ctx.stroke();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(22, 18);
  map.anisotropy = 8;
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;
  return map;
}

/** Radial fade so the oval park blurs into the sky at the rim (museum / Class 6 outdoor). */
function createParkEdgeAlphaMap() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  const cx = size / 2;
  const g = ctx.createRadialGradient(cx, cx, cx * 0.52, cx, cx, cx);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.45, '#ffffff');
  g.addColorStop(0.78, '#9a9a9a');
  g.addColorStop(1, '#000000');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.needsUpdate = true;
  return map;
}

/** Soft roughness variation so grass isn’t plastic-flat. */
function createGrassRoughnessTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  ctx.fillStyle = '#c8c8c8';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 1800; i++) {
    const g = 160 + Math.floor(Math.random() * 70);
    ctx.fillStyle = `rgb(${g},${g},${g})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 2 + Math.random() * 6, 2 + Math.random() * 6);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(22, 18);
  map.needsUpdate = true;
  return map;
}

/** Oval park lawn (Class 6 outdoor shape) — soft radial rim fade. */
function FarmFieldGround() {
  const grassMap = useMemo(() => createGrassAlbedoTexture(), []);
  const roughMap = useMemo(() => createGrassRoughnessTexture(), []);
  const edgeAlpha = useMemo(() => createParkEdgeAlphaMap(), []);

  useEffect(() => {
    return () => {
      grassMap.dispose();
      roughMap.dispose();
      edgeAlpha.dispose();
    };
  }, [grassMap, roughMap, edgeAlpha]);

  return (
    <group>
      {/* Oval lawn — rounded park shape with soft edge (not a hard rectangle). */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, FLOOR_Y - 0.03, 0]}
        scale={FIELD_OVAL_SCALE}
        receiveShadow
      >
        <circleGeometry args={[FIELD_RADIUS, 80]} />
        <meshStandardMaterial
          map={grassMap}
          roughnessMap={roughMap}
          alphaMap={edgeAlpha}
          color="#9aab7a"
          roughness={0.92}
          metalness={0}
          transparent
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function RainDrops({ active }: { active: boolean }) {
  const COUNT = 900;
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const arr = new Float32Array(COUNT * 3);
    const spanX = FIELD_OVAL_SCALE[0] * 1.55;
    const spanZ = FIELD_OVAL_SCALE[1] * 1.55;
    for (let i = 0; i < COUNT; i++) {
      arr[i * 3] = (Math.random() - 0.5) * spanX;
      arr[i * 3 + 1] = Math.random() * 12 + 1.5;
      arr[i * 3 + 2] = (Math.random() - 0.5) * spanZ;
    }
    return arr;
  }, []);

  useFrame((_, dt) => {
    if (!ref.current || !active) return;
    const attr = ref.current.geometry.getAttribute('position') as THREE.BufferAttribute;
    const spanX = FIELD_OVAL_SCALE[0] * 1.55;
    const spanZ = FIELD_OVAL_SCALE[1] * 1.55;
    for (let i = 0; i < attr.count; i++) {
      let y = attr.getY(i) - dt * (5.2 + (i % 5) * 0.35);
      if (y < FLOOR_Y) {
        attr.setX(i, (Math.random() - 0.5) * spanX);
        attr.setZ(i, (Math.random() - 0.5) * spanZ);
        y = 8 + Math.random() * 6;
      }
      attr.setY(i, y);
    }
    attr.needsUpdate = true;
  });

  // Hidden rather than unmounted so the rain material compiles once, behind the cover.
  return (
    <points ref={ref} visible={active}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={positions.length / 3}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial color="#9ad7ff" size={0.085} transparent opacity={0.82} sizeAttenuation />
    </points>
  );
}

/**
 * Animated water_export.glb puddles (morph-target + scale clip “Take 001”).
 * Keep authored clearcoat/BLEND materials — no cartoon color override.
 */
const GROUND_WATER_SIZE = 2.6;
const RAIN_PUDDLE_SPOTS: { position: [number, number, number]; size: number; rotY: number }[] = [
  { position: [-4.2, FLOOR_Y + 0.06, 5.5], size: GROUND_WATER_SIZE * 0.95, rotY: 0.3 },
  { position: [3.8, FLOOR_Y + 0.06, 7.2], size: GROUND_WATER_SIZE * 1.1, rotY: -0.5 },
  { position: [-8.5, FLOOR_Y + 0.06, 1.2], size: GROUND_WATER_SIZE * 0.85, rotY: 1.1 },
  { position: [6.2, FLOOR_Y + 0.06, -3.5], size: GROUND_WATER_SIZE, rotY: 0.8 },
  { position: [-2.0, FLOOR_Y + 0.06, -6.8], size: GROUND_WATER_SIZE * 1.15, rotY: -0.2 },
  { position: [1.5, FLOOR_Y + 0.06, 11.0], size: GROUND_WATER_SIZE * 0.9, rotY: 0.15 },
];

function GroundWaterPuddle({
  position,
  size,
  rotationY,
}: {
  position: [number, number, number];
  size: number;
  rotationY: number;
}) {
  const { scene, animations } = useFarmGltf(RAINWATER_FARM_MODELS.groundWater);

  const root = useMemo(() => {
    // Morph-target water — deep clone (not SkeletonUtils). Fit via wrapper-safe root scale.
    const clone = scene.clone(true);
    clone.scale.setScalar(1);
    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    clone.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(clone);
    const dims = box.getSize(new THREE.Vector3());
    const longest = Math.max(dims.x, dims.y, dims.z, 0.01);
    clone.scale.setScalar(size / longest);
    clone.updateMatrixWorld(true);

    const fitted = new THREE.Box3().setFromObject(clone);
    const center = fitted.getCenter(new THREE.Vector3());
    clone.position.x -= center.x;
    clone.position.z -= center.z;
    clone.position.y -= fitted.min.y;

    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.frustumCulled = false;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.renderOrder = 5;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const next = mats.map((mat) => {
        const m = (mat as THREE.Material).clone() as THREE.MeshPhysicalMaterial;
        m.transparent = true;
        m.depthWrite = false;
        m.side = THREE.DoubleSide;
        m.fog = false;
        // Water tint — clearly blue so puddles read on grass.
        if ('map' in m && m.map) {
          m.map.colorSpace = THREE.SRGBColorSpace;
        }
        m.color?.set?.('#3aa8de');
        if ('opacity' in m) {
          m.opacity = 0.88;
        }
        if ('emissive' in m && m.emissive) {
          m.emissive.set('#2b8fc8');
          m.emissiveIntensity = 0.45;
        }
        m.needsUpdate = true;
        return m;
      });
      mesh.material = next.length === 1 ? next[0] : next;
    });
    return clone;
  }, [scene, size]);

  const { actions, names } = useAnimations(animations, root);
  useEffect(() => {
    if (!names.length) return;
    const playing = names.map((name) => {
      const action = actions[name];
      if (!action) return null;
      action.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.2).play();
      return action;
    });
    return () => {
      playing.forEach((action) => action?.fadeOut(0.12));
    };
  }, [actions, names]);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={root} />
    </group>
  );
}

function RainGroundPuddles({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <group>
      {RAIN_PUDDLE_SPOTS.map((spot, i) => (
        <GroundWaterPuddle
          key={`ground-water-${i}`}
          position={spot.position}
          size={spot.size}
          rotationY={spot.rotY}
        />
      ))}
    </group>
  );
}

function WaterStream({ active }: { active: boolean }) {
  const [tx, ty, tz] = WATER_CONTAINER_POS;
  return (
    <mesh position={[tx - 0.05, ty + 0.55, tz]} visible={active}>
      <cylinderGeometry args={[0.06, 0.08, 0.85, 8]} />
      <meshStandardMaterial
        color="#4fc3f7"
        transparent
        opacity={0.75}
        emissive="#29b6f6"
        emissiveIntensity={0.45}
      />
    </mesh>
  );
}

/** Arduino + rain sensor + servo sit on the cover and move with it when the servo opens. */
function CoverSenseLed({ active }: { active: boolean }) {
  const bulbRef = useRef<THREE.MeshStandardMaterial>(null);
  const glowRef = useRef<THREE.MeshBasicMaterial>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame(({ clock }) => {
    const on = active && Math.sin(clock.elapsedTime * 12) > 0;
    if (bulbRef.current) {
      bulbRef.current.emissive.set(on ? '#ff1744' : '#3a1010');
      bulbRef.current.emissiveIntensity = on ? 4.2 : 0.08;
      bulbRef.current.color.set(on ? '#ff5252' : '#4a1515');
    }
    if (glowRef.current) {
      glowRef.current.opacity = on ? 0.55 : 0;
    }
    if (lightRef.current) {
      lightRef.current.intensity = on ? 1.8 : 0;
    }
  });

  return (
    <group position={[-0.08, 0.12, 0.22]}>
      {/* LED body */}
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.028, 0.032, 0.04, 10]} />
        <meshStandardMaterial color="#1a1a1a" roughness={0.55} metalness={0.35} />
      </mesh>
      {/* Red dome */}
      <mesh position={[0, 0.055, 0]}>
        <sphereGeometry args={[0.038, 14, 12]} />
        <meshStandardMaterial
          ref={bulbRef}
          color="#4a1515"
          emissive="#3a1010"
          emissiveIntensity={0.08}
          roughness={0.25}
          metalness={0.05}
          transparent
          opacity={0.92}
        />
      </mesh>
      {/* Soft halo */}
      <mesh position={[0, 0.06, 0]} scale={1.8}>
        <sphereGeometry args={[0.038, 12, 10]} />
        <meshBasicMaterial
          ref={glowRef}
          color="#ff1744"
          transparent
          opacity={0}
          depthWrite={false}
        />
      </mesh>
      <pointLight ref={lightRef} color="#ff1744" intensity={0} distance={1.6} decay={2} />
    </group>
  );
}

function CoverCircuit({ sensing }: { sensing: boolean }) {
  return (
    <group position={[0, 0.08, 0]}>
      {/* Rain-drop sensor board (assembly GLB may be CDN-only — keep a clear on-cover plate). */}
      <group position={[0.06, 0.02, 0.04]} rotation={[-Math.PI / 2, 0, 0.12]}>
        <mesh>
          <boxGeometry args={[0.42, 0.55, 0.04]} />
          <meshStandardMaterial color="#1b5e20" roughness={0.55} metalness={0.15} />
        </mesh>
        {/* Sensing traces */}
        {[-0.12, -0.04, 0.04, 0.12].map((x, i) => (
          <mesh key={`trace-${i}`} position={[x, 0, 0.025]}>
            <boxGeometry args={[0.035, 0.42, 0.01]} />
            <meshStandardMaterial color="#cfd8dc" roughness={0.35} metalness={0.7} />
          </mesh>
        ))}
        <mesh position={[0, -0.22, 0.03]}>
          <boxGeometry args={[0.28, 0.08, 0.02]} />
          <meshStandardMaterial color="#263238" roughness={0.5} />
        </mesh>
      </group>
      <FittedModel
        url={RAINWATER_FARM_MODELS.arduino}
        size={0.38}
        position={[-0.28, 0.02, -0.05]}
        rotationY={-0.4}
        preserveGltfColors
      />
      <FittedModel
        url={RAINWATER_FARM_MODELS.servo}
        size={0.28}
        position={[0.32, 0.02, -0.18]}
        rotationY={Math.PI * 0.55}
        preserveGltfColors
      />
      <CoverSenseLed active={sensing} />
    </group>
  );
}

function StorageTank({
  fill,
  gateOpen,
  raining,
}: {
  fill: number;
  gateOpen: boolean;
  raining: boolean;
}) {
  const coverPivotRef = useRef<THREE.Group>(null);
  const openT = useRef(0);
  const uploadPanelOpen = useSyncExternalStore(
    subscribeUploadPanelOpen,
    getUploadPanelOpen,
    () => false,
  );

  useFrame((_, dt) => {
    const target = gateOpen ? 1 : 0;
    openT.current = THREE.MathUtils.damp(openT.current, target, 5.5, dt);
    const g = coverPivotRef.current;
    if (!g) return;
    // Hinge open: lid swings up/back so the tank mouth is clear for water.
    g.rotation.x = -openT.current * (Math.PI * 0.78);
  });

  const waterHeight = 0.06 + fill * WATER_VOLUME_MAX_H;

  return (
    <group position={WATER_CONTAINER_POS}>
      <FittedModel
        url={RAINWATER_FARM_MODELS.waterContainer}
        size={WATER_CONTAINER_SIZE}
        position={[0, 0, 0]}
        rotationY={WATER_CONTAINER_ROT_Y}
        preserveGltfColors
      />

      {/* Full-width water column — rises with fill so the tank looks flooded */}
      <mesh
        position={[
          WATER_VOLUME_LOCAL[0],
          WATER_VOLUME_LOCAL[1] + waterHeight * 0.5,
          WATER_VOLUME_LOCAL[2],
        ]}
        renderOrder={2}
      >
        <cylinderGeometry
          args={[WATER_VOLUME_RADIUS, WATER_VOLUME_RADIUS, Math.max(0.05, waterHeight), 32]}
        />
        {/*
          Alpha, not `transmission`. One transmissive material anywhere in the
          scene makes WebGLRenderer re-render the whole scene into an MSAA
          target every frame (renderTransmissionPass). Opacity matches what
          conditionSceneMaterials already converts this to below the high tier,
          so low/medium devices look exactly as before and high-tier devices
          stop paying for a refraction nobody can see through a tank wall.
        */}
        <meshPhysicalMaterial
          color="#1f6f8a"
          transparent
          opacity={0.49}
          roughness={0.12}
          metalness={0}
          clearcoat={0.55}
          clearcoatRoughness={0.18}
          envMapIntensity={1.15}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Flat surface so the fill level reads clearly through the open cover */}
      <mesh
        position={[
          WATER_VOLUME_LOCAL[0],
          WATER_VOLUME_LOCAL[1] + waterHeight + 0.01,
          WATER_VOLUME_LOCAL[2],
        ]}
        rotation={[-Math.PI / 2, 0, 0]}
        renderOrder={3}
      >
        <circleGeometry args={[WATER_VOLUME_RADIUS * 0.98, 32]} />
        {/* Alpha, not `transmission` — see the water volume above. */}
        <meshPhysicalMaterial
          color="#2a7d96"
          transparent
          opacity={0.69}
          roughness={0.08}
          metalness={0}
          clearcoat={0.7}
          clearcoatRoughness={0.12}
          envMapIntensity={1.3}
          depthWrite={false}
        />
      </mesh>

      {/* Hinge at the back edge of the cover — circuit stays mounted on the lid */}
      <group
        position={[MANHOLE_COVER_LOCAL[0], MANHOLE_COVER_LOCAL[1], MANHOLE_COVER_LOCAL[2] - 0.42]}
        rotation={[0, WATER_CONTAINER_ROT_Y, 0]}
      >
        <group ref={coverPivotRef}>
          <group position={[0, 0, 0.42]}>
            <FittedModel
              url={RAINWATER_FARM_MODELS.manholeCover}
              size={MANHOLE_COVER_SIZE}
              position={[0, 0, 0]}
              rotationY={0}
              preserveGltfColors
            />
            <CoverCircuit sensing={raining && !gateOpen} />
            {raining && !gateOpen && !uploadPanelOpen ? (
              <Html
                position={[0, 0.55, 0]}
                center
                sprite
                distanceFactor={10}
                zIndexRange={[40, 0]}
                wrapperClass="diy-r3f-html"
                style={{ pointerEvents: 'none' }}
              >
                <div
                  style={{
                    background: 'rgba(2,132,199,0.92)',
                    color: '#fff',
                    borderRadius: 14,
                    padding: '5px 10px',
                    fontSize: 10,
                    fontWeight: 800,
                    fontFamily: 'system-ui, sans-serif',
                    whiteSpace: 'nowrap',
                    border: '1px solid rgba(255,255,255,0.35)',
                  }}
                >
                  Sensing rain…
                </div>
              </Html>
            ) : null}
          </group>
        </group>
      </group>

      {!uploadPanelOpen ? (
      <Html
        position={[0.15, 1.45, 0.35]}
        center
        sprite
        distanceFactor={9}
        zIndexRange={[40, 0]}
        wrapperClass="diy-r3f-html"
        style={{ pointerEvents: 'none' }}
      >
        <div style={{ position: 'relative', filter: 'drop-shadow(0 3px 8px rgba(15,23,42,0.35))' }}>
          <div
            style={{
              background: '#0284c7',
              color: '#fff',
              borderRadius: 22,
              padding: '8px 14px',
              minWidth: 128,
              textAlign: 'center',
              fontFamily: 'system-ui, sans-serif',
              lineHeight: 1.2,
              border: '1px solid rgba(255,255,255,0.35)',
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: 0.3 }}>Water storage tank</div>
          </div>
          <div
            style={{
              position: 'absolute',
              left: '28%',
              bottom: -7,
              width: 14,
              height: 14,
              borderRadius: '50%',
              background: '#0284c7',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: '38%',
              bottom: -14,
              width: 9,
              height: 9,
              borderRadius: '50%',
              background: '#0284c7',
            }}
          />
        </div>
      </Html>
      ) : null}
    </group>
  );
}

/**
 * Soft sky dome only — oval grass alphaMap already fades the ground rim
 * (Class 6 outdoor park style), so keep extra haze light.
 */
function GroundEndHaze({ color }: { color: string }) {
  return (
    <group name="farm-ground-end-haze">
      <mesh renderOrder={-20}>
        <sphereGeometry args={[95, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.54]} />
        <meshBasicMaterial color={color} side={THREE.BackSide} depthWrite={false} fog={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y - 0.025, 0]} renderOrder={-6}>
        <ringGeometry args={[30, 54, 64]} />
        <meshBasicMaterial color={color} transparent opacity={0.22} depthWrite={false} />
      </mesh>
    </group>
  );
}

function SkySun({ visible }: { visible: boolean }) {
  const { scene } = useDiyGltf(SUN_URL);
  const sun = useMemo(() => {
    const root = new THREE.Group();
    const clone = scene.clone(true);
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = false;
      mesh.renderOrder = 999;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mesh.material = mats.map((mat) => {
        if (!mat) return new THREE.MeshBasicMaterial({ color: '#ffcc33', toneMapped: false });
        const std = mat as THREE.MeshStandardMaterial;
        return new THREE.MeshBasicMaterial({
          map: std.map ?? undefined,
          color: '#ffeb3b',
          toneMapped: false,
          depthTest: true,
          depthWrite: false,
          fog: false,
        });
      });
      if (Array.isArray(mesh.material) && mesh.material.length === 1) {
        mesh.material = mesh.material[0];
      }
    });
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    clone.scale.setScalar(SKY_SUN_DIAMETER / Math.max(size.x, size.y, size.z, 0.01));
    const b2 = new THREE.Box3().setFromObject(clone);
    clone.position.sub(b2.getCenter(new THREE.Vector3()));
    root.add(clone);

    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(SKY_SUN_DIAMETER * 0.55, 20, 20),
      new THREE.MeshBasicMaterial({
        color: '#fff176',
        transparent: true,
        opacity: 0.2,
        toneMapped: false,
        depthTest: true,
        depthWrite: false,
        fog: false,
      }),
    );
    glow.renderOrder = 998;
    root.add(glow);
    return root;
  }, [scene]);

  return (
    <group position={SKY_SUN_POS} renderOrder={999}>
      <primitive object={sun} visible={visible} />
      {/* Light stays outside the visibility toggle: projectObject() skips hidden
          subtrees before collecting lights, so hiding this group moved
          numPointLights and recompiled every shader in the scene. */}
      <pointLight color="#fff8e1" intensity={visible ? 1.6 : 0} distance={100} decay={1.2} />
    </group>
  );
}

/** Common moon GLB — same sky treatment as Class 6 motion detection / headlights. */
function NightMoon({ visible }: { visible: boolean }) {
  const { scene } = useDiyGltf(MOON_URL);
  const moon = useMemo(() => {
    const root = fitGltfClone(scene, SKY_MOON_SIZE, {
      groundY: false,
      castShadow: false,
      receiveShadow: false,
    });
    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.frustumCulled = false;
      mesh.renderOrder = 999;
      const oldList = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const next = oldList.map((mat) => {
        const old = mat as THREE.MeshStandardMaterial | THREE.MeshBasicMaterial | null;
        const map = old && 'map' in old ? old.map : null;
        if (map) map.colorSpace = THREE.SRGBColorSpace;
        return new THREE.MeshBasicMaterial({
          color: '#ffffff',
          map,
          fog: false,
          toneMapped: false,
          depthWrite: false,
        });
      });
      mesh.material = Array.isArray(mesh.material) ? next : next[0]!;
    });
    return root;
  }, [scene]);

  return (
    <group position={SKY_MOON_POS}>
      <primitive object={moon} visible={visible} />
      {/* Light stays outside the visibility toggle: projectObject() skips hidden
          subtrees before collecting lights, so hiding this group moved
          numPointLights and recompiled every shader in the scene. */}
      <pointLight
        position={[0, 0, 0]}
        color="#e8eeff"
        intensity={visible ? 1.4 : 0}
        distance={140}
        decay={1.15}
      />
    </group>
  );
}

function LitSwing({
  url,
  size,
  position,
  rotationY,
  night,
}: {
  url: string;
  size: number;
  position: [number, number, number];
  rotationY: number;
  night: boolean;
}) {
  return (
    <group position={position}>
      <FittedModel url={url} size={size} position={[0, FLOOR_Y, 0]} rotationY={rotationY} preserveGltfColors />
      <pointLight
        position={[0, 2.15, 0]}
        color="#ffe082"
        intensity={night ? 1.35 : 0.35}
        distance={night ? 10 : 5}
        decay={1.6}
      />
      <mesh position={[0, 2.28, 0]} renderOrder={4}>
        <sphereGeometry args={[0.07, 10, 10]} />
        <meshBasicMaterial color="#fff59d" toneMapped={false} fog={false} />
      </mesh>
    </group>
  );
}

function FarmWorld({
  raining,
  gateOpen,
  tankFill,
  timeOfDay,
  onSceneReady,
  onFirstWaveReady,
  firstWaveReady: _firstWaveReady,
}: FarmSceneProps & {
  onSceneReady: () => void;
  onFirstWaveReady: () => void;
  firstWaveReady: boolean;
}) {
  const isDay = timeOfDay === 'day';
  const sky = isDay ? (raining ? '#9ec5e8' : '#87ceeb') : NIGHT_SKY;
  const fogFar = isDay ? (raining ? 58 : 68) : 95;
  const fogNear = isDay ? (raining ? 28 : 32) : 30;

  return (
    <>
      <SceneReadySignal onReady={onSceneReady} />
      <color attach="background" args={[sky]} />
      <fog attach="fog" args={[sky, fogNear, fogFar]} />
      <GroundEndHaze color={sky} />

      <BrightNightStars count={4500} visible={!isDay} />

      {/* Props, not args: changing args rebuilds the light on every Day/Night or rain switch. */}
      <hemisphereLight
        color={isDay ? '#fff8e0' : '#6b7fa3'}
        groundColor={isDay ? '#7cb342' : '#1a2838'}
        intensity={isDay ? (raining ? 0.95 : 1.25) : 0.7}
      />
      <ambientLight
        intensity={isDay ? (raining ? 0.95 : 1.15) : 0.55}
        color={isDay ? '#fffaf0' : '#a8b8d4'}
      />
      <directionalLight
        position={isDay ? SKY_SUN_POS : SKY_MOON_POS}
        intensity={isDay ? (raining ? 0.9 : 1.25) : 0.75}
        // Session-constant: flipping castShadow moves numDirLightShadows, which is
        // in every material's program cache key and recompiles the whole scene.
        castShadow={getDiyShadowsEnabled()}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0002}
        shadow-normalBias={0.04}
        shadow-camera-far={60}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
        color={isDay ? '#fff3c4' : '#d4dff5'}
      />
      <directionalLight position={[-8, 14, -6]} intensity={isDay ? 0.55 : 0} color="#e3f2fd" />
      <directionalLight position={[10, 12, 8]} intensity={(!isDay) ? 0.35 : 0} color="#9eb0d0" />
      <hemisphereLight
        color={isDay ? '#c8e6c9' : '#93c5fd'}
        groundColor={isDay ? '#5d4037' : '#0f172a'}
        intensity={isDay ? (raining ? 0.35 : 0.65) : 0.4}
      />

      <Suspense fallback={null}>
        <SkySun visible={isDay} />
        <NightMoon visible={!isDay} />
      </Suspense>

      <FarmFieldGround />

      <Suspense fallback={null}>
        {/* Riverdell walled farm — center of the field */}
        <FittedModel
          url={RAINWATER_FARM_MODELS.riverdell}
          size={RIVERDELL_SIZE}
          position={[0, FLOOR_Y, 0]}
          rotationY={0}
        />

        {/* Windmill pumps — one at each field corner */}
        {WINDMILL_CORNERS.map((mill, i) => (
          <FittedModel
            key={`windmill-corner-${i}`}
            url={RAINWATER_FARM_MODELS.windmill}
            size={WINDMILL_SIZE}
            position={mill.position}
            rotationY={mill.rotationY}
          />
        ))}

        {/* Lit windmill — left side of default camera view */}
        <group position={CAMERA_LEFT_WINDMILL_POS}>
          <FittedModel
            url={RAINWATER_FARM_MODELS.windmill}
            size={CAMERA_LEFT_WINDMILL_SIZE}
            position={[0, 0, 0]}
            rotationY={CAMERA_LEFT_WINDMILL_ROT_Y}
          />
          <pointLight
            position={[0, 4.8, 0.6]}
            color="#fff4c2"
            intensity={3.4}
            distance={18}
            decay={1.6}
          />
          <pointLight
            position={[-0.8, 3.2, 1.2]}
            color="#ffe082"
            intensity={1.8}
            distance={10}
            decay={1.8}
          />
          <mesh position={[0.15, 5.1, 0.35]} renderOrder={5}>
            <sphereGeometry args={[0.22, 16, 16]} />
            <meshBasicMaterial color="#fff59d" toneMapped={false} fog={false} />
          </mesh>
        </group>

        {/* Water storage at Riverdell — cover opens after rain is sensed */}
        <StorageTank fill={tankFill} gateOpen={gateOpen} raining={raining} />

        <SceneReadySignal onReady={onFirstWaveReady} />
      </Suspense>

      <Suspense fallback={null}>
        {/* One low-poly farm — hide brown ground plate; seat tractor into grass */}
        <FittedModel
          url={RAINWATER_FARM_MODELS.lowPolyFarm}
          size={HOUSE_SIZE}
          position={[HOUSE_ROW_X, TRACTOR_FARM_GROUND_Y, 0]}
          rotationY={HOUSE_FACE_INWARD}
          sinkMeshName="tractor"
          sinkMeshY={TRACTOR_MESH_SINK}
          hideMeshName="ground|floor|base|plane|dirt|terrain|land|soil|path|road"
        />

        {/* Scarecrow in every clover crop bed */}
        {SCARECROW_AT_CLOVER_SPOTS.map((spot, i) => (
          <FittedModel
            key={`scarecrow-clover-${i}`}
            url={RAINWATER_FARM_MODELS.scarecrow}
            size={spot.size}
            position={spot.position}
            rotationY={spot.rotationY}
          />
        ))}

        {/* Provided houses on the farm road — village house + fisher hut (not duplicated) */}
        <FittedModel
          url={RAINWATER_FARM_MODELS.villageHouse}
          size={ROAD_HOUSE_SIZE}
          position={ROAD_VILLAGE_HOUSE_POS}
          rotationY={HOUSE_FACE_INWARD}
          preserveGltfColors
        />
        <FittedModel
          url={RAINWATER_FARM_MODELS.fishermansHut}
          size={ROAD_HOUSE_SIZE}
          position={ROAD_FISHER_HUT_POS}
          rotationY={HOUSE_FACE_INWARD}
          preserveGltfColors
        />
        {/* More fisher’s huts at random field spots */}
        {EXTRA_FISHER_HUT_SPOTS.map((spot, i) => (
          <FittedModel
            key={`fisher-hut-extra-${i}`}
            url={RAINWATER_FARM_MODELS.fishermansHut}
            size={spot.size}
            position={spot.position}
            rotationY={spot.rotationY}
            preserveGltfColors
          />
        ))}
        <FittedModel
          url={RAINWATER_FARM_MODELS.marketStall}
          size={ROAD_MARKET_STALL_SIZE}
          position={ROAD_MARKET_STALL_POS}
          rotationY={HOUSE_FACE_INWARD}
          preserveGltfColors
        />

        {/* Common trees — left & right field edges */}
        {TREE_SPOTS.map((spot, i) => (
          <FittedModel
            key={`tree-${i}`}
            url={spot.url}
            size={spot.size}
            position={spot.position}
            rotationY={spot.rotationY}
          />
        ))}

        {/* Amla plants in the crop strip */}
        {AMLA_SPOTS.map((spot, i) => (
          <FittedModel
            key={`amla-${i}`}
            url={RAINWATER_FARM_MODELS.amlaPlant}
            size={AMLA_SIZE}
            position={spot.position}
            rotationY={spot.rotationY}
            preserveGltfColors
          />
        ))}

        {/* Farmers planted on the ground */}
        {FARMER_SPOTS.map((spot, i) => (
          <FittedModel
            key={`farmer-${i}`}
            url={RAINWATER_FARM_MODELS.farmer}
            size={FARMER_SIZE}
            position={spot.position}
            rotationY={spot.rotationY}
            preserveGltfColors
          />
        ))}

        {/* Animated farmer_animation.glb */}
        {ANIM_FARMER_SPOTS.map((spot, i) => (
          <AnimatedFarmActor
            key={`anim-farmer-${i}`}
            url={RAINWATER_FARM_MODELS.farmerAnimation}
            height={ANIM_FARMER_HEIGHT}
            position={spot.position}
            rotationY={spot.rotationY}
          />
        ))}

        {/* One bullock cart — left side, faces camera, drives forward */}
        <BullockCartPatrol />

        {/* Low-poly tractor on the field / road */}
        {FIELD_TRACTOR_SPOTS.map((spot, i) => (
          <FittedModel
            key={`field-tractor-${i}`}
            url={RAINWATER_FARM_MODELS.tractor}
            size={FIELD_TRACTOR_SIZE}
            position={spot.position}
            rotationY={spot.rotationY}
            preserveGltfColors
          />
        ))}

        {/* Swings under the trees */}
        {SWING_SPOTS.map((spot, i) => (
          <FittedModel
            key={`swing-${i}`}
            url={spot.url}
            size={spot.size}
            position={spot.position}
            rotationY={spot.rotationY}
            preserveGltfColors
          />
        ))}

        {/* 4 lit swings in leftover open grass */}
        {LIGHT_SWING_SPOTS.map((spot, i) => (
          <LitSwing
            key={`light-swing-${i}`}
            url={spot.url}
            size={spot.size}
            position={spot.position}
            rotationY={spot.rotationY}
            night={!isDay}
          />
        ))}

        {/* Animated bird.glb — sky + tree canopies + stone piles */}
        {FLYING_BIRD_SPOTS.map((spot, i) => (
          <FlyingBird
            key={`fly-bird-${i}`}
            center={spot.center}
            phase={spot.phase}
            radius={spot.radius}
            size={spot.size}
          />
        ))}

        {/* Photogrammetry stones */}
        {ROCK_SPOTS.map((spot, i) => (
          <FittedModel
            key={`rock-${i}`}
            url={RAINWATER_FARM_MODELS.rock}
            size={spot.size}
            position={spot.position}
            rotationY={spot.rotationY}
            preserveGltfColors
          />
        ))}

        {/* Clover crop bed — tight rows that read as a planted field */}
        {CLOVER_SPOTS.map((spot, i) => (
          <FittedModel
            key={`clover-${i}`}
            url={RAINWATER_FARM_MODELS.cloverGrass}
            size={spot.size}
            position={spot.position}
            rotationY={spot.rotationY}
            preserveGltfColors
          />
        ))}

        {/* Flower crops on the ground */}
        {FLOWER_SPOTS.map((spot, i) => (
          <FittedModel
            key={`flower-${i}`}
            url={RAINWATER_FARM_MODELS.flower}
            size={spot.size}
            position={spot.position}
            rotationY={spot.rotationY}
            preserveGltfColors
          />
        ))}
      </Suspense>

      <WaterStream active={raining && gateOpen} />
      <Suspense fallback={null}>
        <RainGroundPuddles active={raining} />
      </Suspense>
      <RainDrops active={raining} />
    </>
  );
}

export function FarmCanvas(props: FarmSceneProps) {
  const { markSceneReady, markFirstWaveReady, firstWaveReady, coverVisible } =
    useSimulationSceneGate();
  const isDay = props.timeOfDay === 'day';
  const tankClose = props.cameraView === 'storage-tank';

  useSimulationAssetWaves(
    warmupRainwaterSimulationAssets,
    preloadRainwaterRestAssets,
    firstWaveReady,
    releaseRainwaterRestAssets,
  );

  return (
    <div className="relative h-full w-full min-h-0 overflow-hidden">
      <DiyModelsLoadingCover visible={coverVisible} />
      <ClientCanvas
        shadows
        dpr={[1, 1.75]}
        camera={{ position: DEFAULT_CAMERA_POS, fov: 36, near: 0.1, far: 200 }}
        containerClassName="h-full w-full min-h-0 min-w-0"
        containerStyle={{ background: isDay ? '#87ceeb' : NIGHT_SKY }}
        gl={{ antialias: true, alpha: false, toneMappingExposure: isDay ? 1.15 : 1.05 }}
        onCreated={({ scene, gl }) => {
          const sky = new THREE.Color(isDay ? '#87ceeb' : NIGHT_SKY);
          scene.background = sky;
          gl.setClearColor(sky, 1);
        }}
      >
        <FarmWorld
          {...props}
          onSceneReady={markSceneReady}
          onFirstWaveReady={markFirstWaveReady}
          firstWaveReady={firstWaveReady}
        />
        <FarmCameraRig view={props.cameraView} />
        <OrbitControls
          makeDefault
          enablePan
          minDistance={tankClose ? 1.8 : 5}
          maxDistance={tankClose ? 10 : 24}
          maxPolarAngle={Math.PI / 2.18}
          target={FARM_CAMERA_PRESETS[props.cameraView].target}
        />
      </ClientCanvas>
    </div>
  );
}
