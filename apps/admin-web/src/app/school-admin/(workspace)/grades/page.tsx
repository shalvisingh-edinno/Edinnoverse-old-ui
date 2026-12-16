'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  SaBadge,
  SaButton,
  SaField,
  SaFilterBar,
  SaModal,
  SaPageHeader,
  SaPanel,
  SaSelect,
  saInputClass,
} from '@/components/school-admin/SaUi';
import { SA_ACADEMIC_YEARS } from '@/lib/school-admin-mock';
import {
  hasGradeApiSession,
  schoolGradesApi,
  type AcademicYearOption,
  type GradeBoardItem,
  type GradeTeacherOption,
} from '@/lib/school-admin-grades-api';
import { useSchoolAdminStore } from '@/lib/school-admin-store';
import { useModuleAccess } from '@/components/school-admin/ModuleAccessGate';
import { cn } from '@/lib/utils';

type ModalKind =
  | { type: 'add-grade' }
  | { type: 'capacity'; sectionId: string }
  | { type: 'assign'; sectionId: string }
  | null;

type SectionCapacityRow = {
  id: string;
  section: string;
  capacity: string;
};

const SECTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

function newSectionRow(section = 'A', capacity = '40'): SectionCapacityRow {
  return {
    id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    section,
    capacity,
  };
}

function GradesPreviewPage() {
  const { canWrite } = useModuleAccess('grades');
  const academicYear = useSchoolAdminStore((s) => s.academicYear);
  const setAcademicYear = useSchoolAdminStore((s) => s.setAcademicYear);
  const sections = useSchoolAdminStore((s) => s.sections);
  const teachers = useSchoolAdminStore((s) => s.teachers);
  const addSection = useSchoolAdminStore((s) => s.addSection);
  const activateGrade = useSchoolAdminStore((s) => s.activateGrade);
  const updateCapacity = useSchoolAdminStore((s) => s.updateCapacity);
  const assignTeachersToSection = useSchoolAdminStore((s) => s.assignTeachersToSection);
  const archiveSection = useSchoolAdminStore((s) => s.archiveSection);
  const unarchiveSection = useSchoolAdminStore((s) => s.unarchiveSection);
  const notify = useSchoolAdminStore((s) => s.notify);

  const [showArchived, setShowArchived] = useState(false);
  const [modal, setModal] = useState<ModalKind>(null);
  const [grade, setGrade] = useState('6');
  const [gradeCapacity, setGradeCapacity] = useState('40');
  const [sectionRows, setSectionRows] = useState<SectionCapacityRow[]>([]);
  const [capacity, setCapacity] = useState('40');
  const [pickedTeachers, setPickedTeachers] = useState<string[]>([]);

  const visible = useMemo(
    () => sections.filter((s) => (showArchived ? true : !s.archived)),
    [sections, showArchived],
  );

  const activeSection =
    modal && 'sectionId' in modal ? sections.find((s) => s.id === modal.sectionId) : undefined;

  const hasSectionRows = sectionRows.length > 0;

  const usedLettersForGrade = useMemo(() => {
    const g = Number(grade);
    return new Set(
      sections.filter((s) => s.grade === g && !s.archived).map((s) => s.section.toUpperCase()),
    );
  }, [sections, grade]);

  const openAddGrade = () => {
    setGrade('6');
    setGradeCapacity('40');
    setSectionRows([]);
    setModal({ type: 'add-grade' });
  };

  const openAddSectionsForGrade = (gradeOnly: { grade: number; capacity: number }) => {
    setGrade(String(gradeOnly.grade));
    setGradeCapacity(String(gradeOnly.capacity || 40));
    const firstLetter =
      SECTION_LETTERS.find(
        (letter) =>
          !sections.some(
            (s) => s.grade === gradeOnly.grade && !s.archived && s.section.toUpperCase() === letter,
          ),
      ) ?? 'A';
    setSectionRows([newSectionRow(firstLetter, String(gradeOnly.capacity || 40))]);
    setModal({ type: 'add-grade' });
  };

  const onGradeChange = (value: string) => {
    setGrade(value);
    setSectionRows([]);
  };

  const updateRow = (id: string, patch: Partial<Omit<SectionCapacityRow, 'id'>>) => {
    setSectionRows((rows) => rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  };

  const addRow = () => {
    const takenInForm = new Set(sectionRows.map((r) => r.section.trim().toUpperCase()).filter(Boolean));
    const nextLetter =
      SECTION_LETTERS.find((letter) => !usedLettersForGrade.has(letter) && !takenInForm.has(letter)) ??
      '';
    setSectionRows((rows) => [
      ...rows,
      newSectionRow(nextLetter, gradeCapacity.trim() || '40'),
    ]);
  };

  const removeRow = (id: string) => {
    setSectionRows((rows) => rows.filter((row) => row.id !== id));
  };

  const createSections = () => {
    const g = Number(grade);

    // Grade only — no sections required.
    if (sectionRows.length === 0) {
      const gradeCap = Number(gradeCapacity);
      if (!Number.isFinite(gradeCap) || gradeCap < 1) {
        notify('Enter a valid grade capacity (at least 1).', 'warn');
        return;
      }
      const ok = activateGrade(g, gradeCap);
      if (ok) setModal(null);
      return;
    }

    const seen = new Set<string>();
    for (const row of sectionRows) {
      const letter = row.section.trim().toUpperCase();
      const cap = Number(row.capacity);
      if (!letter) {
        notify('Each section row needs a section name.', 'warn');
        return;
      }
      if (!Number.isFinite(cap) || cap < 1) {
        notify(`Section ${letter} needs a valid capacity.`, 'warn');
        return;
      }
      if (seen.has(letter)) {
        notify(`Section ${letter} is duplicated in the form.`, 'warn');
        return;
      }
      seen.add(letter);
    }

    let created = 0;
    for (const row of sectionRows) {
      const ok = addSection({
        grade: g,
        section: row.section.trim().toUpperCase(),
        capacity: Number(row.capacity) || 40,
      });
      if (ok) created += 1;
    }

    if (created > 0) {
      setModal(null);
      if (created < sectionRows.length) {
        notify(`Created ${created} of ${sectionRows.length} sections. Some were skipped.`, 'warn');
      }
    }
  };

  const openAssign = (sectionId: string) => {
    const sec = sections.find((s) => s.id === sectionId);
    setPickedTeachers(sec?.teachers ?? []);
    setModal({ type: 'assign', sectionId });
  };

  const openCapacity = (sectionId: string) => {
    const sec = sections.find((s) => s.id === sectionId);
    setCapacity(String(sec?.capacity ?? 40));
    setModal({ type: 'capacity', sectionId });
  };

  return (
    <div>
      <SaPageHeader
        title="Grade Management"
        description="Activate grades 6–12, create sections with per-section capacity, generate class codes, and archive history without deleting data."
        actions={
          canWrite ? (
            <SaButton onClick={openAddGrade}>Add grade / sections</SaButton>
          ) : null
        }
      />

      <SaFilterBar>
        <SaSelect
          label="Academic year"
          value={academicYear}
          onChange={setAcademicYear}
          options={SA_ACADEMIC_YEARS.map((y) => ({ value: y, label: y }))}
        />
        <label className="flex items-center gap-2 pb-2 text-[12.5px] font-semibold text-[#3D5A73]">
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(e) => setShowArchived(e.target.checked)}
            className="rounded border-[var(--sa-line)]"
          />
          Show archived
        </label>
      </SaFilterBar>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-2">
        {visible.map((section) => {
          const isGradeShell = !section.section;
          const fill = Math.round((section.enrolled / Math.max(1, section.capacity)) * 100);
          const atCap = section.enrolled >= section.capacity;

          if (isGradeShell) {
            return (
              <SaPanel key={section.id} className="!overflow-hidden !p-0">
                <div className="border-b border-dashed border-sky-200 bg-[#f8fbff] px-5 py-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold text-[#8AA4B8]">
                        Grade {section.grade} · {academicYear}
                      </p>
                      <h2 className="mt-0.5 text-[17px] font-bold text-[#1A4B7C]">
                        Grade activated
                      </h2>
                      <p className="mt-1.5 max-w-sm text-[12.5px] leading-relaxed text-[#6B8299]">
                        This grade has a capacity pool, but no class sections yet. Add Section A/B/…
                        to generate class codes and start enrolment.
                      </p>
                    </div>
                    <SaBadge tone={section.archived ? 'warn' : 'info'}>
                      {section.archived ? 'Archived' : 'Setup'}
                    </SaBadge>
                  </div>
                </div>

                <div className="space-y-4 p-5">
                  <div className="flex flex-wrap items-end justify-between gap-3 rounded-lg border border-sky-100 bg-sky-50/80 px-4 py-3.5">
                    <div>
                      <p className="text-[11.5px] font-semibold text-[#6B8299]">
                        Grade capacity
                      </p>
                      <p className="mt-1 font-display text-2xl text-[#13206A]">
                        {section.capacity}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#8AA4B8]">
                        seats reserved · no students enrolled yet
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11.5px] font-semibold text-[#6B8299]">
                        Ref code
                      </p>
                      <p className="mt-1 font-mono text-[12.5px] font-semibold text-[#1A4B7C]">
                        {section.code}
                      </p>
                    </div>
                  </div>

                  <ul className="space-y-1.5 text-[12.5px] text-[#6B8299]">
                    <li className="flex gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#f5a623]" />
                      Sections unlock class codes and per-section capacity.
                    </li>
                    <li className="flex gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#f5a623]" />
                      Teachers and activity metrics appear after a section is created.
                    </li>
                  </ul>

                  {canWrite ? (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {section.archived ? (
                        <SaButton
                          className="!h-8 !px-3 !text-[12px]"
                          onClick={() => unarchiveSection(section.id)}
                        >
                          Unarchive
                        </SaButton>
                      ) : null}
                      {!section.archived ? (
                        <>
                          <SaButton
                            className="!h-8 !px-3 !text-[12px]"
                            onClick={() =>
                              openAddSectionsForGrade({
                                grade: section.grade,
                                capacity: section.capacity,
                              })
                            }
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Add sections
                          </SaButton>
                          <SaButton
                            variant="secondary"
                            className="!h-8 !px-3 !text-[12px]"
                            onClick={() => openCapacity(section.id)}
                          >
                            Edit capacity
                          </SaButton>
                          <SaButton
                            variant="ghost"
                            className="!h-8 !px-3 !text-[12px]"
                            onClick={() => archiveSection(section.id)}
                          >
                            Archive grade
                          </SaButton>
                        </>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </SaPanel>
            );
          }

          return (
            <SaPanel key={section.id} className="!overflow-hidden !p-0">
              <div className="border-b border-sky-100 bg-sky-50 px-5 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold text-[#8AA4B8]">
                      Grade {section.grade} · {academicYear}
                    </p>
                    <h2 className="text-[17px] font-bold text-[#1A4B7C]">
                      Section {section.section}
                    </h2>
                  </div>
                  <SaBadge tone={section.archived ? 'warn' : 'success'}>
                    {section.archived ? 'Archived' : 'Active'}
                  </SaBadge>
                </div>
                <p className="mt-2.5 font-mono text-[12.5px] text-[#6B8299]">
                  Class code · {section.code}
                </p>
                {atCap && !section.archived ? (
                  <p className="mt-2 text-[11.5px] font-semibold text-[#C2410C]">
                    At capacity — class-code joins blocked until seats open.
                  </p>
                ) : null}
              </div>
              <div className="space-y-4 p-5">
                <div>
                  <div className="mb-1 flex justify-between text-[11.5px] font-semibold text-[#6B8299]">
                    <span>Capacity</span>
                    <span>
                      {section.enrolled}/{section.capacity} ({fill}%)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[var(--sa-wash)]">
                    <div
                      className="h-full rounded-full bg-[var(--sa-ember)]"
                      style={{ width: `${Math.min(100, fill)}%` }}
                    />
                  </div>
                </div>
                <p className="text-[12.5px] font-medium text-[#6B8299]">
                  Teachers:{' '}
                  <span className="text-[#1A4B7C]">
                    {section.teachers.length ? section.teachers.join(', ') : 'None assigned'}
                  </span>
                </p>
                {canWrite ? (
                  <div className="flex flex-wrap gap-2 border-t border-[#E4EEF5] pt-3">
                    {section.archived ? (
                      <SaButton
                        className="!h-8 !px-3 !text-[12px]"
                        onClick={() => unarchiveSection(section.id)}
                      >
                        Unarchive
                      </SaButton>
                    ) : (
                      <>
                    <SaButton
                      variant="secondary"
                      className="!h-8 !px-3 !text-[12px]"
                      onClick={() => openCapacity(section.id)}
                    >
                      Edit capacity
                    </SaButton>
                    <SaButton
                      variant="secondary"
                      className="!h-8 !px-3 !text-[12px]"
                      onClick={() => openAssign(section.id)}
                    >
                      Assign teachers
                    </SaButton>
                    <SaButton
                      variant="ghost"
                      className="!h-8 !px-3 !text-[12px]"
                      onClick={() => archiveSection(section.id)}
                    >
                      Archive section
                    </SaButton>
                      </>
                    )}
                  </div>
                ) : null}
              </div>
            </SaPanel>
          );
        })}
      </div>

      <SaModal
        open={modal?.type === 'add-grade'}
        title="Add grade / sections"
        subtitle="Add a grade with capacity only, or optionally attach one or more sections (each with its own capacity)."
        onClose={() => setModal(null)}
        footer={
          <>
            <SaButton variant="secondary" onClick={() => setModal(null)}>
              Cancel
            </SaButton>
            <SaButton onClick={createSections}>
              {sectionRows.length === 0
                ? 'Create grade'
                : `Create ${sectionRows.length} section${sectionRows.length === 1 ? '' : 's'}`}
            </SaButton>
          </>
        }
      >
        <div className="space-y-4">
          <div className={cn('grid gap-3', !hasSectionRows && 'sm:grid-cols-2')}>
            <SaField label="Grade">
              <select
                className={saInputClass}
                value={grade}
                onChange={(e) => onGradeChange(e.target.value)}
              >
                {[6, 7, 8, 9, 10, 11, 12].map((g) => (
                  <option key={g} value={g}>
                    Grade {g}
                  </option>
                ))}
              </select>
            </SaField>
            {!hasSectionRows ? (
              <SaField label="Grade capacity">
                <input
                  className={saInputClass}
                  type="number"
                  min={1}
                  value={gradeCapacity}
                  onChange={(e) => setGradeCapacity(e.target.value)}
                  placeholder="e.g. 40"
                />
              </SaField>
            ) : null}
          </div>
          <p className="text-[11px] text-[#8AA4B8]">
            {hasSectionRows
              ? 'Grade capacity is the total of the section capacities below.'
              : 'Sections are optional. You can create the grade with capacity only, then add sections later.'}
          </p>

          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-[11.5px] font-semibold text-[#6B8299]">
                Sections & capacity (optional)
              </p>
              <SaButton variant="secondary" className="!h-8 !px-3 !text-[12px]" onClick={addRow}>
                <Plus className="h-3.5 w-3.5" />
                Add section
              </SaButton>
            </div>

            {sectionRows.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[var(--sa-line)] bg-[var(--sa-wash)]/40 px-4 py-5 text-center text-[12.5px] text-[#6B8299]">
                No sections added — this will create Grade {grade} with capacity {gradeCapacity || '—'}{' '}
                only.
              </div>
            ) : (
              <div className="space-y-3">
                {sectionRows.map((row, index) => (
                  <div
                    key={row.id}
                    className="grid gap-3 rounded-lg border border-[var(--sa-line)] bg-[var(--sa-wash)]/60 p-3 sm:grid-cols-[1fr_1fr_auto]"
                  >
                    <SaField label={`Section ${index + 1}`}>
                      <input
                        className={saInputClass}
                        value={row.section}
                        onChange={(e) => updateRow(row.id, { section: e.target.value })}
                        placeholder="e.g. A"
                        maxLength={12}
                      />
                    </SaField>
                    <SaField label="Capacity">
                      <input
                        className={saInputClass}
                        type="number"
                        min={1}
                        value={row.capacity}
                        onChange={(e) => updateRow(row.id, { capacity: e.target.value })}
                        placeholder="e.g. 40"
                      />
                    </SaField>
                    <div className="flex items-end">
                      <button
                        type="button"
                        aria-label="Remove section row"
                        onClick={() => removeRow(row.id)}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--sa-line)] bg-white text-[#6B8299] transition hover:border-rose-300 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </SaModal>

      <SaModal
        open={modal?.type === 'capacity'}
        title="Edit capacity"
        subtitle={
          activeSection
            ? `Grade ${activeSection.grade}${activeSection.section} · enrolled ${activeSection.enrolled}`
            : undefined
        }
        onClose={() => setModal(null)}
        footer={
          <>
            <SaButton variant="secondary" onClick={() => setModal(null)}>
              Cancel
            </SaButton>
            <SaButton
              onClick={() => {
                if (!activeSection) return;
                const ok = updateCapacity(activeSection.id, Number(capacity) || 1);
                if (ok) setModal(null);
              }}
            >
              Save capacity
            </SaButton>
          </>
        }
      >
        <SaField label="New capacity">
          <input
            className={saInputClass}
            type="number"
            min={1}
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
          />
        </SaField>
      </SaModal>

      <SaModal
        open={modal?.type === 'assign'}
        title="Assign teachers"
        subtitle={
          activeSection ? `Grade ${activeSection.grade}${activeSection.section}` : undefined
        }
        onClose={() => setModal(null)}
        footer={
          <>
            <SaButton variant="secondary" onClick={() => setModal(null)}>
              Cancel
            </SaButton>
            <SaButton
              onClick={() => {
                if (!activeSection) return;
                assignTeachersToSection(activeSection.id, pickedTeachers);
                setModal(null);
              }}
            >
              Save assignments
            </SaButton>
          </>
        }
      >
        <div className="space-y-2">
          {teachers.map((t) => {
            const checked = pickedTeachers.includes(t.name);
            return (
              <label
                key={t.id}
                className={cn(
                  'flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-[12.5px]',
                  checked
                    ? 'border-[var(--sa-sea)] bg-[var(--sa-wash)]'
                    : 'border-[var(--sa-line)] bg-white',
                )}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() =>
                    setPickedTeachers((prev) =>
                      checked ? prev.filter((n) => n !== t.name) : [...prev, t.name],
                    )
                  }
                />
                <span className="font-semibold text-[#1A4B7C]">{t.name}</span>
                <span className="text-[11px] text-[#8AA4B8]">{t.status}</span>
              </label>
            );
          })}
        </div>
      </SaModal>
    </div>
  );
}

const FALLBACK_GRADES = [6, 7, 8, 9, 10, 11, 12];

function sectionCodeKey(name: string): string {
  const cleaned = name.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!cleaned) return '';
  return cleaned.length === 1 ? cleaned : cleaned.slice(0, 2);
}

function statusTone(status: string): 'success' | 'warn' | 'info' | 'neutral' {
  if (status === 'active') return 'success';
  if (status === 'archived') return 'warn';
  if (status === 'setup') return 'info';
  return 'neutral';
}

function GradesLivePage() {
  const { canWrite } = useModuleAccess('grades');
  const notify = useSchoolAdminStore((s) => s.notify);

  const [years, setYears] = useState<AcademicYearOption[]>([]);
  const [academicYear, setAcademicYear] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [sectionFilter, setSectionFilter] = useState('');
  const [grades, setGrades] = useState<number[]>(FALLBACK_GRADES);
  const [items, setItems] = useState<GradeBoardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [modal, setModal] = useState<ModalKind>(null);
  const [lockGrade, setLockGrade] = useState(false);
  const [grade, setGrade] = useState('6');
  const [gradeCapacity, setGradeCapacity] = useState('40');
  const [sectionRows, setSectionRows] = useState<Array<SectionCapacityRow & { sectionCode: string }>>([]);
  const [capacity, setCapacity] = useState('40');
  const [capacitySubtitle, setCapacitySubtitle] = useState('');
  const [teacherSubtitle, setTeacherSubtitle] = useState('');
  const [teacherOptions, setTeacherOptions] = useState<GradeTeacherOption[]>([]);
  const [teachersLoading, setTeachersLoading] = useState(false);
  const [pickedTeachers, setPickedTeachers] = useState<string[]>([]);

  const activeItem =
    modal && 'sectionId' in modal ? items.find((item) => item.id === modal.sectionId) : undefined;

  const boardRequest = useRef(0);

  const loadBoard = async (year: string, archived = showArchived, section = sectionFilter) => {
    if (!year) return;
    const requestId = boardRequest.current + 1;
    boardRequest.current = requestId;
    setError('');
    try {
      const board = await schoolGradesApi.board({
        academicYear: year,
        showArchived: archived,
        section,
      });
      if (requestId !== boardRequest.current) return;
      setItems(board.items);
      setGrades(board.grades.length ? board.grades : FALLBACK_GRADES);
    } catch (err) {
      if (requestId !== boardRequest.current) return;
      setError(err instanceof Error ? err.message : 'Could not load grades.');
    } finally {
      if (requestId === boardRequest.current) setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    schoolGradesApi
      .academicYears()
      .then((result) => {
        if (cancelled) return;
        const nextYears = result.years.length
          ? result.years
          : [{ value: result.current, label: result.currentLabel || result.current }];
        setYears(nextYears.filter((year) => year.value));
        const selected =
          nextYears.find((year) => year.value === result.current)?.value ||
          nextYears[0]?.value ||
          result.current;
        if (!selected) {
          setLoading(false);
          return;
        }
        setAcademicYear(selected);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Could not load academic years.');
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!academicYear) return;
    const timer = window.setTimeout(() => {
      void loadBoard(academicYear, showArchived, sectionFilter);
    }, 250);
    return () => window.clearTimeout(timer);
    // Reload when the year, archive toggle, or section filter changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- loadBoard reads the latest filters via args
  }, [academicYear, showArchived, sectionFilter]);

  const reservedBefore = (rowId: string) => {
    const taken = new Set<string>();
    const gradeNumber = Number(grade);
    for (const item of items) {
      if (item.kind !== 'section' || item.grade !== gradeNumber || item.status === 'archived') continue;
      const key = sectionCodeKey(item.section);
      if (key) taken.add(key);
    }
    for (const row of sectionRows) {
      if (row.id === rowId) break;
      const key = sectionCodeKey(row.section);
      if (key) taken.add(key);
      const explicit = row.sectionCode.trim().toUpperCase();
      if (explicit) taken.add(explicit);
    }
    return taken;
  };

  const openAddGrade = () => {
    setLockGrade(false);
    setGrade(String(grades[0] ?? 6));
    setGradeCapacity('40');
    setSectionRows([]);
    setModal({ type: 'add-grade' });
  };

  const openAddSectionsForGrade = (pool: { grade: number; capacity: number }) => {
    setLockGrade(true);
    setGrade(String(pool.grade));
    setGradeCapacity(String(pool.capacity || 40));
    setSectionRows([
      {
        ...newSectionRow('A', String(pool.capacity || 40)),
        sectionCode: '',
      },
    ]);
    setModal({ type: 'add-grade' });
  };

  const createGrade = async () => {
    const g = Number(grade);
    if (sectionRows.length === 0) {
      const gradeCap = Number(gradeCapacity);
      if (!Number.isFinite(gradeCap) || gradeCap < 1) {
        notify('Enter a valid grade capacity (at least 1).', 'warn');
        return;
      }
      setSaving(true);
      try {
        const result = await schoolGradesApi.create({
          academicYear,
          grade: g,
          capacity: gradeCap,
        });
        notify(result.message);
        setModal(null);
        await loadBoard(academicYear);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Could not create the grade.', 'warn');
      } finally {
        setSaving(false);
      }
      return;
    }

    const seen = new Set<string>();
    const sections: Array<{ section: string; capacity: number; sectionCode?: string }> = [];
    for (const row of sectionRows) {
      const name = row.section.trim();
      const cap = Number(row.capacity);
      if (!name) {
        notify('Each section row needs a section name.', 'warn');
        return;
      }
      if (!Number.isFinite(cap) || cap < 1) {
        notify(`Section ${name} needs a valid capacity.`, 'warn');
        return;
      }
      const key = name.toUpperCase();
      if (seen.has(key)) {
        notify(`Section ${name} is duplicated in the form.`, 'warn');
        return;
      }
      seen.add(key);
      const code = sectionCodeKey(name);
      const explicit = row.sectionCode.trim().toUpperCase();
      const collision = name.length > 1 && reservedBefore(row.id).has(code);
      if (collision && !explicit) {
        notify(`Section code ${code} is already used. Enter a different section code for ${name}.`, 'warn');
        return;
      }
      sections.push({
        section: name,
        capacity: cap,
        ...(collision ? { sectionCode: explicit } : {}),
      });
    }

    setSaving(true);
    try {
      const result = await schoolGradesApi.create({
        academicYear,
        grade: g,
        sections,
      });
      notify(result.message);
      setModal(null);
      await loadBoard(academicYear);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not create sections.', 'warn');
    } finally {
      setSaving(false);
    }
  };

  const openCapacity = (item: GradeBoardItem) => {
    const current =
      item.kind === 'grade_pool'
        ? item.capacity
        : Number(item.capacity_label.split('/')[1]?.match(/\d+/)?.[0] ?? 40);
    setCapacity(String(current || 40));
    setCapacitySubtitle(
      item.kind === 'section' && item.section.length === 1
        ? `Grade ${item.grade}${item.section}`
        : item.eyebrow || item.title,
    );
    setModal({ type: 'capacity', sectionId: item.id });
  };

  const saveCapacity = async () => {
    if (!activeItem) return;
    const next = Number(capacity);
    if (!Number.isFinite(next) || next < 1) {
      notify('Enter a valid capacity (at least 1).', 'warn');
      return;
    }
    setSaving(true);
    try {
      const result = await schoolGradesApi.updateCapacity(activeItem.id, next);
      if (result.subtitle) setCapacitySubtitle(result.subtitle);
      notify(result.message);
      setModal(null);
      await loadBoard(academicYear);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save capacity.', 'warn');
    } finally {
      setSaving(false);
    }
  };

  const openAssign = async (itemId: string) => {
    setPickedTeachers([]);
    setTeacherOptions([]);
    setTeacherSubtitle('');
    setTeachersLoading(true);
    setModal({ type: 'assign', sectionId: itemId });
    try {
      const result = await schoolGradesApi.teachers(itemId);
      setTeacherSubtitle(result.subtitle);
      setTeacherOptions(result.teachers);
      setPickedTeachers(result.teachers.filter((teacher) => teacher.assigned).map((teacher) => teacher.id));
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not load teachers.', 'warn');
      setModal(null);
    } finally {
      setTeachersLoading(false);
    }
  };

  const saveTeachers = async () => {
    if (!activeItem) return;
    setSaving(true);
    try {
      const result = await schoolGradesApi.saveTeachers(activeItem.id, pickedTeachers);
      notify(result.message);
      setModal(null);
      await loadBoard(academicYear);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save teachers.', 'warn');
    } finally {
      setSaving(false);
    }
  };

  const archiveItem = async (itemId: string) => {
    setSaving(true);
    try {
      const result = await schoolGradesApi.archive(itemId);
      notify(result.message);
      await loadBoard(academicYear);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not archive.', 'warn');
    } finally {
      setSaving(false);
    }
  };

  const unarchiveItem = async (item: GradeBoardItem) => {
    const capacity = item.capacity;
    if (!Number.isFinite(capacity) || capacity < 1) {
      notify('This archived card has no capacity to restore.', 'warn');
      return;
    }
    setSaving(true);
    try {
      const result =
        item.kind === 'section'
          ? await schoolGradesApi.create({
              academicYear,
              grade: item.grade,
              sections: [{ section: item.section, capacity }],
            })
          : await schoolGradesApi.create({
              academicYear,
              grade: item.grade,
              capacity,
            });
      notify(result.message);
      await loadBoard(academicYear);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not unarchive.', 'warn');
    } finally {
      setSaving(false);
    }
  };

  const gradeGroups = useMemo(() => {
    const buckets = new Map<number, GradeBoardItem[]>();
    for (const item of items) {
      const list = buckets.get(item.grade) ?? [];
      list.push(item);
      buckets.set(item.grade, list);
    }
    return [...buckets.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([grade, group]) => ({
        grade,
        eyebrow: group.find((item) => item.eyebrow)?.eyebrow ?? `Grade ${grade}`,
        sectionCount: group.filter((item) => item.kind === 'section').length,
        items: group,
      }));
  }, [items]);

  return (
    <div>
      <SaPageHeader
        title="Grade Management"
        description="Activate grades 6–12, create sections with per-section capacity, generate class codes, and archive history without deleting data."
        actions={
          canWrite ? (
            <SaButton onClick={openAddGrade} disabled={saving || !academicYear}>
              Add grade / sections
            </SaButton>
          ) : null
        }
      />

      <SaFilterBar>
        <SaSelect
          label="Academic year"
          value={academicYear}
          onChange={setAcademicYear}
          options={years.map((year) => ({ value: year.value, label: year.label }))}
        />
        <SaField label="Section">
          <input
            className={saInputClass}
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value)}
            placeholder="All sections"
          />
        </SaField>
        <label className="flex items-center gap-2 pb-2 text-[12.5px] font-semibold text-[#3D5A73]">
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(e) => setShowArchived(e.target.checked)}
            className="rounded border-[var(--sa-line)]"
          />
          Show archived
        </label>
      </SaFilterBar>

      {error ? <p className="mb-4 text-[13px] font-semibold text-rose-700">{error}</p> : null}
      {loading ? (
        <SaPanel>
          <p className="text-[13px] text-[#6B8299]">Loading grades…</p>
        </SaPanel>
      ) : null}

      {!loading && items.length === 0 ? (
        <SaPanel>
          <p className="text-[13px] text-[#6B8299]">No grades or sections for this year.</p>
        </SaPanel>
      ) : null}

      <div className="space-y-4">
        {gradeGroups.map((group) => (
          <SaPanel key={group.grade} className="!overflow-hidden !p-0">
            <div className="flex items-center justify-between gap-3 border-b border-sky-100 bg-sky-50 px-5 py-4">
              <div>
                <p className="text-[11px] font-semibold text-[#8AA4B8]">{group.eyebrow}</p>
                <h2 className="text-[18px] font-bold text-[#1A4B7C]">Grade {group.grade}</h2>
              </div>
              <SaBadge tone="info">
                {group.sectionCount > 0
                  ? `${group.sectionCount} section${group.sectionCount === 1 ? '' : 's'}`
                  : 'Setup'}
              </SaBadge>
            </div>
            <div className="grid gap-3 p-4 md:grid-cols-2">
              {group.items.map((item) => {
          if (item.kind === 'grade_pool') {
            return (
              <div key={item.id} className="overflow-hidden rounded-lg border border-sky-100 bg-white md:col-span-2">
                <div className="border-b border-dashed border-sky-200 bg-[#f8fbff] px-5 py-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold text-[#8AA4B8]">{item.eyebrow}</p>
                      <h2 className="mt-0.5 text-[17px] font-bold text-[#1A4B7C]">{item.title}</h2>
                      <p className="mt-1.5 max-w-sm text-[12.5px] leading-relaxed text-[#6B8299]">
                        {item.description}
                      </p>
                    </div>
                    <SaBadge tone={statusTone(item.status)}>{item.status_label}</SaBadge>
                  </div>
                </div>
                <div className="space-y-4 p-5">
                  <div className="flex flex-wrap items-end justify-between gap-3 rounded-lg border border-sky-100 bg-sky-50/80 px-4 py-3.5">
                    <div>
                      <p className="text-[11.5px] font-semibold text-[#6B8299]">Grade capacity</p>
                      <p className="mt-1 font-display text-2xl text-[#13206A]">{item.capacity}</p>
                      <p className="mt-0.5 text-[11px] text-[#8AA4B8]">{item.seats_label}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11.5px] font-semibold text-[#6B8299]">{item.code_label}</p>
                      <p className="mt-1 font-mono text-[12.5px] font-semibold text-[#1A4B7C]">
                        {item.ref_code}
                      </p>
                    </div>
                  </div>
                  {item.notes.length ? (
                    <ul className="space-y-1.5 text-[12.5px] text-[#6B8299]">
                      {item.notes.map((note) => (
                        <li key={note} className="flex gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#f5a623]" />
                          {note}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {canWrite ? (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {item.actions.add_sections ? (
                        <SaButton
                          className="!h-8 !px-3 !text-[12px]"
                          disabled={saving}
                          onClick={() =>
                            openAddSectionsForGrade({ grade: item.grade, capacity: item.capacity })
                          }
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add sections
                        </SaButton>
                      ) : null}
                      {item.actions.edit_capacity ? (
                        <SaButton
                          variant="secondary"
                          className="!h-8 !px-3 !text-[12px]"
                          disabled={saving}
                          onClick={() => openCapacity(item)}
                        >
                          Edit capacity
                        </SaButton>
                      ) : null}
                      {item.actions.archive_grade ? (
                        <SaButton
                          variant="ghost"
                          className="!h-8 !px-3 !text-[12px]"
                          disabled={saving}
                          onClick={() => void archiveItem(item.id)}
                        >
                          Archive grade
                        </SaButton>
                      ) : null}
                      {item.status === 'archived' ? (
                        <SaButton
                          className="!h-8 !px-3 !text-[12px]"
                          disabled={saving}
                          onClick={() => void unarchiveItem(item)}
                        >
                          Unarchive
                        </SaButton>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
            );
          }

          return (
            <div key={item.id} className="overflow-hidden rounded-lg border border-sky-100 bg-white">
              <div className="border-b border-sky-100 bg-white px-5 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-[17px] font-bold text-[#1A4B7C]">{item.title}</h3>
                  </div>
                  <SaBadge tone={statusTone(item.status)}>{item.status_label}</SaBadge>
                </div>
                <p className="mt-2.5 font-mono text-[12.5px] text-[#6B8299]">
                  {item.code_label} · {item.class_code}
                </p>
                {item.capacity_warning ? (
                  <p className="mt-2 text-[11.5px] font-semibold text-[#C2410C]">
                    {item.capacity_warning}
                  </p>
                ) : null}
              </div>
              <div className="space-y-4 p-5">
                <div>
                  <div className="mb-1 flex justify-between text-[11.5px] font-semibold text-[#6B8299]">
                    <span>Capacity</span>
                    <span>{item.capacity_label}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[var(--sa-wash)]">
                    <div
                      className="h-full rounded-full bg-[var(--sa-ember)]"
                      style={{ width: `${item.fill_percent}%` }}
                    />
                  </div>
                </div>
                <p className="text-[12.5px] font-medium text-[#6B8299]">
                  Teachers:{' '}
                  <span className="text-[#1A4B7C]">{item.teachers_label || 'None assigned'}</span>
                </p>
                {canWrite ? (
                  <div className="flex flex-wrap gap-2 border-t border-[#E4EEF5] pt-3">
                    {item.actions.edit_capacity ? (
                      <SaButton
                        variant="secondary"
                        className="!h-8 !px-3 !text-[12px]"
                        disabled={saving}
                        onClick={() => openCapacity(item)}
                      >
                        Edit capacity
                      </SaButton>
                    ) : null}
                    {item.actions.assign_teachers ? (
                      <SaButton
                        variant="secondary"
                        className="!h-8 !px-3 !text-[12px]"
                        disabled={saving}
                        onClick={() => void openAssign(item.id)}
                      >
                        Assign teachers
                      </SaButton>
                    ) : null}
                    {item.actions.archive_section ? (
                      <SaButton
                        variant="ghost"
                        className="!h-8 !px-3 !text-[12px]"
                        disabled={saving}
                        onClick={() => void archiveItem(item.id)}
                      >
                        Archive section
                      </SaButton>
                    ) : null}
                    {item.status === 'archived' ? (
                      <SaButton
                        className="!h-8 !px-3 !text-[12px]"
                        disabled={saving}
                        onClick={() => void unarchiveItem(item)}
                      >
                        Unarchive
                      </SaButton>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
          );
              })}
            </div>
          </SaPanel>
        ))}
      </div>

      <SaModal
        open={modal?.type === 'add-grade'}
        title="Add grade / sections"
        subtitle="Add a grade with capacity only, or attach one or more sections. Each section has its own capacity."
        onClose={() => setModal(null)}
        footer={
          <>
            <SaButton variant="secondary" onClick={() => setModal(null)} disabled={saving}>
              Cancel
            </SaButton>
            <SaButton onClick={() => void createGrade()} disabled={saving}>
              {sectionRows.length === 0
                ? 'Create grade'
                : `Create ${sectionRows.length} section${sectionRows.length === 1 ? '' : 's'}`}
            </SaButton>
          </>
        }
      >
        <div className="space-y-4">
          <div className={cn('grid gap-3', sectionRows.length === 0 && 'sm:grid-cols-2')}>
            <SaField label="Grade">
              <select
                className={saInputClass}
                value={grade}
                disabled={lockGrade}
                onChange={(e) => {
                  setGrade(e.target.value);
                  setSectionRows([]);
                }}
              >
                {(grades.length ? grades : FALLBACK_GRADES).map((g) => (
                  <option key={g} value={g}>
                    Grade {g}
                  </option>
                ))}
              </select>
            </SaField>
            {sectionRows.length === 0 ? (
              <SaField label="Grade capacity">
                <input
                  className={saInputClass}
                  type="number"
                  min={1}
                  value={gradeCapacity}
                  onChange={(e) => setGradeCapacity(e.target.value)}
                  placeholder="e.g. 40"
                />
              </SaField>
            ) : null}
          </div>
          <p className="text-[11px] text-[#8AA4B8]">
            {sectionRows.length
              ? 'Grade capacity is the total of the section capacities below. A section code is sent only when a longer name shares its first two letters.'
              : 'Sections are optional. You can create the grade with capacity only, then add sections later.'}
          </p>
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-[11.5px] font-semibold text-[#6B8299]">Sections & capacity (optional)</p>
              <SaButton
                variant="secondary"
                className="!h-8 !px-3 !text-[12px]"
                onClick={() =>
                  setSectionRows((rows) => [
                    ...rows,
                    { ...newSectionRow('', gradeCapacity.trim() || '40'), sectionCode: '' },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" />
                Add section
              </SaButton>
            </div>
            {sectionRows.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[var(--sa-line)] bg-[var(--sa-wash)]/40 px-4 py-5 text-center text-[12.5px] text-[#6B8299]">
                No sections added — this will create Grade {grade} with capacity {gradeCapacity || '—'} only.
              </div>
            ) : (
              <div className="space-y-3">
                {sectionRows.map((row, index) => {
                  const needsCode =
                    row.section.trim().length > 1 &&
                    reservedBefore(row.id).has(sectionCodeKey(row.section));
                  return (
                    <div
                      key={row.id}
                      className="grid gap-3 rounded-lg border border-[var(--sa-line)] bg-[var(--sa-wash)]/60 p-3 sm:grid-cols-[1fr_1fr_auto]"
                    >
                      <SaField label={`Section ${index + 1}`}>
                        <input
                          className={saInputClass}
                          value={row.section}
                          onChange={(e) =>
                            setSectionRows((rows) =>
                              rows.map((item) =>
                                item.id === row.id ? { ...item, section: e.target.value } : item,
                              ),
                            )
                          }
                          placeholder="e.g. A or Alpha"
                          maxLength={24}
                        />
                      </SaField>
                      <SaField label="Capacity">
                        <input
                          className={saInputClass}
                          type="number"
                          min={1}
                          value={row.capacity}
                          onChange={(e) =>
                            setSectionRows((rows) =>
                              rows.map((item) =>
                                item.id === row.id ? { ...item, capacity: e.target.value } : item,
                              ),
                            )
                          }
                          placeholder="e.g. 40"
                        />
                      </SaField>
                      {needsCode ? (
                        <SaField label="Section code">
                          <input
                            className={saInputClass}
                            value={row.sectionCode}
                            onChange={(e) =>
                              setSectionRows((rows) =>
                                rows.map((item) =>
                                  item.id === row.id ? { ...item, sectionCode: e.target.value } : item,
                                ),
                              )
                            }
                            placeholder="e.g. B2"
                            maxLength={8}
                          />
                        </SaField>
                      ) : null}
                      <div className="flex items-end">
                        <button
                          type="button"
                          aria-label="Remove section row"
                          onClick={() => setSectionRows((rows) => rows.filter((item) => item.id !== row.id))}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--sa-line)] bg-white text-[#6B8299] transition hover:border-rose-300 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </SaModal>

      <SaModal
        open={modal?.type === 'capacity'}
        title="Edit capacity"
        subtitle={capacitySubtitle || undefined}
        onClose={() => setModal(null)}
        footer={
          <>
            <SaButton variant="secondary" onClick={() => setModal(null)} disabled={saving}>
              Cancel
            </SaButton>
            <SaButton onClick={() => void saveCapacity()} disabled={saving}>
              Save capacity
            </SaButton>
          </>
        }
      >
        <SaField label="New capacity">
          <input
            className={saInputClass}
            type="number"
            min={1}
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
          />
        </SaField>
      </SaModal>

      <SaModal
        open={modal?.type === 'assign'}
        title="Assign teachers"
        subtitle={teacherSubtitle || undefined}
        onClose={() => setModal(null)}
        footer={
          <>
            <SaButton variant="secondary" onClick={() => setModal(null)} disabled={saving}>
              Cancel
            </SaButton>
            <SaButton onClick={() => void saveTeachers()} disabled={saving || teachersLoading}>
              Save assignments
            </SaButton>
          </>
        }
      >
        {teachersLoading ? (
          <p className="text-[13px] text-[#6B8299]">Loading teachers…</p>
        ) : teacherOptions.length === 0 ? (
          <p className="text-[13px] text-[#6B8299]">No teachers in this school yet.</p>
        ) : (
          <div className="space-y-2">
            {teacherOptions.map((teacher) => {
              const checked = pickedTeachers.includes(teacher.id);
              return (
                <label
                  key={teacher.id}
                  className={cn(
                    'flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-[12.5px]',
                    checked
                      ? 'border-[var(--sa-sea)] bg-[var(--sa-wash)]'
                      : 'border-[var(--sa-line)] bg-white',
                  )}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setPickedTeachers((prev) =>
                        checked ? prev.filter((id) => id !== teacher.id) : [...prev, teacher.id],
                      )
                    }
                  />
                  <span className="font-semibold text-[#1A4B7C]">{teacher.name}</span>
                  <span className="text-[11px] text-[#8AA4B8]">{teacher.statusLabel}</span>
                </label>
              );
            })}
          </div>
        )}
      </SaModal>
    </div>
  );
}

export default function GradesPage() {
  const [live, setLive] = useState(false);
  useEffect(() => {
    setLive(hasGradeApiSession());
  }, []);
  return live ? <GradesLivePage /> : <GradesPreviewPage />;
}
