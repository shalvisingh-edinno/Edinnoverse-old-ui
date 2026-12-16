import type { LmsContentItem } from '@/lib/lms-chapter-content';
import { isAvailableDiyLabRoute } from '@/lib/lms-chapter-content';
import type {
  ChapterProgressComponentCode,
  ChapterProgressConfiguration,
  ChapterProgressSectionCode,
} from '@/lib/lms-chapter-progress-api';

type CtaComponent = Extract<ChapterProgressComponentCode, 'VIDEO' | 'EBOOK' | 'DIY'>;

/**
 * `true` / `false` when this entity is listed in the section.
 * `null` when configuration is missing, the section is missing, or this id is not listed.
 */
function configuredComponent(
  configuration: ChapterProgressConfiguration | null | undefined,
  sectionCode: ChapterProgressSectionCode,
  entityId: string,
  component: CtaComponent,
): boolean | null {
  if (!configuration || !entityId) return null;
  const section = configuration.sections.find((item) => item.sectionCode === sectionCode);
  if (!section) return null;
  const entity = section.entities.find((item) => item.entityId === entityId);
  if (!entity) return null;
  return entity.components.some((item) => item.componentCode === component && item.isActive);
}

function contentShowsVideo(item: LmsContentItem): boolean {
  return Boolean(item.hasVideo || item.playbackUrl || item.hlsUrl || item.embedUrl || item.videoId);
}

function contentShowsEbook(item: LmsContentItem): boolean {
  return Boolean(item.hasEbook || item.ebookUrl || item.ebookId);
}

function showsCta(
  configuration: ChapterProgressConfiguration | null | undefined,
  sectionCode: ChapterProgressSectionCode,
  entityId: string,
  component: CtaComponent,
  fallback: boolean,
): boolean {
  const configured = configuredComponent(configuration, sectionCode, entityId, component);
  if (configured == null) return fallback;
  return configured;
}

export function topicShowsVideo(
  topic: LmsContentItem,
  configuration?: ChapterProgressConfiguration | null,
): boolean {
  return showsCta(configuration, 'TOPIC', topic.id, 'VIDEO', contentShowsVideo(topic));
}

export function topicShowsEbook(
  topic: LmsContentItem,
  configuration?: ChapterProgressConfiguration | null,
): boolean {
  return showsCta(configuration, 'TOPIC', topic.id, 'EBOOK', contentShowsEbook(topic));
}

/** Topics/Activity rows titled "Activity …" get a student DIY → Blockly button. */
export function isChapterActivity(item: Pick<LmsContentItem, 'title'>): boolean {
  return /^\s*Activity\b/i.test(item.title ?? '');
}

/** Only chapter 5 of every grade offers DIY; other chapters show video and ebook only. */
export const DIY_CHAPTER_NUMBER = 5;

export function chapterAllowsDiy(chapterNumber: number | null | undefined): boolean {
  return chapterNumber === DIY_CHAPTER_NUMBER;
}

export function activityShowsDiy(item: LmsContentItem, chapterNumber: number | null | undefined): boolean {
  return chapterAllowsDiy(chapterNumber) && isChapterActivity(item);
}

export function projectShowsVideo(
  project: LmsContentItem,
  configuration?: ChapterProgressConfiguration | null,
): boolean {
  return showsCta(configuration, 'PROJECT', project.id, 'VIDEO', contentShowsVideo(project));
}

export function projectShowsEbook(
  project: LmsContentItem,
  configuration?: ChapterProgressConfiguration | null,
): boolean {
  return showsCta(configuration, 'PROJECT', project.id, 'EBOOK', contentShowsEbook(project));
}

/** Every project in the DIY chapter gets the DIY button, whatever the progress configuration says. */
export function projectShowsDiy(chapterNumber: number | null | undefined): boolean {
  return chapterAllowsDiy(chapterNumber);
}

export function isVideoContentAvailable(item: LmsContentItem): boolean {
  return Boolean(item.playbackUrl || item.hlsUrl || item.embedUrl);
}

export function isEbookContentAvailable(item: LmsContentItem): boolean {
  return Boolean(item.ebookUrl);
}

/** Only the implemented Class 6 / Class 7 DIY labs can open (BlockyCode gated separately). */
export function isDiyLabAvailable(project: LmsContentItem): boolean {
  return isAvailableDiyLabRoute(project.labId);
}

export const MEDIA_UNAVAILABLE_MESSAGES = {
  video: 'Video is not available yet.',
  ebook: 'Ebook is not available yet.',
  diy: 'DIY project is not available yet.',
  assessment: 'Assessment is not available yet.',
} as const;
