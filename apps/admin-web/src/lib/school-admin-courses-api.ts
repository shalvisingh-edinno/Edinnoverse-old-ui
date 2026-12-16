/**
 * School staff course module.
 * GET /api/v1/school/courses/school and the grade, section, last-accessed, and access calls.
 * Responses are snake_case. The access POST body is camelCase.
 * Super admin sends school_id. School admin and teacher do not.
 */

import { getApiBaseUrl } from '@edinnoverse/config';
import { sessionRejected } from '@/lib/auth';
import { toDashboardSession } from '@/lib/school-admin-dashboard-api';

export type CourseEntityType = 'topic' | 'activity' | 'project';
export type CourseComponent = 'VIDEO' | 'EBOOK' | 'DIY';

export type CourseProgress = {
  progressPercent: number | null;
  progressLabel: string | null;
  viewedSlots: number;
  totalSlots: number;
  sessionsCompleted: number;
  sessionCount: number;
};

export type CourseResourceButton = {
  available: boolean;
  viewedLabel: string | null;
};

export type CourseLastAccess = {
  hasLastAccess: boolean;
  ctaLabel: string | null;
  openLabel: string | null;
  message: string | null;
  activityType: string | null;
  activityTypeLabel: string | null;
  contentName: string | null;
  chapterTitle: string | null;
  chapterNumber: number | null;
  sessionTitle: string | null;
  sessionNumber: number | null;
  topicTitle: string | null;
  projectTitle: string | null;
  resumePath: string | null;
  openPath: string | null;
  component: CourseComponent | null;
  grade: number | null;
  sectionId: string | null;
  chapterId: string | null;
  sessionId: string | null;
  entityType: CourseEntityType | null;
  entityId: string | null;
};

export type SchoolCourseGradeCard = {
  grade: number;
  title: string;
  summary: string | null;
  actionLabel: string;
  curriculumLoaded: boolean;
  emptyTitle: string | null;
  emptySubtitle: string | null;
  progress: CourseProgress;
  lastAccessed: boolean;
  lastAccessedItem: CourseLastAccess | null;
};

export type SchoolCourseGrades = {
  title: string;
  subtitle: string | null;
  grades: SchoolCourseGradeCard[];
  lastAccessedItem: CourseLastAccess | null;
};

export type SchoolCourseSectionCard = {
  sectionId: string;
  title: string;
  enrolledLabel: string | null;
  courseProgressLabel: string | null;
  coursePath: string | null;
  progress: CourseProgress;
  lastAccessed: boolean;
  lastAccessedItem: CourseLastAccess | null;
};

export type SchoolCourseSections = {
  title: string;
  subtitle: string | null;
  sections: SchoolCourseSectionCard[];
  lastAccessedItem: CourseLastAccess | null;
};

export type CourseContentItem = {
  id: string;
  chapterId: string;
  sessionId: string | null;
  entityType: CourseEntityType;
  badge: string;
  label: string;
  title: string;
  subtitle: string | null;
  video: CourseResourceButton | null;
  ebook: CourseResourceButton | null;
  diy: CourseResourceButton | null;
};

export type CourseSessionRow = {
  id: string | null;
  badgeLabel: string | null;
  title: string;
  sessionTypeLabel: string | null;
  progressBadge: string | null;
  viewedLabel: string | null;
  viewedCount: number;
  totalCount: number;
  status: string | null;
  items: CourseContentItem[];
};

export type CourseChapterAssessment = {
  id: string;
  chapterId: string;
  title: string;
  questionCount: number | null;
  actionLabel: string;
  status: string | null;
  latestScore: number | null;
  highestScore: number | null;
  totalMarks: number | null;
  enabled: boolean;
};

export type CourseChapterBlock = {
  id: string;
  numberLabel: string | null;
  title: string;
  summary: string | null;
  lastAccessedLabel: string | null;
  sessions: CourseSessionRow[];
  assessment: CourseChapterAssessment | null;
};

export type SchoolCoursePage = {
  grade: number;
  sectionId: string;
  title: string;
  breadcrumb: string[];
  headerSummary: string | null;
  progress: CourseProgress;
  emptyMessage: string | null;
  noChaptersMessage: string | null;
  chapters: CourseChapterBlock[];
  lastAccessedItem: CourseLastAccess | null;
};

export type CourseAccessInput = {
  grade: number;
  sectionId: string;
  chapterId: string;
  sessionId: string | null;
  entityType: CourseEntityType;
  entityId: string;
  component: CourseComponent;
};

export type OpenedCourseResource = {
  component: CourseComponent | null;
  videoId: string | null;
  playbackUrl: string | null;
  hlsUrl: string | null;
  embedUrl: string | null;
  ebookId: string | null;
  ebookUrl: string | null;
  diyEnabled: boolean;
  diyLink: string | null;
  projectId: string | null;
  openPath: string | null;
};

function schoolUrl(path: string): string {
  const base = getApiBaseUrl().replace(/\/$/, '');
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${base}/school${normalized}`;
}

function readJson(raw: string | null): Record<string, unknown> | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function tokenPayload(): Record<string, unknown> | null {
  if (typeof window === 'undefined') return null;
  const token = window.localStorage.getItem('access_token');
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length < 2) return null;
  try {
    const json = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function roleSlug(): string {
  const user = readJson(typeof window !== 'undefined' ? window.localStorage.getItem('user') : null);
  const role = user?.role;
  const fromRole =
    role && typeof role === 'object'
      ? String((role as { slug?: unknown }).slug ?? '')
      : typeof role === 'string'
        ? role
        : '';
  const detail = user?.role_detail;
  const fromDetail =
    detail && typeof detail === 'object' ? String((detail as { slug?: unknown }).slug ?? '') : '';
  const claim = tokenPayload();
  const fromToken = String(claim?.role ?? claim?.user_type ?? claim?.role_slug ?? '');
  return (fromDetail || fromRole || fromToken).toLowerCase();
}

function superAdminSchoolId(): string | null {
  if (!roleSlug().includes('super')) return null;
  if (typeof window === 'undefined') return null;
  const fromUrl = new URLSearchParams(window.location.search).get('school_id');
  if (fromUrl?.trim()) return fromUrl.trim();
  const user = readJson(window.localStorage.getItem('user'));
  const stored = user?.school_id ?? user?.schoolId;
  return typeof stored === 'string' && stored.trim() ? stored.trim() : null;
}

function withQuery(path: string, academicYear?: string): string {
  const params = new URLSearchParams();
  if (academicYear?.trim()) params.set('academic_year', toDashboardSession(academicYear));
  const schoolId = superAdminSchoolId();
  if (schoolId) params.set('school_id', schoolId);
  const serialized = params.toString();
  return serialized ? `${path}?${serialized}` : path;
}

function authHeaders(json = false): HeadersInit {
  const token =
    typeof window !== 'undefined' ? window.localStorage.getItem('access_token') : null;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (json) headers['Content-Type'] = 'application/json';
  if (token) {
    headers.Authorization = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
  }
  return headers;
}

function apiErrorMessage(body: unknown, fallback: string): string {
  if (!body || typeof body !== 'object') return fallback;
  const message = (body as { message?: unknown }).message;
  if (Array.isArray(message)) {
    const first = message.find((item) => typeof item === 'string' && item.trim());
    return typeof first === 'string' ? first : fallback;
  }
  if (typeof message === 'string' && message.trim()) return message;
  return fallback;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function unwrap(body: unknown): Record<string, unknown> {
  const record = asRecord(body) ?? {};
  const data = asRecord(record.data);
  return data ?? record;
}

function payloadList(body: unknown, key: string): Record<string, unknown>[] {
  if (Array.isArray(body)) return listOf(body);
  const data = unwrap(body);
  if (Array.isArray(data[key])) return listOf(data[key]);
  if (Array.isArray(data.items)) return listOf(data.items);
  return [];
}

function str(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function strOrNull(value: unknown): string | null {
  const text = str(value);
  return text || null;
}

function num(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function numOrNull(value: unknown): number | null {
  if (value == null || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function listOf(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => asRecord(item)).filter((item): item is Record<string, unknown> => Boolean(item));
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const schoolId = superAdminSchoolId();
  const scoped =
    schoolId && !path.includes('school_id=')
      ? `${path}${path.includes('?') ? '&' : '?'}school_id=${encodeURIComponent(schoolId)}`
      : path;
  const res = await fetch(schoolUrl(scoped), {
    ...init,
    headers: { ...authHeaders(Boolean(init?.body)), ...(init?.headers ?? {}) },
  });
  const text = await res.text();
  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }
  if (!res.ok) {
    if (sessionRejected(res.status)) throw new Error('Invalid or expired token.');
    throw new Error(apiErrorMessage(body, `Course request failed (${res.status})`));
  }
  return body as T;
}

function mapProgress(raw: Record<string, unknown>): CourseProgress {
  const nested = asRecord(raw.progress) ?? raw;
  return {
    progressPercent: numOrNull(nested.progress_percent ?? nested.progressPercent),
    progressLabel: strOrNull(nested.progress_label ?? nested.progressLabel),
    viewedSlots: num(nested.viewed_slots ?? nested.viewedSlots),
    totalSlots: num(nested.total_slots ?? nested.totalSlots),
    sessionsCompleted: num(nested.sessions_completed ?? nested.sessionsCompleted),
    sessionCount: num(nested.session_count ?? nested.sessionCount),
  };
}

function mapComponent(value: unknown): CourseComponent | null {
  const text = str(value).toUpperCase();
  if (text === 'VIDEO' || text === 'EBOOK' || text === 'DIY') return text;
  return null;
}

function mapEntityType(value: unknown, badge: string): CourseEntityType {
  const text = str(value).toLowerCase();
  if (text === 'topic' || text === 'activity' || text === 'project') return text;
  const mark = badge.trim().toUpperCase();
  if (mark.startsWith('A')) return 'activity';
  if (mark.startsWith('P')) return 'project';
  return 'topic';
}

function namedRef(value: unknown) {
  const raw = asRecord(value);
  if (!raw) return { id: null as string | null, title: null as string | null, number: null as number | null };
  return {
    id: strOrNull(raw.id),
    title: strOrNull(raw.title),
    number: numOrNull(
      raw.chapter_number ?? raw.chapterNumber ?? raw.session_number ?? raw.sessionNumber ?? raw.number,
    ),
  };
}

function lastAccessSource(value: unknown): Record<string, unknown> | null {
  const raw = asRecord(value);
  if (!raw) return null;
  return (
    asRecord(raw.last_accessed) ??
    asRecord(raw.lastAccessed) ??
    asRecord(raw.last_accessed_item) ??
    asRecord(raw.lastAccessedItem) ??
    raw
  );
}

function componentFromActivity(raw: Record<string, unknown>, resource: Record<string, unknown>): CourseComponent | null {
  const mapped = mapComponent(resource.component ?? raw.component);
  if (mapped) return mapped;
  const activity = str(raw.activity_type ?? raw.activityType).toLowerCase();
  if (activity.includes('ebook') || activity.includes('e-book')) return 'EBOOK';
  if (activity.includes('diy')) return 'DIY';
  if (activity.includes('video')) return 'VIDEO';
  if (str(resource.ebook_id ?? resource.ebookId)) return 'EBOOK';
  if (str(resource.video_id ?? resource.videoId)) return 'VIDEO';
  if (str(resource.diy_link ?? resource.diyLink)) return 'DIY';
  return null;
}

function entityFromActivity(raw: Record<string, unknown>, resource: Record<string, unknown>): CourseEntityType | null {
  const type = str(raw.entity_type ?? raw.entityType ?? resource.entity_type).toLowerCase();
  if (type === 'topic' || type === 'activity' || type === 'project') return type;
  if (asRecord(raw.project)) return 'project';
  const activity = str(raw.activity_type ?? raw.activityType).toLowerCase();
  if (activity.includes('project')) return 'project';
  if (activity.includes('activity')) return 'activity';
  if (asRecord(raw.topic) || activity.includes('topic')) return 'topic';
  return null;
}

function mapLastAccess(value: unknown): CourseLastAccess | null {
  const raw = lastAccessSource(value);
  if (!raw) return null;
  const resource = asRecord(raw.resource) ?? {};
  const chapter = namedRef(raw.chapter);
  const session = namedRef(raw.session);
  const topic = namedRef(raw.topic);
  const project = namedRef(raw.project);
  const flag = raw.has_last_access ?? raw.hasLastAccess;
  const has =
    flag === true ||
    flag === 'true' ||
    Boolean(
      str(resource.open_path) ||
        str(resource.resume_path) ||
        str(raw.cta_label) ||
        str(raw.open_label) ||
        str(raw.content_name) ||
        chapter.title ||
        topic.title ||
        project.title,
    );
  if (!has && raw.last_accessed !== true) return null;
  const entityType = entityFromActivity(raw, resource);
  const component = componentFromActivity(raw, resource);
  const ctaLabel = strOrNull(raw.cta_label ?? raw.ctaLabel);
  return {
    hasLastAccess: has,
    ctaLabel,
    openLabel: strOrNull(raw.open_label ?? raw.openLabel) || ctaLabel,
    message: strOrNull(raw.message),
    activityType: strOrNull(raw.activity_type ?? raw.activityType),
    activityTypeLabel: strOrNull(raw.activity_type_label ?? raw.activityTypeLabel),
    contentName: strOrNull(raw.content_name ?? raw.contentName),
    chapterTitle: chapter.title,
    chapterNumber: chapter.number,
    sessionTitle: session.title,
    sessionNumber: session.number,
    topicTitle: topic.title,
    projectTitle: project.title,
    resumePath: strOrNull(resource.resume_path ?? resource.resumePath ?? raw.resume_path),
    openPath: strOrNull(resource.open_path ?? resource.openPath ?? raw.open_path),
    component,
    grade: numOrNull(raw.grade ?? resource.grade),
    sectionId: strOrNull(raw.section_id ?? raw.sectionId ?? resource.section_id),
    chapterId: chapter.id || strOrNull(raw.chapter_id ?? raw.chapterId ?? resource.chapter_id),
    sessionId: session.id || strOrNull(raw.session_id ?? raw.sessionId ?? resource.session_id),
    entityType,
    entityId:
      (entityType === 'project' ? project.id : topic.id) ||
      strOrNull(raw.entity_id ?? raw.entityId ?? resource.entity_id),
  };
}

export function lastAccessTrail(item: CourseLastAccess, course?: SchoolCoursePage | null): string {
  const parts: string[] = [];
  if (item.chapterTitle) {
    parts.push(item.chapterNumber ? `Chapter ${item.chapterNumber}: ${item.chapterTitle}` : item.chapterTitle);
  }
  const sessionFromCourse = course ? sessionLabelFromCourse(course, item) : null;
  const sessionLabel =
    item.sessionNumber != null
      ? `Session ${item.sessionNumber}`
      : item.sessionTitle
        ? item.sessionTitle
        : sessionFromCourse;
  if (sessionLabel) parts.push(sessionLabel);
  const name = item.contentName || item.topicTitle || item.projectTitle;
  if (name) {
    const kind =
      item.entityType === 'project' ? 'Project' : item.entityType === 'activity' ? 'Activity' : 'Topic';
    parts.push(`${kind}: ${name}`);
  }
  return parts.join('  ›  ');
}

function sessionLabelFromCourse(course: SchoolCoursePage, item: CourseLastAccess): string | null {
  let index = 0;
  for (const chapter of course.chapters) {
    if (item.chapterId && chapter.id && chapter.id !== item.chapterId) {
      index += chapter.sessions.length;
      continue;
    }
    for (const session of chapter.sessions) {
      index += 1;
      const match =
        (item.sessionId && session.id === item.sessionId) ||
        (item.entityId && session.items.some((row) => row.id === item.entityId));
      if (!match) continue;
      return session.badgeLabel || `Session ${index}`;
    }
  }
  return null;
}

function mapButton(value: unknown): CourseResourceButton | null {
  if (value == null) return null;
  const raw = asRecord(value);
  if (!raw) return null;
  return {
    available: raw.available !== false && raw.is_available !== false,
    viewedLabel: strOrNull(raw.viewed_label ?? raw.viewedLabel),
  };
}

function mapItem(raw: Record<string, unknown>, chapterId: string, sessionId: string | null): CourseContentItem {
  const badge = str(raw.badge);
  return {
    id: str(raw.entity_id ?? raw.entityId ?? raw.id ?? raw.item_id),
    chapterId: str(raw.chapter_id ?? raw.chapterId) || chapterId,
    sessionId: raw.session_id === null || raw.sessionId === null ? null : strOrNull(raw.session_id ?? raw.sessionId) ?? sessionId,
    entityType: mapEntityType(raw.entity_type ?? raw.entityType ?? raw.type, badge),
    badge,
    label: str(raw.label),
    title: str(raw.title) || 'Name not defined in workbook',
    subtitle: strOrNull(raw.subtitle),
    video: mapButton(raw.video),
    ebook: mapButton(raw.ebook ?? raw.e_book),
    diy: mapButton(raw.diy),
  };
}

function mapSession(raw: Record<string, unknown>, chapterId: string): CourseSessionRow {
  const sessionId = raw.session_id === null || raw.sessionId === null ? null : strOrNull(raw.session_id ?? raw.sessionId ?? raw.id);
  const items = listOf(raw.items ?? raw.resources ?? raw.rows).map((item) => mapItem(item, chapterId, sessionId));
  return {
    id: sessionId,
    badgeLabel: strOrNull(raw.badge_label ?? raw.badgeLabel),
    title: str(raw.title) || 'Session',
    sessionTypeLabel: strOrNull(raw.session_type_label ?? raw.sessionTypeLabel),
    progressBadge: strOrNull(raw.progress_badge ?? raw.progressBadge ?? raw.status),
    viewedLabel: strOrNull(raw.viewed_label ?? raw.viewedLabel),
    viewedCount: num(raw.viewed_count ?? raw.viewedCount),
    totalCount: num(raw.total_count ?? raw.totalCount),
    status: strOrNull(raw.status),
    items,
  };
}

function chapterSessions(raw: Record<string, unknown>, chapterId: string): CourseSessionRow[] {
  const direct = listOf(raw.sessions ?? raw.groups);
  if (direct.length) return direct.map((session) => mapSession(session, chapterId));
  const learning = listOf(raw.learning_content ?? raw.learningContent);
  const projects = listOf(raw.projects);
  const grouped = [
    ...learning.map((session) => mapSession(session, chapterId)),
    ...projects.map((session) => mapSession(session, chapterId)),
  ];
  if (grouped.length) return grouped;
  const items = listOf(raw.items ?? raw.resources);
  if (!items.length) return [];
  return [
    mapSession(
      {
        title: str(raw.session_title) || 'Learning content',
        session_id: null,
        items,
      },
      chapterId,
    ),
  ];
}

function mapAssessment(value: unknown, chapterId: string): CourseChapterAssessment | null {
  const raw = asRecord(value);
  if (!raw) return null;
  return {
    id: str(raw.id),
    chapterId: str(raw.chapter_id ?? raw.chapterId) || chapterId,
    title: str(raw.title) || 'Assessment',
    questionCount: numOrNull(raw.question_count ?? raw.questionCount),
    actionLabel: str(raw.action_label ?? raw.actionLabel) || 'Start Assessment',
    status: strOrNull(raw.status),
    latestScore: numOrNull(raw.latest_score ?? raw.latestScore),
    highestScore: numOrNull(raw.highest_score ?? raw.highestScore),
    totalMarks: numOrNull(raw.total_marks ?? raw.totalMarks),
    enabled: raw.enabled === true,
  };
}

function mapChapter(raw: Record<string, unknown>): CourseChapterBlock {
  const id = str(raw.chapter_id ?? raw.chapterId ?? raw.id);
  return {
    id,
    numberLabel: strOrNull(raw.number_label ?? raw.numberLabel),
    title: str(raw.title) || 'Chapter',
    summary: strOrNull(raw.summary),
    lastAccessedLabel: strOrNull(raw.last_accessed_label ?? raw.lastAccessedLabel),
    sessions: chapterSessions(raw, id),
    assessment: mapAssessment(raw.assessment, id),
  };
}

function mapGrade(raw: Record<string, unknown>): SchoolCourseGradeCard {
  const loaded = raw.curriculum_loaded !== false && raw.curriculumLoaded !== false;
  return {
    grade: num(raw.grade ?? raw.grade_number),
    title: str(raw.title) || `Grade ${num(raw.grade)}`,
    summary: strOrNull(raw.summary),
    actionLabel: str(raw.action_label ?? raw.actionLabel) || (loaded ? 'View course' : 'View status'),
    curriculumLoaded: raw.curriculum_loaded === true || raw.curriculumLoaded === true,
    emptyTitle: strOrNull(raw.empty_title ?? raw.emptyTitle),
    emptySubtitle: strOrNull(raw.empty_subtitle ?? raw.emptySubtitle),
    progress: mapProgress(raw),
    lastAccessed: raw.last_accessed === true || raw.lastAccessed === true,
    lastAccessedItem: mapLastAccess(raw.last_accessed_item ?? raw.lastAccessedItem),
  };
}

function mapSection(raw: Record<string, unknown>): SchoolCourseSectionCard {
  return {
    sectionId: str(raw.section_id ?? raw.sectionId ?? raw.id),
    title: str(raw.title) || 'Section',
    enrolledLabel: strOrNull(raw.enrolled_label ?? raw.enrolledLabel),
    courseProgressLabel: strOrNull(raw.course_progress_label ?? raw.courseProgressLabel),
    coursePath: strOrNull(raw.course_path ?? raw.coursePath),
    progress: mapProgress(raw),
    lastAccessed: raw.last_accessed === true || raw.lastAccessed === true,
    lastAccessedItem: mapLastAccess(raw.last_accessed_item ?? raw.lastAccessedItem),
  };
}

export function loadSchoolCourseGrades(academicYear?: string): Promise<SchoolCourseGrades> {
  return request<unknown>(withQuery('/courses/school', academicYear)).then((body) => {
    const data = unwrap(body);
    return {
      title: str(data.title) || 'Courses',
      subtitle: strOrNull(data.subtitle),
      grades: payloadList(body, 'grades').map(mapGrade).filter((grade) => grade.grade > 0),
      lastAccessedItem: mapLastAccess(data.last_accessed_item ?? data.lastAccessedItem),
    };
  });
}

export function loadSchoolCourseSections(
  grade: number,
  academicYear?: string,
): Promise<SchoolCourseSections> {
  return request<unknown>(
    withQuery(`/courses/school/grades/${encodeURIComponent(String(grade))}/sections`, academicYear),
  ).then((body) => {
    const data = unwrap(body);
    return {
      title: str(data.title) || `Grade ${grade}`,
      subtitle: strOrNull(data.subtitle),
      sections: payloadList(body, 'sections')
        .map(mapSection)
        .filter((section) => Boolean(section.sectionId)),
      lastAccessedItem: mapLastAccess(data.last_accessed_item ?? data.lastAccessedItem),
    };
  });
}

export function loadSchoolCoursePage(
  grade: number,
  sectionId: string,
  academicYear?: string,
): Promise<SchoolCoursePage> {
  return request<unknown>(
    withQuery(
      `/courses/school/grades/${encodeURIComponent(String(grade))}/sections/${encodeURIComponent(sectionId)}`,
      academicYear,
    ),
  ).then((body) => {
    const data = unwrap(body);
    const crumbs = data.breadcrumb;
    return {
      grade,
      sectionId,
      title: str(data.title) || `Grade ${grade}`,
      breadcrumb: Array.isArray(crumbs) ? crumbs.map((item) => str(item)).filter(Boolean) : [],
      headerSummary: strOrNull(data.header_summary ?? data.headerSummary),
      progress: mapProgress(data),
      emptyMessage: strOrNull(data.empty_message ?? data.emptyMessage ?? data.no_content_message),
      noChaptersMessage: strOrNull(data.no_chapters_message ?? data.noChaptersMessage),
      chapters: payloadList(body, 'chapters').map(mapChapter),
      lastAccessedItem: mapLastAccess(data.last_accessed_item ?? data.lastAccessedItem),
    };
  });
}

export function loadSchoolCourseLastAccessed(academicYear?: string): Promise<CourseLastAccess | null> {
  return request<unknown>(withQuery('/courses/school/last-accessed', academicYear)).then((body) => {
    const data = unwrap(body);
    return mapLastAccess(
      data.last_accessed ?? data.lastAccessed ?? data.last_accessed_item ?? data.lastAccessedItem ?? data,
    );
  });
}

function mapOpen(value: unknown): OpenedCourseResource {
  const raw = asRecord(value) ?? {};
  const open = asRecord(raw.open) ?? raw;
  return {
    component: mapComponent(open.component),
    videoId: strOrNull(open.video_id ?? open.videoId),
    playbackUrl: strOrNull(open.playback_url ?? open.playbackUrl),
    hlsUrl: strOrNull(open.hls_url ?? open.hlsUrl),
    embedUrl: strOrNull(open.embed_url ?? open.embedUrl),
    ebookId: strOrNull(open.ebook_id ?? open.ebookId),
    ebookUrl: strOrNull(open.ebook_url ?? open.ebookUrl),
    diyEnabled: open.diy_enabled === true || open.diyEnabled === true,
    diyLink: strOrNull(open.diy_link ?? open.diyLink),
    projectId: strOrNull(open.project_id ?? open.projectId),
    openPath: strOrNull(open.open_path ?? open.openPath),
  };
}

export function absoluteOpenPath(openPath: string): string {
  if (openPath.startsWith('http://') || openPath.startsWith('https://')) return openPath;
  const base = getApiBaseUrl().replace(/\/$/, '');
  if (openPath.startsWith('/api/v1/')) {
    const origin = base.replace(/\/api\/v1$/, '');
    return `${origin}${openPath}`;
  }
  return `${base}${openPath.startsWith('/') ? openPath : `/${openPath}`}`;
}

export async function recordCourseAccess(
  input: CourseAccessInput,
  academicYear?: string,
): Promise<OpenedCourseResource> {
  const payload: Record<string, unknown> = {
    grade: input.grade,
    sectionId: input.sectionId,
    chapterId: input.chapterId,
    entityType: input.entityType,
    entityId: input.entityId,
    component: input.component,
  };
  if (input.sessionId) payload.sessionId = input.sessionId;
  const body = await request<unknown>(withQuery('/courses/school/access', academicYear), {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return mapOpen(unwrap(body));
}

export async function loadOpenedResource(openPath: string): Promise<OpenedCourseResource> {
  const res = await fetch(absoluteOpenPath(openPath), { headers: authHeaders() });
  const text = await res.text();
  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }
  if (!res.ok) {
    if (sessionRejected(res.status)) throw new Error('Invalid or expired token.');
    throw new Error(apiErrorMessage(body, `Could not open this resource (${res.status})`));
  }
  return mapOpen(unwrap(body));
}
