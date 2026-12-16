import type { ReactNode } from 'react';

export interface DiyHappyEndingConfig {
  sceneNumber: number;
  title: string;
  imageUrl: string;
  caption: string;
  /** Final celebration message lines */
  messageLines: string[];
  finishCta?: string;
  /** Optional override for message lines */
  finalBodyLines?: string[];
  /** Happy-ending scene caption override (defaults to caption) */
  narration?: string;
  /** Show “Scene N — title” and the caption on the story scene. */
  showSceneHeading?: boolean;
  /** Extra content under the narration, such as a mission-results panel. */
  asideExtra?: ReactNode;
}
