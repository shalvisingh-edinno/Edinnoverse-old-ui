'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Text, useAnimations } from '@react-three/drei';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import * as THREE from 'three';
import { LAUNCH_MODELS } from './launchModels';
import { useLaunchGltf } from './useLaunchGltf';
import { RocketExhaust } from './RocketLaunchPad';

function prepMeshes(root: THREE.Object3D) {
  root.traverse((child) => {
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
}

function fitLongest(root: THREE.Object3D, target: number) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const longest = Math.max(size.x, size.y, size.z, 0.01);
  root.scale.setScalar(target / longest);
  root.updateMatrixWorld(true);
  const fitted = new THREE.Box3().setFromObject(root);
  const center = fitted.getCenter(new THREE.Vector3());
  root.position.x -= center.x;
  root.position.z -= center.z;
  root.position.y -= fitted.min.y;
}

function fitHeight(root: THREE.Object3D, height: number) {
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
}

function useStaticModel(url: string, size: number, mode: 'longest' | 'height' = 'longest') {
  const { scene } = useLaunchGltf(url);
  return useMemo(() => {
    const root = scene.clone(true);
    if (mode === 'height') fitHeight(root, size);
    else fitLongest(root, size);
    prepMeshes(root);
    return root;
  }, [scene, size, mode]);
}

function useSkinnedModel(url: string, height: number) {
  const { scene, animations } = useLaunchGltf(url);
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
    fitHeight(clone, height);
    prepMeshes(clone);
    return clone;
  }, [scene, height]);
  return { root, animations };
}

/** Animated wall clock (GLB hand animation) beside the shared countdown. */
export function AnalogClockProp({
  position,
  rotationY = 0,
  size = 0.55,
}: {
  position: [number, number, number];
  rotationY?: number;
  size?: number;
  /** @deprecated kept for call-site compatibility */
  drift?: number;
  synced?: boolean;
}) {
  const { scene, animations } = useLaunchGltf(LAUNCH_MODELS.analogClock);
  const root = useMemo(() => {
    const clone = scene.clone(true);
    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    clone.scale.setScalar(1);
    fitLongest(clone, size);
    prepMeshes(clone);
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
      playing.forEach((a) => a?.stop());
    };
  }, [actions, names]);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={root} />
    </group>
  );
}

/** Control-room launch-window observer — plays clips when the GLB is skinned/animated. */
export function ControlRoomObserverProp({
  modelUrl,
  position,
  rotationY = 0,
  height = 1.72,
  /** Slight lift so soles clear the control-room floor. */
  groundLift = 0.82,
}: {
  modelUrl: string;
  position: [number, number, number];
  rotationY?: number;
  height?: number;
  groundLift?: number;
}) {
  const { root, animations } = useSkinnedModel(modelUrl, height);
  const { actions, names } = useAnimations(animations, root);

  useEffect(() => {
    if (!names.length) return;
    // Play every clip (SCP scientist’s only clip is misnamed “T-Pose” but is a real loop).
    const playing = names.map((name) => {
      const action = actions[name];
      if (!action) return null;
      action.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.2).play();
      return action;
    });
    return () => {
      playing.forEach((a) => a?.stop());
    };
  }, [actions, names]);

  const [x, y, z] = position;
  return (
    <group position={[x, y + groundLift, z]} rotation={[0, rotationY, 0]}>
      <primitive object={root} />
    </group>
  );
}

/** Animated robotics / bio-man — stands outdoors, away from the pad. */
export function BioManRobot({
  position,
  rotationY = 0,
  height = 1.65,
}: {
  position: [number, number, number];
  rotationY?: number;
  height?: number;
}) {
  const { root, animations } = useSkinnedModel(LAUNCH_MODELS.bioMan, height);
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
      playing.forEach((a) => a?.stop());
    };
  }, [actions, names]);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={root} />
    </group>
  );
}

/** Animated rocket stom mascot — upright on the park grass. */
export function AnimatedRocketStom({
  position,
  rotationY = 0,
  height = 2.1,
}: {
  position: [number, number, number];
  rotationY?: number;
  height?: number;
}) {
  const { scene, animations } = useLaunchGltf(LAUNCH_MODELS.rocketStom);

  const { upright, animRoot } = useMemo(() => {
    const clone = skeletonClone(scene);
    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    clone.scale.setScalar(1);
    clone.quaternion.identity();
    // Clear Sketchfab/FBX axis wrappers so we control upright orientation ourselves.
    clone.traverse((child) => {
      if (child === clone) return;
      if (/sketchfab_model|\.fbx$/i.test(child.name)) {
        child.position.set(0, 0, 0);
        child.rotation.set(0, 0, 0);
        child.scale.set(1, 1, 1);
        child.quaternion.identity();
        child.matrix.identity();
        child.matrixAutoUpdate = true;
      }
      const skinned = child as THREE.SkinnedMesh;
      if (skinned.isSkinnedMesh) {
        skinned.skeleton?.bones.forEach((b) => b.updateMatrixWorld(true));
        skinned.computeBoundingBox?.();
      }
    });
    prepMeshes(clone);

    // Stand the character up (export is Z-up / lying in Three.js Y-up).
    const uprightGroup = new THREE.Group();
    uprightGroup.name = 'rocket-stom-upright';
    uprightGroup.rotation.set(-Math.PI / 2, 0, 0);
    uprightGroup.add(clone);
    uprightGroup.updateMatrixWorld(true);
    fitHeight(uprightGroup, height);
    uprightGroup.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(uprightGroup);
    if (Number.isFinite(box.min.y)) uprightGroup.position.y -= box.min.y;
    return { upright: uprightGroup, animRoot: clone };
  }, [scene, height]);

  const { actions, names } = useAnimations(animations, animRoot);

  useEffect(() => {
    if (!names.length) return;
    // Play only the main clip — mixing all clips flattens the pose.
    const preferred =
      names.find((n) => /stom|Action|Take|mixamo/i.test(n)) ?? names[0];
    const action = actions[preferred];
    if (!action) return;
    action.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.2).play();
    return () => {
      action.stop();
    };
  }, [actions, names]);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={upright} />
    </group>
  );
}

/** Looping holographic Earth — outside the control room. */
export function EarthGlobeHologram({
  position,
  rotationY = 0,
  size = 1.8,
}: {
  position: [number, number, number];
  rotationY?: number;
  size?: number;
}) {
  const { scene, animations } = useLaunchGltf(LAUNCH_MODELS.earthGlobe);
  const root = useMemo(() => {
    const clone = scene.clone(true);
    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    clone.scale.setScalar(1);
    fitHeight(clone, size);
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    if (Number.isFinite(box.min.y)) clone.position.y -= box.min.y;
    // Keep authored hologram colors / textures (do not flatten via prepMeshes).
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.frustumCulled = false;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        const m = mat as THREE.MeshStandardMaterial;
        if (!m) continue;
        if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
        if (m.emissiveMap) m.emissiveMap.colorSpace = THREE.SRGBColorSpace;
        if (m.transparent || (m.opacity ?? 1) < 0.99) {
          m.depthWrite = false;
          m.side = THREE.DoubleSide;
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
      action.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.2).play();
      return action;
    });
    return () => {
      playing.forEach((a) => a?.stop());
    };
  }, [actions, names]);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={root} />
    </group>
  );
}

/**
 * The globe's cyan glow, mounted apart from the model. The globes load late
 * (after the loading cover), and a light arriving with them changed the scene's
 * light count — which is in every material's shader key — so the whole scene
 * recompiled. Render this where it is always mounted, at the globe's position.
 */
export function EarthGlobeHologramLight({
  position,
  size = 1.8,
}: {
  position: [number, number, number];
  size?: number;
}) {
  return (
    <pointLight
      position={[position[0], position[1] + size * 0.35, position[2]]}
      intensity={0.85}
      distance={4}
      color="#38bdf8"
    />
  );
}

/** U-2 Dragon Lady — outdoor display aircraft. */
export function U2DragonLadyProp({
  position,
  rotationY = 0,
  size = 3.4,
}: {
  position: [number, number, number];
  rotationY?: number;
  size?: number;
}) {
  const { scene } = useLaunchGltf(LAUNCH_MODELS.u2DragonLady);
  const root = useMemo(() => {
    const clone = scene.clone(true);
    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    clone.scale.setScalar(1);
    fitLongest(clone, size);
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    if (Number.isFinite(box.min.y)) clone.position.y -= box.min.y;
    prepMeshes(clone);
    return clone;
  }, [scene, size]);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={root} />
    </group>
  );
}

/**
 * Outdoor park exhibit — planted on grass. Plays GLB animations when present.
 */
export function OutdoorExhibitProp({
  modelUrl,
  position,
  rotationY = 0,
  size = 2,
  fitMode = 'height',
}: {
  modelUrl: string;
  position: [number, number, number];
  rotationY?: number;
  size?: number;
  fitMode?: 'height' | 'longest';
}) {
  const { scene, animations } = useLaunchGltf(modelUrl);
  const root = useMemo(() => {
    const hasSkin = Boolean(
      scene.getObjectByProperty('type', 'SkinnedMesh') ||
        (animations?.length && scene.children.length),
    );
    const clone = hasSkin ? skeletonClone(scene) : scene.clone(true);
    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    clone.scale.setScalar(1);
    if (fitMode === 'longest') fitLongest(clone, size);
    else fitHeight(clone, size);
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    if (Number.isFinite(box.min.y)) clone.position.y -= box.min.y;
    prepMeshes(clone);
    return clone;
  }, [scene, size, fitMode, animations]);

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
      playing.forEach((a) => a?.stop());
    };
  }, [actions, names]);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={root} />
    </group>
  );
}

/**
 * Spaceship technology room — fitted and planted on the park ground (y = 0).
 */
export function SpaceshipTechnologyRoomProp({
  position,
  rotationY = 0,
  size = 16,
}: {
  position: [number, number, number];
  rotationY?: number;
  size?: number;
}) {
  const { scene } = useLaunchGltf(LAUNCH_MODELS.spaceshipTechnologyRoom);
  const root = useMemo(() => {
    const clone = scene.clone(true);
    clone.scale.setScalar(1);
    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    fitLongest(clone, size);
    // Re-seat flush on ground after fit (handles Sketchfab offsets).
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    if (Number.isFinite(box.min.y)) clone.position.y -= box.min.y;
    prepMeshes(clone);
    return clone;
  }, [scene, size]);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={root} />
    </group>
  );
}

/** Arjun’s Arduino + display kit on the training desk. */
export function ArduinoTrainerKit({
  position,
  countdown,
  ledOn,
  buzzerActive,
  launch,
}: {
  position: [number, number, number];
  countdown: number | null;
  ledOn: boolean;
  buzzerActive: boolean;
  launch: boolean;
}) {
  const kit = useStaticModel(LAUNCH_MODELS.arduinoKit, 1.15);
  const buzzRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!buzzRef.current) return;
    const s = buzzerActive ? 1 + Math.sin(clock.elapsedTime * 28) * 0.08 : 1;
    buzzRef.current.scale.setScalar(s);
  });
  const text =
    countdown === null ? '--' : launch && countdown === 0 ? 'GO' : String(countdown).padStart(2, '0');
  const color = launch && countdown === 0 ? '#ef4444' : '#38bdf8';

  return (
    <group position={position}>
      <mesh position={[0, -0.02, 0]} receiveShadow castShadow>
        <boxGeometry args={[1.55, 0.08, 0.85]} />
        <meshStandardMaterial color="#1e293b" roughness={0.7} />
      </mesh>
      <group ref={buzzRef}>
        <primitive object={kit} />
      </group>
      <Html center position={[0.15, 0.55, 0.2]} transform distanceFactor={0.7}>
        <div
          className="rounded-md border-2 px-2.5 py-1 font-mono text-xl font-black tracking-widest"
          style={{ borderColor: color, background: '#020617ee', color, minWidth: '3.5rem', textAlign: 'center' }}
        >
          {text}
        </div>
      </Html>
      <pointLight position={[-0.35, 0.4, 0.25]} intensity={ledOn ? 2.2 : 0} distance={2.4} color="#ef4444" />
      <Text position={[0, 0.95, 0]} fontSize={0.06} color="#93c5fd" anchorX="center">
        Arjun Shared Countdown Kit
      </Text>
    </group>
  );
}

/**
 * Small procedural 7‑segment style wall countdown (no static GLB — that model
 * was oversized and blocked the room). Digits update on Launch Rocket.
 */
export function WallSevenSegment({
  position,
  rotationY = 0,
  size = 0.55,
  active,
  countdown = null,
  launch = false,
}: {
  position: [number, number, number];
  rotationY?: number;
  size?: number;
  active: boolean;
  countdown?: number | null;
  launch?: boolean;
}) {
  const text =
    countdown === null
      ? '--'
      : launch && countdown === 0
        ? 'GO'
        : String(countdown).padStart(2, '0');
  const color = launch && countdown === 0 ? '#ef4444' : active ? '#f87171' : '#7f1d1d';
  const w = size * 1.15;
  const h = size * 0.55;
  const d = size * 0.12;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Compact bezel / housing */}
      <mesh castShadow receiveShadow position={[0, 0, 0]}>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color="#0f172a" metalness={0.35} roughness={0.45} />
      </mesh>
      {/* Screen face */}
      <mesh position={[0, 0, d * 0.52]} castShadow={false} receiveShadow={false}>
        <planeGeometry args={[w * 0.88, h * 0.72]} />
        <meshBasicMaterial color="#020617" />
      </mesh>
      <Text
        position={[0, 0, d * 0.56]}
        fontSize={h * 0.55}
        color={color}
        anchorX="center"
        anchorY="middle"
        letterSpacing={0.08}
        outlineWidth={0.008}
        outlineColor="#450a0a"
      >
        {text}
      </Text>
      <pointLight
          position={[0, 0, d * 1.4]}
          intensity={((active || countdown !== null)) ? (active ? 0.85 : 0.25) : 0}
          distance={1.6}
          color={color}
        />
    </group>
  );
}

/**
 * Scale + plant tip-up rocket in LOCAL space (must run while group has no
 * parent offset — never subtract world-space centers).
 */
function fitPlantRocketLocal(root: THREE.Object3D, height: number) {
  root.updateMatrixWorld(true);
  const size0 = new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3());
  const dim = Math.max(size0.x, size0.y, size0.z, 0.01);
  root.scale.setScalar(height / dim);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const center = box.getCenter(new THREE.Vector3());
  // Local adjust — root must be unparented or under an identity parent.
  root.position.x -= center.x;
  root.position.z -= center.z;
  root.position.y -= box.min.y;
}

/** Pad rocket — locked in the launch-tower bay, tip to sky. */
export function AnimatedPadRocket({
  position,
  lift,
  firing,
  playLaunchAnim,
}: {
  position: [number, number, number];
  lift: number;
  firing: boolean;
  playLaunchAnim: boolean;
}) {
  const { scene, animations } = useLaunchGltf(LAUNCH_MODELS.rocketShip);

  const { upright, animRoot } = useMemo(() => {
    const clone = skeletonClone(scene);
    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    clone.scale.setScalar(1);
    clone.quaternion.identity();
    clone.traverse((child) => {
      if (child === clone) return;
      if (/sketchfab_model/i.test(child.name)) {
        child.position.set(0, 0, 0);
        child.rotation.set(0, 0, 0);
        child.quaternion.identity();
      }
      const skinned = child as THREE.SkinnedMesh;
      if (skinned.isSkinnedMesh) {
        skinned.skeleton?.bones.forEach((b) => b.updateMatrixWorld(true));
        skinned.computeBoundingBox?.();
      }
    });
    prepMeshes(clone);

    const uprightGroup = new THREE.Group();
    uprightGroup.name = 'pad-rocket-upright';
    uprightGroup.rotation.set(-Math.PI / 2, 0, 0);
    uprightGroup.add(clone);
    uprightGroup.updateMatrixWorld(true);
    fitPlantRocketLocal(uprightGroup, 2.9);
    return { upright: uprightGroup, animRoot: clone };
  }, [scene]);

  const wrapRef = useRef<THREE.Group>(null);
  const { actions, names } = useAnimations(animations, animRoot);

  useEffect(() => {
    if (!names.length) return;
    const preferred =
      names.find((n) => /launch|lift|up|fly|Action|Take/i.test(n)) ?? names[0];
    const action = actions[preferred];
    if (!action) return;
    if (playLaunchAnim || firing) {
      // Play once through climb — looping mid-air made it look like it hung.
      action.reset();
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
      action.fadeIn(0.12).play();
      action.timeScale = 1.15;
    } else {
      action.stop();
      action.time = 0;
      animRoot.position.set(0, 0, 0);
      animRoot.rotation.set(0, 0, 0);
      animRoot.quaternion.identity();
    }
    return () => {
      action.stop();
    };
  }, [actions, names, playLaunchAnim, firing, animRoot]);

  // Soft ease then long climb — keep rising (no mid-sky freeze).
  const y = lift * 9.2;
  const airborne = lift > 0.08;
  // Ignition: little fire, lots of light. Climb: fuller plume.
  const fireAmount = firing ? (airborne ? Math.min(1.15, 0.45 + lift * 0.35) : 0.28) : 0;
  const lightAmount = firing ? (airborne ? 1.35 + Math.min(0.8, lift * 0.15) : 2.35) : 0;
  const exhaustPower = firing ? (airborne ? 1.05 + Math.min(0.9, lift * 0.18) : 0.9) : 0;
  const visible = lift < 14;

  useFrame(() => {
    if (!wrapRef.current) return;
    wrapRef.current.rotation.set(0, 0, 0);
    if (!firing && !playLaunchAnim) {
      animRoot.position.set(0, 0, 0);
    } else if (lift > 0.15) {
      wrapRef.current.rotation.y = Math.sin(Date.now() * 0.0028) * 0.018 * Math.min(1, lift);
      wrapRef.current.rotation.z = Math.sin(Date.now() * 0.0034) * 0.01 * Math.min(1, lift);
    }
  });

  return (
    // Hide the model, not the wrapper: a hidden ancestor would drop the exhaust's
    // six lights from the scene and recompile every shader once the rocket is gone.
    <group ref={wrapRef} position={[position[0], position[1] + y, position[2]]}>
      <primitive object={upright} visible={visible} />
      <group position={[0, 0.05, 0]}>
        <RocketExhaust
          active={firing && visible}
          intensity={exhaustPower}
          scale={1.45}
          fireAmount={fireAmount}
          lightAmount={lightAmount}
        />
      </group>
    </group>
  );
}

/** Static rocket ship silhouette beside the pad. */
export function RocketShipProp({
  position,
  lift,
  firing,
}: {
  position: [number, number, number];
  lift: number;
  firing: boolean;
}) {
  const { scene, animations } = useLaunchGltf(LAUNCH_MODELS.rocketShip);
  const root = useMemo(() => {
    const clone = scene.clone(true);
    fitHeight(clone, 2.2);
    prepMeshes(clone);
    return clone;
  }, [scene]);
  const { actions, names } = useAnimations(animations, root);

  useEffect(() => {
    if (!names.length) return;
    const action = actions[names[0]];
    if (!action) return;
    if (firing) action.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.2).play();
    else action.stop();
    return () => {
      action.stop();
    };
  }, [actions, names, firing]);

  return (
    <group position={[position[0], position[1] + lift * 3.2, position[2]]}>
      <group scale={firing ? 1 : 0.92}>
        <primitive object={root} />
      </group>
    </group>
  );
}

/** Press cameraman filming the launch. */
export function RocketCameraman({
  position,
  rotationY = 0,
  active,
}: {
  position: [number, number, number];
  rotationY?: number;
  active: boolean;
}) {
  const { root, animations } = useSkinnedModel(LAUNCH_MODELS.cameraman, 1.55);
  const { actions, names } = useAnimations(animations, root);

  useEffect(() => {
    if (!names.length) return;
    const action = actions[names[0]];
    if (!action) return;
    action.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.2).play();
    action.timeScale = active ? 1.2 : 0.7;
    return () => {
      action.stop();
    };
  }, [actions, names, active]);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={root} />
      <Text position={[0, 1.75, 0]} fontSize={0.07} color="#e2e8f0" anchorX="center">
        Pad Camera Crew
      </Text>
    </group>
  );
}

export function LaunchActorsPreload() {
  useEffect(() => {
    void import('./preloadLaunchSimulationAssets').then(({ warmupLaunchSimulationAssets }) => {
      warmupLaunchSimulationAssets();
    });
  }, []);
  return null;
}
