'use client';

import { useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Animated wavy water disc for the tank mouth.
 * Uses a dense PlaneGeometry grid (CircleGeometry has no mid verts → flat).
 */
export function TankWavyCap({
  radius,
  heightRef,
}: {
  radius: number;
  heightRef: MutableRefObject<number>;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const matRef = useRef<THREE.ShaderMaterial | null>(null);
  const waveAmp = Math.max(0.06, radius * 0.14);

  const { geometry, material } = useMemo(() => {
    // Grid disc — enough verts so sine waves are visible across the surface.
    const geo = new THREE.PlaneGeometry(radius * 2, radius * 2, 56, 56);
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uAmp: { value: waveAmp },
        uRadius: { value: radius },
        uColorDeep: { value: new THREE.Color('#0f6f90') },
        uColorMid: { value: new THREE.Color('#2eb8d6') },
        uColorFoam: { value: new THREE.Color('#d4f6ff') },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uAmp;
        uniform float uRadius;
        varying float vWave;
        varying float vDist;
        void main() {
          vec3 p = position;
          float d = length(p.xy);
          vDist = d;
          float rim = smoothstep(uRadius * 0.98, uRadius * 0.55, d);

          float t = uTime;
          float w1 = sin(p.x * 9.0 + t * 3.2) * cos(p.y * 8.0 + t * 2.6);
          float w2 = sin(p.x * 15.0 - t * 4.0) * sin(p.y * 13.0 + t * 3.4);
          float w3 = sin((p.x + p.y) * 19.0 + t * 5.0) * 0.7;
          float w4 = sin(d * 22.0 - t * 4.8);
          float w5 = cos(p.x * 6.0 - p.y * 7.0 + t * 2.2);
          vWave = w1 * 0.35 + w2 * 0.28 + w3 * 0.18 + w4 * 0.22 + w5 * 0.15;

          // PlaneGeometry normal is +Z → height after mesh rotateX(-PI/2)
          p.z += vWave * uAmp * rim;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uRadius;
        uniform vec3 uColorDeep;
        uniform vec3 uColorMid;
        uniform vec3 uColorFoam;
        varying float vWave;
        varying float vDist;
        void main() {
          // Keep only the circular tank mouth
          if (vDist > uRadius * 0.995) discard;

          float n = clamp(vWave * 0.5 + 0.5, 0.0, 1.0);
          float foam = smoothstep(0.4, 0.9, n);
          vec3 col = mix(uColorDeep, uColorMid, n);
          col = mix(col, uColorFoam, foam * 0.7);
          col += foam * 0.15;
          float alpha = 0.78 + foam * 0.18;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    matRef.current = mat;
    return { geometry: geo, material: mat };
  }, [radius, waveAmp]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = t;
      matRef.current.uniforms.uAmp.value = waveAmp;
    }
    if (groupRef.current) {
      groupRef.current.position.y = heightRef.current + Math.sin(t * 2.4) * 0.006;
    }
  });

  return (
    <group ref={groupRef} position={[0, heightRef.current, 0]}>
      {/* Calm under-layer */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.004, 0]} renderOrder={3}>
        <circleGeometry args={[radius * 0.99, 64]} />
        {/* Alpha, not `transmission` — see the tank water body in
            TankEnvironment: one transmissive material re-renders the entire
            scene every frame. */}
        <meshPhysicalMaterial
          color="#1689ab"
          transparent
          opacity={0.77}
          roughness={0.1}
          metalness={0.04}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Moving wavy top */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.01, 0]}
        geometry={geometry}
        material={material}
        renderOrder={6}
      />
    </group>
  );
}
