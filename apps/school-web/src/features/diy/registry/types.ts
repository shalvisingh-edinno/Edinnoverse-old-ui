import type { ComponentType } from 'react';

export type DiyPartId = 'partA' | 'partB' | 'partC' | 'partD' | 'partE';

export interface DiyPartConfig {
  id: DiyPartId;
  label: string;
  disabled?: boolean;
  soon?: boolean;
}

export interface DiyProjectPartComponents {
  assembly?: ComponentType<{ onComplete?: () => void }>;
  blockProgramming?: ComponentType<{ onComplete?: () => void }>;
  simulation?: ComponentType<{ onComplete?: () => void }>;
}

export interface DiyJourneyAchievement {
  emoji: string;
  headline: string;
  title: string;
  messageLines: string[];
  primaryCta: string;
}

export interface DiyJourneyConfig {
  assembly: DiyJourneyAchievement;
  blockProgramming: DiyJourneyAchievement;
}

export interface DiyProjectConfig {
  id: string;
  classLevel: number;
  title: string;
  emoji: string;
  subtitle: string;
  completionTitle: string;
  completionDescription: string;
  projectNum?: number;
  parts: DiyPartConfig[];
  /** Mandatory learning flow: assembly → block → simulation achievement copy */
  journey?: DiyJourneyConfig;
}
