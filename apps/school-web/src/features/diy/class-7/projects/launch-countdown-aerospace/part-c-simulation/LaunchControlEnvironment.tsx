'use client';

import {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useThree } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { ClientCanvas } from '@/components/three/ClientCanvas';
import { DiyModelsLoadingCover } from '@/features/diy/shared/DiyModelsLoadingCover';
import {
  SceneReadySignal,
  useSimulationSceneGate,
} from '@/features/diy/shared/simulation/useSimulationSceneGate';
import { useSimulationAssetWaves } from '@/features/diy/shared/simulation/useSimulationAssetWaves';
import { StaggeredMount } from '@/features/diy/shared/simulation/StaggeredMount';
import { getDiyShadowMapSize } from '@/features/diy/shared/simulation/devicePerformanceTier';
import {
  preloadLaunchRestAssets,
  releaseLaunchRestAssets,
  warmupLaunchSimulationAssets,
} from './preloadLaunchSimulationAssets';
import {
  AnalogClockProp,
  AnimatedPadRocket,
  AnimatedRocketStom,
  ArduinoTrainerKit,
  BioManRobot,
  ControlRoomObserverProp,
  EarthGlobeHologram,
  EarthGlobeHologramLight,
  LaunchActorsPreload,
  OutdoorExhibitProp,
  RocketCameraman,
  SpaceshipTechnologyRoomProp,
  U2DragonLadyProp,
  WallSevenSegment,
} from './LaunchSceneActors';
import { LAUNCH_MODELS } from './launchModels';
import {
  DEFAULT_FACILITY_PLACEMENT,
  LaunchParkBase,
  PAD_Z,
  PARK_FLOOR_Y,
  RocketStandProp,
  type FacilityPlacement,
} from './LaunchParkBase';
import { LaunchSkyCelestials } from './LaunchSkyCelestials';
import { RocketExhaust } from './RocketLaunchPad';
import type { CameraPresetId, LaunchPhase, LightingMode } from './launchCountdownTypes';

/** Pad Z relative to control-room origin (exhibits are room-offset). */
const PAD_REL_Z = PAD_Z - DEFAULT_FACILITY_PLACEMENT.roomZ;

/** Hologram globes — offsets from control-room origin. Models and lights mount separately. */
const GLOBE_SPOTS = [
  { key: 'globe-near', x: 4.2, z: 5.2, size: 1.85 },
  { key: 'globe-far', x: -12, z: -4, size: 1.6 },
] as const;

/** Launch-window observers, in control-room local space. */
const CONTROL_ROOM_OBSERVERS: Array<{
  key: string;
  modelUrl: string;
  position: [number, number, number];
  height: number;
}> = [
  { key: 'business-man', modelUrl: LAUNCH_MODELS.businessMan, position: [-1.85, 0, -1.55], height: 1.74 },
  { key: 'man-in-suit', modelUrl: LAUNCH_MODELS.manInSuit, position: [1.95, 0, -1.45], height: 1.72 },
  { key: 'half-life', modelUrl: LAUNCH_MODELS.halfLifeScientists, position: [-3.15, 0, -1.35], height: 1.7 },
  { key: 'scp', modelUrl: LAUNCH_MODELS.scpScientist, position: [3.2, 0, -1.3], height: 1.73 },
];

/** Park scatter — offsets from control-room origin (x/z) + yaw/size. */
const PARK_OUTDOOR_EXHIBITS: Array<{
  key: string;
  modelUrl: string;
  x: number;
  z: number;
  rotationY: number;
  size: number;
  fitMode?: 'height' | 'longest';
}> = [
  // —— Towers in front of the control room (camera / entrance side) ——
  { key: 'front-kick-l', modelUrl: LAUNCH_MODELS.kickelhahnTower, x: -6.5, z: 9.5, rotationY: 0.2, size: 7.2 },
  { key: 'front-kick-r', modelUrl: LAUNCH_MODELS.kickelhahnTower, x: 6.5, z: 9.8, rotationY: -0.25, size: 7.2 },
  { key: 'front-tx-l', modelUrl: LAUNCH_MODELS.transmissionTower400kv, x: -4.2, z: 7.8, rotationY: 0.15, size: 6.4 },
  { key: 'front-tx-r', modelUrl: LAUNCH_MODELS.transmissionTower400kv, x: 4.2, z: 8.0, rotationY: -0.15, size: 6.4 },
  { key: 'front-ant-l', modelUrl: LAUNCH_MODELS.simpleAntennaTower, x: -9.0, z: 8.2, rotationY: 0.35, size: 5.2 },
  { key: 'front-ant-c', modelUrl: LAUNCH_MODELS.simpleAntennaTower, x: 0.8, z: 11.5, rotationY: 0.05, size: 5.6 },
  { key: 'front-ant-r', modelUrl: LAUNCH_MODELS.simpleAntennaTower, x: 9.0, z: 8.4, rotationY: -0.35, size: 5.2 },

  // —— Towers beside the launch pad ——
  { key: 'pad-kick-l', modelUrl: LAUNCH_MODELS.kickelhahnTower, x: -11, z: PAD_REL_Z + 1, rotationY: 0.4, size: 8.0 },
  { key: 'pad-kick-r', modelUrl: LAUNCH_MODELS.kickelhahnTower, x: 11, z: PAD_REL_Z + 0.5, rotationY: -0.4, size: 8.0 },
  { key: 'pad-tx-l', modelUrl: LAUNCH_MODELS.transmissionTower400kv, x: -8.5, z: PAD_REL_Z - 2, rotationY: 0.55, size: 7.0 },
  { key: 'pad-tx-r', modelUrl: LAUNCH_MODELS.transmissionTower400kv, x: 8.5, z: PAD_REL_Z - 2.2, rotationY: -0.55, size: 7.0 },
  { key: 'pad-ant-l', modelUrl: LAUNCH_MODELS.simpleAntennaTower, x: -13.5, z: PAD_REL_Z + 3.5, rotationY: 0.7, size: 5.4 },
  { key: 'pad-ant-r', modelUrl: LAUNCH_MODELS.simpleAntennaTower, x: 13.5, z: PAD_REL_Z + 3.2, rotationY: -0.7, size: 5.4 },
  { key: 'pad-tx-fl', modelUrl: LAUNCH_MODELS.transmissionTower400kv, x: -6, z: PAD_REL_Z + 6, rotationY: 0.2, size: 6.5 },
  { key: 'pad-tx-fr', modelUrl: LAUNCH_MODELS.transmissionTower400kv, x: 6, z: PAD_REL_Z + 6.2, rotationY: -0.2, size: 6.5 },

  // —— Planes (U-2) in front of control room + beside pad ——
  { key: 'front-u2-l', modelUrl: LAUNCH_MODELS.u2DragonLady, x: -17, z: 7.5, rotationY: 0.85, size: 5.0, fitMode: 'longest' },
  { key: 'front-u2-r', modelUrl: LAUNCH_MODELS.u2DragonLady, x: 17, z: 7.8, rotationY: -0.85, size: 5.0, fitMode: 'longest' },
  { key: 'front-u2-c', modelUrl: LAUNCH_MODELS.u2DragonLady, x: 0, z: 13.5, rotationY: Math.PI, size: 4.6, fitMode: 'longest' },
  { key: 'pad-u2-l', modelUrl: LAUNCH_MODELS.u2DragonLady, x: -18, z: PAD_REL_Z + 5, rotationY: 1.1, size: 5.4, fitMode: 'longest' },
  { key: 'pad-u2-r', modelUrl: LAUNCH_MODELS.u2DragonLady, x: 18, z: PAD_REL_Z + 4.8, rotationY: -1.1, size: 5.4, fitMode: 'longest' },

  // Towers — perimeter scatter
  { key: 'kick-1', modelUrl: LAUNCH_MODELS.kickelhahnTower, x: -18, z: 4, rotationY: 0.15, size: 8.5 },
  { key: 'kick-2', modelUrl: LAUNCH_MODELS.kickelhahnTower, x: 18, z: 3, rotationY: -0.2, size: 8.5 },
  { key: 'kick-3', modelUrl: LAUNCH_MODELS.kickelhahnTower, x: -22, z: -8, rotationY: 0.7, size: 7.8 },
  { key: 'kick-4', modelUrl: LAUNCH_MODELS.kickelhahnTower, x: 21, z: -10, rotationY: -0.55, size: 8.0 },
  { key: 'kick-5', modelUrl: LAUNCH_MODELS.kickelhahnTower, x: 3, z: 16, rotationY: 1.1, size: 7.5 },
  { key: 'tx-1', modelUrl: LAUNCH_MODELS.transmissionTower400kv, x: -16, z: -6, rotationY: 0.4, size: 7.2 },
  { key: 'tx-2', modelUrl: LAUNCH_MODELS.transmissionTower400kv, x: 16.5, z: -5.5, rotationY: -0.35, size: 7.2 },
  { key: 'tx-3', modelUrl: LAUNCH_MODELS.transmissionTower400kv, x: -24, z: 10, rotationY: 0.9, size: 6.8 },
  { key: 'tx-4', modelUrl: LAUNCH_MODELS.transmissionTower400kv, x: 24, z: 8, rotationY: -1.0, size: 6.8 },
  { key: 'tx-5', modelUrl: LAUNCH_MODELS.transmissionTower400kv, x: -8, z: -14, rotationY: 0.2, size: 7.0 },
  { key: 'tx-6', modelUrl: LAUNCH_MODELS.transmissionTower400kv, x: 11, z: -15, rotationY: -0.6, size: 6.6 },
  { key: 'ant-1', modelUrl: LAUNCH_MODELS.simpleAntennaTower, x: -10.5, z: 9.5, rotationY: 0.25, size: 5.5 },
  { key: 'ant-2', modelUrl: LAUNCH_MODELS.simpleAntennaTower, x: 11.2, z: 10.2, rotationY: -0.3, size: 5.5 },
  { key: 'ant-3', modelUrl: LAUNCH_MODELS.simpleAntennaTower, x: -19, z: -12, rotationY: 0.85, size: 5.0 },
  { key: 'ant-4', modelUrl: LAUNCH_MODELS.simpleAntennaTower, x: 19.5, z: -13, rotationY: -0.7, size: 5.2 },
  { key: 'ant-5', modelUrl: LAUNCH_MODELS.simpleAntennaTower, x: -4, z: 18, rotationY: 1.4, size: 4.8 },
  { key: 'ant-6', modelUrl: LAUNCH_MODELS.simpleAntennaTower, x: 7, z: 17.5, rotationY: -1.2, size: 5.0 },
  { key: 'ant-7', modelUrl: LAUNCH_MODELS.simpleAntennaTower, x: 26, z: 0, rotationY: 0.1, size: 5.4 },

  // Vikram landers
  { key: 'vik-1', modelUrl: LAUNCH_MODELS.vikramLander, x: -9.5, z: -2.5, rotationY: 0.4, size: 1.35 },
  { key: 'vik-2', modelUrl: LAUNCH_MODELS.vikramLander, x: 10.5, z: -1.8, rotationY: -0.55, size: 1.35 },
  { key: 'vik-3', modelUrl: LAUNCH_MODELS.vikramLander, x: -17, z: 14, rotationY: 1.2, size: 1.25 },
  { key: 'vik-4', modelUrl: LAUNCH_MODELS.vikramLander, x: 17.5, z: 13, rotationY: -0.9, size: 1.2 },
  { key: 'vik-5', modelUrl: LAUNCH_MODELS.vikramLander, x: 1.5, z: -11, rotationY: 0.15, size: 1.3 },

  // Sriharikota launch towers — moderate size + 4 far copies
  { key: 'shp-1', modelUrl: LAUNCH_MODELS.shriharikotaLaunchpad, x: -14, z: 6, rotationY: 0.2, size: 6.8 },
  { key: 'shp-2', modelUrl: LAUNCH_MODELS.shriharikotaLaunchpad, x: 14, z: 5, rotationY: -0.25, size: 6.8 },
  { key: 'shp-3', modelUrl: LAUNCH_MODELS.shriharikotaLaunchpad, x: -20, z: -2, rotationY: 0.95, size: 6.4 },
  { key: 'shp-4', modelUrl: LAUNCH_MODELS.shriharikotaLaunchpad, x: 20, z: -3, rotationY: -0.85, size: 6.4 },
  { key: 'shp-far-1', modelUrl: LAUNCH_MODELS.shriharikotaLaunchpad, x: -34, z: -12, rotationY: 0.6, size: 7.2 },
  { key: 'shp-far-2', modelUrl: LAUNCH_MODELS.shriharikotaLaunchpad, x: 34, z: -14, rotationY: -0.7, size: 7.2 },
  { key: 'shp-far-3', modelUrl: LAUNCH_MODELS.shriharikotaLaunchpad, x: -29, z: 22, rotationY: 1.4, size: 6.6 },
  { key: 'shp-far-4', modelUrl: LAUNCH_MODELS.shriharikotaLaunchpad, x: 31, z: 21, rotationY: -1.35, size: 6.6 },

  // U-2 planes — perimeter
  { key: 'u2-1', modelUrl: LAUNCH_MODELS.u2DragonLady, x: -14, z: 14, rotationY: 0.5, size: 4.8, fitMode: 'longest' },
  { key: 'u2-2', modelUrl: LAUNCH_MODELS.u2DragonLady, x: 14, z: 13.5, rotationY: -0.5, size: 4.8, fitMode: 'longest' },
  { key: 'u2-3', modelUrl: LAUNCH_MODELS.u2DragonLady, x: -22, z: PAD_REL_Z + 12, rotationY: 1.4, size: 5.0, fitMode: 'longest' },
  { key: 'u2-4', modelUrl: LAUNCH_MODELS.u2DragonLady, x: 22, z: PAD_REL_Z + 11.5, rotationY: -1.4, size: 5.0, fitMode: 'longest' },

  // NASA aliens
  { key: 'ali-1', modelUrl: LAUNCH_MODELS.nasaAlien, x: -13.5, z: 0.5, rotationY: Math.PI / 2, size: 1.55 },
  { key: 'ali-2', modelUrl: LAUNCH_MODELS.nasaAlien, x: 12.2, z: 0.8, rotationY: -Math.PI / 2, size: 1.55 },
  { key: 'ali-3', modelUrl: LAUNCH_MODELS.nasaAlien, x: -9, z: 15, rotationY: 2.4, size: 1.4 },
  { key: 'ali-4', modelUrl: LAUNCH_MODELS.nasaAlien, x: 10, z: 14.5, rotationY: -2.2, size: 1.4 },
  { key: 'ali-5', modelUrl: LAUNCH_MODELS.nasaAlien, x: 22, z: -1, rotationY: Math.PI, size: 1.5 },

  // Opportunity rovers
  { key: 'rov-1', modelUrl: LAUNCH_MODELS.nasaOpportunityRover, x: -8.2, z: 3.2, rotationY: 0.5, size: 0.95, fitMode: 'longest' },
  { key: 'rov-2', modelUrl: LAUNCH_MODELS.nasaOpportunityRover, x: 7.8, z: 6.8, rotationY: -0.8, size: 0.95, fitMode: 'longest' },
  { key: 'rov-3', modelUrl: LAUNCH_MODELS.nasaOpportunityRover, x: -15, z: -10, rotationY: 1.3, size: 0.9, fitMode: 'longest' },
  { key: 'rov-4', modelUrl: LAUNCH_MODELS.nasaOpportunityRover, x: 15.5, z: -9, rotationY: -1.1, size: 0.9, fitMode: 'longest' },
  { key: 'rov-5', modelUrl: LAUNCH_MODELS.nasaOpportunityRover, x: 2, z: 12, rotationY: 0.2, size: 0.88, fitMode: 'longest' },

  // Apollo command modules
  { key: 'apo-1', modelUrl: LAUNCH_MODELS.apolloCommandModule, x: -3.5, z: 7.2, rotationY: 0.35, size: 1.65 },
  { key: 'apo-2', modelUrl: LAUNCH_MODELS.apolloCommandModule, x: 5.2, z: 9.0, rotationY: -0.9, size: 1.65 },
  { key: 'apo-3', modelUrl: LAUNCH_MODELS.apolloCommandModule, x: -11, z: -7, rotationY: 1.5, size: 1.5 },
  { key: 'apo-4', modelUrl: LAUNCH_MODELS.apolloCommandModule, x: 12, z: -6.5, rotationY: -1.4, size: 1.5 },
  { key: 'apo-5', modelUrl: LAUNCH_MODELS.apolloCommandModule, x: -1, z: 19, rotationY: 0.6, size: 1.55 },
];

/** Photogrammetry stones — far perimeter only (clear of control room + aircraft exhibits). */
const ROCK_SIZE = 1.55;
const ROCK_CLUSTER_CENTERS: [number, number][] = [
  [-28, 20],
  [29, 21],
  [-30, -10],
  [31, -12],
  [-27, PAD_REL_Z - 6],
  [28, PAD_REL_Z - 5],
  [-32, 4],
  [33, 3],
  [-26, 26],
  [27, 27],
];
const ROCKS_PER_CLUSTER = 6;
const PARK_ROCK_SPOTS: { key: string; x: number; z: number; rotationY: number; size: number }[] =
  ROCK_CLUSTER_CENTERS.flatMap(([cx, cz], clusterIdx) =>
    Array.from({ length: ROCKS_PER_CLUSTER }, (_, i) => {
      const a = (i / ROCKS_PER_CLUSTER) * Math.PI * 2 + clusterIdx * 0.4;
      const r = 0.5 + (i % 3) * 0.38;
      return {
        key: `rock-${clusterIdx}-${i}`,
        x: cx + Math.cos(a) * r,
        z: cz + Math.sin(a) * r,
        rotationY: a * 1.3 + i * 0.7,
        size: ROCK_SIZE * (0.55 + (i % 5) * 0.12),
      };
    }),
  );

/** NASA / ISRO launch-complex terrain — sandy coastal dust + concrete + tarmac. */
function createLaunchTerrainTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  // Sriharikota / Cape Canaveral coastal sand-dust base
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
  // Fine grit
  for (let i = 0; i < 12000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 90 + Math.floor(Math.random() * 70);
    ctx.fillStyle = `rgba(${v}, ${v - 8}, ${v - 18}, ${0.15 + Math.random() * 0.25})`;
    ctx.fillRect(x, y, 1 + Math.random() * 1.5, 1 + Math.random() * 1.5);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(22, 22);
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;
  return map;
}

function createConcretePadTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  ctx.fillStyle = '#8b9098';
  ctx.fillRect(0, 0, size, size);
  // Concrete slab joints
  ctx.strokeStyle = 'rgba(55, 60, 68, 0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 8; i++) {
    const p = (i / 8) * size;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }
  for (let i = 0; i < 4000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 110 + Math.floor(Math.random() * 50);
    ctx.fillStyle = `rgba(${v}, ${v + 2}, ${v + 4}, 0.22)`;
    ctx.fillRect(x, y, 1.2, 1.2);
  }
  // Faded scorch / oil stains
  for (let i = 0; i < 18; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const g = ctx.createRadialGradient(x, y, 2, x, y, 18 + Math.random() * 40);
    g.addColorStop(0, 'rgba(40, 42, 46, 0.35)');
    g.addColorStop(1, 'rgba(40, 42, 46, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 50, 0, Math.PI * 2);
    ctx.fill();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(6, 6);
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;
  return map;
}

function createTarmacTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  ctx.fillStyle = '#3a3e45';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 45 + Math.floor(Math.random() * 35);
    ctx.fillStyle = `rgba(${v}, ${v}, ${v + 4}, 0.35)`;
    ctx.fillRect(x, y, 1 + Math.random(), 1 + Math.random());
  }
  // Centerline dashes
  ctx.fillStyle = 'rgba(220, 200, 80, 0.55)';
  for (let y = 20; y < size; y += 48) {
    ctx.fillRect(size * 0.48, y, size * 0.04, 22);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4, 10);
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;
  return map;
}

function createFacilityEdgeAlphaMap() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  const cx = size / 2;
  const g = ctx.createRadialGradient(cx, cx, cx * 0.52, cx, cx, cx);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.62, '#ffffff');
  g.addColorStop(0.85, '#a0a0a0');
  g.addColorStop(1, '#000000');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.needsUpdate = true;
  return map;
}

/**
 * Launch complex ground — dusty coastal terrain, concrete apron, asphalt corridor to pad.
 * Reads as NASA / ISRO range rather than a green park.
 */
function LaunchFacilityGround({ night }: { night: boolean }) {
  const terrainMap = useMemo(() => createLaunchTerrainTexture(), []);
  const concreteMap = useMemo(() => createConcretePadTexture(), []);
  const tarmacMap = useMemo(() => createTarmacTexture(), []);
  const edgeAlpha = useMemo(() => createFacilityEdgeAlphaMap(), []);

  useEffect(() => {
    return () => {
      terrainMap.dispose();
      concreteMap.dispose();
      tarmacMap.dispose();
      edgeAlpha.dispose();
    };
  }, [terrainMap, concreteMap, tarmacMap, edgeAlpha]);

  const dustTint = night ? '#5a5348' : '#c4b89a';
  const concreteTint = night ? '#4a5058' : '#b0b6be';
  const tarmacTint = night ? '#2a2e34' : '#5a606a';

  return (
    <group name="launch-facility-ground">
      {/* Wide coastal dust / scrub around the complex */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, PARK_FLOOR_Y - 0.08, -6]}
        scale={[48, 56, 1]}
        receiveShadow
      >
        <circleGeometry args={[1, 80]} />
        <meshStandardMaterial
          map={terrainMap}
          alphaMap={edgeAlpha}
          color={dustTint}
          roughness={0.96}
          metalness={0.02}
          transparent
          depthWrite={false}
        />
      </mesh>

      {/* Concrete apron under / around the control room */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, PARK_FLOOR_Y - 0.04, 3.5]}
        receiveShadow
      >
        <planeGeometry args={[36, 28]} />
        <meshStandardMaterial
          map={concreteMap}
          color={concreteTint}
          roughness={0.88}
          metalness={0.08}
        />
      </mesh>

      {/* Asphalt corridor from control room toward the distant launch pad */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, PARK_FLOOR_Y - 0.035, (4 + PAD_Z) * 0.5]}
        receiveShadow
      >
        <planeGeometry args={[9, Math.abs(4 - PAD_Z) + 4]} />
        <meshStandardMaterial
          map={tarmacMap}
          color={tarmacTint}
          roughness={0.92}
          metalness={0.04}
        />
      </mesh>

      {/* Flame trench / pad hardstand near the rocket */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, PARK_FLOOR_Y - 0.03, PAD_Z]}
        receiveShadow
      >
        <planeGeometry args={[16, 14]} />
        <meshStandardMaterial
          map={concreteMap}
          color={night ? '#3d4248' : '#8e949c'}
          roughness={0.9}
          metalness={0.1}
        />
      </mesh>

      {/* Hazard chevrons on pad approach */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-5.2, PARK_FLOOR_Y - 0.028, PAD_Z + 5]}>
        <planeGeometry args={[1.1, 8]} />
        <meshStandardMaterial color="#d4a017" roughness={0.7} metalness={0.05} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[5.2, PARK_FLOOR_Y - 0.028, PAD_Z + 5]}>
        <planeGeometry args={[1.1, 8]} />
        <meshStandardMaterial color="#d4a017" roughness={0.7} metalness={0.05} />
      </mesh>
    </group>
  );
}

function SceneErrorFallback({ message }: { message: string }) {
  return (
    <Html center>
      <div
        style={{
          maxWidth: 280,
          padding: 14,
          borderRadius: 12,
          background: 'rgba(127,29,29,0.9)',
          color: '#fecaca',
          fontSize: 12,
          fontWeight: 600,
          textAlign: 'center',
        }}
      >
        {message}
      </div>
    </Html>
  );
}

class SceneErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error) return this.props.fallback;
    return this.props.children;
  }
}

function CameraPresetRig({
  preset,
  placement,
}: {
  preset: CameraPresetId;
  placement: FacilityPlacement;
}) {
  const { camera } = useThree();
  useEffect(() => {
    const { roomX, roomY, roomZ, roomRotY, padZ, padY } = placement;
    // Local front of booth is +Z; after yaw, front is in world XZ.
    const frontX = Math.sin(roomRotY);
    const frontZ = Math.cos(roomRotY);
    const rightX = Math.cos(roomRotY);
    const rightZ = -Math.sin(roomRotY);
    const targets: Record<
      CameraPresetId,
      { position: [number, number, number]; target: [number, number, number] }
    > = {
      park: {
        position: [
          roomX + frontX * 4.2 + rightX * 1.4,
          roomY + 2.6,
          roomZ + frontZ * 4.2 + rightZ * 1.4,
        ],
        target: [roomX, roomY + 1.15, roomZ - 0.3],
      },
      room: {
        position: [
          roomX + frontX * 4.0,
          roomY + 2.0,
          roomZ + frontZ * 4.0,
        ],
        target: [roomX, roomY + 1.25, roomZ - 0.8],
      },
      /** Countdown control — wall 7‑segment + nearby clocks */
      desk: {
        position: [
          roomX - 1.15 + frontX * 0.15,
          roomY + 2.55,
          roomZ - 0.85,
        ],
        target: [roomX - 1.85, roomY + 2.45, roomZ - 2.55],
      },
      /** Same as desk — used by Launch Rocket during T‑minus */
      countdown: {
        position: [
          roomX - 1.15 + frontX * 0.15,
          roomY + 2.55,
          roomZ - 0.85,
        ],
        target: [roomX - 1.85, roomY + 2.45, roomZ - 2.55],
      },
      window: {
        position: [roomX + frontX * 0.9, roomY + 1.7, roomZ + frontZ * 0.9],
        target: [0, padY + 2.4, padZ],
      },
      pad: {
        position: [5.5, padY + 4.0, padZ + 9],
        target: [0, padY + 2.4, padZ],
      },
    };
    const p = targets[preset] ?? targets.park;
    camera.position.set(...p.position);
    camera.lookAt(...p.target);
  }, [camera, preset, placement]);
  return null;
}

/**
 * Soft fill lights for the spaceship control-room shell.
 */
function ControlRoomLights({ lighting }: { lighting: LightingMode }) {
  const night = lighting === 'launch';
  const shadowMap = getDiyShadowMapSize();
  return (
    <>
      <ambientLight intensity={night ? 0.45 : 0.75} />
      <directionalLight
        position={[8, 18, 10]}
        intensity={night ? 0.7 : 1.15}
        castShadow
        shadow-mapSize={[shadowMap, shadowMap]}
      />
      <pointLight position={[0, 3.2, 0]} intensity={1.2} color="#bae6fd" distance={18} />
      <pointLight position={[4.5, 2.4, -1]} intensity={0.85} color="#38bdf8" distance={10} />
      <pointLight position={[0, 2.2, -4]} intensity={night ? 1.15 : 0} color="#fb923c" distance={14} />
    </>
  );
}

function LaunchScene({
  countdown,
  ledOn,
  buzzerActive,
  padLift,
  padFiring,
  phase,
  lighting,
  cameraPreset,
  firstWaveReady: _firstWaveReady,
  decorEnabled,
  onSceneReady,
  onFirstWaveReady,
}: {
  countdown: number | null;
  ledOn: boolean;
  buzzerActive: boolean;
  padLift: number;
  padFiring: boolean;
  phase: LaunchPhase;
  lighting: LightingMode;
  cameraPreset: CameraPresetId;
  firstWaveReady: boolean;
  /** Start mounting observers / exhibits (after the loading cover). */
  decorEnabled: boolean;
  onSceneReady: () => void;
  onFirstWaveReady: () => void;
}) {
  const night = lighting === 'launch';
  const launch = phase === 'launch' || phase === 'complete';
  const counting = phase === 'counting';
  /** Match Class 6 night sky depth; day is clear coastal launch weather */
  const sky = night ? '#05070e' : '#87b8e0';

  const [placement, setPlacement] = useState<FacilityPlacement>(DEFAULT_FACILITY_PLACEMENT);
  const onPlacement = useCallback((next: FacilityPlacement) => {
    setPlacement(next);
  }, []);

  const { roomX, roomY, roomZ, roomRotY, padZ, padY } = placement;
  const frontX = Math.sin(roomRotY);
  const frontZ = Math.cos(roomRotY);
  const rightX = Math.cos(roomRotY);
  const rightZ = -Math.sin(roomRotY);

  const orbitTarget: [number, number, number] =
    cameraPreset === 'pad'
      ? [0, padY + 2.5, padZ]
      : cameraPreset === 'countdown' || cameraPreset === 'desk'
        ? [roomX - 1.85, roomY + 2.45, roomZ - 2.55]
        : cameraPreset === 'window'
          ? [roomX - frontX * 4, roomY + 1.5, roomZ - frontZ * 4]
          : cameraPreset === 'room'
            ? [roomX, roomY + 1.2, roomZ]
            : [roomX, roomY + 1.5, (roomZ + padZ) * 0.5];

  return (
    <>
      <color attach="background" args={[sky]} />
      <fog attach="fog" args={[sky, night ? 48 : 70, night ? 140 : 220]} />
      <LaunchActorsPreload />
      {/* Props, not args: changing args rebuilds the light on every Day/Night switch. */}
      <hemisphereLight
        color={night ? '#1e293b' : '#e8eef5'}
        groundColor={night ? '#0a1018' : '#8a8070'}
        intensity={night ? 0.35 : 0.95}
      />
      <ambientLight intensity={night ? 0.28 : 0.42} />
      <LaunchSkyCelestials lighting={lighting} />
      <LaunchFacilityGround night={night} />

      <SceneErrorBoundary
        fallback={<SceneErrorFallback message="Could not load launch complex. Refresh and try again." />}
      >
        <Suspense fallback={null}>
          <LaunchParkBase night={night} onPlacement={onPlacement} />
          <SceneReadySignal onReady={onSceneReady} />
        </Suspense>
      </SceneErrorBoundary>

      <CameraPresetRig preset={cameraPreset} placement={placement} />

      {/*
        Every light in the scene is mounted here, outside Suspense, so the
        light count is fixed from the first frame. Lights inside a boundary
        join when it resolves; after the loading cover that is a full-scene
        shader recompile.
      */}
      <group position={[roomX, roomY, roomZ]} rotation={[0, roomRotY, 0]}>
        <ControlRoomLights lighting={lighting} />
      </group>
      {GLOBE_SPOTS.map((spot) => (
        <EarthGlobeHologramLight
          key={spot.key}
          position={[roomX + spot.x, PARK_FLOOR_Y, roomZ + spot.z]}
          size={spot.size}
        />
      ))}

      <SceneErrorBoundary
        fallback={<SceneErrorFallback message="Could not load countdown props." />}
      >
        <Suspense fallback={null}>
          <group position={[roomX, roomY, roomZ]} rotation={[0, roomRotY, 0]}>
            {/* Technology room planted flush on the park ground */}
            <SpaceshipTechnologyRoomProp position={[0, 0, -0.4]} rotationY={0} size={24} />

            {/* Animated wall clock beside the shared countdown */}
            <AnalogClockProp
              position={[-2.35, 2.35, -2.65]}
              rotationY={0.2}
              size={0.45}
            />
            <WallSevenSegment
              position={[-1.85, 2.45, -2.55]}
              rotationY={0.1}
              size={0.42}
              active={counting || launch}
              countdown={countdown}
              launch={launch}
            />

            {/* Launch control simulation tools (desk) — same live countdown */}
            <ArduinoTrainerKit
              position={[-2.4, 0.72, -1.2]}
              countdown={countdown}
              ledOn={ledOn}
              buzzerActive={buzzerActive}
              launch={launch}
            />
          </group>

          {/* Launch tower + rocket share one pad group so the rocket stays in the bay */}
          <group position={[0, padY, padZ]}>
            <RocketStandProp position={[0, 0, 0]} size={7.2} />
            <AnimatedPadRocket
              position={[-0.55, 0.62, 0]}
              lift={padLift}
              firing={padFiring}
              playLaunchAnim={padFiring}
            />
            {/*
              Ground plume while still on / clearing the pad.

              Mounted unconditionally and switched with `active`. Mounting it at
              T-0 instead added six lights and eighteen materials to the scene in
              a single frame — light counts are part of every material's shader
              program cache key, so the whole scene recompiled right as the
              countdown hit zero. That was the pause before the rocket moved.
            */}
            <group position={[-0.55, 0.35, 0]}>
              <RocketExhaust
                active={padFiring && padLift < 1.2}
                intensity={1.1}
                scale={2.0}
                fireAmount={padLift < 0.12 ? 0.22 : Math.min(0.9, 0.25 + padLift * 0.45)}
                lightAmount={padLift < 0.12 ? 2.5 : 1.5}
              />
            </group>
          </group>
          <SceneReadySignal onReady={onFirstWaveReady} />
        </Suspense>
      </SceneErrorBoundary>

      {/*
        Observers and outdoor exhibits (~30 models) — not needed to dismiss the
        cover. They used to share one Suspense mounted at t=0: their downloads
        competed with the control room, and when the last landed every one of
        them cloned, compiled and uploaded in the same frozen frame. Now they
        wait for the cover to drop and mount one at a time, nearest first.
      */}
      <SceneErrorBoundary fallback={null}>
        <StaggeredMount
          enabled={decorEnabled}
          pieces={[
            // Launch-window observers — visible on Launch Window camera
            ...CONTROL_ROOM_OBSERVERS.map((o) => (
              <group key={o.key} position={[roomX, roomY, roomZ]} rotation={[0, roomRotY, 0]}>
                <ControlRoomObserverProp
                  modelUrl={o.modelUrl}
                  position={o.position}
                  rotationY={Math.PI}
                  height={o.height}
                />
              </group>
            )),
            <group key="cameraman" position={[0, padY, padZ]}>
              <RocketCameraman
                position={[-4.2, 0, 2.6]}
                rotationY={0.85}
                active={padFiring || counting}
              />
            </group>,
            ...GLOBE_SPOTS.map((spot) => (
              <EarthGlobeHologram
                key={spot.key}
                position={[roomX + spot.x, PARK_FLOOR_Y, roomZ + spot.z]}
                size={spot.size}
              />
            )),
            <AnimatedRocketStom
              key="stom-near"
              position={[roomX + 6.5, PARK_FLOOR_Y, roomZ + 4.5]}
              rotationY={Math.PI / 2}
              height={2.15}
            />,
            <U2DragonLadyProp
              key="u2-near"
              position={[roomX - 7.5, PARK_FLOOR_Y, roomZ + 5.5]}
              rotationY={0.65}
              size={5.2}
            />,
            // Bio-man robot — far left of the launch station (not on the pad)
            <BioManRobot
              key="bio-man"
              position={[roomX - 11.5, PARK_FLOOR_Y, roomZ + 1.5]}
              rotationY={Math.PI / 2}
              height={1.75}
            />,
            <AnimatedRocketStom
              key="stom-far"
              position={[roomX - 15.5, PARK_FLOOR_Y, roomZ + 8]}
              rotationY={-0.4}
              height={2.0}
            />,
            <U2DragonLadyProp
              key="u2-far"
              position={[roomX + 15, PARK_FLOOR_Y, roomZ + 12]}
              rotationY={-1.1}
              size={4.6}
            />,
            ...PARK_OUTDOOR_EXHIBITS.map((item) => (
              <OutdoorExhibitProp
                key={item.key}
                modelUrl={item.modelUrl}
                position={[roomX + item.x, PARK_FLOOR_Y, roomZ + item.z]}
                rotationY={item.rotationY}
                size={item.size}
                fitMode={item.fitMode}
              />
            )),
            // Photogrammetry stones — same GLB as smart rainwater harvest
            <>
              {PARK_ROCK_SPOTS.map((spot) => (
                <OutdoorExhibitProp
                  key={spot.key}
                  modelUrl={LAUNCH_MODELS.rock}
                  position={[roomX + spot.x, PARK_FLOOR_Y, roomZ + spot.z]}
                  rotationY={spot.rotationY}
                  size={spot.size}
                  fitMode="longest"
                />
              ))}
            </>,
          ]}
        />
      </SceneErrorBoundary>

      {/* Local fill only — remote drei HDR presets fail CORS on production */}
      <hemisphereLight
        color={night ? '#93c5fd' : '#e2e8f0'}
        groundColor={night ? '#020617' : '#334155'}
        intensity={night ? 0.35 : 0.7}
      />
      <OrbitControls
        makeDefault
        minPolarAngle={0.1}
        maxPolarAngle={Math.PI / 2.02}
        minDistance={1.8}
        maxDistance={48}
        target={orbitTarget}
        enableDamping
        dampingFactor={0.06}
      />
    </>
  );
}

export interface LaunchControlSceneProps {
  countdown: number | null;
  ledOn: boolean;
  buzzerActive: boolean;
  servoAngle: number;
  padLift: number;
  padFiring: boolean;
  phase: LaunchPhase;
  lighting: LightingMode;
  cameraPreset: CameraPresetId;
}

export function LaunchControlCanvas(props: LaunchControlSceneProps) {
  const night = props.lighting === 'launch';
  const sky = night ? '#020617' : '#a8c4d8';
  const { roomX, roomY, roomZ, roomRotY } = DEFAULT_FACILITY_PLACEMENT;
  const frontX = Math.sin(roomRotY);
  const frontZ = Math.cos(roomRotY);
  const rightX = Math.cos(roomRotY);
  const rightZ = -Math.sin(roomRotY);
  const { firstWaveReady, markSceneReady, markFirstWaveReady, coverVisible } =
    useSimulationSceneGate();

  useSimulationAssetWaves(
    warmupLaunchSimulationAssets,
    preloadLaunchRestAssets,
    firstWaveReady,
    releaseLaunchRestAssets,
  );

  return (
    <div className="relative h-full w-full min-h-[280px] overflow-hidden">
      <DiyModelsLoadingCover visible={coverVisible} />
      <ClientCanvas
        className="h-full w-full"
        shadows
        dpr={[1, 1.75]}
        camera={{
          position: [
            roomX + frontX * 4.0 + rightX * 0.15,
            roomY + 2.0,
            roomZ + frontZ * 4.0 + rightZ * 0.15,
          ],
          fov: 42,
          near: 0.1,
          far: 200,
        }}
        style={{ background: sky }}
        gl={{
          antialias: true,
          alpha: false,
          toneMappingExposure: night ? 0.95 : 1.2,
          powerPreference: 'high-performance',
        }}
        onCreated={({ scene, gl, camera }) => {
          const skyColor = new THREE.Color(sky);
          scene.background = skyColor;
          scene.fog = null;
          camera.lookAt(roomX, roomY + 1.25, roomZ - frontZ * 0.8);
          gl.setClearColor(skyColor, 1);
        }}
      >
        <LaunchScene
          {...props}
          firstWaveReady={firstWaveReady}
          // Behind the cover, each mounted piece would extend the compile hold.
          decorEnabled={!coverVisible}
          onSceneReady={markSceneReady}
          onFirstWaveReady={markFirstWaveReady}
        />
    </ClientCanvas>
    </div>
  );
}
