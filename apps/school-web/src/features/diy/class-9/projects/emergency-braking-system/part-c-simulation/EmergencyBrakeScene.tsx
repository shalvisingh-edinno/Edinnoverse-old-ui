'use client';

import { Suspense, useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, useAnimations } from '@react-three/drei';
import * as THREE from 'three';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { BrightNightStars } from '@/features/diy/shared/simulation/environment';
import { RoadsideScenery } from '@/features/diy/shared/simulation/environment/RoadsideScenery';
import { EmergencyBrakeSky } from './EmergencyBrakeSky';
import { fitGltfClone, useFittedGltf } from '@/features/diy/shared/simulation/environment/gltfFit';
import { resolveModelUrl, useDiyGltf } from '@/features/diy/shared/models';
import { EMERGENCY_BRAKE_MODELS } from './emergencyBrakeAssets';
import { EmergencyBrakeTruckAssembly } from '@/components/Class9DIY/WiringLabEmergencyBrake';
import {
  LANE_HALF,
  ZONES,
  ROAD_BOXES,
  headingOf,
  samplePath,
  stepDelivery,
  type DeliveryPhase,
  type DriveInput,
  type ObstacleKind,
  type Runtime,
} from './route';

export const TRUCK_URL = EMERGENCY_BRAKE_MODELS.truck;
const MODEL = '/models/emergency-braking-system';

useDiyGltf.preload(resolveModelUrl(TRUCK_URL));

/** One height for every building. maxLongest stays high so wide models are not squashed. */
const STREET_HEIGHT = 3.6;

const BLACK_URL = `${MODEL}/side-warehouse.glb`;

const PATIENT_NEIGHBORHOOD = [
  {
    key: 'black-front-left',
    url: BLACK_URL,
    targetHeight: STREET_HEIGHT,
    maxLongest: 40,
    position: [-16.6, 0, 16] as [number, number, number],
    rotationY: Math.PI / 2,
  },
  {
    key: 'black-front-right',
    url: BLACK_URL,
    targetHeight: STREET_HEIGHT,
    maxLongest: 40,
    position: [16.6, 0, 16] as [number, number, number],
    rotationY: -Math.PI / 2,
  },
  {
    key: 'black-next-left',
    url: BLACK_URL,
    targetHeight: STREET_HEIGHT,
    maxLongest: 40,
    position: [-16.6, 0, -16] as [number, number, number],
    rotationY: Math.PI / 2,
  },
  {
    key: 'black-next-right',
    url: BLACK_URL,
    targetHeight: STREET_HEIGHT,
    maxLongest: 40,
    position: [16.6, 0, -16] as [number, number, number],
    rotationY: -Math.PI / 2,
  },
  {
    key: 'gray-hall',
    url: `${MODEL}/side-warehouses.glb`,
    targetHeight: STREET_HEIGHT,
    maxLongest: 40,
    position: [7.7, 0, -44] as [number, number, number],
    rotationY: -Math.PI / 2,
  },
  {
    key: 'barn-left',
    url: `${MODEL}/psx-old-warehouse.glb`,
    targetHeight: STREET_HEIGHT,
    maxLongest: 40,
    position: [-6.9, 0, -40] as [number, number, number],
    rotationY: Math.PI / 2,
  },
  {
    key: 'old-house-front',
    url: `${MODEL}/psx-old-house.glb`,
    targetHeight: 4.4,
    maxLongest: 10,
    position: [8.6, 0, -68.7] as [number, number, number],
    rotationY: -Math.PI / 2,
  },
  {
    key: 'shop',
    url: '/models/temperature-monitor/dagashiya_shop.glb',
    targetHeight: STREET_HEIGHT,
    maxLongest: 40,
    position: [-8, 0, 40] as [number, number, number],
    rotationY: Math.PI / 2,
  },
  {
    key: 'mall',
    url: '/models/temperature-monitor/shopping_mall.glb',
    targetHeight: STREET_HEIGHT,
    maxLongest: 40,
    position: [8.4, 0, 42] as [number, number, number],
    rotationY: Math.PI / 2 + Math.PI,
  },
] as const;

function fitByHeight(source: THREE.Object3D, targetHeight: number, maxLongest: number) {
  const clone = source.clone(true);
  clone.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  });
  const box = new THREE.Box3().setFromObject(clone);
  const size = box.getSize(new THREE.Vector3());
  let scale = targetHeight / Math.max(size.y, 0.01);
  const longest = Math.max(size.x, size.z) * scale;
  if (longest > maxLongest) scale *= maxLongest / longest;
  clone.scale.setScalar(scale);
  const grounded = new THREE.Box3().setFromObject(clone);
  const center = grounded.getCenter(new THREE.Vector3());
  clone.position.x -= center.x;
  clone.position.z -= center.z;
  clone.position.y -= grounded.min.y;
  return clone;
}

/** Snack shop and shopping mall from the patient-room yard. */
function PatientNeighborhood() {
  return (
    <group>
      {PATIENT_NEIGHBORHOOD.map(({ key, ...place }) => (
        <NeighborhoodBuilding key={key} {...place} />
      ))}
    </group>
  );
}

function NeighborhoodBuilding({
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
  const { scene } = useDiyGltf(resolveModelUrl(url));
  const model = useMemo(() => fitByHeight(scene, targetHeight, maxLongest), [scene, targetHeight, maxLongest]);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={model} />
    </group>
  );
}

const STREET_LIGHT_URL = '/models/common/environment/street-light.glb';

/** Grass between the warehouses, and between the warehouses and the house. */
const YARD_STREET_LIGHTS: { position: [number, number, number]; rotationY: number }[] = [
  { position: [-8, 0, 0], rotationY: Math.PI / 2 },
  { position: [-20, 0, 0], rotationY: Math.PI / 2 },
  { position: [8.5, 0, 0], rotationY: -Math.PI / 2 },
  { position: [20, 0, 0], rotationY: -Math.PI / 2 },
  { position: [-5.8, 0, -50.5], rotationY: Math.PI / 2 },
  { position: [-6.2, 0, -58.5], rotationY: Math.PI / 2 },
  { position: [11.6, 0, -59.2], rotationY: -Math.PI / 2 },
];

function YardStreetLights({ night }: { night: boolean }) {
  const { scene } = useDiyGltf(resolveModelUrl(STREET_LIGHT_URL));
  const lamps = useMemo(
    () => YARD_STREET_LIGHTS.map(() => fitGltfClone(scene, 4.2, { castShadow: true, receiveShadow: true })),
    [scene],
  );
  return (
    <group>
      {lamps.map((lamp, index) => (
        <group
          key={index}
          position={YARD_STREET_LIGHTS[index].position}
          rotation={[0, YARD_STREET_LIGHTS[index].rotationY, 0]}
        >
          <primitive object={lamp} />
          <pointLight position={[0, 3.4, 0]} color="#ffe7b0" intensity={night ? 4.2 : 0} distance={26} decay={1.6} />
        </group>
      ))}
    </group>
  );
}

function Actor({
  url,
  position,
  yaw = 0,
  size,
  height,
}: {
  url: string;
  position: [number, number, number];
  yaw?: number;
  size: number;
  height?: boolean;
}) {
  const { scene, animations } = useDiyGltf(resolveModelUrl(url));
  const group = useRef<THREE.Group>(null);
  const fitted = useMemo(() => {
    const root = animations.length ? skeletonClone(scene) : scene.clone(true);
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    root.scale.set(1, 1, 1);
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const dims = box.getSize(new THREE.Vector3());
    const axis = height ? Math.max(dims.y, 0.01) : Math.max(dims.x, dims.y, dims.z, 0.01);
    root.scale.setScalar(size / axis);
    root.updateMatrixWorld(true);
    const box2 = new THREE.Box3().setFromObject(root);
    const center = box2.getCenter(new THREE.Vector3());
    root.position.x -= center.x;
    root.position.z -= center.z;
    root.position.y -= box2.min.y;
    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    });
    return root;
  }, [animations.length, scene, size, height]);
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
      <primitive object={fitted} />
    </group>
  );
}

const TRUCK_SIZE = 3.05;

/** On the grille, flush with the bumper face (truck nose is about z = 1.30). */
const CIRCUIT_MOUNT = { x: 0, y: 0.4, z: 1.24 };

/** The student's finished wiring, fixed on the front of the truck. */
function FrontCircuit({ runtime }: { runtime: MutableRefObject<Runtime> }) {
  const [screen, setScreen] = useState({ cm: '—', brake: false });
  useFrame(() => {
    const rt = runtime.current;
    const brake = rt.alert === 'brake';
    const cm = rt.phase === 'ready' ? '—' : `${rt.distanceCm} cm`;
    setScreen((prev) => (prev.cm === cm && prev.brake === brake ? prev : { cm, brake }));
  });
  return (
    <group position={[CIRCUIT_MOUNT.x, CIRCUIT_MOUNT.y, CIRCUIT_MOUNT.z]} rotation={[Math.PI / 2, 0, 0]} scale={[-0.034, 0.034, 0.034]}>
      <EmergencyBrakeTruckAssembly lit={screen.brake} distanceText={screen.cm} labelMirror />
    </group>
  );
}

function DeliveryCart({ runtime }: { runtime: MutableRefObject<Runtime> }) {
  const truck = useFittedGltf(resolveModelUrl(TRUCK_URL), TRUCK_SIZE, { castShadow: true, receiveShadow: true });
  const beam = useRef<THREE.MeshBasicMaterial>(null);
  const beamMesh = useRef<THREE.Mesh>(null);
  const circuit = useRef<THREE.Group>(null);
  useFrame(() => {
    const alert = runtime.current.alert === 'brake';
    const sensor = runtime.current.sensorOn;
    if (circuit.current) circuit.current.visible = sensor;
    if (beamMesh.current) beamMesh.current.visible = sensor;
    if (beam.current) {
      beam.current.color.set(alert ? '#ef4444' : '#22c55e');
      beam.current.opacity = !sensor || runtime.current.phase === 'ready' ? 0.12 : alert ? 0.55 : 0.28;
    }
  });
  const loaded = runtime.current.phase !== 'arrived' && runtime.current.phase !== 'shift-end';
  return (
    <group>
      <primitive object={truck} />
      {loaded ? <BedBoxes /> : null}
      <group ref={circuit}>
        <FrontCircuit runtime={runtime} />
      </group>
      <mesh ref={beamMesh} position={[0, 0.46, 1.36]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.035, 0.22, 10, 1, true]} />
        <meshBasicMaterial ref={beam} color="#22c55e" transparent opacity={0.2} depthWrite={false} />
      </mesh>
    </group>
  );
}

function MovingPieces({
  runtime,
  kind,
  url,
  size,
}: {
  runtime: MutableRefObject<Runtime>;
  kind: ObstacleKind;
  url: string;
  size: number;
}) {
  const { scene } = useDiyGltf(resolveModelUrl(url));
  const ids = runtime.current.obstacles.filter((obstacle) => obstacle.kind === kind).map((obstacle) => obstacle.id);
  const clones = useMemo(
    () => ids.map(() => fitGltfClone(scene, size, { castShadow: true, receiveShadow: true })),
    // ids identity is the layout for this order
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scene, size, ids.join(',')],
  );
  const groups = useRef<(THREE.Group | null)[]>([]);
  useFrame(() => {
    const byId = new Map(runtime.current.obstacles.map((obstacle) => [obstacle.id, obstacle]));
    ids.forEach((id, index) => {
      const group = groups.current[index];
      const obstacle = byId.get(id);
      if (!group || !obstacle) return;
      group.position.set(obstacle.x, obstacle.y, obstacle.z);
      group.rotation.y = 0.2;
      group.visible = !obstacle.broken && obstacle.y < 3.4;
    });
  });
  return (
    <>
      {clones.map((object, index) => (
        <group key={ids[index]} ref={(node) => { groups.current[index] = node; }}>
          <primitive object={object} />
        </group>
      ))}
    </>
  );
}

function PackagesAndPeople({ runtime }: { runtime: MutableRefObject<Runtime> }) {
  const groups = useRef<Map<number, THREE.Group>>(new Map());
  useFrame(() => {
    for (const obstacle of runtime.current.obstacles) {
      if (obstacle.kind !== 'package') continue;
      const group = groups.current.get(obstacle.id);
      if (!group) continue;
      group.position.set(obstacle.x, obstacle.y, obstacle.z);
      group.rotation.y = 0.4;
      group.visible = !obstacle.broken;
    }
  });
  const packages = runtime.current.obstacles.filter((obstacle) => obstacle.kind === 'package');
  return (
    <>
      {packages.map((obstacle) => (
        <group key={obstacle.id} ref={(node) => { if (node) groups.current.set(obstacle.id, node); }}>
          <Actor url={`${MODEL}/cardboard-box.glb`} position={[0, 0, 0]} yaw={0.3} size={0.9} />
        </group>
      ))}
    </>
  );
}

function Trolleys({ runtime }: { runtime: MutableRefObject<Runtime> }) {
  return (
    <>
      <MovingPieces runtime={runtime} kind="rocks" url={`${MODEL}/rocks.glb`} size={0.85} />
      <MovingPieces runtime={runtime} kind="barrier" url={`${MODEL}/barrier.glb`} size={1.05} />
      <MovingPieces runtime={runtime} kind="cone" url={`${MODEL}/traffic-cone.glb`} size={0.32} />
    </>
  );
}

/** Same mottled turf used by the tank, waste-segregation, and visitor-counter yards. */
function createGrassAlbedoTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  ctx.fillStyle = '#5a5844';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 2200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 4 + Math.random() * 18;
    const tone = Math.random();
    ctx.fillStyle =
      tone < 0.35
        ? 'rgba(92, 98, 62, 0.5)'
        : tone < 0.7
          ? 'rgba(70, 74, 48, 0.48)'
          : tone < 0.88
            ? 'rgba(118, 112, 74, 0.32)'
            : 'rgba(78, 82, 52, 0.38)';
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
        ? 'rgba(110, 114, 72, 0.32)'
        : bright < 0.85
          ? 'rgba(62, 66, 42, 0.36)'
          : 'rgba(140, 136, 90, 0.24)';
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

/** Long radial fade so every side of the yard blurs into the sky. */
function createYardEdgeAlpha() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.12, size / 2, size / 2, size / 2);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.42, '#ffffff');
  g.addColorStop(0.58, '#c0c0c0');
  g.addColorStop(0.74, '#686868');
  g.addColorStop(0.88, '#242424');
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
  const grass = useMemo(() => createGrassAlbedoTexture(), []);
  const rimGrass = useMemo(() => {
    const map = grass.clone();
    map.repeat.set(72, 72);
    map.needsUpdate = true;
    return map;
  }, [grass]);
  const edgeAlpha = useMemo(() => createYardEdgeAlpha(), []);
  useEffect(
    () => () => {
      grass.dispose();
      rimGrass.dispose();
      edgeAlpha.dispose();
    },
    [grass, rimGrass, edgeAlpha],
  );
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow>
        <circleGeometry args={[110, 96]} />
        <meshStandardMaterial
          map={grass}
          color="#c9c3ae"
          roughness={0.96}
          fog={false}
          polygonOffset
          polygonOffsetFactor={2}
          polygonOffsetUnits={2}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} scale={[300, 300, 1]} receiveShadow>
        <circleGeometry args={[1, 96]} />
        <meshStandardMaterial
          map={rimGrass}
          alphaMap={edgeAlpha}
          color="#c9c3ae"
          roughness={0.96}
          transparent
          depthWrite={false}
          fog={false}
        />
      </mesh>
    </group>
  );
}


const YARD_TREES = {
  stylized: [
    { position: [-36, 0, 22] as [number, number, number], rotationY: 0.3, size: 6.2 },
    { position: [38, 0, 18] as [number, number, number], rotationY: -0.4, size: 6.4 },
    { position: [-34, 0, -26] as [number, number, number], rotationY: 1, size: 5.8 },
    { position: [36, 0, -24] as [number, number, number], rotationY: -0.7, size: 6.0 },
    /** Grass beside the delivery-point house, left of the front wall. */
    { position: [1.8, 0, -65.4] as [number, number, number], rotationY: 0.6, size: 6.2 },
  ],
  mango: [
    { position: [-40, 0, -2] as [number, number, number], rotationY: 0.5, size: 7.2 },
    { position: [42, 0, 4] as [number, number, number], rotationY: -0.9, size: 7.4 },
  ],
  monstera: [
    { position: [-28, 0, 34] as [number, number, number], rotationY: -0.3, size: 4.2 },
    { position: [30, 0, -34] as [number, number, number], rotationY: 0.6, size: 4.4 },
  ],
  animate: [
    { position: [24, 0, 36] as [number, number, number], rotationY: 0.4, size: 5.2 },
    { position: [-22, 0, -36] as [number, number, number], rotationY: -0.5, size: 5.0 },
  ],
};

/** Start edge of the ramp: where it meets the street, and how wide that edge is. */
function curveMouth(tile: THREE.Object3D) {
  const pts: THREE.Vector3[] = [];
  tile.updateMatrixWorld(true);
  tile.traverse((child) => {
    const mesh = child as THREE.Mesh;
    const attr = mesh.isMesh ? mesh.geometry?.getAttribute('position') : null;
    if (!attr) return;
    const step = Math.max(1, Math.floor(attr.count / 800));
    const v = new THREE.Vector3();
    for (let i = 0; i < attr.count; i += step) {
      v.fromBufferAttribute(attr as THREE.BufferAttribute, i).applyMatrix4(mesh.matrixWorld);
      pts.push(v.clone());
    }
  });
  let minX = Infinity;
  for (const p of pts) minX = Math.min(minX, p.x);
  const lip = pts.filter((p) => p.x <= minX + 0.85);
  const use = lip.length >= 4 ? lip : pts;
  let z0 = Infinity;
  let z1 = -Infinity;
  for (const p of use) {
    z0 = Math.min(z0, p.z);
    z1 = Math.max(z1, p.z);
  }
  return { x: minX, z: (z0 + z1) / 2, width: Math.max(z1 - z0, 0.01) };
}

/** Stone street, then the street curve starting on the last cobblestones. */
function AisleRoad() {
  const stones = useDiyGltf(resolveModelUrl(`${MODEL}/floor-stones.glb`));
  const curve = useDiyGltf(resolveModelUrl(`${MODEL}/street-curve.glb`));
  const streetLength = 8.4;
  const streetCount = 13;
  const road = useMemo(() => {
    const proto = fitGltfClone(stones.scene, streetLength, { receiveShadow: true });
    const streetTiles = Array.from({ length: streetCount }, () => proto.clone(true));
    const streetWidth = new THREE.Box3().setFromObject(proto).getSize(new THREE.Vector3()).z;
    const streetCenterZ = -proto.position.z;
    const probe = fitGltfClone(curve.scene, 12, { receiveShadow: true });
    const probeMouth = curveMouth(probe);
    const curveTile = fitGltfClone(curve.scene, 12 * (streetWidth / probeMouth.width), { receiveShadow: true });
    const mouth = curveMouth(curveTile);
    const streetOrigin = -((streetCount - 1) * streetLength) / 2;
    const streetEnd = streetOrigin + (streetCount - 1) * streetLength + streetLength / 2;
    const holder = new THREE.Group();
    holder.position.set(-mouth.x, 0, -mouth.z);
    holder.add(curveTile);
    const rig = new THREE.Group();
    rig.rotation.y = -Math.PI / 2;
    rig.position.set(streetEnd, 0.02, streetCenterZ);
    rig.add(holder);

    const sample = () => {
      rig.updateMatrixWorld(true);
      const pts: THREE.Vector3[] = [];
      rig.traverse((child) => {
        const mesh = child as THREE.Mesh;
        const attr = mesh.isMesh ? mesh.geometry?.getAttribute('position') : null;
        if (!attr) return;
        const step = Math.max(1, Math.floor(attr.count / 400));
        const v = new THREE.Vector3();
        for (let i = 0; i < attr.count; i += step) {
          v.fromBufferAttribute(attr as THREE.BufferAttribute, i).applyMatrix4(mesh.matrixWorld);
          pts.push(v.clone());
        }
      });
      return pts;
    };
    const startSlice = (pts: THREE.Vector3[]) => {
      const minX = Math.min(...pts.map((p) => p.x));
      return pts.filter((p) => p.x <= minX + 0.45);
    };
    const first = sample();
    const firstStart = startSlice(first);
    const firstWidth =
      Math.max(...firstStart.map((p) => p.z)) - Math.min(...firstStart.map((p) => p.z));
    curveTile.scale.x *= streetWidth / Math.max(firstWidth, 0.01);
    const placed = sample();
    const placedStart = startSlice(placed);
    const placedMinX = Math.min(...placed.map((p) => p.x));
    const placedMidZ =
      (Math.max(...placedStart.map((p) => p.z)) + Math.min(...placedStart.map((p) => p.z))) / 2;
    rig.position.x += streetEnd - placedMinX;
    rig.position.z += streetCenterZ - placedMidZ;
    return { streetTiles, curveRig: rig, streetOrigin };
  }, [stones.scene, curve.scene]);
  return (
    <group name="delivery-road" position={[0, 0.02, 0]} rotation={[0, Math.PI / 2, 0]}>
      {road.streetTiles.map((tile, index) => (
        <primitive key={`street-${index}`} object={tile} position={[road.streetOrigin + index * streetLength, 0.02, 0]} />
      ))}
      <primitive object={road.curveRig} />
    </group>
  );
}

function BedBoxes() {
  const boxSet = useDiyGltf(resolveModelUrl(`${MODEL}/cardboard-box-set.glb`));
  const single = useDiyGltf(resolveModelUrl(`${MODEL}/cardboard-box.glb`));
  const pile = useMemo(() => fitGltfClone(boxSet.scene, 0.7, { castShadow: true }), [boxSet.scene]);
  const boxes = useMemo(() => {
    const proto = fitGltfClone(single.scene, 0.26, { castShadow: true });
    return [proto, proto.clone(true), proto.clone(true), proto.clone(true)];
  }, [single.scene]);
  const spots: [number, number, number][] = [
    [-0.2, 0.5, -0.18],
    [0.2, 0.5, -0.18],
    [-0.2, 0.5, -0.52],
    [0.2, 0.5, -0.52],
  ];
  return (
    <group>
      <primitive object={pile} position={[0, 0.5, -0.34]} />
      {boxes.map((object, index) => (
        <primitive key={index} object={object} position={spots[index]} />
      ))}
    </group>
  );
}

const BLACK_INTERIORS: { position: [number, number, number]; yaw: number }[] = [
  { position: [-16.6, 0, 16], yaw: Math.PI / 2 },
  { position: [16.6, 0, 16], yaw: -Math.PI / 2 },
  { position: [-16.6, 0, -16], yaw: Math.PI / 2 },
  { position: [16.6, 0, -16], yaw: -Math.PI / 2 },
];

function IndoorAisle() {
  const crossing = samplePath(ZONES.crossing);
  return (
    <group name="inside-warehouse">
      <AisleRoad />
      {[-0.7, 0, 0.7].map((offset) => (
        <mesh
          key={offset}
          position={[crossing.x + crossing.rx * offset, 0.04, crossing.z + crossing.rz * offset]}
          rotation={[-Math.PI / 2, crossing.yaw, 0]}
        >
          <planeGeometry args={[0.28, LANE_HALF * 2]} />
          <meshBasicMaterial color="#f8fafc" />
        </mesh>
      ))}
      <pointLight position={[0, 4.2, 0]} intensity={1.4} distance={16} color="#fff4e0" />
      <pointLight position={[-3, 3.2, -1]} intensity={0.7} distance={10} color="#ffe8c4" />
      <pointLight position={[3, 3.2, 1]} intensity={0.7} distance={10} color="#fff8e8" />
    </group>
  );
}

/** Workers, cones, and boxes. Loaded after the street is on screen. */
function YardCrew() {
  return (
    <>
      {BLACK_INTERIORS.map((spot) => {
        const [x, , z] = spot.position;
        const face = Math.sign(x) * 2.95;
        return (
          <group key={`yard-${x}-${z}`}>
            <Actor
              url={`${MODEL}/workers.glb`}
              position={[face, 0, z - 8]}
              yaw={spot.yaw}
              size={1.75}
              height
            />
            <Actor
              url={`${MODEL}/workers-duo.glb`}
              position={[face, 0, z - 4.6]}
              yaw={spot.yaw}
              size={1.1}
              height
            />
            <Actor url={`${MODEL}/traffic-cone.glb`} position={[face, 0, z - 2.2]} size={0.45} />
            <Actor url={`${MODEL}/traffic-cone.glb`} position={[face, 0, z - 0.6]} size={0.45} />
            <Actor url={`${MODEL}/barrier.glb`} position={[face, 0, z + 1.6]} yaw={spot.yaw} size={0.9} />
            <Actor url={`${MODEL}/rocks.glb`} position={[face, 0, z + 4]} yaw={0.4} size={0.7} />
            <Actor url={`${MODEL}/cardboard-box.glb`} position={[face, 0, z + 6]} yaw={0.5} size={0.85} />
            <Actor
              url={`${MODEL}/cardboard-box-set.glb`}
              position={[face, 0, z + 8.6]}
              yaw={spot.yaw}
              size={2.4}
            />
          </group>
        );
      })}
    </>
  );
}

const WALK_URL = `${MODEL}/walk-characters-a.glb`;
const THUMBS_URL = `${MODEL}/standing-thumbs-up.glb`;
/** Same walk cycle the clearance worker uses in the first simulation. */
const TRUCK_WALK_URL = '/models/automated-waste-segregation/walking.glb';
/** Bottom of the house stairs, facing the curve. */
const HOUSE_DOOR = { x: 8.55, z: -64.2 };
/** Beside the truck, on the road, clear of the cab. */
const TRUCK_SIDE = { x: 8.7, z: -61.7 };
/** Fallback if the road ray misses. The curve asphalt the truck drives on is near this height. */
const MAN_ROAD_Y = 0.26;
const _down = new THREE.Vector3(0, -1, 0);

function fitCharacter(
  source: THREE.Object3D,
  targetHeight: number,
  animations?: THREE.AnimationClip[],
) {
  const clone = skeletonClone(source) as THREE.Group;
  clone.animations = animations ?? source.animations;
  clone.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.frustumCulled = false;
  });
  clone.updateMatrixWorld(true);
  const point = new THREE.Vector3();
  let footY = Infinity;
  let headY = -Infinity;
  clone.traverse((child) => {
    const name = child.name.toLowerCase();
    child.getWorldPosition(point);
    if (name.includes('foot')) footY = Math.min(footY, point.y);
    if (name.includes('head') && !name.includes('end') && !name.includes('top')) {
      headY = Math.max(headY, point.y);
    }
  });
  const boneHeight = headY - footY;
  const boxHeight = new THREE.Box3().setFromObject(clone).getSize(new THREE.Vector3()).y;
  const measured = boneHeight > 0.3 ? boneHeight : boxHeight;
  const scale =
    boneHeight > 0.3
      ? targetHeight / boneHeight
      : Math.min(targetHeight / Math.max(measured, 0.3), 0.55);
  clone.scale.setScalar(scale);
  clone.updateMatrixWorld(true);
  footY = Infinity;
  let midX = 0;
  let midZ = 0;
  let feet = 0;
  clone.traverse((child) => {
    if (!child.name.toLowerCase().includes('foot')) return;
    child.getWorldPosition(point);
    footY = Math.min(footY, point.y);
    midX += point.x;
    midZ += point.z;
    feet += 1;
  });
  if (feet > 0) {
    clone.position.x -= midX / feet;
    clone.position.z -= midZ / feet;
    clone.position.y -= footY;
  } else {
    const grounded = new THREE.Box3().setFromObject(clone);
    const center = grounded.getCenter(new THREE.Vector3());
    clone.position.x -= center.x;
    clone.position.z -= center.z;
    clone.position.y -= grounded.min.y;
  }
  return clone;
}

/** The truck's cargo, set on the ground around the house once the truck arrives. */
function RoadBoxes({ runtime }: { runtime: MutableRefObject<Runtime> }) {
  const boxSet = useDiyGltf(resolveModelUrl(`${MODEL}/cardboard-box-set.glb`));
  const single = useDiyGltf(resolveModelUrl(`${MODEL}/cardboard-box.glb`));
  const pile = useMemo(() => fitGltfClone(boxSet.scene, 0.85, { castShadow: true }), [boxSet.scene]);
  const boxes = useMemo(() => {
    const proto = fitGltfClone(single.scene, 0.4, { castShadow: true });
    return ROAD_BOXES.map(() => proto.clone(true));
  }, [single.scene]);
  const group = useRef<THREE.Group>(null);
  useFrame(() => {
    const truck = runtime.current;
    if (group.current) {
      group.current.visible = truck.phase === 'arrived' || truck.phase === 'shift-end';
    }
  });
  return (
    <group ref={group} visible={false}>
      <primitive object={pile} position={[7.45, 0.16, -64.4]} rotation={[0, 0.4, 0]} />
      {boxes.map((object, index) => (
        <primitive
          key={index}
          object={object}
          position={[ROAD_BOXES[index]!.x, 0.16, ROAD_BOXES[index]!.z]}
          rotation={[0, index * 0.6, 0]}
        />
      ))}
    </group>
  );
}

function longestClip(actions: Record<string, THREE.AnimationAction | null>) {
  return Object.values(actions)
    .filter((action): action is THREE.AnimationAction => Boolean(action))
    .sort((a, b) => b.getClip().duration - a.getClip().duration)[0];
}

function inPlaceClips(animations: THREE.AnimationClip[]) {
  return animations
    .filter((clip) => clip.duration > 0.5)
    .map((clip) => {
      const next = clip.clone();
      next.tracks = next.tracks.filter((track) => !track.name.endsWith('.position'));
      return next;
    });
}

/** Walks out of the house and stays beside the truck. The driver then walks out and gives a thumbs-up. */
function ArrivalDriver({ runtime }: { runtime: MutableRefObject<Runtime> }) {
  const walkGltf = useDiyGltf(resolveModelUrl(WALK_URL));
  const truckWalkGltf = useDiyGltf(resolveModelUrl(TRUCK_WALK_URL));
  const thumbsGltf = useDiyGltf(resolveModelUrl(THUMBS_URL));
  const walkModel = useMemo(
    () => fitCharacter(walkGltf.scene, 0.82, inPlaceClips(walkGltf.animations)),
    [walkGltf],
  );
  const truckWalkModel = useMemo(
    () => fitCharacter(truckWalkGltf.scene, 0.82, inPlaceClips(truckWalkGltf.animations)),
    [truckWalkGltf],
  );
  const thumbModel = useMemo(() => {
    const clips = thumbsGltf.animations.map((clip) => {
      const next = clip.clone();
      next.tracks = next.tracks.filter(
        (track) => !(/hips/i.test(track.name) && track.name.endsWith('.position')),
      );
      return next;
    });
    return fitCharacter(thumbsGltf.scene, 0.82, clips);
  }, [thumbsGltf]);
  const walkRoot = useRef<THREE.Group>(null);
  const truckWalkRoot = useRef<THREE.Group>(null);
  const thumbRoot = useRef<THREE.Group>(null);
  const scene = useThree((state) => state.scene);
  const groundRay = useMemo(() => new THREE.Raycaster(), []);
  const groundFrom = useMemo(() => new THREE.Vector3(), []);
  const elapsed = useRef(0);
  const truckWalkOn = useRef(false);
  const thumbOn = useRef(false);
  const thumbFrom = useRef({ x: 0, z: 0 });
  const thumbTo = useRef({ x: 0, z: 0 });
  const { actions: walkActions } = useAnimations(walkModel.animations, walkRoot);
  const { actions: truckWalkActions } = useAnimations(truckWalkModel.animations, truckWalkRoot);
  const { actions: thumbActions } = useAnimations(thumbModel.animations, thumbRoot);

  useFrame((_, dt) => {
    const walkNode = walkRoot.current;
    const truckWalkNode = truckWalkRoot.current;
    const thumbNode = thumbRoot.current;
    const truck = runtime.current;
    if (!walkNode || !truckWalkNode || !thumbNode) return;
    const walk = longestClip(walkActions);
    const truckWalk = longestClip(truckWalkActions);
    const thumb = longestClip(thumbActions);
    const greeting = truck.phase === 'arrived' || truck.phase === 'shift-end';
    if (!greeting) {
      walkNode.visible = false;
      truckWalkNode.visible = false;
      thumbNode.visible = false;
      elapsed.current = 0;
      truckWalkOn.current = false;
      thumbOn.current = false;
      if (walk) {
        walk.paused = true;
        walk.time = 0;
      }
      if (truckWalk) truckWalk.stop();
      if (thumb) thumb.stop();
      return;
    }
    elapsed.current += dt;
    const t = elapsed.current;
    const walkStart = 1.15;
    const walkEnd = 3.5;
    const thumbStart = 3.8;
    const thumbEnd = 6.4;
    const faceWalk = Math.atan2(TRUCK_SIDE.x - HOUSE_DOOR.x, TRUCK_SIDE.z - HOUSE_DOOR.z);
    const faceTruck = Math.atan2(truck.x - TRUCK_SIDE.x, truck.z - TRUCK_SIDE.z);
    const feetOnRoad = (x: number, z: number) => {
      const road = scene.getObjectByName('delivery-road');
      if (!road) return MAN_ROAD_Y;
      groundFrom.set(x, 3, z);
      groundRay.set(groundFrom, _down);
      groundRay.far = 4;
      const hits = groundRay.intersectObject(road, true);
      for (const hit of hits) {
        if (hit.point.y > 1.2) continue;
        return hit.point.y;
      }
      return MAN_ROAD_Y;
    };
    if (t < walkStart) {
      walkNode.visible = false;
      truckWalkNode.visible = false;
      thumbNode.visible = false;
      return;
    }
    const along = THREE.MathUtils.smoothstep(t, walkStart, walkEnd);
    const standing = t >= walkEnd;
    walkNode.visible = true;
    const walkX = HOUSE_DOOR.x + (TRUCK_SIDE.x - HOUSE_DOOR.x) * along;
    const walkZ = HOUSE_DOOR.z + (TRUCK_SIDE.z - HOUSE_DOOR.z) * along;
    walkNode.position.set(walkX, feetOnRoad(walkX, walkZ), walkZ);
    walkNode.rotation.y = standing ? faceTruck : faceWalk;
    if (walk) {
      if (standing) {
        walk.paused = true;
        walk.time = 0;
      } else {
        walk.paused = false;
        walk.setLoop(THREE.LoopRepeat, Infinity);
        if (!walk.isRunning()) walk.reset().play();
      }
    }
    if (t < thumbStart) {
      truckWalkNode.visible = false;
      thumbNode.visible = false;
      return;
    }
    if (!truckWalkOn.current) {
      truckWalkOn.current = true;
      const forwardX = Math.cos(truck.yaw);
      const forwardZ = -Math.sin(truck.yaw);
      const sideX = -forwardZ;
      const sideZ = forwardX;
      thumbFrom.current = {
        x: truck.x + forwardX * 0.55 + sideX * 0.35,
        z: truck.z + forwardZ * 0.55 + sideZ * 0.35,
      };
      thumbTo.current = {
        x: truck.x + forwardX * 1.15 + sideX * 1.7,
        z: truck.z + forwardZ * 1.15 + sideZ * 1.7,
      };
      if (truckWalk) {
        truckWalk.reset().play();
        truckWalk.setLoop(THREE.LoopRepeat, Infinity);
      }
    }
    const step = THREE.MathUtils.smoothstep(t, thumbStart, thumbEnd);
    const from = thumbFrom.current;
    const to = thumbTo.current;
    const x = from.x + (to.x - from.x) * step;
    const z = from.z + (to.z - from.z) * step;
    const face =
      step < 1
        ? Math.atan2(to.x - from.x, to.z - from.z)
        : Math.atan2(TRUCK_SIDE.x - to.x, TRUCK_SIDE.z - to.z);
    if (step < 1) {
      truckWalkNode.visible = true;
      thumbNode.visible = false;
      truckWalkNode.position.set(x, feetOnRoad(x, z), z);
      truckWalkNode.rotation.y = face;
      return;
    }
    truckWalkNode.visible = false;
    if (truckWalk) truckWalk.stop();
    thumbNode.visible = true;
    thumbNode.position.set(to.x, feetOnRoad(to.x, to.z), to.z);
    thumbNode.rotation.y = face;
    if (thumb && !thumbOn.current) {
      thumbOn.current = true;
      thumb.reset().fadeIn(0.15).play();
      thumb.setLoop(THREE.LoopRepeat, Infinity);
    }
    if (t > thumbEnd + 0.45) truck.missionReady = true;
  });

  return (
    <>
      <group ref={walkRoot} visible={false}>
        <primitive object={walkModel} />
      </group>
      <group ref={truckWalkRoot} visible={false}>
        <primitive object={truckWalkModel} />
      </group>
      <group ref={thumbRoot} visible={false}>
        <primitive object={thumbModel} />
      </group>
    </>
  );
}

/** The orange-vest walker crosses the road from one side to the other. */
function PedestrianCrossing({ runtime }: { runtime: MutableRefObject<Runtime> }) {
  const walkGltf = useDiyGltf(resolveModelUrl(TRUCK_WALK_URL));
  const model = useMemo(
    () => fitCharacter(walkGltf.scene, 0.82, inPlaceClips(walkGltf.animations)),
    [walkGltf],
  );
  const root = useRef<THREE.Group>(null);
  const playing = useRef(false);
  const { actions } = useAnimations(model.animations, root);

  useFrame((_, dt) => {
    const node = root.current;
    const crossing = runtime.current.crossing;
    if (!node) return;
    const clip = longestClip(actions);
    if (!crossing) {
      node.visible = false;
      playing.current = false;
      if (clip) clip.stop();
      return;
    }
    if (crossing.progress < 1) crossing.progress = Math.min(1, crossing.progress + dt / 4.6);
    const t = crossing.progress;
    node.visible = true;
    node.position.set(
      crossing.fromX + (crossing.toX - crossing.fromX) * t,
      0.08,
      crossing.fromZ + (crossing.toZ - crossing.fromZ) * t,
    );
    node.rotation.y = Math.atan2(crossing.toX - crossing.fromX, crossing.toZ - crossing.fromZ);
    if (!clip) return;
    if (t < 1) {
      if (!playing.current) {
        playing.current = true;
        clip.reset().play();
        clip.setLoop(THREE.LoopRepeat, Infinity);
      }
      clip.paused = false;
      return;
    }
    clip.paused = true;
    clip.time = 0;
  });

  return (
    <group ref={root} visible={false}>
      <primitive object={model} />
    </group>
  );
}

const BLOOD_URL = EMERGENCY_BRAKE_MODELS.blood;
const HIT_MAN_URL = EMERGENCY_BRAKE_MODELS.pedestrianHit;

function DebrisShards({ runtime }: { runtime: MutableRefObject<Runtime> }) {
  const count = useRef(0);
  const [, setTick] = useState(0);
  useFrame(() => {
    const next = runtime.current.shards.length;
    if (next === count.current) return;
    count.current = next;
    setTick(next);
  });
  return (
    <>
      {runtime.current.shards.map((shard) => (
        <group key={shard.id} position={[shard.x, 0.04, shard.z]}>
          {[0, 1, 2, 3].map((piece) => (
            <mesh
              key={piece}
              position={[(piece - 1.5) * 0.2, 0.05, (piece % 2) * 0.16]}
              rotation={[0.5, piece * 0.8, 0.3]}
              castShadow
            >
              <boxGeometry args={[0.18, 0.07, 0.12]} />
              <meshStandardMaterial color={piece % 2 ? '#78716c' : '#a8a29e'} roughness={0.9} />
            </mesh>
          ))}
        </group>
      ))}
    </>
  );
}

const WALKER_HEIGHT = 0.82;
const WALKER_FOOT_Y = 0.08;
const _hitBox = new THREE.Box3();
const _hitCenter = new THREE.Vector3();

/** The splatter file stands the floor decal upright. Flatten every node so it lies on the cobbles. */
function layBlood(source: THREE.Object3D) {
  const clone = source.clone(true);
  clone.traverse((child) => {
    child.matrixAutoUpdate = true;
    child.position.set(0, 0, 0);
    child.rotation.set(0, 0, 0);
    child.scale.set(1, 1, 1);
    child.updateMatrix();
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.renderOrder = 4;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of materials) {
      material.side = THREE.DoubleSide;
      material.transparent = true;
      material.depthWrite = false;
      material.polygonOffset = true;
      material.polygonOffsetFactor = -4;
      material.polygonOffsetUnits = -4;
    }
  });
  clone.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(clone);
  let size = box.getSize(new THREE.Vector3());
  if (size.y >= size.x || size.y >= size.z) {
    clone.rotation.x = size.z < size.x ? Math.PI / 2 : 0;
    clone.rotation.z = size.x <= size.z ? Math.PI / 2 : 0;
    clone.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(clone);
    size = box.getSize(new THREE.Vector3());
  }
  const span = Math.max(size.x, size.z, 0.001);
  clone.scale.multiplyScalar(1.45 / span);
  clone.updateMatrixWorld(true);
  const grounded = new THREE.Box3().setFromObject(clone);
  const center = grounded.getCenter(new THREE.Vector3());
  clone.position.x -= center.x;
  clone.position.z -= center.z;
  clone.position.y -= grounded.min.y;
  clone.position.x += 0.35;
  return clone;
}

function BloodPool({ runtime }: { runtime: MutableRefObject<Runtime> }) {
  const { scene } = useDiyGltf(resolveModelUrl(BLOOD_URL));
  const model = useMemo(() => layBlood(scene), [scene]);
  const group = useRef<THREE.Group>(null);
  useFrame(() => {
    const hit = runtime.current.hitMan;
    const node = group.current;
    if (!node) return;
    node.visible = Boolean(hit);
    if (!hit) return;
    node.position.set(hit.x, 0.1, hit.z);
    node.rotation.y = hit.yaw;
  });
  return (
    <group ref={group} visible={false}>
      <primitive object={model} />
    </group>
  );
}

function FallenWalker({ runtime }: { runtime: MutableRefObject<Runtime> }) {
  const gltf = useDiyGltf(resolveModelUrl(HIT_MAN_URL));
  const model = useMemo(
    () => fitCharacter(gltf.scene, WALKER_HEIGHT, gltf.animations),
    [gltf.scene, gltf.animations],
  );
  const group = useRef<THREE.Group>(null);
  const mixer = useMemo(() => new THREE.AnimationMixer(model), [model]);
  const played = useRef(false);

  useEffect(() => {
    return () => {
      mixer.stopAllAction();
    };
  }, [mixer]);

  useFrame((_, dt) => {
    const hit = runtime.current.hitMan;
    const node = group.current;
    if (!node) return;
    node.visible = Boolean(hit);
    if (!hit) {
      played.current = false;
      return;
    }
    if (!played.current) {
      played.current = true;
      const clip = gltf.animations[0];
      if (clip) {
        const action = mixer.clipAction(clip);
        action.reset();
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
        action.timeScale = 1.6;
        action.play();
      }
    }
    node.rotation.y = hit.yaw;
    mixer.update(dt);
    node.updateMatrixWorld(true);
    const box = _hitBox.setFromObject(model);
    if (box.isEmpty()) return;
    const center = box.getCenter(_hitCenter);
    node.position.x += hit.x - center.x;
    node.position.z += hit.z - center.z;
    node.position.y += WALKER_FOOT_Y - box.min.y;
  });

  return (
    <group ref={group} visible={false}>
      <primitive object={model} />
    </group>
  );
}

function CartRig({ runtime }: { runtime: MutableRefObject<Runtime> }) {
  const group = useRef<THREE.Group>(null);
  useFrame(() => {
    const truck = runtime.current;
    const visible = truck.phase === 'driving' || truck.phase === 'paused' || truck.phase === 'arrived';
    if (group.current) {
      group.current.visible = visible;
      const lift = truck.curveDistance >= 0 ? 0.22 : 0;
      group.current.position.set(truck.x, lift, truck.z);
      group.current.rotation.y = truck.yaw + Math.PI / 2;
    }
  });
  return (
    <group ref={group} name="delivery-truck" visible={false}>
      <DeliveryCart runtime={runtime} />
    </group>
  );
}

type OrbitApi = {
  target: THREE.Vector3;
  update: () => void;
  minDistance: number;
  maxDistance: number;
  minPolarAngle: number;
  maxPolarAngle: number;
};

/** First view: behind the truck, looking down the street. */
const ROUTE_CAMERA = {
  position: [0, 3.4, 19.5] as [number, number, number],
  target: [0, 1.05, 6] as [number, number, number],
  fov: 46,
  minDistance: 2,
  maxDistance: 28,
};

/** Looks from the end of the curve road toward the house. */
const HOUSE_CAMERA = {
  position: [11.2, 6.4, -55] as [number, number, number],
  target: [8.2, 1.8, -65.5] as [number, number, number],
  fov: 42,
  minDistance: 4,
  maxDistance: 26,
};

export type BrakeCameraMode = 'vehicle' | 'route' | 'house' | 'circuit';

/** Whole wired board on the nose of the truck, in truck-local metres. */
const CIRCUIT_VIEW = { x: CIRCUIT_MOUNT.x, y: CIRCUIT_MOUNT.y, z: CIRCUIT_MOUNT.z, distance: 0.95 };

function applyOrbitLimits(controls: OrbitApi, minDistance: number, maxDistance: number) {
  controls.minDistance = minDistance;
  controls.maxDistance = maxDistance;
  controls.minPolarAngle = 0.2;
  controls.maxPolarAngle = Math.PI / 2 - 0.05;
}

function CameraRig({
  mode,
  runtime,
}: {
  mode: BrakeCameraMode;
  runtime: MutableRefObject<Runtime>;
}) {
  const controlsRef = useRef<OrbitApi | null>(null);
  const camera = useThree((s) => s.camera);
  const look = useMemo(() => new THREE.Vector3(), []);
  const prevLook = useMemo(() => new THREE.Vector3(Number.NaN, 0, 0), []);
  const followReady = useRef(false);

  const frameRoute = () => {
    followReady.current = false;
    camera.position.set(...ROUTE_CAMERA.position);
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = ROUTE_CAMERA.fov;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(...ROUTE_CAMERA.target);
    const controls = controlsRef.current;
    if (!controls) return;
    applyOrbitLimits(controls, ROUTE_CAMERA.minDistance, ROUTE_CAMERA.maxDistance);
    controls.target.set(...ROUTE_CAMERA.target);
    controls.update();
  };

  const frameHouse = () => {
    followReady.current = false;
    camera.position.set(...HOUSE_CAMERA.position);
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = HOUSE_CAMERA.fov;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(...HOUSE_CAMERA.target);
    const controls = controlsRef.current;
    if (!controls) return;
    applyOrbitLimits(controls, HOUSE_CAMERA.minDistance, HOUSE_CAMERA.maxDistance);
    controls.target.set(...HOUSE_CAMERA.target);
    controls.update();
  };

  const circuitLook = (truck: Runtime) => {
    const yaw = truck.yaw + Math.PI / 2;
    const lift = truck.curveDistance >= 0 ? 0.22 : 0;
    const wx = CIRCUIT_VIEW.x * Math.cos(yaw) + CIRCUIT_VIEW.z * Math.sin(yaw);
    const wz = -CIRCUIT_VIEW.x * Math.sin(yaw) + CIRCUIT_VIEW.z * Math.cos(yaw);
    look.set(truck.x + wx, lift + CIRCUIT_VIEW.y, truck.z + wz);
  };

  const frameCircuit = () => {
    const controls = controlsRef.current;
    const truck = runtime.current;
    circuitLook(truck);
    const forward = headingOf(truck.yaw);
    camera.position.set(
      look.x + forward.x * CIRCUIT_VIEW.distance,
      look.y + CIRCUIT_VIEW.distance * 0.35,
      look.z + forward.z * CIRCUIT_VIEW.distance,
    );
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = 38;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(look);
    if (!controls) return;
    applyOrbitLimits(controls, 0.2, 8);
    controls.target.copy(look);
    prevLook.copy(look);
    followReady.current = true;
    controls.update();
  };

  const frameVehicle = () => {
    const controls = controlsRef.current;
    const truck = runtime.current;
    const forward = headingOf(truck.yaw);
    look.set(truck.x, 0.9, truck.z);
    camera.position.set(truck.x - forward.x * 6.2, 3.2, truck.z - forward.z * 6.2);
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = 46;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(look);
    if (!controls) return;
    applyOrbitLimits(controls, 1.2, 16);
    controls.target.copy(look);
    prevLook.copy(look);
    followReady.current = true;
    controls.update();
  };

  useEffect(() => {
    if (mode === 'route') frameRoute();
    else if (mode === 'house') frameHouse();
    else if (mode === 'circuit') frameCircuit();
    else frameVehicle();
    // Reframe only when the student picks a view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  useFrame(() => {
    if (mode !== 'vehicle' && mode !== 'circuit') return;
    const controls = controlsRef.current;
    if (!controls) return;
    const truck = runtime.current;
    if (mode === 'circuit') circuitLook(truck);
    else look.set(truck.x, 0.9, truck.z);
    if (!followReady.current || Number.isNaN(prevLook.x)) {
      if (mode === 'circuit') frameCircuit();
      else frameVehicle();
      return;
    }
    const dx = look.x - prevLook.x;
    const dy = look.y - prevLook.y;
    const dz = look.z - prevLook.z;
    controls.target.copy(look);
    camera.position.x += dx;
    camera.position.y += dy;
    camera.position.z += dz;
    prevLook.copy(look);
    controls.update();
  });

  return (
    <OrbitControls
      ref={(node) => {
        controlsRef.current = node as unknown as OrbitApi | null;
      }}
      makeDefault
      enablePan
      enableZoom
      enableRotate
      enableDamping
      dampingFactor={0.08}
      target={mode === 'house' ? HOUSE_CAMERA.target : mode === 'route' ? ROUTE_CAMERA.target : [0, 0.7, 0]}
      minDistance={mode === 'circuit' ? 0.2 : mode === 'house' ? HOUSE_CAMERA.minDistance : mode === 'route' ? ROUTE_CAMERA.minDistance : 1.2}
      maxDistance={mode === 'circuit' ? 8 : mode === 'house' ? HOUSE_CAMERA.maxDistance : mode === 'route' ? ROUTE_CAMERA.maxDistance : 16}
      minPolarAngle={0.12}
      maxPolarAngle={Math.PI / 2 - 0.02}
    />
  );
}

function SimTick({
  runtime,
  input,
  onChange,
}: {
  runtime: MutableRefObject<Runtime>;
  input: MutableRefObject<DriveInput>;
  onChange: () => void;
}) {
  const last = useRef<DeliveryPhase>('ready');
  const hud = useRef(0);
  useFrame((_, dt) => {
    const before = `${runtime.current.phase}:${runtime.current.brakeCount}:${runtime.current.alert}`;
    stepDelivery(runtime.current, input.current, dt);
    const after = `${runtime.current.phase}:${runtime.current.brakeCount}:${runtime.current.alert}`;
    hud.current += dt;
    if (runtime.current.phase !== last.current || before !== after || hud.current > 0.12) {
      last.current = runtime.current.phase;
      hud.current = 0;
      onChange();
    }
  });
  return null;
}

export function EmergencyBrakeScene({
  runtime,
  input,
  cameraMode,
  layoutVersion,
  isDay,
  onChange,
}: {
  runtime: MutableRefObject<Runtime>;
  input: MutableRefObject<DriveInput>;
  cameraMode: BrakeCameraMode;
  layoutVersion: number;
  isDay: boolean;
  onChange: () => void;
}) {
  return (
    <>
      <color attach="background" args={[isDay ? '#87ceeb' : '#243656']} />
      <EmergencyBrakeSky isDay={isDay} />
      <BrightNightStars count={4200} visible={!isDay} />
      <hemisphereLight args={isDay ? ['#e7f4ff', '#8a8470', 0.85] : ['#9bb6e0', '#5c564c', 0.72]} />
      <ambientLight intensity={isDay ? 0.45 : 0.55} color={isDay ? '#fff8ee' : '#e4ecff'} />
      <directionalLight
        position={[12, 18, 8]}
        intensity={isDay ? 1.25 : 0.7}
        color={isDay ? '#fff4e0' : '#eef3ff'}
        castShadow
      />
      <GreenYard />
      <PatientNeighborhood />
      <YardStreetLights night={!isDay} />
      <IndoorAisle />
      <SimTick runtime={runtime} input={input} onChange={onChange} />
      <CameraRig mode={cameraMode} runtime={runtime} />
      <YardCrew />
      <RoadsideScenery trees={YARD_TREES} buildings={[]} />
      <PackagesAndPeople key={layoutVersion} runtime={runtime} />
      <Trolleys key={`pieces-${layoutVersion}`} runtime={runtime} />
      <DebrisShards runtime={runtime} />
      <RoadBoxes runtime={runtime} />
      <Suspense fallback={null}>
        <CartRig runtime={runtime} />
      </Suspense>
      <PedestrianCrossing runtime={runtime} />
      <Suspense fallback={null}>
        <BloodPool runtime={runtime} />
        <FallenWalker runtime={runtime} />
        <ArrivalDriver runtime={runtime} />
      </Suspense>
    </>
  );
}
