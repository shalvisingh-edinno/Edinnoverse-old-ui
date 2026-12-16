'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Play, Wrench } from 'lucide-react';
import { AdminBlocklyPanel } from '@/components/school-admin/AdminBlocklyPanel';
import { SchoolCoursesLive } from '@/components/school-admin/SchoolCoursesLive';
import { SaButton, SaModal, SaSelect } from '@/components/school-admin/SaUi';
import { readPreviewSession } from '@/lib/school-admin-auth';
import {
  COURSE_GRADES,
  FALLBACK_SECTIONS,
  SECTION_PROGRESS,
  STUDENT_DOMAINS,
  chaptersForGrade,
  domainProjects,
  findSessionNumber,
  gradeCurriculumLabel,
  type CourseChapter,
  type CourseContentType,
  type CourseSectionSummary,
} from '@/lib/school-admin-course-curriculum';
import { schoolGradesApi } from '@/lib/school-admin-grades-api';
import { SA_ACADEMIC_YEARS } from '@/lib/school-admin-mock';
import { useSchoolAdminStore } from '@/lib/school-admin-store';
import { cn } from '@/lib/utils';

const LAST_ACCESS_KEY = 'edinnoverseTeacherLastAccess';
const VIEWED_KEY = 'edinnoverseTeacherViewedContent';

type CourseMode = 'school' | 'student';
type SchoolView = 'grade' | 'section' | 'course';
type StudentStage = 'grade' | 'domain' | 'preview';

type LastAccess = {
  grade?: number;
  section?: string | null;
  chapterIndex?: number | null;
  chapterTitle?: string | null;
  contentTitle?: string | null;
  type?: string | null;
  sequence?: number | null;
  sessionTitle?: string | null;
  sessionNumber?: number | null;
  kind?: string | null;
};

type ViewerState = {
  type: string;
  title: string;
  text: string;
};

type ContentAction = {
  type: CourseContentType;
  name: string;
  chapterIndex: number;
  sequence: number;
  chapterTitle: string;
  sessionTitle: string;
  kind: string;
  sessionNumber: number;
  diy?: boolean;
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function contentKey(
  grade: number,
  section: string,
  chapterIndex: number,
  sequence: number,
  type: string,
) {
  return `${grade}-${section}-${chapterIndex}-${sequence}-${type}`;
}

function sampleViewed(grade: number, chapterIndex: number, sequence: number, type: string) {
  return (
    grade === 6 &&
    chapterIndex === 0 &&
    ((sequence === 0 && (type === 'Video' || type === 'E-book')) ||
      (sequence === 1 && type === 'Video'))
  );
}

function viewerCopy(type: string, title: string) {
  if (type === 'DIY') {
    return 'The DIY workspace will open the hands-on project or simulation for this project.';
  }
  return `The ${type.toLowerCase()} for “${title}” will open here when the final learning content is connected.`;
}

function viewerIcon(type: string) {
  if (type === 'E-book') return BookOpen;
  if (type === 'DIY') return Wrench;
  return Play;
}

function CourseBreadcrumbs({
  items,
  prominent = false,
  tone = 'default',
}: {
  items: Array<{ label: string; onClick?: () => void }>;
  prominent?: boolean;
  tone?: 'default' | 'inverse' | 'plain';
}) {
  const inverse = tone === 'inverse';
  return (
    <nav
      aria-label="Breadcrumb"
      className={cn(
        'flex flex-wrap items-center gap-1.5',
        prominent
          ? 'mb-3 min-h-[34px] text-2xl font-black text-[#1A4B7C]'
          : inverse
            ? 'text-[12px] font-bold text-white/80'
            : tone === 'plain'
              ? 'mb-2 text-[13px] font-bold text-[#6B8299]'
              : 'mb-3 rounded-lg border border-[#D7E6F0] bg-white px-3 py-2 text-[13px] font-bold text-[#6B8299]',
      )}
    >
      {items.map((item, index) => {
        const current = index === items.length - 1;
        return (
          <span key={`${item.label}-${index}`} className="inline-flex items-center gap-1.5">
            {index > 0 ? (
              <span className={inverse ? 'text-white/50' : 'text-[#9AAFC0]'} aria-hidden>
                ›
              </span>
            ) : null}
            {current || !item.onClick ? (
              <span
                aria-current={current ? 'page' : undefined}
                className={cn(
                  current && (inverse ? 'text-white' : prominent ? 'text-[#1A4B7C]' : 'text-[#1A4B7C]'),
                )}
              >
                {item.label}
              </span>
            ) : (
              <button
                type="button"
                onClick={item.onClick}
                className={cn('hover:underline', inverse ? 'text-white' : 'text-[#1A4B7C]')}
              >
                {item.label}
              </button>
            )}
          </span>
        );
      })}
    </nav>
  );
}

function chapterStats(chapter: CourseChapter) {
  const topics = chapter.sessions.reduce(
    (total, session) => total + (session.resources ?? []).filter((item) => item.type.startsWith('Topic')).length,
    0,
  );
  const activities = chapter.sessions.reduce(
    (total, session) =>
      total + (session.resources ?? []).filter((item) => item.type.startsWith('Activity')).length,
    0,
  );
  const projects = chapter.sessions.reduce(
    (total, session) => total + (session.projects?.length ?? 0),
    0,
  );
  return { topics, activities, projects };
}

export function CoursesModule() {
  const academicYear = useSchoolAdminStore((s) => s.academicYear);
  const schoolSections = useSchoolAdminStore((s) => s.sections);
  const [yearLabel, setYearLabel] = useState(academicYear);
  const [yearOptions, setYearOptions] = useState(() =>
    SA_ACADEMIC_YEARS.map((year) => ({ value: year, label: year })),
  );
  const [liveCourses, setLiveCourses] = useState(false);

  const [mode, setMode] = useState<CourseMode>('school');
  const [view, setView] = useState<SchoolView>('grade');
  const [selectedGrade, setSelectedGrade] = useState<number | null>(null);
  const [selectedSection, setSelectedSection] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<Record<number, boolean>>({});
  const [lastAccess, setLastAccess] = useState<LastAccess | null>(null);
  const [viewedContent, setViewedContent] = useState<Record<string, boolean>>({});
  const [storageReady, setStorageReady] = useState(false);
  const [viewer, setViewer] = useState<ViewerState | null>(null);
  const [blocklyOpen, setBlocklyOpen] = useState(false);
  const [scrollChapter, setScrollChapter] = useState<number | null>(null);

  const [studentStage, setStudentStage] = useState<StudentStage>('grade');
  const [studentGrade, setStudentGrade] = useState<number | null>(null);
  const [studentDomain, setStudentDomain] = useState<string | null>(null);

  const chapterRefs = useRef<Record<number, HTMLElement | null>>({});

  useEffect(() => {
    setLastAccess(readStorage<LastAccess | null>(LAST_ACCESS_KEY, null));
    setViewedContent(readStorage<Record<string, boolean>>(VIEWED_KEY, {}));
    const initialYear = readPreviewSession()?.academicYear ?? academicYear;
    setYearLabel(initialYear);
    const token = Boolean(window.localStorage.getItem('access_token'));
    setLiveCourses(token);
    setStorageReady(true);
    if (!token) return;
    let cancelled = false;
    schoolGradesApi
      .academicYears()
      .then((result) => {
        if (cancelled) return;
        const next = result.years.filter((year) => year.value);
        if (next.length) setYearOptions(next);
        const options = next.length ? next : SA_ACADEMIC_YEARS.map((year) => ({ value: year, label: year }));
        const preferred = options.find((year) => year.value === result.current)?.value || options[0]?.value;
        if (!preferred) return;
        setYearLabel((current) =>
          options.some((year) => year.value === current || year.label === current) ? current : preferred,
        );
      })
      .catch(() => {
        /* Keep the local year list when the academic-years call is unavailable. */
      });
    return () => {
      cancelled = true;
    };
  }, [academicYear]);

  useEffect(() => {
    if (!storageReady) return;
    window.localStorage.setItem(LAST_ACCESS_KEY, JSON.stringify(lastAccess));
  }, [storageReady, lastAccess]);

  useEffect(() => {
    if (!storageReady) return;
    window.localStorage.setItem(VIEWED_KEY, JSON.stringify(viewedContent));
  }, [storageReady, viewedContent]);

  useEffect(() => {
    if (view !== 'course' || scrollChapter == null) return;
    const node = chapterRefs.current[scrollChapter];
    if (!node) return;
    node.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setScrollChapter(null);
  }, [view, scrollChapter, selectedGrade, selectedSection]);

  const sectionsFor = (grade: number): CourseSectionSummary[] => {
    const live = schoolSections.filter((section) => section.grade === grade && !section.archived);
    if (live.length > 0) {
      return live.map((section) => ({
        name: section.section,
        students: section.enrolled,
        progress: SECTION_PROGRESS[`${grade}${section.section.toUpperCase()}`] ?? 0,
      }));
    }
    return FALLBACK_SECTIONS[grade] ?? [];
  };

  const activeSections = selectedGrade == null ? [] : sectionsFor(selectedGrade);
  const activeSection = activeSections.find((section) => section.name === selectedSection) ?? null;
  const chapters = selectedGrade == null ? null : chaptersForGrade(selectedGrade);

  const isViewed = (grade: number, section: string, chapterIndex: number, sequence: number, type: string) => {
    const key = contentKey(grade, section, chapterIndex, sequence, type);
    if (Object.prototype.hasOwnProperty.call(viewedContent, key)) return Boolean(viewedContent[key]);
    return sampleViewed(grade, chapterIndex, sequence, type);
  };

  const saveLastAccess = (update: LastAccess) => {
    setLastAccess((current) => ({ ...(current ?? {}), ...update }));
  };

  const openSection = (grade: number, section: string) => {
    setSelectedGrade(grade);
    setSelectedSection(section);
    setView('course');
    setCollapsed({});
    setLastAccess((current) => {
      if (current?.grade === grade && current?.section === section) return current;
      return {
        grade,
        section,
        chapterIndex: null,
        chapterTitle: null,
        contentTitle: null,
        type: null,
      };
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const selectGrade = (grade: number) => {
    const sections = sectionsFor(grade);
    setSelectedGrade(grade);
    if (sections.length <= 1) {
      openSection(grade, sections[0]?.name ?? '');
      return;
    }
    setView('section');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const backToGrades = () => {
    setView('grade');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const backToSections = () => {
    if (!selectedGrade || sectionsFor(selectedGrade).length <= 1) {
      backToGrades();
      return;
    }
    setView('section');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openViewer = (type: string, title: string, text = viewerCopy(type, title)) => {
    setViewer({ type, title, text });
  };

  const accessContent = (action: ContentAction) => {
    if (selectedGrade == null || !selectedSection) return;
    const key = contentKey(
      selectedGrade,
      selectedSection,
      action.chapterIndex,
      action.sequence,
      action.type,
    );
    setViewedContent((current) => ({ ...current, [key]: true }));
    saveLastAccess({
      grade: selectedGrade,
      section: selectedSection,
      chapterIndex: action.chapterIndex,
      chapterTitle: `Chapter ${action.chapterIndex + 1}: ${action.chapterTitle}`,
      contentTitle: action.name,
      type: action.type,
      sequence: action.sequence,
      sessionTitle: action.sessionTitle,
      sessionNumber: action.sessionNumber,
      kind: action.kind,
    });
    if (action.type === 'DIY' && action.kind.startsWith('Activity')) {
      setBlocklyOpen(true);
      return;
    }
    openViewer(
      action.type,
      action.name,
      `You have opened this ${action.type.toLowerCase()}. It is now marked as Viewed for your Grade ${selectedGrade}, Section ${selectedSection} teaching context.`,
    );
  };

  const reopenLast = () => {
    if (!lastAccess?.contentTitle || !lastAccess.type) return;
    if (lastAccess.type === 'DIY' && lastAccess.kind?.startsWith('Activity') && selectedGrade != null) {
      setBlocklyOpen(true);
      return;
    }
    openViewer(
      lastAccess.type,
      lastAccess.contentTitle,
      `Reopening your last accessed ${lastAccess.type.toLowerCase()} from ${lastAccess.chapterTitle}.`,
    );
  };

  const focusChapter = (index: number) => {
    if (selectedGrade == null || !selectedSection || !chapters) return;
    const same =
      lastAccess?.grade === selectedGrade &&
      lastAccess?.section === selectedSection &&
      lastAccess?.chapterIndex === index;
    saveLastAccess({
      grade: selectedGrade,
      section: selectedSection,
      chapterIndex: index,
      chapterTitle: `Chapter ${index + 1}: ${chapters[index].title}`,
      ...(same ? {} : { contentTitle: null, type: null }),
    });
    setScrollChapter(index);
  };

  const sessionProgress = useMemo(() => {
    if (!chapters || selectedGrade == null || !selectedSection) {
      return { completed: 0, total: 0 };
    }
    let completed = 0;
    let total = 0;
    chapters.forEach((chapter, chapterIndex) => {
      let sequence = 0;
      chapter.sessions.forEach((session) => {
        total += 1;
        const actions: Array<{ sequence: number; type: CourseContentType }> = [];
        (session.resources ?? []).forEach((item) => {
          const current = sequence;
          sequence += 1;
          actions.push({ sequence: current, type: 'Video' }, { sequence: current, type: 'E-book' });
          if (item.type.startsWith('Activity')) {
            actions.push({ sequence: current, type: 'DIY' });
          }
        });
        (session.projects ?? []).forEach(() => {
          const current = sequence;
          sequence += 1;
          actions.push(
            { sequence: current, type: 'Video' },
            { sequence: current, type: 'E-book' },
            { sequence: current, type: 'DIY' },
          );
        });
        const viewed = actions.filter((action) =>
          isViewed(selectedGrade, selectedSection, chapterIndex, action.sequence, action.type),
        ).length;
        if (actions.length > 0 && viewed === actions.length) completed += 1;
      });
    });
    return { completed, total };
    // viewedContent is the only changing input isViewed closes over.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapters, selectedGrade, selectedSection, viewedContent]);

  const lastMatches =
    lastAccess?.grade === selectedGrade &&
    lastAccess?.section === selectedSection &&
    Boolean(lastAccess?.contentTitle);

  const lastKind = (lastAccess?.kind || 'Content').replace(/\s*\d+$/, '');
  const lastSessionNumber =
    lastAccess?.sessionNumber ||
    (lastAccess?.chapterIndex != null && lastAccess.sessionTitle
      ? findSessionNumber(lastAccess.chapterIndex, lastAccess.sessionTitle)
      : null);
  const lastChapterName =
    (lastAccess?.chapterIndex != null ? chaptersForGrade(6)?.[lastAccess.chapterIndex]?.title : null) ||
    lastAccess?.chapterTitle ||
    'Chapter';

  const switchMode = (next: CourseMode) => setMode(next);

  if (blocklyOpen && selectedGrade != null) {
    return <AdminBlocklyPanel grade={selectedGrade} onBack={() => setBlocklyOpen(false)} />;
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-[9px] border border-[#BFD8E9] bg-white p-[3px]" role="tablist" aria-label="Course view mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'school'}
            onClick={() => switchMode('school')}
            className={cn(
              'rounded-[7px] px-3.5 py-1.5 text-[11px] font-extrabold',
              mode === 'school' ? 'bg-[#1A4B7C] text-white' : 'text-[#64748B]',
            )}
          >
            School View
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'student'}
            onClick={() => switchMode('student')}
            className={cn(
              'rounded-[7px] px-3.5 py-1.5 text-[11px] font-extrabold',
              mode === 'student' ? 'bg-[#1A4B7C] text-white' : 'text-[#64748B]',
            )}
          >
            Student View
          </button>
        </div>
        <SaSelect
          label="Academic year"
          compact
          value={yearOptions.some((year) => year.value === yearLabel) ? yearLabel : yearOptions[0]?.value ?? yearLabel}
          onChange={setYearLabel}
          options={yearOptions}
        />
      </div>

      {mode === 'school' && liveCourses ? (
        <SchoolCoursesLive key={yearLabel} academicYear={yearLabel} />
      ) : null}
      {mode === 'school' && !liveCourses ? (
        <div>
          {view === 'course' ? null : (
            <CourseBreadcrumbs
              prominent={view === 'grade'}
              items={
                view === 'grade'
                  ? [{ label: 'Courses' }]
                  : [
                      { label: 'Courses', onClick: backToGrades },
                      { label: `Grade ${selectedGrade}` },
                    ]
              }
            />
          )}

          {view === 'grade' ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {COURSE_GRADES.map((grade) => {
                const recent = storageReady && lastAccess?.grade === grade;
                const loaded = grade === 6;
                return (
                  <button
                    key={grade}
                    type="button"
                    onClick={() => selectGrade(grade)}
                    className="min-h-[112px] rounded-lg border border-[#D7E6F0] bg-white p-5 text-left transition hover:-translate-y-0.5 hover:border-[#B9D0DE] hover:shadow-[0_12px_24px_-18px_rgba(19,32,106,0.45)]"
                  >
                    <p className="text-[10.5px] font-black uppercase tracking-[0.12em] text-[#F5A623]">
                      Course
                      {recent ? (
                        <span className="ml-1.5 rounded-full bg-[#FFF0D1] px-1.5 py-0.5 align-middle text-[9px] font-black tracking-normal text-[#955600]">
                          LAST ACCESSED
                        </span>
                      ) : null}
                    </p>
                    <p className="mt-1 text-xl font-black text-[#1A4B7C]">Grade {grade}</p>
                    <p className="mt-1.5 text-xs leading-snug text-[#475569]">
                      {gradeCurriculumLabel(grade)}
                      {loaded ? null : (
                        <>
                          <br />
                          Content pending
                        </>
                      )}
                    </p>
                    <span className="mt-2.5 inline-flex text-xs font-black text-[#1A4B7C] underline decoration-[#1A4B7C] underline-offset-2">
                      {loaded ? 'View course →' : 'View status →'}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : null}

          {view === 'section' && selectedGrade != null ? (
            <section>
              <div className="mb-2 flex items-end justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#1A4B7C]">Grade {selectedGrade} — Select a Section</h2>
                  <p className="mt-0.5 text-xs text-[#475569]">
                    Progress is monitored separately for every assigned section.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={backToGrades}
                  className="rounded-lg border border-[#D7E6F0] bg-white px-3 py-1.5 text-[11.5px] font-extrabold text-[#3D5A73]"
                >
                  ← Change Grade
                </button>
              </div>
              {activeSections.length === 0 ? (
                <div className="rounded-lg border border-[#D7E6F0] bg-white px-6 py-8 text-center">
                  <h3 className="font-bold text-[#1A4B7C]">No sections yet</h3>
                  <p className="mt-1 text-sm text-[#475569]">
                    Add a section for Grade {selectedGrade} in Grade Management to open its course.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {activeSections.map((section) => {
                    const recent =
                      storageReady &&
                      lastAccess?.grade === selectedGrade &&
                      lastAccess?.section === section.name;
                    return (
                      <button
                        key={section.name}
                        type="button"
                        onClick={() => openSection(selectedGrade, section.name)}
                        className="rounded-lg border border-[#D7E6F0] bg-white p-[18px] text-left hover:border-[#F5A623] hover:shadow-[0_12px_24px_-18px_rgba(19,32,106,0.45)]"
                      >
                        <p className="text-[10.5px] font-black uppercase tracking-[0.12em] text-[#F5A623]">
                          Assigned section
                          {recent ? (
                            <span className="ml-1.5 rounded-full bg-[#FFF0D1] px-1.5 py-0.5 align-middle text-[9px] font-black tracking-normal text-[#955600]">
                              LAST ACCESSED
                            </span>
                          ) : null}
                        </p>
                        <h3 className="mt-1 text-lg font-bold text-[#1A4B7C]">
                          Grade {selectedGrade}
                          {section.name}
                        </h3>
                        <p className="mb-3 mt-1 text-xs text-[#475569]">{section.students} enrolled students</p>
                        <div className="flex justify-between text-[11px] font-bold text-[#64748B]">
                          <span>Course progress</span>
                          <b>{section.progress}%</b>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#E8EEF5]">
                          <div
                            className="h-full rounded-full bg-[#F5A623]"
                            style={{ width: `${section.progress}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          ) : null}

          {view === 'course' && selectedGrade != null && selectedSection != null ? (
            <section>
              <CourseBreadcrumbs
                tone="plain"
                items={[
                  { label: 'Courses', onClick: backToGrades },
                  { label: `Grade ${selectedGrade}`, onClick: backToSections },
                  { label: `Section ${selectedSection}` },
                ]}
              />
              <div className="z-10 mb-2 rounded-[9px] border-2 border-[#123C68] bg-[#1A4B7C] p-1.5 shadow-[0_10px_24px_-18px_rgba(26,75,124,0.85)] lg:sticky lg:top-[4.25rem]">
                <div className="mb-1 flex items-center justify-between gap-3 px-1">
                  <h2 className="text-[15px] font-extrabold text-white">Course Overview</h2>
                  <button
                    type="button"
                    onClick={backToSections}
                    className="rounded-full border border-white/55 bg-white px-3 py-1 text-[11.5px] font-extrabold text-[#1A4B7C]"
                  >
                    ← Back
                  </button>
                </div>
                <div className="flex flex-col gap-3 rounded-lg border border-white/30 bg-white/10 px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="grid h-[34px] w-[34px] place-items-center rounded-lg bg-[#F5A623] text-xs font-black text-white">
                      {selectedGrade}
                      {selectedSection}
                    </div>
                    <div>
                      <h3 className="text-[13px] font-bold text-white">
                        Grade {selectedGrade} › Section {selectedSection}
                      </h3>
                      <span className="mt-0.5 block text-[10px] text-white">
                        {activeSection?.students ?? 0} students · {gradeCurriculumLabel(selectedGrade)}
                      </span>
                    </div>
                  </div>
                  <div className="w-full sm:w-[min(300px,38vw)]">
                    <div className="mb-1 flex justify-between text-[9.5px] font-extrabold text-white">
                      <span>
                        Section Course Progress · {sessionProgress.completed} of {sessionProgress.total} sessions
                        completed
                      </span>
                      <b>{activeSection?.progress ?? 0}%</b>
                    </div>
                    <div className="h-[5px] overflow-hidden rounded-full bg-white/30">
                      <div
                        className="h-full rounded-full bg-[#F5A623]"
                        style={{ width: `${activeSection?.progress ?? 0}%` }}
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
                  {lastMatches && lastAccess ? (
                    <span>
                      Chapter {(lastAccess.chapterIndex ?? 0) + 1}: <strong>{lastChapterName}</strong>
                      {'  ›  '}
                      Session {lastSessionNumber ?? '—'}
                      {'  ›  '}
                      {lastKind}: <strong>{lastAccess.contentTitle}</strong>
                    </span>
                  ) : (
                    <span>No content opened yet for this grade and section.</span>
                  )}
                </span>
                {lastMatches ? (
                  <button
                    type="button"
                    onClick={reopenLast}
                    className="shrink-0 rounded-md border border-[#1A4B7C] bg-[#1A4B7C] px-2.5 py-1.5 text-[9.5px] font-extrabold text-white"
                  >
                    {lastAccess?.type === 'E-book'
                      ? 'Open E-book'
                      : lastAccess?.type === 'DIY'
                        ? 'Open DIY'
                        : 'Open Video'}
                  </button>
                ) : null}
              </div>

              {!chapters ? (
                <article className="rounded-lg border border-[#D7E6F0] bg-white px-8 py-8 text-center">
                  <h3 className="text-lg font-bold text-[#1A4B7C]">Grade {selectedGrade} Curriculum</h3>
                  <p className="mt-1 text-sm text-[#475569]">
                    Chapter and session data has not been provided in Book1.xlsx.
                  </p>
                </article>
              ) : (
                <div className="grid gap-3">
                  {(() => {
                    let globalSession = 0;
                    return chapters.map((chapter, chapterIndex) => {
                      let sequence = 0;
                      const stats = chapterStats(chapter);
                      const isLast =
                        lastAccess?.grade === selectedGrade &&
                        lastAccess?.section === selectedSection &&
                        lastAccess?.chapterIndex === chapterIndex;
                      const isCollapsed = Boolean(collapsed[chapterIndex]);
                      return (
                        <article
                          key={chapter.title}
                          ref={(node) => {
                            chapterRefs.current[chapterIndex] = node;
                          }}
                          className="scroll-mt-36"
                        >
                          <div className="flex items-center gap-2 px-0.5 py-1 text-[#1A4B7C]">
                            <span className="grid h-6 w-6 place-items-center rounded-md bg-[#DCECF7] text-[10px] font-black">
                              {String(chapterIndex + 1).padStart(2, '0')}
                            </span>
                            <button
                              type="button"
                              onClick={() => focusChapter(chapterIndex)}
                              className="text-left text-[11.5px] font-extrabold hover:underline"
                            >
                              Chapter {chapterIndex + 1}: {chapter.title}
                              {isLast ? (
                                <span className="ml-1.5 rounded-full bg-[#FFF0D1] px-1.5 py-0.5 align-middle text-[9px] font-black text-[#955600]">
                                  LAST ACCESSED
                                </span>
                              ) : null}
                            </button>
                            <span className="ml-auto hidden text-[9.5px] text-[#6B8299] sm:inline">
                              {chapter.sessions.length} Sessions
                              <span className="ml-1 font-bold">
                                {stats.topics} Topics · {stats.activities} Activities · {stats.projects} Project
                                {stats.projects === 1 ? '' : 's'}
                              </span>
                            </span>
                            <button
                              type="button"
                              aria-expanded={!isCollapsed}
                              onClick={() =>
                                setCollapsed((current) => ({
                                  ...current,
                                  [chapterIndex]: !current[chapterIndex],
                                }))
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
                                const isLastSession = sessionIndex === chapter.sessions.length - 1;
                                const resources = session.resources ?? [];
                                const projects = session.projects ?? [];
                                const resourceActions = resources.map((item) => {
                                  const current = sequence;
                                  sequence += 1;
                                  return { item, sequence: current };
                                });
                                const projectActions = projects.map((project, index) => {
                                  const current = sequence;
                                  sequence += 1;
                                  return { project, index, sequence: current };
                                });
                                const buttons = [
                                  ...resourceActions.flatMap(({ item, sequence: itemSequence }) => [
                                    itemSequence + ':Video',
                                    itemSequence + ':E-book',
                                    ...(item.type.startsWith('Activity') ? [itemSequence + ':DIY'] : []),
                                  ]),
                                  ...projectActions.flatMap(({ sequence: itemSequence }) => [
                                    itemSequence + ':Video',
                                    itemSequence + ':E-book',
                                    itemSequence + ':DIY',
                                  ]),
                                ];
                                const viewedCount = buttons.filter((token) => {
                                  const [itemSequence, type] = token.split(':');
                                  return isViewed(
                                    selectedGrade,
                                    selectedSection,
                                    chapterIndex,
                                    Number(itemSequence),
                                    type,
                                  );
                                }).length;
                                const done = buttons.length > 0 && viewedCount === buttons.length;
                                return (
                                  <article
                                    key={`${chapterIndex}-${session.title}`}
                                    className={cn(
                                      isCollapsed && 'hidden',
                                      'mt-1.5 rounded-lg border border-[#BDD8EB] border-l-4 bg-white p-3 shadow-[0_8px_20px_-18px_rgba(19,32,106,0.65)]',
                                      done ? 'border-l-[#0B9F76] bg-[#FBFFFD]' : 'border-l-[#F5A623]',
                                    )}
                                  >
                                    <div className="flex items-start justify-between gap-3">
                                      <div>
                                        <div className="inline-flex rounded-full bg-[#1A4B7C] px-2 py-0.5 text-[9px] font-black uppercase tracking-[0.1em] text-white">
                                          Session {sessionNumber}
                                        </div>
                                        <h4 className="mt-1 text-[15px] font-bold text-[#1A4B7C]">{session.title}</h4>
                                      </div>
                                      <div className="flex shrink-0 items-center gap-1.5">
                                        <span className="rounded-lg bg-[#EEF8FD] px-2 py-1 text-[10px] font-extrabold text-[#286CA5]">
                                          {projects.length ? 'Project Session' : 'Learning Session'}
                                        </span>
                                        <span
                                          className={cn(
                                            'rounded-lg px-2 py-1 text-[10px] font-extrabold',
                                            done
                                              ? 'bg-[#E7F8F1] text-[#08765A]'
                                              : 'bg-[#EEF2F6] text-[#64748B]',
                                          )}
                                        >
                                          {done
                                            ? '✓ Session Completed'
                                            : viewedCount > 0
                                              ? `${viewedCount} of ${buttons.length} Viewed`
                                              : 'Not Started'}
                                        </span>
                                      </div>
                                    </div>
                                    {resourceActions.length > 0 ? (
                                      <div className="mt-2.5 grid gap-2">
                                        {resourceActions.map(({ item, sequence: itemSequence }) => (
                                          <div
                                            key={`${item.type}-${item.name}`}
                                            className="flex flex-col items-start justify-between gap-2 rounded-lg border border-[#EDF3F7] bg-[#F7FAFC] px-2.5 py-2 sm:flex-row sm:items-center"
                                          >
                                            <div className="flex min-w-0 items-center gap-2">
                                              <span className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-md border border-[#D7E6F0] bg-white text-[11px] font-black text-[#1A4B7C]">
                                                {item.type.startsWith('Topic') ? 'T' : 'A'}
                                              </span>
                                              <div className="min-w-0">
                                                <b className="block text-xs text-[#1A4B7C]">{item.name}</b>
                                                <small className="text-[10px] text-[#475569]">{item.type}</small>
                                              </div>
                                            </div>
                                            <div
                                              className={cn(
                                                'ml-auto grid shrink-0 justify-end gap-1.5',
                                                item.type.startsWith('Activity')
                                                  ? 'grid-cols-[7.75rem_8.5rem_6.5rem]'
                                                  : 'grid-cols-[7.75rem_8.5rem]',
                                              )}
                                            >
                                              {(item.type.startsWith('Activity')
                                                ? (['Video', 'E-book', 'DIY'] as const)
                                                : (['Video', 'E-book'] as const)
                                              ).map((type) => (
                                                <ContentButton
                                                  key={type}
                                                  type={type}
                                                  diy={type === 'DIY'}
                                                  viewed={isViewed(
                                                    selectedGrade,
                                                    selectedSection,
                                                    chapterIndex,
                                                    itemSequence,
                                                    type,
                                                  )}
                                                  onClick={() =>
                                                    accessContent({
                                                      type,
                                                      name: item.name,
                                                      chapterIndex,
                                                      sequence: itemSequence,
                                                      chapterTitle: chapter.title,
                                                      sessionTitle: session.title,
                                                      kind: item.type,
                                                      sessionNumber,
                                                      diy: type === 'DIY',
                                                    })
                                                  }
                                                />
                                              ))}
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    ) : null}
                                    {projectActions.length > 0 ? (
                                      <>
                                        <div className="mb-2 mt-4 flex items-center justify-between px-0.5">
                                          <h4 className="text-sm font-bold text-[#1A4B7C]">Projects in this session</h4>
                                          <span className="text-[11px] text-[#475569]">
                                            {projects.length} project{projects.length === 1 ? '' : 's'} · Video, E-book
                                            and DIY
                                          </span>
                                        </div>
                                        <div className="grid gap-2">
                                          {projectActions.map(({ project, index, sequence: itemSequence }) => (
                                            <article
                                              key={project.name}
                                              className="flex flex-col items-start justify-between gap-3 rounded-lg border border-[#D7E6F0] bg-white p-3 sm:flex-row sm:items-center"
                                            >
                                              <div className="flex min-w-0 items-center gap-2.5">
                                                <span className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-lg bg-[#FFF4DF] text-xs font-black text-[#A45D00]">
                                                  P{index + 1}
                                                </span>
                                                <div className="min-w-0">
                                                  <b className="text-[13px] text-[#1A4B7C]">{project.name}</b>
                                                  <small className="mt-0.5 block text-[#475569]">
                                                    {project.domain || 'Project session'}
                                                  </small>
                                                </div>
                                              </div>
                                              <div className="flex flex-wrap justify-end gap-1.5">
                                                {(['Video', 'E-book', 'DIY'] as const).map((type) => (
                                                  <ContentButton
                                                    key={type}
                                                    type={type}
                                                    diy={type === 'DIY'}
                                                    viewed={isViewed(
                                                      selectedGrade,
                                                      selectedSection,
                                                      chapterIndex,
                                                      itemSequence,
                                                      type,
                                                    )}
                                                    onClick={() =>
                                                      accessContent({
                                                        type,
                                                        name: project.name,
                                                        chapterIndex,
                                                        sequence: itemSequence,
                                                        chapterTitle: chapter.title,
                                                        sessionTitle: session.title,
                                                        kind: 'Project',
                                                        sessionNumber,
                                                        diy: type === 'DIY',
                                                      })
                                                    }
                                                  />
                                                ))}
                                              </div>
                                            </article>
                                          ))}
                                        </div>
                                      </>
                                    ) : null}
                                    {isLastSession ? (
                                      <div className="mt-3 rounded-lg border border-dashed border-[#3F3B96]/40 bg-[#F3F2FB] px-3 py-2.5">
                                        <p className="text-[9px] font-extrabold uppercase tracking-[0.14em] text-[#3F3B96]">
                                          End of chapter
                                        </p>
                                        <p className="mt-0.5 text-sm font-bold text-[#1A4B7C]">Assessment</p>
                                      </div>
                                    ) : null}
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
        </div>
      ) : mode === 'student' ? (
        <StudentPreview
          stage={studentStage}
          grade={studentGrade}
          domain={studentDomain}
          onSelectGrade={(grade) => {
            setStudentGrade(grade);
            setStudentStage('domain');
          }}
          onBackToGrades={() => {
            setStudentStage('grade');
            setStudentDomain(null);
          }}
          onSelectDomain={(domain) => {
            setStudentDomain(domain);
            setStudentStage('preview');
          }}
          onBackToDomains={() => setStudentStage('domain')}
          onExploreChapter={(title) => openViewer('Student Content', title)}
        />
      ) : null}

      <SaModal
        open={viewer != null}
        title={viewer?.title ?? 'Content'}
        subtitle={viewer ? `${viewer.type.toUpperCase()} PREVIEW` : undefined}
        onClose={() => setViewer(null)}
        footer={
          <>
            <SaButton variant="secondary" onClick={() => setViewer(null)}>
              Close
            </SaButton>
            <SaButton onClick={() => setViewer(null)}>Open Content</SaButton>
          </>
        }
      >
        {viewer ? (
          <>
            <p className="text-[13px] leading-relaxed text-[#475569]">{viewer.text}</p>
            <ViewerArt type={viewer.type} />
          </>
        ) : null}
      </SaModal>
    </div>
  );
}

function ContentButton({
  type,
  viewed,
  diy = false,
  onClick,
}: {
  type: CourseContentType;
  viewed: boolean;
  diy?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={viewed ? 'Viewed by teacher' : 'Not yet viewed by teacher'}
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1 rounded-lg border bg-white px-2 py-1.5 text-[10px] font-extrabold text-[#1A4B7C] hover:border-[#1A4B7C] hover:bg-[#EEF8FD]',
        diy ? 'border-[#F5A623] bg-[#FFF7E8] text-[#A45D00] hover:border-[#A45D00]' : 'border-[#D7E6F0]',
      )}
    >
      {type}
      <span
        className={cn(
          'rounded-full px-1.5 py-0.5 text-[9px] font-extrabold',
          viewed ? 'bg-[#E7F8F1] text-[#08765A]' : 'bg-[#EEF2F6] text-[#64748B]',
        )}
      >
        {viewed ? '✓ Viewed' : 'Not Viewed'}
      </span>
    </button>
  );
}

function ViewerArt({ type }: { type: string }) {
  const Icon = viewerIcon(type);
  return (
    <div className="mt-4 grid min-h-[180px] place-items-center rounded-lg border border-dashed border-[#B9CBE0] bg-[#F1F9FD] text-[#1A4B7C]">
      <Icon className="h-14 w-14" aria-hidden />
    </div>
  );
}

function StudentPreview({
  stage,
  grade,
  domain,
  onSelectGrade,
  onBackToGrades,
  onSelectDomain,
  onBackToDomains,
  onExploreChapter,
}: {
  stage: StudentStage;
  grade: number | null;
  domain: string | null;
  onSelectGrade: (grade: number) => void;
  onBackToGrades: () => void;
  onSelectDomain: (domain: string) => void;
  onBackToDomains: () => void;
  onExploreChapter: (title: string) => void;
}) {
  const crumbs =
    stage === 'grade'
      ? [{ label: 'Courses' }]
      : stage === 'domain'
        ? [{ label: 'Courses', onClick: onBackToGrades }, { label: `Grade ${grade}` }]
        : [
            { label: 'Courses', onClick: onBackToGrades },
            { label: `Grade ${grade}`, onClick: onBackToDomains },
            { label: domain ?? 'Domain' },
          ];

  if (stage === 'grade') {
    return (
      <section>
        <CourseBreadcrumbs prominent items={crumbs} />
        <div className="mb-2.5">
          <h2 className="text-xl font-bold text-[#1A4B7C]">Student View — Select Grade</h2>
          <p className="mt-0.5 text-xs text-[#475569]">
            Preview the student experience for a grade and domain.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {COURSE_GRADES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => onSelectGrade(item)}
              className="min-h-[112px] rounded-lg border border-[#D7E6F0] bg-white p-5 text-left transition hover:-translate-y-0.5 hover:border-[#B9D0DE]"
            >
             
              <p className="mt-1 text-xl font-black text-[#1A4B7C]">Grade {item}</p>
              <p className="mt-1.5 text-xs text-[#475569]">
                Choose a learning domain to enter the student preview.
              </p>
            </button>
          ))}
        </div>
      </section>
    );
  }

  if (stage === 'domain' && grade != null) {
    return (
      <section>
        <CourseBreadcrumbs items={crumbs} />
        <div className="mb-2.5 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#1A4B7C]">Grade {grade} — Select a Domain</h2>
            <p className="mt-0.5 text-xs text-[#475569]">
              You will enter the learning universe for the selected domain.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToGrades}
            className="rounded-lg border border-[#D7E6F0] bg-white px-3 py-1.5 text-[11.5px] font-extrabold text-[#3D5A73]"
          >
            ← Change Grade
          </button>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {STUDENT_DOMAINS.map((item) => (
            <button
              key={item.name}
              type="button"
              onClick={() => onSelectDomain(item.name)}
              className="min-h-[104px] rounded-[10px] border border-[#D7E6F0] bg-white p-4 text-left text-[#1A4B7C] transition hover:-translate-y-0.5 hover:border-[#F5A623] hover:shadow-[0_12px_24px_-18px_rgba(19,32,106,0.5)]"
            >
              <span className="mb-2 grid h-[34px] w-[34px] place-items-center rounded-[9px] bg-[#EEF7FD] text-lg">
                {item.icon}
              </span>
              <b className="block text-[13px]">{item.name}</b>
              <span className="mt-1 block text-[10.5px] text-[#64748B]">
                Open Grade {grade} student universe →
              </span>
            </button>
          ))}
        </div>
      </section>
    );
  }

  if (stage === 'preview' && grade != null && domain) {
    const projects = domainProjects(domain);
    const chapters =
      grade === 6 ? chaptersForGrade(6) ?? [] : [{ title: 'Learning Journey', sessions: [] }];
    return (
      <section>
        <CourseBreadcrumbs items={crumbs} />
        <div className="mb-2.5 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#1A4B7C]">Student Preview</h2>
            <p className="mt-0.5 text-xs text-[#475569]">
              Grade {grade} · {domain}
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToDomains}
            className="rounded-lg border border-[#D7E6F0] bg-white px-3 py-1.5 text-[11.5px] font-extrabold text-[#3D5A73]"
          >
            ← Change Domain
          </button>
        </div>
        <div className="overflow-hidden rounded-[14px] border border-[#BFD8E9] bg-gradient-to-br from-[#F6FBFF] to-[#EAF5FC] shadow-[0_16px_34px_-24px_rgba(19,32,106,0.6)]">
          <div className="flex items-center justify-between border-b border-[#D7E6F0] bg-white px-4 py-3">
            <div className="font-black text-[#1A4B7C]">
              EdInno<span className="text-[#F5A623]">Verse</span>
            </div>
            <div className="flex items-center gap-2 text-[11px] font-extrabold text-[#1A4B7C]">
              <span className="grid h-6 w-6 place-items-center rounded-md bg-[#1A4B7C] text-white">A</span>
              Aarav · Student
            </div>
          </div>
          <div className="p-[18px]">
            <div className="grid gap-3.5 lg:grid-cols-[1.5fr_0.7fr]">
              <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-[#173F70] to-[#245F96] p-5 text-white">
                <span className="absolute right-6 top-3 text-5xl text-[#F9B233] opacity-80">✦</span>
                <small className="font-extrabold text-[#CCE5F6]">HOME UNIVERSE</small>
                <h2 className="my-1.5 text-[23px] font-bold">
                  Grade {grade} {domain} Universe
                </h2>
                <p className="max-w-xl text-xs text-[#E4F1FA]">
                  Explore your assigned chapters, continue learning sessions and open the resources available in
                  your selected domain.
                </p>
              </div>
              <div className="rounded-xl border border-[#F0D19A] bg-[#FFF9EC] p-4">
                <small className="font-extrabold text-[#955600]">CURRENT QUEST</small>
                <h3 className="my-1 text-[15px] font-bold text-[#1A4B7C]">
                  {projects[0] || `${domain} Learning Path`}
                </h3>
                <p className="text-[11px] text-[#475569]">
                  Continue your video, e-book and hands-on learning journey.
                </p>
              </div>
            </div>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              {chapters.map((chapter, index) => {
                const topicCount = chapter.sessions.reduce(
                  (total, session) => total + (session.resources?.length ?? 0),
                  0,
                );
                const domainProject = chapter.sessions
                  .flatMap((session) => session.projects ?? [])
                  .find((project) => project.domain === domain);
                return (
                  <article key={chapter.title} className="rounded-[10px] border border-[#D7E6F0] bg-white p-3.5">
                    <div className="text-[9px] font-black uppercase text-[#F5A623]">Chapter {index + 1}</div>
                    <h4 className="my-1 text-[13px] font-bold text-[#1A4B7C]">{chapter.title}</h4>
                    <p className="mb-2.5 text-[10.5px] text-[#475569]">
                      {chapter.sessions.length || '—'} sessions · {topicCount || 'Content'} learning items
                      {domainProject ? ` · ${domainProject.name}` : ''}
                    </p>
                    <button
                      type="button"
                      onClick={() => onExploreChapter(chapter.title)}
                      className="rounded-md bg-[#1A4B7C] px-2.5 py-1.5 text-[10px] font-extrabold text-white"
                    >
                      Explore Chapter
                    </button>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return null;
}
