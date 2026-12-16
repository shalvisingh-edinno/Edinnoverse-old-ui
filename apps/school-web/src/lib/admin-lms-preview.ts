import { isDomainId, type DomainId } from '@edinnoverse/config';
import type { DomainChapter } from '@/lib/domain-content';

export const ADMIN_LMS_PREVIEW_PARAM = 'school-admin';
export const ADMIN_LMS_PREVIEW_COOKIE = 'lms_admin_preview';
export const ADMIN_LMS_PREVIEW_STORAGE = 'edinnoverse.lms.adminPreview';

export type AdminLmsPreviewState = {
  active: boolean;
  grade: string;
  domainId: DomainId;
};

const DEFAULT_GRADE = '6';
const DEFAULT_DOMAIN: DomainId = 'agritech';

/** Admin Courses labels → canonical DomainId */
export const ADMIN_COURSE_DOMAIN_TO_ID: Record<string, DomainId> = {
  'AgriTech & Environment': 'agritech',
  'AI & IT': 'it-ai',
  'Defence Tech': 'defence',
  'Health Tech': 'health',
  Aerospace: 'aerospace',
  'Smart Infra': 'smart-infra',
  Automotive: 'mobility',
};

export function resolveAdminCourseDomainId(labelOrId: string | null | undefined): DomainId {
  if (!labelOrId) return DEFAULT_DOMAIN;
  if (isDomainId(labelOrId)) return labelOrId;
  return ADMIN_COURSE_DOMAIN_TO_ID[labelOrId] ?? DEFAULT_DOMAIN;
}

export function parseAdminLmsPreviewFromSearch(
  search: string | URLSearchParams,
): AdminLmsPreviewState | null {
  const params = typeof search === 'string' ? new URLSearchParams(search) : search;
  if (params.get('preview') !== ADMIN_LMS_PREVIEW_PARAM) return null;
  const gradeRaw = params.get('grade')?.trim() || DEFAULT_GRADE;
  const grade = /^\d{1,2}$/.test(gradeRaw) ? gradeRaw : DEFAULT_GRADE;
  const domainId = resolveAdminCourseDomainId(
    params.get('domain_id') || params.get('domain') || DEFAULT_DOMAIN,
  );
  return { active: true, grade, domainId };
}

export function readStoredAdminLmsPreview(): AdminLmsPreviewState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(ADMIN_LMS_PREVIEW_STORAGE);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AdminLmsPreviewState>;
    if (!parsed?.active) return null;
    return {
      active: true,
      grade: parsed.grade && /^\d{1,2}$/.test(parsed.grade) ? parsed.grade : DEFAULT_GRADE,
      domainId: resolveAdminCourseDomainId(parsed.domainId),
    };
  } catch {
    return null;
  }
}

export function writeStoredAdminLmsPreview(state: AdminLmsPreviewState): void {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem(ADMIN_LMS_PREVIEW_STORAGE, JSON.stringify(state));
  document.cookie = `${ADMIN_LMS_PREVIEW_COOKIE}=1; path=/; SameSite=Lax`;
}

export function clearStoredAdminLmsPreview(): void {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(ADMIN_LMS_PREVIEW_STORAGE);
  document.cookie = `${ADMIN_LMS_PREVIEW_COOKIE}=; path=/; Max-Age=0; SameSite=Lax`;
}

/** Catalog used when no student session exists in admin preview. */
export function getAdminPreviewChapters(grade: string, domainId: DomainId): DomainChapter[] {
  const gradeNum = Number(grade) || 6;
  const titlesByDomain: Record<DomainId, string[]> = {
    agritech: [
      'Introduction & Safety',
      'Soil, Water & Sensors',
      'Smart Farming Labs',
      'Assessment Checkpoint',
      'Capstone DIY',
    ],
    'it-ai': [
      'Digital Foundations',
      'Logic & Algorithms',
      'AI Explorations',
      'Assessment Checkpoint',
      'Capstone DIY',
    ],
    defence: [
      'Safety & Awareness',
      'Sensors & Alerts',
      'Security Systems Lab',
      'Assessment Checkpoint',
      'Capstone DIY',
    ],
    health: [
      'Health Tech Basics',
      'Body Signals & Sensors',
      'Care Systems Lab',
      'Assessment Checkpoint',
      'Capstone DIY',
    ],
    aerospace: [
      'Flight Foundations',
      'Forces & Control',
      'Mission Lab',
      'Assessment Checkpoint',
      'Capstone DIY',
    ],
    'smart-infra': [
      'Smart City Basics',
      'Automation & Control',
      'Infrastructure Lab',
      'Assessment Checkpoint',
      'Capstone DIY',
    ],
    mobility: [
      'Mobility Basics',
      'Vehicle Systems',
      'Automotive Lab',
      'Assessment Checkpoint',
      'Capstone DIY',
    ],
  };

  const titles = titlesByDomain[domainId] ?? titlesByDomain.agritech;
  const icons = ['📘', '🔬', '⚙️', '🧩', '🚀'];

  return titles.map((title, index) => ({
    id: index + 1,
    apiId: `preview-${domainId}-${gradeNum}-${index + 1}`,
    title,
    icon: icons[index % icons.length],
    topics: 4 + (index % 3),
    quizzes: 1,
    projects: 1,
    progress: 0,
    isUnlocked: true,
    description: `Grade ${gradeNum} preview · explore topics, videos, DIY and assessment.`,
    grade: gradeNum,
  }));
}
