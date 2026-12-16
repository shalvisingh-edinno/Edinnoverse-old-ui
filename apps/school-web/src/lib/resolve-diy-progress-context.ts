import { getClass5ProjectByLabRoute, isClass5LabRoute } from '@/lib/class5-diy-projects';
import { getClass7ProjectByLabRoute, isClass7LabRoute } from '@/lib/class7-diy-projects';
import { getClass8ProjectByLabRoute, isClass8LabRoute } from '@/lib/class8-diy-projects';
import { getClass9ProjectByLabRoute, isClass9LabRoute } from '@/lib/class9-diy-projects';
import { getClass10ProjectByLabRoute, isClass10LabRoute } from '@/lib/class10-diy-projects';
import { mapDomainIdToApiCode } from '@/lib/domain-api-mapping';
import { tokenManager } from '@/lib/auth';
import { loadLmsChapters } from '@/lib/lms-bootstrap';
import {
  fetchLmsChapterProjects,
  mapLmsProjectToContentItem,
  type LmsProjectApiItem,
} from '@/lib/lms-api';

export interface ResolvedDiyProgressContext {
  classId: string;
  domainId: string;
  projectId: string;
  chapterId: string;
}

const resolveCache = new Map<string, Promise<ResolvedDiyProgressContext | null>>();

function expectedGradeForLabRoute(labRoute: string): number | null {
  if (isClass5LabRoute(labRoute)) return 6;
  if (isClass7LabRoute(labRoute)) return 7;
  if (isClass8LabRoute(labRoute)) return 8;
  if (isClass9LabRoute(labRoute)) return 9;
  if (isClass10LabRoute(labRoute)) return 10;
  return null;
}

function fallbackDomainCode(labRoute: string): string | null {
  const class6 = getClass5ProjectByLabRoute(labRoute);
  if (class6) return mapDomainIdToApiCode(class6.domainId);
  const class7 = getClass7ProjectByLabRoute(labRoute);
  if (class7) return mapDomainIdToApiCode(class7.domainId);
  const class8 = getClass8ProjectByLabRoute(labRoute);
  if (class8) return mapDomainIdToApiCode(class8.domainId);
  const class9 = getClass9ProjectByLabRoute(labRoute);
  if (class9) return mapDomainIdToApiCode(class9.domainId);
  const class10 = getClass10ProjectByLabRoute(labRoute);
  if (class10) return mapDomainIdToApiCode(class10.domainId);
  return null;
}

function normalizeTitle(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function projectMatchesLabRoute(project: LmsProjectApiItem, labRoute: string): boolean {
  const mapped = mapLmsProjectToContentItem(project);
  if (mapped.labId === labRoute) return true;

  const diyLink = project.diyLink?.trim().toLowerCase() ?? '';
  if (diyLink.includes(labRoute.toLowerCase())) return true;

  const meta =
    getClass5ProjectByLabRoute(labRoute) ??
    getClass7ProjectByLabRoute(labRoute) ??
    getClass8ProjectByLabRoute(labRoute) ??
    getClass9ProjectByLabRoute(labRoute) ??
    getClass10ProjectByLabRoute(labRoute);
  if (!meta) return false;

  const projectTitle = normalizeTitle(project.title);
  const metaTitle = normalizeTitle(meta.title);
  const metaId = normalizeTitle(meta.id);

  if (projectTitle === metaTitle || projectTitle === metaId) return true;
  if (projectTitle.includes(metaTitle) || metaTitle.includes(projectTitle)) return true;
  if (projectTitle.includes(metaId)) return true;

  // Keyword fallback for common LMS title variants (Class 6).
  if (labRoute === 'diylab' && projectTitle.includes('soil') && projectTitle.includes('dry')) {
    return true;
  }
  if (labRoute === 'diylab2' && projectTitle.includes('motion')) return true;
  if (
    labRoute === 'diylab3' &&
    (projectTitle.includes('headlight') || (projectTitle.includes('automatic') && projectTitle.includes('car')))
  ) {
    return true;
  }
  if (labRoute === 'diylab4' && projectTitle.includes('intrusion')) return true;
  if (labRoute === 'diylab5' && projectTitle.includes('obstacle')) return true;
  if (labRoute === 'diylab6' && (projectTitle.includes('visitor') || projectTitle.includes('counting'))) {
    return true;
  }
  if (
    labRoute === 'diylab7' &&
    (projectTitle.includes('temperature') || projectTitle.includes('patient'))
  ) {
    return true;
  }

  // Keyword fallback for common LMS title variants (Class 7).
  if (labRoute === 'class7smartinfra' && projectTitle.includes('dustbin')) return true;
  if (
    labRoute === 'class7agritech' &&
    !projectTitle.includes('tank monitoring') &&
    (projectTitle.includes('rainwater') ||
      projectTitle.includes('rain water') ||
      (projectTitle.includes('rain') && projectTitle.includes('conserv')))
  ) {
    return true;
  }
  if (labRoute === 'class7agritech' && projectTitle.includes('soil') && projectTitle.includes('display')) {
    return true;
  }
  if (labRoute === 'class7alcohol' && projectTitle.includes('alcohol')) return true;
  if (labRoute === 'class7defence' && projectTitle.includes('smoke')) return true;
  if (labRoute === 'class7aerospace' && (projectTitle.includes('countdown') || projectTitle.includes('launch'))) {
    return true;
  }
  if (labRoute === 'class7it' && (projectTitle.includes('password') || projectTitle.includes('authentication'))) {
    return true;
  }
  if (labRoute === 'class7mobility' && (projectTitle.includes('parking') || projectTitle.includes('distance'))) {
    return true;
  }

  // Keyword fallback for common LMS title variants (Class 9).
  if (
    labRoute === 'class9agritech' &&
    (projectTitle.includes('crop') || projectTitle.includes('ripeness') || projectTitle.includes('tomato'))
  ) {
    return true;
  }
  if (
    labRoute === 'class9smartinfra' &&
    (projectTitle.includes('waste') || projectTitle.includes('segreg'))
  ) {
    return true;
  }
  if (
    labRoute === 'class9mobility' &&
    (projectTitle.includes('emergency') || projectTitle.includes('brak'))
  ) {
    return true;
  }
  if (
    labRoute === 'class9defence' &&
    (projectTitle.includes('defense') ||
      projectTitle.includes('defence') ||
      projectTitle.includes('protection') ||
      projectTitle.includes('laser'))
  ) {
    return true;
  }
  if (
    labRoute === 'class9aerospace' &&
    (projectTitle.includes('debris') || projectTitle.includes('space'))
  ) {
    return true;
  }
  if (
    labRoute === 'class9it' &&
    (projectTitle.includes('employee') || projectTitle.includes('login') || projectTitle.includes('rfid'))
  ) {
    return true;
  }
  if (
    labRoute === 'class9health' &&
    (projectTitle.includes('patient') || projectTitle.includes('assistance') || projectTitle.includes('touch'))
  ) {
    return true;
  }
  if (
    labRoute === 'class10agritech' &&
    projectTitle.includes('seed') &&
    projectTitle.includes('sort')
  ) {
    return true;
  }
  if (
    labRoute === 'class10smartinfra' &&
    !projectTitle.includes('fire') &&
    !projectTitle.includes('food') &&
    !projectTitle.includes('delivery') &&
    (projectTitle.includes('floor') || projectTitle.includes('clean') || projectTitle.includes('robot'))
  ) {
    return true;
  }
  if (
    labRoute === 'class10mobility' &&
    (projectTitle.includes('wiper') || projectTitle.includes('rain') || projectTitle.includes('windshield'))
  ) {
    return true;
  }
  if (
    labRoute === 'class10defence' &&
    (projectTitle.includes('fire') || projectTitle.includes('flame'))
  ) {
    return true;
  }
  if (
    labRoute === 'class10aerospace' &&
    (projectTitle.includes('satellite') || projectTitle.includes('landing'))
  ) {
    return true;
  }
  if (
    labRoute === 'class10it' &&
    (projectTitle.includes('food') || projectTitle.includes('delivery'))
  ) {
    return true;
  }
  if (
    labRoute === 'class10health' &&
    (projectTitle.includes('pulse') || projectTitle.includes('recovery'))
  ) {
    return true;
  }

  return false;
}

function pickMatch(
  projects: LmsProjectApiItem[],
  labRoute: string,
  classId: string,
): Omit<ResolvedDiyProgressContext, 'chapterId'> | null {
  for (const project of projects) {
    if (!projectMatchesLabRoute(project, labRoute)) continue;

    const mapped = mapLmsProjectToContentItem(project);
    const domainId =
      mapped.progressDomainId ||
      fallbackDomainCode(labRoute) ||
      undefined;
    if (!domainId) continue;

    return {
      classId: mapped.progressClassId || classId,
      domainId,
      projectId: mapped.progressProjectId || mapped.id,
    };
  }
  return null;
}

/**
 * Resolve LMS progress keys for a DIY lab route when the URL does not
 * already include project_id (e.g. opened from LMS Home DIY cards).
 * Works for both Class 6 (`diylab*`) and Class 7 (`class7*`) lab routes.
 */
export function resolveDiyProgressContext(
  labRoute: string,
  classId?: string | null,
): Promise<ResolvedDiyProgressContext | null> {
  const normalizedClassId = classId?.trim() || '';
  if (!labRoute || !normalizedClassId) {
    return Promise.resolve(null);
  }

  const cacheKey = `${labRoute}::${normalizedClassId}`;
  const cached = resolveCache.get(cacheKey);
  if (cached) return cached;

  const promise = (async (): Promise<ResolvedDiyProgressContext | null> => {
    const { access_token } = tokenManager.getTokens();
    if (!access_token) return null;

    const chaptersResult = await loadLmsChapters(access_token);
    const expectedGrade = expectedGradeForLabRoute(labRoute);
    const chaptersWithId = chaptersResult.chapters.filter((chapter) => Boolean(chapter.apiId));

    const preferredChapters = chaptersWithId.filter((chapter) => {
      if (expectedGrade == null || chapter.grade == null) return true;
      return chapter.grade === expectedGrade;
    });

    // Prefer grade-matched chapters, then fall back to every chapter.
    const chapterPasses = [preferredChapters, chaptersWithId];

    for (const chapters of chapterPasses) {
      if (chapters.length === 0) continue;

      const projectLists = await Promise.allSettled(
        chapters.map((chapter) => fetchLmsChapterProjects(chapter.apiId!, access_token)),
      );

      const allProjects: LmsProjectApiItem[] = [];
      for (const result of projectLists) {
        if (result.status === 'fulfilled') {
          allProjects.push(...result.value.projects);
        }
      }

      for (let index = 0; index < chapters.length; index += 1) {
        const result = projectLists[index];
        if (!result || result.status !== 'fulfilled') continue;
        const match = pickMatch(result.value.projects, labRoute, normalizedClassId);
        const chapterId = chapters[index]?.apiId;
        if (match && chapterId) {
          return { ...match, chapterId };
        }
      }

      if (process.env.NODE_ENV === 'development') {
        console.warn(
          `[diy-progress] No match for "${labRoute}" in ${allProjects.length} projects:`,
          allProjects.map((project) => project.title),
        );
      }
    }

    console.warn(
      `[diy-progress] Could not resolve project_id for labRoute="${labRoute}". ` +
        'Progress APIs stay disabled until an LMS project match is found.',
    );
    return null;
  })()
    .catch((error) => {
      console.warn('[diy-progress] resolve failed:', error);
      return null;
    })
    .then((result) => {
      // Do not permanently cache failures — profile/chapters may load later.
      if (!result) resolveCache.delete(cacheKey);
      return result;
    });

  resolveCache.set(cacheKey, promise);
  return promise;
}
