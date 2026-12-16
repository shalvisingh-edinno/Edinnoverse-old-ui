'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronDown, ChevronUp, ChevronsUpDown, SlidersHorizontal } from 'lucide-react';
import {
  SaBadge,
  SaButton,
  SaDrawer,
  SaField,
  SaFilterBar,
  SaModal,
  SaPageHeader,
  SaPagination,
  SaPanel,
  SaSelect,
  SaTable,
  saInputClass,
} from '@/components/school-admin/SaUi';
import { canWrite, resolveSchoolAdminActor } from '@/lib/school-admin-access';
import { downloadCsv, stampFilename } from '@/lib/school-admin-export';
import { SA_ACADEMIC_YEARS, type StudentRow } from '@/lib/school-admin-mock';
import { useSchoolAdminStore } from '@/lib/school-admin-store';
import {
  formatResendWait,
  hasStudentApiSession,
  schoolStudentsApi,
  toApiAcademicYear,
  type DirectoryStudent,
  type FilterOption,
  type StudentFilters,
  type StudentImportResult,
  type TransferOptions,
} from '@/lib/school-admin-students-api';

const PAGE_SIZE_PRESETS = [20, 50, 100] as const;
const API_PAGE_LIMIT = 100;
const MAX_CUSTOM_PAGE_SIZE = 10_000;

type StudentSortKey =
  | 'name'
  | 'email'
  | 'grade'
  | 'section'
  | 'enrolmentStatusLabel'
  | 'sourceLabel'
  | 'activityStatusLabel'
  | 'learningProgress'
  | 'assessment'
  | 'certificates'
  | 'videosWatched'
  | 'watchDuration'
  | 'ebookOpens'
  | 'diySubmissions'
  | 'lastLogin';

type StudentSort = { key: StudentSortKey; dir: 'asc' | 'desc' };

function clampPageSize(size: number) {
  return Math.min(MAX_CUSTOM_PAGE_SIZE, Math.max(1, Math.round(size) || 20));
}

function needsClientPaging(size: number, currentSort: StudentSort | null) {
  return Boolean(currentSort) || size > API_PAGE_LIMIT;
}

const SORT_COLUMNS: Array<StudentSortKey | null> = [
  'name',
  'email',
  'grade',
  'section',
  'enrolmentStatusLabel',
  'sourceLabel',
  'activityStatusLabel',
  'learningProgress',
  'assessment',
  'certificates',
  'videosWatched',
  'watchDuration',
  'ebookOpens',
  'diySubmissions',
  'lastLogin',
  null,
];

function sortValue(student: DirectoryStudent, key: StudentSortKey): string | number {
  if (key === 'grade') return student.grade ?? Number.NEGATIVE_INFINITY;
  return student[key] ?? '';
}

function sortStudents(rows: DirectoryStudent[], sort: StudentSort | null): DirectoryStudent[] {
  if (!sort) return rows;
  const direction = sort.dir === 'asc' ? 1 : -1;
  return [...rows].sort((left, right) => {
    const a = sortValue(left, sort.key);
    const b = sortValue(right, sort.key);
    const compared =
      typeof a === 'number' && typeof b === 'number'
        ? a - b
        : String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
    return compared * direction;
  });
}

const EXAMPLE_CSV = `name,email,grade,section
Aarav Singh,aarav.singh@demo.school,6,A
Rohan Mehta,rohan.mehta@demo.school,6,A
Ishita Rao,ishita.rao@demo.school,6,B`;

const TABLE_HEADERS = [
  'Student',
  'Email',
  'Grade',
  'Section',
  'Enrolment Status',
  'Source',
  'Activity Status',
  'Learning Progress',
  'Assessment',
  'Certificates',
  'Videos Watched',
  'Watch Duration',
  'E-book Opens',
  'DIY Submissions',
  'Last login',
  'Action',
];

function statusTone(label: string) {
  if (label === 'Active') return 'success' as const;
  if (label === 'Inactive') return 'neutral' as const;
  if (label === 'Invitation Expired') return 'danger' as const;
  return 'warn' as const;
}

function fromStore(student: StudentRow): DirectoryStudent {
  const inClass = Boolean(student.section);
  const actions = inClass ? ['Profile', 'Transfer'] : ['Profile'];
  return {
    id: student.id,
    name: student.name,
    email: student.email,
    grade: student.grade,
    gradeLabel: `Grade ${student.grade}`,
    section: student.section,
    enrolmentStatus: student.status.toLowerCase().replace(/\s+/g, '_'),
    enrolmentStatusLabel: student.status,
    source: student.source,
    sourceLabel: student.source === 'school_invite' ? 'School Invite' : 'Class Code',
    activityStatus: student.status === 'Active' ? 'active' : 'inactive',
    activityStatusLabel: student.status === 'Active' ? 'Active' : 'Inactive',
    learningProgress: 'NA',
    assessment: 'NA',
    certificates: 'NA',
    videosWatched: 'NA',
    watchDuration: 'NA',
    ebookOpens: 'NA',
    diySubmissions: 'NA',
    lastLogin: 'NA',
    canTransfer: inClass,
    actions,
    action: actions.join(' | '),
    invitationExpiresAt: null,
    resendAvailableInSeconds: 0,
  };
}

function canResend(student: DirectoryStudent): boolean {
  return (
    student.enrolmentStatus === 'invitation_sent' ||
    student.enrolmentStatus === 'invitation_expired' ||
    student.enrolmentStatusLabel === 'Invitation Sent' ||
    student.enrolmentStatusLabel === 'Invitation Expired'
  );
}

export default function StudentsPage() {
  const router = useRouter();
  const notify = useSchoolAdminStore((s) => s.notify);
  const storeYear = useSchoolAdminStore((s) => s.academicYear);
  const setStoreYear = useSchoolAdminStore((s) => s.setAcademicYear);
  const storeStudents = useSchoolAdminStore((s) => s.students);
  const storeSections = useSchoolAdminStore((s) => s.sections);
  const addStudent = useSchoolAdminStore((s) => s.addStudent);
  const bulkAddStudents = useSchoolAdminStore((s) => s.bulkAddStudents);
  const transferStudent = useSchoolAdminStore((s) => s.transferStudent);

  const [live, setLive] = useState(false);
  const [canManage, setCanManage] = useState(true);
  const [filters, setFilters] = useState<StudentFilters | null>(null);
  const [year, setYear] = useState('');
  const [grade, setGrade] = useState('all');
  const [section, setSection] = useState('all');
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [pageSizeChoice, setPageSizeChoice] = useState<'20' | '50' | '100' | 'custom'>('20');
  const [customPageSize, setCustomPageSize] = useState('20');
  const [visibleColumns, setVisibleColumns] = useState<boolean[]>(() => TABLE_HEADERS.map(() => true));
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [sort, setSort] = useState<StudentSort | null>(null);
  const [items, setItems] = useState<DirectoryStudent[]>([]);
  const [sortedPool, setSortedPool] = useState<DirectoryStudent[] | null>(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  const [profile, setProfile] = useState<DirectoryStudent | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [transfer, setTransfer] = useState<TransferOptions | null>(null);
  const [destinationId, setDestinationId] = useState('');
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [formGrade, setFormGrade] = useState('6');
  const [formSection, setFormSection] = useState('A');
  const [formSections, setFormSections] = useState<FilterOption[]>([]);
  const [csvText, setCsvText] = useState(EXAMPLE_CSV);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importResult, setImportResult] = useState<StudentImportResult | null>(null);

  const listRequest = useRef(0);
  const columnsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const session = hasStudentApiSession();
    setLive(session);
    setCanManage(session ? canWrite('students', resolveSchoolAdminActor()) : true);
  }, []);

  useEffect(() => {
    if (!live) return undefined;
    let cancelled = false;
    schoolStudentsApi
      .filters({
        academicYear: year || toApiAcademicYear(storeYear),
        grade: grade !== 'all' ? grade : undefined,
      })
      .then((next) => {
        if (cancelled) return;
        setFilters(next);
        if (!year && next.academicYear) setYear(next.academicYear);
        if (grade !== 'all' && !next.grades.some((option) => option.value === grade)) setGrade('all');
        if (section !== 'all' && !next.sections.some((option) => option.value === section)) {
          setSection('all');
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) notify(err instanceof Error ? err.message : 'Could not load student filters.', 'warn');
      });
    return () => {
      cancelled = true;
    };
  }, [live, year, grade, section, storeYear, notify]);

  useEffect(() => {
    if (!columnsOpen) return undefined;
    const close = (event: MouseEvent) => {
      if (!columnsRef.current?.contains(event.target as Node)) setColumnsOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [columnsOpen]);

  useEffect(() => {
    if (!live || !year) return undefined;
    const timer = window.setTimeout(() => {
      setPage(1);
      if (needsClientPaging(pageSize, sort)) void loadFullDirectory(1);
      else void loadDirectory(1);
    }, 300);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refetch when filters or sort mode change
  }, [live, year, grade, section, status, search, Boolean(sort)]);

  useEffect(() => {
    if (live) return;
    setPage(1);
  }, [live, grade, section, status, search, pageSize, sort]);

  async function loadDirectory(nextPage: number, size = pageSize) {
    const requestId = ++listRequest.current;
    setLoading(true);
    setSortedPool(null);
    try {
      const result = await schoolStudentsApi.list({
        academicYear: year,
        grade,
        section,
        status,
        search,
        page: nextPage,
        limit: Math.min(API_PAGE_LIMIT, size),
      });
      if (requestId !== listRequest.current) return;
      setItems(result.items);
      setTotal(result.total);
      setPage(result.page);
    } catch (err) {
      if (requestId !== listRequest.current) return;
      notify(err instanceof Error ? err.message : 'Could not load students.', 'warn');
    } finally {
      if (requestId === listRequest.current) setLoading(false);
    }
  }

  async function loadFullDirectory(keepPage = page, size = pageSize) {
    const requestId = ++listRequest.current;
    setLoading(true);
    try {
      const collected: DirectoryStudent[] = [];
      let pageNo = 1;
      let reportedTotal = 0;
      for (;;) {
        const result = await schoolStudentsApi.list({
          academicYear: year,
          grade,
          section,
          status,
          search,
          page: pageNo,
          limit: API_PAGE_LIMIT,
        });
        if (requestId !== listRequest.current) return;
        reportedTotal = result.total;
        collected.push(...result.items);
        if (result.items.length === 0 || collected.length >= reportedTotal || pageNo >= 50) break;
        pageNo += 1;
      }
      if (requestId !== listRequest.current) return;
      const pageCount = Math.max(1, Math.ceil(collected.length / size) || 1);
      setSortedPool(collected);
      setTotal(collected.length || reportedTotal);
      setPage(Math.min(Math.max(1, keepPage), pageCount));
    } catch (err) {
      if (requestId !== listRequest.current) return;
      notify(err instanceof Error ? err.message : 'Could not load students.', 'warn');
    } finally {
      if (requestId === listRequest.current) setLoading(false);
    }
  }

  async function reloadDirectory(nextPage: number) {
    if (needsClientPaging(pageSize, sort)) await loadFullDirectory(nextPage);
    else await loadDirectory(nextPage);
  }

  function changePage(nextPage: number) {
    setPage(nextPage);
    if (live && !needsClientPaging(pageSize, sort)) void loadDirectory(nextPage);
  }

  function changePageSize(size: number) {
    const next = clampPageSize(size);
    setPageSize(next);
    setPage(1);
    if (!live) return;
    if (needsClientPaging(next, sort)) void loadFullDirectory(1, next);
    else void loadDirectory(1, next);
  }

  function selectPageSizeChoice(value: '20' | '50' | '100' | 'custom') {
    setPageSizeChoice(value);
    if (value === 'custom') {
      const parsed = Number(customPageSize);
      if (Number.isFinite(parsed)) changePageSize(parsed);
      return;
    }
    changePageSize(Number(value));
  }

  function applyCustomPageSize(raw: string) {
    if (!/^\d+$/.test(raw.trim())) return;
    const next = clampPageSize(Number(raw));
    setCustomPageSize(String(next));
    changePageSize(next);
  }

  function toggleColumn(index: number) {
    const locked = index === 0 || index === TABLE_HEADERS.length - 1;
    if (locked) return;
    setVisibleColumns((current) => current.map((visible, columnIndex) => (columnIndex === index ? !visible : visible)));
  }

  function changeSort(key: StudentSortKey) {
    setSort((current) => {
      if (!current || current.key !== key) return { key, dir: 'asc' };
      if (current.dir === 'asc') return { key, dir: 'desc' };
      return null;
    });
    setPage(1);
  }

  const previewRows = useMemo(() => {
    const filtered = storeStudents
      .map(fromStore)
      .filter((student) => {
        if (grade !== 'all' && String(student.grade ?? '') !== grade) return false;
        if (section !== 'all' && student.section.toUpperCase() !== section.toUpperCase()) return false;
        if (status !== 'all' && student.enrolmentStatusLabel !== status) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          if (!student.name.toLowerCase().includes(q) && !student.email.toLowerCase().includes(q)) return false;
        }
        return true;
      });
    return sortStudents(filtered, sort);
  }, [storeStudents, grade, section, status, search, sort]);

  const sortedLiveRows = useMemo(
    () => (sortedPool ? sortStudents(sortedPool, sort) : []),
    [sortedPool, sort],
  );
  const clientPaged = live && needsClientPaging(pageSize, sort);
  const tableTotal = live ? (clientPaged ? (sortedPool?.length ?? total) : total) : previewRows.length;
  const rows = live
    ? clientPaged
      ? sortedLiveRows.slice((page - 1) * pageSize, page * pageSize)
      : items
    : previewRows.slice((page - 1) * pageSize, page * pageSize);
  const yearOptions = filters?.academicYears.length
    ? filters.academicYears
    : SA_ACADEMIC_YEARS.map((value) => ({ value, label: value }));
  const gradeOptions = filters?.grades.length
    ? filters.grades
    : [
        { value: 'all', label: 'All grades' },
        ...[6, 7, 8, 9, 10, 11, 12].map((value) => ({ value: String(value), label: `Grade ${value}` })),
      ];
  const sectionOptions = filters?.sections.length
    ? filters.sections
    : [
        { value: 'all', label: 'All sections' },
        ...Array.from(
          new Set(
            storeSections
              .filter((item) => !item.archived && (grade === 'all' || String(item.grade) === grade))
              .map((item) => item.section.toUpperCase())
              .filter(Boolean),
          ),
        )
          .sort()
          .map((value) => ({ value, label: value })),
      ];
  const statusOptions = filters?.statuses.length
    ? filters.statuses
    : [
        { value: 'all', label: 'All statuses' },
        { value: 'Active', label: 'Active' },
        { value: 'Invitation Sent', label: 'Invitation Sent' },
        { value: 'Inactive', label: 'Inactive' },
        { value: 'Invitation Expired', label: 'Invitation Expired' },
      ];

  const addGradeOptions = gradeOptions.filter((option) => option.value !== 'all');
  const addSectionOptions = formSections.filter((option) => option.value !== 'all');

  async function loadFormSections(nextGrade: string) {
    if (!live) {
      const letters = storeSections
        .filter((item) => !item.archived && String(item.grade) === nextGrade)
        .map((item) => item.section.toUpperCase())
        .filter(Boolean);
      const unique = Array.from(new Set(letters));
      setFormSections(unique.map((value) => ({ value, label: value })));
      setFormSection(unique[0] ?? 'A');
      return;
    }
    try {
      const next = await schoolStudentsApi.filters({ academicYear: year, grade: nextGrade });
      const sections = next.sections.filter((option) => option.value !== 'all');
      setFormSections(sections);
      setFormSection(sections[0]?.value ?? '');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not load sections.', 'warn');
    }
  }

  async function openProfile(student: DirectoryStudent) {
    if (!live) {
      setProfile(student);
      return;
    }
    setProfileLoading(true);
    setProfile(student);
    try {
      setProfile(await schoolStudentsApi.get(student.id, year));
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not open this student.', 'warn');
      setProfile(null);
    } finally {
      setProfileLoading(false);
    }
  }

  async function openTransfer(student: DirectoryStudent) {
    if (!live) {
      const destinations = storeSections
        .filter(
          (item) =>
            !item.archived && !(item.grade === student.grade && item.section.toUpperCase() === student.section.toUpperCase()),
        )
        .map((item) => ({
          classroomId: item.id,
          grade: item.grade,
          section: item.section,
          label: `Grade ${item.grade}${item.section}`,
        }));
      setDestinationId(destinations[0]?.classroomId ?? '');
      setTransfer({
        id: student.id,
        name: student.name,
        email: student.email,
        subtitle: `${student.name} · current ${student.gradeLabel}${student.section}`,
        currentLabel: `${student.gradeLabel}${student.section}`,
        currentGrade: student.grade,
        currentSection: student.section,
        academicYear: storeYear,
        academicYearLabel: storeYear,
        destinations,
      });
      return;
    }
    try {
      const options = await schoolStudentsApi.transferOptions(student.id, year);
      setTransfer(options);
      setDestinationId(options.destinations[0]?.classroomId ?? '');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not open transfer.', 'warn');
    }
  }

  async function onExport() {
    if (!live) {
      downloadCsv(
        stampFilename('students'),
        TABLE_HEADERS,
        previewRows.map((student) => [
          student.name,
          student.email,
          student.gradeLabel,
          student.section,
          student.enrolmentStatusLabel,
          student.sourceLabel,
          student.activityStatusLabel,
          student.learningProgress,
          student.assessment,
          student.certificates,
          student.videosWatched,
          student.watchDuration,
          student.ebookOpens,
          student.diySubmissions,
          student.lastLogin,
          student.action,
        ]),
      );
      notify(`Exported ${previewRows.length} student row(s).`);
      return;
    }
    try {
      await schoolStudentsApi.exportFile({ academicYear: year, grade, section, status, search });
      notify('Exported the filtered student directory.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not export students.', 'warn');
    }
  }

  async function onInvite() {
    if (name.trim().length < 2 || !email.trim()) {
      notify('Full name and email are required.', 'warn');
      return;
    }
    if (!live) {
      const ok = addStudent({
        name,
        email,
        grade: Number(formGrade),
        section: formSection,
      });
      if (ok) setAddOpen(false);
      return;
    }
    setSaving(true);
    try {
      const result = await schoolStudentsApi.invite({
        name: name.trim(),
        email: email.trim(),
        grade: Number(formGrade),
        section: formSection,
        academicYear: year,
      });
      const extra = !result.emailSent && result.inviteWebLink ? ` Link: ${result.inviteWebLink}` : '';
      notify(`${result.message}${extra}`, result.emailSent ? 'ok' : 'warn');
      setAddOpen(false);
      await reloadDirectory(1);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not send the invitation.', 'warn');
    } finally {
      setSaving(false);
    }
  }

  async function onResend(student: DirectoryStudent) {
    if (!live) return;
    setSaving(true);
    try {
      const result = await schoolStudentsApi.resend(student.id);
      const extra = !result.emailSent && result.inviteWebLink ? ` Link: ${result.inviteWebLink}` : '';
      notify(`${result.message}${extra}`, result.emailSent ? 'ok' : 'warn');
      const fresh = await schoolStudentsApi.get(student.id, year);
      setProfile(fresh);
      await reloadDirectory(page);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not resend the invitation.', 'warn');
    } finally {
      setSaving(false);
    }
  }

  async function onImportPaste() {
    if (!live) {
      const parsed = csvText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line && !/^name\s*,/i.test(line))
        .map((line) => line.split(',').map((part) => part.trim()))
        .filter((parts) => parts.length >= 4)
        .map(([studentName, studentEmail, studentGrade, studentSection]) => ({
          name: studentName,
          email: studentEmail,
          grade: Number(String(studentGrade).replace(/grade\s*/i, '')),
          section: studentSection.toUpperCase(),
        }))
        .filter((row) => row.name && row.email && Number.isFinite(row.grade) && row.section);
      const added = bulkAddStudents(parsed);
      if (added > 0) setBulkOpen(false);
      return;
    }
    setSaving(true);
    try {
      const result = await schoolStudentsApi.importCsv({ academicYear: year, csv: csvText });
      setImportResult(result);
      notify(result.message, result.failed > 0 ? 'warn' : 'ok');
      await reloadDirectory(1);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not import students.', 'warn');
    } finally {
      setSaving(false);
    }
  }

  async function onImportFile() {
    if (!importFile) {
      notify('Choose a CSV or Excel file.', 'warn');
      return;
    }
    if (!live) {
      notify('Sign in to import an Excel file. The paste box still works in preview.', 'warn');
      return;
    }
    setSaving(true);
    try {
      const result = await schoolStudentsApi.importFile({ academicYear: year, file: importFile });
      setImportResult(result);
      notify(result.message, result.failed > 0 ? 'warn' : 'ok');
      await reloadDirectory(1);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not import the file.', 'warn');
    } finally {
      setSaving(false);
    }
  }

  async function onConfirmTransfer() {
    if (!transfer || !destinationId) {
      notify('Choose a destination class.', 'warn');
      return;
    }
    if (!canManage) return;
    const destination = transfer.destinations.find((item) => item.classroomId === destinationId);
    if (!live) {
      if (!destination) return;
      const ok = transferStudent(transfer.id, destination.grade, destination.section);
      if (ok) setTransfer(null);
      return;
    }
    setSaving(true);
    try {
      const result = await schoolStudentsApi.transfer(transfer.id, {
        academicYear: year,
        classroomId: destinationId,
      });
      notify(result.message);
      setTransfer(null);
      await reloadDirectory(page);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not transfer this student.', 'warn');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <SaPageHeader
        title="Student Management"
        description="School directory for one academic year. Invitations, transfers, and promotion keep the class the student belonged to in earlier years."
        actions={
          <>
            {canManage ? (
              <SaButton variant="secondary" onClick={() => router.push('/school-admin/students/promote')}>
                Promote students
              </SaButton>
            ) : null}
            {canManage ? (
              <SaButton
                variant="secondary"
                onClick={() => {
                  setImportResult(null);
                  setImportFile(null);
                  setBulkOpen(true);
                }}
              >
                Bulk CSV upload
              </SaButton>
            ) : null}
            {canManage ? (
              <SaButton
                onClick={() => {
                  setName('');
                  setEmail('');
                  const firstGrade = addGradeOptions[0]?.value ?? '6';
                  setFormGrade(firstGrade);
                  void loadFormSections(firstGrade);
                  setAddOpen(true);
                }}
              >
                Add student
              </SaButton>
            ) : null}
          </>
        }
      />

      <SaFilterBar>
        <SaSelect
          label="Academic year"
          value={live ? year || yearOptions[0]?.value || '' : storeYear}
          onChange={(value) => {
            if (live) {
              setYear(value);
              setGrade('all');
              setSection('all');
              return;
            }
            setStoreYear(value);
          }}
          options={live ? yearOptions : SA_ACADEMIC_YEARS.map((value) => ({ value, label: value }))}
        />
        <SaSelect
          label="Grade"
          value={grade}
          onChange={(value) => {
            setGrade(value);
            setSection('all');
          }}
          options={gradeOptions}
        />
        <SaSelect label="Section" value={section} onChange={setSection} options={sectionOptions} />
        <SaSelect label="Status" value={status} onChange={setStatus} options={statusOptions} />
        <label className="flex min-w-[200px] flex-1 flex-col gap-1 text-[11.5px] font-semibold text-[#6B8299]">
          Search
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Name or email"
            className={saInputClass}
          />
        </label>
        <SaButton variant="secondary" onClick={() => void onExport()}>
          Export Excel
        </SaButton>
      </SaFilterBar>

      <SaPanel>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11.5px] font-medium text-[#8AA4B8]">
            {loading
              ? 'Loading students…'
              : live
                ? `${total} student${total === 1 ? '' : 's'} · learning columns stay NA until those products are connected`
                : 'Preview directory · sign in to use the school student APIs'}
          </p>
          <div ref={columnsRef} className="relative">
            <SaButton variant="secondary" className="!h-8" onClick={() => setColumnsOpen((open) => !open)}>
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Customise columns
            </SaButton>
            {columnsOpen ? (
              <div className="absolute right-0 z-30 mt-2 w-64 rounded-lg border border-[#D7E6F0] bg-white p-3 shadow-[0_16px_40px_-24px_rgba(19,32,106,0.45)]">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-[12px] font-bold text-[#1A4B7C]">Show columns</p>
                  <button
                    type="button"
                    className="text-[11px] font-semibold text-[#0E6AA8] hover:underline"
                    onClick={() => setVisibleColumns(TABLE_HEADERS.map(() => true))}
                  >
                    Show all
                  </button>
                </div>
                <div className="max-h-72 space-y-1.5 overflow-y-auto">
                  {TABLE_HEADERS.map((label, index) => {
                    const locked = index === 0 || index === TABLE_HEADERS.length - 1;
                    return (
                      <label
                        key={label}
                        className="flex items-center gap-2 text-[12.5px] font-medium text-[#3D5A73]"
                      >
                        <input
                          type="checkbox"
                          checked={visibleColumns[index] !== false}
                          disabled={locked}
                          onChange={() => toggleColumn(index)}
                        />
                        {label}
                        {locked ? <span className="text-[10px] text-[#8AA4B8]">Required</span> : null}
                      </label>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        </div>
        {rows.length === 0 && !loading ? (
          <p className="text-[12.5px] text-[#6B8299]">No students match these filters.</p>
        ) : (
          <SaTable
            stickyLastColumn
            headers={TABLE_HEADERS.flatMap<React.ReactNode>((label, index) => {
              if (!visibleColumns[index]) return [];
              const column = SORT_COLUMNS[index];
              if (!column) return [label];
              const active = sort?.key === column;
              const Icon = !active ? ChevronsUpDown : sort.dir === 'asc' ? ChevronUp : ChevronDown;
              return [
                <button
                  key={column}
                  type="button"
                  onClick={() => changeSort(column)}
                  aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
                  className="inline-flex items-center gap-1 text-left text-[#1A4B7C] hover:text-[#0E6AA8]"
                >
                  {label}
                  <Icon className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden />
                </button>,
              ];
            })}
            rows={rows.map((student) => {
              const cells = [
              <p key={`${student.id}-name`} className="font-semibold text-[#1A4B7C]">
                {student.name}
              </p>,
              student.email,
              student.gradeLabel || '—',
              student.section || '—',
              <SaBadge key={`${student.id}-st`} tone={statusTone(student.enrolmentStatusLabel)}>
                {student.enrolmentStatusLabel}
              </SaBadge>,
              student.sourceLabel,
              <span
                key={`${student.id}-activity`}
                className={
                  student.activityStatusLabel === 'Active'
                    ? 'font-extrabold text-[#0B9F76]'
                    : 'font-extrabold text-[#D14646]'
                }
              >
                {student.activityStatusLabel}
              </span>,
              student.learningProgress,
              student.assessment,
              student.certificates,
              student.videosWatched,
              student.watchDuration,
              student.ebookOpens,
              student.diySubmissions,
              student.lastLogin,
              <div key={`${student.id}-act`} className="flex gap-2">
                {student.actions.map((action) =>
                  action === 'Profile' ? (
                    <SaButton
                      key="profile"
                      variant="ghost"
                      className="!h-7 !px-2 !text-[12px]"
                      onClick={() => void openProfile(student)}
                    >
                      Profile
                    </SaButton>
                  ) : action === 'Transfer' ? (
                    <SaButton
                      key="transfer"
                      variant="ghost"
                      className="!h-7 !px-2 !text-[12px]"
                      onClick={() => void openTransfer(student)}
                    >
                      Transfer
                    </SaButton>
                  ) : null,
                )}
              </div>,
              ];
              return cells.filter((_, index) => visibleColumns[index]);
            })}
          />
        )}
        <SaPagination
          page={page}
          pageSize={pageSize}
          total={tableTotal}
          onPageChange={changePage}
          pageSizeControl={
            <div className="flex flex-wrap items-center gap-2 text-[11.5px] font-medium text-[#6B8299]">
              <label className="inline-flex items-center gap-2">
                Rows per page
                <select
                  aria-label="Rows per page"
                  value={pageSizeChoice}
                  onChange={(event) => selectPageSizeChoice(event.target.value as '20' | '50' | '100' | 'custom')}
                  className="h-7 rounded-md border border-[#D7E6F0] bg-white px-2 text-[12px] font-semibold text-[#3D5A73] outline-none"
                >
                  {PAGE_SIZE_PRESETS.map((size) => (
                    <option key={size} value={String(size)}>
                      {size}
                    </option>
                  ))}
                  <option value="custom">Custom</option>
                </select>
              </label>
              {pageSizeChoice === 'custom' ? (
                <label className="inline-flex items-center gap-2">
                  Custom rows
                  <input
                    type="number"
                    min={1}
                    max={MAX_CUSTOM_PAGE_SIZE}
                    inputMode="numeric"
                    aria-label="Custom rows per page"
                    value={customPageSize}
                    onChange={(event) => setCustomPageSize(event.target.value)}
                    onBlur={(event) => applyCustomPageSize(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        applyCustomPageSize(event.currentTarget.value);
                      }
                    }}
                    className="h-7 w-20 rounded-md border border-[#D7E6F0] bg-white px-2 text-[12px] font-semibold text-[#3D5A73] outline-none"
                  />
                </label>
              ) : null}
            </div>
          }
          label="students"
        />
      </SaPanel>

      <SaDrawer
        open={Boolean(profile)}
        title={profile?.name ?? 'Student'}
        subtitle={profile ? `${profile.gradeLabel}${profile.section} · ${profile.email}` : undefined}
        onClose={() => setProfile(null)}
      >
        {profile ? (
          <div className="space-y-4 text-[12.5px]">
            {profileLoading ? <p className="text-[#6B8299]">Loading profile…</p> : null}
            <div className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  ['Email', profile.email],
                  ['Grade', profile.gradeLabel],
                  ['Section', profile.section || '—'],
                  ['Academic year', live ? filters?.academicYearLabel || year : storeYear],
                  ['Enrolment Status', profile.enrolmentStatusLabel],
                  ['Source', profile.sourceLabel],
                  ['Activity Status', profile.activityStatusLabel],
                  ['Learning Progress', profile.learningProgress],
                  ['Assessment', profile.assessment],
                  ['Certificates', profile.certificates],
                  ['Videos Watched', profile.videosWatched],
                  ['Watch Duration', profile.watchDuration],
                  ['E-book Opens', profile.ebookOpens],
                  ['DIY Submissions', profile.diySubmissions],
                  ['Last login', profile.lastLogin],
                  ['Action', profile.action],
                ] as Array<[string, string]>
              ).map(([label, value]) => (
                <div key={label} className="rounded-lg border border-[#D7E6F0] bg-white px-4 py-3">
                  <p className="text-[11.5px] font-semibold text-[#6B8299]">{label}</p>
                  <p className="mt-1 font-semibold text-[#1A4B7C]">{value}</p>
                </div>
              ))}
            </div>
            {live && canManage && canResend(profile) ? (
              <SaButton disabled={saving || profile.resendAvailableInSeconds > 0} onClick={() => void onResend(profile)}>
                {profile.resendAvailableInSeconds > 0
                  ? `Resend in ${formatResendWait(profile.resendAvailableInSeconds)}`
                  : 'Resend invitation'}
              </SaButton>
            ) : null}
          </div>
        ) : null}
      </SaDrawer>

      <SaModal
        open={addOpen}
        title="Add student"
        subtitle="Sends the same 72-hour invite used for teachers. Status starts as Invitation Sent."
        onClose={() => setAddOpen(false)}
        footer={
          <>
            <SaButton variant="secondary" onClick={() => setAddOpen(false)}>
              Cancel
            </SaButton>
            <SaButton disabled={saving} onClick={() => void onInvite()}>
              Send invite
            </SaButton>
          </>
        }
      >
        <div className="grid gap-3">
          <SaField label="Full name">
            <input className={saInputClass} value={name} onChange={(e) => setName(e.target.value)} />
          </SaField>
          <SaField label="Email">
            <input className={saInputClass} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </SaField>
          <div className="grid grid-cols-2 gap-3">
            <SaField label="Grade">
              <select
                className={saInputClass}
                value={formGrade}
                onChange={(e) => {
                  setFormGrade(e.target.value);
                  void loadFormSections(e.target.value);
                }}
              >
                {addGradeOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </SaField>
            <SaField label="Section">
              <select className={saInputClass} value={formSection} onChange={(e) => setFormSection(e.target.value)}>
                {(addSectionOptions.length ? addSectionOptions : [{ value: formSection, label: formSection || '—' }]).map(
                  (option) => (
                    <option key={option.value || 'blank'} value={option.value}>
                      {option.label || '—'}
                    </option>
                  ),
                )}
              </select>
            </SaField>
          </div>
        </div>
      </SaModal>

      <SaModal
        open={bulkOpen}
        title="Bulk CSV upload"
        subtitle="Columns: name, email, grade, section. The year is the directory year, not a column."
        size="lg"
        onClose={() => setBulkOpen(false)}
        footer={
          <>
            <SaButton variant="secondary" onClick={() => setBulkOpen(false)}>
              Close
            </SaButton>
            <SaButton variant="secondary" disabled={saving || !importFile} onClick={() => void onImportFile()}>
              Upload file
            </SaButton>
            <SaButton disabled={saving} onClick={() => void onImportPaste()}>
              Import pasted rows
            </SaButton>
          </>
        }
      >
        <div className="grid gap-3">
          <SaField label="CSV">
            <textarea
              className={`${saInputClass} min-h-[140px] py-2 font-mono text-xs`}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
            />
          </SaField>
          <SaField label="Or choose a .csv / .xlsx file">
            <input
              className={saInputClass}
              type="file"
              accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              onChange={(e) => setImportFile(e.target.files?.[0] ?? null)}
            />
          </SaField>
          {importResult ? (
            <div>
              <p className="mb-2 text-[12.5px] font-semibold text-[#1A4B7C]">{importResult.message}</p>
              <SaTable
                headers={['Row', 'Name', 'Email', 'Status', 'Message']}
                rows={importResult.rows.map((row) => [
                  row.row,
                  row.name,
                  row.email,
                  row.status,
                  row.message,
                ])}
              />
            </div>
          ) : null}
        </div>
      </SaModal>

      <SaModal
        open={Boolean(transfer)}
        title="Transfer student"
        subtitle={transfer?.subtitle}
        onClose={() => setTransfer(null)}
        footer={
          <>
            <SaButton variant="secondary" onClick={() => setTransfer(null)}>
              Cancel
            </SaButton>
            <SaButton disabled={saving || !canManage || !destinationId} onClick={() => void onConfirmTransfer()}>
              Confirm transfer
            </SaButton>
          </>
        }
      >
        {transfer ? (
          <div className="grid gap-3">
            {!canManage ? (
              <p className="text-[12.5px] text-[#6B8299]">
                You can review destination classes. Confirming a transfer needs write access on Student Management.
              </p>
            ) : null}
            {transfer.destinations.length === 0 ? (
              <p className="text-[12.5px] text-[#6B8299]">No other class is set up for this academic year.</p>
            ) : (
              <SaField label="Destination class">
                <select
                  className={saInputClass}
                  value={destinationId}
                  onChange={(e) => setDestinationId(e.target.value)}
                >
                  {transfer.destinations.map((option) => (
                    <option key={option.classroomId} value={option.classroomId}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </SaField>
            )}
          </div>
        ) : null}
      </SaModal>
    </div>
  );
}
