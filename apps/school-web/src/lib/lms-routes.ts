import type { DomainChapter } from '@/lib/domain-content';
import type { Class5LabRoute } from '@/lib/class5-diy-projects';
import type { Class7LabRoute } from '@/lib/class7-diy-projects';

/** Stable chapter segment for URLs — prefers API UUID when available. */
export function getChapterRouteId(chapter: DomainChapter): string {
  return chapter.apiId ?? String(chapter.id);
}

/**
 * DIY → BlockyCode only for these curriculum slots (nowhere else):
 * - Class / grade 6 · chapter 5
 * - Class / grade 7 · chapter 6
 */
export function isBlockyCodeChapter(chapter: {
  id: number;
  grade?: number | null;
}): boolean {
  const grade = Number(chapter.grade);
  const chapterNumber = Number(chapter.id);
  if (!Number.isFinite(grade) || !Number.isFinite(chapterNumber)) return false;
  return (grade === 6 && chapterNumber === 5) || (grade === 7 && chapterNumber === 6);
}

interface DiyRouteProgressParams {
  projectId?: string;
  domainId?: string;
  classId?: string;
  chapterId?: string;
}

export const lmsRoutes = {
  home: () => '/lms',
  mySpace: () => '/lms/my-space',
  /** Figma "Videos" library — chapters + topic videos (optional chapter preselect). */
  videoLibrary: (chapterId?: string) =>
    chapterId ? `/lms/videos?chapter=${encodeURIComponent(chapterId)}` : '/lms/videos',
  /** Ebooks library — same layout as the Videos library, for topic ebooks. */
  ebookLibrary: (chapterId?: string) =>
    chapterId ? `/lms/ebooks?chapter=${encodeURIComponent(chapterId)}` : '/lms/ebooks',
  /** Assessments library — one chapter assessment per chapter. */
  assessmentLibrary: (chapterId?: string) =>
    chapterId ? `/lms/assessments?chapter=${encodeURIComponent(chapterId)}` : '/lms/assessments',
  /** Projects library — chapter projects with Video / Ebook / DIY. */
  projectLibrary: (chapterId?: string) =>
    chapterId ? `/lms/projects?chapter=${encodeURIComponent(chapterId)}` : '/lms/projects',
  /** Higher-class Blockly workspace (BlockyCode) — separate from DIY Part B. */
  blockyCode: (progress?: {
    chapterId?: string;
    projectId?: string;
    /** Creation home card to highlight, e.g. hardware from Activity DIY. */
    highlight?: string;
    /** Creation to open directly, skipping the creation home, e.g. hardware. */
    start?: string;
  }) => {
    const path = '/lms/blockycode';
    const query = new URLSearchParams();
    if (progress?.chapterId) query.set('chapter_id', progress.chapterId);
    if (progress?.projectId) query.set('project_id', progress.projectId);
    if (progress?.highlight) query.set('highlight', progress.highlight);
    if (progress?.start) query.set('start', progress.start);
    const serialized = query.toString();
    return serialized ? `${path}?${serialized}` : path;
  },
  /** Grade Master Assessment (paper + submit). */
  masterAssessment: () => '/lms/master-assessment',
  /** Optional `focus` opens the chapter on its Chapter project / assessment panel. */
  chapter: (chapterId: string, focus?: 'projects' | 'assessment') =>
    `/lms/chapter/${encodeURIComponent(chapterId)}${focus ? `?focus=${focus}` : ''}`,
  video: (chapterId: string, topicId: string, sectionCode?: 'TOPIC' | 'PROJECT') => {
    const path = `/lms/chapter/${encodeURIComponent(chapterId)}/video/${encodeURIComponent(topicId)}`;
    return sectionCode ? `${path}?section=${sectionCode}` : path;
  },
  ebook: (chapterId: string, topicId: string, sectionCode?: 'TOPIC' | 'PROJECT') => {
    const path = `/lms/chapter/${encodeURIComponent(chapterId)}/ebook/${encodeURIComponent(topicId)}`;
    return sectionCode ? `${path}?section=${sectionCode}` : path;
  },
  quiz: (chapterId: string) => `/lms/chapter/${encodeURIComponent(chapterId)}/quiz`,
  diy: (labRoute: Class5LabRoute | Class7LabRoute | string, progress?: DiyRouteProgressParams) => {
    const path = `/lms/diy/${encodeURIComponent(labRoute)}`;
    const query = new URLSearchParams();
    if (progress?.projectId) query.set('project_id', progress.projectId);
    if (progress?.domainId) query.set('domain_id', progress.domainId);
    if (progress?.classId) query.set('class_id', progress.classId);
    if (progress?.chapterId) query.set('chapter_id', progress.chapterId);
    const serialized = query.toString();
    return serialized ? `${path}?${serialized}` : path;
  },
} as const;
