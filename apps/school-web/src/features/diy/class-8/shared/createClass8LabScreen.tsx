'use client';

import dynamic from 'next/dynamic';
import { useEffect, type ComponentType } from 'react';
import { Class7DiyLabScreen } from '@/components/LMS/Class7DiyLabScreen';
import {
  getClass8ProjectByLabRoute,
  type Class8LabRoute,
} from '@/lib/class8-diy-projects';
import type { DiyProjectConfig } from '@/features/diy/registry/types';
import { getProblemStoryForLab } from '@/features/diy/shared/problem-story/registry';
import { getPreAssemblyQuizForLab } from '@/features/diy/shared/pre-assembly-quiz';
import { getDiyModelsFolder } from '@/features/diy/shared/models';
import {
  DiyAssemblyChunkLoader,
  DiyEdibotChunkLoader,
  DiySimulationChunkLoader,
} from '@/features/diy/shared/DiyLabChunkLoaders';
import { useIdleChunkPrefetch } from '@/features/diy/shared/useIdleChunkPrefetch';

function withChunkReload<T>(loader: () => Promise<T>): () => Promise<T> {
  return async () => {
    try {
      return await loader();
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      const message = err instanceof Error ? err.message : String(err);
      if (
        typeof window !== 'undefined' &&
        (name === 'ChunkLoadError' || /Loading chunk [\w-]+ failed/i.test(message))
      ) {
        window.location.reload();
        return new Promise(() => undefined) as Promise<T>;
      }
      throw err;
    }
  };
}

export function createClass8LabScreen(options: {
  config: DiyProjectConfig;
  labRoute: Class8LabRoute;
  loadAssembly: () => Promise<{ default: ComponentType<{ onComplete?: () => void }> }>;
  loadBlockProgramming: () => Promise<{ default: ComponentType<{ onComplete?: () => void }> }>;
  loadSimulation?: () => Promise<{
    default: ComponentType<{ onComplete?: () => void; onRunAgain?: () => void }>;
  }>;
  modelsFolder?: string;
  /** Reuse GLBs from another LMS folder (e.g. Class 6 hospital assets). */
  extraSimulationModelFolders?: readonly string[];
  /**
   * Start fetching first-wave simulation GLBs while the student is still in
   * story / assembly / blocks (same Class 6 / 7 lazy-warmup pattern).
   */
  warmupSimulation?: () => void;
  /** @deprecated Prefer warmupSimulation — kept for older call sites. */
  simulationWarmup?: boolean;
  wiringSessionKey?: string;
  projectNum?: number;
  problemStory?: import('@/features/diy/shared/problem-story/types').DiyProblemStoryConfig;
}) {
  const projectMeta = getClass8ProjectByLabRoute(options.labRoute);
  const wiringSessionKey = options.wiringSessionKey ?? projectMeta?.wiringSessionKey;
  const projectNum = options.projectNum ?? projectMeta?.projectNum;
  const problemStory = options.problemStory ?? getProblemStoryForLab(options.labRoute);
  const preAssemblyQuiz = getPreAssemblyQuizForLab(options.labRoute);
  const modelsFolder = options.modelsFolder ?? getDiyModelsFolder(options.labRoute);

  const AssemblyLab = dynamic(withChunkReload(options.loadAssembly), {
    ssr: false,
    loading: () => <DiyAssemblyChunkLoader />,
  });
  const BlockProgrammingLab = dynamic(withChunkReload(options.loadBlockProgramming), {
    ssr: false,
    loading: () => <DiyEdibotChunkLoader message="Edibot is getting things ready..." />,
  });
  const SimulationLab = options.loadSimulation
    ? dynamic(withChunkReload(options.loadSimulation), {
        ssr: false,
        loading: () => <DiySimulationChunkLoader />,
      })
    : undefined;

  function Class8ProjectLabScreen({ onBack }: { onBack: () => void }) {
    const { config } = options;
    useEffect(() => {
      options.warmupSimulation?.();
    }, []);
    // Fetch part bundles early so opening Simulation skips its chunk round-trip.
    useIdleChunkPrefetch([options.loadAssembly, options.loadBlockProgramming, options.loadSimulation]);

    return (
      <Class7DiyLabScreen
        onBack={onBack}
        emoji={config.emoji}
        title={config.title}
        subtitle={config.subtitle}
        projectNum={projectNum}
        completionTitle={config.completionTitle}
        completionDescription={config.completionDescription}
        parts={config.parts}
        journey={config.journey}
        problemStory={problemStory}
        preAssemblyQuiz={preAssemblyQuiz}
        AssemblyLab={AssemblyLab}
        BlockProgrammingLab={BlockProgrammingLab}
        SimulationLab={SimulationLab}
        wiringSessionKey={wiringSessionKey}
        modelsFolder={modelsFolder}
        extraSimulationModelFolders={options.extraSimulationModelFolders}
        simulationWarmup={!!options.warmupSimulation || !!options.simulationWarmup}
      />
    );
  }

  return Class8ProjectLabScreen;
}
