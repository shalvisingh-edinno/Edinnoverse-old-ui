'use client';

import { Html, Line } from '@react-three/drei';
import type { Vec3 } from './types';

export function WiringPinMarker({
  position,
  label,
  color,
  active,
  dim,
  connected,
  labelOffset,
  onClick,
}: {
  position: Vec3;
  label: string;
  color: string;
  active?: boolean;
  dim?: boolean;
  connected?: boolean;
  labelOffset?: Vec3;
  onClick?: () => void;
}) {
  const bg = connected ? '#4caf50' : color;
  const off: Vec3 = labelOffset ?? [0, 0.34, 0];

  return (
    <group position={position}>
      <mesh
        onClick={(e) => {
          e.stopPropagation();
          onClick?.();
        }}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <cylinderGeometry
          args={[active ? 0.07 : 0.055, active ? 0.07 : 0.055, 0.06, 16]}
        />
        <meshStandardMaterial
          color={bg}
          emissive={bg}
          emissiveIntensity={active ? 2.0 : dim ? 0.2 : 0.8}
          toneMapped={false}
          transparent
          opacity={dim ? 0.4 : 1}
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
        opacity={dim ? 0.4 : 0.85}
        depthTest={false}
        depthWrite={false}
        renderOrder={10}
      />
      <Html
        center
        distanceFactor={7}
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
            border: `1.5px solid ${bg}`,
            color: active ? '#000' : '#fff',
            padding: '2px 6px',
            borderRadius: '5px',
            fontSize: '9px',
            fontWeight: 700,
            whiteSpace: 'nowrap',
            cursor: onClick ? 'pointer' : 'default',
            pointerEvents: onClick ? 'auto' : 'none',
            opacity: dim ? 0.45 : 1,
            boxShadow: active ? `0 0 14px ${color}` : 'none',
          }}
        >
          {connected ? '✓ ' : ''}
          {label}
        </button>
      </Html>
    </group>
  );
}
