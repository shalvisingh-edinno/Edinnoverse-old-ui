'use client';

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useAnimations } from '@react-three/drei';

import * as THREE from 'three';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { resolveModelUrl } from '@/features/diy/shared/models';
import { fitGltfClone } from '@/features/diy/shared/simulation/environment/gltfFit';
import { COLOR_SORT_MODELS } from './colorSortAssets';
import {
  AMBIENT_WORKER_SPOTS,
  BELT,
  COLOR_HEX,
  CRATE_DROP_Y,
  CRATE_SPOTS,
  MODEL_FIT,
  PACKAGE_COLORS,
  PACKAGE_ON_BELT_Y,
  PAD_SPOTS,
  PUSHER,
  SENSOR_RAIL,
  SENSOR_SPOTS,
  WORKER_NEAR_MACHINE,
  type BucketCounts,
  type ColorSortStoryStep,
  type PackageColor,
} from './colorSortRuntime';
import { useDiyGltf } from '@/features/diy/shared/models';

/** Strong flat tint for colored packages on the belt. */
function tintPackage(root: THREE.Object3D, hex: string) {
  const color = new THREE.Color(hex);
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.frustumCulled = false;
    mesh.visible = true;
    const apply = (mat: THREE.Material) => {
      const next = mat.clone() as THREE.MeshStandardMaterial;
      if ('map' in next) next.map = null;
      if ('color' in next && next.color instanceof THREE.Color) {
        next.color.copy(color);
      }
      if ('emissive' in next) {
        next.emissive.copy(color).multiplyScalar(0.35);
      }
      if ('roughness' in next) next.roughness = 0.45;
      if ('metalness' in next) next.metalness = 0.05;
      next.transparent = false;
      next.opacity = 1;
      next.depthWrite = true;
      next.needsUpdate = true;
      return next;
    };
    if (Array.isArray(mesh.material)) {
      mesh.material = mesh.material.map(apply);
    } else if (mesh.material) {
      mesh.material = apply(mesh.material);
    }
  });
}

/**
 * Soft tint for the original plastic-crate GLB — keep maps / mesh look,
 * only nudge albedo toward red / green / blue.
 */
function tintCrate(root: THREE.Object3D, hex: string) {
  const tint = new THREE.Color(hex);
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const apply = (mat: THREE.Material) => {
      const next = mat.clone() as THREE.MeshStandardMaterial;
      // Keep original crate textures / lattice look from the GLB.
      if ('color' in next && next.color instanceof THREE.Color) {
        next.color.lerp(tint, 0.55);
      }
      if ('emissive' in next) {
        next.emissive.copy(tint).multiplyScalar(0.04);
      }
      next.needsUpdate = true;
      return next;
    };
    if (Array.isArray(mesh.material)) {
      mesh.material = mesh.material.map(apply);
    } else if (mesh.material) {
      mesh.material = apply(mesh.material);
    }
  });
}

function fitSkinnedClone(scene: THREE.Object3D, targetHeight: number) {
  const clone = skeletonClone(scene) as THREE.Object3D;
  clone.updateMatrixWorld(true);
  const box0 = new THREE.Box3().setFromObject(clone);
  const size0 = box0.getSize(new THREE.Vector3());
  const basis = size0.y > 0.05 ? size0.y : Math.max(size0.x, size0.y, size0.z, 0.01);
  const scale = targetHeight / basis;
  clone.scale.setScalar(scale);
  clone.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(clone);
  const center = box.getCenter(new THREE.Vector3());
  clone.position.x -= center.x;
  clone.position.z -= center.z;
  clone.position.y -= box.min.y;
  clone.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
  });
  return clone;
}

/** Bucket — original `plastic-crate.glb` mesh, soft color only. */
function CrateBin({ color }: { color: PackageColor }) {
  const { scene } = useDiyGltf(resolveModelUrl(COLOR_SORT_MODELS.plasticCrate));
  const model = useMemo(() => {
    const clone = fitGltfClone(scene, MODEL_FIT.crateLongest, {
      castShadow: true,
      receiveShadow: true,
    });
    // Stretch footprint so more packages fit on the floor of the crate.
    clone.scale.x *= 1.25;
    clone.scale.z *= 1.15;
    tintCrate(clone, COLOR_HEX[color]);
    return clone;
  }, [scene, color]);
  const spot = CRATE_SPOTS[color];
  return <primitive object={model} position={[spot.x, spot.y, spot.z]} />;
}

/** Silver T-slot rail spanning the three overhead sensors. */
function SensorRail() {
  return (
    <group position={[SENSOR_RAIL.x, SENSOR_RAIL.y, SENSOR_RAIL.z]}>
      <mesh castShadow>
        <boxGeometry args={[SENSOR_RAIL.length, 0.06, 0.06]} />
        <meshStandardMaterial color="#c0c7d1" metalness={0.75} roughness={0.28} />
      </mesh>
      {/* End posts down to belt frame */}
      {[-SENSOR_RAIL.length / 2 + 0.05, SENSOR_RAIL.length / 2 - 0.05].map((x) => (
        <mesh key={x} castShadow position={[x, -0.28, 0]}>
          <boxGeometry args={[0.04, 0.55, 0.04]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.6} roughness={0.35} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Overhead color sensor aimed straight down at the belt,
 * with a red detection beam like the reference.
 */
function OverheadSensor({ color, active }: { color: PackageColor; active: boolean }) {
  const { scene } = useDiyGltf(resolveModelUrl(COLOR_SORT_MODELS.colorSensor));
  const model = useMemo(
    () =>
      fitGltfClone(scene, MODEL_FIT.sensorLongest, {
        castShadow: true,
        receiveShadow: true,
        groundY: false,
      }),
    [scene],
  );
  const spot = SENSOR_SPOTS[color];
  const pad = PAD_SPOTS[color];
  const beamLen = Math.max(0.08, spot.y - pad.y - 0.05);
  const pulse = useRef(0);

  useFrame((_, dt) => {
    pulse.current += dt;
  });

  const intensity = active ? 1.1 + Math.sin(pulse.current * 10) * 0.25 : 0.55;

  return (
    <group position={[spot.x, spot.y, spot.z]}>
      {/* Clamp to rail */}
      <mesh castShadow position={[0, 0.04, 0]}>
        <boxGeometry args={[0.1, 0.05, 0.1]} />
        <meshStandardMaterial color="#64748b" metalness={0.5} roughness={0.35} />
      </mesh>
      <primitive object={model} position={[0, -0.02, 0]} rotation={[Math.PI / 2, 0, 0]} />
      {/* Red laser beam toward package / belt */}
      <mesh position={[0, -beamLen / 2, 0]}>
        <cylinderGeometry args={[0.008, 0.012, beamLen, 10]} />
        <meshStandardMaterial
          color="#ff2a2a"
          emissive="#ff2222"
          emissiveIntensity={intensity}
          transparent
          opacity={active ? 0.95 : 0.55}
          toneMapped={false}
        />
      </mesh>
      {/* Always mounted — mounting on sense changed numPointLights and recompiled every shader. */}
      <pointLight
        color="#ff4444"
        intensity={active ? 1.2 : 0}
        distance={1.4}
        position={[0, -0.15, 0]}
      />
    </group>
  );
}

/** Side pusher that knocks the package off into the matching bucket. */
function SidePusher({
  color,
  storyStep,
}: {
  color: PackageColor | null;
  storyStep: ColorSortStoryStep;
}) {
  const ref = useRef<THREE.Group>(null);
  const pad = color ? PAD_SPOTS[color] : PAD_SPOTS.green;
  const extending = storyStep === 'sorting' || storyStep === 'dropped';

  useFrame((_, dt) => {
    if (!ref.current) return;
    const targetZ = extending ? PUSHER.zExtend : PUSHER.zHome;
    ref.current.position.z = THREE.MathUtils.damp(ref.current.position.z, targetZ, 10, dt);
    ref.current.position.x = pad.x;
  });

  return (
    <group ref={ref} position={[pad.x, PUSHER.y, PUSHER.zHome]}>
      <mesh castShadow position={[0, 0, -0.12]}>
        <boxGeometry args={[0.12, 0.1, 0.28]} />
        <meshStandardMaterial color="#6b7280" metalness={0.55} roughness={0.3} />
      </mesh>
      <mesh castShadow position={[0, 0, 0.08]}>
        <boxGeometry args={[0.16, 0.14, 0.08]} />
        <meshStandardMaterial color="#9ca3af" metalness={0.45} roughness={0.35} />
      </mesh>
    </group>
  );
}

function ActivePackage({
  color,
  storyStep,
  onPhaseComplete,
}: {
  color: PackageColor;
  storyStep: ColorSortStoryStep;
  onPhaseComplete: (phase: ColorSortStoryStep) => void;
}) {
  const { scene } = useDiyGltf(resolveModelUrl(COLOR_SORT_MODELS.packageBox));
  const model = useMemo(() => {
    const clone = fitGltfClone(scene, MODEL_FIT.packageLongest, {
      castShadow: true,
      receiveShadow: true,
      groundY: false,
    });
    tintPackage(clone, COLOR_HEX[color]);
    clone.visible = true;
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) mesh.frustumCulled = false;
    });
    return clone;
  }, [scene, color]);

  const groupRef = useRef<THREE.Group>(null);
  const reportedRef = useRef<ColorSortStoryStep | null>(null);
  const senseTimerRef = useRef<number | null>(null);

  useEffect(() => {
    reportedRef.current = null;
    if (senseTimerRef.current != null) {
      window.clearTimeout(senseTimerRef.current);
      senseTimerRef.current = null;
    }
    if (groupRef.current) {
      groupRef.current.position.set(BELT.start.x, BELT.start.y, BELT.start.z);
      groupRef.current.rotation.set(0, 0, 0);
      groupRef.current.visible = true;
    }
  }, [color]);

  useEffect(() => {
    return () => {
      if (senseTimerRef.current != null) window.clearTimeout(senseTimerRef.current);
    };
  }, []);

  useFrame((_, dt) => {
    const g = groupRef.current;
    if (!g) return;
    g.visible = true;

    const pad = PAD_SPOTS[color];
    const crate = CRATE_SPOTS[color];
    const onPad = new THREE.Vector3(pad.x, PACKAGE_ON_BELT_Y, pad.z);
    const target = new THREE.Vector3(BELT.start.x, BELT.start.y, BELT.start.z);
    let speed = 0;

    if (storyStep === 'feeding') {
      target.copy(onPad);
      speed = 1.05;
    } else if (storyStep === 'sensing') {
      target.copy(onPad);
      speed = 0;
      if (reportedRef.current !== 'sensing') {
        reportedRef.current = 'sensing';
        senseTimerRef.current = window.setTimeout(() => onPhaseComplete('sensing'), 850);
      }
    } else if (storyStep === 'sorting') {
      target.set(pad.x, PACKAGE_ON_BELT_Y - 0.06, crate.z * 0.55);
      speed = 1.9;
    } else if (storyStep === 'dropped') {
      target.set(crate.x, CRATE_DROP_Y, crate.z);
      speed = 2.2;
    }

    if (speed > 0) {
      g.position.lerp(target, 1 - Math.exp(-speed * dt));
      if (g.position.distanceTo(target) < 0.055) {
        g.position.copy(target);
        if (storyStep === 'feeding' && reportedRef.current !== 'feeding') {
          reportedRef.current = 'feeding';
          onPhaseComplete('feeding');
        } else if (storyStep === 'sorting' && reportedRef.current !== 'sorting') {
          reportedRef.current = 'sorting';
          onPhaseComplete('sorting');
        } else if (storyStep === 'dropped' && reportedRef.current !== 'dropped') {
          reportedRef.current = 'dropped';
          onPhaseComplete('dropped');
        }
      }
    } else {
      g.position.lerp(target, 1 - Math.exp(-10 * dt));
    }

    if (storyStep === 'sorting') {
      g.rotation.x = THREE.MathUtils.damp(g.rotation.x, 0.45, 8, dt);
    }
  });

  return (
    <group ref={groupRef} position={[BELT.start.x, BELT.start.y, BELT.start.z]} visible>
      <primitive object={model} />
    </group>
  );
}

/** Keep every landed package in its bucket (stacks; never removed). */
function SettledPackages({ bucketCounts }: { bucketCounts: BucketCounts }) {
  const { scene } = useDiyGltf(resolveModelUrl(COLOR_SORT_MODELS.packageBox));
  const template = useMemo(() => {
    const byColor = {} as Record<PackageColor, THREE.Object3D>;
    for (const color of PACKAGE_COLORS) {
      const clone = fitGltfClone(scene, MODEL_FIT.packageSettled, {
        castShadow: true,
        receiveShadow: true,
        groundY: false,
      });
      tintPackage(clone, COLOR_HEX[color]);
      byColor[color] = clone;
    }
    return byColor;
  }, [scene]);

  const items = useMemo(() => {
    const list: { key: string; color: PackageColor; object: THREE.Object3D; x: number; y: number; z: number }[] =
      [];
    const cell = MODEL_FIT.packageSettled * 1.05;
    const cols = 4;
    const rows = 3;
    const perLayer = cols * rows;
    for (const color of PACKAGE_COLORS) {
      const n = bucketCounts[color];
      const crate = CRATE_SPOTS[color];
      for (let i = 0; i < n; i++) {
        // Share the template's tinted materials — re-tinting cloned new materials on every drop.
        const object = template[color].clone(true);
        const col = i % cols;
        const row = Math.floor(i / cols) % rows;
        const layer = Math.floor(i / perLayer);
        list.push({
          key: `${color}-${i}`,
          color,
          object,
          x: crate.x + (col - (cols - 1) / 2) * cell,
          y: CRATE_DROP_Y + layer * cell,
          z: crate.z + (row - (rows - 1) / 2) * cell,
        });
      }
    }
    return list;
  }, [bucketCounts, template]);

  return (
    <>
      {items.map((item) => (
        <primitive
          key={item.key}
          object={item.object}
          position={[item.x, item.y, item.z]}
        />
      ))}
    </>
  );
}

function WorkerBeta() {
  const gltf = useDiyGltf(resolveModelUrl(COLOR_SORT_MODELS.workerBeta));
  const root = useMemo(() => fitSkinnedClone(gltf.scene, MODEL_FIT.workerHeight), [gltf.scene]);
  const { actions, names } = useAnimations(gltf.animations, root);

  useEffect(() => {
    const name = names.find((n) => /idle|stand|breath/i.test(n)) ?? names[0];
    if (!name) return;
    const action = actions[name];
    action?.reset().fadeIn(0.3).play();
    return () => {
      action?.fadeOut(0.2);
    };
  }, [actions, names]);

  const spot = WORKER_NEAR_MACHINE;
  return <primitive object={root} position={[spot.x, spot.y, spot.z]} rotation={[0, spot.yaw, 0]} />;
}

function AmbientWorkerCrew({
  spot,
  scene,
  animations,
}: {
  spot: (typeof AMBIENT_WORKER_SPOTS)[number];
  scene: THREE.Object3D;
  animations: THREE.AnimationClip[];
}) {
  const root = useMemo(
    () => fitSkinnedClone(scene, MODEL_FIT.ambientWorkersHeight),
    [scene],
  );
  const { actions, names } = useAnimations(animations, root);

  useEffect(() => {
    const name = names.find((n) => /walk|idle|work|stand/i.test(n)) ?? names[0];
    if (!name) return;
    const action = actions[name];
    action?.reset().fadeIn(0.3).play();
    return () => {
      action?.fadeOut(0.2);
    };
  }, [actions, names]);

  return <primitive object={root} position={[spot.x, spot.y, spot.z]} rotation={[0, spot.yaw, 0]} />;
}

/** Two construction crews (wooden frame + workers) inside the factory. */
function AmbientWorkers() {
  const gltf = useDiyGltf(resolveModelUrl(COLOR_SORT_MODELS.workersAnimated));
  return (
    <>
      {AMBIENT_WORKER_SPOTS.map((spot, i) => (
        <AmbientWorkerCrew
          key={`crew-${i}`}
          spot={spot}
          scene={gltf.scene}
          animations={gltf.animations}
        />
      ))}
    </>
  );
}

export interface ColorSortActorsProps {
  activeColor: PackageColor | null;
  feedToken: number;
  storyStep: ColorSortStoryStep;
  servoAngle: number;
  bucketCounts: BucketCounts;
  onPhaseComplete: (phase: ColorSortStoryStep) => void;
  showWorkers?: boolean;
}

export function ColorSortActors({
  activeColor,
  feedToken,
  storyStep,
  bucketCounts,
  onPhaseComplete,
  showWorkers = true,
}: ColorSortActorsProps) {
  const showActive = activeColor != null && storyStep !== 'idle';

  return (
    <group>
      {PACKAGE_COLORS.map((c) => (
        <CrateBin key={`crate-${c}`} color={c} />
      ))}

      <SensorRail />
      {PACKAGE_COLORS.map((c) => {
        const sensingHere =
          activeColor === c &&
          (storyStep === 'sensing' || storyStep === 'sorting' || storyStep === 'feeding');
        return <OverheadSensor key={`sensor-${c}`} color={c} active={sensingHere} />;
      })}

      <SidePusher color={activeColor} storyStep={storyStep} />
      <SettledPackages bucketCounts={bucketCounts} />

      {showActive && activeColor ? (
        <ActivePackage
          key={`${activeColor}-${feedToken}`}
          color={activeColor}
          storyStep={storyStep}
          onPhaseComplete={onPhaseComplete}
        />
      ) : null}

      {/* Own Suspense: a worker load must not hide the scene's lights in the outer boundary. */}
      {showWorkers ? (
        <Suspense fallback={null}>
          <WorkerBeta />
          <AmbientWorkers />
        </Suspense>
      ) : null}
    </group>
  );
}
