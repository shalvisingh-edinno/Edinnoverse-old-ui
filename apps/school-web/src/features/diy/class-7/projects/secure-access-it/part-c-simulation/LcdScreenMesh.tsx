'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

export function LcdScreenMesh({ line1, line2 = '' }: { line1: string; line2?: string }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 192;
    canvas.height = 48;
    return new THREE.CanvasTexture(canvas);
  }, []);

  useEffect(() => {
    const canvas = texture.image as HTMLCanvasElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#0a1628';
    ctx.fillRect(0, 0, 192, 48);
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, 188, 44);
    ctx.fillStyle = '#67e8f9';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const t1 = line1.length > 16 ? `${line1.slice(0, 15)}…` : line1;
    const t2 = line2.length > 16 ? `${line2.slice(0, 15)}…` : line2;
    ctx.fillText(t1, 8, 16);
    if (t2) ctx.fillText(t2, 8, 34);
    texture.needsUpdate = true;
  }, [line1, line2, texture]);

  return (
    <mesh position={[0, 0.4, 0.055]}>
      <planeGeometry args={[0.72, 0.22]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}
