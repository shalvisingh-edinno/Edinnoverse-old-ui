'use client';

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useAnimations } from '@react-three/drei';
import * as THREE from 'three';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { resolveModelUrl, useDiyGltf } from '@/features/diy/shared/models';
import { ENV_MODELS, fitGltfClone } from '@/features/diy/shared/simulation/environment/gltfFit';
import { RoadsideScenery } from '@/features/diy/shared/simulation/environment/RoadsideScenery';
import { CROP_RIPENESS_MODELS } from './cropRipenessAssets';
import { CropRipenessActors, TruckBedCargo, type CropRipenessActorsProps } from './CropRipenessActors';
import { LAYOUT, MODEL_FIT, WAREHOUSE_YARD_TREES } from './cropRipenessRuntime';

function createGrassTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  ctx.fillStyle = '#4a9a3c';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 2 + Math.random() * 18;
    const tone = Math.random();
    ctx.fillStyle =
      tone < 0.35
        ? 'rgba(46, 120, 42, 0.5)'
        : tone < 0.7
          ? 'rgba(90, 170, 70, 0.4)'
          : 'rgba(34, 90, 32, 0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.4 + Math.random() * 0.6), Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(16, 16);
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;
  return map;
}

/** Long radial fade so every side of the park blurs into the sky. */
function createGrassEdgeAlpha() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.12, size / 2, size / 2, size / 2);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.22, '#ffffff');
  g.addColorStop(0.4, '#c8c8c8');
  g.addColorStop(0.58, '#7a7a7a');
  g.addColorStop(0.76, '#303030');
  g.addColorStop(1, '#000000');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.needsUpdate = true;
  return map;
}

function GreenYard() {
  const grass = useMemo(() => createGrassTexture(), []);
  const rimGrass = useMemo(() => {
    const map = grass.clone();
    map.repeat.set(42, 42);
    map.needsUpdate = true;
    return map;
  }, [grass]);
  const edgeAlpha = useMemo(() => createGrassEdgeAlpha(), []);

  useEffect(() => {
    return () => {
      grass.dispose();
      rimGrass.dispose();
      edgeAlpha.dispose();
    };
  }, [grass, rimGrass, edgeAlpha]);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.18, 0]} receiveShadow>
        <circleGeometry args={[52, 96]} />
        <meshStandardMaterial
          map={grass}
          color="#5aad46"
          roughness={0.95}
          fog={false}
          polygonOffset
          polygonOffsetFactor={2}
          polygonOffsetUnits={2}
        />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.2, 0]}
        scale={[260, 260, 1]}
        receiveShadow
      >
        <circleGeometry args={[1, 96]} />
        <meshStandardMaterial
          map={rimGrass}
          alphaMap={edgeAlpha}
          color="#5aad46"
          roughness={0.95}
          transparent
          depthWrite={false}
          fog={false}
        />
      </mesh>
    </group>
  );
}

function fitByHeight(
  source: THREE.Object3D,
  targetHeight: number,
  maxLongest: number,
  yScale = 1,
) {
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
  const longest = Math.max(size.x, size.z) * scale;
  if (longest > maxLongest) scale *= maxLongest / longest;
  clone.scale.setScalar(scale);
  if (yScale !== 1) clone.scale.y *= yScale;
  clone.updateMatrixWorld(true);
  const grounded = new THREE.Box3().setFromObject(clone);
  const center = grounded.getCenter(new THREE.Vector3());
  clone.position.x -= center.x;
  clone.position.z -= center.z;
  clone.position.y -= grounded.min.y;
  return clone;
}

function YardBuilding({
  url,
  position,
  rotationY,
  height,
  maxLongest,
  yScale = 1,
}: {
  url: string;
  position: [number, number, number];
  rotationY: number;
  height: number;
  maxLongest: number;
  yScale?: number;
}) {
  const { scene } = useDiyGltf(resolveModelUrl(url));
  const model = useMemo(
    () => fitByHeight(scene, height, maxLongest, yScale),
    [scene, height, maxLongest, yScale],
  );
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={model} />
    </group>
  );
}

function YardPerson({
  url,
  position,
  yaw,
  height,
}: {
  url: string;
  position: [number, number, number];
  yaw: number;
  height: number;
}) {
  const group = useRef<THREE.Group>(null);
  const { scene, animations } = useDiyGltf(resolveModelUrl(url));
  const model = useMemo(() => {
    const root = animations.length ? skeletonClone(scene) : scene.clone(true);
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    root.scale.set(1, 1, 1);
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    root.scale.setScalar(height / Math.max(size.y, 0.01));
    root.updateMatrixWorld(true);
    const fitted = new THREE.Box3().setFromObject(root);
    const center = fitted.getCenter(new THREE.Vector3());
    root.position.x -= center.x;
    root.position.z -= center.z;
    root.position.y -= fitted.min.y;
    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.frustumCulled = false;
      }
    });
    return root;
  }, [animations.length, height, scene]);
  const clips = useMemo(
    () =>
      (animations ?? []).map(
        (clip) =>
          new THREE.AnimationClip(
            clip.name,
            clip.duration,
            clip.tracks.filter((track) => !track.name.toLowerCase().endsWith('.position')),
          ),
      ),
    [animations],
  );
  const { actions } = useAnimations(clips, group);
  useEffect(() => {
    const first = Object.values(actions)[0];
    if (!first) return;
    first.reset().fadeIn(0.2).play();
    first.setLoop(THREE.LoopRepeat, Infinity);
  }, [actions]);
  return (
    <group ref={group} position={position} rotation={[0, yaw, 0]}>
      <primitive object={model} />
    </group>
  );
}

/** Hall the student sees first: warehouse, complex, and shop. */
function PackingHall() {
  return (
    <group>
      <YardBuilding
        url={CROP_RIPENESS_MODELS.blackWarehouse}
        position={[0, 0, -14]}
        rotationY={0}
        height={8.4}
        maxLongest={18}
        yScale={1.45}
      />
      <YardBuilding
        url={CROP_RIPENESS_MODELS.complex}
        position={[-16.5, 0, -1]}
        rotationY={Math.PI / 2}
        height={8.4}
        maxLongest={14}
        yScale={1.7}
      />
      <YardBuilding
        url={CROP_RIPENESS_MODELS.shop}
        position={[12.2, 0, 0.4]}
        rotationY={-Math.PI / 2}
        height={5.2}
        maxLongest={12}
      />
      <YardBuilding
        url={ENV_MODELS.building06}
        position={[-14, 0, -28]}
        rotationY={0.15}
        height={6.2}
        maxLongest={11}
      />
    </group>
  );
}

/** Fruit stalls, shelves, and the yard worker. Loaded after the hall is up. */
function PackingYardDetail() {
  return (
    <group>
      <YardBuilding
        url={CROP_RIPENESS_MODELS.fruitSeller}
        position={[-6.2, 0, -7.0]}
        rotationY={0.4}
        height={1.35}
        maxLongest={2.5}
      />
      <YardBuilding
        url={CROP_RIPENESS_MODELS.fruitSeller}
        position={[-4.4, 0, -6.2]}
        rotationY={-0.55}
        height={1.15}
        maxLongest={2.15}
      />
      <YardPerson
        url={CROP_RIPENESS_MODELS.yardWorkerDuo}
        position={[4.4, 0, -7.2]}
        yaw={Math.PI}
        height={1.1}
      />
      <YardBuilding
        url={CROP_RIPENESS_MODELS.fruitSeller}
        position={[-5.4, 0, -16.4]}
        rotationY={0.35}
        height={1.7}
        maxLongest={3.6}
      />
      <YardBuilding
        url={CROP_RIPENESS_MODELS.fruitSeller}
        position={[-3.6, 0, -13.8]}
        rotationY={-0.7}
        height={1.45}
        maxLongest={3.1}
      />
      <YardBuilding
        url={CROP_RIPENESS_MODELS.cardboardBox}
        position={[4.2, 0, -15.6]}
        rotationY={0.5}
        height={0.55}
        maxLongest={0.9}
      />
      <YardBuilding
        url={CROP_RIPENESS_MODELS.cardboardBoxSet}
        position={[6.2, 0, -16.6]}
        rotationY={0.35}
        height={1.45}
        maxLongest={2.4}
      />
      {(
        [
          { position: [-7.15, 0, -18.8] as [number, number, number], rotationY: Math.PI / 2 },
          { position: [-7.15, 0, -9.2] as [number, number, number], rotationY: Math.PI / 2 },
          { position: [7.15, 0, -18.8] as [number, number, number], rotationY: -Math.PI / 2 },
          { position: [7.15, 0, -9.2] as [number, number, number], rotationY: -Math.PI / 2 },
        ] as const
      ).map((shelf) => (
        <YardBuilding
          key={`${shelf.position[0]}-${shelf.position[2]}`}
          url={CROP_RIPENESS_MODELS.storageShelves}
          position={shelf.position}
          rotationY={shelf.rotationY}
          height={1.85}
          maxLongest={6.4}
        />
      ))}
    </group>
  );
}

function HallLights() {
  return (
    <group>
      <pointLight position={[0.9, 3.5, -10.9]} intensity={1.35} distance={14} color="#fff4e0" />
      <pointLight position={[-1.8, 3.1, -10]} intensity={0.8} distance={10} color="#ffe8c4" />
      <pointLight position={[2.6, 3.1, -12.4]} intensity={0.75} distance={10} color="#fff8e8" />
      <pointLight position={[0.2, 2.7, -9.3]} intensity={0.55} distance={8} color="#fff6e8" />
    </group>
  );
}

function ConveyorMachine() {
  const { scene } = useDiyGltf(resolveModelUrl(CROP_RIPENESS_MODELS.conveyor));
  const model = useMemo(() => {
    const clone = fitGltfClone(scene, MODEL_FIT.conveyorLongest, {
      castShadow: true,
      receiveShadow: true,
    });
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) mesh.frustumCulled = false;
    });
    return clone;
  }, [scene]);
  return <primitive object={model} position={[0, 0, 0]} rotation={[0, Math.PI, 0]} />;
}

function PickupTruck({
  x,
  z,
  yaw,
  visible,
  bedLoads,
}: {
  x: number;
  z: number;
  yaw: number;
  visible: boolean;
  bedLoads: CropRipenessActorsProps['bedLoads'];
}) {
  const { scene } = useDiyGltf(resolveModelUrl(CROP_RIPENESS_MODELS.pickupTruck));
  const model = useMemo(() => {
    const clone = fitGltfClone(scene, MODEL_FIT.truckLongest, {
      castShadow: true,
      receiveShadow: true,
    });
    return clone;
  }, [scene]);
  if (!visible) return null;
  return (
    <group position={[x, 0, z]} rotation={[0, yaw, 0]}>
      <primitive object={model} />
      <TruckBedCargo loads={bedLoads} />
    </group>
  );
}

export type CropRipenessEnvironmentProps = CropRipenessActorsProps & {
  truckX: number;
  truckZ: number;
  truckYaw: number;
  truckVisible: boolean;
  /** Stalls, trees, line actors, and the truck. After the hall is interactive. */
  showRest?: boolean;
};

export function CropRipenessEnvironment({
  truckX,
  truckZ,
  truckYaw,
  truckVisible,
  showRest = false,
  ...actors
}: CropRipenessEnvironmentProps) {
  return (
    <group>
      <GreenYard />
      <PackingHall />
      <HallLights />

      {/* Packing line inside the hall, rotated 90°. Truck stays unrotated. */}
      <group name="inside-warehouse" position={LAYOUT.packingOffset}>
        <group rotation={[0, LAYOUT.packingYaw, 0]}>
          <ConveyorMachine />
          {showRest ? (
            <Suspense fallback={null}>
              <CropRipenessActors {...actors} />
              <PickupTruck
                x={truckX}
                z={truckZ}
                yaw={truckYaw}
                visible={truckVisible}
                bedLoads={actors.bedLoads}
              />
            </Suspense>
          ) : null}
        </group>
      </group>
      {showRest ? (
        <Suspense fallback={null}>
          <PackingYardDetail />
          <RoadsideScenery trees={WAREHOUSE_YARD_TREES} buildings={[]} />
        </Suspense>
      ) : null}
    </group>
  );
}
