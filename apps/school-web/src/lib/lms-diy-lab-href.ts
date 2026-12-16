import type { LmsContentItem } from '@/lib/lms-api';
import { lmsRoutes } from '@/lib/lms-routes';
import { resolveClass5LabRoute } from '@/lib/class5-diy-projects';
import { isClass7LabRoute } from '@/lib/class7-diy-projects';
import { isClass8LabRoute } from '@/lib/class8-diy-projects';
import { isAvailableDiyLabRoute } from '@/lib/lms-chapter-content';

interface DiyLabTarget {
  /** Chapter segment used in LMS URLs (API UUID when available). */
  chapterRouteId: string;
  /** Curriculum chapter number (BlockyCode opens straight to hardware in chapter 5). */
  chapterNumber: number;
  project?: LmsContentItem;
  classId?: string;
}

/**
 * Where a chapter DIY lab opens — shared by the chapter screen and the Projects
 * library so both launch labs the same way. Returns null when the lab is not
 * available yet (callers show the usual "unavailable" toast).
 */
export function resolveDiyLabHref(
  labId: string,
  { chapterRouteId, chapterNumber, project, classId }: DiyLabTarget,
): { href: string; message: string } | null {
  // Activity DIY in the student chapter list opens Blockly. Project DIY keeps the lab route.
  if (labId === 'blockycode') {
    return {
      href: lmsRoutes.blockyCode({
        chapterId: chapterRouteId,
        projectId: project?.progressProjectId ?? project?.id,
        highlight: 'hardware',
        start: chapterNumber === 5 ? 'hardware' : undefined,
      }),
      message: 'Opening BlockyCode…',
    };
  }

  const class6Route = resolveClass5LabRoute(labId);
  const resolvedRoute =
    class6Route ?? (isClass7LabRoute(labId) || isClass8LabRoute(labId) ? labId : labId);

  if (!isAvailableDiyLabRoute(resolvedRoute)) return null;

  return {
    href: lmsRoutes.diy(resolvedRoute, {
      projectId: project?.progressProjectId ?? project?.id,
      domainId: project?.progressDomainId,
      classId: project?.progressClassId ?? classId,
      chapterId: chapterRouteId,
    }),
    message: 'Opening DIY lab…',
  };
}
