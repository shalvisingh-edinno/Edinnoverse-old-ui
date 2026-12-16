'use client';

import { Suspense, useMemo } from 'react';
import { useDiyGltf } from '@/features/diy/shared/models';
import { fitGltfClone } from './gltfFit';

export type SceneryPlacement = {
  position: [number, number, number];
  rotationY?: number;
  /** Override longest-axis size for this instance. */
  size?: number;
};

type ModelBatchProps = {
  url: string;
  defaultSize: number;
  placements: readonly SceneryPlacement[];
  castShadow?: boolean;
};

/** One GLTF load → N lightweight clones (shared materials from source). */
function ModelBatch({ url, defaultSize, placements, castShadow = false }: ModelBatchProps) {
  const { scene } = useDiyGltf(url);
  const clones = useMemo(
    () =>
      placements.map((p) =>
        fitGltfClone(scene, p.size ?? defaultSize, {
          castShadow,
          receiveShadow: false,
        }),
      ),
    [scene, placements, defaultSize, castShadow],
  );

  return (
    <group>
      {clones.map((obj, i) => {
        const p = placements[i]!;
        return (
          <group key={`${url}-${i}`} position={p.position} rotation={[0, p.rotationY ?? 0, 0]}>
            <primitive object={obj} />
          </group>
        );
      })}
    </group>
  );
}

/**
 * Default roadside layout for road scenes (drive along −Z).
 * Trees near the curb; buildings set further back.
 */
export const DEFAULT_ROADSIDE_TREES = {
  stylized: [
    { position: [-13.5, 0, 10], rotationY: 0.2, size: 6.5 },
    { position: [14, 0, 4], rotationY: -0.4, size: 7 },
    { position: [-14, 0, -18], rotationY: 1.1, size: 6.2 },
    { position: [13.5, 0, -32], rotationY: 0.6, size: 6.8 },
    { position: [-13, 0, -48], rotationY: -0.3, size: 6.4 },
  ] as const satisfies readonly SceneryPlacement[],
  monstera: [
    { position: [12.5, 0, 12], rotationY: 0.5, size: 4.2 },
    { position: [-12.8, 0, -4], rotationY: -0.8, size: 4 },
    { position: [13.2, 0, -22], rotationY: 1.4, size: 4.5 },
    { position: [-13.5, 0, -40], rotationY: 0.2, size: 3.8 },
  ] as const satisfies readonly SceneryPlacement[],
  mango: [
    { position: [-15, 0, 2], rotationY: 0.9, size: 7.5 },
    { position: [15.5, 0, -8], rotationY: -1.2, size: 8 },
    { position: [-15.2, 0, -28], rotationY: 0.4, size: 7.2 },
    { position: [14.8, 0, -52], rotationY: 1.6, size: 7.8 },
  ] as const satisfies readonly SceneryPlacement[],
  animate: [
    { position: [13, 0, -2], rotationY: 0.3, size: 5.5 },
    { position: [-13.2, 0, -14], rotationY: -0.5, size: 5.2 },
    { position: [13.8, 0, -42], rotationY: 1.0, size: 5.8 },
  ] as const satisfies readonly SceneryPlacement[],
} as const;

export const DEFAULT_ROADSIDE_BUILDINGS = [
  { position: [-20, 0, 8], rotationY: Math.PI / 2, size: 14 },
  { position: [-21, 0, -6], rotationY: Math.PI / 2 + 0.08, size: 12 },
  { position: [-20.5, 0, -24], rotationY: Math.PI / 2 - 0.05, size: 16 },
  { position: [-21.5, 0, -44], rotationY: Math.PI / 2, size: 13 },
  { position: [20, 0, 6], rotationY: -Math.PI / 2, size: 15 },
  { position: [21, 0, -10], rotationY: -Math.PI / 2 + 0.1, size: 12 },
  { position: [20.5, 0, -30], rotationY: -Math.PI / 2, size: 17 },
  { position: [21.5, 0, -50], rotationY: -Math.PI / 2 - 0.06, size: 14 },
] as const satisfies readonly SceneryPlacement[];

export type RoadsideSceneryProps = {
  trees?: {
    stylized?: readonly SceneryPlacement[];
    monstera?: readonly SceneryPlacement[];
    mango?: readonly SceneryPlacement[];
    animate?: readonly SceneryPlacement[];
  };
  buildings?: readonly SceneryPlacement[];
  oldBuildings?: readonly SceneryPlacement[];
  abandonedBuildings?: readonly SceneryPlacement[];
  /** Buildings cast soft shadows; trees stay shadow-free for performance. */
  buildingShadows?: boolean;
  /**
   * Folder with stylized_tree.glb, building_06.glb, etc.
   * Defaults to `/models/common/environment`.
   */
  modelBase?: string;
};

const DEFAULT_MODEL_BASE = '/models/common/environment';

function envModelUrl(base: string, file: string) {
  return `${base.replace(/\/$/, '')}/${file}`;
}

/**
 * Shared roadside trees + buildings for any simulation road scene.
 * Defaults to `/models/common/environment/`; pass `modelBase` for a local folder.
 */
export function RoadsideScenery({
  trees = DEFAULT_ROADSIDE_TREES,
  buildings = DEFAULT_ROADSIDE_BUILDINGS,
  oldBuildings = [],
  abandonedBuildings = [],
  buildingShadows = false,
  modelBase = DEFAULT_MODEL_BASE,
}: RoadsideSceneryProps) {
  const stylized = trees.stylized ?? DEFAULT_ROADSIDE_TREES.stylized;
  const monstera = trees.monstera ?? DEFAULT_ROADSIDE_TREES.monstera;
  const mango = trees.mango ?? DEFAULT_ROADSIDE_TREES.mango;
  const animate = trees.animate ?? DEFAULT_ROADSIDE_TREES.animate;

  return (
    <Suspense fallback={null}>
      <group name="roadside-scenery">
        <ModelBatch url={envModelUrl(modelBase, 'stylized_tree.glb')} defaultSize={6.5} placements={stylized} />
        <ModelBatch url={envModelUrl(modelBase, 'monstera_tree.glb')} defaultSize={4} placements={monstera} />
        <ModelBatch url={envModelUrl(modelBase, 'mango_tree.glb')} defaultSize={7.5} placements={mango} />
        <ModelBatch url={envModelUrl(modelBase, 'tree_animate.glb')} defaultSize={5.5} placements={animate} />
        <ModelBatch
          url={envModelUrl(modelBase, 'building_06.glb')}
          defaultSize={14}
          placements={buildings}
          castShadow={buildingShadows}
        />
        {oldBuildings.length > 0 ? (
          <ModelBatch
            url={envModelUrl(modelBase, 'old_building.glb')}
            defaultSize={14}
            placements={oldBuildings}
            castShadow={buildingShadows}
          />
        ) : null}
        {abandonedBuildings.length > 0 ? (
          <ModelBatch
            url={envModelUrl(modelBase, 'abandoned_building.glb')}
            defaultSize={14}
            placements={abandonedBuildings}
            castShadow={buildingShadows}
          />
        ) : null}
      </group>
    </Suspense>
  );
}
