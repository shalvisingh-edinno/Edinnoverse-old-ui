'use client';

import { useCallback, useEffect, useState } from 'react';
import { AdminBlocklyPanel } from '@/components/school-admin/AdminBlocklyPanel';
import {
  lastAccessTrail,
  loadOpenedResource,
  loadSchoolCourseGrades,
  loadSchoolCourseLastAccessed,
  loadSchoolCoursePage,
  loadSchoolCourseSections,
  recordCourseAccess,
  type CourseChapterAssessment,
  type CourseChapterBlock,
  type CourseComponent,
  type CourseContentItem,
  type CourseLastAccess,
  type CourseProgress,
  type CourseSessionRow,
  type SchoolCourseGradeCard,
  type SchoolCoursePage,
  type SchoolCourseSectionCard,
} from '@/lib/school-admin-courses-api';
import { cn } from '@/lib/utils';

type View = 'grade' | 'section' | 'course';

type ViewerState = {
  title: string;
  kind: 'video' | 'ebook' | 'diy' | 'note';
  playbackUrl: string | null;
  embedUrl: string | null;
  ebookUrl: string | null;
  note: string | null;
};

function ProgressBlock({
  progress,
  label,
}: {
  progress: CourseProgress;
  label?: string | null;
}) {
  if (progress.progressLabel == null && progress.progressPercent == null) return null;
  const percent = Math.max(0, Math.min(100, progress.progressPercent ?? 0));
  return (
    <div>
      <div className="flex justify-between text-[11px] font-bold text-[#64748B]">
        <span>{label || 'Progress'}</span>
        <b>{percent}%</b>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#E8EEF5]">
        <div className="h-full rounded-full bg-[#F5A623]" style={{ width: `${percent}%` }} />
      </div>
      {progress.progressLabel ? (
        <p className="mt-1.5 text-[11px] font-semibold text-[#475569]">{progress.progressLabel}</p>
      ) : null}
    </div>
  );
}

function lastAccessButtonForGrade(
  grade: SchoolCourseGradeCard,
  lastAccess: CourseLastAccess | null,
): CourseLastAccess | null {
  if (lastAccess?.hasLastAccess) {
    if (lastAccess.grade == null) return grade.lastAccessed ? lastAccess : null;
    if (lastAccess.grade === grade.grade) return lastAccess;
  }
  return grade.lastAccessedItem?.hasLastAccess ? grade.lastAccessedItem : null;
}

function LastBadge() {
  return (
    <span className="ml-1.5 rounded-full bg-[#FFF0D1] px-1.5 py-0.5 align-middle text-[9px] font-black tracking-normal text-[#955600]">
      LAST ACCESSED
    </span>
  );
}

function sectionLetter(title?: string | null) {
  if (!title) return '';
  const named = title.match(/section\s*([A-Za-z0-9]+)/i);
  if (named) return named[1];
  return title.replace(/grade\s*\d+/i, '').replace(/[^A-Za-z0-9]/g, '');
}

function gradeSectionCode(grade: number, title?: string | null) {
  return `${grade}${sectionLetter(title)}`;
}

function gradeSectionHeading(grade: number, title?: string | null) {
  const letter = sectionLetter(title);
  return letter ? `Grade ${grade} › Section ${letter}` : `Grade ${grade}`;
}

function chapterStats(chapter: CourseChapterBlock) {
  const items = chapter.sessions.flatMap((session) => session.items);
  return {
    sessions: chapter.sessions.length,
    topics: items.filter((item) => item.entityType === 'topic' || /^t/i.test(item.badge)).length,
    activities: items.filter((item) => item.entityType === 'activity' || /^a/i.test(item.badge)).length,
    projects: items.filter((item) => item.entityType === 'project' || /^p/i.test(item.badge)).length,
  };
}

function sessionViewed(session: CourseSessionRow) {
  const viewed = session.viewedCount;
  const total = session.totalCount;
  const done =
    /complete/i.test(session.status ?? '') ||
    /complete/i.test(session.progressBadge ?? '') ||
    (total > 0 && viewed >= total);
  const badge =
    session.progressBadge ||
    (done ? '✓ Session Completed' : viewed > 0 ? `${viewed} of ${total} Viewed` : 'Not Started');
  return { viewed, total, done, badge };
}

function itemMark(item: CourseContentItem) {
  if (item.badge) return item.badge.replace(/[^A-Za-z0-9]/g, '').slice(0, 2) || item.badge;
  if (item.entityType === 'activity') return 'A';
  if (item.entityType === 'project') return 'P1';
  return 'T';
}

function isViewedLabel(label: string | null | undefined) {
  return Boolean(label && /viewed/i.test(label) && !/not/i.test(label));
}

export function SchoolCoursesLive({ academicYear }: { academicYear: string }) {
  const [view, setView] = useState<View>('grade');
  const [grades, setGrades] = useState<SchoolCourseGradeCard[]>([]);
  const [gradeTitle, setGradeTitle] = useState('Courses');
  const [sections, setSections] = useState<SchoolCourseSectionCard[]>([]);
  const [sectionTitle, setSectionTitle] = useState('');
  const [sectionSubtitle, setSectionSubtitle] = useState<string | null>(null);
  const [selectedGrade, setSelectedGrade] = useState<number | null>(null);
  const [selectedSection, setSelectedSection] = useState<SchoolCourseSectionCard | null>(null);
  const [course, setCourse] = useState<SchoolCoursePage | null>(null);
  const [lastAccess, setLastAccess] = useState<CourseLastAccess | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [viewer, setViewer] = useState<ViewerState | null>(null);
  const [blocklyGrade, setBlocklyGrade] = useState<number | null>(null);
  const [skippedSectionPicker, setSkippedSectionPicker] = useState(false);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const loadGrades = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [result, accessed] = await Promise.all([
        loadSchoolCourseGrades(academicYear),
        loadSchoolCourseLastAccessed(academicYear).catch(() => null),
      ]);
      setGrades(result.grades);
      setGradeTitle(result.title);
      setLastAccess(accessed?.hasLastAccess ? accessed : result.lastAccessedItem);
    } catch (err) {
      setGrades([]);
      setError(err instanceof Error ? err.message : 'Could not load courses.');
    } finally {
      setLoading(false);
    }
  }, [academicYear]);

  useEffect(() => {
    setView('grade');
    setSelectedGrade(null);
    setSelectedSection(null);
    setCourse(null);
    setSkippedSectionPicker(false);
    void loadGrades();
  }, [loadGrades]);

  const openCoursePage = async (grade: number, section: SchoolCourseSectionCard) => {
    setSelectedGrade(grade);
    setSelectedSection(section);
    setCollapsed({});
    setView('course');
    const [page, accessed] = await Promise.all([
      loadSchoolCoursePage(grade, section.sectionId, academicYear),
      loadSchoolCourseLastAccessed(academicYear).catch(() => null),
    ]);
    setCourse(page);
    if (accessed?.hasLastAccess) setLastAccess(accessed);
    else if (page.lastAccessedItem?.hasLastAccess) setLastAccess(page.lastAccessedItem);
  };

  const openEmptyCourse = (grade: SchoolCourseGradeCard) => {
    setSelectedSection(null);
    setCourse({
      grade: grade.grade,
      sectionId: '',
      title: grade.title,
      breadcrumb: [gradeTitle, grade.title].filter(Boolean),
      headerSummary: grade.summary,
      progress: grade.progress,
      emptyMessage: null,
      noChaptersMessage:
        grade.emptyTitle ||
        grade.emptySubtitle ||
        'Chapter and session data has not been provided in Book1.xlsx.',
      chapters: [],
      lastAccessedItem: grade.lastAccessedItem,
    });
    setView('course');
  };

  const openGrade = async (grade: SchoolCourseGradeCard) => {
    if (loading) return;
    setSelectedGrade(grade.grade);
    setLoading(true);
    setError(null);
    try {
      const result = await loadSchoolCourseSections(grade.grade, academicYear);
      setSections(result.sections);
      setSectionTitle(result.title);
      setSectionSubtitle(result.subtitle);

      if (result.sections.length > 1) {
        setSkippedSectionPicker(false);
        setView('section');
        return;
      }

      setSkippedSectionPicker(true);
      if (result.sections[0]) {
        await openCoursePage(grade.grade, result.sections[0]);
        return;
      }

      const fallbackSectionId =
        (lastAccess?.grade === grade.grade ? lastAccess.sectionId : null) ||
        grade.lastAccessedItem?.sectionId;
      if (fallbackSectionId) {
        await openCoursePage(grade.grade, {
          sectionId: fallbackSectionId,
          title: grade.title,
          enrolledLabel: null,
          courseProgressLabel: null,
          coursePath: null,
          progress: grade.progress,
          lastAccessed: grade.lastAccessed,
          lastAccessedItem: grade.lastAccessedItem,
        });
        return;
      }

      openEmptyCourse(grade);
    } catch (err) {
      setSections([]);
      setCourse(null);
      setError(err instanceof Error ? err.message : 'Could not load this course.');
    } finally {
      setLoading(false);
    }
  };

  const openSection = async (section: SchoolCourseSectionCard, grade = selectedGrade) => {
    if (grade == null || !section.sectionId) return;
    setSkippedSectionPicker(false);
    setLoading(true);
    setError(null);
    try {
      await openCoursePage(grade, section);
    } catch (err) {
      setCourse(null);
      setError(err instanceof Error ? err.message : 'Could not load this course.');
    } finally {
      setLoading(false);
    }
  };

  const backFromCourse = () => {
    if (skippedSectionPicker || sections.length <= 1) {
      setView('grade');
      setCourse(null);
      void loadGrades();
      return;
    }
    setView('section');
    setCourse(null);
  };

  const refreshCourse = async () => {
    if (selectedGrade == null || !selectedSection?.sectionId) return;
    try {
      const page = await loadSchoolCoursePage(selectedGrade, selectedSection.sectionId, academicYear);
      setCourse(page);
    } catch {
      /* The click already opened. A refresh miss keeps the previous page. */
    }
  };

  const presentResource = (title: string, opened: Awaited<ReturnType<typeof loadOpenedResource>>) => {
    if (opened.component === 'DIY' || opened.diyLink) {
      if (selectedGrade != null && /block/i.test(opened.diyLink ?? '')) {
        setBlocklyGrade(selectedGrade);
        return;
      }
      setViewer({
        title,
        kind: 'diy',
        playbackUrl: null,
        embedUrl: null,
        ebookUrl: null,
        note: opened.diyLink,
      });
      return;
    }
    if (opened.ebookUrl) {
      setViewer({
        title,
        kind: 'ebook',
        playbackUrl: null,
        embedUrl: null,
        ebookUrl: opened.ebookUrl,
        note: null,
      });
      return;
    }
    setViewer({
      title,
      kind: opened.embedUrl || opened.playbackUrl ? 'video' : 'note',
      playbackUrl: opened.playbackUrl,
      embedUrl: opened.embedUrl,
      ebookUrl: null,
      note: opened.playbackUrl || opened.embedUrl ? null : 'Video is not loaded for this item yet.',
    });
  };

  const openLastAccessed = async (item: CourseLastAccess | null) => {
    if (!item?.hasLastAccess) return;
    setBusyKey('last-accessed');
    setError(null);
    try {
      if (item.openPath) {
        const opened = await loadOpenedResource(item.openPath);
        presentResource(item.ctaLabel || item.openLabel || 'Last accessed', opened);
        return;
      }
      if (item.grade && item.sectionId) {
        await openSection(
          {
            sectionId: item.sectionId,
            title: `Grade ${item.grade}`,
            enrolledLabel: null,
            courseProgressLabel: null,
            coursePath: item.resumePath,
            progress: {
              progressPercent: null,
              progressLabel: null,
              viewedSlots: 0,
              totalSlots: 0,
              sessionsCompleted: 0,
              sessionCount: 0,
            },
            lastAccessed: true,
            lastAccessedItem: item,
          },
          item.grade,
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open the last accessed item.');
    } finally {
      setBusyKey(null);
    }
  };

  const openItem = async (item: CourseContentItem, component: CourseComponent) => {
    if (selectedGrade == null || !selectedSection?.sectionId || !item.chapterId || !item.id) {
      setError('This item is missing a chapter or content id.');
      return;
    }
    const key = `${item.id}:${component}`;
    setBusyKey(key);
    setError(null);
    try {
      const opened = await recordCourseAccess(
        {
          grade: selectedGrade,
          sectionId: selectedSection.sectionId,
          chapterId: item.chapterId,
          sessionId: item.sessionId,
          entityType: item.entityType,
          entityId: item.id,
          component,
        },
        academicYear,
      );
      const detailed =
        opened.openPath && component !== 'DIY' ? await loadOpenedResource(opened.openPath) : opened;
      const merged = {
        component: detailed.component ?? opened.component,
        videoId: detailed.videoId ?? opened.videoId,
        playbackUrl: detailed.playbackUrl ?? opened.playbackUrl,
        hlsUrl: detailed.hlsUrl ?? opened.hlsUrl,
        embedUrl: detailed.embedUrl ?? opened.embedUrl,
        ebookId: detailed.ebookId ?? opened.ebookId,
        ebookUrl: detailed.ebookUrl ?? opened.ebookUrl,
        diyEnabled: detailed.diyEnabled || opened.diyEnabled,
        diyLink: detailed.diyLink ?? opened.diyLink,
        projectId: detailed.projectId ?? opened.projectId,
        openPath: detailed.openPath ?? opened.openPath,
      };
      if (component === 'DIY') {
        presentResource(item.title, { ...merged, component: 'DIY', diyLink: merged.diyLink });
      } else {
        presentResource(item.title, merged);
      }
      void refreshCourse();
      void loadSchoolCourseLastAccessed(academicYear)
        .then((accessed) => {
          if (accessed?.hasLastAccess) setLastAccess(accessed);
        })
        .catch(() => {
          /* The opened item stays available if refreshing last access fails. */
        });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open this content.');
    } finally {
      setBusyKey(null);
    }
  };

  if (blocklyGrade != null) {
    return <AdminBlocklyPanel grade={blocklyGrade} onBack={() => setBlocklyGrade(null)} />;
  }

  return (
    <div>
      {error ? (
        <p className="mb-3 rounded-lg border border-[#F3C7C7] bg-[#FFF6F6] px-3 py-2 text-sm font-semibold text-[#9B2C2C]">
          {error}
        </p>
      ) : null}
      {loading ? <p className="mb-3 text-sm font-semibold text-[#64748B]">Loading course…</p> : null}

      {view === 'grade' ? (
        <>
        {lastAccess?.hasLastAccess &&
        !grades.some((grade) => lastAccessButtonForGrade(grade, lastAccess)) ? (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#F5A623] bg-[#FFF8EC] px-4 py-3">
            <p className="text-sm font-semibold text-[#955600]">
              {lastAccess.message || 'Continue from the last opened item.'}
            </p>
            <button
              type="button"
              disabled={busyKey === 'last-accessed'}
              onClick={() => void openLastAccessed(lastAccess)}
              className="rounded-lg bg-[#F5A623] px-3 py-1.5 text-xs font-black text-white disabled:opacity-60"
            >
              {lastAccess.ctaLabel || lastAccess.openLabel || 'Last accessed'}
            </button>
          </div>
        ) : null}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {grades.map((grade) => (
            <div
              key={grade.grade}
              role="button"
              tabIndex={0}
              onClick={() => void openGrade(grade)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  void openGrade(grade);
                }
              }}
              className="min-h-[112px] cursor-pointer rounded-lg border border-[#D7E6F0] bg-white p-5 text-left transition hover:-translate-y-0.5 hover:border-[#B9D0DE] hover:shadow-[0_12px_24px_-18px_rgba(19,32,106,0.45)]"
            >
              <p className="text-[10.5px] font-black uppercase tracking-[0.12em] text-[#F5A623]">
                Course
                {grade.lastAccessed || lastAccess?.grade === grade.grade ? <LastBadge /> : null}
              </p>
              <p className="mt-1 text-xl font-black text-[#1A4B7C]">{grade.title}</p>
              {grade.curriculumLoaded ? (
                <p className="mt-1.5 text-xs leading-snug text-[#475569]">{grade.summary}</p>
              ) : (
                <p className="mt-1.5 text-xs leading-snug text-[#475569]">
                  {grade.emptyTitle || 'Curriculum not loaded'}
                  <br />
                  {grade.emptySubtitle || 'Content pending'}
                </p>
              )}
              <div className="mt-3">
                <span className="text-xs font-black text-[#1A4B7C] underline decoration-[#1A4B7C] underline-offset-2 hover:text-[#0F3558]">
                  {grade.actionLabel} →
                </span>
              </div>
            </div>
          ))}
          {!loading && grades.length === 0 ? (
            <p className="text-sm text-[#475569]">No grades were returned for this school.</p>
          ) : null}
        </div>
        </>
      ) : null}

      {view === 'section' && selectedGrade != null ? (
        <section>
          <div className="mb-2 flex items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#1A4B7C]">{sectionTitle}</h2>
              <p className="mt-0.5 text-xs text-[#475569]">
                {sectionSubtitle || 'Progress is monitored separately for every assigned section.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setView('grade');
                void loadGrades();
              }}
              className="rounded-lg border border-[#D7E6F0] bg-white px-3 py-1.5 text-[11.5px] font-extrabold text-[#3D5A73]"
            >
              ← Change Grade
            </button>
          </div>
          {sections.length === 0 && !loading ? (
            <div className="rounded-lg border border-[#D7E6F0] bg-white px-6 py-8 text-center">
              <h3 className="font-bold text-[#1A4B7C]">No sections yet</h3>
              <p className="mt-1 text-sm text-[#475569]">Section not found for this grade.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {sections.map((section) => {
                const accessed =
                  lastAccess?.hasLastAccess && lastAccess.sectionId === section.sectionId
                    ? lastAccess
                    : section.lastAccessedItem;
                return (
                <div
                  key={section.sectionId}
                  className="rounded-lg border border-[#D7E6F0] bg-white p-[18px] text-left hover:border-[#F5A623]"
                >
                  <button type="button" onClick={() => void openSection(section)} className="w-full text-left">
                    <p className="text-[10.5px] font-black uppercase tracking-[0.12em] text-[#F5A623]">
                      Assigned section
                      {section.lastAccessed || accessed?.hasLastAccess ? <LastBadge /> : null}
                    </p>
                    <h3 className="mt-1 text-lg font-bold text-[#1A4B7C]">{section.title}</h3>
                    {section.enrolledLabel ? (
                      <p className="mb-3 mt-1 text-xs text-[#475569]">{section.enrolledLabel}</p>
                    ) : null}
                    <ProgressBlock progress={section.progress} label={section.courseProgressLabel} />
                  </button>
                  {accessed?.hasLastAccess ? (
                    <button
                      type="button"
                      disabled={busyKey === 'last-accessed'}
                      onClick={() => void openLastAccessed(accessed)}
                      className="mt-3 text-xs font-black text-[#955600] disabled:opacity-60"
                    >
                      {accessed.ctaLabel || accessed.openLabel || 'Last accessed'}
                    </button>
                  ) : null}
                </div>
                );
              })}
            </div>
          )}
        </section>
      ) : null}

      {view === 'course' && course ? (
        <section>
          <nav
            aria-label="Breadcrumb"
            className="mb-2 flex flex-wrap items-center gap-1.5 text-[13px] font-bold text-[#6B8299]"
          >
            {['Courses', `Grade ${course.grade}`, sectionLetter(selectedSection?.title || course.title) ? `Section ${sectionLetter(selectedSection?.title || course.title)}` : selectedSection?.title || course.title]
              .filter(Boolean)
              .map((label, index, items) => (
                <span key={`${label}-${index}`} className="inline-flex items-center gap-1.5">
                  {index > 0 ? <span className="text-[#9AAFC0]">›</span> : null}
                  {index === 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setView('grade');
                        void loadGrades();
                      }}
                      className="text-[#1A4B7C] hover:underline"
                    >
                      {label}
                    </button>
                  ) : index === items.length - 1 ? (
                    <span className="text-[#1A4B7C]">{label}</span>
                  ) : (
                    <button type="button" onClick={backFromCourse} className="text-[#1A4B7C] hover:underline">
                      {label}
                    </button>
                  )}
                </span>
              ))}
          </nav>
          <div className="z-10 mb-2 rounded-[9px] border-2 border-[#123C68] bg-[#1A4B7C] p-1.5 shadow-[0_10px_24px_-18px_rgba(26,75,124,0.85)] lg:sticky lg:top-[4.25rem]">
            <div className="mb-1 flex items-center justify-between gap-3 px-1">
              <h2 className="text-[15px] font-extrabold text-white">Course Overview</h2>
              <button
                type="button"
                onClick={backFromCourse}
                className="rounded-full border border-white/55 bg-white px-3 py-1 text-[11.5px] font-extrabold text-[#1A4B7C]"
              >
                ← Back
              </button>
            </div>
            <div className="flex flex-col gap-3 rounded-lg border border-white/30 bg-white/10 px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5">
                <div className="grid h-[34px] w-[34px] place-items-center rounded-lg bg-[#F5A623] text-xs font-black text-white">
                  {gradeSectionCode(course.grade, selectedSection?.title || course.title)}
                </div>
                <div>
                  <h3 className="text-[13px] font-bold text-white">
                    {gradeSectionHeading(course.grade, selectedSection?.title || course.title)}
                  </h3>
                  <span className="mt-0.5 block text-[10px] text-white">
                    {[selectedSection?.enrolledLabel, course.headerSummary].filter(Boolean).join(' · ') ||
                      course.title}
                  </span>
                </div>
              </div>
              <div className="w-full sm:w-[min(300px,38vw)]">
                <div className="mb-1 flex justify-between text-[9.5px] font-extrabold text-white">
                  <span>
                    Section Course Progress
                    {course.progress.sessionCount
                      ? ` · ${course.progress.sessionsCompleted} of ${course.progress.sessionCount} sessions completed`
                      : ''}
                  </span>
                  <b>{Math.max(0, Math.min(100, course.progress.progressPercent ?? 0))}%</b>
                </div>
                <div className="h-[5px] overflow-hidden rounded-full bg-white/30">
                  <div
                    className="h-full rounded-full bg-[#F5A623]"
                    style={{ width: `${Math.max(0, Math.min(100, course.progress.progressPercent ?? 0))}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mb-2 flex items-center justify-between gap-3 rounded-lg border border-[#9EC5E2] border-l-4 border-l-[#1A4B7C] bg-white px-3 py-2 text-[10.5px] text-[#1A4B7C] shadow-[0_8px_20px_-18px_rgba(19,32,106,0.65)]">
            <span>
              <b className="mb-0.5 block text-[10px] font-extrabold uppercase tracking-[0.06em]">
                Last Accessed Content
              </b>
              {lastAccess?.hasLastAccess &&
              lastAccess.grade === course.grade &&
              (lastAccess.sectionId == null || lastAccess.sectionId === course.sectionId) ? (
                <span>
                  {lastAccessTrail(lastAccess, course) ||
                    lastAccess.message ||
                    'Continue from the last opened item.'}
                </span>
              ) : (
                course.emptyMessage || 'No content opened yet for this grade and section.'
              )}
            </span>
            {lastAccess?.hasLastAccess &&
            lastAccess.grade === course.grade &&
            (lastAccess.sectionId == null || lastAccess.sectionId === course.sectionId) ? (
              <button
                type="button"
                disabled={busyKey === 'last-accessed'}
                onClick={() => void openLastAccessed(lastAccess)}
                className="shrink-0 rounded-full border border-[#1A4B7C] bg-[#1A4B7C] px-3 py-1.5 text-[9.5px] font-extrabold text-white disabled:opacity-60"
              >
                {lastAccess.ctaLabel ||
                  lastAccess.openLabel ||
                  (lastAccess.component === 'EBOOK'
                    ? 'Open E-book'
                    : lastAccess.component === 'DIY'
                      ? 'Open DIY'
                      : 'Open Video')}
              </button>
            ) : null}
          </div>

          {course.chapters.length === 0 ? (
            <article className="rounded-lg border border-[#D7E6F0] bg-white px-8 py-8 text-center">
              <h3 className="text-lg font-bold text-[#1A4B7C]">Grade {course.grade} Curriculum</h3>
              <p className="mt-1 text-sm text-[#475569]">
                {course.noChaptersMessage || 'Chapter and session data has not been provided in Book1.xlsx.'}
              </p>
            </article>
          ) : (
            <div className="grid gap-3">
              {(() => {
                let globalSession = 0;
                return course.chapters.map((chapter, chapterIndex) => {
                  const stats = chapterStats(chapter);
                  const chapterKey = chapter.id || `${chapter.title}-${chapterIndex}`;
                  const isCollapsed = Boolean(collapsed[chapterKey]);
                  const number = chapter.numberLabel || String(chapterIndex + 1).padStart(2, '0');
                  return (
                    <article key={chapterKey} className="scroll-mt-36">
                      <div className="flex items-center gap-2 px-0.5 py-1 text-[#1A4B7C]">
                        <span className="grid h-6 w-6 place-items-center rounded-md bg-[#DCECF7] text-[10px] font-black">
                          {number.replace(/\D/g, '').padStart(2, '0').slice(-2) || String(chapterIndex + 1).padStart(2, '0')}
                        </span>
                        <span className="text-left text-[11.5px] font-extrabold">
                          {chapter.title.startsWith('Chapter') ? chapter.title : `Chapter ${chapterIndex + 1}: ${chapter.title}`}
                          {chapter.lastAccessedLabel ? <LastBadge /> : null}
                        </span>
                        <span className="ml-auto hidden text-[9.5px] text-[#6B8299] sm:inline">
                          {stats.sessions} Session{stats.sessions === 1 ? '' : 's'}
                          <span className="ml-1 font-bold">
                            {stats.topics} Topic{stats.topics === 1 ? '' : 's'} · {stats.activities}{' '}
                            {stats.activities === 1 ? 'Activity' : 'Activities'} · {stats.projects} Project
                            {stats.projects === 1 ? '' : 's'}
                          </span>
                        </span>
                        <button
                          type="button"
                          aria-expanded={!isCollapsed}
                          onClick={() =>
                            setCollapsed((current) => ({ ...current, [chapterKey]: !current[chapterKey] }))
                          }
                          className={cn(
                            'rounded-md border border-[#B9D4E7] px-2 py-1 text-[9px] font-extrabold',
                            isCollapsed ? 'bg-[#1A4B7C] text-white' : 'bg-white text-[#1A4B7C]',
                          )}
                        >
                          {isCollapsed ? 'Expand' : 'Minimize'}
                        </button>
                      </div>
                      {chapter.sessions.map((session, sessionIndex) => {
                        const sessionNumber = ++globalSession;
                        const viewed = sessionViewed(session);
                        const isLastSession = sessionIndex === chapter.sessions.length - 1;
                        return (
                          <article
                            key={`${chapterKey}-${session.id ?? session.title}-${sessionNumber}`}
                            className={cn(
                              isCollapsed && 'hidden',
                              'mt-1.5 rounded-lg border border-[#BDD8EB] border-l-4 bg-white p-3 shadow-[0_8px_20px_-18px_rgba(19,32,106,0.65)]',
                              viewed.done ? 'border-l-[#0B9F76] bg-[#FBFFFD]' : 'border-l-[#F5A623]',
                            )}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <div className="inline-flex rounded-full bg-[#1A4B7C] px-2 py-0.5 text-[9px] font-black uppercase tracking-[0.1em] text-white">
                                  {session.badgeLabel || `Session ${sessionNumber}`}
                                </div>
                                <h4 className="mt-1 text-[15px] font-bold text-[#1A4B7C]">{session.title}</h4>
                              </div>
                              <div className="flex shrink-0 items-center gap-1.5">
                                <span className="rounded-lg bg-[#EEF8FD] px-2 py-1 text-[10px] font-extrabold text-[#286CA5]">
                                  {session.sessionTypeLabel ||
                                    (session.items.some((item) => item.entityType === 'project')
                                      ? 'Project Session'
                                      : 'Learning Session')}
                                </span>
                                <span
                                  className={cn(
                                    'rounded-lg px-2 py-1 text-[10px] font-extrabold',
                                    viewed.done ? 'bg-[#E7F8F1] text-[#08765A]' : 'bg-[#EEF2F6] text-[#64748B]',
                                  )}
                                >
                                  {viewed.badge}
                                </span>
                              </div>
                            </div>
                            <div className="mt-2.5 grid gap-2">
                              {session.items.map((item) => {
                                const mark = itemMark(item);
                                const isProject = item.entityType === 'project' || /^p/i.test(mark);
                                return (
                                  <div
                                    key={item.id || `${item.label}-${item.title}`}
                                    className="flex flex-col items-start justify-between gap-2 rounded-lg border border-[#EDF3F7] bg-[#F7FAFC] px-2.5 py-2 sm:flex-row sm:items-center"
                                  >
                                    <div className="flex min-w-0 items-center gap-2">
                                      <span
                                        className={cn(
                                          'grid h-[30px] w-[30px] shrink-0 place-items-center rounded-md text-[11px] font-black',
                                          isProject
                                            ? 'bg-[#FFF4DF] text-[#A45D00]'
                                            : 'border border-[#D7E6F0] bg-white text-[#1A4B7C]',
                                        )}
                                      >
                                        {mark}
                                      </span>
                                      <div className="min-w-0">
                                        <b className="block text-xs text-[#1A4B7C]">{item.title}</b>
                                        <small className="text-[10px] text-[#475569]">
                                          {item.label || item.subtitle || (isProject ? 'Project' : 'Topic')}
                                        </small>
                                      </div>
                                    </div>
                                    <div
                                      className={cn(
                                        'ml-auto grid shrink-0 justify-end gap-1.5',
                                        item.diy?.available
                                          ? 'grid-cols-[7.75rem_8.5rem_6.5rem]'
                                          : 'grid-cols-[7.75rem_8.5rem]',
                                      )}
                                    >
                                      <div>
                                        {item.video?.available ? (
                                          <ResourceButton
                                            label="Video"
                                            viewed={item.video.viewedLabel}
                                            busy={busyKey === `${item.id}:VIDEO`}
                                            onClick={() => void openItem(item, 'VIDEO')}
                                          />
                                        ) : null}
                                      </div>
                                      <div>
                                        {item.ebook?.available ? (
                                          <ResourceButton
                                            label="E-book"
                                            viewed={item.ebook.viewedLabel}
                                            busy={busyKey === `${item.id}:EBOOK`}
                                            onClick={() => void openItem(item, 'EBOOK')}
                                          />
                                        ) : null}
                                      </div>
                                      {item.diy?.available ? (
                                        <ResourceButton
                                          label="DIY"
                                          viewed={item.diy.viewedLabel}
                                          diy
                                          busy={busyKey === `${item.id}:DIY`}
                                          onClick={() => void openItem(item, 'DIY')}
                                        />
                                      ) : null}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                            {isLastSession ? <AssessmentRow assessment={chapter.assessment} /> : null}
                          </article>
                        );
                      })}
                    </article>
                  );
                });
              })()}
            </div>
          )}
        </section>
      ) : null}

      {viewer ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1B2B]/50 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-auto rounded-xl bg-white p-4 shadow-xl">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 className="text-base font-bold text-[#1A4B7C]">{viewer.title}</h3>
              <button
                type="button"
                onClick={() => setViewer(null)}
                className="rounded-lg border border-[#D7E6F0] px-3 py-1 text-xs font-bold text-[#1A4B7C]"
              >
                Close
              </button>
            </div>
            {viewer.kind === 'video' && viewer.embedUrl ? (
              <iframe title={viewer.title} src={viewer.embedUrl} className="h-[420px] w-full rounded-lg" />
            ) : null}
            {viewer.kind === 'video' && !viewer.embedUrl && viewer.playbackUrl ? (
              <video src={viewer.playbackUrl} controls className="w-full rounded-lg" />
            ) : null}
            {viewer.kind === 'ebook' && viewer.ebookUrl ? (
              <iframe title={viewer.title} src={viewer.ebookUrl} className="h-[70vh] w-full rounded-lg" />
            ) : null}
            {viewer.note ? <p className="text-sm text-[#475569]">{viewer.note}</p> : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function AssessmentRow({ assessment }: { assessment: CourseChapterAssessment | null }) {
  return (
    <div className="mt-3 rounded-lg border border-dashed border-[#3F3B96]/40 bg-[#F3F2FB] px-3 py-2.5">
      <p className="text-[9px] font-extrabold uppercase tracking-[0.14em] text-[#3F3B96]">
        End of chapter
      </p>
      <p className="mt-0.5 text-sm font-bold text-[#1A4B7C]">{assessment?.title || 'Assessment'}</p>
    </div>
  );
}

function ResourceButton({
  label,
  viewed,
  busy,
  onClick,
  diy = false,
}: {
  label: string;
  viewed: string | null;
  busy: boolean;
  onClick: () => void;
  diy?: boolean;
}) {
  const seen = isViewedLabel(viewed);
  return (
    <button
      type="button"
      disabled={busy}
      title={seen ? 'Viewed' : 'Not yet viewed'}
      onClick={onClick}
      className={cn(
        'inline-flex w-full items-center justify-center gap-1 whitespace-nowrap rounded-lg border bg-white px-2 py-1.5 text-[10px] font-extrabold text-[#1A4B7C] hover:border-[#1A4B7C] hover:bg-[#EEF8FD] disabled:opacity-60',
        diy ? 'border-[#F5A623] bg-[#FFF7E8] text-[#A45D00] hover:border-[#A45D00]' : 'border-[#D7E6F0]',
      )}
    >
      {label}
      <span
        className={cn(
          'rounded-full px-1.5 py-0.5 text-[9px] font-extrabold',
          seen ? 'bg-[#E7F8F1] text-[#08765A]' : 'bg-[#EEF2F6] text-[#64748B]',
        )}
      >
        {seen ? '✓ Viewed' : viewed || 'Not Viewed'}
      </span>
    </button>
  );
}
