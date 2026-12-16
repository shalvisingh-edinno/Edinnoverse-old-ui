'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  SaBadge,
  SaButton,
  SaPageHeader,
  SaPanel,
  SaSelect,
  SaTable,
} from '@/components/school-admin/SaUi';
import { canWrite, resolveSchoolAdminActor } from '@/lib/school-admin-access';
import { SA_ACADEMIC_YEARS } from '@/lib/school-admin-mock';
import { useSchoolAdminStore } from '@/lib/school-admin-store';
import {
  hasStudentApiSession,
  promotionSummary,
  schoolStudentsApi,
  toApiAcademicYear,
  type FilterOption,
  type PromotionItem,
  type PromotionPreview,
} from '@/lib/school-admin-students-api';

function classLabel(grade: string, section: string): string {
  return `Grade ${grade}${section}`;
}

export default function PromoteStudentsPage() {
  const notify = useSchoolAdminStore((s) => s.notify);
  const storeYear = useSchoolAdminStore((s) => s.academicYear);
  const setStoreYear = useSchoolAdminStore((s) => s.setAcademicYear);
  const students = useSchoolAdminStore((s) => s.students);
  const promoteHistory = useSchoolAdminStore((s) => s.promoteHistory);
  const promoteStudents = useSchoolAdminStore((s) => s.promoteStudents);
  const undoLastPromotion = useSchoolAdminStore((s) => s.undoLastPromotion);

  const [live, setLive] = useState(false);
  const [canManage, setCanManage] = useState(true);
  const [year, setYear] = useState('');
  const [yearOptions, setYearOptions] = useState<FilterOption[]>([]);
  const [gradeOptions, setGradeOptions] = useState<FilterOption[]>([]);
  const [fromSections, setFromSections] = useState<FilterOption[]>([]);
  const [toSections, setToSections] = useState<FilterOption[]>([]);
  const [fromGrade, setFromGrade] = useState('6');
  const [fromSection, setFromSection] = useState('A');
  const [toGrade, setToGrade] = useState('7');
  const [toSection, setToSection] = useState('A');
  const [preview, setPreview] = useState<PromotionPreview | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const session = hasStudentApiSession();
    setLive(session);
    setCanManage(session ? canWrite('students', resolveSchoolAdminActor()) : true);
  }, []);

  useEffect(() => {
    if (!live) return undefined;
    let cancelled = false;
    schoolStudentsApi
      .filters({ academicYear: year || toApiAcademicYear(storeYear) })
      .then((next) => {
        if (cancelled) return;
        setYearOptions(next.academicYears);
        setGradeOptions(next.grades.filter((option) => option.value !== 'all'));
        if (!year && next.academicYear) setYear(next.academicYear);
      })
      .catch((err: unknown) => {
        if (!cancelled) notify(err instanceof Error ? err.message : 'Could not load promotion filters.', 'warn');
      });
    return () => {
      cancelled = true;
    };
  }, [live, year, storeYear, notify]);

  useEffect(() => {
    if (!live || !year) return undefined;
    let cancelled = false;
    schoolStudentsApi
      .filters({ academicYear: year, grade: fromGrade })
      .then((next) => {
        if (cancelled) return;
        const sections = next.sections.filter((option) => option.value !== 'all');
        setFromSections(sections);
        if (!sections.some((option) => option.value === fromSection)) {
          setFromSection(sections[0]?.value ?? '');
        }
      })
      .catch(() => {
        if (!cancelled) setFromSections([]);
      });
    return () => {
      cancelled = true;
    };
  }, [live, year, fromGrade, fromSection]);

  useEffect(() => {
    if (!live || !year) return undefined;
    let cancelled = false;
    schoolStudentsApi
      .filters({ academicYear: year, grade: toGrade })
      .then((next) => {
        if (cancelled) return;
        const sections = next.sections.filter((option) => option.value !== 'all');
        setToSections(sections);
        if (!sections.some((option) => option.value === toSection)) {
          setToSection(sections[0]?.value ?? '');
        }
      })
      .catch(() => {
        if (!cancelled) setToSections([]);
      });
    return () => {
      cancelled = true;
    };
  }, [live, year, toGrade, toSection]);

  useEffect(() => {
    if (!live || !year || !fromGrade || !toGrade) return undefined;
    let cancelled = false;
    setLoading(true);
    schoolStudentsApi
      .promotionPreview({
        academicYear: year,
        currentGrade: Number(fromGrade),
        currentSection: fromSection,
        destinationGrade: Number(toGrade),
        destinationSection: toSection,
      })
      .then((next) => {
        if (cancelled) return;
        setPreview(next);
        setSelected([]);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setPreview(null);
        notify(err instanceof Error ? err.message : 'Could not load the promotion preview.', 'warn');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [live, year, fromGrade, fromSection, toGrade, toSection, notify]);

  const previewItems: PromotionItem[] = useMemo(() => {
    if (live) return preview?.items ?? [];
    return students
      .filter((student) => String(student.grade) === fromGrade && student.section === fromSection && student.status === 'Active')
      .map((student) => ({
        id: student.id,
        name: student.name,
        currentLabel: classLabel(fromGrade, fromSection),
        destinationLabel: classLabel(toGrade, toSection),
        certificate: student.certificateEligible ? 'Earned' : 'Locked',
        eligibility: student.certificateEligible ? 'Eligible' : 'Not Eligible',
        eligible: student.certificateEligible,
        reason: student.certificateEligible ? null : 'certificate required',
      }));
  }, [live, preview, students, fromGrade, fromSection, toGrade, toSection]);

  const excludedCount = live
    ? preview?.excludedCount ?? 0
    : previewItems.filter((item) => !item.eligible).length;
  const routeLabel = live
    ? preview?.routeLabel || `${classLabel(fromGrade, fromSection)} → ${classLabel(toGrade, toSection)}`
    : `${classLabel(fromGrade, fromSection)} → ${classLabel(toGrade, toSection)}`;
  const grade12Blocked = live ? Boolean(preview?.grade12Blocked) : fromGrade === '12';
  const canPromote = live ? Boolean(preview?.canPromote) : !grade12Blocked;
  const selectedCount = selected.filter((id) => previewItems.some((item) => item.id === id && item.eligible)).length;
  const sameClass = fromGrade === toGrade && fromSection === toSection;
  const summary = grade12Blocked
    ? 'Grade 12 cannot be promoted.'
    : promotionSummary(selectedCount, excludedCount, routeLabel);

  const lastBatch = promoteHistory[0];
  const previewUndo =
    Boolean(lastBatch) && Date.now() - (lastBatch?.at ?? 0) < 24 * 60 * 60 * 1000;
  const undoAvailable = live ? Boolean(preview?.undoAvailable) : previewUndo;

  const toggle = (id: string, eligible: boolean) => {
    if (!eligible) return;
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  };

  async function onConfirm() {
    const ids = previewItems.filter((item) => item.eligible && selected.includes(item.id)).map((item) => item.id);
    if (ids.length === 0) {
      notify('Select at least one eligible student.', 'warn');
      return;
    }
    if (!live) {
      const ok = promoteStudents({
        ids,
        fromGrade: Number(fromGrade),
        fromSection,
        toGrade: Number(toGrade),
        toSection,
      });
      if (ok) setSelected([]);
      return;
    }
    setSaving(true);
    try {
      const result = await schoolStudentsApi.confirmPromotion({
        academicYear: year,
        currentGrade: Number(fromGrade),
        currentSection: fromSection,
        destinationGrade: Number(toGrade),
        destinationSection: toSection,
        studentIds: ids,
      });
      notify(result.message);
      setSelected([]);
      const next = await schoolStudentsApi.promotionPreview({
        academicYear: year,
        currentGrade: Number(fromGrade),
        currentSection: fromSection,
        destinationGrade: Number(toGrade),
        destinationSection: toSection,
      });
      setPreview(next);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not confirm promotion.', 'warn');
    } finally {
      setSaving(false);
    }
  }

  async function onUndo() {
    if (!live) {
      undoLastPromotion();
      return;
    }
    setSaving(true);
    try {
      const result = await schoolStudentsApi.undoPromotion();
      notify(result.message);
      const next = await schoolStudentsApi.promotionPreview({
        academicYear: year,
        currentGrade: Number(fromGrade),
        currentSection: fromSection,
        destinationGrade: Number(toGrade),
        destinationSection: toSection,
      });
      setPreview(next);
      setSelected([]);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not undo the last promotion.', 'warn');
    } finally {
      setSaving(false);
    }
  }

  const gradeSelectOptions = gradeOptions.length
    ? gradeOptions
    : [6, 7, 8, 9, 10, 11, 12].map((value) => ({ value: String(value), label: `Grade ${value}` }));
  const fromSectionOptions = fromSections.length
    ? fromSections
    : ['A', 'B', 'C'].map((value) => ({ value, label: value }));
  const toSectionOptions = toSections.length
    ? toSections
    : ['A', 'B', 'C'].map((value) => ({ value, label: value }));

  return (
    <div>
      <SaPageHeader
        title="Student Promotion"
        description={
          preview?.message ||
          'Promote eligible students (Grade Robotics Completion certificate required). Grade 12 cannot be promoted. Undo is available for 24 hours after confirm.'
        }
      />

      <SaPanel className="mb-6">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <SaSelect
            label="Academic year"
            value={live ? year || yearOptions[0]?.value || '' : storeYear}
            onChange={(value) => {
              if (live) {
                setYear(value);
                setSelected([]);
                return;
              }
              setStoreYear(value);
            }}
            options={
              live && yearOptions.length
                ? yearOptions
                : SA_ACADEMIC_YEARS.map((value) => ({ value, label: value }))
            }
          />
          <SaSelect
            label="Current grade"
            value={fromGrade}
            onChange={(value) => {
              setFromGrade(value);
              setSelected([]);
            }}
            options={gradeSelectOptions.filter((option) => option.value !== '12').concat(
              gradeSelectOptions.filter((option) => option.value === '12'),
            )}
          />
          <SaSelect
            label="Current section"
            value={fromSection}
            onChange={(value) => {
              setFromSection(value);
              setSelected([]);
            }}
            options={fromSectionOptions}
          />
          <SaSelect
            label="Destination grade"
            value={toGrade}
            onChange={(value) => {
              setToGrade(value);
              setSelected([]);
            }}
            options={gradeSelectOptions}
          />
          <SaSelect
            label="Destination section"
            value={toSection}
            onChange={(value) => {
              setToSection(value);
              setSelected([]);
            }}
            options={toSectionOptions}
          />
        </div>
      </SaPanel>

      <SaPanel className="mb-6">
        {loading ? (
          <p className="text-[12.5px] text-[#6B8299]">Loading eligible students…</p>
        ) : grade12Blocked ? (
          <p className="text-[12.5px] font-semibold text-[#1A4B7C]">Grade 12 cannot be promoted.</p>
        ) : previewItems.length === 0 ? (
          <p className="text-[12.5px] text-[#6B8299]">
            No active students in {classLabel(fromGrade, fromSection)}. Pick another class.
          </p>
        ) : (
          <SaTable
            headers={['', 'Student', 'Current', 'Destination', 'Certificate', 'Eligibility']}
            rows={previewItems.map((item) => [
              <input
                key={`${item.id}-chk`}
                type="checkbox"
                checked={selected.includes(item.id)}
                disabled={!item.eligible || !canPromote}
                onChange={() => toggle(item.id, item.eligible)}
                aria-label={`Select ${item.name}`}
              />,
              <p key={`${item.id}-n`} className="font-semibold text-[#1A4B7C]">
                {item.name}
              </p>,
              item.currentLabel,
              item.destinationLabel,
              item.certificate,
              <SaBadge key={`${item.id}-e`} tone={item.eligible ? 'success' : 'warn'}>
                {item.eligibility}
                {item.reason ? ` · ${item.reason}` : ''}
              </SaBadge>,
            ])}
          />
        )}
      </SaPanel>

      <SaPanel>
        <h2 className="text-[17px] font-bold text-[#1A4B7C]">Promotion summary</h2>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#6B8299]">{summary}</p>
        {live && preview?.undoExpiresAt && undoAvailable ? (
          <p className="mt-2 text-[11px] text-[#8AA4B8]">
            Undo is available until {new Date(preview.undoExpiresAt).toLocaleString()}.
          </p>
        ) : null}
        {!live && lastBatch ? (
          <p className="mt-2 text-[11px] text-[#8AA4B8]">
            Last batch: {lastBatch.students.length} student(s) at {new Date(lastBatch.at).toLocaleString()}
            {previewUndo ? ' · undo available' : ' · reversal window expired'}
          </p>
        ) : null}
        {!canManage ? (
          <p className="mt-2 text-[12px] text-[#6B8299]">
            Confirm and undo need write access on Student Management.
          </p>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-2">
          <SaButton
            disabled={!canManage || saving || !canPromote || sameClass || selectedCount < 1}
            onClick={() => void onConfirm()}
          >
            Confirm bulk promotion
          </SaButton>
          <SaButton variant="secondary" disabled={!canManage || saving || !undoAvailable} onClick={() => void onUndo()}>
            Undo last batch
          </SaButton>
        </div>
      </SaPanel>
    </div>
  );
}
