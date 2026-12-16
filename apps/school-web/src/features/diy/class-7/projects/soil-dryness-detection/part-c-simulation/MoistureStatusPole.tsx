'use client';

import { useEffect, useMemo } from 'react';

import * as THREE from 'three';
import { fitGltfClone } from '@/features/diy/shared/simulation/environment';
import type { LedVisualState } from '@/features/diy/shared/virtual-deployment-arena/arduino/ledState';
import { ledVisualLabel } from '@/features/diy/shared/virtual-deployment-arena/arduino/ledState';
import { PITCH_SURFACE_Y } from '@/features/diy/shared/virtual-deployment-arena/three/FootballGroundActors';
import { SOIL_DRYNESS_SCENE_MODELS } from '../soilDrynessAssets';
import { useDiyGltf } from '@/features/diy/shared/models';

/**
 * Pitch ground corner (−X, −Z) — just outside the green (PITCH_BOUNDS ≈ ±9.5 / ±5.2).
 */
export const STATUS_CORNER = {
  pole: [-18.8, PITCH_SURFACE_Y, -10.4] as [number, number, number],
  poleRotY: 0.79 - Math.PI / 2,
  circuit: [-16.8, PITCH_SURFACE_Y + 0.05, -9.4] as [number, number, number],
  circuitRotY: Math.PI * 0.75,
  soil: [-15.4, PITCH_SURFACE_Y, -8.4] as [number, number, number],
} as const;

const POLE_HEIGHT = 9.5;
/** TV centered on the pole shaft, slightly in front so the screen clears the post. */
const TV_MOUNT: [number, number, number] = [0.55, 6.1, 0];
const TV_ROT_Y = Math.PI / 2;
const TV_SIZE = 2.4;

const _box = new THREE.Box3();
const _size = new THREE.Vector3();
const _v = new THREE.Vector3();

function fitLightPole(scene: THREE.Object3D, targetHeight: number) {
  const clone = scene.clone(true);
  _box.setFromObject(clone);
  _box.getSize(_size);
  clone.scale.setScalar(targetHeight / (_size.y || 1));

  _box.setFromObject(clone);
  clone.position.y -= _box.min.y;

  _box.setFromObject(clone);
  const yMax = _box.min.y + _box.getSize(_size).y * 0.45;
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  clone.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry?.attributes.position) return;
    const pos = mesh.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      _v.fromBufferAttribute(pos, i);
      mesh.localToWorld(_v);
      if (_v.y > yMax) continue;
      minX = Math.min(minX, _v.x);
      maxX = Math.max(maxX, _v.x);
      minZ = Math.min(minZ, _v.z);
      maxZ = Math.max(maxZ, _v.z);
    }
  });

  if (Number.isFinite(minX) && Number.isFinite(minZ)) {
    clone.position.x -= (minX + maxX) / 2;
    clone.position.z -= (minZ + maxZ) / 2;
  }

  clone.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.frustumCulled = true;
  });

  return clone;
}

const SCREEN_W = 2048;
const SCREEN_H = 1280;

function StatusScreenPlane({
  moisturePercent,
  threshold,
  ledVisualState,
}: {
  moisturePercent: number;
  threshold: number;
  ledVisualState: LedVisualState;
}) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = SCREEN_W;
    canvas.height = SCREEN_H;
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 16;
    map.generateMipmaps = false;
    map.minFilter = THREE.LinearFilter;
    map.magFilter = THREE.LinearFilter;
    return map;
  }, []);

  useEffect(() => () => texture.dispose(), [texture]);

  useEffect(() => {
    const canvas = texture.image as HTMLCanvasElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const moisture = Math.round(moisturePercent);
    const thresh = Math.round(threshold);
    const ledLabel = ledVisualLabel(ledVisualState);
    const ledOn = ledVisualState === 'on';
    const dry = moisture < thresh;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    ctx.fillStyle = '#061018';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(0, 0, SCREEN_W, 176);
    ctx.fillStyle = '#ecfeff';
    ctx.font = 'bold 88px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SOIL MOISTURE MONITOR', SCREEN_W / 2, 88);

    const drawRow = (label: string, value: string, y: number, valueColor: string) => {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 80px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(label, 144, y);
      ctx.fillStyle = valueColor;
      ctx.font = 'bold 136px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(value, SCREEN_W - 144, y);
    };

    drawRow('MOISTURE', `${moisture}%`, 440, dry ? '#f87171' : '#4ade80');
    drawRow('THRESHOLD', `${thresh}%`, 700, '#38bdf8');
    drawRow('LED', ledLabel, 960, ledOn ? '#fbbf24' : '#64748b');

    ctx.fillStyle = ledOn ? '#fbbf24' : '#334155';
    ctx.beginPath();
    ctx.arc(288, 1140, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 64px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(ledOn ? 'Status: ALERT (dry soil)' : 'Status: OK', 384, 1148);

    texture.needsUpdate = true;
  }, [moisturePercent, threshold, ledVisualState, texture]);

  // In front of the TV bezel — faces the camera / pitch.
  return (
    <mesh position={[0, 0, 0.08]} renderOrder={2}>
      <planeGeometry args={[TV_SIZE * 0.9, TV_SIZE * 0.54]} />
      <meshBasicMaterial map={texture} toneMapped={false} depthTest side={THREE.DoubleSide} />
    </mesh>
  );
}

/**
 * Light pole at the pitch ground corner with TV (moisture / threshold / LED status).
 */
export function MoistureStatusPole({
  moisturePercent,
  threshold,
  ledVisualState,
}: {
  moisturePercent: number;
  threshold: number;
  ledVisualState: LedVisualState;
}) {
  const { scene: poleScene } = useDiyGltf(SOIL_DRYNESS_SCENE_MODELS.lightPole);
  const { scene: tvScene } = useDiyGltf(SOIL_DRYNESS_SCENE_MODELS.tvScreen);

  const pole = useMemo(() => fitLightPole(poleScene, POLE_HEIGHT), [poleScene]);
  const tv = useMemo(
    () =>
      fitGltfClone(tvScene, TV_SIZE, {
        groundY: false,
        castShadow: false,
        receiveShadow: true,
      }),
    [tvScene],
  );

  return (
    <group position={STATUS_CORNER.pole} rotation={[0, STATUS_CORNER.poleRotY, 0]}>
      <primitive object={pole} />
      <group position={TV_MOUNT} rotation={[0, TV_ROT_Y, 0]}>
        <primitive object={tv} />
        <StatusScreenPlane
          moisturePercent={moisturePercent}
          threshold={threshold}
          ledVisualState={ledVisualState}
        />
      </group>
    </group>
  );
}

useDiyGltf.preload(SOIL_DRYNESS_SCENE_MODELS.lightPole);
useDiyGltf.preload(SOIL_DRYNESS_SCENE_MODELS.tvScreen);
