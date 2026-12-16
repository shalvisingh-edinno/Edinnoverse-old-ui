'use client';

import { Suspense, useMemo } from 'react';
import { Bounds, Center } from '@react-three/drei';

import * as THREE from 'three';
import { ClientCanvas } from '@/components/three/ClientCanvas';
import { useDiyGltf } from '@/features/diy/shared/models';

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

/** Lift very dark albedo so modules read on dark tray cards. */
function brightenForTray(root: THREE.Object3D) {
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mats.forEach((mat, i) => {
      const m = (mat as THREE.MeshStandardMaterial).clone() as THREE.MeshStandardMaterial;
      if (m.color) {
        const hsl = { h: 0, s: 0, l: 0 };
        m.color.getHSL(hsl);
        if (hsl.l < 0.38) {
          m.color.setHSL(hsl.h, Math.min(1, hsl.s * 1.15), 0.45);
        }
        m.emissive = m.color.clone();
        m.emissiveIntensity = 0.28;
      }
      if (Array.isArray(mesh.material)) mesh.material[i] = m;
      else mesh.material = m;
    });
  });
}

function MiniModel({ url }: { url: string }) {
  const { scene } = useDiyGltf(url);
  const obj = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
      }
    });

    const moduleLed = isLedModuleUrl(url);

    if (moduleLed) {
      // Stand upright: bulb up, pins down.
      clone.rotation.x = -Math.PI / 2;
      clone.updateMatrixWorld(true);

      // Scale by the dome body so the bulb fills the card (pins extend below).
      const bodyBox = largestMeshBox(clone);
      const bodySize = bodyBox
        ? bodyBox.getSize(new THREE.Vector3())
        : new THREE.Box3().setFromObject(clone).getSize(new THREE.Vector3());
      const bodyMax = Math.max(bodySize.x, bodySize.y, bodySize.z, 1e-6);
      clone.scale.setScalar(2.2 / bodyMax);
      clone.updateMatrixWorld(true);

      // Center on the dome body so the bulb is prominent in the thumbnail.
      const framedBody = largestMeshBox(clone) ?? new THREE.Box3().setFromObject(clone);
      clone.position.sub(framedBody.getCenter(new THREE.Vector3()));
    } else {
      const box = new THREE.Box3().setFromObject(clone);
      const size = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z, 1e-6);
      clone.scale.setScalar(2.2 / maxDim);
      const b2 = new THREE.Box3().setFromObject(clone);
      clone.position.sub(b2.getCenter(new THREE.Vector3()));
    }

    brightenForTray(clone);
    return clone;
  }, [scene, url]);

  return (
    <Bounds fit clip observe margin={1.35}>
      <Center>
        <primitive object={obj} />
      </Center>
    </Bounds>
  );
}

export function DiyModelPreview({ url }: { url: string }) {
  return (
    <ClientCanvas
      containerClassName="absolute inset-0 h-full w-full"
      containerStyle={{ minHeight: 0 }}
      camera={{ position: [0, 0.4, 4], fov: 36, near: 0.01, far: 100 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      dpr={[1, 1.5]}
      style={{ width: '100%', height: '100%' }}
    >
      <color attach="background" args={['#1a2330']} />
      <ambientLight intensity={2.1} />
      <directionalLight position={[3, 5, 4]} intensity={1.6} />
      <directionalLight position={[-3, 2, -2]} intensity={0.85} color="#a8d4ff" />
      <hemisphereLight args={['#ffffff', '#2a3544', 0.65]} />
      <Suspense fallback={null}>
        <MiniModel url={url} />
      </Suspense>
    </ClientCanvas>
  );
}
