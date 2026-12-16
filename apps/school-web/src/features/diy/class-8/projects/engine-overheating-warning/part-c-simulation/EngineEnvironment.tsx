'use client';

import { Suspense, useEffect, useMemo } from 'react';

import * as THREE from 'three';
import {
  ENV_MODELS,
  RoadsideScenery,
  fitGltfClone,
} from '@/features/diy/shared/simulation/environment';
import { EngineActors, type EngineActorsProps } from './EngineActors';
import { EngineRoadsidePeople } from './EngineRoadsidePeople';
import {
  HIGHWAY_BUILDINGS,
  HIGHWAY_LIGHT_POLES,
  HIGHWAY_OLD_BUILDINGS,
  HIGHWAY_TREES,
} from './engineRuntime';
import { useDiyGltf } from '@/features/diy/shared/models';
import { LampLightPool, type LampSlot } from '@/features/diy/shared/simulation/LampLightPool';

const POLE_HEIGHT = 4.2;

function SoilGround({ night }: { night: boolean }) {
  const texture = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#6b5a45';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = `rgba(${90 + Math.random() * 50},${70 + Math.random() * 40},${40 + Math.random() * 30},${0.15 + Math.random() * 0.35})`;
      ctx.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(18, 28);
    return tex;
  }, []);

  const color = night ? '#a89880' : '#c4b89a';

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -80]} receiveShadow>
        <circleGeometry args={[120, 64]} />
        <meshStandardMaterial map={texture} color={color} roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, -80]}>
        <ringGeometry args={[95, 120, 64]} />
        <meshBasicMaterial color="#5a4a38" transparent opacity={0.35} depthWrite={false} />
      </mesh>
    </group>
  );
}

function LightPole({
  spot,
  lit,
}: {
  spot: (typeof HIGHWAY_LIGHT_POLES)[number];
  lit: boolean;
}) {
  const { scene } = useDiyGltf(ENV_MODELS.lightPole);
  const { model, emissives } = useMemo(() => {
    const clone = fitGltfClone(scene, POLE_HEIGHT, {
      castShadow: false,
      receiveShadow: false,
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

  return (
    <group position={[spot.x, spot.y, spot.z]} rotation={[0, spot.yaw, 0]}>
      <primitive object={model} />
    </group>
  );
}

/** Lamp heads, in world space — the lights themselves are pooled below. */
const HIGHWAY_LAMP_SLOTS: LampSlot[] = HIGHWAY_LIGHT_POLES.map((spot) => ({
  position: [spot.x, spot.y + POLE_HEIGHT * 0.88, spot.z],
}));

function HighwayPoles({ night }: { night: boolean }) {
  return (
    <group>
      {HIGHWAY_LIGHT_POLES.map((spot, i) => (
        <LightPole key={i} spot={spot} lit={night} />
      ))}
    </group>
  );
}

export type EngineEnvironmentProps = EngineActorsProps & {
  night?: boolean;
};

export function EngineEnvironment({ night = false, ...props }: EngineEnvironmentProps) {
  return (
    <>
      <SoilGround night={night} />
      {/* Outside Suspense so the lights exist from the first frame. 18 poles ×
          (spot + point) was 36 lights in every shader; see LampLightPool. */}
      <LampLightPool
        slots={HIGHWAY_LAMP_SLOTS}
        lit={night}
        poolSize={4}
        spot={{ intensity: 14, color: '#ffecb3', distance: 26, decay: 1.6, angle: 0.85, penumbra: 0.55 }}
        point={{ intensity: 4.8, color: '#ffe082', distance: 20, decay: 1.7, offset: [0, -0.35, 0] }}
      />
      <Suspense fallback={null}>
        <HighwayPoles night={night} />
        <RoadsideScenery
          trees={HIGHWAY_TREES}
          buildings={HIGHWAY_BUILDINGS}
          oldBuildings={HIGHWAY_OLD_BUILDINGS}
          buildingShadows
        />
        <EngineRoadsidePeople />
      </Suspense>
      <EngineActors {...props} />
    </>
  );
}
