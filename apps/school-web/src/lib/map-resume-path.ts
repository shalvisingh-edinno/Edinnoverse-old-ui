import { fetchLmsProjectById } from '@/lib/lms-api';
import { lmsRoutes } from '@/lib/lms-routes';
import type { ResumeActivityData } from '@/lib/lms-resume-activity-api';
import { getResumeNavigatePath } from '@/lib/lms-resume-activity-api';

const CHAPTERS_PREFIX = /^\/chapters\//i;

function withQuery(path: string, params: Record<string, string | number | null | undefined>): string {
  const url = new URL(path, 'https://lms.local');
  Object.entries(params).forEach(([key, value]) => {
    if (value == null || value === '') return;
    url.searchParams.set(key, String(value));
  });
  return `${url.pathname}${url.search}`;
}

function parseResumeUrl(rawPath: string): { pathname: string; searchParams: URLSearchParams } {
  const trimmed = rawPath.trim();
  try {
    const url = new URL(trimmed, 'https://lms.local');
    return { pathname: url.pathname, searchParams: url.searchParams };
  } catch {
    const [pathname, query = ''] = trimmed.split('?');
    return { pathname, searchParams: new URLSearchParams(query) };
  }
}

async function mapDiyHref(
  chapterId: string,
  projectId: string,
  searchParams: URLSearchParams,
  accessToken?: string,
): Promise<string> {
  let labRoute = searchParams.get('labRoute') || '';
  let classId = searchParams.get('class_id') || undefined;
  let domainId = searchParams.get('domain_id') || undefined;

  try {
    const project = await fetchLmsProjectById(projectId, accessToken);
    labRoute = project.labId || labRoute;
    classId = classId || project.progressClassId;
    domainId = domainId || project.progressDomainId;
  } catch (error) {
    console.warn('[lms] could not resolve DIY lab route from project:', error);
  }

  if (!labRoute) {
    return lmsRoutes.chapter(chapterId);
  }

  const href = lmsRoutes.diy(labRoute, {
    projectId,
    domainId,
    classId,
    chapterId,
  });
  const url = new URL(href, 'https://lms.local');
  const section = searchParams.get('section');
  const mode = searchParams.get('mode');
  if (section) url.searchParams.set('section', section);
  if (mode) url.searchParams.set('mode', mode);
  return `${url.pathname}${url.search}`;
}

/**
 * Convert backend resumePath (`/chapters/...`) to the school-web LMS router.
 */
export async function mapResumePathToLmsHref(
  rawPath: string,
  accessToken?: string,
): Promise<string> {
  const { pathname, searchParams } = parseResumeUrl(rawPath);

  if (pathname.startsWith('/lms/')) {
    return `${pathname}${searchParams.toString() ? `?${searchParams}` : ''}`;
  }

  if (pathname === '/master-assessment' || pathname.endsWith('/master-assessment')) {
    return lmsRoutes.home();
  }

  if (!CHAPTERS_PREFIX.test(pathname)) {
    return lmsRoutes.home();
  }

  const segments = pathname.replace(CHAPTERS_PREFIX, '').split('/').filter(Boolean);
  const chapterId = segments[0];
  if (!chapterId) return lmsRoutes.home();

  const open = searchParams.get('open');
  const lastPosition = searchParams.get('t') || searchParams.get('lastPosition');

  // /chapters/{chapterId}
  if (segments.length === 1) {
    return lmsRoutes.chapter(chapterId);
  }

  // /chapters/{chapterId}/assessment
  if (segments.length === 2 && segments[1] === 'assessment') {
    return lmsRoutes.quiz(chapterId);
  }

  // /chapters/{chapterId}/topics/{topicId}?open=video|ebook
  if (segments.length === 3 && segments[1] === 'topics') {
    const topicId = segments[2];
    const screen = open === 'ebook' ? 'ebook' : 'video';
    return withQuery(lmsRoutes[screen](chapterId, topicId, 'TOPIC'), {
      t: lastPosition,
    });
  }

  // /chapters/{chapterId}/projects/{projectId}?open=video|ebook
  if (segments.length === 3 && segments[1] === 'projects') {
    const projectId = segments[2];
    const screen = open === 'ebook' ? 'ebook' : 'video';
    return withQuery(lmsRoutes[screen](chapterId, projectId, 'PROJECT'), {
      t: lastPosition,
    });
  }

  // /chapters/{chapterId}/projects/{projectId}/diy?section=&mode=
  if (segments.length === 4 && segments[1] === 'projects' && segments[3] === 'diy') {
    return mapDiyHref(chapterId, segments[2], searchParams, accessToken);
  }

  return lmsRoutes.chapter(chapterId);
}

export async function resolveResumeHref(
  data: ResumeActivityData | null | undefined,
  accessToken?: string,
): Promise<string> {
  const rawPath = getResumeNavigatePath(data);
  if (!rawPath) return lmsRoutes.home();
  const href = await mapResumePathToLmsHref(rawPath, accessToken);

  // Seek when backend returns lastPosition for a video (Resume Video).
  const lastPosition = data?.resource?.lastPosition;
  const isVideo =
    data?.activityType === 'topic_video' || data?.activityType === 'project_video';
  if (
    isVideo &&
    lastPosition != null &&
    Number.isFinite(lastPosition) &&
    lastPosition > 0
  ) {
    return withQuery(href, { t: Math.round(lastPosition) });
  }

  return href;
}
