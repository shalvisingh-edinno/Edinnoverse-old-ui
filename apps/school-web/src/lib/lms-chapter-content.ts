import { LEARNING_DOMAINS, type DomainId } from '@edinnoverse/config';
import { mapApiDomainCodeToDomainId } from '@/lib/domain-api-mapping';
import {
  CLASS_5_DIY_PROJECTS,
  isClass5LabRoute,
  resolveClass5LabRoute,
  type Class5LabRoute,
} from '@/lib/class5-diy-projects';
import {
  CLASS_7_DIY_PROJECTS,
  isClass7LabRoute,
  type Class7LabRoute,
} from '@/lib/class7-diy-projects';
import {
  CLASS_8_DIY_PROJECTS,
  isClass8LabRoute,
  resolveClass8LabRouteFromLink,
  type Class8LabRoute,
} from '@/lib/class8-diy-projects';
import {
  CLASS_9_DIY_PROJECTS,
  isClass9LabRoute,
  resolveClass9LabRouteFromLink,
  type Class9LabRoute,
} from '@/lib/class9-diy-projects';
import {
  CLASS_10_DIY_PROJECTS,
  isClass10LabRoute,
  resolveClass10LabRouteFromLink,
  type Class10LabRoute,
} from '@/lib/class10-diy-projects';
import {
  audioTracksFromVideo,
  defaultAudioLanguageFromVideo,
  type LmsAudioTrack,
} from '@/lib/lms-audio-tracks';
import { captionsFromVideo, type LmsCaptionTrack } from '@/lib/lms-caption-tracks';

export type { LmsAudioTrack, LmsCaptionTrack };

export interface LmsEbookRef {
  id: string;
  title: string;
  ebookUrl: string;
  ebookType?: string;
  totalPages?: number | null;
}

export interface LmsVideoRef {
  id: string;
  title: string;
  playbackUrl?: string;
  hlsUrl?: string;
  /** Bunny iframe embed — preferred over constructing from playbackUrl. */
  embedUrl?: string;
  duration?: number;
  thumbnailUrl?: string | null;
  status?: string;
  bunnyVideoId?: string;
  bunnyLibraryId?: string;
  /** Unix seconds — when signed HLS expires. */
  expires?: number;
  hlsSigned?: boolean;
  audioTracks?: LmsAudioTrack[];
  defaultAudioLanguage?: string;
  /** Sidecar VTT captions — signed CDN URLs from backend. */
  captions?: LmsCaptionTrack[];
  /** DB tags e.g. "en-English" — playable captions come from captions[]. */
  availableSubtitleLanguages?: string[];
}

export interface LmsQuizQuestion {
  id: string;
  orderIndex: number;
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  marks: number;
}

export interface LmsQuizRef {
  id: string;
  title: string;
  quizType?: string;
  passingScore?: number;
  xpReward?: number;
  timeLimit?: number | null;
  questionCount?: number;
  questions?: LmsQuizQuestion[];
  _count?: { questions: number };
}

/** Topic row from GET /lms/chapters/:id/topics or GET /lms/topics/:id */
export interface LmsTopicApiItem {
  id: string;
  chapterId?: string;
  orderIndex: number;
  title: string;
  description?: string;
  domain?: string | null;
  xpReward?: number;
  hasVideo: boolean;
  hasEbook: boolean;
  hasQuiz: boolean;
  video?: LmsVideoRef | null;
  ebook?: LmsEbookRef | null;
  quiz?: LmsQuizRef | null;
  status?: string;
  videoWatched?: boolean;
  ebookRead?: boolean;
  quizPassed?: boolean;
  progress?: unknown;
  chapter?: {
    id: string;
    title: string;
    chapterNumber: number;
    grade?: number;
  };
}

/** Project row from GET /lms/chapters/:id/projects or GET /lms/projects/:id */
export interface LmsProjectApiItem {
  id: string;
  chapterId?: string;
  classId?: string;
  class_id?: string;
  domainId?: string;
  domain_id?: string;
  orderIndex: number;
  title: string;
  description?: string;
  domain?: string;
  story?: string | null;
  status?: string;
  xpReward?: number;
  diyEnabled?: boolean;
  diyLink?: string | null;
  isRecommended?: boolean;
  hasVideo?: boolean;
  hasEbook?: boolean;
  hasQuiz?: boolean;
  video?: LmsVideoRef | null;
  ebook?: LmsEbookRef | null;
  quiz?: LmsQuizRef | null;
  progress?: unknown;
}

export interface LmsChapterDetail extends LmsChapterApiItem {
  topics?: LmsTopicApiItem[];
  projects?: LmsProjectApiItem[];
  availableDomains?: string[];
  interestedDomain?: string | null;
  activeFilter?: string | null;
}

/** UI model shared by chapter topics, projects, video & ebook screens */
export interface LmsContentItem {
  id: string;
  title: string;
  description: string;
  domain: string;
  hasVideo: boolean;
  hasEbook: boolean;
  hasQuiz?: boolean;
  completed?: boolean;
  duration?: string;
  pages?: number;
  ebookUrl?: string;
  playbackUrl?: string;
  hlsUrl?: string;
  embedUrl?: string;
  orderIndex?: number;
  chapterId?: string;
  isRecommended?: boolean;
  diyEnabled?: boolean;
  labId?: string;
  progressClassId?: string;
  progressDomainId?: string;
  progressProjectId?: string;
  projectNum?: number;
  status?: string;
  xpReward?: number;
  quizId?: string;
  videoId?: string;
  ebookId?: string;
  thumbnailUrl?: string;
  hlsSigned?: boolean;
  videoExpiresAt?: number;
  audioTracks?: LmsAudioTrack[];
  defaultAudioLanguage?: string;
  captions?: LmsCaptionTrack[];
}

export interface LmsChapterApiItem {
  id: string;
  grade: number;
  schoolId: string;
  teacherId: string;
  chapterNumber: number;
  title: string;
  description: string;
  status: string;
  isUnlocked: boolean;
  topicCount: number;
  projectCount: number;
  /** Whole-course total; projectCount is what this chapter unlocks. */
  totalProjectCount?: number;
  /** Chapter assessment — only some chapters have one. */
  hasAssessment?: boolean;
  assessmentCount?: number;
  createdAt: string;
  updatedAt: string;
  /** Present on some list payloads — 0–100. */
  progressPct?: number | null;
  progress_pct?: number | null;
  progress?: number | null;
  studentProgress?: number | { progressPct?: number; progress_pct?: number } | null;
}

const CLASS_6_PROJECT_LAB_ROUTES: Record<string, Class5LabRoute> = {
  'Soil Dryness Detection': 'diylab',
  'Soil Dryness Detection System': 'diylab',
  'Soil Dryness Indicator': 'diylab',
  'Motion Detection Light': 'diylab2',
  'Motion Detection Light System': 'diylab2',
  'Motion Detection': 'diylab2',
  'Motion Light Detection': 'diylab2',
  'Motion Light Detection System': 'diylab2',
  'Automatic Car Headlight': 'diylab3',
  'Automatic Car Headlight System': 'diylab3',
  'Intrusion Alert System': 'diylab4',
  'Obstacle Alert System': 'diylab5',
  'Automatic Visitor Counting System': 'diylab6',
  'Patient Room Temperature Monitoring': 'diylab7',
  'Patient Room Temperature Monitoring System': 'diylab7',
};

const CLASS_7_PROJECT_LAB_ROUTES: Record<string, Class7LabRoute> = Object.fromEntries(
  CLASS_7_DIY_PROJECTS.flatMap((project) => [
    [project.title, project.labRoute],
    [project.id, project.labRoute],
  ]),
) as Record<string, Class7LabRoute>;

// Extra LMS title variants that don't exactly match static project titles.
Object.assign(CLASS_7_PROJECT_LAB_ROUTES, {
  'Automatic Dustbin System': 'class7smartinfra',
  'Auto Dustbin': 'class7smartinfra',
  'Smart Dustbin': 'class7smartinfra',
  'Smart Automatic Dustbin': 'class7smartinfra',
  'Dustbin Automation': 'class7smartinfra',
  'Smart Soil Display': 'class7agritech',
  'Soil Display System': 'class7agritech',
  'Smart Rainwater Conservation System': 'class7agritech',
  'Smart Rainwater Conservation': 'class7agritech',
  'Smart Rain Water Harvesting': 'class7agritech',
  'Rainwater Conservation System': 'class7agritech',
  'Display Parking Distance': 'class7mobility',
  'Parking Distance Display System': 'class7mobility',
  'Smoke Alert': 'class7defence',
  'Smoke Detection System': 'class7defence',
  'Aircraft Launch Countdown': 'class7aerospace',
  'Launch Countdown System': 'class7aerospace',
  'Password Authentication': 'class7it',
  'Password Authentication System': 'class7it',
  'Alcohol Detection': 'class7alcohol',
  'Alcohol Detection Alert': 'class7alcohol',
  'Alcohol Detection System': 'class7alcohol',
});

const CLASS_8_PROJECT_LAB_ROUTES: Record<string, Class8LabRoute> = Object.fromEntries(
  CLASS_8_DIY_PROJECTS.flatMap((project) => [
    [project.title, project.labRoute],
    [project.id, project.labRoute],
  ]),
) as Record<string, Class8LabRoute>;

const CLASS_9_PROJECT_LAB_ROUTES: Record<string, Class9LabRoute> = Object.fromEntries(
  CLASS_9_DIY_PROJECTS.flatMap((project) => [
    [project.title, project.labRoute],
    [project.id, project.labRoute],
  ]),
) as Record<string, Class9LabRoute>;

const CLASS_10_PROJECT_LAB_ROUTES: Record<string, Class10LabRoute> = Object.fromEntries(
  CLASS_10_DIY_PROJECTS.flatMap((project) => [
    [project.title, project.labRoute],
    [project.id, project.labRoute],
  ]),
) as Record<string, Class10LabRoute>;

/** Only routes that have a real implemented lab screen. */
export function isAvailableDiyLabRoute(labRoute?: string | null): labRoute is string {
  if (!labRoute) return false;
  return (
    isClass5LabRoute(labRoute) ||
    isClass7LabRoute(labRoute) ||
    isClass8LabRoute(labRoute) ||
    isClass9LabRoute(labRoute) ||
    isClass10LabRoute(labRoute)
  );
}

function diyCatalogForGrade(grade?: number | null) {
  const g = Number(grade);
  if (g === 10) return CLASS_10_DIY_PROJECTS;
  if (g === 9) return CLASS_9_DIY_PROJECTS;
  if (g === 8) return CLASS_8_DIY_PROJECTS;
  if (g === 7) return CLASS_7_DIY_PROJECTS;
  return CLASS_5_DIY_PROJECTS;
}

function normalizeDomainKey(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

export function resolveDomainIdFromProjectDomain(domain?: string | null): DomainId | null {
  if (!domain?.trim()) return null;
  const fromCode = mapApiDomainCodeToDomainId(domain.trim());
  if (fromCode) return fromCode;

  const key = normalizeDomainKey(domain);
  const byLabel = LEARNING_DOMAINS.find((item) => {
    const labelKey = normalizeDomainKey(item.label);
    const idKey = normalizeDomainKey(item.id);
    return key === idKey || key === labelKey || labelKey.includes(key) || key.includes(idKey);
  });
  if (byLabel) return byLabel.id;

  if (key.includes('agri') || key.includes('environ') || key.includes('soil')) return 'agritech';
  if (key.includes('infra') || key.includes('smart') || key.includes('automat')) return 'smart-infra';
  if (key.includes('mobil') || key.includes('auto') || key.includes('vehicle') || key.includes('car')) {
    return 'mobility';
  }
  if (key.includes('defen') || key.includes('secur') || key.includes('disaster')) return 'defence';
  if (key.includes('aero') || key.includes('space') || key.includes('aircraft')) return 'aerospace';
  if (key.includes('health') || key.includes('patient') || key.includes('medical')) return 'health';
  if (key.includes('it') || key.includes('ai') || key.includes('information')) return 'it-ai';
  return null;
}

/** Domain DIY lab for this grade (Chapter 1 Agritech → soil dryness / rainwater, etc.). */
export function resolveDiyLabRouteByDomain(
  domain?: string | null,
  grade?: number | null,
): string | undefined {
  const domainId = resolveDomainIdFromProjectDomain(domain);
  if (!domainId) return undefined;
  return diyCatalogForGrade(grade).find((project) => project.domainId === domainId)?.labRoute;
}

export function resolveDiyLabRouteByOrder(
  orderIndex?: number | null,
  grade?: number | null,
): string | undefined {
  if (orderIndex == null || !Number.isFinite(orderIndex)) return undefined;
  const catalog = diyCatalogForGrade(grade);
  return (
    catalog.find((project) => project.projectNum === orderIndex)?.labRoute ??
    catalog[orderIndex - 1]?.labRoute ??
    catalog[orderIndex]?.labRoute
  );
}

function stripTopicPrefix(title: string): string {
  return title.replace(/^Topic\s+\d+:\s*/i, '').trim() || title;
}

function formatVideoDuration(seconds?: number): string | undefined {
  if (!seconds || seconds <= 0) return undefined;
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${minutes}:${String(secs).padStart(2, '0')}`;
}

function isTruthyFlag(value: unknown): boolean {
  return value === true || value === 1 || (typeof value === 'string' && value.toLowerCase() === 'true');
}

function hasLinkedVideo(video?: LmsVideoRef | null): boolean {
  return Boolean(video?.playbackUrl || video?.hlsUrl || video?.embedUrl || video?.id);
}

function hasLinkedEbook(ebook?: LmsEbookRef | null): boolean {
  return Boolean(ebook?.ebookUrl || ebook?.id);
}

function hasLinkedQuiz(quiz?: LmsQuizRef | null): boolean {
  return Boolean(quiz?.id || quiz?.questionCount);
}

export function resolveTopicHasEbook(topic: LmsTopicApiItem): boolean {
  if (hasLinkedEbook(topic.ebook)) return true;
  return isTruthyFlag(topic.hasEbook);
}

export function resolveTopicHasQuiz(topic: LmsTopicApiItem): boolean {
  if (hasLinkedQuiz(topic.quiz)) return true;
  return isTruthyFlag(topic.hasQuiz);
}

export function resolveTopicHasVideo(topic: LmsTopicApiItem): boolean {
  if (hasLinkedVideo(topic.video)) return true;
  if (isTruthyFlag(topic.hasVideo)) return true;
  // Chapter summaries often omit video flags; topics with ebook also have video in LMS.
  if (resolveTopicHasEbook(topic)) return true;
  return false;
}

export function resolveProjectHasEbook(project: LmsProjectApiItem): boolean {
  if (hasLinkedEbook(project.ebook)) return true;
  return isTruthyFlag(project.hasEbook);
}

export function resolveProjectHasQuiz(project: LmsProjectApiItem): boolean {
  if (hasLinkedQuiz(project.quiz)) return true;
  return isTruthyFlag(project.hasQuiz);
}

export function resolveProjectHasVideo(project: LmsProjectApiItem): boolean {
  if (hasLinkedVideo(project.video)) return true;
  if (isTruthyFlag(project.hasVideo)) return true;
  if (resolveProjectHasQuiz(project) && resolveProjectHasEbook(project)) return true;
  // Project lists often include the ebook and leave the video on the project detail
  // or the chapter video feed. Show Video beside Ebook; the click loads the file.
  if (resolveProjectHasEbook(project)) return true;
  return false;
}

function isTopicCompleted(topic: LmsTopicApiItem): boolean {
  if (topic.status === 'completed') return true;
  // Do not treat empty / unset content as complete — that falsely inflated chapter progress.
  const hasEbook = resolveTopicHasEbook(topic);
  const hasVideo = resolveTopicHasVideo(topic);
  const hasQuiz = resolveTopicHasQuiz(topic);
  if (!hasEbook && !hasVideo && !hasQuiz) return false;
  const ebookDone = !hasEbook || topic.ebookRead;
  const videoDone = !hasVideo || topic.videoWatched;
  const quizDone = !hasQuiz || topic.quizPassed;
  return Boolean(ebookDone && videoDone && quizDone);
}

function resolveClass6LabFromTitle(title?: string | null): Class5LabRoute | undefined {
  if (!title?.trim()) return undefined;
  const exact = CLASS_6_PROJECT_LAB_ROUTES[title] ?? resolveClass5LabRoute(title);
  if (exact) return exact;

  const normalized = title.toLowerCase();
  const byKnownTitle = Object.entries(CLASS_6_PROJECT_LAB_ROUTES).find(
    ([known]) => normalized === known.toLowerCase() || normalized.includes(known.toLowerCase()),
  );
  if (byKnownTitle) return byKnownTitle[1];

  const byCatalog = CLASS_5_DIY_PROJECTS.find(
    (item) =>
      normalized.includes(item.title.toLowerCase()) ||
      normalized.includes(item.id.replace(/-/g, ' ')),
  );
  if (byCatalog) return byCatalog.labRoute;

  if (normalized.includes('soil') || normalized.includes('moisture')) return 'diylab';
  if (normalized.includes('motion') || normalized.includes('pir')) return 'diylab2';
  if (normalized.includes('headlight') || normalized.includes('ldr')) return 'diylab3';
  if (normalized.includes('intrusion')) return 'diylab4';
  if (normalized.includes('obstacle') || normalized.includes('ultrasonic')) return 'diylab5';
  if (normalized.includes('visitor') || normalized.includes('count')) return 'diylab6';
  if (normalized.includes('temperature') || normalized.includes('dht') || normalized.includes('patient')) {
    return 'diylab7';
  }
  return undefined;
}

function resolveClass7LabFromTitle(title?: string | null): Class7LabRoute | undefined {
  if (!title?.trim()) return undefined;
  const exact = CLASS_7_PROJECT_LAB_ROUTES[title];
  if (exact) return exact;
  const fuzzy = CLASS_7_DIY_PROJECTS.find(
    (item) => item.title.toLowerCase() === title.toLowerCase(),
  );
  return fuzzy?.labRoute;
}

/** Class 6 always uses the same 7 labs (diylab…diylab7), in every chapter. */
function resolveClass6LabRoute(project: {
  title?: string | null;
  domain?: string | null;
  diyLink?: string | null;
  labId?: string | null;
  orderIndex?: number | null;
  projectNum?: number | null;
}): string | undefined {
  if (project.diyLink) {
    const fromLink = resolveClass5LabRoute(project.diyLink.trim());
    if (fromLink) return fromLink;
  }
  if (project.labId && isClass5LabRoute(project.labId)) return project.labId;
  return (
    resolveDiyLabRouteByDomain(project.domain, 6) ??
    resolveClass6LabFromTitle(project.title) ??
    resolveDiyLabRouteByOrder(project.orderIndex ?? project.projectNum, 6)
  );
}

function resolveClass7LabRoute(project: {
  title?: string | null;
  domain?: string | null;
  diyLink?: string | null;
  labId?: string | null;
  orderIndex?: number | null;
  projectNum?: number | null;
}): string | undefined {
  if (project.diyLink) {
    const link = project.diyLink.trim();
    if (isClass7LabRoute(link)) return link;
    const fromClass7Link = CLASS_7_DIY_PROJECTS.find(
      (item) =>
        item.labRoute.toLowerCase() === link.toLowerCase() ||
        item.id.toLowerCase() === link.toLowerCase() ||
        item.title.toLowerCase() === link.toLowerCase(),
    );
    if (fromClass7Link) return fromClass7Link.labRoute;
  }
  if (project.labId && isClass7LabRoute(project.labId)) return project.labId;
  return (
    resolveClass7LabFromTitle(project.title) ??
    resolveDiyLabRouteByDomain(project.domain, 7) ??
    resolveDiyLabRouteByOrder(project.orderIndex ?? project.projectNum, 7)
  );
}

function resolveClass8LabFromTitle(title?: string | null): Class8LabRoute | undefined {
  if (!title?.trim()) return undefined;
  const exact = CLASS_8_PROJECT_LAB_ROUTES[title];
  if (exact) return exact;
  const fuzzy = CLASS_8_DIY_PROJECTS.find(
    (item) => item.title.toLowerCase() === title.trim().toLowerCase(),
  );
  return fuzzy?.labRoute;
}

/**
 * Grade 8: prefer API diyLink / labId, then exact LMS title match.
 * Domain/order fallbacks use the Class 8 catalog only (never Class 7).
 */
function resolveClass8LabRoute(project: {
  title?: string | null;
  domain?: string | null;
  diyLink?: string | null;
  labId?: string | null;
  orderIndex?: number | null;
  projectNum?: number | null;
}): string | undefined {
  if (project.diyLink) {
    const fromLink = resolveClass8LabRouteFromLink(project.diyLink);
    if (fromLink) return fromLink;
    if (isAvailableDiyLabRoute(project.diyLink.trim())) return project.diyLink.trim();
  }
  if (project.labId && isClass8LabRoute(project.labId)) return project.labId;
  return (
    resolveClass8LabFromTitle(project.title) ??
    resolveDiyLabRouteByDomain(project.domain, 8) ??
    resolveDiyLabRouteByOrder(project.orderIndex ?? project.projectNum, 8)
  );
}

function resolveClass9LabFromTitle(title?: string | null): Class9LabRoute | undefined {
  if (!title?.trim()) return undefined;
  const exact = CLASS_9_PROJECT_LAB_ROUTES[title];
  if (exact) return exact;
  const fuzzy = CLASS_9_DIY_PROJECTS.find(
    (item) => item.title.toLowerCase() === title.trim().toLowerCase(),
  );
  return fuzzy?.labRoute;
}

/**
 * Grade 9: prefer API diyLink / labId, then exact LMS title match.
 */
function resolveClass9LabRoute(project: {
  title?: string | null;
  domain?: string | null;
  diyLink?: string | null;
  labId?: string | null;
  orderIndex?: number | null;
  projectNum?: number | null;
}): string | undefined {
  if (project.diyLink) {
    const fromLink = resolveClass9LabRouteFromLink(project.diyLink);
    if (fromLink) return fromLink;
    if (isAvailableDiyLabRoute(project.diyLink.trim())) return project.diyLink.trim();
  }
  if (project.labId && isClass9LabRoute(project.labId)) return project.labId;
  return (
    resolveClass9LabFromTitle(project.title) ??
    resolveDiyLabRouteByDomain(project.domain, 9) ??
    resolveDiyLabRouteByOrder(project.orderIndex ?? project.projectNum, 9)
  );
}

function resolveClass10LabFromTitle(title?: string | null): Class10LabRoute | undefined {
  if (!title?.trim()) return undefined;
  const exact = CLASS_10_PROJECT_LAB_ROUTES[title];
  if (exact) return exact;
  const fuzzy = CLASS_10_DIY_PROJECTS.find(
    (item) => item.title.toLowerCase() === title.trim().toLowerCase(),
  );
  return fuzzy?.labRoute;
}

/** Grade 10: prefer API diyLink / labId, then the Smart Seed Sorting title. */
function resolveClass10LabRoute(project: {
  title?: string | null;
  domain?: string | null;
  diyLink?: string | null;
  labId?: string | null;
  orderIndex?: number | null;
  projectNum?: number | null;
}): string | undefined {
  if (project.diyLink) {
    const fromLink = resolveClass10LabRouteFromLink(project.diyLink);
    if (fromLink) return fromLink;
    if (isAvailableDiyLabRoute(project.diyLink.trim())) return project.diyLink.trim();
  }
  if (project.labId && isClass10LabRoute(project.labId)) return project.labId;
  return (
    resolveClass10LabFromTitle(project.title) ??
    resolveDiyLabRouteByDomain(project.domain, 10) ??
    resolveDiyLabRouteByOrder(project.orderIndex ?? project.projectNum, 10)
  );
}

/** Grades without a catalog: only honor an explicit diyLink / labId. */
function resolveExplicitDiyLabRoute(project: {
  diyLink?: string | null;
  labId?: string | null;
}): string | undefined {
  if (project.diyLink) {
    const link = project.diyLink.trim();
    if (isAvailableDiyLabRoute(link)) return link;
    const fromClass10 = resolveClass10LabRouteFromLink(link);
    if (fromClass10) return fromClass10;
    const fromClass9 = resolveClass9LabRouteFromLink(link);
    if (fromClass9) return fromClass9;
    const fromClass8 = resolveClass8LabRouteFromLink(link);
    if (fromClass8) return fromClass8;
    const fromClass5 = resolveClass5LabRoute(link);
    if (fromClass5) return fromClass5;
  }
  if (project.labId && isAvailableDiyLabRoute(project.labId)) return project.labId;
  return undefined;
}

function resolveProjectLabRoute(
  project: LmsProjectApiItem,
  grade?: number | null,
): string | undefined {
  const g = Number(grade);
  if (g === 10) return resolveClass10LabRoute(project);
  if (g === 9) return resolveClass9LabRoute(project);
  if (g === 8) return resolveClass8LabRoute(project);
  if (g === 7) return resolveClass7LabRoute(project);
  if (g === 6) return resolveClass6LabRoute(project);
  if (g > 9) return resolveExplicitDiyLabRoute(project);
  return resolveClass6LabRoute(project);
}

export function resolveContentItemLabRoute(
  project: Pick<LmsContentItem, 'labId' | 'domain' | 'orderIndex' | 'projectNum' | 'title' | 'diyEnabled'> & {
    diyLink?: string | null;
  },
  grade?: number | null,
): string | undefined {
  const g = Number(grade);
  if (g === 10) return resolveClass10LabRoute(project);
  if (g === 8) return resolveClass8LabRoute(project);
  if (g === 7) return resolveClass7LabRoute(project);
  if (g === 6) return resolveClass6LabRoute(project);
  if (g > 8) return resolveExplicitDiyLabRoute(project);
  return resolveClass6LabRoute(project);
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function readText(source: Record<string, unknown> | null, ...keys: string[]): string | undefined {
  if (!source) return undefined;
  for (const key of keys) {
    const value = source[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return undefined;
}

/** List payloads mix camelCase and snake_case, and sometimes omit the boolean flags. */
function normalizeVideoRef(value: unknown): LmsVideoRef | null | undefined {
  if (value == null) return value as null | undefined;
  const video = asRecord(value);
  if (!video) return undefined;
  const playbackUrl = readText(video, 'playbackUrl', 'playback_url', 'videoUrl', 'video_url');
  const hlsUrl = readText(video, 'hlsUrl', 'hls_url');
  const embedUrl = readText(video, 'embedUrl', 'embed_url');
  const id = readText(video, 'id', 'videoId', 'video_id');
  if (!playbackUrl && !hlsUrl && !embedUrl && !id) return undefined;
  return {
    ...(video as unknown as LmsVideoRef),
    id: id ?? '',
    title: readText(video, 'title') ?? '',
    playbackUrl,
    hlsUrl,
    embedUrl,
    thumbnailUrl: readText(video, 'thumbnailUrl', 'thumbnail_url') ?? null,
  };
}

function normalizeEbookRef(value: unknown): LmsEbookRef | null | undefined {
  if (value == null) return value as null | undefined;
  const ebook = asRecord(value);
  if (!ebook) return undefined;
  const ebookUrl = readText(ebook, 'ebookUrl', 'ebook_url', 'url', 'fileUrl', 'file_url');
  const id = readText(ebook, 'id', 'ebookId', 'ebook_id');
  if (!ebookUrl && !id) return undefined;
  const pages = ebook.totalPages ?? ebook.total_pages;
  return {
    ...(ebook as unknown as LmsEbookRef),
    id: id ?? '',
    title: readText(ebook, 'title') ?? '',
    ebookUrl: ebookUrl ?? '',
    totalPages: typeof pages === 'number' ? pages : undefined,
  };
}

function applyNormalizedMedia<T extends LmsTopicApiItem | LmsProjectApiItem>(item: T): T {
  const raw = item as unknown as Record<string, unknown>;
  const video = normalizeVideoRef(raw.video ?? raw.topic_video ?? raw.project_video);
  const ebook = normalizeEbookRef(raw.ebook ?? raw.topic_ebook ?? raw.project_ebook);
  return {
    ...item,
    hasVideo: isTruthyFlag(raw.hasVideo) || isTruthyFlag(raw.has_video),
    hasEbook: isTruthyFlag(raw.hasEbook) || isTruthyFlag(raw.has_ebook),
    hasQuiz: isTruthyFlag(raw.hasQuiz) || isTruthyFlag(raw.has_quiz),
    video: video === undefined ? item.video : video,
    ebook: ebook === undefined ? item.ebook : ebook,
  };
}

export function mapLmsTopicToContentItem(
  topic: LmsTopicApiItem,
  fallbackDomain = 'Core Learning',
): LmsContentItem {
  const source = applyNormalizedMedia(topic);
  const hasEbook = resolveTopicHasEbook(source);
  const hasVideo = resolveTopicHasVideo(source) || hasEbook;
  const hasQuiz = resolveTopicHasQuiz(source);
  const raw = topic as unknown as Record<string, unknown>;
  const videoFlagMissing = raw.hasVideo == null && raw.has_video == null && !source.video;
  const ebookFlagMissing = raw.hasEbook == null && raw.has_ebook == null && !source.ebook;

  return {
    id: topic.id,
    title: stripTopicPrefix(topic.title),
    description: topic.description ?? '',
    domain: topic.domain ?? fallbackDomain,
    hasVideo: hasVideo || videoFlagMissing,
    hasEbook: hasEbook || ebookFlagMissing,
    hasQuiz,
    completed: isTopicCompleted(source),
    ebookUrl: source.ebook?.ebookUrl,
    playbackUrl: source.video?.playbackUrl,
    hlsUrl: source.video?.hlsUrl,
    embedUrl: source.video?.embedUrl,
    duration: formatVideoDuration(source.video?.duration),
    pages: source.ebook?.totalPages ?? undefined,
    orderIndex: topic.orderIndex,
    chapterId: topic.chapterId,
    status: topic.status,
    xpReward: topic.xpReward,
    quizId: source.quiz?.id,
    videoId: source.video?.id,
    ebookId: source.ebook?.id,
    thumbnailUrl: source.video?.thumbnailUrl ?? undefined,
    hlsSigned: source.video?.hlsSigned,
    videoExpiresAt: source.video?.expires,
    audioTracks: audioTracksFromVideo(source.video),
    defaultAudioLanguage: defaultAudioLanguageFromVideo(source.video),
    captions: captionsFromVideo(source.video),
    diyEnabled: isTruthyFlag(raw.diyEnabled) || isTruthyFlag(raw.diy_enabled),
    labId: readText(raw, 'labId', 'lab_id', 'diyLink', 'diy_link'),
  };
}

export function mapLmsProjectToContentItem(
  project: LmsProjectApiItem,
  grade?: number | null,
): LmsContentItem {
  const source = applyNormalizedMedia(project);
  const labId = resolveProjectLabRoute(source, grade);
  const hasVideo = resolveProjectHasVideo(source);
  const hasEbook = resolveProjectHasEbook(source);
  const hasQuiz = resolveProjectHasQuiz(source);

  return {
    id: project.id,
    title: project.title,
    description: project.description ?? '',
    domain: project.domain ?? 'General',
    hasVideo,
    hasEbook,
    hasQuiz,
    completed: false,
    ebookUrl: source.ebook?.ebookUrl,
    playbackUrl: source.video?.playbackUrl,
    hlsUrl: source.video?.hlsUrl,
    embedUrl: source.video?.embedUrl,
    duration: formatVideoDuration(source.video?.duration),
    pages: source.ebook?.totalPages ?? undefined,
    orderIndex: project.orderIndex,
    chapterId: project.chapterId,
    isRecommended: project.isRecommended,
    // Prefer API flag; still enable when an implemented lab route resolves (Class 6/7).
    diyEnabled: Boolean(project.diyEnabled) || isAvailableDiyLabRoute(labId),
    labId: isAvailableDiyLabRoute(labId) ? labId : undefined,
    progressClassId: project.class_id ?? project.classId,
    progressDomainId: project.domain_id ?? project.domainId,
    progressProjectId: project.id,
    projectNum: project.orderIndex,
    xpReward: project.xpReward,
    quizId: source.quiz?.id,
    videoId: source.video?.id,
    ebookId: source.ebook?.id,
    thumbnailUrl: source.video?.thumbnailUrl ?? undefined,
    hlsSigned: source.video?.hlsSigned,
    videoExpiresAt: source.video?.expires,
    status: project.status,
    audioTracks: audioTracksFromVideo(source.video),
    defaultAudioLanguage: defaultAudioLanguageFromVideo(source.video),
    captions: captionsFromVideo(source.video),
  };
}
