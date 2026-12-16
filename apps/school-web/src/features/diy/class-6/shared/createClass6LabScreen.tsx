'use client';

import dynamic from 'next/dynamic';
import { useEffect, type ComponentType } from 'react';
import { Class7DiyLabScreen } from '@/components/LMS/Class7DiyLabScreen';
import {
  getClass5ProjectByLabRoute,
  type Class5LabRoute,
} from '@/lib/class5-diy-projects';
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

/** Recover from stale Next.js chunks after .next cache resets / HMR races. */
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

const CLASS_6_WIRING_KEYS: Record<Class5LabRoute, string> = {
  diylab: 'class6-soil-detection',
  diylab2: 'class6-motion-detection',
  diylab3: 'class6-auto-headlight',
  diylab4: 'class6-intrusion-alert',
  diylab5: 'class6-obstacle-alert',
  diylab6: 'class6-visitor-counter',
  diylab7: 'class6-temp-monitor',
};

export function createClass6LabScreen(options: {
  config: DiyProjectConfig;
  labRoute: Class5LabRoute;
  loadAssembly: () => Promise<{ default: ComponentType<{ onComplete?: () => void }> }>;
  loadBlockProgramming: () => Promise<{ default: ComponentType<{ onComplete?: () => void }> }>;
  loadSimulation?: () => Promise<{ default: ComponentType<{ onComplete?: () => void }> }>;
  /** Start fetching simulation GLBs while the student is still in story / assembly / blocks. */
  warmupSimulation?: () => void;
  projectNum?: number;
  problemStory?: import('@/features/diy/shared/problem-story/types').DiyProblemStoryConfig;
  preAssemblyQuiz?: import('@/features/diy/shared/pre-assembly-quiz/types').DiyPreAssemblyQuizConfig;
}) {
  const projectMeta = getClass5ProjectByLabRoute(options.labRoute);
  const projectNum = options.projectNum ?? projectMeta?.projectNum;
  const wiringSessionKey = CLASS_6_WIRING_KEYS[options.labRoute];
  const problemStory = options.problemStory ?? getProblemStoryForLab(options.labRoute);
  const preAssemblyQuiz = options.preAssemblyQuiz ?? getPreAssemblyQuizForLab(options.labRoute);
  const modelsFolder = getDiyModelsFolder(options.labRoute);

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

  function Class6ProjectLabScreen({ onBack }: { onBack: () => void }) {
    const { config } = options;
    useEffect(() => {
      options.warmupSimulation?.();
    }, []);
    // Fetch part bundles early so opening Simulation skips its chunk round-trip.
    useIdleChunkPrefetch([options.loadAssembly, options.loadBlockProgramming, options.loadSimulation]);
    // Shared shell: stage-progress save/load + resume navigation (Class 6 + 7).
    return (
      <Class7DiyLabScreen
        onBack={onBack}
        emoji={config.emoji}
        title={config.title}
        subtitle=""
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
        extraSimulationModelFolders={
          options.labRoute === 'diylab' ? undefined : (['common'] as const)
        }
        simulationWarmup={!!options.warmupSimulation}
        simulationStoryRestart={options.labRoute === 'diylab'}
      />
    );
  }

  return Class6ProjectLabScreen;
}
