import { getApiBaseUrl } from '@edinnoverse/config';
import { fetchWithAuth } from '@/lib/fetch-with-auth';
import { sharedInflightRequest } from '@/lib/inflight-request';
import type { DiyPreAssemblyQuizConfig, DiyQuizQuestion } from '@/features/diy/shared/pre-assembly-quiz/types';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const OPTION_IDS = ['a', 'b', 'c', 'd'] as const;

export function isLmsProjectUuid(value: string | null | undefined): value is string {
  return Boolean(value && UUID_RE.test(value));
}

/** Exact shape from GET /lms/quizzes/by-lms-project */
export interface LmsProjectQuizQuestionApi {
  id: string;
  orderIndex: number;
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  marks: number;
  correctOption: 'A' | 'B' | 'C' | 'D' | string;
}

export interface LmsProjectQuizApi {
  id: string;
  title: string;
  description?: string | null;
  quizType?: string;
  passingScore?: number;
  xpReward?: number;
  timeLimit?: number | null;
  grade?: number;
  topicId?: string | null;
  lmsProjectId?: string;
  chapterId?: string | null;
  createdAt?: string;
  updatedAt?: string;
  questions: LmsProjectQuizQuestionApi[];
  _count?: { questions: number };
}

interface LmsProjectQuizResponse {
  success: boolean;
  status: number;
  message?: string;
  data: LmsProjectQuizApi | null;
}

/** Intro / CTA copy from the lab — questions always come from the API. */
export type DiyQuizIntroShell = Omit<DiyPreAssemblyQuizConfig, 'questions'>;

function mapApiQuestion(question: LmsProjectQuizQuestionApi): DiyQuizQuestion {
  const options = [
    { id: 'a' as const, label: question.optionA },
    { id: 'b' as const, label: question.optionB },
    { id: 'c' as const, label: question.optionC },
    { id: 'd' as const, label: question.optionD },
  ];

  const letter = String(question.correctOption ?? 'A').trim().toLowerCase();
  const correctOptionId = OPTION_IDS.includes(letter as (typeof OPTION_IDS)[number])
    ? letter
    : 'a';

  return {
    id: question.id,
    question: question.questionText,
    options,
    correctOptionId,
  };
}

export function mapLmsProjectQuizToConfig(
  quiz: LmsProjectQuizApi,
  intro?: DiyQuizIntroShell,
): DiyPreAssemblyQuizConfig {
  const questions = quiz.questions
    .slice()
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map(mapApiQuestion);

  return {
    title: intro?.title ?? quiz.title ?? 'Pre-Assembly Quiz',
    greetingLine: intro?.greetingLine,
    greetingSubline: intro?.greetingSubline,
    missionLine:
      intro?.missionLine ??
      quiz.description ??
      'Complete this quiz before you start building.',
    introLine: intro?.introLine ?? "Let's see how ready you are!",
    startCta: intro?.startCta ?? 'Start Quiz',
    completeCta: intro?.completeCta ?? 'Start Building!',
    completeMessage:
      intro?.completeMessage ??
      (quiz.description ? `Great work — you are ready to build your ${quiz.description}.` : undefined),
    readyMessage: intro?.readyMessage,
    questions,
  };
}

export interface LmsProjectQuizFetchResult {
  config: DiyPreAssemblyQuizConfig;
  chapterId: string | null;
}

/**
 * GET /api/v1/lms/quizzes/by-lms-project?lms_project_id=<uuid>
 */
export async function fetchLmsQuizByProjectId(
  lmsProjectId: string,
  options?: {
    accessToken?: string;
    intro?: DiyQuizIntroShell;
  },
): Promise<LmsProjectQuizFetchResult> {
  if (!isLmsProjectUuid(lmsProjectId)) {
    throw new Error('lms_project_id must be a valid UUID.');
  }

  return sharedInflightRequest(`lms-quiz:get:${lmsProjectId}`, async () => {
    const query = new URLSearchParams({ lms_project_id: lmsProjectId });
    const response = await fetchWithAuth(
      `${getApiBaseUrl()}/lms/quizzes/by-lms-project?${query.toString()}`,
      {
        method: 'GET',
        headers: {
          Accept: '*/*',
          'Content-Type': 'application/json',
        },
      },
      options?.accessToken,
    );

    if (!response.ok) {
      const errorData = (await response.json().catch(() => ({}))) as {
        message?: string;
        errors?: Record<string, string[]>;
      };
      const fieldError = errorData.errors?.lms_project_id?.[0];
      throw new Error(
        fieldError || errorData.message || `Failed to fetch project quiz: ${response.status}`,
      );
    }

    const payload = (await response.json()) as LmsProjectQuizResponse;
    if (!payload.data?.questions?.length) {
      throw new Error(payload.message || 'Project quiz not found.');
    }

    return {
      config: mapLmsProjectQuizToConfig(payload.data, options?.intro),
      chapterId: payload.data.chapterId ?? null,
    };
  });
}
