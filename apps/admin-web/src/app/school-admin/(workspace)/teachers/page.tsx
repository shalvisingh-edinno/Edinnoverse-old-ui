'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  SaBadge,
  SaButton,
  SaField,
  SaFilterBar,
  SaModal,
  SaPageHeader,
  SaPanel,
  SaSelect,
  SaTable,
  saInputClass,
} from '@/components/school-admin/SaUi';
import { canWrite, resolveSchoolAdminActor } from '@/lib/school-admin-access';
import { SA_ACADEMIC_YEARS } from '@/lib/school-admin-mock';
import { useSchoolAdminStore } from '@/lib/school-admin-store';
import {
  hasTeacherApiSession,
  schoolTeachersApi,
  type SchoolTeacher,
} from '@/lib/school-admin-teachers-api';
import { cn } from '@/lib/utils';

function formatResendWait(seconds: number): string {
  if (seconds >= 3600) return `${Math.ceil(seconds / 3600)}h`;
  if (seconds >= 60) return `${Math.ceil(seconds / 60)}m`;
  return `${seconds}s`;
}

function statusTone(label: string) {
  if (label === 'Account Activated') return 'success' as const;
  if (label === 'Inactive') return 'neutral' as const;
  if (label === 'Expired') return 'danger' as const;
  return 'warn' as const;
}

export default function TeachersPage() {
  const notify = useSchoolAdminStore((s) => s.notify);
  const academicYear = useSchoolAdminStore((s) => s.academicYear);
  const setAcademicYear = useSchoolAdminStore((s) => s.setAcademicYear);
  const previewTeachers = useSchoolAdminStore((s) => s.teachers);
  const sections = useSchoolAdminStore((s) => s.sections);
  const addTeacher = useSchoolAdminStore((s) => s.addTeacher);
  const assignTeacherSections = useSchoolAdminStore((s) => s.assignTeacherSections);
  const resendTeacherInvite = useSchoolAdminStore((s) => s.resendTeacherInvite);

  const [live, setLive] = useState(false);
  const [canInvite, setCanInvite] = useState(true);
  const [teachers, setTeachers] = useState<SchoolTeacher[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');

  const [addOpen, setAddOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');

  const [assignId, setAssignId] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[]>([]);

  useEffect(() => {
    const session = hasTeacherApiSession();
    setLive(session);
    setCanInvite(session ? canWrite('teachers', resolveSchoolAdminActor()) : true);
  }, []);

  async function load(nextPage = page) {
    if (!hasTeacherApiSession()) return;
    setLoading(true);
    try {
      const result = await schoolTeachersApi.list({
        page: nextPage,
        limit,
        search,
        academicYear,
        status:
          status === 'invitation_sent' || status === 'active' || status === 'inactive'
            ? status
            : undefined,
      });
      setTeachers(result.items);
      setTotal(result.total);
      setPage(result.page);
      setLimit(result.limit);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not load teachers.', 'warn');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!live) return undefined;
    const timer = window.setTimeout(() => {
      void load(1);
    }, 300);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refetch when filters change
  }, [live, search, status, academicYear]);

  const previewRows = useMemo(
    () =>
      previewTeachers.filter(
        (teacher) => teacher.academicYear === academicYear || teacher.academicYear === SA_ACADEMIC_YEARS[0],
      ),
    [previewTeachers, academicYear],
  );

  const sectionLabels = useMemo(
    () =>
      sections
        .filter((section) => !section.archived)
        .map((section) => `Grade ${section.grade}${section.section}`)
        .sort(),
    [sections],
  );

  const assignTarget = previewTeachers.find((teacher) => teacher.id === assignId) ?? null;

  async function onInvite() {
    if (name.trim().length < 2 || !email.trim()) {
      notify('Name (at least 2 characters) and email are required.', 'warn');
      return;
    }
    if (!live) {
      const ok = addTeacher({ name, email, mobile });
      if (ok) setAddOpen(false);
      return;
    }
    setSaving(true);
    try {
      const result = await schoolTeachersApi.invite({ name: name.trim(), email: email.trim(), mobile });
      const extra = !result.emailSent && result.inviteWebLink ? ` Copy link: ${result.inviteWebLink}` : '';
      notify(`${result.message}${extra}`, result.emailSent ? 'ok' : 'warn');
      setAddOpen(false);
      await load(1);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not send the invitation.', 'warn');
    } finally {
      setSaving(false);
    }
  }

  async function onResend(id: string) {
    if (!live) {
      resendTeacherInvite(id);
      return;
    }
    try {
      const result = await schoolTeachersApi.resend(id);
      notify(result.message);
      await load(page);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not resend the invitation.', 'warn');
    }
  }

  const pageCount = Math.max(1, Math.ceil(total / limit));

  return (
    <div>
      <SaPageHeader
        title="Teacher Management"
        description="Invite teachers and track invitation status. Custom-role staff stay in User Management."
        actions={
          canInvite ? (
            <SaButton
              onClick={() => {
                setName('');
                setEmail('');
                setMobile('');
                setAddOpen(true);
              }}
            >
              Add teacher
            </SaButton>
          ) : null
        }
      />

      <SaFilterBar>
        <SaField label="Search">
          <input
            className={cn(saInputClass, 'min-w-[200px]')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Name, email, or mobile"
            disabled={!live}
          />
        </SaField>
        <SaSelect
          label="Academic year"
          value={academicYear}
          onChange={setAcademicYear}
          options={SA_ACADEMIC_YEARS.map((year) => ({ value: year, label: year }))}
        />
        <SaSelect
          label="Status"
          value={status}
          onChange={setStatus}
          options={[
            { value: 'all', label: 'All' },
            { value: 'invitation_sent', label: 'Invitation Sent' },
            { value: 'active', label: 'Active' },
            { value: 'inactive', label: 'Inactive' },
          ]}
        />
      </SaFilterBar>

      <SaPanel>
        <p className="mb-3 text-[11.5px] font-medium text-[#8AA4B8]">
          {loading ? 'Loading teachers…' : live ? 'School teacher APIs' : 'Preview data · sign in to use the school APIs'}
        </p>
        <SaTable
          headers={['Teacher', 'Email', 'Mobile', 'Assignments', 'Status', 'Actions']}
          stickyLastColumn
          rows={
            live
              ? teachers.map((teacher) => {
                  const canResend =
                    teacher.invitationStatus === 'invitation_sent' ||
                    teacher.invitationStatus === 'expired';
                  const wait = teacher.resendAvailableInSeconds;
                  return [
                    <div key={`${teacher.id}-n`}>
                      <p className="font-semibold text-[#1A4B7C]">{teacher.name}</p>
                      <p className="text-[11px] text-[#8AA4B8]">{teacher.roleName || 'Teacher'}</p>
                    </div>,
                    teacher.email,
                    teacher.mobile || '—',
                    teacher.assignments.length ? teacher.assignments.join(', ') : '—',
                    <SaBadge key={`${teacher.id}-s`} tone={statusTone(teacher.statusLabel)}>
                      {teacher.statusLabel}
                    </SaBadge>,
                    <div key={`${teacher.id}-a`} className="flex flex-wrap gap-2">
                      {canInvite && canResend ? (
                        <SaButton
                          variant="ghost"
                          className="!h-7 !px-2 !text-[12px]"
                          disabled={wait > 0}
                          onClick={() => void onResend(teacher.id)}
                        >
                          {wait > 0 ? `Resend in ${formatResendWait(wait)}` : 'Resend'}
                        </SaButton>
                      ) : (
                        <span className="text-[11.5px] text-[#8AA4B8]">
                          {canInvite ? '—' : 'View only'}
                        </span>
                      )}
                    </div>,
                  ];
                })
              : previewRows.map((teacher) => [
                  <p key={`${teacher.id}-n`} className="font-semibold text-[#1A4B7C]">
                    {teacher.name}
                  </p>,
                  teacher.email,
                  teacher.mobile,
                  teacher.assignments.length ? teacher.assignments.join(', ') : '—',
                  <SaBadge key={`${teacher.id}-s`} tone={statusTone(teacher.status)}>
                    {teacher.status}
                  </SaBadge>,
                  <div key={`${teacher.id}-a`} className="flex flex-wrap gap-2">
                    <SaButton
                      variant="ghost"
                      className="!h-7 !px-2 !text-[12px]"
                      onClick={() => {
                        setPicked(teacher.assignments);
                        setAssignId(teacher.id);
                      }}
                    >
                      Assign
                    </SaButton>
                    <SaButton
                      variant="ghost"
                      className="!h-7 !px-2 !text-[12px]"
                      onClick={() => onResend(teacher.id)}
                    >
                      Resend invite
                    </SaButton>
                  </div>,
                ])
          }
        />
        {live && teachers.length === 0 && !loading ? (
          <p className="mt-4 text-center text-[13px] text-[#8AA4B8]">No teachers match these filters.</p>
        ) : null}
        {live && total > limit ? (
          <div className="mt-4 flex items-center justify-between text-[12.5px] text-[#3D5A73]">
            <span>
              Page {page} of {pageCount}
            </span>
            <div className="flex gap-2">
              <SaButton variant="secondary" className="!h-8" disabled={page <= 1} onClick={() => void load(page - 1)}>
                Previous
              </SaButton>
              <SaButton
                variant="secondary"
                className="!h-8"
                disabled={page >= pageCount}
                onClick={() => void load(page + 1)}
              >
                Next
              </SaButton>
            </div>
          </div>
        ) : null}
      </SaPanel>

      <SaModal
        open={addOpen}
        title="Add teacher"
        subtitle="Sends an invitation email. The link works for 72 hours."
        onClose={() => setAddOpen(false)}
        footer={
          <>
            <SaButton variant="secondary" onClick={() => setAddOpen(false)}>
              Cancel
            </SaButton>
            <SaButton disabled={saving} onClick={() => void onInvite()}>
              {saving ? 'Sending…' : 'Send invitation'}
            </SaButton>
          </>
        }
      >
        <div className="grid gap-3">
          <SaField label="Full name *">
            <input className={saInputClass} value={name} onChange={(e) => setName(e.target.value)} />
          </SaField>
          <SaField label="Email *">
            <input className={saInputClass} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </SaField>
          <SaField label="Mobile">
            <input className={saInputClass} value={mobile} onChange={(e) => setMobile(e.target.value)} />
          </SaField>
        </div>
      </SaModal>

      {!live ? (
        <SaModal
          open={Boolean(assignTarget)}
          title="Assign grades / sections"
          subtitle={assignTarget?.name}
          onClose={() => setAssignId(null)}
          footer={
            <>
              <SaButton variant="secondary" onClick={() => setAssignId(null)}>
                Cancel
              </SaButton>
              <SaButton
                onClick={() => {
                  if (!assignTarget) return;
                  assignTeacherSections(assignTarget.id, picked);
                  setAssignId(null);
                }}
              >
                Save assignments
              </SaButton>
            </>
          }
        >
          <div className="space-y-2">
            {sectionLabels.map((label) => {
              const checked = picked.includes(label);
              return (
                <label
                  key={label}
                  className={cn(
                    'flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-[12.5px]',
                    checked
                      ? 'border-[#3B9AE0] bg-[#EAF4FB]'
                      : 'border-[#D7E6F0] bg-white hover:border-[#B9D0DE]',
                  )}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setPicked((prev) => (checked ? prev.filter((item) => item !== label) : [...prev, label]))
                    }
                  />
                  <span className="font-semibold text-[#1A4B7C]">{label}</span>
                </label>
              );
            })}
          </div>
        </SaModal>
      ) : null}
    </div>
  );
}
