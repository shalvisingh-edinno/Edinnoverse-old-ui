'use client';

import { Suspense, useEffect, useMemo } from 'react';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { resolveModelUrl, useDiyGltf } from '@/features/diy/shared/models';
import {
  ENV_MODELS,
  fitGltfClone,
} from '@/features/diy/shared/simulation/environment/gltfFit';
import { WasteSegActors, type WasteSegActorsProps } from './WasteSegActors';
import { WASTE_SEG_MODELS } from './wasteSegAssets';

const FLOOR_Y = 0;
const ROAD_LENGTH = 70;
/** Narrower street so the waste corner reads larger in frame. */
const ROAD_WIDTH = 7.2;

/** Lightweight shared buildings (already in common env — much smaller than dustbin apartments). */
const SOCIETY_BUILDINGS = [
  {
    url: ENV_MODELS.building06,
    targetLongest: 12,
    position: [-14, FLOOR_Y, 1] as [number, number, number],
    rotationY: Math.PI / 2,
  },
  {
    url: ENV_MODELS.abandonedBuilding,
    targetLongest: 11,
    position: [13, FLOOR_Y, 1] as [number, number, number],
    rotationY: Math.PI,
  },
  {
    url: ENV_MODELS.abandonedBuilding,
    targetLongest: 10.5,
    position: [-14, FLOOR_Y, 10] as [number, number, number],
    rotationY: Math.PI / 2,
  },
  {
    url: ENV_MODELS.building06,
    targetLongest: 11.5,
    position: [13, FLOOR_Y, 10] as [number, number, number],
    rotationY: -Math.PI / 2,
  },
  {
    url: ENV_MODELS.abandonedBuilding,
    targetLongest: 10,
    position: [-14, FLOOR_Y, -8] as [number, number, number],
    rotationY: 0,
  },
  {
    url: ENV_MODELS.building06,
    targetLongest: 11,
    position: [13, FLOOR_Y, -8] as [number, number, number],
    rotationY: -Math.PI / 2,
  },
] as const;

function useGroundedModel(url: string, targetHeight: number) {
  const { scene } = useDiyGltf(resolveModelUrl(url));
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const height = Math.max(size.y, 0.001);
    clone.scale.setScalar(targetHeight / height);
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

function LightBuilding({
  url,
  targetLongest,
  position,
  rotationY = 0,
}: {
  url: string;
  targetLongest: number;
  position: [number, number, number];
  rotationY?: number;
}) {
  const { scene } = useDiyGltf(resolveModelUrl(url));
  const building = useMemo(
    () =>
      fitGltfClone(scene, targetLongest, {
        castShadow: true,
        receiveShadow: true,
      }),
    [scene, targetLongest],
  );
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={building} />
    </group>
  );
}

function StreetLamp({
  position,
  on,
  rotationY = 0,
}: {
  position: [number, number, number];
  on: boolean;
  rotationY?: number;
}) {
  const lamp = useGroundedModel(ENV_MODELS.lightPole, 3.8);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={lamp} />
      {on ? (
        <spotLight
          position={[0.35, 3.5, 0]}
          angle={0.55}
          penumbra={0.5}
          intensity={1.6}
          distance={14}
          color="#fef9c3"
          castShadow
        />
      ) : null}
    </group>
  );
}

function GroundPlant({
  position,
  modelUrl,
  targetHeight,
  rotationY = 0,
}: {
  position: [number, number, number];
  modelUrl: string;
  targetHeight: number;
  rotationY?: number;
}) {
  const plant = useGroundedModel(modelUrl, targetHeight);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={plant} />
    </group>
  );
}

/** Society trees — fill the grass and frame the waste dustbin corner. */
function CourtyardTrees() {
  return (
    <group>
      {/* Near the dustbin / segregator — soft shade beside the waste pad */}
      <GroundPlant
        position={[6.55, 0, -5.35]}
        modelUrl={ENV_MODELS.palmTree}
        targetHeight={3.8}
        rotationY={0.4}
      />
      <GroundPlant
        position={[7.1, 0, -7.85]}
        modelUrl={ENV_MODELS.realTreeDetail}
        targetHeight={3.2}
        rotationY={-0.6}
      />
      <GroundPlant
        position={[2.15, 0, -4.55]}
        modelUrl={ENV_MODELS.realTreeDetail}
        targetHeight={2.85}
        rotationY={1.1}
      />

      {/* Outer grass — same mix as other society sims */}
      <GroundPlant
        position={[-15, 0, 14]}
        modelUrl={ENV_MODELS.palmTree}
        targetHeight={4.5}
      />
      <GroundPlant
        position={[14.2, 0, 17]}
        modelUrl={ENV_MODELS.palmTree}
        targetHeight={3.6}
      />
      <GroundPlant
        position={[-14, 0, -14]}
        modelUrl={ENV_MODELS.realTreeDetail}
        targetHeight={2.9}
      />
      <GroundPlant
        position={[-11, 0, 18]}
        modelUrl={ENV_MODELS.realTreeDetail}
        targetHeight={3.4}
      />
      <GroundPlant
        position={[-16, 0, 10]}
        modelUrl={ENV_MODELS.realTreeDetail}
        targetHeight={3.1}
      />
      <GroundPlant
        position={[15.5, 0, -12]}
        modelUrl={ENV_MODELS.palmTree}
        targetHeight={4.0}
        rotationY={Math.PI / 3}
      />
      <GroundPlant
        position={[12.5, 0, 8]}
        modelUrl={ENV_MODELS.realTreeDetail}
        targetHeight={3.3}
      />
    </group>
  );
}

function AsphaltRoad() {
  const { scene } = useDiyGltf(resolveModelUrl(WASTE_SEG_MODELS.road));
  const segments = useMemo(() => {
    const proto = scene.clone(true);
    proto.position.set(0, 0, 0);
    proto.rotation.set(0, 0, 0);
    proto.scale.set(1, 1, 1);
    proto.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(proto);
    const size = box.getSize(new THREE.Vector3());
    const sx = ROAD_WIDTH / size.x;
    const sy = 0.04 / size.y;
    const segLen = size.z * sx;
    const count = Math.max(1, Math.ceil(ROAD_LENGTH / segLen));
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
          mesh.castShadow = true;
          mesh.receiveShadow = true;
        }
      });
      pieces.push(clone);
    }
    return pieces;
  }, [scene]);

  return (
    <group position={[-2, FLOOR_Y, 0]}>
      {segments.map((seg, i) => (
        <primitive key={i} object={seg} />
      ))}
    </group>
  );
}

/** Procedural grass — same mottled turf used in tank / visitor-counter sims. */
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
    ctx.fillStyle =
      tone < 0.35
        ? 'rgba(62, 110, 48, 0.55)'
        : tone < 0.7
          ? 'rgba(40, 72, 34, 0.5)'
          : tone < 0.88
            ? 'rgba(88, 120, 52, 0.35)'
            : 'rgba(70, 92, 40, 0.4)';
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
      bright < 0.5
        ? 'rgba(70, 120, 55, 0.35)'
        : bright < 0.85
          ? 'rgba(30, 55, 28, 0.4)'
          : 'rgba(110, 145, 70, 0.28)';
    ctx.lineWidth = 0.8 + Math.random() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(ang) * len, y - Math.cos(ang) * len);
    ctx.stroke();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(28, 28);
  map.anisotropy = 8;
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;
  return map;
}

/** Lotus Residency courtyard — light shared buildings + waste corner. */
function OpenResidencyCourtyard({ night }: { night: boolean }) {
  const grassMap = useMemo(() => createGrassAlbedoTexture(), []);
  useEffect(() => () => grassMap.dispose(), [grassMap]);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y - 0.03, 0]} receiveShadow>
        <planeGeometry args={[90, 90]} />
        <meshStandardMaterial
          map={grassMap}
          color={night ? '#7a9a6a' : '#ffffff'}
          roughness={0.95}
          metalness={0.02}
        />
      </mesh>
      <AsphaltRoad />
      {/* Concrete waste corner pad — machine + wet/dry bins */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[4.2, FLOOR_Y + 0.005, -6.6]} receiveShadow>
        <planeGeometry args={[5.4, 5.2]} />
        <meshStandardMaterial color="#78716c" roughness={0.9} />
      </mesh>
      {SOCIETY_BUILDINGS.slice(0, 2).map((b, i) => (
        <LightBuilding
          key={`main-${i}`}
          url={b.url}
          targetLongest={b.targetLongest}
          position={b.position}
          rotationY={b.rotationY}
        />
      ))}
      {/* Pushed well clear of the truck/worker clearance corner so it never clutters that shot. */}
      <group position={[8.6, 0, -1.6]}>
        <mesh position={[0, 1.5, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.06, 3, 8]} />
          <meshStandardMaterial color="#44403c" />
        </mesh>
        <mesh position={[0, 2.85, 0]}>
          <boxGeometry args={[2.4, 0.55, 0.06]} />
          <meshStandardMaterial color="#fef3c7" emissive="#fbbf24" emissiveIntensity={0.2} />
        </mesh>
        <Text position={[0, 2.9, 0.05]} fontSize={0.1} color="#92400e" anchorX="center" maxWidth={2.2}>
          WET / DRY SEGREGATION
        </Text>
        <Text position={[0, 2.7, 0.05]} fontSize={0.065} color="#78716c" anchorX="center">
          LOTUS RESIDENCY
        </Text>
      </group>
    </group>
  );
}

function CourtyardDecor({ night }: { night: boolean }) {
  return (
    <>
      {SOCIETY_BUILDINGS.slice(2).map((b, i) => (
        <LightBuilding
          key={`decor-${i}`}
          url={b.url}
          targetLongest={b.targetLongest}
          position={b.position}
          rotationY={b.rotationY}
        />
      ))}
      <CourtyardTrees />
      <StreetLamp position={[-10.5, 0, 14]} on={night} />
      <StreetLamp position={[-10.5, 0, -12]} on={night} />
      <StreetLamp position={[9.5, 0, 14]} on={night} rotationY={Math.PI} />
      <StreetLamp position={[9.5, 0, -12]} on={night} rotationY={Math.PI} />
    </>
  );
}

export function WasteSegEnvironment(
  props: WasteSegActorsProps & { night?: boolean; showBackdrop?: boolean },
) {
  const { night = false, showBackdrop = true, ...actorProps } = props;
  return (
    <group>
      <OpenResidencyCourtyard night={night} />
      {showBackdrop ? (
        <Suspense fallback={null}>
          <CourtyardDecor night={night} />
        </Suspense>
      ) : null}
      <WasteSegActors {...actorProps} showNeighbors={showBackdrop} />
    </group>
  );
}
