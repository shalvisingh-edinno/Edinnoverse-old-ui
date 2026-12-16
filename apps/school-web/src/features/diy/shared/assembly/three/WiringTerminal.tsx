'use client';

import { Html, Line } from '@react-three/drei';
import type { Vec3 } from './types';

export function WiringTerminal({
  position,
  label,
  color,
  active,
  connected,
  labelOffset,
  htmlCenter,
  onClick,
}: {
  position: Vec3;
  label: string;
  color: string;
  active?: boolean;
  connected?: boolean;
  labelOffset?: Vec3;
  /** Match Class 6/7 OLED: bottom-anchor labels so short fans don't overlap. */
  htmlCenter?: boolean;
  onClick?: () => void;
}) {
  const bg = connected ? '#4caf50' : color;
  const off: Vec3 = labelOffset ?? [0, 0.36, 0];
  const centered = htmlCenter ?? true;

  return (
    <group position={position}>
      <mesh
        onClick={(e) => {
          e.stopPropagation();
          onClick?.();
        }}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <sphereGeometry args={[active ? 0.065 : 0.055, 16, 16]} />
        <meshStandardMaterial
          color={bg}
          emissive={bg}
          emissiveIntensity={active ? 1.8 : 0.7}
          toneMapped={false}
          depthTest
          depthWrite
        />
      </mesh>
      <Line
        points={[[0, 0, 0], off]}
        color={bg}
        lineWidth={1.5}
        dashed
        dashSize={0.09}
        gapSize={0.07}
        transparent
        opacity={0.85}
        // Always draw leader lines on top of component meshes (Class 6/7 behavior)
        depthTest={false}
        depthWrite={false}
        renderOrder={10}
      />
      <Html
        center={centered}
        distanceFactor={6}
        position={off}
        zIndexRange={[100, 50]}
      >
        <button
          onClick={(e) => {
            e.stopPropagation();
            onClick?.();
          }}
          style={{
            background: active
              ? color
              : connected
                ? '#1b5e20'
                : 'rgba(0,0,0,0.82)',
            border: `2px solid ${bg}`,
            color: active ? '#000' : '#fff',
            padding: '3px 8px',
            borderRadius: '8px',
            fontSize: '11px',
            fontWeight: 800,
            whiteSpace: 'nowrap',
            cursor: onClick ? 'pointer' : 'default',
            pointerEvents: 'auto',
            boxShadow: active ? `0 0 12px ${color}` : 'none',
            transform: centered ? undefined : 'translateX(-50%)',
          }}
        >
          {connected ? '✓ ' : ''}
          {label}
        </button>
      </Html>
    </group>
  );
}
