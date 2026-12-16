'use client';

import { DiySimulationHappyEndingFlow } from '@/features/diy/shared/happy-ending/DiySimulationFinale';
import type { DiyHappyEndingConfig } from '@/features/diy/shared/happy-ending/types';
import { UnityWebPlayer } from './UnityWebPlayer';
import type { UnityPlayerConfig } from './unityBuild';

/**
 * Unity Web lab: player → Scene → Mission Complete card → Complete Project.
 * A new simulation passes its player config and happy-ending copy.
 */
export function UnitySimulationFlow({
  player,
  happyEnding,
  onComplete,
  onRunAgain,
}: {
  player: UnityPlayerConfig;
  happyEnding: DiyHappyEndingConfig;
  onComplete?: () => void;
  onRunAgain?: () => void;
}) {
  return (
    <DiySimulationHappyEndingFlow
      config={happyEnding}
      onComplete={onComplete}
      onRunAgain={onRunAgain}
      renderArena={({ arenaKey, onMissionComplete }) => (
        <UnityWebPlayer
          key={arenaKey}
          src={player.src}
          title={player.title}
          expectedGameId={player.gameId}
          loadingLabel={player.loadingLabel}
          onMissionComplete={onMissionComplete}
        />
      )}
    />
  );
}
