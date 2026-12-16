'use client';

import { Suspense, useEffect, useMemo, useRef } from 'react';

import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ENV_MODELS, fitGltfClone } from '@/features/diy/shared/simulation/environment';
import { RainParticles } from '@/features/diy/shared/virtual-deployment-arena/three/ParticleEffects';
import { useRainAudio } from '@/features/diy/class-8/projects/flood-level-monitoring/part-c-simulation/useOceanWaveAudio';
import { TANK_MODELS } from './tankAssets';
import { TankRoofCircuit } from './TankRoofCircuit';
import { TankWavyCap } from './TankWavyCap';
import {
  BRICK_HOUSE,
  DUSTBIN_ORIGIN,
  ROAD_GROUP_X,
  ROAD_LENGTH,
  ROAD_WIDTH,
  ROOF_TANK,
  STREET_APARTMENTS,
  STREET_BRICK_HOUSES,
  STREET_HOUSES,
  STREET_LIGHT_POLES,
  STREET_SHOPS,
  STREET_STONES,
  STREET_STONE_URL,
  STREET_TREES,
  distanceToTankFill,
} from './tankRuntime';
import { useDiyGltf } from '@/features/diy/shared/models';
import { LampLightPool, type LampSlot } from '@/features/diy/shared/simulation/LampLightPool';
import { SceneReadySignal } from '@/features/diy/shared/simulation/useSimulationSceneGate';

const FLOOR_Y = 0;
const ROAD_URL = '/models/automatic-dustbin/road_straight.glb';
const TREE_SINGLE = '/models/common/environment/tree.glb';
const POLE_HEIGHT = 4.0;

/**
 * brick-house / water-tank ship metallicFactor=1 → black without env map.
 */
function fixDarkMetallicMaterials(root: THREE.Object3D) {
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.frustumCulled = false;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const raw of mats) {
      const m = raw as THREE.MeshStandardMaterial;
      if (!m || !('color' in m)) continue;
      if (m.map) {
        m.map.colorSpace = THREE.SRGBColorSpace;
        m.map.anisotropy = 8;
        m.map.needsUpdate = true;
      }
      if (typeof m.metalness === 'number' && m.metalness > 0.25) m.metalness = 0.08;
      if (typeof m.roughness === 'number') {
        m.roughness = Math.min(0.92, Math.max(0.55, m.roughness));
      }
      m.envMapIntensity = 0.35;
      m.needsUpdate = true;
    }
  });
}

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

function useApartmentModel(url: string, targetHeight: number, maxFootprint: number) {
  const { scene } = useDiyGltf(url);
  return useMemo(() => {
    const clone = scene.clone(true);
    clone.scale.setScalar(1);
    clone.position.set(0, 0, 0);
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const height = Math.max(size.y, 0.001);
    const footprint = Math.max(size.x, size.z, 0.001);
    const scale = Math.min(targetHeight / height, maxFootprint / footprint);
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
      const n = (mesh.name || '').toLowerCase();
      if (
        /water|sky|dome|circle|pool|ocean|fountain/i.test(n) ||
        /water|sky|dome/i.test(String((mesh.material as THREE.Material)?.name || ''))
      ) {
        mesh.visible = false;
        return;
      }
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    });
    return clone;
  }, [scene, url, targetHeight, maxFootprint]);
}

function ApartmentBackdrop({
  position,
  rotationY,
  modelUrl,
  targetHeight,
  maxFootprint,
}: (typeof STREET_APARTMENTS)[number]) {
  const building = useApartmentModel(modelUrl, targetHeight, maxFootprint);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={building} />
    </group>
  );
}

/** Height-fit — same mall / dagashiya fitting as hospital + color-sort. */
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

function StreetShop({
  url,
  targetHeight,
  maxLongest,
  position,
  rotationY,
}: Omit<(typeof STREET_SHOPS)[number], 'key'>) {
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

/** Shared GLB clones — one fit per asset, many instances (faster than per-spot hooks). */
function StreetTreeField() {
  const single = useGroundedModel(TREE_SINGLE, 2.1);
  const instances = useMemo(
    () =>
      STREET_TREES.map((tree) => ({
        position: tree.position,
        scale: tree.scale,
        object: single.clone(true),
      })),
    [single],
  );
  return (
    <>
      {instances.map((tree, i) => (
        <group key={`tree-${i}`} position={tree.position} scale={tree.scale}>
          <primitive object={tree.object} />
        </group>
      ))}
    </>
  );
}

function StreetStoneField() {
  const rock = useGroundedModel(STREET_STONE_URL, 1);
  const instances = useMemo(
    () =>
      STREET_STONES.map((stone) => ({
        ...stone,
        object: rock.clone(true),
      })),
    [rock],
  );
  return (
    <>
      {instances.map((stone, i) => (
        <group
          key={`stone-${i}`}
          position={stone.position}
          rotation={[0, stone.rotationY, 0]}
          scale={stone.size}
        >
          <primitive object={stone.object} />
        </group>
      ))}
    </>
  );
}

/** Shops / trees / stones — deferred after first paint for faster cover drop. */
export function TankStreetDecor() {
  return (
    <Suspense fallback={null}>
      {STREET_SHOPS.map(({ key, ...shop }) => (
        <StreetShop key={key} {...shop} />
      ))}
      <StreetStoneField />
      <StreetTreeField />
    </Suspense>
  );
}

/** Same light-pole GLB as flood / engine / color-sort sims. */
function LightPole({
  spot,
  lit,
}: {
  spot: (typeof STREET_LIGHT_POLES)[number];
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

/** Lamp heads, in world space — the lights themselves are pooled (LampLightPool). */
const STREET_LAMP_SLOTS: LampSlot[] = STREET_LIGHT_POLES.map((spot) => ({
  position: [spot.x, spot.y + POLE_HEIGHT * 0.88, spot.z],
}));

function FittedProp({
  url,
  size,
  position,
  rotationY = 0,
  groundY = true,
  fixMetallic = false,
}: {
  url: string;
  size: number;
  position: [number, number, number];
  rotationY?: number;
  groundY?: boolean;
  fixMetallic?: boolean;
}) {
  const { scene } = useDiyGltf(url);
  const object = useMemo(() => {
    const clone = fitGltfClone(scene, size, {
      castShadow: true,
      receiveShadow: true,
      groundY,
    });
    if (fixMetallic) fixDarkMetallicMaterials(clone);
    return clone;
  }, [scene, size, groundY, fixMetallic]);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={object} />
    </group>
  );
}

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
  map.repeat.set(48, 48);
  map.anisotropy = 8;
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;
  return map;
}

/** Huge lawn — edges sit past fog so the ground reads as infinite. */
function StreetGrass({ night }: { night: boolean }) {
  const grassMap = useMemo(() => createGrassAlbedoTexture(), []);
  useEffect(() => () => grassMap.dispose(), [grassMap]);

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y - 0.03, 0]} receiveShadow>
      <planeGeometry args={[320, 320]} />
      <meshStandardMaterial
        map={grassMap}
        color={night ? '#7a9a6a' : '#ffffff'}
        roughness={0.95}
      />
    </mesh>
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
    <group position={[ROAD_GROUP_X, FLOOR_Y, 0]}>
      {segments.map((seg, i) => (
        <primitive key={i} object={seg} />
      ))}
    </group>
  );
}

function ParkingStripes() {
  const lines = useMemo(() => {
    const out: { x: number; z: number; len: number }[] = [];
    const halfLen = ROAD_LENGTH / 2 - 0.5;
    for (let z = -halfLen + 2; z <= halfLen - 2; z += 7.2) {
      out.push({ x: -3.2, z, len: 5.5 });
      out.push({ x: -0.8, z, len: 5.5 });
    }
    return out;
  }, []);

  return (
    <>
      {lines.map((line, i) => (
        <mesh
          key={i}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[line.x, FLOOR_Y + 0.012, line.z]}
        >
          <planeGeometry args={[0.07, line.len]} />
          <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={0.1} />
        </mesh>
      ))}
    </>
  );
}

function CornerDustbin() {
  const bin = useGroundedModel(TANK_MODELS.dirtyDustbin, 1.15);
  return (
    <group position={DUSTBIN_ORIGIN}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <planeGeometry args={[3.2, 3]} />
        <meshStandardMaterial color="#78716c" roughness={0.9} />
      </mesh>
      <group rotation={[0, Math.PI, 0]}>
        <primitive object={bin} />
      </group>
    </group>
  );
}

function RoofWaterTank({
  distanceCm,
  ledOn,
  buzzerOn,
  houseSize = BRICK_HOUSE.size,
  showCircuit = true,
}: {
  distanceCm: number;
  ledOn: boolean;
  buzzerOn: boolean;
  /** Match tank height to this brick house fit size. */
  houseSize?: number;
  showCircuit?: boolean;
}) {
  const scale = houseSize / BRICK_HOUSE.size;
  const roofY = (BRICK_HOUSE.roofY - ROOF_TANK.sinkY) * scale;
  const tankSize = ROOF_TANK.size * scale;
  const fill = distanceToTankFill(distanceCm);
  const waterGroup = useRef<THREE.Group>(null);
  const waterBody = useRef<THREE.Mesh>(null);
  const waveYRef = useRef(0.15 * scale);
  const heightRef = useRef(0.08 * scale);
  const targetH = (0.1 + fill * 1.35) * scale;

  useFrame((_, dt) => {
    // Slow visual rise so rain fill reads as real water climbing.
    heightRef.current = THREE.MathUtils.damp(heightRef.current, targetH, 1.15, dt);
    const h = heightRef.current;
    waveYRef.current = h + 0.07 * scale;
    if (waterBody.current) {
      waterBody.current.scale.y = Math.max(0.02, h);
      waterBody.current.position.y = h * 0.5 + 0.06 * scale;
    }
  });

  // Fit the visible tank mouth: fill well, stay just inside the black wall.
  // (0.22 was too small; ~0.34 of bbox spilled outside because of pipes/base.)
  const waterR = tankSize * 0.325;

  return (
    <group
      position={[ROOF_TANK.position[0] * scale, roofY, ROOF_TANK.position[2] * scale]}
      rotation={[0, ROOF_TANK.rotationY, 0]}
    >
      <FittedProp
        url={TANK_MODELS.waterTank}
        size={tankSize}
        position={[0, 0, 0]}
        groundY
        fixMetallic
      />

      <group ref={waterGroup} position={[-0.28 * scale, 0, 0]}>
        {/* Volume of water inside the tank */}
        <mesh ref={waterBody} position={[0, 0.1 * scale, 0]} scale={[waterR, targetH, waterR]}>
          <cylinderGeometry args={[1, 1, 1, 32]} />
          {/*
            Alpha, not `transmission`. Any transmissive material in the scene
            makes WebGLRenderer run renderTransmissionPass every frame, which
            re-renders the whole scene into a viewport-sized MSAA target and
            rebuilds its mipmaps — with the street, the animated people and the
            cars all mounted, that doubles frame cost permanently. Refraction
            through a small volume of water inside an opaque tank is not worth
            it. Opacity matches what conditionSceneMaterials already converts
            this to on low/medium devices, so the look is unchanged there.
          */}
          <meshPhysicalMaterial
            color="#1a7fa8"
            transparent
            opacity={0.7}
            roughness={0.1}
            metalness={0.02}
            depthWrite
          />
        </mesh>
        {/* Flood-style morphing wave sheet on the free surface */}
        <Suspense fallback={null}>
          <TankWavyCap radius={waterR} heightRef={waveYRef} />
        </Suspense>
      </group>

      {showCircuit ? (
        <Suspense fallback={null}>
          <group scale={scale}>
            <TankRoofCircuit
              ledOn={ledOn}
              buzzerOn={buzzerOn}
            />
          </group>
        </Suspense>
      ) : null}
    </group>
  );
}

export interface TankEnvironmentProps {
  distanceCm: number;
  ledOn: boolean;
  buzzerOn: boolean;
  night?: boolean;
  raining?: boolean;
  muted?: boolean;
  /** Fires once this boundary's street models have loaded — the first view. */
  onMainReady?: () => void;
}

/** First-wave street: ground, road, apartments, brick+tank, bin, lamps, trees. */
export function TankEnvironment({
  distanceCm,
  ledOn,
  buzzerOn,
  night = false,
  raining = false,
  muted = false,
  onMainReady,
}: TankEnvironmentProps) {
  useRainAudio({ raining, muted });

  return (
    <>
      <StreetGrass night={night} />
      {/* Outside Suspense so the lights exist from the first frame; 16 pole
          lights in every shader became a pool of 5 nearest the camera. */}
      <LampLightPool
        slots={STREET_LAMP_SLOTS}
        lit={night}
        poolSize={5}
        point={{ intensity: 1.4, color: '#ffe9a8', distance: 14, decay: 2 }}
      />

      <Suspense fallback={null}>
        <AsphaltRoad />
        <ParkingStripes />

        {STREET_APARTMENTS.map((apt, i) => (
          <ApartmentBackdrop key={`apt-${i}`} {...apt} />
        ))}

        {STREET_HOUSES.map((h, i) => (
          <FittedProp
            key={`street-house-${i}`}
            url={TANK_MODELS.house}
            size={h.size}
            position={h.position}
            rotationY={h.rotationY}
          />
        ))}

        {/* Extra brick houses — no roof tank (hero alone has the tank). */}
        {STREET_BRICK_HOUSES.map((h, i) => (
          <FittedProp
            key={`street-brick-${i}`}
            url={TANK_MODELS.brickHouse}
            size={h.size}
            position={h.position}
            rotationY={h.rotationY}
            fixMetallic
          />
        ))}

        <group position={BRICK_HOUSE.position} rotation={[0, BRICK_HOUSE.rotationY, 0]}>
          <FittedProp
            url={TANK_MODELS.brickHouse}
            size={BRICK_HOUSE.size}
            position={[0, 0, 0]}
            fixMetallic
          />
          <RoofWaterTank
            distanceCm={distanceCm}
            ledOn={ledOn}
            buzzerOn={buzzerOn}
            houseSize={BRICK_HOUSE.size}
            showCircuit
          />
        </group>

        <CornerDustbin />

        {STREET_LIGHT_POLES.map((spot, i) => (
          <LightPole key={`pole-${i}`} spot={spot} lit={night} />
        ))}
        {/* Inside this boundary, so the loading cover waits for these models
            rather than lifting on bare ground while they download. */}
        {onMainReady ? <SceneReadySignal onReady={onMainReady} /> : null}
      </Suspense>

      <RainParticles
        intensity={raining ? 1.2 : 0}
        spread={100}
        count={1100}
        position={[0, 0, 0]}
      />
    </>
  );
}
