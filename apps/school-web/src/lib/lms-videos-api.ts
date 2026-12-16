import { getApiBaseUrl } from '@edinnoverse/config';
import { fetchJsonWithAuth, fetchWithAuth } from '@/lib/fetch-with-auth';
import { sharedInflightRequest } from '@/lib/inflight-request';
import {
  captionsFromVideo,
  type LmsCaptionTrack,
} from '@/lib/lms-caption-tracks';
import type { LmsContentItem } from '@/lib/lms-chapter-content';

/** POST /lms/videos/upsert body — camelCase only. */
export interface UpsertLmsVideoPayload {
  bunnyVideoId: string;
  title: string;
  playbackUrl: string;
  bunnyLibraryId?: string;
  description?: string;
  duration?: number;
  hlsUrl?: string;
  grade?: number;
  /** DB format: "code-Label" e.g. "en-English", "hi-Hindi". */
  availableSubtitleLanguages?: string[];
  chapterId?: string;
  topicId?: string;
}

export interface UpsertLmsVideoResult {
  video: LmsChapterVideoApi;
  created: boolean;
  message: string;
  status: number;
}

/** Normalized video row from GET /lms/videos/by-chapter. */
export interface LmsChapterVideoApi {
  id: string;
  bunnyVideoId: string;
  bunnyLibraryId?: string | null;
  title: string;
  description?: string | null;
  duration?: number | null;
  status?: string;
  playbackUrl?: string | null;
  hlsUrl?: string | null;
  grade?: number | null;
  chapterId?: string | null;
  topicId?: string | null;
  projectId?: string | null;
  availableSubtitleLanguages?: string[];
  thumbnailUrl?: string | null;
  captions?: LmsCaptionTrack[];
  uploadedBy?: string;
  schoolId?: string;
  isPublic?: boolean;
  createdAt?: string;
  embedUrl?: string;
  expires?: number;
  hlsSigned?: boolean;
}

interface UpsertVideoApiResponse {
  success?: boolean;
  status?: number;
  message?: string;
  data?: unknown;
  meta?: { created?: boolean };
}

interface ByChapterVideosApiResponse {
  success?: boolean;
  status?: number;
  message?: string;
  data?: {
    chapterId?: string;
    chapter_id?: string;
    total?: number;
    videos?: unknown[];
  } | null;
}

function lmsUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${getApiBaseUrl()}${normalized}`;
}

function readMessage(payload: { message?: string } | null | undefined, fallback: string): string {
  return payload?.message?.trim() || fallback;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function readString(source: Record<string, unknown> | null, ...keys: string[]): string | undefined {
  if (!source) return undefined;
  for (const key of keys) {
    const value = source[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return undefined;
}

function readNumber(source: Record<string, unknown> | null, ...keys: string[]): number | undefined {
  if (!source) return undefined;
  for (const key of keys) {
    const value = source[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) {
      return Number(value);
    }
  }
  return undefined;
}

function readBoolean(source: Record<string, unknown> | null, ...keys: string[]): boolean | undefined {
  if (!source) return undefined;
  for (const key of keys) {
    const value = source[key];
    if (value === true || value === false) return value;
  }
  return undefined;
}

function readStringArray(source: Record<string, unknown> | null, ...keys: string[]): string[] | undefined {
  if (!source) return undefined;
  for (const key of keys) {
    const value = source[key];
    if (!Array.isArray(value)) continue;
    const items = value.filter((item): item is string => typeof item === 'string' && Boolean(item.trim()));
    if (items.length) return items;
  }
  return undefined;
}

/** True when URL already has Bunny Token Auth (query or path-style). */
export function isBunnyUrlSigned(url?: string | null): boolean {
  const value = url?.trim();
  if (!value) return false;
  return /bcdn_token=/i.test(value) || /[?&]token=/i.test(value);
}

/**
 * Copy Bunny CDN token query/path auth from a signed HLS URL onto caption/thumbnail URLs
 * when the by-chapter response returns unsigned CDN paths.
 */
export function applyBunnyAuthFromSignedUrl(
  targetUrl: string | null | undefined,
  signedSourceUrl: string | null | undefined,
): string | undefined {
  const target = targetUrl?.trim();
  if (!target) return undefined;
  const source = signedSourceUrl?.trim();
  if (!source) return target;

  if (isBunnyUrlSigned(target)) return target;

  try {
    const signed = new URL(source);
    const token = signed.searchParams.get('token') || signed.searchParams.get('bcdn_token');
    const expires = signed.searchParams.get('expires');
    if (token && expires) {
      const next = new URL(target);
      next.searchParams.set('token', token);
      next.searchParams.set('expires', expires);
      return next.toString();
    }
  } catch {
    // Fall through to path-style token copy.
  }

  // Path-style Bunny auth: /bcdn_token=...&token_path=...&expires=.../{videoId}/playlist.m3u8
  const pathAuth = source.match(
    /^(https?:\/\/[^/]+)\/(bcdn_token=[^/]+)\/([a-f0-9-]+)\/.+$/i,
  );
  const targetParts = target.match(/^(https?:\/\/[^/]+)\/([a-f0-9-]+)\/(.+)$/i);
  if (pathAuth && targetParts && pathAuth[1] === targetParts[1]) {
    return `${pathAuth[1]}/${pathAuth[2]}/${targetParts[2]}/${targetParts[3]}`;
  }

  return target;
}

export function captionsWithBunnyAuth(
  captions: LmsCaptionTrack[],
  signedHlsUrl?: string | null,
): LmsCaptionTrack[] {
  return captions.map((track) => ({
    ...track,
    src: applyBunnyAuthFromSignedUrl(track.src, signedHlsUrl) || track.src,
  }));
}

/** Accept camelCase (PDF) or snake_case (current UAT response). */
export function normalizeChapterVideo(raw: unknown): LmsChapterVideoApi | null {
  const source = asRecord(raw);
  if (!source) return null;

  const id = readString(source, 'id');
  const bunnyVideoId = readString(source, 'bunnyVideoId', 'bunny_video_id');
  const title = readString(source, 'title');
  if (!id || !bunnyVideoId || !title) return null;

  const captionsRaw = source.captions;
  const captions = Array.isArray(captionsRaw) ? captionsFromVideo({ captions: captionsRaw }) : [];

  return {
    id,
    bunnyVideoId,
    bunnyLibraryId: readString(source, 'bunnyLibraryId', 'bunny_library_id') ?? null,
    title,
    description: readString(source, 'description') ?? null,
    duration: readNumber(source, 'duration') ?? null,
    status: readString(source, 'status'),
    playbackUrl: readString(source, 'playbackUrl', 'playback_url') ?? null,
    hlsUrl: readString(source, 'hlsUrl', 'hls_url') ?? null,
    grade: readNumber(source, 'grade') ?? null,
    chapterId: readString(source, 'chapterId', 'chapter_id') ?? null,
    topicId: readString(source, 'topicId', 'topic_id') ?? null,
    projectId: readString(source, 'projectId', 'project_id', 'lmsProjectId', 'lms_project_id') ?? null,
    availableSubtitleLanguages: readStringArray(
      source,
      'availableSubtitleLanguages',
      'available_subtitle_languages',
    ),
    thumbnailUrl: readString(source, 'thumbnailUrl', 'thumbnail_url') ?? null,
    captions,
    uploadedBy: readString(source, 'uploadedBy', 'uploaded_by'),
    schoolId: readString(source, 'schoolId', 'school_id'),
    isPublic: readBoolean(source, 'isPublic', 'is_public'),
    createdAt: readString(source, 'createdAt', 'created_at'),
    embedUrl: readString(source, 'embedUrl', 'embed_url'),
    expires: readNumber(source, 'expires'),
    hlsSigned: readBoolean(source, 'hlsSigned', 'hls_signed'),
  };
}

/** POST /api/v1/lms/videos/upsert?chapterId=&topicId= */
export async function upsertLmsVideo(
  params: {
    chapterId: string;
    topicId: string;
    body: UpsertLmsVideoPayload;
  },
  accessToken?: string,
): Promise<UpsertLmsVideoResult> {
  const query = new URLSearchParams({
    chapterId: params.chapterId,
    topicId: params.topicId,
  });

  const response = await fetchWithAuth(
    lmsUrl(`/lms/videos/upsert?${query.toString()}`),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params.body),
    },
    accessToken,
  );

  const payload = (await response.json().catch(() => null)) as UpsertVideoApiResponse | null;
  const video = normalizeChapterVideo(payload?.data);
  if (!response.ok || !video) {
    throw new Error(readMessage(payload, `Video upsert failed (${response.status})`));
  }

  return {
    video,
    created: Boolean(payload?.meta?.created) || response.status === 201,
    message: readMessage(
      payload,
      response.status === 201 ? 'Video created successfully.' : 'Video updated successfully.',
    ),
    status: payload?.status ?? response.status,
  };
}

/** In-memory cache so VideoScreen can reuse chapter-load results without re-hitting the API. */
const chapterVideosCache = new Map<string, LmsChapterVideoApi[]>();

export function getCachedVideosByChapter(chapterId: string): LmsChapterVideoApi[] | undefined {
  const id = chapterId?.trim();
  if (!id) return undefined;
  return chapterVideosCache.get(id);
}

/** GET /api/v1/lms/videos/by-chapter?chapterId= */
export async function fetchVideosByChapter(
  chapterId: string,
  accessToken?: string,
): Promise<LmsChapterVideoApi[]> {
  const id = chapterId?.trim();
  if (!id) return [];

  const cached = chapterVideosCache.get(id);
  if (cached) return cached;

  return sharedInflightRequest(`lms-videos-by-chapter:${id}`, async () => {
    const query = new URLSearchParams({ chapterId: id });
    const payload = await fetchJsonWithAuth<ByChapterVideosApiResponse>(
      lmsUrl(`/lms/videos/by-chapter?${query.toString()}`),
      { method: 'GET', headers: { 'Content-Type': 'application/json' } },
      accessToken,
    );

    const videos = payload?.data?.videos;
    const normalized = Array.isArray(videos)
      ? videos
          .map(normalizeChapterVideo)
          .filter((video): video is LmsChapterVideoApi => Boolean(video))
      : [];
    chapterVideosCache.set(id, normalized);
    return normalized;
  });
}

export function findChapterVideoForTopic(
  videos: LmsChapterVideoApi[],
  topic: Pick<LmsContentItem, 'id' | 'videoId'>,
): LmsChapterVideoApi | undefined {
  const byOwner = videos.find(
    (video) =>
      (video.topicId && video.topicId === topic.id) ||
      (video.projectId && video.projectId === topic.id),
  );
  if (byOwner) return byOwner;

  if (topic.videoId) {
    const byId = videos.find((video) => video.id === topic.videoId);
    if (byId) return byId;
  }

  return undefined;
}

/** Merge by-chapter video rows into mapped topic/project content items. */
export function mergeChapterVideosIntoContentItems(
  items: LmsContentItem[],
  videos: LmsChapterVideoApi[],
): LmsContentItem[] {
  if (!videos.length) return items;
  return items.map((item) =>
    mergeChapterVideoIntoContentItem(item, findChapterVideoForTopic(videos, item)),
  );
}

/**
 * Overlay captions / thumbnail / HLS from GET /videos/by-chapter.
 * Backend contract: CDN URLs are unsigned; Shaka plays absolute playlist.m3u8.
 */
export function mergeChapterVideoIntoContentItem(
  item: LmsContentItem,
  video: LmsChapterVideoApi | undefined,
): LmsContentItem {
  if (!video) return item;

  const nextHls = item.hlsUrl || video.hlsUrl || undefined;
  const rawCaptions = captionsFromVideo(video);
  // If topic HLS is signed, copy token onto captions; otherwise use unsigned caption src as-is.
  const captions = captionsWithBunnyAuth(rawCaptions, nextHls);

  return {
    ...item,
    hasVideo: true,
    videoId: item.videoId || video.id,
    playbackUrl: item.playbackUrl || video.playbackUrl || undefined,
    embedUrl: item.embedUrl || video.embedUrl || undefined,
    hlsUrl: nextHls,
    // Unsigned CDN playlists are intentional — still playable in Shaka when absolute.
    hlsSigned: item.hlsSigned === true || isBunnyUrlSigned(nextHls) || undefined,
    thumbnailUrl: item.thumbnailUrl || video.thumbnailUrl || undefined,
    videoExpiresAt: item.videoExpiresAt ?? video.expires,
    captions: captions.length ? captions : item.captions,
  };
}
