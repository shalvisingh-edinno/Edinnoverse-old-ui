'use client';

/**
 * Realistic pad / nozzle plume — layered additive fire, sparks, smoke, and hot lights.
 */
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const SMOKE_COUNT = 18;
const SPARK_COUNT = 28;
const FLAME_COUNT = 5;

export function RocketExhaust({
  active,
  intensity = 1,
  scale = 1,
  /** Visual flame size/opacity (keep low at ignition) */
  fireAmount = 1,
  /** Pad / nozzle light strength (keep high at ignition) */
  lightAmount = 1,
}: {
  active: boolean;
  /** 0–1+ — ignition soft, climb stronger */
  intensity?: number;
  scale?: number;
  fireAmount?: number;
  lightAmount?: number;
}) {
  const group = useRef<THREE.Group>(null);
  const flameRefs = useRef<(THREE.Mesh | null)[]>([]);
  const coreRef = useRef<THREE.Mesh>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const groundGlowRef = useRef<THREE.Mesh>(null);
  const smokeRefs = useRef<(THREE.Mesh | null)[]>([]);
  const sparkRefs = useRef<(THREE.Mesh | null)[]>([]);
  const keyLight = useRef<THREE.PointLight>(null);
  const fillLight = useRef<THREE.PointLight>(null);
  const rimLight = useRef<THREE.PointLight>(null);
  const spotRef = useRef<THREE.SpotLight>(null);
  const spotTarget = useRef<THREE.Object3D>(null);
  const fireAmt = useRef(fireAmount);
  const lightAmt = useRef(lightAmount);
  fireAmt.current = fireAmount;
  lightAmt.current = lightAmount;

  const smokeSeeds = useMemo(
    () =>
      Array.from({ length: SMOKE_COUNT }, (_, i) => ({
        phase: i * 0.41,
        side: ((i % 7) - 3) * 0.09,
        depth: (((i * 5) % 7) - 3) * 0.08,
        speed: 0.42 + (i % 5) * 0.11,
      })),
    [],
  );

  const sparkSeeds = useMemo(
    () =>
      Array.from({ length: SPARK_COUNT }, (_, i) => ({
        phase: i * 0.37,
        vx: ((i % 9) - 4) * 0.11,
        vz: (((i * 3) % 9) - 4) * 0.1,
        life: 0.55 + (i % 4) * 0.12,
      })),
    [],
  );

  const flameOffsets = useMemo(
    () =>
      Array.from({ length: FLAME_COUNT }, (_, i) => ({
        x: Math.sin((i / FLAME_COUNT) * Math.PI * 2) * 0.04,
        z: Math.cos((i / FLAME_COUNT) * Math.PI * 2) * 0.04,
        phase: i * 1.1,
      })),
    [],
  );

  useFrame((state) => {
    if (!active || !group.current) return;
    const t = state.clock.elapsedTime;
    const fire = Math.max(0.12, fireAmt.current);
    const light = Math.max(0.5, lightAmt.current);
    const power = Math.max(0.35, intensity) * scale * fire;
    const roar =
      0.82 +
      Math.sin(t * 38) * 0.12 +
      Math.sin(t * 67) * 0.07 +
      Math.sin(t * 113) * 0.04;

    flameRefs.current.forEach((mesh, i) => {
      if (!mesh) return;
      // At low fireAmount only show the inner 1–2 jets
      const show = fire > 0.25 || i < 2;
      mesh.visible = show;
      if (!show) return;
      const off = flameOffsets[i]!;
      const flick = roar + Math.sin(t * (24 + i * 7) + off.phase) * 0.1;
      const stretch = 0.85 + Math.sin(t * (18 + i * 3) + off.phase) * 0.14;
      mesh.scale.set(
        power * flick * (0.7 + i * 0.05),
        power * stretch * (0.85 + i * 0.1),
        power * flick * (0.7 + i * 0.05),
      );
      mesh.position.x = off.x * scale * (0.6 + Math.sin(t * 20 + i) * 0.25);
      mesh.position.z = off.z * scale * (0.6 + Math.cos(t * 17 + i) * 0.25);
      mesh.rotation.z = Math.sin(t * 14 + off.phase) * 0.06;
      mesh.rotation.x = Math.PI + Math.sin(t * 11 + i) * 0.04;
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = (0.55 - i * 0.06) * Math.min(1, fire * 1.4);
    });

    if (coreRef.current) {
      const flick = roar + Math.sin(t * 55) * 0.08;
      coreRef.current.scale.set(
        power * flick * 0.75,
        power * (1.0 + Math.sin(t * 30) * 0.18),
        power * flick * 0.75,
      );
      const mat = coreRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.7 + fire * 0.25;
    }
    if (haloRef.current) {
      const mat = haloRef.current.material as THREE.MeshBasicMaterial;
      // Halo leans on light more than fire so ignition still glows
      mat.opacity = (0.18 + Math.sin(t * 28) * 0.06) * fire + 0.12 * light;
      haloRef.current.scale.setScalar(scale * (0.7 * fire + 0.55 * light) * (1.2 + Math.sin(t * 10) * 0.12));
    }
    if (groundGlowRef.current) {
      const mat = groundGlowRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.12 * fire + 0.22 * light + Math.sin(t * 16) * 0.06;
      groundGlowRef.current.scale.setScalar(scale * (1.4 + light * 1.1) * (1.1 + Math.sin(t * 8) * 0.15));
    }

    const pulse = light * roar * Math.max(0.7, intensity);
    if (keyLight.current) keyLight.current.intensity = 16 * pulse * scale;
    if (fillLight.current) fillLight.current.intensity = 10 * pulse * scale;
    if (rimLight.current) rimLight.current.intensity = 6.5 * pulse * scale;
    if (spotRef.current) {
      spotRef.current.intensity = 28 * pulse * scale;
      if (spotTarget.current) spotRef.current.target = spotTarget.current;
    }

    smokeRefs.current.forEach((mesh, i) => {
      if (!mesh) return;
      const seed = smokeSeeds[i]!;
      const cycle = ((t * seed.speed + seed.phase) % 2.8) / 2.8;
      const y = -0.15 - cycle * (2.2 + fire * 1.2) * scale;
      const spread = 0.3 + cycle * (1.1 + fire * 0.6);
      mesh.position.set(seed.side * spread * 4, y, seed.depth * spread * 4);
      mesh.scale.setScalar((0.3 + cycle * 0.9) * scale * (0.45 + fire * 0.55) * (0.75 + (i % 3) * 0.1));
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, (1 - cycle) * 0.35 * Math.min(1.1, intensity) * (0.5 + fire * 0.5));
    });

    sparkRefs.current.forEach((mesh, i) => {
      if (!mesh) return;
      // Few sparks at ignition
      mesh.visible = fire > 0.45 || i < 8;
      if (!mesh.visible) return;
      const seed = sparkSeeds[i]!;
      const cycle = ((t * (1.4 + seed.life) + seed.phase) % seed.life) / seed.life;
      mesh.position.set(
        seed.vx * cycle * 1.2 * scale * fire,
        -0.12 - cycle * 1.8 * scale * (0.6 + fire * 0.5),
        seed.vz * cycle * 1.2 * scale * fire,
      );
      mesh.scale.setScalar((0.05 + (1 - cycle) * 0.08) * scale * fire);
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, (1 - cycle) * 0.85 * fire);
    });
  });

  /*
   * Deliberately NOT `if (!active) return null`.
   *
   * This component carries six lights and eighteen materials. Returning null
   * until ignition meant all of it appeared in one frame at T-0: the light
   * counts jumped (numPointLights / numSpotLights are in every material's
   * shader program cache key, so the entire scene's shaders were invalidated)
   * and eighteen brand-new materials had to compile at the same moment. That is
   * the stall between the countdown finishing and the rocket moving, and it
   * only happens once because the programs are cached afterwards.
   *
   * Staying mounted at zero intensity costs nothing visually, and lets all of
   * it compile during the initial load while the cover is still up.
   */
  const on = active ? 1 : 0;
  const lb = Math.max(0.7, lightAmount) * on;
  const flameColors = ['#fde68a', '#fbbf24', '#f59e0b', '#ea580c', '#dc2626'] as const;
  const flameLens = [0.45, 0.55, 0.7, 0.9, 1.1];
  const flameRadii = [0.05, 0.07, 0.09, 0.12, 0.15];

  return (
    <group ref={group} position={[0, 0.02, 0]}>
      <object3D ref={spotTarget} position={[0, -3.5, 0]} />

      <pointLight
        ref={keyLight}
        position={[0, -0.15, 0]}
        intensity={16 * lb * scale}
        distance={24 * scale}
        decay={1.15}
        color="#ffd699"
      />
      <pointLight
        ref={fillLight}
        position={[0, -0.65, 0]}
        intensity={10 * lb * scale}
        distance={16 * scale}
        decay={1.25}
        color="#ff9a3c"
      />
      <pointLight
        ref={rimLight}
        position={[0.45, 0.35, 0.35]}
        intensity={6.5 * lb * scale}
        distance={14 * scale}
        decay={1.3}
        color="#ffe4b8"
      />
      <spotLight
        ref={spotRef}
        position={[0, 0.55, 0]}
        intensity={28 * lb * scale}
        distance={32 * scale}
        angle={1.0}
        penumbra={0.65}
        decay={1.1}
        color="#ffc266"
        castShadow={false}
      />
      <pointLight position={[0, -2.0, 0]} intensity={8 * lb * scale} distance={14 * scale} decay={1.35} color="#fb923c" />
      <pointLight position={[-0.8, 0.2, 0.6]} intensity={3.5 * lb * scale} distance={10 * scale} decay={1.4} color="#fdba74" />

      {/* Flame + smoke meshes. Mesh visibility is free — unlike lights it has
          no effect on shader program keys — so hide them until ignition while
          their materials stay compiled. */}
      <group visible={active}>
      {/* Small white-hot core */}
      <mesh ref={coreRef} position={[0, -0.18, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.04 * scale, 0.42 * scale, 12]} />
        <meshBasicMaterial
          color="#fffbeb"
          transparent
          opacity={0.85}
          depthWrite={false}
          toneMapped={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {flameOffsets.map((off, i) => (
        <mesh
          key={`flame-${i}`}
          ref={(el) => {
            flameRefs.current[i] = el;
          }}
          position={[off.x, -0.28 - i * 0.05, off.z]}
          rotation={[Math.PI, 0, 0]}
        >
          <coneGeometry args={[flameRadii[i]! * scale, flameLens[i]! * scale, 10]} />
          <meshBasicMaterial
            color={flameColors[i]}
            transparent
            opacity={0.55 - i * 0.06}
            depthWrite={false}
            toneMapped={false}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}

      <mesh ref={haloRef} position={[0, -0.2, 0]}>
        <sphereGeometry args={[0.28 * scale, 18, 18]} />
        <meshBasicMaterial
          color="#ffb347"
          transparent
          opacity={0.35}
          depthWrite={false}
          toneMapped={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      <mesh ref={groundGlowRef} position={[0, -1.15, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.4 * scale, 28]} />
        <meshBasicMaterial
          color="#ff9f2e"
          transparent
          opacity={0.32}
          depthWrite={false}
          toneMapped={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {sparkSeeds.map((_, i) => (
        <mesh
          key={`spark-${i}`}
          ref={(el) => {
            sparkRefs.current[i] = el;
          }}
        >
          <sphereGeometry args={[0.028, 6, 6]} />
          <meshBasicMaterial
            color={i % 2 === 0 ? '#ffedd5' : '#fb923c'}
            transparent
            opacity={0.85}
            depthWrite={false}
            toneMapped={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ))}

      {smokeSeeds.map((_, i) => (
        <mesh
          key={`smoke-${i}`}
          ref={(el) => {
            smokeRefs.current[i] = el;
          }}
        >
          <sphereGeometry args={[0.22, 10, 10]} />
          <meshBasicMaterial
            color={i % 3 === 0 ? '#64748b' : '#475569'}
            transparent
            opacity={0.35}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
      </group>
    </group>
  );
}
