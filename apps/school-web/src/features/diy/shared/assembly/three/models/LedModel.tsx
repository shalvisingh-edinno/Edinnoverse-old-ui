'use client';

import { useAssemblyGltf } from '@/features/diy/shared/assembly/three/assemblyGltf';
import { Suspense, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Vec3 } from '../types';

/** Default red/amber through-hole LED used across Class 6–8 labs. */
export const LED_MODEL_URL = '/models/common/led.glb';
export const LED_GREEN_MODEL_URL = '/models/common/led-green.glb';
export const LED_YELLOW_MODEL_URL = '/models/common/led-yellow.glb';

function isLedModuleUrl(url: string) {
  return /led-yellow|led-green/i.test(url);
}

/** Return the bounding box of the largest-volume mesh (the LED dome/body). */
function largestMeshBox(root: THREE.Object3D): THREE.Box3 | null {
  let best: THREE.Box3 | null = null;
  let bestVol = 0;
  root.updateMatrixWorld(true);
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    const box = new THREE.Box3().setFromObject(mesh);
    const s = box.getSize(new THREE.Vector3());
    const vol = s.x * s.y * s.z;
    if (vol > bestVol) { bestVol = vol; best = box; }
  });
  return best;
}

function useScaledLedModel(url: string, targetSize: number) {
  const { scene } = useAssemblyGltf(url);
  return useMemo(() => {
    const clone = scene.clone(true);
    const moduleLed = isLedModuleUrl(url);

    // Yellow/green GLBs have pins along −Z → rotate so bulb is up, pins down.
    if (moduleLed) {
      clone.rotation.x = -Math.PI / 2;
      clone.updateMatrixWorld(true);
    }

    // For module LEDs, scale by the DOME size so the bulb matches the red LED.
    // Pins will extend below naturally — that's the correct real-world look.
    if (moduleLed) {
      const bodyBox = largestMeshBox(clone);
      const bodySize = bodyBox
        ? bodyBox.getSize(new THREE.Vector3())
        : new THREE.Box3().setFromObject(clone).getSize(new THREE.Vector3());
      const bodyMax = Math.max(bodySize.x, bodySize.y, bodySize.z, 1e-6);
      clone.scale.setScalar(targetSize / bodyMax);
    } else {
      const fitBox = new THREE.Box3().setFromObject(clone);
      const fitSize = fitBox.getSize(new THREE.Vector3());
      const maxDim = Math.max(fitSize.x, fitSize.y, fitSize.z, 1e-6);
      clone.scale.setScalar(targetSize / maxDim);
    }
    clone.updateMatrixWorld(true);

    // Center XZ on the dome; sit dome bottom on the floor.
    if (moduleLed) {
      const bodyBox = largestMeshBox(clone) ?? new THREE.Box3().setFromObject(clone);
      const center = bodyBox.getCenter(new THREE.Vector3());
      clone.position.x -= center.x;
      clone.position.z -= center.z;
      clone.position.y -= bodyBox.min.y;
    } else {
      const worldBox = new THREE.Box3().setFromObject(clone);
      const center = worldBox.getCenter(new THREE.Vector3());
      clone.position.x -= center.x;
      clone.position.z -= center.z;
      clone.position.y -= worldBox.min.y;
    }

    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      // Green body is very dark (#0f4e11) — brighten so it reads on the dark stage.
      if (moduleLed && /led-green/i.test(url) && mesh.material) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((mat, i) => {
          const m = (mat as THREE.MeshStandardMaterial).clone() as THREE.MeshStandardMaterial;
          if (m.color) {
            const hsl = { h: 0, s: 0, l: 0 };
            m.color.getHSL(hsl);
            if (hsl.l < 0.22) m.color.setHSL(0.33, 0.65, 0.28);
          }
          if (Array.isArray(mesh.material)) mesh.material[i] = m;
          else mesh.material = m;
        });
      }
    });
    return clone;
  }, [scene, targetSize, url]);
}

export function LedModel({
  position,
  lit = false,
  size = 0.7,
  modelUrl = LED_MODEL_URL,
  litColor = '#ffc107',
}: {
  position: Vec3;
  lit?: boolean;
  size?: number;
  modelUrl?: string;
  /** Emissive / point-light color when lit. */
  litColor?: string;
}) {
  const obj = useScaledLedModel(modelUrl, size);
  const ref = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.traverse((c) => {
      const m = c as THREE.Mesh;
      if (m.isMesh) {
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat?.emissive) {
          mat.emissive = new THREE.Color(lit ? litColor : '#555555');
          mat.emissiveIntensity = lit
            ? 1.4 + Math.sin(clock.getElapsedTime() * 4) * 0.4
            : 0.12;
        }
      }
    });
  });

  return (
    <group ref={ref} position={position}>
      <primitive object={obj} />
      {/*
        Stay mounted and dim to zero instead of unmounting. Three skips
        invisible/absent lights when it collects them, so mounting or unmounting
        one changes numPointLights — which is part of every material's shader
        program cache key. The whole scene would recompile on each blink.
      */}
      <pointLight color={litColor} intensity={lit ? 2 : 0} distance={3} decay={2} />
    </group>
  );
}

export function LedModelSuspense(props: {
  position: Vec3;
  lit?: boolean;
  size?: number;
  modelUrl?: string;
  litColor?: string;
}) {
  return (
    <Suspense fallback={null}>
      <LedModel {...props} />
    </Suspense>
  );
}
