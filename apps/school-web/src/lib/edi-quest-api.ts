import { getUserApiUrl } from '@edinnoverse/config';
import { fetchWithAuth } from '@/lib/fetch-with-auth';

export interface EdiQuestOption {
  question_id: string;
  side: 'left' | 'right';
  emoji: string;
  text: string;
  category: string;
}

export interface EdiQuestQuestion {
  id: string;
  text: string;
  context?: string;
  category: string;
  icon_key: string;
  image_url?: string | null;
  session_index: number;
  options?: EdiQuestOption[];
}

export interface EdiQuestAnswer {
  question_id: string;
  liked: boolean;
}

export interface EdiQuestSession {
  attempt_id: string;
  set_code: string;
  total_questions: number;
  answered_count: number;
  answered_responses?: EdiQuestAnswer[] | Record<string, boolean>;
  is_resumed: boolean;
  is_retake?: boolean;
  questions: EdiQuestQuestion[];
  edi_quest_status?: string;
}

export interface EdiQuestApiResponse {
  success: boolean;
  status: number;
  message: string;
  data: EdiQuestSession;
}

export interface SaveProgressPayload {
  attempt_id: string;
  responses: {
    question_id: string;
    liked: boolean;
  }[];
}

export interface SaveProgressResponse {
  success: boolean;
  status: number;
  message: string;
  data: {
    saved: number;
    answered_count: number;
  };
}

export interface EdiQuestResultData {
  result_id: string;
  attempt_id: string;
  scores: {
    R: number;
    I: number;
    A: number;
    S: number;
    E: number;
    C: number;
  };
  riasec_labels: {
    R: string;
    I: string;
    A: string;
    S: string;
    E: string;
    C: string;
  };
  top_category: string;
  second_category: string;
  career_key: string;
  career_scores: Record<string, number>;
  archetype: {
    code: string;
    name: string;
    emoji: string;
    career_path: string;
    tagline: string;
    description: string;
    color: string;
    blend: string[];
    suggested_careers: string[];
  };
  retake_count: number;
  completed_at: string;
}

const JSON_HEADERS = {
  Accept: '*/*',
  'Content-Type': 'application/json',
};

async function requestEdiQuestSession(
  path: string,
  method: 'GET' | 'POST',
  fallbackError: string,
): Promise<EdiQuestSession> {
  const response = await fetchWithAuth(getUserApiUrl(path), {
    method,
    headers: JSON_HEADERS,
    mode: 'cors',
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `${fallbackError}: ${response.status}`);
  }

  const result = (await response.json()) as EdiQuestApiResponse;
  if (!result.success) {
    throw new Error(result.message || fallbackError);
  }

  return {
    ...result.data,
    questions: (result.data.questions ?? []).map((question, index) =>
      normalizeEdiQuestQuestion(question, index),
    ),
  };
}

function normalizeEdiQuestQuestion(raw: EdiQuestQuestion, index: number): EdiQuestQuestion {
  const source = raw as EdiQuestQuestion & { context?: string; options?: EdiQuestOption[] };
  const options = (source.options ?? [])
    .filter((option) => option && option.question_id && option.text)
    .map((option) => ({
      question_id: String(option.question_id),
      side: option.side === 'right' ? 'right' as const : 'left' as const,
      emoji: String(option.emoji ?? ''),
      text: String(option.text),
      category: String(option.category ?? ''),
    }));
  const context = typeof source.context === 'string' ? source.context.trim() : '';
  const text = typeof source.text === 'string' && source.text.trim() ? source.text.trim() : context;

  return {
    id: String(source.id ?? `question-${index + 1}`),
    text,
    context: context || undefined,
    category: String(source.category ?? options[0]?.category ?? ''),
    icon_key: String(source.icon_key ?? ''),
    image_url: typeof source.image_url === 'string' ? source.image_url : null,
    session_index: Number(source.session_index ?? index + 1) || index + 1,
    options: options.length > 0 ? options : undefined,
  };
}

export function normalizeEdiQuestAnswers(
  raw: EdiQuestSession['answered_responses'],
  questions: EdiQuestQuestion[],
): Record<string, EdiQuestAnswer> {
  const answers: Record<string, EdiQuestAnswer> = {};
  const attach = (questionId: string, liked: boolean) => {
    const scenario = questions.find(
      (question) =>
        question.id === questionId ||
        question.options?.some((option) => option.question_id === questionId),
    );
    answers[scenario?.id ?? questionId] = { question_id: questionId, liked };
  };

  if (Array.isArray(raw)) {
    raw.forEach((item) => {
      if (!item?.question_id) return;
      attach(String(item.question_id), Boolean(item.liked));
    });
    return answers;
  }

  if (raw && typeof raw === 'object') {
    Object.entries(raw).forEach(([questionId, liked]) => attach(questionId, Boolean(liked)));
  }
  return answers;
}

export async function fetchEdiQuestQuestions(): Promise<EdiQuestSession> {
  return requestEdiQuestSession(
    '/interest-finder/questions',
    'GET',
    'Failed to load Edi-Quest questions',
  );
}

/** Starts a brand-new Edi-Quest attempt (fresh questions, answered_count 0). */
export async function retakeEdiQuest(): Promise<EdiQuestSession> {
  return requestEdiQuestSession(
    '/interest-finder/retake',
    'POST',
    'Failed to start a new Edi-Quest',
  );
}

export async function saveEdiQuestProgress(
  payload: SaveProgressPayload,
): Promise<SaveProgressResponse['data']> {
  const response = await fetchWithAuth(getUserApiUrl('/interest-finder/save-progress'), {
    method: 'POST',
    headers: JSON_HEADERS,
    mode: 'cors',
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Failed to save progress: ${response.status}`);
  }

  const result = (await response.json()) as SaveProgressResponse;
  if (!result.success) {
    throw new Error(result.message || 'Failed to save progress');
  }

  return result.data;
}

export async function fetchEdiQuestResult(): Promise<EdiQuestResultData> {
  const response = await fetchWithAuth(getUserApiUrl('/interest-finder/result'), {
    method: 'GET',
    headers: JSON_HEADERS,
    mode: 'cors',
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Failed to fetch result: ${response.status}`);
  }

  const result = await response.json();
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch result');
  }

  return result.data;
}

export async function fetchEdiQuestResults(attemptId: string): Promise<{
  success: boolean;
  status: number;
  message: string;
  data: {
    attempt_id: string;
    riasec_scores: {
      R: number;
      I: number;
      A: number;
      S: number;
      E: number;
      C: number;
    };
    top_categories: string[];
    recommended_domains: string[];
    is_complete: boolean;
  };
}> {
  const response = await fetchWithAuth(
    getUserApiUrl(`/interest-finder/resuls?attempt_id=${encodeURIComponent(attemptId)}`),
    {
      method: 'GET',
      headers: JSON_HEADERS,
      mode: 'cors',
    },
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Failed to fetch results: ${response.status}`);
  }

  return response.json();
}
