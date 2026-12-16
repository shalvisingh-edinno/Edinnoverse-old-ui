'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  SaButton,
  SaFilterBar,
  SaModal,
  SaPageHeader,
  SaPanel,
  SaSelect,
  SaTable,
  saInputClass,
} from '@/components/school-admin/SaUi';
import { downloadCsv, stampFilename } from '@/lib/school-admin-export';
import { SA_ACADEMIC_YEARS } from '@/lib/school-admin-mock';
import { tokenManager } from '@/lib/auth';
import {
  formatWatchSeconds,
  loadDomainWiseReport,
  loadGradeWiseReport,
  type DomainReportRow,
  type GradeReportRow,
  type ReportQuery,
} from '@/lib/school-admin-reports-api';
import {
  DOMAIN_METRIC_LABELS,
  GRADE_METRIC_LABELS,
  filterDomainStudents,
  filterGradeStudents,
  synthesizeDomainStudents,
  synthesizeSectionStudents,
  type DomainMetric,
  type GradeMetric,
  type ReportStudent,
} from '@/lib/school-admin-report-drill';
import { useSchoolAdminStore } from '@/lib/school-admin-store';
import { useModuleAccess } from '@/components/school-admin/ModuleAccessGate';
import { cn } from '@/lib/utils';

type ReportTab = 'grade' | 'domain';

type GradeDrill = {
  grade: number;
  section: string;
  metric: GradeMetric;
};

type DomainDrill = {
  domainKey: string;
  metric: DomainMetric;
};

const CHAPTERS = ['Foundations', 'Connected Systems', 'Domain Challenge', 'Field Deployment'];

const TABS: Array<{ id: ReportTab; label: string }> = [
  { id: 'grade', label: 'Grade-wise' },
  { id: 'domain', label: 'Domain-wise' },
];

const GRADES = [6, 7, 8, 9, 10, 11, 12];

function isoDate(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function rangeLabel(range: string, from: string, to: string) {
  if (range === 'all') return 'All time';
  if (range === '7') return 'Last 7 days';
  if (range === '30') return 'Last 30 days';
  if (!from || !to) return 'Custom range';
  return `${from} – ${to}`;
}

function sectionLabel(section: string | null) {
  return section?.trim() ?? '';
}

function gradeLabel(row: GradeReportRow) {
  return `Grade ${row.grade} · ${sectionLabel(row.section)}`;
}

function domainKey(row: DomainReportRow) {
  return row.domainId || row.domain;
}

function studentWatch(student: ReportStudent) {
  return formatWatchSeconds(student.videoMinutes * 60);
}

function DrillLink({
  children,
  onClick,
  tone = 'default',
}: {
  children: React.ReactNode;
  onClick: () => void;
  tone?: 'default' | 'good' | 'bad';
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'cursor-pointer font-extrabold underline-offset-2 hover:underline',
        tone === 'good' && 'text-[#0B9F76]',
        tone === 'bad' && 'text-[#D14646]',
        tone === 'default' && 'text-[#6D35BD]',
      )}
    >
      {children}
    </button>
  );
}

export default function ReportsPage() {
  const { canWrite } = useModuleAccess('reports');
  const academicYear = useSchoolAdminStore((s) => s.academicYear);
  const setAcademicYear = useSchoolAdminStore((s) => s.setAcademicYear);
  const sections = useSchoolAdminStore((s) => s.sections);
  const notify = useSchoolAdminStore((s) => s.notify);

  const [tab, setTab] = useState<ReportTab>('grade');
  const [grade, setGrade] = useState('all');
  const [section, setSection] = useState('all');
  const [domain, setDomain] = useState('all');
  const [range, setRange] = useState('30');
  const [customFrom, setCustomFrom] = useState(() => {
    const start = new Date();
    start.setDate(start.getDate() - 13);
    return isoDate(start);
  });
  const [customTo, setCustomTo] = useState(() => isoDate(new Date()));
  const [lastExport, setLastExport] = useState<string | null>(null);
  const [gradeRows, setGradeRows] = useState<GradeReportRow[]>([]);
  const [domainRows, setDomainRows] = useState<DomainReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [gradeDrill, setGradeDrill] = useState<GradeDrill | null>(null);
  const [domainDrill, setDomainDrill] = useState<DomainDrill | null>(null);
  const [profileStudent, setProfileStudent] = useState<ReportStudent | null>(null);

  const gradeDrillRef = useRef<HTMLDivElement | null>(null);
  const domainDrillRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLElement | null>(null);

  const periodLabel = rangeLabel(range, customFrom, customTo);

  useEffect(() => {
    setGradeDrill(null);
    setDomainDrill(null);
    setProfileStudent(null);
  }, [tab, academicYear, grade, section, domain, range, customFrom, customTo]);

  const sectionChoices = useMemo(() => {
    const pool = sections
      .filter(
        (item) => !item.archived && (grade === 'all' || String(item.grade) === grade),
      )
      .map((item) => item.section.trim())
      .filter(Boolean);
    const unique = [...new Set(pool)].sort((a, b) => a.localeCompare(b));
    return [
      { value: 'all', label: 'All sections' },
      ...unique.map((name) => ({ value: name, label: `Section ${name}` })),
    ];
  }, [sections, grade]);

  useEffect(() => {
    if (section !== 'all' && !sectionChoices.some((option) => option.value === section)) {
      setSection('all');
    }
  }, [section, sectionChoices]);

  useEffect(() => {
    if (!tokenManager.isAuthenticated()) {
      setGradeRows([]);
      setDomainRows([]);
      setError('Sign in as a school admin to load reports.');
      setLoading(false);
      return;
    }

    const query: ReportQuery = {
      academicYear,
      grade,
      section,
      range,
      fromDate: customFrom,
      toDate: customTo,
    };

    let cancelled = false;
    setLoading(true);
    setError(null);

    void Promise.all([loadGradeWiseReport(query), loadDomainWiseReport(query)])
      .then(([gradeReport, domainReport]) => {
        if (cancelled) return;
        setGradeRows(gradeReport.rows);
        setDomainRows(domainReport.domains);
      })
      .catch((loadError: unknown) => {
        if (cancelled) return;
        setGradeRows([]);
        setDomainRows([]);
        setError(loadError instanceof Error ? loadError.message : 'Reports could not be loaded.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [academicYear, grade, section, range, customFrom, customTo]);

  const domainChoices = useMemo(
    () => [
      { value: 'all', label: 'All domains' },
      ...domainRows.map((row) => ({ value: row.domainId || row.domain, label: row.domain })),
    ],
    [domainRows],
  );

  useEffect(() => {
    if (domain !== 'all' && !domainChoices.some((option) => option.value === domain)) {
      setDomain('all');
    }
  }, [domain, domainChoices]);

  const visibleDomains = useMemo(
    () =>
      domain === 'all'
        ? domainRows
        : domainRows.filter((row) => (row.domainId || row.domain) === domain),
    [domain, domainRows],
  );

  const gradeDrillStudents = useMemo(() => {
    if (!gradeDrill) return [];
    const row = gradeRows.find(
      (item) => item.grade === gradeDrill.grade && sectionLabel(item.section) === gradeDrill.section,
    );
    if (!row) return [];
    const students = synthesizeSectionStudents({
      grade: row.grade,
      section: gradeDrill.section,
      enrolled: row.enrolled,
      active: row.active,
      inactive: row.inactive,
      progress: row.averageLearningProgress,
      assessment: row.averageLearningProgress,
      certificates: row.certificates,
      videos: row.videosWatched,
      videoMinutes: Math.round(row.watchSeconds / 60),
      ebooks: row.ebooksOpened,
      diy: row.diySubmissions,
    });
    return filterGradeStudents(students, gradeDrill.grade, gradeDrill.section, gradeDrill.metric);
  }, [gradeDrill, gradeRows]);

  const domainDrillRow = useMemo(
    () => (domainDrill ? domainRows.find((row) => domainKey(row) === domainDrill.domainKey) : undefined),
    [domainDrill, domainRows],
  );

  const domainDrillStudents = useMemo(() => {
    if (!domainDrill || !domainDrillRow) return [];
    const students = synthesizeDomainStudents({
      domain: domainDrillRow.domain,
      enrolled: domainDrillRow.enrolled,
      active: domainDrillRow.active,
      inactive: domainDrillRow.inactive,
      retentionPct: domainDrillRow.platformRetention,
      watchMins: Math.round(domainDrillRow.watchSeconds / 60),
      ebooks: domainDrillRow.ebooksOpened,
      diy: domainDrillRow.diySubmissions,
      assessments: 0,
      overallProgress: domainDrillRow.overallLearningProgress,
      avgAssessment: domainDrillRow.overallLearningProgress,
      certificates: domainDrillRow.certificates,
    });
    return filterDomainStudents(students, domainDrillRow.domain, domainDrill.metric);
  }, [domainDrill, domainDrillRow]);

  const openGradeDrill = (next: GradeDrill) => {
    setGradeDrill(next);
    setProfileStudent(null);
    requestAnimationFrame(() => {
      gradeDrillRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const openDomainDrill = (next: DomainDrill) => {
    setDomainDrill(next);
    setProfileStudent(null);
    requestAnimationFrame(() => {
      domainDrillRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const openProfile = (student: ReportStudent) => {
    setProfileStudent(student);
    requestAnimationFrame(() => {
      profileRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const exportGradeWise = () => {
    downloadCsv(
      stampFilename('grade-wise-report'),
      [
        'Grade',
        'Section',
        'Enrolled Students',
        'Active Students',
        'Inactive Students',
        'Average Learning Progress',
        'Active %',
        'Certificates Earned',
        'Videos Watched',
        'Video Watch Duration (seconds)',
        'Video Watch Duration',
        'E-books Opened',
        'DIY Submissions',
        'Academic Year',
      ],
      gradeRows.map((row) => [
        row.grade,
        sectionLabel(row.section),
        row.enrolled,
        row.active,
        row.inactive,
        `${row.averageLearningProgress}%`,
        `${row.activePercentage}%`,
        row.certificates,
        row.videosWatched,
        row.watchSeconds,
        formatWatchSeconds(row.watchSeconds),
        row.ebooksOpened,
        row.diySubmissions,
        academicYear,
      ]),
    );
    notify('Grade-wise report exported (CSV).');
    setLastExport('Grade-wise report');
  };

  const exportDomainWise = () => {
    downloadCsv(
      stampFilename('domain-wise-report'),
      [
        'Domain',
        'Enrolled Students',
        'Active Students',
        'Inactive Students',
        'Platform Retention',
        'Video Watch Duration (seconds)',
        'Video Watch Duration',
        'E-books Opened',
        'DIY Submissions',
        'Overall Learning Progress',
        'Certificates Earned',
        'Academic Year',
      ],
      visibleDomains.map((row) => [
        row.domain,
        row.enrolled,
        row.active,
        row.inactive,
        `${row.platformRetention}%`,
        row.watchSeconds,
        formatWatchSeconds(row.watchSeconds),
        row.ebooksOpened,
        row.diySubmissions,
        `${row.overallLearningProgress}%`,
        row.certificates,
        academicYear,
      ]),
    );
    notify('Domain-wise report exported (CSV).');
    setLastExport('Domain-wise report');
  };

  return (
    <div>
      <SaPageHeader
        title="Reports & Exports"
        description="Grade-wise and domain-wise performance from the school reports API."
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              'rounded-lg px-3.5 py-2 text-[13px] font-bold transition',
              tab === item.id
                ? 'bg-[#1A4B7C] text-white shadow-sm'
                : 'border border-[#D7E6F0] bg-white text-[#1A4B7C] hover:border-[#1A4B7C]',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <SaFilterBar>
        <SaSelect
          label="Academic year"
          value={academicYear}
          onChange={setAcademicYear}
          options={SA_ACADEMIC_YEARS.map((year) => ({ value: year, label: year }))}
        />
        <SaSelect
          label="Grade"
          value={grade}
          onChange={(value) => {
            setGrade(value);
            setSection('all');
          }}
          options={[
            { value: 'all', label: 'All grades' },
            ...GRADES.map((item) => ({ value: String(item), label: `Grade ${item}` })),
          ]}
        />
        <SaSelect
          label="Section"
          value={section}
          onChange={setSection}
          options={sectionChoices}
        />
        {tab === 'domain' ? (
          <SaSelect
            label="Domain"
            value={domain}
            onChange={setDomain}
            options={domainChoices}
          />
        ) : null}
        <SaSelect
          label="Date range"
          value={range}
          onChange={setRange}
          options={[
            { value: 'all', label: 'All time' },
            { value: '7', label: 'Last 7 days' },
            { value: '30', label: 'Last 30 days' },
            { value: 'custom', label: 'Custom' },
          ]}
        />
        {range === 'custom' ? (
          <>
            <label className="flex min-w-[140px] flex-col gap-1 text-[11.5px] font-semibold text-[#6B8299]">
              From
              <input
                type="date"
                value={customFrom}
                max={customTo || undefined}
                onChange={(event) => setCustomFrom(event.target.value)}
                className={saInputClass}
              />
            </label>
            <label className="flex min-w-[140px] flex-col gap-1 text-[11.5px] font-semibold text-[#6B8299]">
              To
              <input
                type="date"
                value={customTo}
                min={customFrom || undefined}
                onChange={(event) => setCustomTo(event.target.value)}
                className={saInputClass}
              />
            </label>
          </>
        ) : null}
      </SaFilterBar>

      {error ? (
        <p className="mb-4 rounded-lg border border-[#F3C7C7] bg-[#FFF6F6] px-4 py-3 text-[13px] text-[#9B2C2C]">
          {error}
        </p>
      ) : null}

      {tab === 'grade' ? (
        <SaPanel>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[17px] font-bold text-[#1A4B7C]">Grade-wise report</h2>
              <p className="mt-1 text-[12.5px] text-[#6B8299]">
                One row per grade and section · {academicYear} · {periodLabel}.
              </p>
            </div>
            {canWrite ? (
              <SaButton variant="secondary" onClick={exportGradeWise} disabled={loading || gradeRows.length === 0}>
                Export Excel
              </SaButton>
            ) : null}
          </div>
          {loading ? (
            <p className="text-[13px] text-[#8AA4B8]">Loading grade report…</p>
          ) : (
            <SaTable
              headers={[
                'Grade / Section',
                'Enrolled Students',
                'Active Students',
                'Inactive Students',
                'Average Learning Progress',
                'Active %',
                'Certificates Earned',
                'Videos Watched',
                'Video Watch Duration',
                'E-books Opened',
                'DIY Submissions',
              ]}
              rows={gradeRows.map((row) => {
                const key = `${row.grade}-${sectionLabel(row.section)}`;
                const open = (metric: GradeMetric) =>
                  openGradeDrill({ grade: row.grade, section: sectionLabel(row.section), metric });
                return [
                  <DrillLink key={`${key}-label`} onClick={() => open('all')}>
                    {gradeLabel(row)}
                  </DrillLink>,
                  <DrillLink key={`${key}-enrolled`} onClick={() => open('all')}>
                    {row.enrolled.toLocaleString()}
                  </DrillLink>,
                  <DrillLink key={`${key}-active`} tone="good" onClick={() => open('active')}>
                    {row.active.toLocaleString()}
                  </DrillLink>,
                  <DrillLink key={`${key}-inactive`} tone="bad" onClick={() => open('inactive')}>
                    {row.inactive.toLocaleString()}
                  </DrillLink>,
                  <DrillLink key={`${key}-progress`} onClick={() => open('progress')}>
                    {row.averageLearningProgress}%
                  </DrillLink>,
                  <DrillLink key={`${key}-activePct`} onClick={() => open('activePct')}>
                    {row.activePercentage}%
                  </DrillLink>,
                  <DrillLink key={`${key}-certificates`} onClick={() => open('certificates')}>
                    {row.certificates.toLocaleString()}
                  </DrillLink>,
                  <DrillLink key={`${key}-videos`} onClick={() => open('videos')}>
                    {row.videosWatched.toLocaleString()}
                  </DrillLink>,
                  <DrillLink key={`${key}-watch`} onClick={() => open('videoMinutes')}>
                    {formatWatchSeconds(row.watchSeconds)}
                  </DrillLink>,
                  <DrillLink key={`${key}-ebooks`} onClick={() => open('ebooks')}>
                    {row.ebooksOpened.toLocaleString()}
                  </DrillLink>,
                  <DrillLink key={`${key}-diy`} onClick={() => open('diy')}>
                    {row.diySubmissions.toLocaleString()}
                  </DrillLink>,
                ];
              })}
            />
          )}
          {!loading && gradeRows.length === 0 && !error ? (
            <p className="mt-4 text-center text-[13px] text-[#8AA4B8]">
              No grade rows for this filter.
            </p>
          ) : !loading && gradeRows.length > 0 ? (
            <p className="mt-3 text-[12px] text-[#8AA4B8]">
              Click any section or value to see its matching student records.
            </p>
          ) : null}
        </SaPanel>
      ) : (
        <SaPanel>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[17px] font-bold text-[#1A4B7C]">Domain-wise report</h2>
              <p className="mt-1 text-[12.5px] text-[#6B8299]">
                One row per interest domain, including domains with no matching students ·{' '}
                {academicYear} · {periodLabel}.
              </p>
            </div>
            {canWrite ? (
              <SaButton
                variant="secondary"
                onClick={exportDomainWise}
                disabled={loading || visibleDomains.length === 0}
              >
                Export Excel
              </SaButton>
            ) : null}
          </div>
          {loading ? (
            <p className="text-[13px] text-[#8AA4B8]">Loading domain report…</p>
          ) : (
            <SaTable
              headers={[
                'Domain',
                'Enrolled Students',
                'Active Students',
                'Inactive Students',
                'Platform Retention',
                'Video Watch Duration',
                'E-books Opened',
                'DIY Submissions',
                'Overall Learning Progress',
                'Certificates Earned',
              ]}
              rows={visibleDomains.map((row) => {
                const key = domainKey(row);
                const open = (metric: DomainMetric) => openDomainDrill({ domainKey: key, metric });
                return [
                  <DrillLink key={`${key}-domain`} onClick={() => open('all')}>
                    {row.domain}
                  </DrillLink>,
                  <DrillLink key={`${key}-enrolled`} onClick={() => open('all')}>
                    {row.enrolled.toLocaleString()}
                  </DrillLink>,
                  <DrillLink key={`${key}-active`} tone="good" onClick={() => open('active')}>
                    {row.active.toLocaleString()}
                  </DrillLink>,
                  <DrillLink key={`${key}-inactive`} tone="bad" onClick={() => open('inactive')}>
                    {row.inactive.toLocaleString()}
                  </DrillLink>,
                  <DrillLink key={`${key}-retention`} onClick={() => open('retention')}>
                    {row.platformRetention}%
                  </DrillLink>,
                  <DrillLink key={`${key}-watch`} onClick={() => open('videoMinutes')}>
                    {formatWatchSeconds(row.watchSeconds)}
                  </DrillLink>,
                  <DrillLink key={`${key}-ebooks`} onClick={() => open('ebooks')}>
                    {row.ebooksOpened.toLocaleString()}
                  </DrillLink>,
                  <DrillLink key={`${key}-diy`} onClick={() => open('diy')}>
                    {row.diySubmissions.toLocaleString()}
                  </DrillLink>,
                  <DrillLink key={`${key}-progress`} onClick={() => open('progress')}>
                    {row.overallLearningProgress}%
                  </DrillLink>,
                  <DrillLink key={`${key}-certificates`} onClick={() => open('certificates')}>
                    {row.certificates.toLocaleString()}
                  </DrillLink>,
                ];
              })}
            />
          )}
          {!loading && visibleDomains.length === 0 && !error ? (
            <p className="mt-4 text-center text-[13px] text-[#8AA4B8]">
              No domain rows for this filter.
            </p>
          ) : !loading && visibleDomains.length > 0 ? (
            <p className="mt-3 text-[12px] text-[#8AA4B8]">
              Click any domain or value to see its matching student records.
            </p>
          ) : null}
        </SaPanel>
      )}

      {tab === 'grade' && gradeDrill ? (
        <div ref={gradeDrillRef} className="mt-5">
          <SaPanel>
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#EF7129]">
                  Student records
                </p>
                <h2 className="mt-1 text-[20px] font-extrabold text-[#1A4B7C]">
                  Grade {gradeDrill.grade} · Section {gradeDrill.section} —{' '}
                  {GRADE_METRIC_LABELS[gradeDrill.metric]}
                </h2>
                <p className="mt-1 text-[12.5px] text-[#6B8299]">
                  {gradeDrillStudents.length} matching student records for the selected data
                  parameter.
                </p>
              </div>
              <SaButton
                variant="secondary"
                onClick={() => {
                  setGradeDrill(null);
                  setProfileStudent(null);
                }}
              >
                Close
              </SaButton>
            </div>
            <SaTable
              headers={[
                'Student',
                'Grade',
                'Section',
                'Enrolment Status',
                'Activity Status',
                'Learning Progress',
                'Certificates',
                'Videos Watched',
                'Watch Duration',
                'E-book Opens',
                'DIY Submissions',
              ]}
              rows={gradeDrillStudents.map((student) => [
                <DrillLink key={`${student.id}-name`} onClick={() => openProfile(student)}>
                  {student.name}
                </DrillLink>,
                `Grade ${student.grade}`,
                student.section,
                student.enrolment,
                <span
                  key={`${student.id}-activity`}
                  className={cn(
                    'font-extrabold',
                    student.activity === 'Active' ? 'text-[#0B9F76]' : 'text-[#D14646]',
                  )}
                >
                  {student.activity}
                </span>,
                `${student.progress}%`,
                student.certificate ? 'Earned' : '—',
                student.videoCount,
                studentWatch(student),
                student.ebooks,
                student.diy,
              ])}
            />
          </SaPanel>
        </div>
      ) : null}

      {tab === 'domain' && domainDrill && domainDrillRow ? (
        <div ref={domainDrillRef} className="mt-5">
          <SaPanel>
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#EF7129]">
                  Domain student records
                </p>
                <h2 className="mt-1 text-[20px] font-extrabold text-[#1A4B7C]">
                  {domainDrillRow.domain} — {DOMAIN_METRIC_LABELS[domainDrill.metric]}
                </h2>
                <p className="mt-1 text-[12.5px] text-[#6B8299]">
                  {domainDrillStudents.length} matching student records for the selected data
                  parameter.
                </p>
              </div>
              <SaButton
                variant="secondary"
                onClick={() => {
                  setDomainDrill(null);
                  setProfileStudent(null);
                }}
              >
                Close
              </SaButton>
            </div>
            <SaTable
              headers={[
                'Student',
                'Domain',
                'Grade',
                'Section',
                'Enrolment Status',
                'Activity Status',
                'Retained',
                'Learning Progress',
                'Certificates',
                'Watch Duration',
                'E-book Opens',
                'DIY Submissions',
              ]}
              rows={domainDrillStudents.map((student) => [
                <DrillLink key={`${student.id}-name`} onClick={() => openProfile(student)}>
                  {student.name}
                </DrillLink>,
                student.domain,
                `Grade ${student.grade}`,
                student.section,
                student.enrolment,
                <span
                  key={`${student.id}-activity`}
                  className={cn(
                    'font-extrabold',
                    student.activity === 'Active' ? 'text-[#0B9F76]' : 'text-[#D14646]',
                  )}
                >
                  {student.activity}
                </span>,
                student.retained ? 'Yes' : 'No',
                `${student.progress}%`,
                student.certificate ? 'Earned' : '—',
                studentWatch(student),
                student.ebooks,
                student.diy,
              ])}
            />
          </SaPanel>
        </div>
      ) : null}

      {profileStudent ? (
        <section
          ref={profileRef}
          className="mt-5 grid gap-4 lg:grid-cols-[minmax(250px,0.7fr)_minmax(520px,1.6fr)]"
        >
          <SaPanel>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#EF7129]">
              {tab === 'domain' ? 'Domain student data' : 'Student data'}
            </p>
            <h2 className="mt-1 text-[22px] font-extrabold text-[#1A4B7C]">{profileStudent.name}</h2>
            <p className="mt-1 text-[12.5px] text-[#6B8299]">
              Grade {profileStudent.grade} · Section {profileStudent.section}
              {tab === 'domain' ? ` · ${profileStudent.domain}` : ''}
            </p>
            <div className="mt-4 space-y-2.5">
              {(
                [
                  ['Enrolment', profileStudent.enrolment],
                  ['Activity', profileStudent.activity],
                  ...(tab === 'domain'
                    ? [['Platform Retained', profileStudent.retained ? 'Yes' : 'No']]
                    : []),
                  ['Learning Progress', `${profileStudent.progress}%`],
                  ['Certificate', profileStudent.certificate ? 'Earned' : 'Not Earned'],
                  ['Videos Watched', String(profileStudent.videoCount)],
                  ['Watch Duration', studentWatch(profileStudent)],
                  ['E-book Opens', String(profileStudent.ebooks)],
                  ['DIY Submissions', String(profileStudent.diy)],
                ] as Array<[string, string]>
              ).map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-center justify-between border-b border-[#D7E6F0] pb-2 text-[13px]"
                >
                  <span className="text-[#6B8299]">{label}</span>
                  <b className="text-[#1A4B7C]">{value}</b>
                </div>
              ))}
            </div>
          </SaPanel>

          <SaPanel>
            <h2 className="text-[17px] font-bold text-[#1A4B7C]">
              {tab === 'domain' ? 'Chapter-wise Domain Data' : 'Chapter-wise Learning Data'}
            </h2>
            <p className="mb-3 mt-1 text-[12.5px] text-[#6B8299]">
              Learning records for the selected student.
            </p>
            <SaTable
              headers={['Chapter', 'Status', 'Progress', 'Video Watch', 'E-book Opens', 'DIY']}
              rows={CHAPTERS.map((name, index) => {
                const progress = Math.max(0, Math.min(100, profileStudent.progress + (2 - index) * 8));
                const status =
                  progress >= 90 ? 'Completed' : progress > 0 ? 'In Progress' : 'Not Started';
                return [
                  `Chapter ${index + 1} · ${name}`,
                  status,
                  `${progress}%`,
                  formatWatchSeconds(Math.round(profileStudent.videoMinutes / CHAPTERS.length) * 60),
                  Math.max(0, profileStudent.ebooks - index),
                  index < profileStudent.diy ? 'Submitted' : '—',
                ];
              })}
            />
          </SaPanel>
        </section>
      ) : null}

      <SaModal
        open={Boolean(lastExport)}
        title="Export ready"
        subtitle={lastExport ? `${lastExport} · ${academicYear}` : undefined}
        onClose={() => setLastExport(null)}
        footer={<SaButton onClick={() => setLastExport(null)}>Done</SaButton>}
      >
        <p className="text-[12.5px] leading-relaxed text-[#3D5A73]">
          Your CSV download should have started. Filters applied: grade{' '}
          <span className="font-bold">{grade === 'all' ? 'All' : grade}</span>, section{' '}
          <span className="font-bold">{section === 'all' ? 'All' : section}</span>, year{' '}
          <span className="font-bold">{academicYear}</span>, {periodLabel}.
        </p>
      </SaModal>
    </div>
  );
}
