import { getApiBaseUrl, getModelsCdnBaseUrl } from '@edinnoverse/config';
import { fetchWithAuth } from '@/lib/fetch-with-auth';

/** Master Assessment is hidden for every grade until it is needed again. */
export const MASTER_ASSESSMENT_ENABLED = false;

/** Section codes from GET /lms/master-assessment */
export type MasterAssessmentSectionCode =
  | 'CONCEPTUAL_MCQ'
  | 'PICTURE_MCQ'
  | 'TRUE_FALSE'
  | 'FILL_BLANK'
  | string;

export type MasterAssessmentQuestionType = 'mcq' | 'true_false' | 'fill_blank' | string;

export type MasterAssessmentInteractionMode =
  | 'single_choice'
  | 'true_false'
  | 'drag_drop'
  | string;

export interface MasterAssessmentUnlock {
  unlocked: boolean;
  requiredChapterNumber: number | null;
  totalChapters: number | null;
  completedChapters: number | null;
  pendingChapterNumbers: number[];
  message: string | null;
}

export interface MasterAssessmentQuestion {
  id: string;
  orderIndex: number;
  sectionCode: MasterAssessmentSectionCode;
  sectionTitle: string | null;
  questionType: MasterAssessmentQuestionType;
  questionText: string;
  imageUrl: string | null;
  imageS3Key: string | null;
  collection: string | null;
  optionA: string | null;
  optionB: string | null;
  optionC: string | null;
  optionD: string | null;
  marks: number;
}

export interface MasterAssessmentCollection {
  sectionNumber: number;
  code: MasterAssessmentSectionCode;
  title: string;
  questionType: MasterAssessmentQuestionType;
  interactionMode: MasterAssessmentInteractionMode;
  questionCount: number;
  totalMarks: number;
  imageCollection: string | null;
  s3Prefix: string | null;
  answerBank: string[] | null;
  questions: MasterAssessmentQuestion[];
}

/** Unlocked paper payload from GET /lms/master-assessment (200). */
export interface MasterAssessmentPaper {
  id: string;
  grade: number | null;
  title: string;
  description: string | null;
  questionCount: number;
  totalMarks: number;
  passingScore: number | null;
  latestScore: number | null;
  highestScore: number | null;
  latestScoreDisplay: string | null;
  highestScoreDisplay: string | null;
  latestPercentage: number | null;
  highestPercentage: number | null;
  attemptCount: number;
  passed: boolean;
  canRetake: boolean;
  status: string;
  actionLabel: string;
  lastAttemptAt: string | null;
  unlock: MasterAssessmentUnlock | null;
  collections: MasterAssessmentCollection[];
}

export type MasterAssessmentLoadResult =
  | { state: 'unlocked'; paper: MasterAssessmentPaper }
  | { state: 'locked'; message: string; status: number };

interface MasterAssessmentApiResponse {
  success: boolean;
  status: number;
  message?: string;
  data?: MasterAssessmentPaper | null;
}

function asNumber(value: unknown, fallback = 0): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function asNullableNumber(value: unknown): number | null {
  if (value == null || value === '') return null;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asNullableString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed || null;
}

function mapUnlock(raw: unknown): MasterAssessmentUnlock | null {
  if (!raw || typeof raw !== 'object') return null;
  const u = raw as Record<string, unknown>;
  const pending = Array.isArray(u.pendingChapterNumbers)
    ? u.pendingChapterNumbers
        .map((n) => asNullableNumber(n))
        .filter((n): n is number => n != null)
    : [];

  return {
    unlocked: Boolean(u.unlocked),
    requiredChapterNumber: asNullableNumber(u.requiredChapterNumber),
    totalChapters: asNullableNumber(u.totalChapters),
    completedChapters: asNullableNumber(u.completedChapters),
    pendingChapterNumbers: pending,
    message: asNullableString(u.message),
  };
}

function mapQuestion(raw: unknown): MasterAssessmentQuestion | null {
  if (!raw || typeof raw !== 'object') return null;
  const q = raw as Record<string, unknown>;
  const id = asString(q.id).trim();
  if (!id) return null;

  return {
    id,
    orderIndex: asNumber(q.orderIndex, 0),
    sectionCode: asString(q.sectionCode),
    sectionTitle: asNullableString(q.sectionTitle),
    questionType: asString(q.questionType, 'mcq'),
    questionText: asString(q.questionText),
    imageUrl: asNullableString(q.imageUrl),
    imageS3Key: asNullableString(q.imageS3Key),
    collection: asNullableString(q.collection),
    optionA: asNullableString(q.optionA),
    optionB: asNullableString(q.optionB),
    optionC: asNullableString(q.optionC),
    optionD: asNullableString(q.optionD),
    marks: asNumber(q.marks, 0),
  };
}

function mapCollection(raw: unknown): MasterAssessmentCollection | null {
  if (!raw || typeof raw !== 'object') return null;
  const c = raw as Record<string, unknown>;
  const questions = Array.isArray(c.questions)
    ? c.questions.map(mapQuestion).filter((q): q is MasterAssessmentQuestion => Boolean(q))
    : [];

  const answerBank = Array.isArray(c.answerBank)
    ? c.answerBank.filter((v): v is string => typeof v === 'string' && Boolean(v.trim()))
    : null;

  return {
    sectionNumber: asNumber(c.sectionNumber, 0),
    code: asString(c.code),
    title: asString(c.title, 'Section'),
    questionType: asString(c.questionType, 'mcq'),
    interactionMode: asString(c.interactionMode, 'single_choice'),
    questionCount: asNumber(c.questionCount, questions.length),
    totalMarks: asNumber(c.totalMarks, 0),
    imageCollection: asNullableString(c.imageCollection),
    s3Prefix: asNullableString(c.s3Prefix),
    answerBank,
    questions: questions.slice().sort((a, b) => a.orderIndex - b.orderIndex),
  };
}

export function mapMasterAssessmentPaper(data: MasterAssessmentPaper | Record<string, unknown>): MasterAssessmentPaper {
  const d = data as Record<string, unknown>;
  const collections = Array.isArray(d.collections)
    ? d.collections
        .map(mapCollection)
        .filter((c): c is MasterAssessmentCollection => Boolean(c))
        .sort((a, b) => a.sectionNumber - b.sectionNumber)
    : [];

  const questionCountFromCollections = collections.reduce((sum, c) => sum + c.questionCount, 0);
  const status = asString(d.status, 'not_started');
  const started = status.toLowerCase() !== 'not_started' && status.toLowerCase() !== 'locked';

  return {
    id: asString(d.id),
    grade: asNullableNumber(d.grade),
    title: asString(d.title, 'Master Assessment'),
    description: asNullableString(d.description),
    questionCount: asNumber(d.questionCount, questionCountFromCollections),
    totalMarks: asNumber(d.totalMarks, 0),
    passingScore: asNullableNumber(d.passingScore),
    latestScore: asNullableNumber(d.latestScore),
    highestScore: asNullableNumber(d.highestScore),
    latestScoreDisplay: asNullableString(d.latestScoreDisplay),
    highestScoreDisplay: asNullableString(d.highestScoreDisplay),
    latestPercentage: asNullableNumber(d.latestPercentage),
    highestPercentage: asNullableNumber(d.highestPercentage),
    attemptCount: asNumber(d.attemptCount, 0),
    passed: Boolean(d.passed),
    canRetake: Boolean(d.canRetake),
    status,
    actionLabel:
      asNullableString(d.actionLabel) ||
      (started ? 'Retake Master Assessment' : 'Start Master Assessment'),
    lastAttemptAt: asNullableString(d.lastAttemptAt),
    unlock: mapUnlock(d.unlock),
    collections,
  };
}

export function formatMasterAssessmentScore(
  score: number | null | undefined,
  totalMarks?: number | null,
  display?: string | null,
): string {
  if (display?.trim()) return display.trim();
  if (score == null) return '—';
  if (totalMarks != null && totalMarks > 0) return `${score}/${totalMarks}`;
  return String(score);
}

export function getMasterAssessmentStatusLabel(status: string | null | undefined): string {
  switch ((status ?? '').toLowerCase()) {
    case 'locked':
      return 'Locked';
    case 'not_started':
    case '':
      return 'Not Started';
    case 'completed':
      return 'Completed';
    default:
      return status?.replace(/_/g, ' ') || 'Unknown';
  }
}

const MASTER_ASSESSMENT_CDN_PROXY = '/cdn-master-assessment';

function stripMasterAssessmentPrefix(pathname: string): string {
  let path = pathname.replace(/^\/+/, '');
  if (path.startsWith('master-assessment/')) {
    return path.slice('master-assessment/'.length);
  }
  // Legacy plural prefix from earlier API samples
  if (path.startsWith('master-assessments/')) {
    return path.slice('master-assessments/'.length);
  }
  return path;
}

/**
 * Resolve diagram URL for Master Assessment picture MCQs.
 * CDN objects live under `master-assessment/…` (singular) on models.edinnoverse.com.
 */
export function resolveMasterAssessmentImageUrl(
  imageUrl: string | null | undefined,
  imageS3Key?: string | null,
): string | null {
  const absolute = imageUrl?.trim() || null;
  const key = imageS3Key?.trim() || null;
  const cdnBase = getModelsCdnBaseUrl();

  if (absolute) {
    try {
      const parsed = new URL(absolute);
      if (parsed.search) return absolute;

      const cdnHost = new URL(cdnBase).host;
      if (parsed.host === cdnHost) {
        const relative = stripMasterAssessmentPrefix(parsed.pathname);
        if (relative) {
          // Normalize plural → singular and prefer same-origin proxy.
          return `${MASTER_ASSESSMENT_CDN_PROXY}/${relative}`;
        }
      }
    } catch {
      /* keep absolute below */
    }
    return absolute;
  }

  if (key) {
    const relative = stripMasterAssessmentPrefix(key);
    if (!relative) return null;
    return `${MASTER_ASSESSMENT_CDN_PROXY}/${relative}`;
  }

  return null;
}

/**
 * GET /lms/master-assessment
 * Returns the full paper when unlocked; `locked` when API responds 403.
 * Do not send ?grade= for students — grade comes from JWT.
 */
export async function fetchMasterAssessment(
  accessToken?: string,
): Promise<MasterAssessmentLoadResult> {
  const response = await fetchWithAuth(
    `${getApiBaseUrl()}/lms/master-assessment`,
    {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
    },
    accessToken,
  );

  const payload = (await response.json().catch(() => ({}))) as MasterAssessmentApiResponse;

  if (response.status === 403 || payload.status === 403) {
    return {
      state: 'locked',
      status: 403,
      message:
        payload.message?.trim() ||
        'Complete all chapters to unlock the Master Assessment.',
    };
  }

  if (!response.ok) {
    throw new Error(
      payload.message?.trim() || `Failed to load Master Assessment: ${response.status}`,
    );
  }

  if (!payload.data) {
    throw new Error(payload.message?.trim() || 'Master Assessment not found.');
  }

  return {
    state: 'unlocked',
    paper: mapMasterAssessmentPaper(payload.data),
  };
}

/** One answer row for POST /lms/master-assessment/submit */
export interface MasterAssessmentSubmitAnswer {
  questionId: string;
  /** Sections A–C: A/B/C/D or true/false */
  selectedOption?: string;
  /** Section D fill-blank: exact chip text from answerBank */
  fillAnswer?: string;
}

export interface MasterAssessmentScoreSummary {
  score: number;
  totalMarks: number;
  display: string;
  percentage: number;
}

export interface MasterAssessmentSectionScore {
  code: string;
  title: string;
  score: number;
  totalMarks: number;
  display: string;
  percentage: number;
}

export interface MasterAssessmentAnswerReview {
  questionId: string;
  orderIndex: number | null;
  sectionCode: string | null;
  sectionTitle: string | null;
  questionText: string | null;
  questionType: string | null;
  selectedOption: string | null;
  fillAnswer: string | null;
  correctOption: string | null;
  acceptedAnswers: string[];
  correct: boolean | null;
  marks: number | null;
  awardedMarks: number | null;
}

export interface MasterAssessmentSubmitResult {
  attemptId: string | null;
  attemptNumber: number | null;
  scoreSummary: MasterAssessmentScoreSummary | null;
  sectionScores: MasterAssessmentSectionScore[];
  latestScore: number | null;
  highestScore: number | null;
  totalMarks: number | null;
  percentage: number | null;
  passingScore: number | null;
  passed: boolean;
  canRetake: boolean;
  actionLabel: string | null;
  status: string | null;
  answers: MasterAssessmentAnswerReview[];
  message: string | null;
}

interface MasterAssessmentSubmitApiResponse {
  success: boolean;
  status: number;
  message?: string;
  data?: Record<string, unknown> | null;
}

export interface MasterAssessmentFlatItem {
  question: MasterAssessmentQuestion;
  collection: MasterAssessmentCollection;
  index: number;
}

/** Flatten collections → ordered question list for the taking UI. */
export function flattenMasterAssessmentQuestions(
  paper: MasterAssessmentPaper,
): MasterAssessmentFlatItem[] {
  const items: MasterAssessmentFlatItem[] = [];
  for (const collection of paper.collections) {
    for (const question of collection.questions) {
      items.push({ question, collection, index: items.length });
    }
  }
  return items;
}

export function getMasterQuestionOptions(
  question: MasterAssessmentQuestion,
): Array<{ letter: string; text: string }> {
  const pairs: Array<[string, string | null]> = [
    ['A', question.optionA],
    ['B', question.optionB],
    ['C', question.optionC],
    ['D', question.optionD],
  ];
  return pairs
    .filter(([, text]) => Boolean(text?.trim()))
    .map(([letter, text]) => ({ letter, text: text!.trim() }));
}

export function isMasterFillBlankQuestion(
  question: MasterAssessmentQuestion,
  collection: MasterAssessmentCollection,
): boolean {
  const type = (question.questionType || collection.questionType || '').toLowerCase();
  const mode = (collection.interactionMode || '').toLowerCase();
  return type === 'fill_blank' || mode === 'drag_drop' || collection.code === 'FILL_BLANK';
}

export function isMasterAnswerComplete(
  question: MasterAssessmentQuestion,
  collection: MasterAssessmentCollection,
  answer: MasterAssessmentSubmitAnswer | undefined,
): boolean {
  if (!answer) return false;
  if (isMasterFillBlankQuestion(question, collection)) {
    return Boolean(answer.fillAnswer?.trim());
  }
  return Boolean(answer.selectedOption?.trim());
}

export function buildMasterAssessmentSubmitAnswers(
  items: MasterAssessmentFlatItem[],
  drafts: Record<string, MasterAssessmentSubmitAnswer>,
): MasterAssessmentSubmitAnswer[] {
  const answers: MasterAssessmentSubmitAnswer[] = [];
  for (const { question, collection } of items) {
    const draft = drafts[question.id];
    if (!draft) continue;
    if (isMasterFillBlankQuestion(question, collection)) {
      const fillAnswer = draft.fillAnswer?.trim();
      if (!fillAnswer) continue;
      answers.push({ questionId: question.id, fillAnswer });
      continue;
    }
    const selectedOption = draft.selectedOption?.trim();
    if (!selectedOption) continue;
    answers.push({ questionId: question.id, selectedOption });
  }
  return answers;
}

function mapScoreSummary(raw: unknown): MasterAssessmentScoreSummary | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Record<string, unknown>;
  const score = asNullableNumber(s.score);
  const totalMarks = asNullableNumber(s.totalMarks);
  if (score == null || totalMarks == null) return null;
  return {
    score,
    totalMarks,
    display: asString(s.display, `${score}/${totalMarks}`),
    percentage: asNumber(s.percentage, totalMarks > 0 ? Math.round((score / totalMarks) * 100) : 0),
  };
}

function mapSectionScores(raw: unknown): MasterAssessmentSectionScore[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item): MasterAssessmentSectionScore | null => {
      if (!item || typeof item !== 'object') return null;
      const row = item as Record<string, unknown>;
      const score = asNullableNumber(row.score);
      const totalMarks = asNullableNumber(row.totalMarks);
      if (score == null || totalMarks == null) return null;
      return {
        code: asString(row.code),
        title: asString(row.title, asString(row.code, 'Section')),
        score,
        totalMarks,
        display: asString(row.display, `${score}/${totalMarks}`),
        percentage: asNumber(
          row.percentage,
          totalMarks > 0 ? Math.round((score / totalMarks) * 100) : 0,
        ),
      };
    })
    .filter((row): row is MasterAssessmentSectionScore => Boolean(row));
}

function mapAnswerReviews(raw: unknown): MasterAssessmentAnswerReview[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item): MasterAssessmentAnswerReview | null => {
      if (!item || typeof item !== 'object') return null;
      const row = item as Record<string, unknown>;
      const questionId = asString(row.questionId).trim();
      if (!questionId) return null;
      const accepted = Array.isArray(row.acceptedAnswers)
        ? row.acceptedAnswers.filter((v): v is string => typeof v === 'string')
        : [];
      const correct =
        typeof row.correct === 'boolean'
          ? row.correct
          : typeof row.isCorrect === 'boolean'
            ? row.isCorrect
            : null;

      return {
        questionId,
        orderIndex: asNullableNumber(row.orderIndex),
        sectionCode: asNullableString(row.sectionCode),
        sectionTitle: asNullableString(row.sectionTitle),
        questionText: asNullableString(row.questionText),
        questionType: asNullableString(row.questionType),
        selectedOption: asNullableString(row.selectedOption),
        fillAnswer: asNullableString(row.fillAnswer),
        correctOption: asNullableString(row.correctOption),
        acceptedAnswers: accepted,
        correct,
        marks: asNullableNumber(row.marks),
        awardedMarks: asNullableNumber(row.awardedMarks),
      };
    })
    .filter((row): row is MasterAssessmentAnswerReview => Boolean(row));
}

function mapSubmitResult(
  data: Record<string, unknown> | null | undefined,
  message?: string,
): MasterAssessmentSubmitResult {
  const scoreSummary =
    mapScoreSummary(data?.scoreSummary) ??
    (() => {
      const score = asNullableNumber(data?.latestScore) ?? asNullableNumber(data?.score);
      const totalMarks = asNullableNumber(data?.totalMarks);
      if (score == null || totalMarks == null) return null;
      const percentage =
        asNullableNumber(data?.percentage) ??
        (totalMarks > 0 ? Math.round((score / totalMarks) * 100) : 0);
      return {
        score,
        totalMarks,
        display: `${score}/${totalMarks}`,
        percentage: percentage ?? 0,
      };
    })();

  return {
    attemptId: asNullableString(data?.attemptId),
    attemptNumber: asNullableNumber(data?.attemptNumber),
    scoreSummary,
    sectionScores: mapSectionScores(data?.sectionScores),
    latestScore: asNullableNumber(data?.latestScore) ?? scoreSummary?.score ?? null,
    highestScore: asNullableNumber(data?.highestScore),
    totalMarks: asNullableNumber(data?.totalMarks) ?? scoreSummary?.totalMarks ?? null,
    percentage: asNullableNumber(data?.percentage) ?? scoreSummary?.percentage ?? null,
    passingScore: asNullableNumber(data?.passingScore),
    passed: Boolean(data?.passed),
    canRetake: data?.canRetake !== false,
    actionLabel: asNullableString(data?.actionLabel),
    status: asNullableString(data?.status),
    answers: mapAnswerReviews(data?.answers),
    message: asNullableString(message) ?? asNullableString(data?.message),
  };
}

/**
 * POST /lms/master-assessment/submit
 * Body: { answers: [{ questionId, selectedOption? | fillAnswer? }] }
 */
export async function submitMasterAssessment(
  answers: MasterAssessmentSubmitAnswer[],
  accessToken?: string,
): Promise<MasterAssessmentSubmitResult> {
  if (answers.length === 0) {
    throw new Error('At least one answer is required to submit the Master Assessment.');
  }

  const response = await fetchWithAuth(
    `${getApiBaseUrl()}/lms/master-assessment/submit`,
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ answers }),
    },
    accessToken,
  );

  const payload = (await response.json().catch(() => ({}))) as MasterAssessmentSubmitApiResponse;

  if (!response.ok) {
    throw new Error(
      payload.message?.trim() || `Failed to submit Master Assessment: ${response.status}`,
    );
  }

  return mapSubmitResult(payload.data ?? null, payload.message);
}

export interface MasterAssessmentAttemptItem {
  attemptId: string;
  attemptNumber: number;
  score: number | null;
  totalMarks: number | null;
  percentage: number | null;
  display: string | null;
  passed: boolean;
  attemptedAt: string | null;
  completedAt: string | null;
}

export interface MasterAssessmentAttemptsHistory {
  grade: number | null;
  assessmentId: string | null;
  attemptCount: number;
  highestScore: number | null;
  latestScore: number | null;
  canRetake: boolean;
  attempts: MasterAssessmentAttemptItem[];
}

interface MasterAssessmentAttemptsApiResponse {
  success: boolean;
  status: number;
  message?: string;
  data?: Record<string, unknown> | null;
}

function mapAttemptItem(raw: unknown): MasterAssessmentAttemptItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const row = raw as Record<string, unknown>;
  const attemptId = asString(row.attemptId).trim();
  if (!attemptId) return null;

  const score = asNullableNumber(row.score);
  const totalMarks = asNullableNumber(row.totalMarks);
  const display =
    asNullableString(row.display) ||
    (score != null && totalMarks != null ? `${score}/${totalMarks}` : null);

  return {
    attemptId,
    attemptNumber: asNumber(row.attemptNumber, 0),
    score,
    totalMarks,
    percentage: asNullableNumber(row.percentage),
    display,
    passed: Boolean(row.passed),
    attemptedAt: asNullableString(row.attemptedAt),
    completedAt: asNullableString(row.completedAt),
  };
}

function mapAttemptsHistory(data: Record<string, unknown> | null | undefined): MasterAssessmentAttemptsHistory {
  const attempts = Array.isArray(data?.attempts)
    ? data.attempts
        .map(mapAttemptItem)
        .filter((row): row is MasterAssessmentAttemptItem => Boolean(row))
        .sort((a, b) => b.attemptNumber - a.attemptNumber)
    : [];

  return {
    grade: asNullableNumber(data?.grade),
    assessmentId: asNullableString(data?.assessmentId),
    attemptCount: asNumber(data?.attemptCount, attempts.length),
    highestScore: asNullableNumber(data?.highestScore),
    latestScore: asNullableNumber(data?.latestScore),
    canRetake: data?.canRetake !== false,
    attempts,
  };
}

export function formatMasterAttemptWhen(value: string | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

/**
 * GET /lms/master-assessment/attempts
 * Students only. Returns attempt history for retake / score tracking.
 */
export async function fetchMasterAssessmentAttempts(
  accessToken?: string,
): Promise<MasterAssessmentAttemptsHistory> {
  const response = await fetchWithAuth(
    `${getApiBaseUrl()}/lms/master-assessment/attempts`,
    {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
    },
    accessToken,
  );

  const payload = (await response.json().catch(() => ({}))) as MasterAssessmentAttemptsApiResponse;

  if (!response.ok) {
    throw new Error(
      payload.message?.trim() || `Failed to load Master Assessment attempts: ${response.status}`,
    );
  }

  return mapAttemptsHistory(payload.data ?? null);
}
