'use client';

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';

import * as THREE from 'three';
import {
  BrightNightStars,
  ENV_MODELS,
  fitGltfClone,
} from '@/features/diy/shared/simulation/environment';
import { LAUNCH_MODELS } from './launchModels';
import { useLaunchGltf } from './useLaunchGltf';
import type { LightingMode } from './launchCountdownTypes';
import { useDiyGltf } from '@/features/diy/shared/models';
import { getDiyShadowMapSize } from '@/features/diy/shared/simulation/devicePerformanceTier';

const SUN_URL = ENV_MODELS.sun;
const MOON_URL = ENV_MODELS.moon;
/** Logical path — the loader resolves it to the optimized / CDN URL at request time. */
const GALAXY_PATH = LAUNCH_MODELS.blackHoleGalaxy;

type SkyAnchor = {
  position: [number, number, number];
  target: [number, number, number];
};

/** Launch pad overview — sun / moon / galaxy placement anchor. */
const LAUNCH_SKY_ANCHOR: SkyAnchor = {
  position: [14, 16, 36],
  target: [0, 3, -12],
};

/** Parking garage front overview — matches `CAMERA_PRESETS.parking_wide`. */
const PARKING_SKY_ANCHOR: SkyAnchor = {
  position: [0, 9, 44],
  target: [0, 2, 5],
};

export type SkyLayout = 'launch' | 'parking';

const SKY_LAYOUTS: Record<
  SkyLayout,
  {
    anchor: SkyAnchor;
    moon: { distance: number; height: number; side: number };
    galaxy: { distance: number; height: number; side: number; size: number };
  }
> = {
  launch: {
    anchor: LAUNCH_SKY_ANCHOR,
    moon: { distance: 54, height: 26, side: -6 },
    galaxy: { distance: 78, height: 36, side: 0, size: 42 },
  },
  parking: {
    anchor: PARKING_SKY_ANCHOR,
    moon: { distance: 58, height: 32, side: -14 },
    galaxy: { distance: 98, height: 48, side: 8, size: 68 },
  },
};

function computeSkyCelestialPosition(
  anchor: SkyAnchor,
  opts?: { distance?: number; height?: number; side?: number },
): [number, number, number] {
  const cam = new THREE.Vector3(...anchor.position);
  const target = new THREE.Vector3(...anchor.target);
  const view = target.clone().sub(cam).normalize();
  const right = new THREE.Vector3().crossVectors(view, new THREE.Vector3(0, 1, 0)).normalize();
  const pos = target
    .clone()
    .addScaledVector(view, opts?.distance ?? 52)
    .add(new THREE.Vector3(0, opts?.height ?? 24, 0))
    .addScaledVector(right, opts?.side ?? 2);
  return [pos.x, pos.y, pos.z];
}

/** Circular alpha mask — hides the square GLB corners so the nebula fades into the sky. */
function createGalaxyRadialAlpha(size = 512): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const cx = size / 2;
  const cy = size / 2;
  const gradient = ctx.createRadialGradient(cx, cy, size * 0.04, cx, cy, size * 0.5);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.45, 'rgba(255,255,255,0.9)');
  gradient.addColorStop(0.72, 'rgba(255,255,255,0.35)');
  gradient.addColorStop(0.88, 'rgba(255,255,255,0.08)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

const SKY_SUN_POS = computeSkyCelestialPosition(LAUNCH_SKY_ANCHOR, { distance: 105, height: 48, side: 8 });
/** Distant sky disc — a bit larger than tiny, still far from the pad */
const SKY_SUN_DIAMETER = 2.45;
const SKY_MOON_SIZE = 2.8;

/** Class 6 SkySun — common `sun_with_2k_textures.glb` as an unlit sky disc. */
function SkySun({ visible }: { visible: boolean }) {
  // Match Class 6 temperature-monitor: plain useGLTF (common ENV assets, not meshopt).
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
        if (!mat) return new THREE.MeshBasicMaterial({ color: '#ffcc33', toneMapped: false, fog: false });
        const std = mat as THREE.MeshStandardMaterial;
        if (std.map) std.map.colorSpace = THREE.SRGBColorSpace;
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
      new THREE.SphereGeometry(SKY_SUN_DIAMETER * 0.62, 24, 24),
      new THREE.MeshBasicMaterial({
        color: '#fff176',
        transparent: true,
        opacity: 0.25,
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
    </group>
  );
}

/** Same moon treatment as Class 6 motion-detection / headlights. */
function NightMoon({ position, visible }: { position: [number, number, number]; visible: boolean }) {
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
    <group position={position}>
      <primitive object={moon} visible={visible} />
    </group>
  );
}

/** Distant black-hole / galaxy backdrop for night sky. */
function NightGalaxy({
  animate = true,
  position,
  size,
  faceCamera,
  softEdges = false,
  visible = true,
}: {
  visible?: boolean;
  animate?: boolean;
  position: [number, number, number];
  size: number;
  /** When set, the disc faces the overview camera instead of a fixed tilt. */
  faceCamera?: [number, number, number];
  /** Radial fade + additive blend — removes visible square GLB corners. */
  softEdges?: boolean;
}) {
  const { scene } = useLaunchGltf(GALAXY_PATH);
  const spinRef = useRef<THREE.Group>(null);
  const orientRef = useRef<THREE.Group>(null);

  const radialAlpha = useMemo(() => (softEdges ? createGalaxyRadialAlpha() : null), [softEdges]);

  useEffect(() => () => radialAlpha?.dispose(), [radialAlpha]);

  const galaxy = useMemo(() => {
    const root = fitGltfClone(scene, size, {
      groundY: false,
      castShadow: false,
      receiveShadow: false,
    });
    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.frustumCulled = false;
      mesh.renderOrder = 990;
      const oldList = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const next = oldList.map((mat) => {
        const old = mat as THREE.MeshStandardMaterial | THREE.MeshBasicMaterial | null;
        const map = old && 'map' in old ? old.map : null;
        if (map) map.colorSpace = THREE.SRGBColorSpace;
        return new THREE.MeshBasicMaterial({
          color: softEdges ? '#b8cce8' : '#dbeafe',
          map,
          alphaMap: radialAlpha ?? undefined,
          fog: false,
          toneMapped: false,
          transparent: true,
          opacity: softEdges ? 1 : 0.92,
          depthWrite: false,
          side: THREE.FrontSide,
          blending: softEdges ? THREE.AdditiveBlending : THREE.NormalBlending,
        });
      });
      mesh.material = Array.isArray(mesh.material) ? next : next[0]!;
    });
    return root;
  }, [scene, size, radialAlpha, softEdges]);

  useFrame((_, dt) => {
    if (!visible || !animate || !spinRef.current) return;
    spinRef.current.rotation.z += dt * 0.035;
    spinRef.current.rotation.y += dt * 0.012;
  });

  useFrame(() => {
    if (!visible || !faceCamera || !orientRef.current) return;
    orientRef.current.lookAt(faceCamera[0], faceCamera[1], faceCamera[2]);
  });

  return (
    <group position={position} renderOrder={990} visible={visible}>
      <group ref={spinRef} rotation={faceCamera ? [0, 0, 0] : [0.35, 0.4, 0.15]}>
        <group ref={orientRef}>
          <primitive object={galaxy} />
        </group>
      </group>
    </group>
  );
}

/**
 * Day: Class 6 sun disc + warm key light.
 * Night: stars, moon, black-hole galaxy.
 */
export function LaunchSkyCelestials({
  lighting,
  animateGalaxy = true,
  skyLayout = 'launch',
}: {
  lighting: LightingMode;
  /** When false the galaxy backdrop stays fixed (e.g. parking sim). */
  animateGalaxy?: boolean;
  /** Camera anchor for moon / galaxy placement. */
  skyLayout?: SkyLayout;
}) {
  const night = lighting === 'launch';
  const layout = SKY_LAYOUTS[skyLayout];
  const moonPos = computeSkyCelestialPosition(layout.anchor, layout.moon);
  const galaxyPos = computeSkyCelestialPosition(layout.anchor, layout.galaxy);
  const softGalaxy = skyLayout === 'parking';
  const shadowMap = getDiyShadowMapSize();

  return (
    <>
      {/*
        Both celestial lights stay mounted, and only their intensity changes.

        Swapping them would move numDirLights/numDirLightShadows, and those are
        part of every material's shader program cache key — so the first Day↔Night
        toggle recompiled every shader in the scene and froze the tab for seconds.
        castShadow must also stay fixed on the sun for the same reason; the moon
        never casts, in either state.
      */}
      <directionalLight
        position={SKY_SUN_POS}
        intensity={night ? 0 : 1.35}
        color="#fff4e0"
        castShadow
        shadow-mapSize={[shadowMap, shadowMap]}
        shadow-camera-far={120}
        shadow-camera-left={-40}
        shadow-camera-right={40}
        shadow-camera-top={40}
        shadow-camera-bottom={-40}
      />
      <directionalLight
        position={moonPos}
        intensity={night ? 0.28 : 0}
        color="#c7d2fe"
        castShadow={false}
      />
      {/* Sun / moon glow lights live here, not inside the model components:
          those sit in Suspense, so a model resolving after the loading cover
          would add its light late and recompile every shader in the scene. */}
      <pointLight
        position={SKY_SUN_POS}
        color="#fff8e1"
        intensity={night ? 0 : 2.8}
        distance={120}
        decay={1.2}
      />
      <pointLight
        position={moonPos}
        color="#e8eeff"
        intensity={night ? 1.5 : 0}
        distance={160}
        decay={1.15}
      />

      {/* Separate Suspense so night assets never block the day sun. All stay
          mounted and toggle `visible`. */}
      <Suspense fallback={null}>
        <SkySun visible={!night} />
      </Suspense>
      <Suspense fallback={null}>
        <NightMoon position={moonPos} visible={night} />
      </Suspense>
      <Suspense fallback={null}>
        <NightGalaxy
          visible={night}
          animate={animateGalaxy}
          position={galaxyPos}
          size={layout.galaxy.size}
          faceCamera={softGalaxy ? layout.anchor.position : undefined}
          softEdges={softGalaxy}
        />
      </Suspense>
      <BrightNightStars count={4500} visible={night} />
    </>
  );
}

