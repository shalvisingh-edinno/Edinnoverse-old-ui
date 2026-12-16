'use client';

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, useAnimations } from '@react-three/drei';
import * as THREE from 'three';
import { useDiyGltf } from '@/features/diy/shared/models';
import { BrightNightStars } from '@/features/diy/shared/simulation/environment';
import {
  EARTH_VISUAL_RADIUS,
  debrisPosition,
  nozzlePosition,
  satellitePosition,
  tickSim,
  type SimState,
  type ViewMode,
} from './spaceDebrisRuntime';

const BASE = '/models/space-debris-detection';

const MODEL_URL = {
  earth: `${BASE}/earth_animation.glb`,
  satellite: `${BASE}/satellite.glb`,
  rocket: `${BASE}/spacexs_dragon_capsule.glb`,
  rock: `${BASE}/rock_from_space.glb`,
  asteroid: `${BASE}/vesta.glb`,
  sensor: '/models/common/Ultrasonic Sensor.glb',
  led: '/models/common/led.glb',
  buzzer: '/models/common/Buzzer.glb',
  fire: `${BASE}/fire_animation.glb`,
  earthRock: '/models/obstacle-alert-system/rock_10.glb',
  boulder: '/models/obstacle-alert-system/boulder.glb',
  debrisRocks: '/models/obstacle-alert-system/debris-rocks.glb',
} as const;

/** Class 6 obstacle rocks and stones, outside the satellite orbit and a little nearer Earth. */
const EARTH_ROCKS = [
  { kind: 'rock', angle: 0.35, lift: 1.15, radius: 3.3, yaw: 0.4, tilt: 0.3, size: 1 },
  { kind: 'boulder', angle: 1.15, lift: -1.0, radius: 4.4, yaw: 1.2, tilt: -0.4, size: 1.15 },
  { kind: 'stones', angle: 1.9, lift: 1.55, radius: 5.1, yaw: 2.1, tilt: 0.6, size: 0.9 },
  { kind: 'rock', angle: 2.55, lift: -1.45, radius: 3.9, yaw: 0.7, tilt: 0.2, size: 0.85 },
  { kind: 'boulder', angle: 3.2, lift: 0.55, radius: 5.8, yaw: 2.4, tilt: -0.2, size: 1.05 },
  { kind: 'stones', angle: 3.85, lift: -0.4, radius: 3.6, yaw: 1.5, tilt: 0.5, size: 1.1 },
  { kind: 'rock', angle: 4.45, lift: 1.75, radius: 5.5, yaw: 0.2, tilt: -0.5, size: 0.75 },
  { kind: 'boulder', angle: 5.05, lift: -1.65, radius: 4.6, yaw: 2.8, tilt: 0.35, size: 1.2 },
  { kind: 'stones', angle: 5.6, lift: 0.75, radius: 6.0, yaw: 1.1, tilt: 0.15, size: 0.95 },
  { kind: 'rock', angle: 0.9, lift: -1.95, radius: 5.0, yaw: 3.1, tilt: 0.45, size: 0.8 },
  { kind: 'boulder', angle: 2.15, lift: 1.95, radius: 3.45, yaw: 0.9, tilt: -0.25, size: 1 },
  { kind: 'stones', angle: 4.9, lift: -1.25, radius: 5.6, yaw: 1.8, tilt: 0.55, size: 1.05 },
] as const;

function useCenteredModel(url: string, longest: number) {
  const { scene } = useDiyGltf(url);
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const max = Math.max(size.x, size.y, size.z) || 1;
    clone.scale.setScalar(longest / max);
    const fitted = new THREE.Box3().setFromObject(clone);
    clone.position.sub(fitted.getCenter(new THREE.Vector3()));
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.frustumCulled = true;
    });
    return clone;
  }, [scene, longest]);
}

function Earth({ orbitSpeed }: { orbitSpeed: number }) {
  const gltf = useDiyGltf(MODEL_URL.earth);
  const model = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      const source = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const next = source.map((entry) => {
        const mat = entry.clone() as THREE.MeshPhysicalMaterial;
        // The source is fully transmissive and alpha-blended, so it disappears on the black sky.
        mat.transparent = false;
        mat.opacity = 1;
        mat.depthWrite = true;
        mat.side = THREE.FrontSide;
        if ('transmission' in mat) {
          mat.transmission = 0;
          mat.thickness = 0;
          mat.transmissionMap = null;
        }
        if (mat.map) {
          mat.emissiveMap = mat.map;
          mat.emissive.set('#ffffff');
          mat.emissiveIntensity = 0.06;
        }
        mat.needsUpdate = true;
        return mat;
      });
      mesh.material = Array.isArray(mesh.material) ? next : next[0];
    });
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const max = Math.max(size.x, size.y, size.z) || 1;
    clone.scale.setScalar((EARTH_VISUAL_RADIUS * 2) / max);
    clone.position.sub(new THREE.Box3().setFromObject(clone).getCenter(new THREE.Vector3()));
    return clone;
  }, [gltf.scene]);
  const { actions } = useAnimations(gltf.animations, model);
  const spinRef = useRef<THREE.Group>(null);
  const actionRef = useRef<THREE.AnimationAction | null>(null);
  useEffect(() => {
    const spin = actions.Action ?? actions.SphereAction;
    if (!spin) return;
    spin.reset().setLoop(THREE.LoopRepeat, Infinity);
    // The clip is stepped backward below so the mixer does not freeze at time 0.
    spin.timeScale = 0;
    spin.play();
    spin.time = spin.getClip().duration;
    actionRef.current = spin;
    return () => {
      spin.stop();
      actionRef.current = null;
    };
  }, [actions]);
  useFrame((_, dt) => {
    const spin = actionRef.current;
    if (spin) {
      const duration = spin.getClip().duration || 1;
      // Forward playback sends the surface toward -Z. The satellite orbits toward +Z, so the clip runs backward.
      spin.time = (spin.time - dt * 0.05 + duration) % duration;
    }
    // Negative Y matches the orbit: a point on +X moves toward +Z, the same way as the satellite.
    if (spinRef.current) spinRef.current.rotation.y -= dt * orbitSpeed * 0.35;
  });
  return (
    <group ref={spinRef}>
      <primitive object={model} />
    </group>
  );
}

function SatelliteCircuit({ state }: { state: SimState }) {
  const sensor = useCenteredModel(MODEL_URL.sensor, 0.2);
  const led = useCenteredModel(MODEL_URL.led, 0.08);
  const buzzer = useCenteredModel(MODEL_URL.buzzer, 0.09);
  useMemo(() => {
    led.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map((entry) => entry.clone()) : mesh.material.clone();
    });
    return led;
  }, [led]);
  const ledRef = useRef<THREE.Group>(null);
  const buzzerRef = useRef<THREE.Group>(null);
  const bulbMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.35, metalness: 0.05 }),
    [],
  );
  const glow = useRef<THREE.PointLight>(null);

  useFrame(({ clock }) => {
    const on = state.alert;
    const blink = on && Math.sin(clock.elapsedTime * 12) > 0;
    bulbMat.emissive.set(blink ? '#ef4444' : '#000000');
    bulbMat.emissiveIntensity = blink ? 3.2 : 0;
    if (glow.current) glow.current.intensity = blink ? 1.6 : 0;
    if (ledRef.current) {
      ledRef.current.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (!mesh.isMesh) return;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (!mat?.emissive) return;
        mat.emissive.set(blink ? '#ef4444' : '#1f2937');
        mat.emissiveIntensity = blink ? 2.4 : 0;
      });
    }
    if (buzzerRef.current) {
      const pulse = on ? 1 + Math.sin(clock.elapsedTime * 28) * 0.14 : 1;
      buzzerRef.current.scale.setScalar(pulse);
    }
  });

  return (
    <group position={[0, 0.07, 0.02]} scale={0.62}>
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.42, 0.018, 0.2]} />
        <meshStandardMaterial color="#0f172a" metalness={0.45} roughness={0.42} />
      </mesh>
      <group position={[-0.1, 0.03, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <primitive object={sensor} />
      </group>
      <group ref={ledRef} position={[0.07, 0.04, 0.04]}>
        <primitive object={led} />
      </group>
      <mesh position={[0.1, 0.045, 0.04]} material={bulbMat}>
        <sphereGeometry args={[0.018, 14, 14]} />
      </mesh>
      <pointLight ref={glow} position={[0.1, 0.06, 0.04]} color="#ef4444" distance={0.8} intensity={0} />
      <group ref={buzzerRef} position={[0.08, 0.03, -0.05]}>
        <primitive object={buzzer} />
      </group>
    </group>
  );
}

function toneDebris(root: THREE.Object3D, look: 'rock' | 'metal') {
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const entry of materials) {
      const mat = entry as THREE.MeshStandardMaterial;
      if (!mat.color) continue;
      if (!mat.map) {
        mat.color.set(look === 'rock' ? '#6e6258' : '#8b939c');
      }
      mat.roughness = look === 'rock' ? 0.96 : 0.52;
      mat.metalness = look === 'rock' ? 0.02 : 0.42;
      mat.emissive?.set('#000000');
      mat.emissiveIntensity = 0;
      mat.needsUpdate = true;
    }
  });
}

function EarthRocks() {
  const rock = useCenteredModel(MODEL_URL.earthRock, 0.36);
  const boulder = useCenteredModel(MODEL_URL.boulder, 0.5);
  const stones = useCenteredModel(MODEL_URL.debrisRocks, 0.42);
  const templates = useMemo(() => ({ rock, boulder, stones }), [rock, boulder, stones]);
  const pieces = useMemo(
    () => EARTH_ROCKS.map((spot, index) => ({ ...spot, index, model: templates[spot.kind].clone(true) })),
    [templates],
  );
  return (
    <group>
      {pieces.map((spot) => (
        <group
          key={spot.index}
          position={[Math.cos(spot.angle) * spot.radius, spot.lift, Math.sin(spot.angle) * spot.radius]}
          rotation={[spot.tilt, spot.yaw, spot.tilt * 0.6]}
          scale={spot.size}
        >
          <primitive object={spot.model} />
        </group>
      ))}
    </group>
  );
}

function DebrisCloud({ state }: { state: SimState }) {
  const rocket = useCenteredModel(MODEL_URL.rocket, 0.4);
  const rock = useCenteredModel(MODEL_URL.rock, 0.28);
  const asteroid = useCenteredModel(MODEL_URL.asteroid, 0.32);
  const templates = useMemo(() => {
    toneDebris(rock, 'rock');
    toneDebris(asteroid, 'rock');
    toneDebris(rocket, 'metal');
    return { rocket, rock, asteroid };
  }, [rocket, rock, asteroid]);
  const group = useRef<THREE.Group>(null);
  const clones = useRef(new Map<number, THREE.Group>());
  const spin = useRef(0);

  useFrame((_, dt) => {
    const root = group.current;
    if (!root) return;
    const broken = state.phase === 'impact' && state.impactCause !== 'earth';
    const show =
      !broken &&
      state.debrisPieces.length > 0 &&
      state.phase !== 'mission-wait' &&
      state.phase !== 'results' &&
      state.phase !== 'idle' &&
      state.phase !== 'test-clear';
    root.visible = show;
    const live = new Set(state.debrisPieces.map((piece) => piece.id));
    for (const [id, obj] of clones.current) {
      if (!live.has(id)) {
        root.remove(obj);
        clones.current.delete(id);
      }
    }
    if (!show) return;
    spin.current += dt * 0.12;
    for (const piece of state.debrisPieces) {
      if (piece.kind !== 'rocket' && piece.kind !== 'rock' && piece.kind !== 'asteroid') continue;
      let obj = clones.current.get(piece.id);
      if (!obj) {
        obj = new THREE.Group();
        obj.add(templates[piece.kind].clone(true));
        clones.current.set(piece.id, obj);
        root.add(obj);
      }
      const pos = debrisPosition(piece.angle);
      obj.position.set(pos.x, pos.y, pos.z);
      obj.rotation.set(spin.current * 0.45, pos.yaw, spin.current * 0.7);
    }
  });

  return <group ref={group} />;
}

type OrbitApi = {
  target: THREE.Vector3;
  update: () => void;
  minDistance: number;
  maxDistance: number;
  minPolarAngle: number;
  maxPolarAngle: number;
};

const ORBIT_CAMERA = {
  position: [4.6, 2.45, 4.6] as [number, number, number],
  target: [0, 0.15, 0] as [number, number, number],
  fov: 32,
  minDistance: 2.6,
  maxDistance: 12,
};

function applyOrbitLimits(controls: OrbitApi, minDistance: number, maxDistance: number) {
  controls.minDistance = minDistance;
  controls.maxDistance = maxDistance;
  controls.minPolarAngle = 0.12;
  controls.maxPolarAngle = Math.PI - 0.12;
}

function CameraRig({ state, view }: { state: SimState; view: ViewMode }) {
  const controlsRef = useRef<OrbitApi | null>(null);
  const camera = useThree((s) => s.camera);
  const look = useMemo(() => new THREE.Vector3(), []);
  const prevLook = useMemo(() => new THREE.Vector3(Number.NaN, 0, 0), []);
  const followReady = useRef(false);

  const frameOrbit = () => {
    followReady.current = false;
    camera.position.set(...ORBIT_CAMERA.position);
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = ORBIT_CAMERA.fov;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(...ORBIT_CAMERA.target);
    const controls = controlsRef.current;
    if (!controls) return;
    applyOrbitLimits(controls, ORBIT_CAMERA.minDistance, ORBIT_CAMERA.maxDistance);
    controls.target.set(...ORBIT_CAMERA.target);
    controls.update();
  };

  const placeFollow = (mode: 'satellite' | 'detection') => {
    const sat = satellitePosition(state.orbit, state.visualUp, state.visualSide);
    const outwardX = Math.cos(state.orbit);
    const outwardZ = Math.sin(state.orbit);
    if (mode === 'detection') {
      look.set(sat.x, sat.y + 0.42, sat.z);
      camera.position.set(look.x + outwardX * 2.1, look.y + 0.55, look.z + outwardZ * 2.1);
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.fov = 32;
        camera.updateProjectionMatrix();
      }
    } else {
      look.set(sat.x, sat.y + 0.2, sat.z);
      camera.position.set(sat.x - outwardX * 1.85, sat.y + 0.72, sat.z - outwardZ * 1.85);
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.fov = 36;
        camera.updateProjectionMatrix();
      }
    }
    camera.lookAt(look);
    const controls = controlsRef.current;
    if (!controls) return;
    applyOrbitLimits(controls, mode === 'detection' ? 0.35 : 0.9, mode === 'detection' ? 5 : 8);
    controls.target.copy(look);
    prevLook.copy(look);
    followReady.current = true;
    controls.update();
  };

  useEffect(() => {
    if (view === 'orbit') frameOrbit();
    else placeFollow(view);
    // Reframe only when the student picks a view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  useFrame(() => {
    if (view === 'orbit') return;
    const controls = controlsRef.current;
    if (!controls) return;
    const sat = satellitePosition(state.orbit, state.visualUp, state.visualSide);
    if (view === 'detection') look.set(sat.x, sat.y + 0.42, sat.z);
    else look.set(sat.x, sat.y + 0.35, sat.z);
    if (!followReady.current || Number.isNaN(prevLook.x)) {
      placeFollow(view);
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
      target={view === 'orbit' ? ORBIT_CAMERA.target : [0, 0.4, 0]}
      minDistance={view === 'detection' ? 0.35 : view === 'satellite' ? 0.9 : ORBIT_CAMERA.minDistance}
      maxDistance={view === 'detection' ? 5 : view === 'satellite' ? 8 : ORBIT_CAMERA.maxDistance}
      minPolarAngle={0.12}
      maxPolarAngle={Math.PI - 0.12}
    />
  );
}

/** How long the provided fire clip stays after the nozzle hits, then it is removed. */
const FIRE_BURST_SEC = 0.45;

function ImpactFire({ state }: { state: SimState }) {
  const gltf = useDiyGltf(MODEL_URL.fire);
  const model = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const height = new THREE.Box3().setFromObject(clone).getSize(new THREE.Vector3()).y || 1;
    clone.scale.setScalar(0.55 / height);
    const fitted = new THREE.Box3().setFromObject(clone);
    const center = fitted.getCenter(new THREE.Vector3());
    clone.position.x -= center.x;
    clone.position.z -= center.z;
    clone.position.y -= fitted.min.y;
    return clone;
  }, [gltf.scene]);
  const { actions } = useAnimations(gltf.animations, model);
  const ref = useRef<THREE.Group>(null);
  const age = useRef(-1);

  useLayoutEffect(() => {
    if (ref.current) ref.current.visible = false;
  }, []);

  useFrame((_, dt) => {
    const root = ref.current;
    if (!root) return;
    const hit = state.phase === 'impact' && state.impactCause === 'debris';
    if (!hit) {
      age.current = -1;
      root.visible = false;
      return;
    }
    if (age.current < 0) {
      age.current = 0;
      const nose = nozzlePosition(state.orbit, state.visualUp, state.visualSide);
      root.position.set(nose.x, nose.y, nose.z);
      const flame = actions['Take 001'];
      if (flame) {
        flame.reset().setLoop(THREE.LoopOnce, 1);
        flame.clampWhenFinished = true;
        flame.play();
      }
    }
    age.current += dt;
    const show = age.current < FIRE_BURST_SEC;
    root.visible = show;
    if (!show) actions['Take 001']?.stop();
  });

  return (
    <group ref={ref}>
      <primitive object={model} />
    </group>
  );
}

function Breakup({ state }: { state: SimState }) {
  const group = useRef<THREE.Group>(null);
  const shards = useRef<{ vel: THREE.Vector3; spin: THREE.Vector3 }[]>([]);
  const live = useRef(false);

  useFrame((_, dt) => {
    const root = group.current;
    if (!root) return;
    if (state.phase !== 'impact') {
      live.current = false;
      root.visible = false;
      return;
    }
    const earthCrash = state.impactCause === 'earth';
    root.children.forEach((child, index) => {
      child.visible = !(earthCrash && index < 18);
    });
    if (!live.current) {
      live.current = true;
      root.visible = true;
      const sat = satellitePosition(state.orbit, state.visualUp, state.visualSide);
      shards.current = root.children.map((child) => {
        const mesh = child as THREE.Mesh;
        const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
        mesh.position.set(sat.x, sat.y, sat.z);
        mesh.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
        mesh.scale.setScalar(0.55 + Math.random() * 0.9);
        return {
          vel: dir.multiplyScalar(0.55 + Math.random() * 1.5),
          spin: new THREE.Vector3((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5),
        };
      });
    }
    root.children.forEach((child, index) => {
      const shard = shards.current[index];
      if (!shard) return;
      child.position.addScaledVector(shard.vel, dt);
      shard.vel.multiplyScalar(Math.max(0, 1 - dt * 0.2));
      child.rotation.x += shard.spin.x * dt;
      child.rotation.y += shard.spin.y * dt;
      child.rotation.z += shard.spin.z * dt;
    });
  });

  return (
    <group ref={group} visible={false}>
      {Array.from({ length: 18 }, (_, index) => (
        <mesh key={`chip-${index}`}>
          <dodecahedronGeometry args={[0.065, 0]} />
          <meshStandardMaterial color={index % 2 === 0 ? '#6e6258' : '#4e463f'} roughness={0.96} metalness={0.02} />
        </mesh>
      ))}
      {Array.from({ length: 8 }, (_, index) => (
        <mesh key={`sat-bit-${index}`}>
          <boxGeometry args={index < 2 ? [0.32, 0.02, 0.14] : [0.08, 0.05, 0.04]} />
          <meshStandardMaterial color={index < 2 ? '#0f172a' : '#94a3b8'} metalness={0.5} roughness={0.42} />
        </mesh>
      ))}
    </group>
  );
}

export function SpaceDebrisScene({ state, view }: { state: SimState; view: ViewMode }) {
  const satellite = useCenteredModel(MODEL_URL.satellite, 1.15);
  const satRef = useRef<THREE.Group>(null);

  useFrame((_, dt) => {
    tickSim(state, dt);
    const sat = satellitePosition(state.orbit, state.visualUp, state.visualSide);
    const broken = state.phase === 'impact';
    if (satRef.current) {
      satRef.current.visible = !broken;
      satRef.current.position.set(sat.x, sat.y, sat.z);
      satRef.current.rotation.set(0, sat.yaw, 0);
    }
  });

  return (
    <>
      <color attach="background" args={['#020814']} />
      <hemisphereLight args={['#dbeafe', '#020617', 0.55]} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[8, 12, 6]} intensity={1.35} color="#fff7ed" />
      <BrightNightStars count={7800} fullSky />
      <CameraRig state={state} view={view} />
      <Earth orbitSpeed={state.orbitSpeed} />
      <EarthRocks />
      <group ref={satRef}>
        <primitive object={satellite} />
        <SatelliteCircuit state={state} />
      </group>
      <Breakup state={state} />
      <ImpactFire state={state} />
      <DebrisCloud state={state} />
    </>
  );
}

useDiyGltf.preload(MODEL_URL.earth);
useDiyGltf.preload(MODEL_URL.satellite);
useDiyGltf.preload(MODEL_URL.rocket);
useDiyGltf.preload(MODEL_URL.rock);
useDiyGltf.preload(MODEL_URL.asteroid);
useDiyGltf.preload(MODEL_URL.sensor);
useDiyGltf.preload(MODEL_URL.led);
useDiyGltf.preload(MODEL_URL.buzzer);
useDiyGltf.preload(MODEL_URL.fire);
useDiyGltf.preload(MODEL_URL.earthRock);
useDiyGltf.preload(MODEL_URL.boulder);
useDiyGltf.preload(MODEL_URL.debrisRocks);
