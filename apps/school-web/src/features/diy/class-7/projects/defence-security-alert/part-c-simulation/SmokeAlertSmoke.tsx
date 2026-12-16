'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';

import * as THREE from 'three';
import { useDiyGltf } from '@/features/diy/shared/models';

/**
 * Smoke for the ammunition-room fire, built from `tvman_smoke.glb` — textured
 * alpha cards that read as real smoke from any angle.
 *
 * `evanescent_smoke.glb` was tried here and removed: it carries no textures at
 * all (its Sketchfab look came from shader settings that don't survive glTF
 * export), so it rendered as bare torus ribbons wrapped in a `hide` masking
 * cube rather than as smoke.
 *
 * Every material is cloned before use and forced to `depthWrite = false` so the
 * cards blend with each other instead of punching holes in the room. While the
 * air is clear the puffs stay mounted but hidden and skip their frame work.
 */

const PUFF_URL = '/models/defence-security-alert/tvman_smoke.glb';

/** Below this the smoke is invisible anyway, so the whole subtree is hidden. */
export const SMOKE_VISIBLE_THRESHOLD = 0.02;

useDiyGltf.preload(PUFF_URL);

type SmokeMaterials = {
  object: THREE.Object3D;
  materials: THREE.MeshStandardMaterial[];
};

/**
 * Clone a smoke GLB, normalise it to `targetHeight`, and hand back its
 * materials so opacity and colour can be driven per frame.
 */
function useSmokeClone(url: string, targetHeight: number): SmokeMaterials {
  const { scene } = useDiyGltf(url);

  return useMemo(() => {
    const object = scene.clone(true);
    object.position.set(0, 0, 0);
    object.rotation.set(0, 0, 0);
    object.scale.setScalar(1);
    object.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(object);
    const size = box.getSize(new THREE.Vector3());
    object.scale.setScalar(targetHeight / Math.max(size.y, 1e-4));
    object.updateMatrixWorld(true);

    const fitted = new THREE.Box3().setFromObject(object);
    const center = fitted.getCenter(new THREE.Vector3());
    object.position.x -= center.x;
    object.position.z -= center.z;
    object.position.y -= fitted.min.y;

    const materials: THREE.MeshStandardMaterial[] = [];
    object.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      // Smoke must never occlude the soldiers or write shadows.
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = false;
      mesh.renderOrder = 10;

      const own = (source: THREE.Material) => {
        if (!source?.clone) return source;
        const mat = source.clone() as THREE.MeshStandardMaterial;
        mat.transparent = true;
        mat.depthWrite = false;
        mat.side = THREE.DoubleSide;
        mat.toneMapped = false;
        mat.needsUpdate = true;
        materials.push(mat);
        return mat;
      };
      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map(own);
      } else if (mesh.material) {
        mesh.material = own(mesh.material);
      }
    });

    return { object, materials };
  }, [scene, targetHeight]);
}

/**
 * Real smoke is not one colour: the sooty plume straight off burning
 * insulation is near-black, while the cooler steam-laden smoke that spreads out
 * and escapes the doorway is pale. Mixing the two is what makes it read as a
 * fire rather than grey fog.
 */
export type SmokeTone = 'white' | 'grey' | 'black';

const TONE_COLORS: Record<SmokeTone, THREE.Color> = {
  white: new THREE.Color('#e8eaed'),
  grey: new THREE.Color('#9aa0a6'),
  black: new THREE.Color('#2b2b2e'),
};

/**
 * Dark soot needs more opacity than pale smoke to register against the dim
 * interior; the white exterior plume needs it to stand off the concrete facade.
 */
const TONE_OPACITY: Record<SmokeTone, number> = {
  white: 0.72,
  grey: 0.52,
  black: 0.68,
};

const SMOKE_WARM = new THREE.Color('#c98b5a');
const scratchTint = new THREE.Color();

function applySmokeLook(
  materials: THREE.MeshStandardMaterial[],
  opacity: number,
  heat: number,
  tone: SmokeTone,
) {
  scratchTint
    .copy(TONE_COLORS[tone])
    .lerp(SMOKE_WARM, THREE.MathUtils.clamp(heat, 0, 1) * 0.35);
  for (const mat of materials) {
    mat.opacity = opacity;
    mat.color.copy(scratchTint);
  }
}

/**
 * Sprite-card puffs that drift up and outward. Each gets its own phase so the
 * cluster never pulses in unison.
 */
function SmokePuff({
  origin,
  intensity,
  heat,
  seed,
  rise,
  scale,
  tone = 'grey',
  drift = 0,
  visible = true,
}: {
  origin: [number, number, number];
  intensity: number;
  heat: number;
  seed: number;
  rise: number;
  scale: number;
  tone?: SmokeTone;
  /** Metres of travel along +Z per cycle — used to push smoke out the door. */
  drift?: number;
  visible?: boolean;
}) {
  const root = useRef<THREE.Group>(null);
  const { object, materials } = useSmokeClone(PUFF_URL, 1.1);

  useFrame((state) => {
    if (!visible) return;
    const t = state.clock.elapsedTime;
    // Each puff fades in over its own stretch of the rise, so the column reads
    // as a continuous stream instead of a blinking cluster.
    const cycle = (t * rise + seed) % 1;
    const fade = Math.sin(cycle * Math.PI);
    applySmokeLook(materials, fade * intensity * TONE_OPACITY[tone], heat * (1 - cycle), tone);

    if (!root.current) return;
    root.current.position.set(
      origin[0] + Math.sin(t * 0.6 + seed * 6) * 0.22 * cycle,
      origin[1] + cycle * 1.5 * intensity,
      origin[2] + Math.cos(t * 0.45 + seed * 5) * 0.18 * cycle + cycle * drift,
    );
    root.current.rotation.y = t * 0.25 + seed * 4;
    root.current.scale.setScalar(scale * (0.5 + cycle * 0.9) * (0.5 + intensity * 0.7));
  });

  return (
    <group ref={root} visible={visible}>
      <primitive object={object} />
    </group>
  );
}

/**
 * Spread across the room's full footprint so the whole space fills, not just a
 * column over the wire. Tone follows distance from the fire: black soot at the
 * source behind the crates, grey through the middle, and pale smoke out at the
 * edges and up under the ceiling where it has cooled and spread.
 */
const PUFF_SEEDS: {
  origin: [number, number, number];
  seed: number;
  rise: number;
  scale: number;
  tone: SmokeTone;
}[] = [
  // Sooty core, right at the melted wire
  { origin: [0.15, 0.45, -2.85], seed: 0.0, rise: 0.26, scale: 1.15, tone: 'black' },
  { origin: [0.35, 0.4, -3.05], seed: 0.12, rise: 0.3, scale: 0.95, tone: 'black' },
  { origin: [-0.1, 0.5, -2.6], seed: 0.24, rise: 0.22, scale: 1.1, tone: 'black' },

  // Mid-room body
  { origin: [-0.9, 0.45, -2.3], seed: 0.36, rise: 0.21, scale: 1.4, tone: 'grey' },
  { origin: [0.95, 0.5, -3.4], seed: 0.46, rise: 0.28, scale: 1.25, tone: 'grey' },
  { origin: [-0.4, 0.4, -4.3], seed: 0.56, rise: 0.19, scale: 1.5, tone: 'grey' },
  { origin: [1.35, 0.45, -1.9], seed: 0.66, rise: 0.24, scale: 1.2, tone: 'grey' },
  { origin: [-1.5, 0.4, -5.2], seed: 0.74, rise: 0.17, scale: 1.45, tone: 'grey' },
  { origin: [1.6, 0.5, -4.8], seed: 0.82, rise: 0.2, scale: 1.3, tone: 'grey' },

  // Pale smoke pooling high and at the far corners
  { origin: [-1.9, 1.5, -3.6], seed: 0.9, rise: 0.14, scale: 1.7, tone: 'white' },
  { origin: [1.9, 1.6, -2.7], seed: 0.96, rise: 0.13, scale: 1.65, tone: 'white' },
  { origin: [0.1, 1.8, -4.9], seed: 0.06, rise: 0.12, scale: 1.8, tone: 'white' },
  { origin: [-0.8, 1.7, -1.5], seed: 0.3, rise: 0.15, scale: 1.55, tone: 'white' },
];

/**
 * Fire smoke inside the ammunition room. `intensity` is the same 0–1 signal the
 * MQ2 reading is derived from, so the visible smoke and the sensor value can
 * never disagree.
 */
export function RoomFireSmoke({ intensity, heat }: { intensity: number; heat: number }) {
  // Stays mounted and hides instead: remounting re-clones every puff GLB each
  // time the smoke crosses the threshold, which hitched the frame.
  const visible = intensity > SMOKE_VISIBLE_THRESHOLD;
  return (
    <group visible={visible}>
      {PUFF_SEEDS.map((puff, i) => (
        <SmokePuff
          key={i}
          origin={puff.origin}
          intensity={intensity}
          // Only the sooty core sits close enough to the wire to be warmed.
          heat={puff.tone === 'black' ? heat : 0}
          seed={puff.seed}
          rise={puff.rise}
          scale={puff.scale}
          tone={puff.tone}
          visible={visible}
        />
      ))}
    </group>
  );
}

/**
 * Smoke on the courtyard side of the facade. Three groups, because a fire this
 * size does not politely exit through one hole:
 *
 * - the doorway itself, billowing out at head height
 * - low spill that creeps along the apron either side of the doors
 * - seepage escaping along the roofline above the lintel
 *
 * These sit in front of the facade (`+Z`) so they read from the FOB and
 * approach cameras, which is the whole point — the soldiers outside have to be
 * able to see the building smoking.
 */
const DOORWAY_SEEDS = [
  // Straight out of the doorway
  { x: 0, openY: 1.3, shutY: 0.7, z: 0.35, seed: 0.15, rise: 0.2, scale: 2.0, strength: 1, drift: 2.8 },
  { x: 0.7, openY: 1.1, shutY: 0.55, z: 0.5, seed: 0.42, rise: 0.17, scale: 1.7, strength: 0.9, drift: 2.2 },
  { x: -0.7, openY: 1.15, shutY: 0.6, z: 0.45, seed: 0.68, rise: 0.19, scale: 1.75, strength: 0.9, drift: 2.4 },
  { x: 0.15, openY: 1.9, shutY: 1.1, z: 0.8, seed: 0.85, rise: 0.14, scale: 2.3, strength: 0.8, drift: 3.4 },

  // Low spill creeping across the apron
  { x: 1.5, openY: 0.35, shutY: 0.3, z: 0.6, seed: 0.05, rise: 0.13, scale: 1.9, strength: 0.7, drift: 1.8 },
  { x: -1.5, openY: 0.35, shutY: 0.3, z: 0.6, seed: 0.55, rise: 0.12, scale: 1.9, strength: 0.7, drift: 1.9 },

  // Seepage along the roofline, above the blast-door lintel
  { x: 0.9, openY: 2.8, shutY: 2.7, z: 0.3, seed: 0.33, rise: 0.11, scale: 2.1, strength: 0.75, drift: 1.6 },
  { x: -1.0, openY: 2.85, shutY: 2.75, z: 0.3, seed: 0.77, rise: 0.1, scale: 2.2, strength: 0.75, drift: 1.5 },
];

/**
 * Smoke escaping the doorway once the blast doors part — the cue the soldiers
 * outside react to.
 */
export function DoorwaySmoke({
  intensity,
  z,
  doorOpen,
}: {
  intensity: number;
  z: number;
  doorOpen: boolean;
}) {
  // Closed doors slow the smoke down, they do not seal the building — the old
  // 0.3 factor made the exterior plume invisible from the courtyard cameras.
  const escape = intensity * (doorOpen ? 1 : 0.7);
  const visible = escape > SMOKE_VISIBLE_THRESHOLD;
  // Always pale: this is the cooled smoke that has spread across the room
  // before finding the door, and it has to stay legible against the dark
  // courtyard so the soldiers outside visibly have something to react to.
  return (
    <group visible={visible}>
      {DOORWAY_SEEDS.map((puff, i) => (
        <SmokePuff
          key={i}
          origin={[puff.x, (doorOpen ? puff.openY : puff.shutY), z + puff.z]}
          intensity={escape * puff.strength}
          heat={0}
          seed={puff.seed}
          rise={puff.rise}
          scale={puff.scale}
          tone="white"
          // Rolls out into the courtyard once the doors part.
          drift={doorOpen ? puff.drift : puff.drift * 0.25}
          visible={visible}
        />
      ))}
    </group>
  );
}