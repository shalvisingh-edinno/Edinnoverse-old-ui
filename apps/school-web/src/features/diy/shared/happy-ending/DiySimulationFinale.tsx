'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useDiyLabTheme } from '@/context/DiyLabThemeContext';
import { DiyHappyEndingFinalMessage } from './DiyHappyEndingFinalMessage';
import { DiyHappyEndingScene } from './DiyHappyEndingScene';
import type { DiyHappyEndingConfig } from './types';

type SimulationPhase = 'arena' | 'happy-ending' | 'final-message';

export interface DiySimulationArenaApi {
  arenaKey: number;
  onMissionComplete: () => void;
  onRunAgain: () => void;
}

interface DiySimulationHappyEndingFlowProps {
  config: DiyHappyEndingConfig;
  onComplete?: () => void;
  onRunAgain?: () => void;
  renderArena: (api: DiySimulationArenaApi) => ReactNode;
}

/** Shared Class 6 / 7 / 8 flow: arena → image+Narration scene → Mission Complete card. */
export function DiySimulationHappyEndingFlow({
  config,
  onComplete,
  onRunAgain,
  renderArena,
}: DiySimulationHappyEndingFlowProps) {
  const [phase, setPhase] = useState<SimulationPhase>('arena');
  const [arenaKey, setArenaKey] = useState(0);
  const labTheme = useDiyLabTheme();
  const accent = labTheme?.tokens.colorPrimary ?? '#2563eb';

  if (phase === 'happy-ending') {
    return (
      <DiyHappyEndingScene
        config={config}
        onNext={() => setPhase('final-message')}
      />
    );
  }

  if (phase === 'final-message') {
    return (
      <DiyHappyEndingFinalMessage
        config={config}
        accent={accent}
        onFinish={() => onComplete?.()}
      />
    );
  }

  return (
    <>
      {renderArena({
        arenaKey,
        onMissionComplete: () => setPhase('happy-ending'),
        onRunAgain: () => {
          setPhase('arena');
          setArenaKey((k) => k + 1);
          onRunAgain?.();
        },
      })}
    </>
  );
}

interface DiySimulationFinaleProps {
  visible: boolean;
  config: DiyHappyEndingConfig;
  onFinish: () => void;
}

/**
 * Overlay finale for arenas that keep mounting (Class 7).
 * Same screens as DiySimulationHappyEndingFlow — scene then Mission Complete card.
 */
export function DiySimulationFinale({
  visible,
  config,
  onFinish,
}: DiySimulationFinaleProps) {
  const [phase, setPhase] = useState<'happy-ending' | 'final'>('happy-ending');
  const labTheme = useDiyLabTheme();
  const accent = labTheme?.tokens.colorPrimary ?? '#40c4ff';

  useEffect(() => {
    if (!visible) setPhase('happy-ending');
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      className="diy-problem-story diy-onboarding-shell absolute inset-0 z-[100] flex flex-col overflow-hidden"
      style={{
        background: 'var(--color-bg-page, #f0fdf4)',
      }}
    >
      {phase === 'happy-ending' ? (
        <DiyHappyEndingScene config={config} onNext={() => setPhase('final')} />
      ) : (
        <DiyHappyEndingFinalMessage
          config={config}
          accent={accent}
          onFinish={onFinish}
        />
      )}
    </div>
  );
}
