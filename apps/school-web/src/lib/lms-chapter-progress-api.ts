import { getApiBaseUrl } from '@edinnoverse/config';
import { fetchJsonWithAuth, fetchWithAuth } from '@/lib/fetch-with-auth';
import { sharedInflightRequest } from '@/lib/inflight-request';
import type { DomainChapter } from '@/lib/domain-content';
import {
  notifyXpAward,
  parseLearningStreakXp,
  type LearningStreakXp,
} from '@/lib/lms-xp-api';

export type ChapterProgressSectionCode = 'TOPIC' | 'PROJECT' | 'ASSESSMENT';
export type ChapterProgressComponentCode = 'VIDEO' | 'EBOOK' | 'DIY' | 'ASSESSMENT';

export interface ChapterProgressConfigComponent {
  id: string;
  componentCode: ChapterProgressComponentCode;
  componentName: string;
  weightage: number;
  isActive: boolean;
}

export interface ChapterProgressConfigEntity {
  entityId: string;
  entityWeightage: number;
  components: ChapterProgressConfigComponent[];
}

export interface ChapterProgressConfigSection {
  id: string;
  sectionCode: ChapterProgressSectionCode;
  sectionName: string;
  weightage: number;
  distributeEqually: boolean;
  isActive: boolean;
  entities: ChapterProgressConfigEntity[];
}

export interface ChapterProgressConfiguration {
  chapterId: string;
  sections: ChapterProgressConfigSection[];
}

export interface ChapterComponentProgressRow {
  componentCode: ChapterProgressComponentCode;
  componentWeightage: number;
  progressPercentage: number;
  status: string;
}

export interface ChapterProgressEntityRow {
  entityId: string;
  entityTitle: string;
  entityWeightage: number;
  entityProgress: number;
  contribution: number;
  components: ChapterComponentProgressRow[];
}

export interface ChapterProgressSectionRow {
  sectionCode: ChapterProgressSectionCode;
  sectionWeightage: number;
  contribution: number;
  entities: ChapterProgressEntityRow[];
}

export interface ChapterProgressSnapshot {
  chapterId: string;
  userId?: string;
  progressPct: number;
  status: string;
  sections: ChapterProgressSectionRow[];
}

export interface UpsertComponentProgressPayload {
  chapterId: string;
  entityId: string;
  sectionCode: ChapterProgressSectionCode;
  componentCode: ChapterProgressComponentCode;
  progressPercentage: number;
  lastPosition?: number;
}

interface ApiEnvelope<T> {
  success: boolean;
  status: number;
  message?: string;
  data: T;
}

function apiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${getApiBaseUrl()}${normalized}`;
}

function readNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return null;
}

function readString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function mapComponent(raw: Record<string, unknown> | string): ChapterProgressConfigComponent {
  if (typeof raw === 'string') {
    return {
      id: '',
      componentCode: raw.toUpperCase() as ChapterProgressComponentCode,
      componentName: raw,
      weightage: 0,
      isActive: true,
    };
  }
  return {
    id: readString(raw.id),
    componentCode: readString(raw.component_code || raw.componentCode || raw.code).toUpperCase() as ChapterProgressComponentCode,
    componentName: readString(raw.component_name || raw.componentName),
    weightage: readNumber(raw.weightage) ?? 0,
    isActive: raw.is_active !== false && raw.isActive !== false,
  };
}

function mapConfigEntity(raw: Record<string, unknown>): ChapterProgressConfigEntity {
  const components = Array.isArray(raw.components) ? raw.components : [];
  return {
    entityId: readString(
      raw.entity_id || raw.entityId || raw.topic_id || raw.topicId || raw.project_id || raw.projectId,
    ),
    entityWeightage: readNumber(raw.entity_weightage ?? raw.entityWeightage ?? raw.weightage) ?? 0,
    components: components
      .map((item) => mapComponent((item ?? {}) as Record<string, unknown> | string))
      .filter((c) => c.componentCode && c.isActive),
  };
}

function mapConfigSection(raw: Record<string, unknown>): ChapterProgressConfigSection {
  const entities = Array.isArray(raw.entities) ? raw.entities : [];
  return {
    id: readString(raw.id),
    sectionCode: readString(raw.section_code || raw.sectionCode).toUpperCase() as ChapterProgressSectionCode,
    sectionName: readString(raw.section_name || raw.sectionName),
    weightage: readNumber(raw.weightage) ?? 0,
    distributeEqually: Boolean(raw.distribute_equally ?? raw.distributeEqually),
    isActive: raw.is_active !== false && raw.isActive !== false,
    entities: entities.map((item) => mapConfigEntity((item ?? {}) as Record<string, unknown>)),
  };
}

function mapProgressComponent(raw: Record<string, unknown>): ChapterComponentProgressRow {
  return {
    componentCode: readString(raw.component_code || raw.componentCode).toUpperCase() as ChapterProgressComponentCode,
    componentWeightage: readNumber(raw.component_weightage ?? raw.componentWeightage) ?? 0,
    progressPercentage: readNumber(raw.progress_percentage ?? raw.progressPercentage) ?? 0,
    status: readString(raw.status) || 'not_started',
  };
}

function mapProgressEntity(raw: Record<string, unknown>): ChapterProgressEntityRow {
  const components = Array.isArray(raw.components) ? raw.components : [];
  return {
    entityId: readString(raw.entity_id || raw.entityId),
    entityTitle: readString(raw.entity_title || raw.entityTitle),
    entityWeightage: readNumber(raw.entity_weightage ?? raw.entityWeightage) ?? 0,
    entityProgress: readNumber(raw.entity_progress ?? raw.entityProgress) ?? 0,
    contribution: readNumber(raw.contribution) ?? 0,
    components: components.map((item) => mapProgressComponent((item ?? {}) as Record<string, unknown>)),
  };
}

function mapProgressSection(raw: Record<string, unknown>): ChapterProgressSectionRow {
  const entities = Array.isArray(raw.entities) ? raw.entities : [];
  return {
    sectionCode: readString(raw.section_code || raw.sectionCode).toUpperCase() as ChapterProgressSectionCode,
    sectionWeightage: readNumber(raw.section_weightage ?? raw.sectionWeightage) ?? 0,
    contribution: readNumber(raw.contribution) ?? 0,
    entities: entities.map((item) => mapProgressEntity((item ?? {}) as Record<string, unknown>)),
  };
}

function mapConfiguration(data: Record<string, unknown>): ChapterProgressConfiguration {
  const sections = Array.isArray(data.sections) ? data.sections : [];
  return {
    chapterId: readString(data.chapter_id || data.chapterId),
    sections: sections
      .map((item) => mapConfigSection((item ?? {}) as Record<string, unknown>))
      .filter((s) => s.sectionCode && s.isActive),
  };
}

function mapProgressSnapshot(data: Record<string, unknown>): ChapterProgressSnapshot {
  const sections = Array.isArray(data.sections) ? data.sections : [];
  return {
    chapterId: readString(data.chapter_id || data.chapterId),
    userId: readString(data.user_id || data.userId) || undefined,
    progressPct: readNumber(data.progress_pct ?? data.progressPct) ?? 0,
    status: readString(data.status) || 'not_started',
    sections: sections.map((item) => mapProgressSection((item ?? {}) as Record<string, unknown>)),
  };
}

/** GET chapter progress weight/config (which components exist per entity). */
export async function fetchChapterProgressConfiguration(
  chapterId: string,
  accessToken?: string,
): Promise<ChapterProgressConfiguration> {
  return sharedInflightRequest(`chapter-progress-config:${chapterId}`, async () => {
    const payload = await fetchJsonWithAuth<ApiEnvelope<Record<string, unknown>>>(
      apiUrl(`/lms/chapters/${encodeURIComponent(chapterId)}/configuration`),
      { method: 'GET', headers: { 'Content-Type': 'application/json' } },
      accessToken,
    );
    return mapConfiguration((payload.data ?? {}) as Record<string, unknown>);
  });
}

const COMPLETED_PROGRESS_STORAGE = 'edinnoverse.lms.completedProgress';

type CompletedProgressMemory = {
  userKey: string;
  chapters: Set<string>;
  components: Set<string>;
};

let completedProgressMemory: CompletedProgressMemory | null = null;
const completionLookup = new Map<string, Promise<void>>();

function progressUserKey(): string {
  if (typeof window === 'undefined') return 'server';
  try {
    const raw = window.localStorage.getItem('user');
    const user = raw ? (JSON.parse(raw) as { sub?: string; email?: string }) : null;
    return user?.sub || user?.email || 'anon';
  } catch {
    return 'anon';
  }
}

function completedProgressStore(): CompletedProgressMemory {
  const userKey = progressUserKey();
  if (completedProgressMemory?.userKey === userKey) return completedProgressMemory;

  const chapters = new Set<string>();
  const components = new Set<string>();
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(`${COMPLETED_PROGRESS_STORAGE}:${userKey}`);
      const parsed = raw ? (JSON.parse(raw) as { chapters?: unknown; components?: unknown }) : null;
      if (Array.isArray(parsed?.chapters)) {
        for (const id of parsed.chapters) {
          if (typeof id === 'string' && id) chapters.add(id);
        }
      }
      if (Array.isArray(parsed?.components)) {
        for (const id of parsed.components) {
          if (typeof id === 'string' && id) components.add(id);
        }
      }
    } catch {
      /* ignore unreadable progress cache */
    }
  }

  completedProgressMemory = { userKey, chapters, components };
  return completedProgressMemory;
}

function persistCompletedProgress(store: CompletedProgressMemory) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(
    `${COMPLETED_PROGRESS_STORAGE}:${store.userKey}`,
    JSON.stringify({
      chapters: [...store.chapters],
      components: [...store.components],
    }),
  );
}

function componentProgressKey(payload: {
  chapterId: string;
  entityId: string;
  sectionCode: string;
  componentCode: string;
}): string {
  return [payload.chapterId, payload.entityId, payload.sectionCode, payload.componentCode].join(':');
}

/** Remember a chapter or component that has already reached 100%. */
export function rememberCompletedChapterProgress(snapshot: ChapterProgressSnapshot) {
  const store = completedProgressStore();
  let changed = false;
  if (snapshot.chapterId && snapshot.progressPct >= 100 && !store.chapters.has(snapshot.chapterId)) {
    store.chapters.add(snapshot.chapterId);
    changed = true;
  }
  for (const section of snapshot.sections) {
    for (const entity of section.entities) {
      for (const component of entity.components) {
        if (component.progressPercentage < 100) continue;
        const key = componentProgressKey({
          chapterId: snapshot.chapterId,
          entityId: entity.entityId,
          sectionCode: section.sectionCode,
          componentCode: component.componentCode,
        });
        if (!store.components.has(key)) {
          store.components.add(key);
          changed = true;
        }
      }
    }
  }
  if (changed) persistCompletedProgress(store);
}

export function isChapterProgressComplete(chapterId: string): boolean {
  return Boolean(chapterId) && completedProgressStore().chapters.has(chapterId);
}

function isComponentProgressComplete(payload: UpsertComponentProgressPayload): boolean {
  if (isChapterProgressComplete(payload.chapterId)) return true;
  return completedProgressStore().components.has(componentProgressKey(payload));
}

function rememberComponentComplete(payload: UpsertComponentProgressPayload) {
  const store = completedProgressStore();
  const key = componentProgressKey(payload);
  if (store.components.has(key)) return;
  store.components.add(key);
  persistCompletedProgress(store);
}

/** GET student chapter progress breakdown + overall %. */
export async function fetchChapterProgress(
  chapterId: string,
  accessToken?: string,
): Promise<ChapterProgressSnapshot> {
  return sharedInflightRequest(`chapter-progress:${chapterId}`, async () => {
    const payload = await fetchJsonWithAuth<ApiEnvelope<Record<string, unknown>>>(
      apiUrl(`/lms/chapters/${encodeURIComponent(chapterId)}/progress`),
      { method: 'GET', headers: { 'Content-Type': 'application/json' } },
      accessToken,
    );
    const snapshot = mapProgressSnapshot((payload.data ?? {}) as Record<string, unknown>);
    rememberCompletedChapterProgress(snapshot);
    return snapshot;
  });
}

async function ensureCompletionKnown(chapterId: string): Promise<void> {
  if (isChapterProgressComplete(chapterId)) return;
  let pending = completionLookup.get(chapterId);
  if (!pending) {
    pending = fetchChapterProgress(chapterId)
      .then(() => undefined)
      .catch(() => undefined);
    completionLookup.set(chapterId, pending);
  }
  await pending;
}

/** POST component progress — returns updated chapter progress when provided. */
export async function upsertComponentProgress(
  payload: UpsertComponentProgressPayload,
  accessToken?: string,
): Promise<{ chapterProgress: ChapterProgressSnapshot | null; learningStreakXp: LearningStreakXp | null }> {
  if (isComponentProgressComplete(payload)) {
    return { chapterProgress: null, learningStreakXp: null };
  }

  await ensureCompletionKnown(payload.chapterId);
  if (isComponentProgressComplete(payload)) {
    return { chapterProgress: null, learningStreakXp: null };
  }

  const pct = Math.max(0, Math.min(100, Math.round(payload.progressPercentage)));
  const body: Record<string, unknown> = {
    chapterId: payload.chapterId,
    entityId: payload.entityId,
    sectionCode: payload.sectionCode,
    componentCode: payload.componentCode,
    progressPercentage: pct,
  };
  if (payload.lastPosition != null && Number.isFinite(payload.lastPosition)) {
    body.lastPosition = Math.max(0, Math.round(payload.lastPosition));
  }

  const saveKey = [
    'component-progress',
    payload.chapterId,
    payload.entityId,
    payload.sectionCode,
    payload.componentCode,
    pct,
    body.lastPosition ?? '',
  ].join(':');

  return sharedInflightRequest(saveKey, async () => {
    const response = await fetchWithAuth(
      apiUrl('/lms/component/progress'),
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      },
      accessToken,
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        (errorData as { message?: string }).message || `Progress save failed: ${response.status}`,
      );
    }

    const json = (await response.json()) as ApiEnvelope<Record<string, unknown>>;
    const data = (json.data ?? {}) as Record<string, unknown>;
    const chapterRaw = (data.chapter_progress ?? data.chapterProgress) as
      | Record<string, unknown>
      | undefined;
    const chapterProgress = chapterRaw ? mapProgressSnapshot(chapterRaw) : null;
    const learningStreakXp = parseLearningStreakXp(
      data.learning_streak_xp ?? data.learningStreakXp,
    );
    if (learningStreakXp?.awarded) notifyXpAward(learningStreakXp);
    if (pct >= 100) rememberComponentComplete(payload);
    if (chapterProgress) rememberCompletedChapterProgress(chapterProgress);
    return { chapterProgress, learningStreakXp };
  });
}

/** Active component codes configured for an entity (topic/project/assessment id). */
export function getConfiguredComponentCodes(
  configuration: ChapterProgressConfiguration | null | undefined,
  sectionCode: ChapterProgressSectionCode,
  entityId: string,
): ChapterProgressComponentCode[] {
  if (!configuration || !entityId) return [];
  const section = configuration.sections.find((s) => s.sectionCode === sectionCode);
  const entity = section?.entities.find((e) => e.entityId === entityId);
  return (entity?.components ?? []).map((c) => c.componentCode);
}

export function entityHasConfiguredComponent(
  configuration: ChapterProgressConfiguration | null | undefined,
  sectionCode: ChapterProgressSectionCode,
  entityId: string,
  componentCode: ChapterProgressComponentCode,
): boolean {
  return getConfiguredComponentCodes(configuration, sectionCode, entityId).includes(componentCode);
}

export function getEntityProgressPct(
  progress: ChapterProgressSnapshot | null | undefined,
  sectionCode: ChapterProgressSectionCode,
  entityId: string,
): number {
  const section = progress?.sections.find((s) => s.sectionCode === sectionCode);
  const entity = section?.entities.find((e) => e.entityId === entityId);
  return entity?.entityProgress ?? 0;
}

export function getComponentProgressPct(
  progress: ChapterProgressSnapshot | null | undefined,
  sectionCode: ChapterProgressSectionCode,
  entityId: string,
  componentCode: ChapterProgressComponentCode,
): number {
  const section = progress?.sections.find((s) => s.sectionCode === sectionCode);
  const entity = section?.entities.find((e) => e.entityId === entityId);
  const component = entity?.components.find((c) => c.componentCode === componentCode);
  return component?.progressPercentage ?? 0;
}

/**
 * Hydrate dashboard chapter cards from GET /lms/chapters/{id}/progress.
 * Runs in parallel; failures keep the existing chapter.progress value.
 */
export async function hydrateChaptersWithProgress(
  chapters: DomainChapter[],
): Promise<DomainChapter[]> {
  if (chapters.length === 0) return chapters;

  return Promise.all(
    chapters.map(async (chapter) => {
      if (!chapter.apiId) return chapter;
      if (isChapterProgressComplete(chapter.apiId)) {
        return { ...chapter, progress: 100 };
      }
      try {
        const snapshot = await fetchChapterProgress(chapter.apiId);
        const progress = Math.max(0, Math.min(100, snapshot.progressPct));
        if (progress === (chapter.progress ?? 0)) return chapter;
        return { ...chapter, progress };
      } catch (error) {
        console.warn('[lms] chapter progress hydrate failed:', chapter.apiId, error);
        return chapter;
      }
    }),
  );
}
