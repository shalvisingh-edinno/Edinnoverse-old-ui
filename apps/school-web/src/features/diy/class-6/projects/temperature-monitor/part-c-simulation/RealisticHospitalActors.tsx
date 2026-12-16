'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';

const SKIN = '#e8b896';
const SKIN_HOT = '#d97757';
const HAIR = '#9ca3af';
const GOWN = '#dbeafe';
const BLANKET = '#fef3c7';

interface RealisticPatientInBedProps {
  distressed?: boolean;
  showLabel?: boolean;
  label?: string;
}

/** Elderly Mr. Arora — detailed lying patient */
export function RealisticPatientInBed({
  distressed = false,
  showLabel = false,
  label = 'Mr. Arora',
}: RealisticPatientInBedProps) {
  const bodyRef = useRef<THREE.Group>(null);
  const leftArm = useRef<THREE.Group>(null);
  const chestRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (distressed) {
      const restless = Math.sin(t * 3.2) * 0.015;
      const breathe = Math.sin(t * 2.4) * 0.01;
      if (bodyRef.current) bodyRef.current.position.y = restless + breathe;
      if (chestRef.current) chestRef.current.scale.y = 1 + Math.sin(t * 2.4) * 0.035;
      if (leftArm.current) leftArm.current.rotation.z = -0.4 + Math.sin(t * 2.8) * 0.1;
    } else {
      const breathe = Math.sin(t * 1.6) * 0.005;
      if (bodyRef.current) bodyRef.current.position.y = breathe;
      if (chestRef.current) chestRef.current.scale.y = 1 + Math.sin(t * 1.6) * 0.018;
      if (leftArm.current) leftArm.current.rotation.z = -0.06;
    }
  });

  const skin = distressed ? SKIN_HOT : SKIN;

  return (
    <group rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.52, 0.06]}>
      <group ref={bodyRef}>
        {/* Pillow */}
        <mesh position={[0.4, 0, 0.1]} castShadow>
          <boxGeometry args={[0.4, 0.24, 0.11]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.92} />
        </mesh>
        <mesh position={[0.4, 0, 0.16]} castShadow>
          <boxGeometry args={[0.36, 0.18, 0.06]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.95} />
        </mesh>

        {/* Head */}
        <mesh position={[0.36, 0, 0.22]} castShadow>
          <sphereGeometry args={[0.125, 22, 22]} />
          <meshStandardMaterial color={skin} roughness={0.75} />
        </mesh>
        {/* Grey hair — elderly */}
        <mesh position={[0.36, 0.055, 0.16]} castShadow>
          <sphereGeometry args={[0.128, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
          <meshStandardMaterial color={HAIR} roughness={0.9} />
        </mesh>
        <mesh position={[0.36, 0.04, 0.2]} rotation={[0.2, 0, 0]}>
          <boxGeometry args={[0.2, 0.04, 0.1]} />
          <meshStandardMaterial color={HAIR} roughness={0.88} />
        </mesh>
        {/* Ears */}
        {[-0.1, 0.1].map((y) => (
          <mesh key={y} position={[0.36, y, 0.2]} rotation={[0, 0, y > 0 ? 0.3 : -0.3]} castShadow>
            <sphereGeometry args={[0.03, 10, 10]} />
            <meshStandardMaterial color={skin} roughness={0.8} />
          </mesh>
        ))}
        {/* Nose */}
        <mesh position={[0.46, 0, 0.23]} castShadow>
          <sphereGeometry args={[0.022, 10, 10]} />
          <meshStandardMaterial color={skin} roughness={0.78} />
        </mesh>
        {/* Closed eyes */}
        {[-0.045, 0.045].map((y) => (
          <mesh key={y} position={[0.44, y, 0.24]}>
            <boxGeometry args={[0.05, 0.01, 0.015]} />
            <meshStandardMaterial color="#78716c" />
          </mesh>
        ))}
        {/* Eyebrows */}
        {[-0.05, 0.05].map((y) => (
          <mesh key={y} position={[0.42, y, 0.25]} rotation={[0, 0, y > 0 ? 0.1 : -0.1]}>
            <boxGeometry args={[0.06, 0.008, 0.01]} />
            <meshStandardMaterial color="#6b7280" />
          </mesh>
        ))}
        {/* Mouth */}
        <mesh position={[0.44, -0.04, 0.23]}>
          <boxGeometry args={[0.04, 0.008, 0.01]} />
          <meshStandardMaterial color="#b45309" roughness={0.9} />
        </mesh>

        {/* Neck */}
        <mesh position={[0.2, 0, 0.18]} castShadow>
          <cylinderGeometry args={[0.05, 0.06, 0.1, 12]} />
          <meshStandardMaterial color={skin} />
        </mesh>

        {/* Torso — hospital gown */}
        <group ref={chestRef} position={[-0.02, 0, 0.14]}>
          <mesh castShadow>
            <capsuleGeometry args={[0.13, 0.5, 12, 18]} />
            <meshStandardMaterial color={GOWN} roughness={0.82} />
          </mesh>
          {/* Gown V-neck opening */}
          <mesh position={[0.18, 0.08, 0.06]} rotation={[0.3, 0, 0]}>
            <boxGeometry args={[0.12, 0.14, 0.03]} />
            <meshStandardMaterial color={skin} roughness={0.8} />
          </mesh>
          {/* Blanket over body */}
          <mesh position={[0, 0, 0.07]} castShadow>
            <boxGeometry args={[0.7, 0.4, 0.07]} />
            <meshStandardMaterial color={BLANKET} roughness={0.88} />
          </mesh>
          <mesh position={[0.08, 0.1, 0.09]} rotation={[0, 0, 0.12]} castShadow>
            <boxGeometry args={[0.26, 0.07, 0.04]} />
            <meshStandardMaterial color="#fde68a" roughness={0.9} />
          </mesh>
        </group>

        {/* Right arm */}
        <group position={[-0.1, 0.16, 0.18]}>
          <mesh rotation={[0, 0, 0.35]} castShadow>
            <capsuleGeometry args={[0.042, 0.26, 10, 14]} />
            <meshStandardMaterial color={GOWN} />
          </mesh>
          <mesh position={[0.1, 0.2, 0.02]} castShadow>
            <sphereGeometry args={[0.044, 12, 12]} />
            <meshStandardMaterial color={skin} />
          </mesh>
          {/* Hand fingers hint */}
          <mesh position={[0.14, 0.18, 0.04]} rotation={[0, 0, 0.2]}>
            <boxGeometry args={[0.06, 0.02, 0.03]} />
            <meshStandardMaterial color={skin} />
          </mesh>
        </group>

        {/* Left arm — weak raise when hot */}
        <group ref={leftArm} position={[0.1, -0.16, 0.18]} rotation={[0, 0, distressed ? -0.38 : -0.06]}>
          <mesh rotation={[0, 0, -0.45]} castShadow>
            <capsuleGeometry args={[0.042, 0.24, 10, 14]} />
            <meshStandardMaterial color={GOWN} />
          </mesh>
          <mesh position={[-0.09, 0.18, 0.02]} castShadow>
            <sphereGeometry args={[0.044, 12, 12]} />
            <meshStandardMaterial color={skin} />
          </mesh>
        </group>

        {/* Sweat when distressed */}
        {distressed &&
          [
            [0.42, 0.05, 0.26],
            [0.38, -0.03, 0.24],
            [0.4, 0.02, 0.28],
          ].map((pos, i) => (
            <mesh key={i} position={pos as [number, number, number]}>
              <sphereGeometry args={[0.011, 8, 8]} />
              <meshStandardMaterial color="#7dd3fc" transparent opacity={0.8} roughness={0.1} />
            </mesh>
          ))}
      </group>

      {showLabel && (
        <Html position={[0.38, 0, 0.44]} center distanceFactor={8} rotation={[Math.PI / 2, 0, 0]}>
          <div className="pointer-events-none whitespace-nowrap rounded-md border border-teal-400/50 bg-teal-950/95 px-2.5 py-1 text-[10px] font-bold text-teal-50 shadow-lg">
            {label}
          </div>
        </Html>
      )}
    </group>
  );
}

interface RealisticHospitalBedProps {
  position?: [number, number, number];
  rotationY?: number;
  highlight?: boolean;
  patientDistressed?: boolean;
  showPatientLabel?: boolean;
  variant?: 'primary' | 'secondary';
}

const BED_VARIANTS = {
  primary: {
    frame: '#0f766e',
    rail: '#14b8a6',
    mattress: '#ffffff',
    sheet: '#ccfbf1',
    headboard: '#0d9488',
  },
  secondary: {
    frame: '#1e40af',
    rail: '#3b82f6',
    mattress: '#f8fafc',
    sheet: '#dbeafe',
    headboard: '#2563eb',
  },
} as const;

export function RealisticHospitalBed({
  position = [0, 0, 0],
  rotationY = 0,
  highlight = false,
  patientDistressed = false,
  showPatientLabel = false,
  variant = 'primary',
}: RealisticHospitalBedProps) {
  const colors = BED_VARIANTS[variant];
  const frameColor = colors.frame;
  const railColor = colors.rail;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {[
        [-0.48, 0.14, -0.85],
        [0.48, 0.14, -0.85],
        [-0.48, 0.14, 0.85],
        [0.48, 0.14, 0.85],
      ].map((p, i) => (
        <group key={i} position={p as [number, number, number]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.035, 0.04, 0.28, 10]} />
            <meshStandardMaterial color={frameColor} metalness={0.75} roughness={0.35} />
          </mesh>
          <mesh position={[0, -0.16, 0]}>
            <sphereGeometry args={[0.05, 10, 10]} />
            <meshStandardMaterial color="#475569" metalness={0.6} />
          </mesh>
        </group>
      ))}

      <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.05, 0.1, 2.05]} />
        <meshStandardMaterial color={frameColor} metalness={0.55} roughness={0.4} />
      </mesh>

      <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.95, 0.14, 1.9]} />
        <meshStandardMaterial color={colors.mattress} roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.47, 0]} receiveShadow>
        <boxGeometry args={[0.92, 0.02, 1.85]} />
        <meshStandardMaterial color={colors.sheet} roughness={0.95} />
      </mesh>

      <mesh position={[0, 0.72, -0.92]} castShadow>
        <boxGeometry args={[1.02, 0.65, 0.08]} />
        <meshStandardMaterial color={colors.headboard} metalness={0.15} roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.78, -0.88]}>
        <boxGeometry args={[0.7, 0.35, 0.03]} />
        <meshStandardMaterial color="#ffffff" emissive={colors.headboard} emissiveIntensity={0.15} />
      </mesh>

      {[-0.5, 0.5].map((x) => (
        <group key={x} position={[x, 0.62, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.04, 0.45, 1.7]} />
            <meshStandardMaterial color={railColor} metalness={0.65} roughness={0.35} transparent opacity={0.92} />
          </mesh>
        </group>
      ))}

      {highlight && (
        <group position={[0.72, 0, -0.3]}>
          <mesh position={[0, 0.9, 0]} castShadow>
            <cylinderGeometry args={[0.02, 0.025, 1.8, 10]} />
            <meshStandardMaterial color={frameColor} metalness={0.8} />
          </mesh>
          <mesh position={[0, 1.75, 0]} castShadow>
            <cylinderGeometry args={[0.08, 0.08, 0.22, 12]} />
            <meshStandardMaterial color="#dbeafe" transparent opacity={0.55} roughness={0.05} />
          </mesh>
        </group>
      )}

      {highlight && (
        <RealisticPatientInBed distressed={patientDistressed} showLabel={showPatientLabel} label="Mr. Arora" />
      )}
    </group>
  );
}
