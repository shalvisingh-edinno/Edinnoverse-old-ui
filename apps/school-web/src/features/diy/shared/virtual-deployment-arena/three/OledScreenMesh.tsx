'use client';

import { useEffect, useMemo } from 'react';
import type {} from '@react-three/fiber';
import * as THREE from 'three';

export function OledScreenMesh({ text, isDry }: { text: string; isDry: boolean }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 64;
    return new THREE.CanvasTexture(canvas);
  }, []);

  useEffect(() => {
    const canvas = texture.image as HTMLCanvasElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#050810';
    ctx.fillRect(0, 0, 128, 64);
    ctx.strokeStyle = '#1e3a5f';
    ctx.strokeRect(2, 2, 124, 60);
    ctx.fillStyle = isDry ? '#ff5555' : '#55ff88';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const display = text.length > 16 ? `${text.slice(0, 15)}…` : text;
    ctx.fillText(display, 64, 32);
    texture.needsUpdate = true;
  }, [text, isDry, texture]);

  return (
    <mesh position={[0, 0.52, 0.01]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[0.48, 0.24]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}
