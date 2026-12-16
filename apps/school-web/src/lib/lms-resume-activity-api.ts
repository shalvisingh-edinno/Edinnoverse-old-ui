import { getApiBaseUrl } from '@edinnoverse/config';
import { fetchWithAuth } from '@/lib/fetch-with-auth';

export type ResumeActivityType =
  | 'topic_video'
  | 'topic_ebook'
  | 'project_video'
  | 'project_ebook'
  | 'diy'
  | 'assessment'
  | 'master_assessment';

export type DiyResumeSection = 'quiz' | 'assembly' | 'programming' | 'simulation';
export type DiyResumeMode = 'in_progress' | 'review';

export interface ResumeChapterRef {
  id: string;
  title: string;
  description?: string;
  chapterNumber: number;
  grade?: number;
  isUnlocked?: boolean;
}

export interface ResumeTopicRef {
  id: string;
  title: string;
  orderIndex?: number;
}

export interface ResumeProjectRef {
  id: string;
  title: string;
  orderIndex?: number;
  domain?: string;
  diyLink?: string | null;
  diyEnabled?: boolean;
}

export interface ResumeAssessmentRef {
  id: string;
  title: string;
  chapterId: string;
}

export interface ResumeResource {
  videoId?: string | null;
  ebookId?: string | null;
  lastPosition?: number | null;
  diyLink?: string | null;
  resumePath?: string | null;
}

export interface ResumeDiyState {
  mode?: DiyResumeMode | null;
  lastSection?: DiyResumeSection | null;
  stageProgress?: {
    quizCompleted?: boolean;
    assemblyCompleted?: boolean;
    programmingCompleted?: boolean;
    simulationCompleted?: boolean;
    isActive?: boolean;
    updatedAt?: string;
  } | null;
}

export interface ResumeFallback {
  ctaLabel?: string;
  resumePath?: string;
  chapter?: ResumeChapterRef;
}

export interface ResumeProgressHint {
  videoWatched?: boolean;
  ebookRead?: boolean;
  progressPct?: number;
  assessmentCompleted?: boolean;
}

export interface ResumeNextChapter {
  id: string;
  title: string;
  chapterNumber: number;
  grade?: number;
  isUnlocked?: boolean;
  resumePath: string;
}

/** Additive field from GET /lms/resume-activity (v1.1+). */
export interface ResumeChapterProgress {
  chapterId: string;
  status: 'not_started' | 'in_progress' | 'completed' | string;
  progressPct: number;
  isCompleted: boolean;
  enableContinueLearning: boolean;
  nextChapter: ResumeNextChapter | null;
}

export interface ResumeActivityData {
  widgetTitle?: string;
  hasResume: boolean;
  status?: string | null;
  activityType?: ResumeActivityType | null;
  activityTypeLabel?: string | null;
  ctaLabel?: string | null;
  contentName?: string | null;
  lastOpenedAt?: string | null;
  chapter?: ResumeChapterRef | null;
  topic?: ResumeTopicRef | null;
  project?: ResumeProjectRef | null;
  assessment?: ResumeAssessmentRef | null;
  resource?: ResumeResource | null;
  chapterProgress?: ResumeChapterProgress | null;
  diyResume?: ResumeDiyState | null;
  fallback?: ResumeFallback | null;
  progressHint?: ResumeProgressHint | null;
  contentUnavailable?: boolean;
}

export interface ResumeHistoryItem {
  id: string;
  activityType: ResumeActivityType;
  activityTypeLabel?: string;
  ctaLabel?: string;
  contentName?: string | null;
  openedAt?: string;
  chapter?: ResumeChapterRef | null;
  topic?: ResumeTopicRef | null;
  project?: ResumeProjectRef | null;
  assessment?: ResumeAssessmentRef | null;
  resource?: ResumeResource | null;
}

interface ResumeActivityApiResponse {
  success: boolean;
  status: number;
  message: string;
  data: ResumeActivityData;
}

interface ResumeHistoryApiResponse {
  success: boolean;
  status: number;
  message: string;
  data: ResumeHistoryItem[];
}

export type TrackResumeActivityPayload =
  | {
      activityType: 'topic_video';
      chapterId: string;
      topicId: string;
      videoId?: string;
    }
  | {
      activityType: 'topic_ebook';
      chapterId: string;
      topicId: string;
      ebookId?: string;
    }
  | {
      activityType: 'project_video';
      chapterId: string;
      projectId: string;
      videoId?: string;
    }
  | {
      activityType: 'project_ebook';
      chapterId: string;
      projectId: string;
      ebookId?: string;
    }
  | {
      activityType: 'diy';
      chapterId: string;
      projectId: string;
    }
  | {
      activityType: 'assessment';
      chapterId: string;
      assessmentId?: string;
    }
  | {
      /** Grade-level master assessment (no chapter). */
      activityType: 'master_assessment';
      assessmentId: string;
    };

function resumeActivityUrl(path = ''): string {
  return `${getApiBaseUrl()}/lms/resume-activity${path}`;
}

export function getResumeCtaLabel(data: ResumeActivityData | null | undefined): string {
  if (!data) return 'Continue Learning';
  // Backend owns the label (Resume Video / Resume E-book / Continue Learning / …).
  if (data.ctaLabel?.trim()) return data.ctaLabel.trim();
  if (data.hasResume) return 'Resume Chapter';
  return data.fallback?.ctaLabel || 'Continue Learning';
}

/**
 * Navigate using backend-owned resumePath.
 * - Prefer resource.resumePath always (including Continue Learning → next chapter first item).
 * - If hasResume === true, ignore fallback.
 */
export function getResumeNavigatePath(data: ResumeActivityData | null | undefined): string | null {
  if (!data) return null;

  const resourcePath = data.resource?.resumePath?.trim() || null;
  if (resourcePath) return resourcePath;

  // Doc: if hasResume === true, ignore fallback.
  if (data.hasResume) return null;

  return (
    data.fallback?.resumePath?.trim() ||
    data.chapterProgress?.nextChapter?.resumePath?.trim() ||
    null
  );
}

/** Prefer chapterProgress.progressPct when present. */
export function getResumeProgressPct(data: ResumeActivityData | null | undefined): number | null {
  if (!data) return null;
  const fromChapter = data.chapterProgress?.progressPct;
  if (fromChapter != null && Number.isFinite(fromChapter)) return fromChapter;
  const fromHint = data.progressHint?.progressPct;
  if (fromHint != null && Number.isFinite(fromHint)) return fromHint;
  return null;
}

export function getResumeStatusBadge(data: ResumeActivityData | null | undefined): string | null {
  const progress = data?.chapterProgress;
  if (!progress) return null;
  if (progress.enableContinueLearning && progress.nextChapter) {
    const next = progress.nextChapter;
    const label =
      next.title?.trim() ||
      (next.chapterNumber != null ? `Chapter ${next.chapterNumber}` : 'Next chapter');
    return `Chapter complete! Next: ${label}`;
  }
  if (progress.isCompleted && !progress.enableContinueLearning) {
    return 'Chapter complete';
  }
  return null;
}

/** Coalesce concurrent GETs so mount + route listeners share one network call. */
let resumeGetInflight: Promise<ResumeActivityData> | null = null;

/** Dedupe identical POSTs (e.g. React Strict Mode double-mount) within a short window. */
let lastTrackKey: string | null = null;
let lastTrackAt = 0;
const TRACK_DEDUPE_MS = 2500;

export async function fetchResumeActivity(accessToken?: string): Promise<ResumeActivityData> {
  if (resumeGetInflight) return resumeGetInflight;

  resumeGetInflight = (async () => {
    const response = await fetchWithAuth(
      resumeActivityUrl(),
      {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      },
      accessToken,
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        (errorData as { message?: string }).message ||
          `Failed to fetch resume activity: ${response.status}`,
      );
    }

    const payload = (await response.json()) as ResumeActivityApiResponse;
    return payload.data;
  })().finally(() => {
    resumeGetInflight = null;
  });

  return resumeGetInflight;
}

/**
 * Doc: after marking an item complete (progress 100%), GET resume-activity immediately
 * so the sequence advances (video → ebook → next topic → …). Fire-and-forget.
 */
export function refreshResumeActivityAfterComplete(accessToken?: string): void {
  // Drop any in-flight GET so this fetch is fresh (GET is always live).
  resumeGetInflight = null;
  void fetchResumeActivity(accessToken).catch((error) => {
    console.warn('[lms] resume activity refresh after complete failed:', error);
  });
}

export async function fetchResumeActivityHistory(
  limit = 20,
  accessToken?: string,
): Promise<ResumeHistoryItem[]> {
  const safeLimit = Math.min(50, Math.max(1, limit));
  const response = await fetchWithAuth(
    resumeActivityUrl(`/history?limit=${safeLimit}`),
    {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    },
    accessToken,
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      (errorData as { message?: string }).message ||
        `Failed to fetch resume history: ${response.status}`,
    );
  }

  const payload = (await response.json()) as ResumeHistoryApiResponse;
  return Array.isArray(payload.data) ? payload.data : [];
}

/** Fire-and-forget. Do not block UI on track failure. Dedupes identical POSTs briefly. */
export async function trackResumeActivity(
  payload: TrackResumeActivityPayload,
  accessToken?: string,
): Promise<void> {
  const trackKey = JSON.stringify(payload);
  const now = Date.now();
  if (trackKey === lastTrackKey && now - lastTrackAt < TRACK_DEDUPE_MS) {
    return;
  }
  lastTrackKey = trackKey;
  lastTrackAt = now;

  try {
    await fetchWithAuth(
      resumeActivityUrl(),
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      accessToken,
    );
  } catch (error) {
    console.warn('[lms] resume activity track failed:', error);
  }
}
