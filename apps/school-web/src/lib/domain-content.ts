/** Shared LMS chapter shape — populated from GET /lms/chapters (not static curriculum). */
export interface DomainChapter {
  id: number;
  apiId?: string;
  title: string;
  icon: string;
  topics: number;
  quizzes: number;
  projects?: number;
  progress?: number;
  isUnlocked?: boolean;
  description?: string;
  status?: string;
  grade?: number;
}
