export interface DiyQuizOption {
  id: string;
  label: string;
}

export interface DiyQuizQuestion {
  id: string;
  question: string;
  options: DiyQuizOption[];
  correctOptionId: string;
}

export interface DiyPreAssemblyQuizConfig {
  title: string;
  greetingLine?: string;
  greetingSubline?: string;
  missionLine: string;
  introLine: string;
  startCta: string;
  completeCta: string;
  completeMessage?: string;
  readyMessage?: string;
  /**
   * Quiz questions. Prefer loading from GET /lms/quizzes/by-lms-project.
   * Static lab files should leave this empty — questions come from the API.
   */
  questions?: DiyQuizQuestion[];
}
