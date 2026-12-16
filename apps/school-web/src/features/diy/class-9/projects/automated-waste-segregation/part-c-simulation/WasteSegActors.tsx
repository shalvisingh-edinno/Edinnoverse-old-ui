'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef } from 'react';
import { Html, Text, useAnimations } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { resolveModelUrl, useDiyGltf } from '@/features/diy/shared/models';
import { fitGltfClone } from '@/features/diy/shared/simulation/environment/gltfFit';
import { WASTE_SEG_MODELS, RESIDENT_WALKERS } from './wasteSegAssets';
import {
  LAYOUT,
  BIN_CAPACITY,
  PICKUP_THRESHOLD,
  type WasteSample,
  type WasteSegPhase,
} from './wasteSegRuntime';

const CARDBOARD = '#c4a574';
const CARDBOARD_DARK = '#a8845a';

function applyBananaYellow(root: THREE.Object3D) {
  /** Force ripe-banana yellow — texture when present, solid yellow otherwise. */
  const peel = new THREE.Color('#f2c94c');
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const next = mats.map((mat) => {
      const src = mat as THREE.MeshStandardMaterial;
      const hasMap = Boolean(src.map);
      const m = new THREE.MeshStandardMaterial({
        color: hasMap ? new THREE.Color('#ffffff') : peel.clone(),
        map: src.map ?? null,
        normalMap: null,
        roughnessMap: null,
        metalnessMap: null,
        aoMap: null,
        emissiveMap: null,
        roughness: 0.58,
        metalness: 0,
        side: THREE.DoubleSide,
      });
      if (m.map) {
        m.map.colorSpace = THREE.SRGBColorSpace;
        m.map.needsUpdate = true;
      }
      // Extra yellow warmth so it never reads gray under ACES.
      if (!hasMap) {
        m.emissive = peel.clone().multiplyScalar(0.15);
      } else {
        m.color = new THREE.Color('#ffe566');
      }
      m.needsUpdate = true;
      return m;
    });
    mesh.material = next.length === 1 ? next[0]! : next;
  });
}

function useFitted(url: string, longest: number) {
  const { scene } = useDiyGltf(resolveModelUrl(url));
  const isBanana = /peeled_banana/i.test(url);
  return useMemo(() => {
    const clone = fitGltfClone(scene, longest, {
      castShadow: true,
      receiveShadow: true,
    });
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        const m = mat as THREE.MeshStandardMaterial;
        if (m.map) {
          m.map.colorSpace = THREE.SRGBColorSpace;
          m.map.needsUpdate = true;
        }
        if (m.emissiveMap) {
          m.emissiveMap.colorSpace = THREE.SRGBColorSpace;
          m.emissiveMap.needsUpdate = true;
        }
        // Specular leftovers can wash color to gray — neutralize.
        m.metalness = Math.min(m.metalness ?? 0, 0.05);
        m.roughness = Math.max(m.roughness ?? 0.5, 0.45);
        m.needsUpdate = true;
      }
    });
    if (isBanana) applyBananaYellow(clone);
    return clone;
  }, [scene, longest, isBanana]);
}

function BinFillItem({ sample, index }: { sample: WasteSample; index: number }) {
  const model = useFitted(sample.modelUrl, Math.min(sample.fit * 0.34, 0.34));
  const col = index % 2;
  const row = Math.floor(index / 2) % 2;
  const layer = Math.floor(index / 4);
  const ox = (col - 0.5) * 0.12;
  const oz = (row - 0.5) * 0.1;
  const oy = 0.08 + layer * 0.11;
  return (
    <primitive
      object={model}
      position={[ox, oy, oz]}
      rotation={[0.1 * (index % 3), index * 0.4, 0.05]}
    />
  );
}

/** Pieces thrown after the bin is full — they stay on the ground in front of it. */
function OverflowScatter({
  items,
  position,
}: {
  items: WasteSample[];
  position: [number, number, number];
}) {
  const spilled = items.slice(BIN_CAPACITY);
  if (spilled.length === 0) return null;
  return (
    <group position={position}>
      {spilled.map((sample, i) => (
        <group
          key={`${sample.id}-out-${i}`}
          position={[(i % 2) * 0.26 - 0.08, 0, Math.floor(i / 2) * 0.2]}
        >
          <BinFillItem sample={sample} index={i} />
        </group>
      ))}
    </group>
  );
}

function BinExtraFill({ kind }: { kind: 'wet' | 'dry' }) {
  const wet = kind === 'wet';
  const bulk = wet ? WASTE_SEG_MODELS.foodGarbage : WASTE_SEG_MODELS.trashPile;
  const scrap = wet ? WASTE_SEG_MODELS.trashScan : WASTE_SEG_MODELS.trashBox;
  const bit = wet ? WASTE_SEG_MODELS.banana : WASTE_SEG_MODELS.trashBox;

  const a = useFitted(bulk, 0.4);
  const b = useFitted(scrap, 0.3);
  const c = useFitted(bit, wet ? 0.26 : 0.24);
  const d = useFitted(bulk, 0.32);
  const e = useFitted(scrap, 0.26);

  return (
    <group>
      <primitive object={a} position={[0, 0.06, 0]} />
      <primitive object={b} position={[-0.08, 0.14, 0.05]} rotation={[0.1, 0.4, 0]} />
      <primitive object={c} position={[0.08, 0.15, -0.04]} rotation={[0.08, -0.5, 0]} />
      <primitive object={d} position={[0.02, 0.22, 0.02]} rotation={[0.12, 0.2, 0]} />
      <primitive object={e} position={[-0.04, 0.26, -0.05]} rotation={[0.15, -0.3, 0.05]} />
    </group>
  );
}

/** Small green / blue bins — lids open so waste inside is always visible. */
function ModelBin({
  color,
  label,
  position,
  items,
  kind,
  fillPct,
  pickupWarn,
}: {
  color: string;
  label: string;
  position: [number, number, number];
  items: WasteSample[];
  kind: 'wet' | 'dry';
  fillPct: number;
  pickupWarn?: boolean;
}) {
  const showPile = fillPct > 0 || items.length > 0;
  const packed = fillPct >= 100;
  // Three throws reach the rim. Width stays inside the walls.
  const heapY = 0.5 + (fillPct / 100) * (packed ? 1.15 : 0.85);
  const heapXZ = 0.62 + (fillPct / 100) * 0.2;
  return (
    <group position={position}>
      {/* Floor */}
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <boxGeometry args={[0.4, 0.04, 0.36]} />
        <meshStandardMaterial color="#111827" roughness={0.95} />
      </mesh>
      {/* Four walls — hollow so fill is visible from above / front */}
      <mesh position={[0, 0.22, -0.17]} castShadow>
        <boxGeometry args={[0.42, 0.4, 0.03]} />
        <meshStandardMaterial color={color} roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.22, 0.17]} castShadow>
        <boxGeometry args={[0.42, 0.4, 0.03]} />
        <meshStandardMaterial color={color} roughness={0.55} />
      </mesh>
      <mesh position={[-0.195, 0.22, 0]} castShadow>
        <boxGeometry args={[0.03, 0.4, 0.34]} />
        <meshStandardMaterial color={color} roughness={0.55} />
      </mesh>
      <mesh position={[0.195, 0.22, 0]} castShadow>
        <boxGeometry args={[0.03, 0.4, 0.34]} />
        <meshStandardMaterial color={color} roughness={0.55} />
      </mesh>
      {/* Open lid tilted back */}
      <group position={[0, 0.42, -0.18]} rotation={[-1.05, 0, 0]}>
        <mesh position={[0, 0.01, -0.16]} castShadow>
          <boxGeometry args={[0.42, 0.02, 0.34]} />
          <meshStandardMaterial color={color} roughness={0.5} />
        </mesh>
      </group>
      {/* Label */}
      <mesh position={[0, 0.26, 0.185]} castShadow>
        <boxGeometry args={[0.26, 0.12, 0.01]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.7} />
      </mesh>
      <Text
        position={[0, 0.26, 0.195]}
        fontSize={0.05}
        color={color}
        anchorX="center"
        anchorY="middle"
      >
        {label}
      </Text>
      <Text
        position={[0, 0.58, 0.05]}
        fontSize={0.07}
        color={pickupWarn ? '#fbbf24' : '#f8fafc'}
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.006}
        outlineColor="#0f172a"
      >
        {`${Math.round(fillPct)}%`}
      </Text>
      {/* Waste pile — larger so a full compartment looks packed */}
      {showPile ? (
        <Suspense fallback={null}>
          <group position={[0, 0.05, 0]} scale={[heapXZ, heapY, heapXZ]}>
            <BinExtraFill kind={kind} />
            {packed ? (
              <group position={[0.02, 0.2, 0]}>
                <BinExtraFill kind={kind} />
              </group>
            ) : null}
            {items.slice(0, BIN_CAPACITY).map((sample, i) => (
              <BinFillItem key={`${kind}-${sample.id}-${i}`} sample={sample} index={i} />
            ))}
          </group>
        </Suspense>
      ) : null}
    </group>
  );
}

/** Sensors and the flap. Their files must not hold the street behind the loading cover. */
function MachineElectronics({
  oled1,
  oled2,
  servoAngle,
}: {
  oled1: string;
  oled2: string;
  servoAngle: number;
}) {
  const us = useFitted(WASTE_SEG_MODELS.ultrasonic, 0.22);
  const soil = useFitted(WASTE_SEG_MODELS.soilModule, 0.2);
  const oled = useFitted(WASTE_SEG_MODELS.oled, 0.28);
  const arduino = useFitted(WASTE_SEG_MODELS.arduino, 0.32);
  const servo = useFitted(WASTE_SEG_MODELS.servo, 0.16);
  const flapRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (!flapRef.current) return;
    // 170° wet → tilt left (−), 10° dry → tilt right (+), 90° center
    const target = -((servoAngle - 90) * Math.PI) / 180;
    flapRef.current.rotation.z = THREE.MathUtils.lerp(flapRef.current.rotation.z, target, 0.14);
  });

  const W = 1.05;
  const D = 0.72;
  const H = 1.15;

  return (
    <>
      <group position={[0, H - 0.18, D / 2 + 0.02]} rotation={[0.1, 0, 0]}>
        <primitive object={us} />
      </group>
      <group position={[-0.38, 0.92, 0.15]} rotation={[0, 0.4, 0.15]}>
        <primitive object={soil} />
      </group>
      <group position={[0.28, 0.95, D / 2 + 0.03]}>
        <primitive object={oled} />
        {oled1 || oled2 ? (
          <Html transform position={[0, 0.06, 0.04]} scale={0.12} occlude={false}>
            <div
              style={{
                width: 140,
                height: 72,
                background: '#050505',
                color: '#6ee7b7',
                fontFamily: 'monospace',
                fontWeight: 800,
                fontSize: 16,
                lineHeight: 1.2,
                padding: 8,
                borderRadius: 4,
                border: '1px solid #334155',
                textAlign: 'center',
              }}
            >
              <div>{oled1}</div>
              <div style={{ fontSize: 20 }}>{oled2}</div>
            </div>
          </Html>
        ) : null}
      </group>
      <group position={[-W / 2 - 0.12, 0.72, 0.05]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, -0.12, 0]} castShadow>
          <boxGeometry args={[0.28, 0.04, 0.2]} />
          <meshStandardMaterial color="#44403c" />
        </mesh>
        <primitive object={arduino} />
      </group>
      <group position={[0.32, 0.72, 0]}>
        <primitive object={servo} rotation={[0, -Math.PI / 2, 0]} />
      </group>
      <group ref={flapRef} position={[0, 0.7, 0.05]}>
        <mesh position={[0, 0, 0]} castShadow>
          <boxGeometry args={[0.52, 0.025, 0.28]} />
          <meshStandardMaterial color="#4ade80" roughness={0.45} metalness={0.1} />
        </mesh>
        <mesh position={[0, 0.02, -0.12]}>
          <boxGeometry args={[0.52, 0.04, 0.02]} />
          <meshStandardMaterial color="#22c55e" />
        </mesh>
      </group>
    </>
  );
}

function CardboardSegregator({
  oled1,
  oled2,
  servoAngle,
  wetItems,
  dryItems,
  wetFill,
  dryFill,
  hideWetBin = false,
  hideDryBin = false,
  wetOutside = false,
  dryOutside = false,
}: {
  oled1: string;
  oled2: string;
  servoAngle: number;
  wetItems: WasteSample[];
  dryItems: WasteSample[];
  wetFill: number;
  dryFill: number;
  hideWetBin?: boolean;
  hideDryBin?: boolean;
  /** Full wet bin has been rolled out to the pickup pad. */
  wetOutside?: boolean;
  dryOutside?: boolean;
}) {
  const W = 1.05;
  const D = 0.72;
  const H = 1.15;

  return (
    <group position={LAYOUT.machine}>
      {/* —— Cardboard housing —— */}
      {/* Back wall */}
      <mesh position={[0, H / 2, -D / 2]} castShadow receiveShadow>
        <boxGeometry args={[W, H, 0.04]} />
        <meshStandardMaterial color={CARDBOARD} roughness={0.92} />
      </mesh>
      {/* Left wall */}
      <mesh position={[-W / 2, H / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.04, H, D]} />
        <meshStandardMaterial color={CARDBOARD_DARK} roughness={0.92} />
      </mesh>
      {/* Right wall */}
      <mesh position={[W / 2, H / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.04, H, D]} />
        <meshStandardMaterial color={CARDBOARD_DARK} roughness={0.92} />
      </mesh>
      {/* Front upper panel (open lower half for bins) */}
      <mesh position={[0, 0.88, D / 2]} castShadow receiveShadow>
        <boxGeometry args={[W, 0.54, 0.04]} />
        <meshStandardMaterial color={CARDBOARD} roughness={0.92} />
      </mesh>
      {/* Front lower posts */}
      <mesh position={[-W / 2 + 0.04, 0.28, D / 2]} castShadow>
        <boxGeometry args={[0.06, 0.56, 0.04]} />
        <meshStandardMaterial color={CARDBOARD} roughness={0.92} />
      </mesh>
      <mesh position={[W / 2 - 0.04, 0.28, D / 2]} castShadow>
        <boxGeometry args={[0.06, 0.56, 0.04]} />
        <meshStandardMaterial color={CARDBOARD} roughness={0.92} />
      </mesh>
      {/* Mid shelf above bins */}
      <mesh position={[0, 0.58, 0]} castShadow receiveShadow>
        <boxGeometry args={[W - 0.06, 0.03, D - 0.08]} />
        <meshStandardMaterial color={CARDBOARD_DARK} roughness={0.9} />
      </mesh>
      {/* Shelf slot / chute opening */}
      <mesh position={[0, 0.58, 0.05]}>
        <boxGeometry args={[0.55, 0.04, 0.35]} />
        <meshStandardMaterial color="#2a2118" roughness={1} />
      </mesh>
      {/* Top deck around funnel */}
      <mesh position={[0, H, 0]} castShadow receiveShadow>
        <boxGeometry args={[W + 0.02, 0.03, D + 0.02]} />
        <meshStandardMaterial color={CARDBOARD} roughness={0.9} />
      </mesh>

      {/* —— Clear plastic funnel —— */}
      <mesh position={[0, H + 0.12, 0]} castShadow>
        <cylinderGeometry args={[0.28, 0.12, 0.28, 16, 1, true]} />
        <meshStandardMaterial
          color="#dbeafe"
          transparent
          opacity={0.45}
          roughness={0.15}
          metalness={0.1}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[0, H + 0.26, 0]}>
        <torusGeometry args={[0.28, 0.018, 8, 24]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.4} roughness={0.35} />
      </mesh>
      {/* Funnel neck into chamber */}
      <mesh position={[0, H - 0.02, 0]}>
        <cylinderGeometry args={[0.12, 0.12, 0.08, 12]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.4} transparent opacity={0.7} />
      </mesh>

      <Suspense fallback={null}>
        <MachineElectronics oled1={oled1} oled2={oled2} servoAngle={servoAngle} />
      </Suspense>

      {/* —— Wet (left) / Dry (right) bins —— */}
      {!hideWetBin && !wetOutside ? (
        <ModelBin
          color="#22c55e"
          label="Wet"
          position={LAYOUT.wetBinLocal}
          items={wetItems}
          kind="wet"
          fillPct={wetFill}
          pickupWarn={wetFill >= PICKUP_THRESHOLD}
        />
      ) : (
        <mesh position={[LAYOUT.wetBinLocal[0], 0.02, LAYOUT.wetBinLocal[2]]} receiveShadow>
          <boxGeometry args={[0.4, 0.03, 0.36]} />
          <meshStandardMaterial color="#44403c" roughness={0.95} />
        </mesh>
      )}
      {!hideDryBin && !dryOutside ? (
        <ModelBin
          color="#2563eb"
          label="Dry"
          position={LAYOUT.dryBinLocal}
          items={dryItems}
          kind="dry"
          fillPct={dryFill}
          pickupWarn={dryFill >= PICKUP_THRESHOLD}
        />
      ) : (
        <mesh position={[LAYOUT.dryBinLocal[0], 0.02, LAYOUT.dryBinLocal[2]]} receiveShadow>
          <boxGeometry args={[0.4, 0.03, 0.36]} />
          <meshStandardMaterial color="#44403c" roughness={0.95} />
        </mesh>
      )}
      <OverflowScatter
        items={wetItems}
        position={[LAYOUT.wetBinLocal[0], 0, LAYOUT.wetBinLocal[2] + 0.52]}
      />
      <OverflowScatter
        items={dryItems}
        position={[LAYOUT.dryBinLocal[0], 0, LAYOUT.dryBinLocal[2] + 0.52]}
      />
    </group>
  );
}

function useGroundedCharacter(url: string, targetHeight: number) {
  const { scene } = useDiyGltf(resolveModelUrl(url));
  return useMemo(() => {
    const clone = skeletonClone(scene);
    // Preserve authoring scales (e.g. Sketchfab 0.044) — never replace with setScalar.
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const height = Math.max(size.y, 0.001);
    clone.scale.multiplyScalar(targetHeight / height);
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

/** Garbage stays in the bin — used while it is carried and after it lands in the truck. */
function FullBinLoad({ kind, compact = false }: { kind: 'wet' | 'dry'; compact?: boolean }) {
  const s = compact ? 0.72 : 1;
  return (
    <group position={[0, compact ? 0.1 : 0.08, 0]} scale={[0.82 * s, compact ? 0.7 : 1.05, 0.82 * s]}>
      <BinExtraFill kind={kind} />
      <group position={[0.02, 0.16, 0]} scale={0.9}>
        <BinExtraFill kind={kind} />
      </group>
    </group>
  );
}

function TruckBayBin({ kind, position }: { kind: 'wet' | 'dry'; position: [number, number, number] }) {
  const color = kind === 'wet' ? '#22c55e' : '#2563eb';
  return (
    <group position={position}>
      <mesh position={[0, 0.16, 0]} castShadow>
        <boxGeometry args={[0.32, 0.28, 0.28]} />
        <meshStandardMaterial color={color} roughness={0.55} />
      </mesh>
      <FullBinLoad kind={kind} compact />
    </group>
  );
}

function CollectionTruck({
  x,
  z,
  visible,
  wetLoaded,
  dryLoaded,
}: {
  x: number;
  z: number;
  visible: boolean;
  wetLoaded?: boolean;
  dryLoaded?: boolean;
}) {
  const truck = useGroundedCharacter(WASTE_SEG_MODELS.dumpTruck, 2.05);
  if (!visible) return null;
  return (
    <group position={[x, 0, z]} rotation={[0, Math.PI, 0]}>
      <primitive object={truck} />
      {/* Divider down the bed so wet and dry never share one pile. */}
      <mesh position={[0, 1.05, -1.05]} castShadow>
        <boxGeometry args={[0.045, 0.62, 1.15]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.35} roughness={0.4} />
      </mesh>
      {wetLoaded ? <TruckBayBin kind="wet" position={[-0.38, 0.78, -1.05]} /> : null}
      {dryLoaded ? <TruckBayBin kind="dry" position={[0.38, 0.78, -1.05]} /> : null}
    </group>
  );
}

function fitMixamoCharacter(scene: THREE.Object3D, targetHeight: number, hideProps = false) {
  const clone = skeletonClone(scene);
  clone.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(clone);
  const size = box.getSize(new THREE.Vector3());
  const height = Math.max(size.y, 0.001);
  clone.scale.multiplyScalar(targetHeight / height);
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
    if (hideProps) {
      const skinned = mesh as THREE.SkinnedMesh;
      if (!skinned.isSkinnedMesh) mesh.visible = false;
    }
  });
  return clone;
}

function MixamoClipActor({
  url,
  active,
  loop,
  playKey = 0,
  hideProps = false,
  showWhenIdle = false,
  onReady,
}: {
  url: string;
  active: boolean;
  loop: boolean;
  playKey?: number;
  hideProps?: boolean;
  /** Keep mesh visible without playing (stopped near bin). */
  showWhenIdle?: boolean;
  /** Fired once the fitted rig is built — lets a parent find bones (e.g. hand). */
  onReady?: (root: THREE.Object3D) => void;
}) {
  const modelRoot = useRef<THREE.Group>(null);
  const { scene, animations } = useDiyGltf(resolveModelUrl(url));
  const person = useMemo(
    () => fitMixamoCharacter(scene, 2.0, hideProps),
    [scene, hideProps],
  );
  const { actions, names, mixer } = useAnimations(animations, modelRoot);
  const lastPlayKey = useRef(playKey);

  useEffect(() => {
    onReady?.(person);
  }, [person, onReady]);

  useEffect(() => {
    const preferred =
      actions[names[0] ?? ''] ??
      actions['Armature|mixamo.com|Layer0'] ??
      Object.values(actions).find(Boolean) ??
      null;

    if (!active) {
      Object.values(actions).forEach((action) => {
        if (!action) return;
        action.fadeOut(0.12);
        action.setEffectiveWeight(0);
      });
      // Freeze at bind / start pose so idle does not look mid-stride.
      if (showWhenIdle && preferred && mixer) {
        preferred.reset();
        preferred.time = 0;
        preferred.enabled = true;
        preferred.setEffectiveWeight(1);
        preferred.play();
        preferred.paused = true;
        mixer.setTime(0);
        mixer.update(0);
      }
      return () => {
        preferred?.stop();
      };
    }

    Object.values(actions).forEach((action) => {
      if (!action || action === preferred) return;
      action.fadeOut(0.1);
      action.setEffectiveWeight(0);
    });
    if (!preferred) return;

    const restarted = lastPlayKey.current !== playKey;
    lastPlayKey.current = playKey;

    preferred.paused = false;
    preferred.enabled = true;
    preferred.setEffectiveWeight(1);
    preferred.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
    preferred.clampWhenFinished = !loop;
    preferred.timeScale = 1;
    if (restarted || !preferred.isRunning()) {
      preferred.reset();
      preferred.time = 0;
      preferred.fadeIn(0.12).play();
    } else if (!preferred.isRunning()) {
      preferred.fadeIn(0.12).play();
    }

    return () => {
      preferred.fadeOut(0.08);
    };
  }, [actions, active, loop, mixer, names, playKey, showWhenIdle]);

  // Keep the rig mounted — toggling null causes a one-frame pop between walk/idle/throw.
  return (
    <group ref={modelRoot} visible={active || showWhenIdle}>
      <primitive object={person} />
    </group>
  );
}

/** Find the RightHand bone inside a fitted Mixamo rig (ignores finger sub-bones). */
function findRightHandBone(root: THREE.Object3D): THREE.Object3D | null {
  let found: THREE.Object3D | null = null;
  root.traverse((child) => {
    if (found) return;
    const name = child.name.toLowerCase();
    if (
      name.includes('righthand') &&
      !name.includes('index') &&
      !name.includes('thumb') &&
      !name.includes('pinky') &&
      !name.includes('ring') &&
      !name.includes('middle')
    ) {
      found = child;
    }
  });
  return found;
}

/**
 * Bin that is physically glued to the worker's hand bone while carried, so
 * there is zero lag between the pick-up animation and the bin's position —
 * every frame it reads the bone's live world transform. On release it keeps
 * moving from wherever the hand last placed it, in a short ballistic arc.
 * While walking with a bin, `followWorld` keeps it at the worker's side
 * (walk clip has no shared hand bone with the pull clip).
 */
function CarriedBin({
  visible,
  kind,
  phase,
  groundPos,
  handBoneRef,
  releaseTarget,
  followWorld = null,
  useHand = true,
}: {
  visible: boolean;
  kind: 'wet' | 'dry';
  phase: 'ground' | 'carry' | 'released';
  groundPos: [number, number, number];
  handBoneRef: { current: THREE.Object3D | null };
  releaseTarget: [number, number, number];
  followWorld?: [number, number, number] | null;
  useHand?: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const releaseState = useRef<{ start: THREE.Vector3; t0: number } | null>(null);
  const scratchPos = useRef(new THREE.Vector3());

  useEffect(() => {
    if (phase !== 'released') releaseState.current = null;
  }, [phase]);

  useFrame(() => {
    const g = groupRef.current;
    if (!g || !visible) return;

    if (phase === 'ground') {
      g.position.set(groundPos[0], groundPos[1], groundPos[2]);
      return;
    }

    if (phase === 'carry') {
      if (useHand) {
        const hand = handBoneRef.current;
        if (hand) {
          hand.updateWorldMatrix(true, false);
          hand.getWorldPosition(scratchPos.current);
          // Grip offset — sits just below/forward of the hand, not spun with the wrist.
          g.position.set(
            scratchPos.current.x,
            scratchPos.current.y - 0.16,
            scratchPos.current.z + 0.05,
          );
          return;
        }
      }
      if (followWorld) {
        g.position.set(followWorld[0], followWorld[1], followWorld[2]);
      }
      return;
    }

    // released — ballistic hand-off from wherever it was when we let go.
    if (!releaseState.current) {
      releaseState.current = { start: g.position.clone(), t0: performance.now() };
    }
    const { start, t0 } = releaseState.current;
    const t = Math.min(1, (performance.now() - t0) / 480);
    const ease = t * t * (3 - 2 * t);
    g.position.set(
      start.x + (releaseTarget[0] - start.x) * ease,
      start.y + (releaseTarget[1] - start.y) * ease + Math.sin(t * Math.PI) * 0.85,
      start.z + (releaseTarget[2] - start.z) * ease,
    );
  });

  if (!visible) return null;
  const color = kind === 'wet' ? '#22c55e' : '#2563eb';
  return (
    <group ref={groupRef} position={groundPos}>
      <mesh position={[0, 0.22, 0]} castShadow>
        <boxGeometry args={[0.38, 0.4, 0.34]} />
        <meshStandardMaterial color={color} roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.44, -0.05]} castShadow rotation={[-0.4, 0, 0]}>
        <boxGeometry args={[0.38, 0.04, 0.3]} />
        <meshStandardMaterial color={color} roughness={0.5} />
      </mesh>
      <FullBinLoad kind={kind} />
      <Text
        position={[0, 0.28, 0.18]}
        fontSize={0.06}
        color="#f8fafc"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.004}
        outlineColor="#0f172a"
      >
        {kind === 'wet' ? 'WET' : 'DRY'}
      </Text>
    </group>
  );
}

/**
 * Clearance worker:
 * - walk  → Walking.glb looping
 * - idle  → Pull Plant GLB frozen at t=0 (true stand — not mid-stride)
 * - throw → Pull Plant GLB playing once, hand bone carries the bin live
 */
function ClearanceWorker({
  x,
  z,
  visible,
  pose,
  playKey,
  facingYaw = Math.PI,
  binVisible,
  binKind,
  binPhase,
  binGroundPos,
  binReleaseTarget,
}: {
  x: number;
  z: number;
  visible: boolean;
  pose: 'walk' | 'idle' | 'throw';
  playKey: number;
  facingYaw?: number;
  binVisible: boolean;
  binKind: 'wet' | 'dry';
  binPhase: 'ground' | 'carry' | 'released';
  binGroundPos: [number, number, number];
  binReleaseTarget: [number, number, number];
}) {
  const handBoneRef = useRef<THREE.Object3D | null>(null);
  const handlePullPlantReady = useCallback((root: THREE.Object3D) => {
    handBoneRef.current = findRightHandBone(root);
  }, []);

  // Carry-at-side while walking back to the truck gate (walk clip ≠ pull hand bone).
  const carryFollow: [number, number, number] | null =
    binPhase === 'carry' && pose === 'walk'
      ? [
          x + Math.sin(facingYaw) * 0.32,
          1.05,
          z + Math.cos(facingYaw) * 0.32,
        ]
      : null;

  // Keep walk/throw GLBs mounted even when hidden — mounting them only on
  // Call Pickup re-triggers LoadingManager and used to reopen the % cover.
  return (
    <>
      <group position={[x, 0, z]} rotation={[0, facingYaw, 0]} visible={visible}>
        <MixamoClipActor
          url={WASTE_SEG_MODELS.walking}
          active={visible && pose === 'walk'}
          loop
          playKey={playKey}
        />
        <MixamoClipActor
          url={WASTE_SEG_MODELS.pullPlant}
          active={visible && pose === 'throw'}
          loop={false}
          playKey={playKey}
          hideProps
          showWhenIdle={visible && pose === 'idle'}
          onReady={handlePullPlantReady}
        />
        {visible ? (
          <Html position={[0, 2.25, 0]} center distanceFactor={12} occlude={false}>
            <div
              style={{
                padding: '3px 8px',
                borderRadius: 6,
                background:
                  pose === 'throw'
                    ? 'rgba(251,191,36,0.95)'
                    : pose === 'walk'
                      ? 'rgba(34,197,94,0.9)'
                      : 'rgba(15,23,42,0.88)',
                color: pose === 'idle' ? '#f8fafc' : '#052e16',
                fontSize: 10,
                fontWeight: 800,
                whiteSpace: 'nowrap',
              }}
            >
              {pose === 'walk'
                ? 'Walking…'
                : pose === 'throw'
                  ? 'Lifting & throwing…'
                  : 'Ready'}
            </div>
          </Html>
        ) : null}
      </group>
      <CarriedBin
        visible={visible && binVisible}
        kind={binKind}
        phase={binPhase}
        groundPos={binGroundPos}
        handBoneRef={handBoneRef}
        releaseTarget={binReleaseTarget}
        followWorld={carryFollow}
        useHand={binPhase === 'carry' && pose === 'throw'}
      />
    </>
  );
}

function SceneBanner({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <Html position={[LAYOUT.machine[0], 2.85, LAYOUT.machine[2]]} center distanceFactor={14} occlude={false}>
      <div
        style={{
          minWidth: 220,
          maxWidth: 320,
          padding: '10px 14px',
          borderRadius: 12,
          background: 'rgba(15,23,42,0.92)',
          color: '#fef3c7',
          fontSize: 13,
          fontWeight: 800,
          textAlign: 'center',
          lineHeight: 1.35,
          border: '1px solid rgba(251,191,36,0.55)',
          boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
        }}
      >
        {text}
      </div>
    </Html>
  );
}

function WasteItemMesh({
  sample,
  position,
  scale = 1,
}: {
  sample: WasteSample;
  position?: [number, number, number];
  scale?: number;
}) {
  const model = useFitted(sample.modelUrl, Math.min(sample.fit * 0.55, 0.4) * scale);
  return <primitive object={model} position={position ?? [0, 0, 0]} />;
}

const RESIDENT_HEIGHT = 1.78;

/** Drop root locomotion so the parent group owns path translation. */
function toInPlaceWalkClip(clip: THREE.AnimationClip) {
  return new THREE.AnimationClip(
    'walk',
    clip.duration,
    clip.tracks
      .filter((t) => {
        if (!/\.position$/i.test(t.name)) return true;
        return !/(^|\.|:|_)(hips|hip|root|armature|pelvis|mixamorigHips)(\.|$)/i.test(t.name);
      })
      .map((t) => t.clone()),
  );
}

function prepareMuseumResident(source: THREE.Object3D, height: number) {
  const root = skeletonClone(source);
  root.position.set(0, 0, 0);
  root.rotation.set(0, 0, 0);
  root.scale.set(1, 1, 1);
  root.updateMatrixWorld(true);

  let box = new THREE.Box3().setFromObject(root);
  let size = box.getSize(new THREE.Vector3());
  if (size.z > size.y * 1.35) {
    root.rotation.x = -Math.PI / 2;
    root.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(root);
    size = box.getSize(new THREE.Vector3());
  }

  root.scale.setScalar(height / Math.max(size.y, 0.01));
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
    mesh.frustumCulled = false;
  });
  return root;
}

const FINGER_BONE = /thumb|index|middle|ring|pinky|finger|end$/;

/** Right-hand bone across Mixamo, Biped ("Bip01 R Hand") and `hand_r` style rigs. */
function findResidentHandBone(root: THREE.Object3D): THREE.Object3D | null {
  let hand: THREE.Object3D | null = null;
  let forearm: THREE.Object3D | null = null;
  root.traverse((child) => {
    if (hand) return;
    const n = child.name.toLowerCase().replace(/mixamorig/g, '').replace(/[^a-z0-9]/g, '');
    if (!n || FINGER_BONE.test(n)) return;
    if (/righthand|handright|handr\d*$|rhand|bip\d*rhand/.test(n) && !/lefthand|lhand/.test(n)) {
      hand = child;
      return;
    }
    if (!forearm && /rightforearm|forearmr|rforearm|lowerarmr|rightlowerarm/.test(n)) {
      forearm = child;
    }
  });
  if (hand) return hand;
  if (!forearm) return null;
  // Wrist is the forearm's first bone child.
  const wrist = (forearm as THREE.Object3D).children.find((c) => (c as THREE.Bone).isBone);
  return wrist ?? forearm;
}

/** Last world position of the held waste — the throw arc starts here. */
export const residentHeldWasteWorld = {
  valid: false,
  position: new THREE.Vector3(),
};

/** Waste item hung just under the resident's palm, following the arm swing. */
function ResidentHeldWaste({
  sample,
  handBoneRef,
  bodyRef,
}: {
  sample: WasteSample;
  handBoneRef: { current: THREE.Object3D | null };
  bodyRef: { current: THREE.Object3D | null };
}) {
  const groupRef = useRef<THREE.Group>(null);
  const model = useFitted(sample.modelUrl, Math.min(sample.fit * 0.55, 0.4) * 1.1);
  const itemHeight = useMemo(() => {
    const box = new THREE.Box3().setFromObject(model);
    return Number.isFinite(box.max.y) ? box.max.y - box.min.y : 0.2;
  }, [model]);
  const handWorld = useRef(new THREE.Vector3());
  const bodyQuat = useRef(new THREE.Quaternion());

  useFrame(() => {
    const g = groupRef.current;
    const hand = handBoneRef.current;
    const body = bodyRef.current;
    if (!g || !body) return;
    if (hand) {
      hand.updateWorldMatrix(true, false);
      hand.getWorldPosition(handWorld.current);
    } else {
      // No hand bone — right side, hand height.
      handWorld.current.set(-0.24, 0.86, 0.04);
      body.localToWorld(handWorld.current);
    }
    // Top of the item sits in the fingers, a few cm under the wrist.
    handWorld.current.y -= itemHeight * 0.85 + 0.05;
    residentHeldWasteWorld.position.copy(handWorld.current);
    residentHeldWasteWorld.valid = true;
    if (g.parent) {
      g.parent.updateWorldMatrix(true, false);
      g.parent.worldToLocal(handWorld.current);
    }
    g.position.copy(handWorld.current);
    body.getWorldQuaternion(bodyQuat.current);
    g.quaternion.copy(bodyQuat.current);
  });

  return (
    <group ref={groupRef}>
      <primitive object={model} />
    </group>
  );
}

/** People who do not appear anywhere else in this simulation. */
const BUILDING_NEIGHBORS = [
  { url: WASTE_SEG_MODELS.neighborGirl, x: 10.4, z: 4.4, yaw: -2.1, height: 1.62 },
  { url: WASTE_SEG_MODELS.neighborMan, x: -10.2, z: 3.2, yaw: 0.7, height: 1.72 },
  { url: WASTE_SEG_MODELS.neighborPhone, x: 9.8, z: -3.6, yaw: -1.4, height: 1.7 },
] as const;

function NearbyPerson({
  url,
  x,
  z,
  yaw,
  height,
}: {
  url: string;
  x: number;
  z: number;
  yaw: number;
  height: number;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const { scene, animations } = useDiyGltf(resolveModelUrl(url));
  const model = useMemo(() => {
    const clone = skeletonClone(scene);
    clone.updateMatrixWorld(true);
    const box0 = new THREE.Box3().setFromObject(clone);
    const size0 = box0.getSize(new THREE.Vector3());
    clone.scale.setScalar(height / Math.max(size0.y, 0.01));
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
    });
    return clone;
  }, [height, scene]);
  const clips = useMemo(
    () =>
      (animations ?? [])
        .filter((clip) => clip.duration > 0.05)
        .map(
          (clip) =>
            new THREE.AnimationClip(
              clip.name || 'idle',
              clip.duration,
              clip.tracks.filter((track) => {
                if (!/\.position$/i.test(track.name)) return true;
                return !/(^|\.|:|_)(hips|hip|root|armature|pelvis|mixamorigHips)(\.|$)/i.test(track.name);
              }),
            ),
        ),
    [animations],
  );
  const { actions } = useAnimations(clips, rootRef);

  useEffect(() => {
    const action = Object.values(actions).find(Boolean);
    if (!action) return;
    action.reset().fadeIn(0.15).play();
    action.setLoop(THREE.LoopRepeat, Infinity);
    return () => {
      action.fadeOut(0.1);
    };
  }, [actions]);

  return (
    <group ref={rootRef} position={[x, 0, z]} rotation={[0, yaw, 0]}>
      <primitive object={model} />
    </group>
  );
}

function BuildingNeighbors() {
  return (
    <>
      {BUILDING_NEIGHBORS.map((person) => (
        <NearbyPerson key={person.url} {...person} />
      ))}
    </>
  );
}

/** Society resident — museum walking man; cycles modelUrl one-by-one per throw. */
export function WasteSegResident({
  modelUrl,
  x,
  z,
  walking,
  carrying,
  throwing = false,
  sample,
}: {
  modelUrl: string;
  x: number;
  z: number;
  walking: boolean;
  carrying: boolean;
  throwing?: boolean;
  sample: WasteSample | null;
}) {
  const group = useRef<THREE.Group>(null);
  const modelRoot = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Object3D | null>(null);
  const rightForeArmRef = useRef<THREE.Object3D | null>(null);
  const handBoneRef = useRef<THREE.Object3D | null>(null);
  const armRest = useRef({
    arm: new THREE.Euler(),
    fore: new THREE.Euler(),
    captured: false,
  });
  const prev = useRef({ x, z });

  const { scene, animations } = useDiyGltf(resolveModelUrl(modelUrl));
  const person = useMemo(() => {
    const root = prepareMuseumResident(scene, RESIDENT_HEIGHT);
    rightArmRef.current = null;
    rightForeArmRef.current = null;
    root.traverse((child) => {
      if (/RightArm/i.test(child.name) && !/Fore/i.test(child.name)) {
        rightArmRef.current = child;
      }
      if (/RightForeArm/i.test(child.name)) {
        rightForeArmRef.current = child;
      }
    });
    handBoneRef.current = findResidentHandBone(root);
    return root;
  }, [scene]);

  const clips = useMemo(() => {
    const list = (animations ?? []).filter((c) => c.duration > 0.05);
    const walk =
      list.find((c) => /walk/i.test(c.name) && !/run|idle/i.test(c.name)) ??
      list.find((c) => /mixamo/i.test(c.name)) ??
      list[0];
    if (!walk) return [];
    return [toInPlaceWalkClip(walk)];
  }, [animations]);

  const { actions, mixer } = useAnimations(clips, modelRoot);

  useEffect(() => {
    const preferred = actions.walk ?? Object.values(actions)[0];
    if (!preferred || !mixer) return;

    preferred.enabled = true;
    preferred.setEffectiveWeight(1);
    preferred.setLoop(THREE.LoopRepeat, Infinity);
    preferred.timeScale = walking ? 0.9 : 1;

    if (walking) {
      preferred.paused = false;
      if (!preferred.isRunning()) preferred.reset().fadeIn(0.2).play();
    } else {
      preferred.reset();
      preferred.time = 0;
      preferred.play();
      preferred.paused = true;
      mixer.setTime(0);
      mixer.update(0);
    }

    return () => {
      preferred.fadeOut(0.12);
    };
  }, [actions, mixer, walking]);

  useFrame(() => {
    if (!group.current) return;
    group.current.position.x = x;
    group.current.position.z = z;
    const dx = x - prev.current.x;
    const dz = z - prev.current.z;
    if (walking && dx * dx + dz * dz > 1e-8) {
      group.current.rotation.y = Math.atan2(dx, dz);
    } else {
      group.current.rotation.y = Math.atan2(
        LAYOUT.machine[0] - x,
        LAYOUT.machine[2] - z,
      );
    }
    prev.current = { x, z };

    const arm = rightArmRef.current;
    const fore = rightForeArmRef.current;
    if (arm && fore) {
      if (throwing) {
        if (!armRest.current.captured) {
          armRest.current.arm.copy(arm.rotation);
          armRest.current.fore.copy(fore.rotation);
          armRest.current.captured = true;
        }
        arm.rotation.x = THREE.MathUtils.lerp(arm.rotation.x, armRest.current.arm.x - 0.85, 0.22);
        arm.rotation.z = THREE.MathUtils.lerp(arm.rotation.z, armRest.current.arm.z - 0.25, 0.22);
        fore.rotation.x = THREE.MathUtils.lerp(fore.rotation.x, armRest.current.fore.x - 0.4, 0.22);
      } else {
        armRest.current.captured = false;
      }
    }
  });

  return (
    <>
      <group ref={group} position={[x, 0, z]}>
        <group ref={modelRoot}>
          <primitive object={person} />
        </group>
      </group>
      {carrying && sample ? (
        <ResidentHeldWaste sample={sample} handBoneRef={handBoneRef} bodyRef={group} />
      ) : null}
    </>
  );
}

export interface WasteSegActorsProps {
  phase: WasteSegPhase;
  sample: WasteSample | null;
  wastePos: [number, number, number];
  wetOpen: boolean;
  dryOpen: boolean;
  wetItems: WasteSample[];
  dryItems: WasteSample[];
  wetFill: number;
  dryFill: number;
  oled1: string;
  oled2: string;
  servoAngle: number;
  showItem: boolean;
  residentX: number;
  residentZ: number;
  residentWalking: boolean;
  residentCarrying: boolean;
  residentThrowing?: boolean;
  /** Which museum walking man is bringing waste (cycles each disposal). */
  residentModelIndex?: number;
  /** Collection truck world XZ. */
  truckX?: number;
  truckZ?: number;
  truckVisible?: boolean;
  /** Bins already set into the split truck bed. */
  truckWetLoaded?: boolean;
  truckDryLoaded?: boolean;
  /** Bins stay on the machine until Call Waste Pickup. */
  binsRolledOut?: boolean;
  /** Pull-plant clearance worker. */
  clearanceVisible?: boolean;
  clearanceX?: number;
  clearanceZ?: number;
  clearancePlayKey?: number;
  clearanceYaw?: number;
  clearancePose?: 'walk' | 'idle' | 'throw';
  /** Lifted bin thrown into the truck — glued to the worker's hand while carried. */
  flyingBinKind?: 'wet' | 'dry' | null;
  flyingBinPhase?: 'ground' | 'carry' | 'released';
  flyingBinVisible?: boolean;
  /** Floating status over the machine. */
  sceneBanner?: string | null;
  /** Hide society resident during bin clearance. */
  hideResident?: boolean;
  /** Neighbours load after the street is on screen. */
  showNeighbors?: boolean;
}

export function WasteSegActors(props: WasteSegActorsProps) {
  const binKind: 'wet' | 'dry' = props.flyingBinKind === 'dry' ? 'dry' : 'wet';
  // Full bins roll out to the pickup pads — that's where the worker grabs them.
  const wetOutside = !!props.binsRolledOut && props.wetFill >= PICKUP_THRESHOLD;
  const dryOutside = !!props.binsRolledOut && props.dryFill >= PICKUP_THRESHOLD;
  const binGroundPos: [number, number, number] =
    binKind === 'wet'
      ? [LAYOUT.wetPickupPad[0], 0.32, LAYOUT.wetPickupPad[2]]
      : [LAYOUT.dryPickupPad[0], 0.32, LAYOUT.dryPickupPad[2]];
  const binReleaseTarget: [number, number, number] =
    binKind === 'wet' ? [...LAYOUT.truckBedWet] : [...LAYOUT.truckBedDry];

  // Free-flying waste after leaving the hand (throw arc / funnel / bin).
  const showFlying =
    !!props.sample &&
    props.showItem &&
    !props.residentCarrying &&
    (props.phase === 'throwing' ||
      props.phase === 'detecting' ||
      props.phase === 'checking' ||
      props.phase === 'sorting' ||
      props.phase === 'dropped');

  const hideWet = !!props.flyingBinVisible && props.flyingBinKind === 'wet';
  const hideDry = !!props.flyingBinVisible && props.flyingBinKind === 'dry';

  return (
    <>
      <CardboardSegregator
        oled1={props.oled1}
        oled2={props.oled2}
        servoAngle={props.servoAngle}
        wetItems={props.wetItems}
        dryItems={props.dryItems}
        wetFill={props.wetFill}
        dryFill={props.dryFill}
        hideWetBin={hideWet}
        hideDryBin={hideDry}
        wetOutside={wetOutside}
        dryOutside={dryOutside}
      />
      <Suspense fallback={null}>
        {!props.hideResident ? (
          <WasteSegResident
            key={RESIDENT_WALKERS[(props.residentModelIndex ?? 0) % RESIDENT_WALKERS.length]}
            modelUrl={RESIDENT_WALKERS[(props.residentModelIndex ?? 0) % RESIDENT_WALKERS.length]!}
            x={props.residentX}
            z={props.residentZ}
            walking={props.residentWalking}
            carrying={props.residentCarrying}
            throwing={!!props.residentThrowing}
            sample={props.sample}
          />
        ) : null}
      </Suspense>
      <SceneBanner text={props.sceneBanner ?? null} />
      {/* Later models stay in their own boundary so a truck or pile cannot blank the street. */}
      <Suspense fallback={null}>
        {wetOutside && !hideWet ? (
          <ModelBin
            color="#22c55e"
            label="Wet"
            position={LAYOUT.wetPickupPad}
            items={props.wetItems}
            kind="wet"
            fillPct={props.wetFill}
            pickupWarn
          />
        ) : null}
        {dryOutside && !hideDry ? (
          <ModelBin
            color="#2563eb"
            label="Dry"
            position={LAYOUT.dryPickupPad}
            items={props.dryItems}
            kind="dry"
            fillPct={props.dryFill}
            pickupWarn
          />
        ) : null}
        {props.truckVisible ? (
          <CollectionTruck
            x={props.truckX ?? LAYOUT.truckOff[0]}
            z={props.truckZ ?? LAYOUT.truckOff[2]}
            visible
            wetLoaded={props.truckWetLoaded}
            dryLoaded={props.truckDryLoaded}
          />
        ) : null}
        {props.clearanceVisible ? (
          <ClearanceWorker
            x={props.clearanceX ?? LAYOUT.clearanceWet[0]}
            z={props.clearanceZ ?? LAYOUT.clearanceWet[2]}
            visible
            pose={props.clearancePose ?? 'walk'}
            playKey={props.clearancePlayKey ?? 0}
            facingYaw={props.clearanceYaw ?? Math.PI}
            binVisible={!!props.flyingBinVisible}
            binKind={binKind}
            binPhase={props.flyingBinPhase ?? 'ground'}
            binGroundPos={binGroundPos}
            binReleaseTarget={binReleaseTarget}
          />
        ) : null}
        {props.showNeighbors ? <BuildingNeighbors /> : null}
        {showFlying && props.sample ? (
          <WasteItemMesh sample={props.sample} position={props.wastePos} />
        ) : null}
      </Suspense>
    </>
  );
}
