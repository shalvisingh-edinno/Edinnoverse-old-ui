'use client';

import * as THREE from 'three';

/**
 * Geometry is keyed by star count and shared for the lifetime of the page.
 *
 * Mounting stars only at night (`{!isDay && <BrightNightStars />}`) used to
 * rebuild thousands of random points and a fresh ShaderMaterial on every Night
 * click — and never disposed the old buffers, so each toggle leaked one. Built
 * once and reused, a Day/Night switch costs nothing beyond a visibility flip.
 */
const geometryByCount = new Map<string, THREE.BufferGeometry>();
let sharedMaterial: THREE.ShaderMaterial | null = null;

function getStarGeometry(count: number, fullSky: boolean): THREE.BufferGeometry {
  const key = `${count}:${fullSky ? 'full' : 'dome'}`;
  const cached = geometryByCount.get(key);
  if (cached) return cached;

  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const radius = 90 + Math.random() * 90;
    const theta = Math.random() * Math.PI * 2;
    // Ground sims keep an upper dome. Space sims use a full sphere.
    const phi = fullSky ? Math.acos(2 * Math.random() - 1) : Math.acos(0.02 + Math.random() * 0.98);
    const i3 = i * 3;
    positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i3 + 1] = fullSky ? radius * Math.cos(phi) : Math.abs(radius * Math.cos(phi)) + 14;
    positions[i3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    const bright = 0.9 + Math.random() * 0.1;
    colors[i3] = bright;
    colors[i3 + 1] = bright;
    colors[i3 + 2] = bright;
    sizes[i] = 0.7 + Math.random() * 1.1;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
  geometryByCount.set(key, geo);
  return geo;
}

function getStarMaterial(): THREE.ShaderMaterial {
  if (sharedMaterial) return sharedMaterial;
  sharedMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uPixelRatio: {
        value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio, 2) : 1,
      },
      uBrightness: { value: 1.85 },
    },
    vertexShader: /* glsl */ `
      attribute float size;
      varying vec3 vColor;
      uniform float uPixelRatio;
      void main() {
        vColor = color;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = max(1.6, size * uPixelRatio * (110.0 / -mvPosition.z));
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      uniform float uBrightness;
      void main() {
        vec2 c = gl_PointCoord - vec2(0.5);
        float d = length(c);
        if (d > 0.5) discard;
        float alpha = smoothstep(0.5, 0.08, d);
        gl_FragColor = vec4(vColor * uBrightness, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
    fog: false,
    toneMapped: false,
  });
  return sharedMaterial;
}

/**
 * Bright unlit night sky — drei `<Stars>` vanishes under fog + ACES.
 * Shared by auto-headlight, motion detection, intrusion, farm, and outdoor sims.
 *
 * Keep it mounted and drive `visible` from the time of day rather than
 * mounting it conditionally: hidden objects are still shader-compiled behind
 * the loading cover, so the first Night click does not stall.
 *
 * depthTest stays ON so stars sit behind buildings / props (sky only).
 */
export function BrightNightStars({
  count = 4500,
  visible = true,
  fullSky = false,
}: {
  count?: number;
  visible?: boolean;
  /** Surround the camera on every side. Ground night skies stay an upper dome. */
  fullSky?: boolean;
}) {
  return (
    <points
      geometry={getStarGeometry(count, fullSky)}
      material={getStarMaterial()}
      visible={visible}
      frustumCulled={false}
      // Shared buffers — R3F must not dispose them when this instance unmounts.
      dispose={null}
    />
  );
}
