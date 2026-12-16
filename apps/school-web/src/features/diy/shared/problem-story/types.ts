import type { ReactNode } from 'react';

export interface DiyProblemStoryScene {
  id: string;
  sceneNumber: number;
  title: string;
  narration: string;
  /** Crop index when using a shared storyboard image grid */
  storyboardIndex?: number;
  /** Optional standalone image URL */
  imageUrl?: string;
  visual?: ReactNode;
}

export interface DiyProblemStoryHighlight {
  term: string;
  className?: string;
}

export interface DiyProblemStoryConfig {
  storyTitle: string;
  storySubtitle?: string;
  /** Shared storyboard sprite sheet (optional) */
  storyboardUrl?: string;
  storyboardGrid?: { cols: number; rows: number };
  scenes: DiyProblemStoryScene[];
  /** Background for final problem-statement slide */
  problemStatementBackgroundUrl?: string;
  /** Label shown before the scene narration text (defaults to "Narration"). */
  captionLabel?: string;
  problemStatement: {
    title: string;
    body: string;
    studentChallenge?: string;
    highlightTerms?: DiyProblemStoryHighlight[];
  };
  startCta: string;
}
