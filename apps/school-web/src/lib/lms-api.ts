import { getApiBaseUrl, type DomainId } from '@edinnoverse/config';
import { fetchWithAuth } from '@/lib/fetch-with-auth';
import type { DomainChapter } from '@/lib/domain-content';
import {
  mapLmsProjectToContentItem,
  mapLmsTopicToContentItem,
  type LmsChapterDetail,
  type LmsChapterApiItem,
  type LmsContentItem,
  type LmsProjectApiItem,
  type LmsTopicApiItem,
} from '@/lib/lms-chapter-content';

export type {
  LmsChapterApiItem,
  LmsChapterDetail,
  LmsContentItem,
  LmsProjectApiItem,
  LmsTopicApiItem,
} from '@/lib/lms-chapter-content';
export {
  isAvailableDiyLabRoute,
  mapLmsProjectToContentItem,
  mapLmsTopicToContentItem,
  resolveContentItemLabRoute,
} from '@/lib/lms-chapter-content';

/** @deprecated Use mapLmsTopicToContentItem */
export const mapLmsTopicToChapterTopic = mapLmsTopicToContentItem;

export interface LmsInterestedDomain {
  code: string;
  name: string;
  display_name: string;
  tagline?: string;
  description?: string;
}

export interface LmsChapterDetailResult {
  chapter: DomainChapter;
  topics: LmsTopicApiItem[];
  projects: LmsProjectApiItem[];
  uiTopics: LmsContentItem[];
  uiProjects: LmsContentItem[];
  availableDomains: string[];
  interestedDomain?: string | null;
  raw: LmsChapterDetail;
}

export interface LmsChaptersPayload {
  data: LmsChapterApiItem[];
  welcomeMessage?: string;
  interested_domain?: LmsInterestedDomain;
  ediQuestStatus?: boolean;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface LmsChaptersResult {
  chapters: DomainChapter[];
  welcomeMessage?: string;
  interestedDomain?: LmsInterestedDomain;
  ediQuestStatus?: boolean;
  total: number;
}

interface LmsChaptersApiResponse {
  success: boolean;
  status: number;
  message: string;
  data: LmsChaptersPayload;
}

interface LmsChapterDetailApiResponse {
  success: boolean;
  status: number;
  message: string;
  data: LmsChapterDetail | { data: LmsChapterDetail };
}

interface LmsTopicsListApiResponse {
  success: boolean;
  status: number;
  message: string;
  data: LmsTopicApiItem[] | { data: LmsTopicApiItem[] };
}

interface LmsTopicDetailApiResponse {
  success: boolean;
  status: number;
  message: string;
  data: LmsTopicApiItem | { data: LmsTopicApiItem };
}

interface LmsProjectsListApiResponse {
  success: boolean;
  status: number;
  message: string;
  data: LmsProjectApiItem[] | { data: LmsProjectApiItem[] };
}

interface LmsProjectDetailApiResponse {
  success: boolean;
  status: number;
  message: string;
  data: LmsProjectApiItem | { data: LmsProjectApiItem };
}

const CHAPTER_ICONS = ['📘', '🔬', '⚙️', '🧩', '🚀', '💡', '🎯', '🛠️', '📡', '🏆'];

async function fetchLms(path: string, accessToken?: string): Promise<Response> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return fetchWithAuth(
    getLmsApiUrl(normalizedPath),
    {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    },
    accessToken,
  );
}

function getLmsApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${getApiBaseUrl()}${normalizedPath}`;
}

function stripChapterPrefix(title: string, chapterNumber: number): string {
  const prefix = new RegExp(`^Chapter\\s+${chapterNumber}:\\s*`, 'i');
  return title.replace(prefix, '').trim() || title;
}

function readChapterListProgress(chapter: {
  progressPct?: number | null;
  progress_pct?: number | null;
  progress?: number | null;
  studentProgress?: unknown;
}): number {
  const sp = chapter.studentProgress;
  let nested: number | null = null;
  if (typeof sp === 'number' && Number.isFinite(sp)) {
    nested = sp;
  } else if (sp && typeof sp === 'object') {
    const obj = sp as { progressPct?: unknown; progress_pct?: unknown };
    const candidate = obj.progressPct ?? obj.progress_pct;
    if (typeof candidate === 'number' && Number.isFinite(candidate)) nested = candidate;
  }
  const raw = chapter.progressPct ?? chapter.progress_pct ?? chapter.progress ?? nested;
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 0;
  return Math.max(0, Math.min(100, raw));
}

export function mapApiChapterToDomainChapter(
  chapter: Pick<
    LmsChapterApiItem,
    | 'id'
    | 'chapterNumber'
    | 'title'
    | 'topicCount'
    | 'projectCount'
    | 'hasAssessment'
    | 'assessmentCount'
    | 'isUnlocked'
    | 'description'
    | 'status'
    | 'grade'
  > & {
    progressPct?: number | null;
    progress_pct?: number | null;
    progress?: number | null;
    studentProgress?: unknown;
  },
  index: number,
): DomainChapter {
  return {
    id: chapter.chapterNumber,
    apiId: chapter.id,
    title: stripChapterPrefix(chapter.title, chapter.chapterNumber),
    icon: CHAPTER_ICONS[index % CHAPTER_ICONS.length],
    topics: chapter.topicCount,
    // Assessments, not projects: only some chapters have a chapter assessment.
    quizzes: chapter.assessmentCount ?? (chapter.hasAssessment ? 1 : 0),
    projects: chapter.projectCount,
    progress: readChapterListProgress(chapter),
    isUnlocked: chapter.isUnlocked,
    description: chapter.description,
    status: chapter.status,
    grade: chapter.grade,
  };
}

export async function fetchLmsChapters(accessToken?: string): Promise<LmsChaptersResult> {
  const response = await fetchLms('/lms/chapters', accessToken);

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Failed to fetch chapters: ${response.status}`);
  }

  const payload = (await response.json()) as LmsChaptersApiResponse;
  const chaptersData = payload.data?.data ?? [];

  const chapters = chaptersData
    .slice()
    .sort((a, b) => a.chapterNumber - b.chapterNumber)
    .map((chapter, index) => mapApiChapterToDomainChapter(chapter, index));

  return {
    chapters,
    welcomeMessage: payload.data?.welcomeMessage,
    interestedDomain: payload.data?.interested_domain,
    ediQuestStatus: payload.data?.ediQuestStatus,
    total: payload.data?.total ?? chapters.length,
  };
}

function unwrapChapterDetailPayload(data: LmsChapterDetailApiResponse['data']): LmsChapterDetail {
  if (data && typeof data === 'object' && 'data' in data && data.data) {
    return data.data;
  }
  return data as LmsChapterDetail;
}

function unwrapTopicsListPayload(data: LmsTopicsListApiResponse['data']): LmsTopicApiItem[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object' && 'data' in data && Array.isArray(data.data)) {
    return data.data;
  }
  return [];
}

function unwrapTopicDetailPayload(data: LmsTopicDetailApiResponse['data']): LmsTopicApiItem {
  if (data && typeof data === 'object' && 'data' in data && data.data) {
    return data.data;
  }
  return data as LmsTopicApiItem;
}

function unwrapProjectsListPayload(data: LmsProjectsListApiResponse['data']): LmsProjectApiItem[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object') {
    if ('data' in data && Array.isArray(data.data)) return data.data;
    if ('projects' in data && Array.isArray((data as { projects: LmsProjectApiItem[] }).projects)) {
      return (data as { projects: LmsProjectApiItem[] }).projects;
    }
  }
  return [];
}

function unwrapProjectDetailPayload(data: LmsProjectDetailApiResponse['data']): LmsProjectApiItem {
  if (data && typeof data === 'object' && 'data' in data && data.data) {
    return data.data;
  }
  return data as LmsProjectApiItem;
}

export async function fetchLmsChapterById(
  chapterId: string,
  accessToken?: string,
): Promise<LmsChapterDetailResult> {
  const response = await fetchLms(`/lms/chapters/${chapterId}`, accessToken);

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Failed to fetch chapter: ${response.status}`);
  }

  const payload = (await response.json()) as LmsChapterDetailApiResponse;
  const detail = unwrapChapterDetailPayload(payload.data);
  const topics = [...(detail.topics ?? [])].sort((a, b) => a.orderIndex - b.orderIndex);
  const projects = [...(detail.projects ?? [])].sort((a, b) => a.orderIndex - b.orderIndex);
  const chapterIndex = Math.max(0, detail.chapterNumber - 1);
  const fallbackDomain = detail.interestedDomain ?? 'Core Learning';

  return {
    chapter: mapApiChapterToDomainChapter(detail, chapterIndex),
    topics,
    projects,
    uiTopics: topics.map((topic) => mapLmsTopicToContentItem(topic, fallbackDomain)),
    uiProjects: projects.map((project) => mapLmsProjectToContentItem(project, detail.grade)),
    availableDomains: detail.availableDomains ?? [],
    interestedDomain: detail.interestedDomain,
    raw: detail,
  };
}

export interface LmsChapterTopicsResult {
  topics: LmsTopicApiItem[];
  uiTopics: LmsContentItem[];
}

export async function fetchLmsChapterTopics(
  chapterId: string,
  accessToken?: string,
  fallbackDomain = 'Core Learning',
): Promise<LmsChapterTopicsResult> {
  const response = await fetchLms(`/lms/chapters/${chapterId}/topics`, accessToken);

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Failed to fetch topics: ${response.status}`);
  }

  const payload = (await response.json()) as LmsTopicsListApiResponse;
  const topics = unwrapTopicsListPayload(payload.data)
    .slice()
    .sort((a, b) => a.orderIndex - b.orderIndex);

  return {
    topics,
    uiTopics: topics.map((topic) => mapLmsTopicToContentItem(topic, fallbackDomain)),
  };
}

export async function fetchLmsTopicById(
  topicId: string,
  accessToken?: string,
  fallbackDomain = 'Core Learning',
): Promise<LmsContentItem> {
  const response = await fetchLms(`/lms/topics/${topicId}`, accessToken);

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Failed to fetch topic: ${response.status}`);
  }

  const payload = (await response.json()) as LmsTopicDetailApiResponse;
  const topic = unwrapTopicDetailPayload(payload.data);
  const domain = topic.domain ?? fallbackDomain;

  return mapLmsTopicToContentItem(topic, domain);
}

export interface LmsChapterProjectsResult {
  projects: LmsProjectApiItem[];
  uiProjects: LmsContentItem[];
}

export async function fetchLmsChapterProjects(
  chapterId: string,
  accessToken?: string,
): Promise<LmsChapterProjectsResult> {
  const response = await fetchLms(`/lms/chapters/${chapterId}/projects`, accessToken);

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Failed to fetch projects: ${response.status}`);
  }

  const payload = (await response.json()) as LmsProjectsListApiResponse;
  const projects = unwrapProjectsListPayload(payload.data)
    .slice()
    .sort((a, b) => a.orderIndex - b.orderIndex);

  return {
    projects,
    uiProjects: projects.map(mapLmsProjectToContentItem),
  };
}

export async function fetchLmsProjectById(
  projectId: string,
  accessToken?: string,
): Promise<LmsContentItem> {
  const response = await fetchLms(`/lms/projects/${projectId}`, accessToken);

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Failed to fetch project: ${response.status}`);
  }

  const payload = (await response.json()) as LmsProjectDetailApiResponse;
  const project = unwrapProjectDetailPayload(payload.data);

  return mapLmsProjectToContentItem(project);
}
