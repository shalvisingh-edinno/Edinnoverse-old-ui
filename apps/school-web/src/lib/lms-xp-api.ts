import { getApiBaseUrl } from '@edinnoverse/config';
import { fetchJsonWithAuth } from '@/lib/fetch-with-auth';
import { toast } from '@edinnoverse/ui';

export type XpContentType = 'video' | 'ebook' | 'activity_diy' | 'arduino_diy';
export type XpKind = 'core' | 'bonus';

export type ArduinoXpStage =
  | 'problem_story_and_statement'
  | 'quiz'
  | 'circuit_assembly'
  | 'block_programming'
  | 'simulation';

export interface XpAwardResult {
  awarded: boolean;
  xp_delta: number;
  xp_type: XpKind | string;
  category: string;
  student_id?: string;
  core_xp?: number;
  bonus_xp?: number;
  total_xp?: number;
  grade?: number;
  message?: string;
}

export interface XpBalance {
  student_id: string;
  core_xp: number;
  bonus_xp: number;
  total_xp: number;
  grade: number | null;
}

export interface XpHistoryItem {
  id: string;
  category: string;
  xp_type: XpKind | string;
  xp_delta: number;
  reference_type?: string | null;
  reference_id?: string | null;
  chapter_id?: string | null;
  created_at?: string;
  meta?: Record<string, unknown> | null;
}

export interface LearningStreakXp {
  awarded: boolean;
  xp_delta: number;
  xp_type: XpKind | string;
  category: string;
  core_xp?: number;
  bonus_xp?: number;
  total_xp?: number;
  message?: string;
}

interface ApiEnvelope<T> {
  success: boolean;
  status: number;
  message: string;
  data: T;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isXpUuid(value?: string | null): value is string {
  return Boolean(value && UUID_RE.test(value.trim()));
}

function xpUrl(path: string): string {
  return `${getApiBaseUrl()}/lms/xp${path}`;
}

function formatDelta(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

/** Toast when curriculum XP was newly awarded (skips duplicates). */
export function notifyXpAward(result: XpAwardResult | LearningStreakXp | null | undefined): void {
  if (!result?.awarded || !(result.xp_delta > 0)) return;
  const kind = String(result.xp_type || 'XP').toLowerCase();
  const label = result.message?.trim() || `+${formatDelta(result.xp_delta)} ${kind} XP`;
  toast.success(label);
}

export async function awardXpComplete(payload: {
  type: XpContentType;
  entity_id?: string;
  chapter_id?: string;
  domain_id?: string;
  stage?: ArduinoXpStage;
  grade?: number;
}): Promise<XpAwardResult> {
  const body: Record<string, unknown> = {
    type: payload.type,
    status: 'completed',
  };
  if (isXpUuid(payload.entity_id)) body.entity_id = payload.entity_id.trim();
  if (isXpUuid(payload.chapter_id)) body.chapter_id = payload.chapter_id.trim();
  if (isXpUuid(payload.domain_id)) body.domain_id = payload.domain_id.trim();
  if (payload.stage) body.stage = payload.stage;
  if (payload.grade != null && Number.isFinite(payload.grade)) body.grade = payload.grade;

  if (payload.type !== 'activity_diy' && !body.entity_id) {
    throw new Error(`entity_id is required for ${payload.type} XP.`);
  }
  if (payload.type === 'arduino_diy' && !payload.stage) {
    throw new Error('stage is required for arduino_diy XP.');
  }

  const response = await fetchJsonWithAuth<ApiEnvelope<XpAwardResult>>(xpUrl('/complete'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return response.data;
}

export async function awardXpAssessment(payload: {
  assessment_id: string;
  percentage: number;
  grade?: number;
}): Promise<XpAwardResult> {
  if (!isXpUuid(payload.assessment_id)) {
    throw new Error('assessment_id must be a valid UUID.');
  }
  const body: Record<string, unknown> = {
    assessment_id: payload.assessment_id.trim(),
    percentage: payload.percentage,
  };
  if (payload.grade != null && Number.isFinite(payload.grade)) body.grade = payload.grade;

  const response = await fetchJsonWithAuth<ApiEnvelope<XpAwardResult>>(xpUrl('/assessment'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return response.data;
}

export async function fetchXpMe(): Promise<XpBalance> {
  const response = await fetchJsonWithAuth<ApiEnvelope<XpBalance>>(xpUrl('/me'), {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
  });
  return response.data;
}

export async function fetchXpHistory(limit = 50, offset = 0): Promise<XpHistoryItem[]> {
  const safeLimit = Math.min(100, Math.max(1, limit));
  const safeOffset = Math.max(0, offset);
  const response = await fetchJsonWithAuth<ApiEnvelope<XpHistoryItem[]>>(
    `${xpUrl('/me/history')}?limit=${safeLimit}&offset=${safeOffset}`,
    { method: 'GET', headers: { 'Content-Type': 'application/json' } },
  );
  return Array.isArray(response.data) ? response.data : [];
}

/** Fire-and-forget curriculum XP award. Never blocks the learning UI. */
export function awardXpCompleteInBackground(
  payload: Parameters<typeof awardXpComplete>[0],
  options?: { notify?: boolean },
): void {
  void awardXpComplete(payload)
    .then((result) => {
      if (options?.notify !== false) notifyXpAward(result);
    })
    .catch((error) => {
      console.warn('[school-web] XP complete award failed:', error);
    });
}

export function awardXpAssessmentInBackground(
  payload: Parameters<typeof awardXpAssessment>[0],
  options?: { notify?: boolean },
): void {
  void awardXpAssessment(payload)
    .then((result) => {
      if (options?.notify !== false) notifyXpAward(result);
    })
    .catch((error) => {
      console.warn('[school-web] XP assessment award failed:', error);
    });
}

export function parseLearningStreakXp(raw: unknown): LearningStreakXp | null {
  if (!raw || typeof raw !== 'object') return null;
  const row = raw as Record<string, unknown>;
  const awarded = Boolean(row.awarded);
  const xp_delta = typeof row.xp_delta === 'number' ? row.xp_delta : Number(row.xp_delta);
  return {
    awarded,
    xp_delta: Number.isFinite(xp_delta) ? xp_delta : 0,
    xp_type: typeof row.xp_type === 'string' ? row.xp_type : 'bonus',
    category: typeof row.category === 'string' ? row.category : 'learning_streak',
    core_xp: typeof row.core_xp === 'number' ? row.core_xp : undefined,
    bonus_xp: typeof row.bonus_xp === 'number' ? row.bonus_xp : undefined,
    total_xp: typeof row.total_xp === 'number' ? row.total_xp : undefined,
    message: typeof row.message === 'string' ? row.message : undefined,
  };
}
