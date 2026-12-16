import { getApiBaseUrl } from '@edinnoverse/config';
import { fetchWithAuth } from '@/lib/fetch-with-auth';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface LmsAssessmentQuestionApi {
  id: string;
  orderIndex: number;
  questionText: string;
  optionA: string | null;
  optionB: string | null;
  optionC: string | null;
  optionD: string | null;
  marks: number;
  correctOption?: string | null;
}

export interface LmsChapterAssessmentApi {
  id: string;
  chapterId: string;
  title: string;
  questionCount: number;
  latestScore: number | null;
  highestScore: number | null;
  totalMarks: number;
  latestScoreDisplay: string | null;
  highestScoreDisplay: string | null;
  status: string;
  actionLabel: string;
  lastAttemptAt: string | null;
  timeLimit?: number | null;
  questions: LmsAssessmentQuestionApi[];
}

export interface ChapterAssessmentQuestion {
  id: string;
  question: string;
  options: string[];
  /** 0-based index when API provides correctOption; otherwise null */
  correctAnswer: number | null;
  marks: number;
}

export type AssessmentSelectedOption = 'A' | 'B' | 'C' | 'D';

export interface ChapterAssessment {
  id: string;
  chapterId: string;
  title: string;
  questionCount: number;
  totalMarks: number;
  status: string;
  actionLabel: string;
  latestScore: number | null;
  highestScore: number | null;
  latestScoreDisplay: string | null;
  highestScoreDisplay: string | null;
  questions: ChapterAssessmentQuestion[];
}

export interface ChapterAssessmentAnswerReview {
  questionId: string;
  selectedOption: AssessmentSelectedOption | null;
  correctOption: AssessmentSelectedOption | null;
  isCorrect: boolean | null;
}

interface LmsChapterAssessmentResponse {
  success: boolean;
  status: number;
  message?: string;
  data: LmsChapterAssessmentApi | null;
}

function cleanOptionLabel(value: string | null | undefined): string | null {
  if (typeof value !== 'string') return null;
  const cleaned = value.replace(/\s*✅\s*$/, '').trim();
  return cleaned || null;
}

function mapCorrectAnswerIndex(correctOption: string | null | undefined): number | null {
  if (!correctOption) return null;
  const letter = correctOption.trim().toUpperCase();
  const index = ['A', 'B', 'C', 'D'].indexOf(letter);
  return index >= 0 ? index : null;
}

export function mapLmsAssessmentQuestion(
  question: LmsAssessmentQuestionApi,
): ChapterAssessmentQuestion {
  const options = [question.optionA, question.optionB, question.optionC, question.optionD]
    .map(cleanOptionLabel)
    .filter((value): value is string => Boolean(value));

  return {
    id: question.id,
    question: question.questionText,
    options,
    correctAnswer: mapCorrectAnswerIndex(question.correctOption),
    marks: question.marks,
  };
}

export function mapLmsChapterAssessment(data: LmsChapterAssessmentApi): ChapterAssessment {
  const questions = (data.questions ?? [])
    .slice()
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map(mapLmsAssessmentQuestion);

  const status = data.status || 'not_started';
  const started = status.toLowerCase() !== 'not_started';

  return {
    id: data.id,
    chapterId: data.chapterId,
    title: data.title,
    questionCount: data.questionCount || questions.length,
    totalMarks: data.totalMarks,
    status,
    actionLabel:
      data.actionLabel || (started ? 'Retake Assessment' : 'Start Assessment'),
    latestScore: data.latestScore,
    highestScore: data.highestScore,
    latestScoreDisplay: data.latestScoreDisplay,
    highestScoreDisplay: data.highestScoreDisplay,
    questions,
  };
}

export function getAssessmentStatusLabel(status: string | null | undefined): string {
  switch ((status ?? '').toLowerCase()) {
    case 'not_started':
    case '':
      return 'Not Started';
    default:
      return 'Completed';
  }
}

export function getAssessmentActionLabel(
  status: string | null | undefined,
  actionLabel?: string | null,
): string {
  if (actionLabel?.trim()) return actionLabel.trim();
  return (status ?? '').toLowerCase() === 'not_started' || !status
    ? 'Start Assessment'
    : 'Retake Assessment';
}

export function formatAssessmentScore(
  score: number | null | undefined,
  totalMarks?: number | null,
  display?: string | null,
): string {
  if (display?.trim()) return display.trim();
  if (score == null) return 'NA';
  if (totalMarks != null && totalMarks > 0) return `${score}/${totalMarks}`;
  return String(score);
}

/**
 * GET /lms/chapters/:chapterId/assessment
 */
export async function fetchLmsChapterAssessment(
  chapterId: string,
  accessToken?: string,
): Promise<ChapterAssessment> {
  if (!UUID_RE.test(chapterId)) {
    throw new Error('chapterId must be a valid UUID.');
  }

  const response = await fetchWithAuth(
    `${getApiBaseUrl()}/lms/chapters/${encodeURIComponent(chapterId)}/assessment`,
    {
      method: 'GET',
      headers: {
        Accept: '*/*',
        'Content-Type': 'application/json',
      },
    },
    accessToken,
  );

  if (!response.ok) {
    const errorData = (await response.json().catch(() => ({}))) as { message?: string };
    throw new Error(errorData.message || `Failed to load assessment: ${response.status}`);
  }

  const payload = (await response.json()) as LmsChapterAssessmentResponse;
  if (!payload.data) {
    throw new Error(payload.message || 'Assessment not found.');
  }

  return mapLmsChapterAssessment(payload.data);
}

export interface ChapterAssessmentAttempt {
  attemptId: string | null;
  attemptNumber: number;
  score: number | null;
  totalMarks: number | null;
  percentage: number | null;
  /** Ready-to-show score such as "8/10". */
  display: string;
  attemptedAt: string | null;
}

export interface ChapterAssessmentHistory {
  attemptCount: number;
  highestScore: number | null;
  latestScore: number | null;
  highestScoreDisplay: string | null;
  latestScoreDisplay: string | null;
  totalMarks: number | null;
  canRetake: boolean;
  /** Oldest first. */
  attempts: ChapterAssessmentAttempt[];
}

function mapAssessmentAttempt(
  row: Record<string, unknown>,
  index: number,
  fallbackTotal: number | null,
): ChapterAssessmentAttempt {
  const score = readNumber(row.score) ?? readNumber(row.obtainedMarks) ?? readNumber(row.marksObtained);
  const totalMarks = readNumber(row.totalMarks) ?? readNumber(row.maxMarks) ?? fallbackTotal;
  const percentage =
    readNumber(row.percentage) ??
    (score != null && totalMarks != null && totalMarks > 0
      ? Math.round((score / totalMarks) * 100)
      : null);
  return {
    attemptId: readString(row.attemptId),
    attemptNumber: readNumber(row.attemptNumber) ?? index + 1,
    score,
    totalMarks,
    percentage,
    display: readString(row.display) ?? formatAssessmentScore(score, totalMarks),
    attemptedAt:
      readString(row.attemptedAt) ??
      readString(row.completedAt) ??
      readString(row.submittedAt) ??
      readString(row.createdAt),
  };
}

function bestScoringAttempt(attempts: ChapterAssessmentAttempt[]): ChapterAssessmentAttempt | undefined {
  return attempts.reduce<ChapterAssessmentAttempt | undefined>((best, attempt) => {
    if (attempt.score == null) return best;
    if (!best || best.score == null || attempt.score >= best.score) return attempt;
    return best;
  }, undefined);
}

export function mapChapterAssessmentHistory(data: Record<string, unknown>): ChapterAssessmentHistory {
  const totalMarks = readNumber(data.totalMarks);
  const attempts = (Array.isArray(data.attempts) ? data.attempts : [])
    .filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === 'object')
    .map((row, index) => mapAssessmentAttempt(row, index, totalMarks));
  const latestAttempt = attempts[attempts.length - 1];
  // The API can send null top-level scores even when attempts carry scores, so derive from attempts.
  const apiHighest = readNumber(data.highestScore);
  const bestAttempt =
    apiHighest == null
      ? bestScoringAttempt(attempts)
      : attempts.find((attempt) => attempt.score === apiHighest);
  const highestScore = apiHighest ?? bestAttempt?.score ?? null;
  const latestScore = readNumber(data.latestScore) ?? latestAttempt?.score ?? null;
  return {
    attemptCount: readNumber(data.attemptCount) ?? attempts.length,
    highestScore,
    latestScore,
    highestScoreDisplay:
      readString(data.highestScoreDisplay) ??
      bestAttempt?.display ??
      (highestScore == null ? null : formatAssessmentScore(highestScore, totalMarks)),
    latestScoreDisplay:
      readString(data.latestScoreDisplay) ??
      latestAttempt?.display ??
      (latestScore == null ? null : formatAssessmentScore(latestScore, totalMarks)),
    totalMarks,
    canRetake: data.canRetake !== false,
    attempts,
  };
}

/**
 * GET /lms/chapters/:chapterId/assessment/attempts — students only.
 * Call again after a submit to pick up the new attempt.
 */
export async function fetchLmsChapterAssessmentAttempts(
  chapterId: string,
  accessToken?: string,
): Promise<ChapterAssessmentHistory> {
  if (!UUID_RE.test(chapterId)) {
    throw new Error('chapterId must be a valid UUID.');
  }

  const response = await fetchWithAuth(
    `${getApiBaseUrl()}/lms/chapters/${encodeURIComponent(chapterId)}/assessment/attempts`,
    {
      method: 'GET',
      headers: {
        Accept: '*/*',
        'Content-Type': 'application/json',
      },
    },
    accessToken,
  );

  if (!response.ok) {
    const errorData = (await response.json().catch(() => ({}))) as { message?: string };
    throw new Error(errorData.message || `Failed to load assessment history: ${response.status}`);
  }

  const payload = (await response.json()) as { data?: unknown; message?: string } | null;
  const data =
    payload && typeof payload.data === 'object' && payload.data !== null ? payload.data : payload;
  if (!data || typeof data !== 'object') {
    throw new Error(payload?.message || 'Assessment history not found.');
  }
  return mapChapterAssessmentHistory(data as Record<string, unknown>);
}

export interface AssessmentSubmitAnswer {
  questionId: string;
  selectedOption: AssessmentSelectedOption;
}

export interface ChapterAssessmentSubmitResult {
  score: number | null;
  totalMarks: number | null;
  percentage: number | null;
  status: string | null;
  message: string | null;
  answers: ChapterAssessmentAnswerReview[];
  raw: unknown;
}

interface LmsAssessmentSubmitResponse {
  success: boolean;
  status: number;
  message?: string;
  data: Record<string, unknown> | null;
}

export function optionIndexToLetter(index: number): AssessmentSelectedOption | null {
  if (index < 0 || index > 3) return null;
  return String.fromCharCode(65 + index) as AssessmentSelectedOption;
}

export function buildAssessmentSubmitAnswers(
  questions: ChapterAssessmentQuestion[],
  answerIndexes: Array<number | null | undefined>,
): AssessmentSubmitAnswer[] {
  const answers: AssessmentSubmitAnswer[] = [];

  questions.forEach((question, index) => {
    const selectedIndex = answerIndexes[index];
    if (selectedIndex == null) return;
    const selectedOption = optionIndexToLetter(selectedIndex);
    if (!selectedOption) return;
    answers.push({ questionId: question.id, selectedOption });
  });

  return answers;
}

function readNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function readString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null;
}

function readOptionLetter(value: unknown): AssessmentSelectedOption | null {
  if (typeof value !== 'string') return null;
  const letter = value.trim().toUpperCase();
  if (letter === 'A' || letter === 'B' || letter === 'C' || letter === 'D') return letter;
  return null;
}

function mapSubmitAnswerReviews(data: Record<string, unknown> | null): ChapterAssessmentAnswerReview[] {
  const candidates = [data?.answers, data?.results, data?.questionResults, data?.questions];
  for (const candidate of candidates) {
    if (!Array.isArray(candidate) || candidate.length === 0) continue;

    const mapped = candidate
      .map((item): ChapterAssessmentAnswerReview | null => {
        if (!item || typeof item !== 'object') return null;
        const row = item as Record<string, unknown>;
        const questionId =
          readString(row.questionId) ??
          readString(row.question_id) ??
          readString(row.id);
        if (!questionId) return null;

        const selectedOption =
          readOptionLetter(row.selectedOption) ??
          readOptionLetter(row.selected_option) ??
          readOptionLetter(row.answer);
        const correctOption =
          readOptionLetter(row.correctOption) ??
          readOptionLetter(row.correct_option) ??
          readOptionLetter(row.correctAnswer);
        const isCorrect =
          typeof row.isCorrect === 'boolean'
            ? row.isCorrect
            : typeof row.is_correct === 'boolean'
              ? row.is_correct
              : selectedOption && correctOption
                ? selectedOption === correctOption
                : null;

        return { questionId, selectedOption, correctOption, isCorrect };
      })
      .filter((row): row is ChapterAssessmentAnswerReview => Boolean(row));

    if (mapped.length > 0) return mapped;
  }

  return [];
}

function mapSubmitResult(
  data: Record<string, unknown> | null,
  message?: string,
): ChapterAssessmentSubmitResult {
  const score =
    readNumber(data?.score) ??
    readNumber(data?.obtainedMarks) ??
    readNumber(data?.latestScore) ??
    readNumber(data?.marksObtained);
  const totalMarks =
    readNumber(data?.totalMarks) ??
    readNumber(data?.maxMarks) ??
    readNumber(data?.total);
  const percentage =
    readNumber(data?.percentage) ??
    readNumber(data?.percent) ??
    (score != null && totalMarks != null && totalMarks > 0
      ? Math.round((score / totalMarks) * 100)
      : null);

  return {
    score,
    totalMarks,
    percentage,
    status: readString(data?.status),
    message: message ?? readString(data?.message),
    answers: mapSubmitAnswerReviews(data),
    raw: data,
  };
}

/**
 * POST /lms/chapters/:chapterId/assessment/submit
 */
export async function submitLmsChapterAssessment(
  chapterId: string,
  answers: AssessmentSubmitAnswer[],
  accessToken?: string,
): Promise<ChapterAssessmentSubmitResult> {
  if (!UUID_RE.test(chapterId)) {
    throw new Error('chapterId must be a valid UUID.');
  }
  if (answers.length === 0) {
    throw new Error('At least one answer is required to submit the assessment.');
  }

  const response = await fetchWithAuth(
    `${getApiBaseUrl()}/lms/chapters/${encodeURIComponent(chapterId)}/assessment/submit`,
    {
      method: 'POST',
      headers: {
        Accept: '*/*',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ answers }),
    },
    accessToken,
  );

  if (!response.ok) {
    const errorData = (await response.json().catch(() => ({}))) as { message?: string };
    throw new Error(errorData.message || `Failed to submit assessment: ${response.status}`);
  }

  const payload = (await response.json()) as LmsAssessmentSubmitResponse;
  return mapSubmitResult(payload.data, payload.message);
}
