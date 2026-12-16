'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  SA_ACADEMIC_YEARS,
  dashboardMock,
  sectionsMock,
  studentsMock,
  teachersMock,
  type SectionCard,
  type StudentRow,
  type TeacherRow,
} from '@/lib/school-admin-mock';

export type PromoteBatch = {
  id: string;
  at: number;
  fromGrade: number;
  fromSection: string;
  toGrade: number;
  toSection: string;
  students: Array<{ id: string; grade: number; section: string }>;
};

type ToastTone = 'ok' | 'warn';

type SchoolAdminState = {
  academicYear: string;
  sections: SectionCard[];
  students: StudentRow[];
  teachers: TeacherRow[];
  promoteHistory: PromoteBatch[];
  toast: { message: string; tone: ToastTone } | null;
  setAcademicYear: (year: string) => void;
  notify: (message: string, tone?: ToastTone) => void;
  clearToast: () => void;
  resetDemoData: () => void;
  addSection: (input: { grade: number; section: string; capacity: number }) => boolean;
  activateGrade: (grade: number, capacity?: number) => boolean;
  updateCapacity: (sectionId: string, capacity: number) => boolean;
  assignTeachersToSection: (sectionId: string, teacherNames: string[]) => void;
  archiveSection: (sectionId: string) => void;
  unarchiveSection: (sectionId: string) => void;
  addStudent: (input: {
    name: string;
    email: string;
    grade: number;
    section: string;
  }) => boolean;
  bulkAddStudents: (
    rows: Array<{ name: string; email: string; grade: number; section: string }>,
  ) => number;
  transferStudent: (studentId: string, grade: number, section: string) => boolean;
  promoteStudents: (input: {
    ids: string[];
    fromGrade: number;
    fromSection: string;
    toGrade: number;
    toSection: string;
  }) => boolean;
  undoLastPromotion: () => boolean;
  addTeacher: (input: { name: string; email: string; mobile: string }) => boolean;
  assignTeacherSections: (teacherId: string, assignments: string[]) => void;
  resendTeacherInvite: (teacherId: string) => boolean;
  toggleTeacherActive: (teacherId: string) => boolean;
};

const ARCHIVED_SEED: SectionCard = {
  id: 's9a-arch',
  grade: 9,
  section: 'A',
  code: 'EV-9A-1102',
  capacity: 40,
  enrolled: 22,
  active: 0,
  inactive: 22,
  archived: true,
  teachers: [],
  watchMins: 420,
  ebooks: 110,
  diy: 18,
  assessments: 64,
  certificates: 9,
};

function seedSections(): SectionCard[] {
  return [...sectionsMock, ARCHIVED_SEED];
}

function nextClassCode(grade: number, section: string): string {
  const n = Math.floor(1000 + Math.random() * 9000);
  return `EV-${grade}${section}-${n}`;
}

function nextStudentId(existing: StudentRow[]): string {
  const max = existing.reduce((acc, s) => {
    const n = Number(s.id.replace(/\D/g, ''));
    return Number.isFinite(n) ? Math.max(acc, n) : acc;
  }, 1000);
  return `STU-${max + 1}`;
}

function nextTeacherId(existing: TeacherRow[]): string {
  const max = existing.reduce((acc, t) => {
    const n = Number(t.id.replace(/\D/g, ''));
    return Number.isFinite(n) ? Math.max(acc, n) : acc;
  }, 0);
  return `TCH-${String(max + 1).padStart(2, '0')}`;
}

function sectionLabel(grade: number, section: string): string {
  return `Grade ${grade}${section}`;
}

function findSection(
  sections: SectionCard[],
  grade: number,
  section: string,
): SectionCard | undefined {
  return sections.find((s) => s.grade === grade && s.section === section && !s.archived);
}

export const useSchoolAdminStore = create<SchoolAdminState>()(
  persist(
    (set, get) => ({
      academicYear: SA_ACADEMIC_YEARS[0],
      sections: seedSections(),
      students: [...studentsMock],
      teachers: [...teachersMock],
      promoteHistory: [],
      toast: null,

      setAcademicYear: (year) => set({ academicYear: year }),

      notify: (message, tone = 'ok') => set({ toast: { message, tone } }),
      clearToast: () => set({ toast: null }),

      resetDemoData: () =>
        set({
          academicYear: SA_ACADEMIC_YEARS[0],
          sections: seedSections(),
          students: [...studentsMock],
          teachers: [...teachersMock],
          promoteHistory: [],
          toast: { message: 'Demo data reset to PRD defaults.', tone: 'ok' },
        }),

      addSection: ({ grade, section, capacity }) => {
        const letter = section.trim().toUpperCase();
        if (capacity < 1) {
          get().notify('Capacity must be at least 1.', 'warn');
          return false;
        }
        // Empty letter = grade-only activation (no section yet).
        const exists = get().sections.some(
          (s) =>
            s.grade === grade &&
            s.section.toUpperCase() === letter &&
            !s.archived,
        );
        if (exists) {
          get().notify(
            letter
              ? `Grade ${grade}${letter} already exists.`
              : `Grade ${grade} is already active without a section.`,
            'warn',
          );
          return false;
        }
        const card: SectionCard = {
          id: letter
            ? `s${grade}${letter.toLowerCase()}-${Date.now()}`
            : `g${grade}-only-${Date.now()}`,
          grade,
          section: letter,
          code: letter ? nextClassCode(grade, letter) : nextClassCode(grade, 'G'),
          capacity,
          enrolled: 0,
          active: 0,
          inactive: 0,
          archived: false,
          teachers: [],
          watchMins: 0,
          ebooks: 0,
          diy: 0,
          assessments: 0,
          certificates: 0,
        };
        set((state) => ({
          sections: [
            card,
            // Once a real section exists, remove the grade-only placeholder for that grade.
            ...state.sections.filter(
              (s) => !(letter && s.grade === grade && !s.section && !s.archived),
            ),
          ],
        }));
        get().notify(
          letter
            ? `Section Grade ${grade}${letter} created with code ${card.code}.`
            : `Grade ${grade} activated with capacity ${capacity} (no section yet).`,
        );
        return true;
      },

      activateGrade: (grade, capacity = 40) => {
        const hasActive = get().sections.some((s) => s.grade === grade && !s.archived);
        if (hasActive) {
          get().notify(`Grade ${grade} is already active.`, 'warn');
          return false;
        }
        return get().addSection({ grade, section: '', capacity });
      },

      updateCapacity: (sectionId, capacity) => {
        if (capacity < 1) {
          get().notify('Capacity must be at least 1.', 'warn');
          return false;
        }
        const section = get().sections.find((s) => s.id === sectionId);
        if (!section) return false;
        if (capacity < section.enrolled) {
          get().notify(
            `Capacity cannot be below enrolled (${section.enrolled}). Class code joins stay blocked until seats open.`,
            'warn',
          );
          return false;
        }
        set((state) => ({
          sections: state.sections.map((s) => (s.id === sectionId ? { ...s, capacity } : s)),
        }));
        get().notify(`Capacity updated to ${capacity}.`);
        return true;
      },

      assignTeachersToSection: (sectionId, teacherNames) => {
        const section = get().sections.find((s) => s.id === sectionId);
        if (!section) return;
        const label = sectionLabel(section.grade, section.section);
        set((state) => ({
          sections: state.sections.map((s) =>
            s.id === sectionId ? { ...s, teachers: teacherNames } : s,
          ),
          teachers: state.teachers.map((t) => {
            const without = t.assignments.filter((a) => a !== label);
            return teacherNames.includes(t.name)
              ? { ...t, assignments: [...without, label] }
              : { ...t, assignments: without };
          }),
        }));
        get().notify(`Teachers assigned to ${label}.`);
      },

      archiveSection: (sectionId) => {
        set((state) => ({
          sections: state.sections.map((s) =>
            s.id === sectionId ? { ...s, archived: true } : s,
          ),
        }));
        get().notify('Section archived. Data retained for history.');
      },

      unarchiveSection: (sectionId) => {
        set((state) => ({
          sections: state.sections.map((s) =>
            s.id === sectionId ? { ...s, archived: false } : s,
          ),
        }));
        get().notify('Restored. The grade or section is active again.');
      },

      addStudent: ({ name, email, grade, section }) => {
        if (!name.trim() || !email.trim()) {
          get().notify('Name and email are required.', 'warn');
          return false;
        }
        const target = findSection(get().sections, grade, section);
        if (!target) {
          get().notify(`No active section Grade ${grade}${section}.`, 'warn');
          return false;
        }
        if (target.enrolled >= target.capacity) {
          get().notify('Section is at capacity — new joins are blocked.', 'warn');
          return false;
        }
        const student: StudentRow = {
          id: nextStudentId(get().students),
          name: name.trim(),
          email: email.trim().toLowerCase(),
          grade,
          section,
          source: 'school_invite',
          status: 'Invitation Sent',
          lastLogin: null,
          certificateEligible: false,
        };
        set((state) => ({
          students: [student, ...state.students],
          sections: state.sections.map((s) =>
            s.id === target.id
              ? { ...s, enrolled: s.enrolled + 1, inactive: s.inactive + 1 }
              : s,
          ),
        }));
        get().notify(`Invite sent to ${student.name}.`);
        return true;
      },

      bulkAddStudents: (rows) => {
        let added = 0;
        for (const row of rows) {
          const { name, email, grade, section } = row;
          if (!name.trim() || !email.trim()) continue;
          const target = findSection(get().sections, grade, section);
          if (!target || target.enrolled >= target.capacity) continue;
          const student: StudentRow = {
            id: nextStudentId(get().students),
            name: name.trim(),
            email: email.trim().toLowerCase(),
            grade,
            section,
            source: 'school_invite',
            status: 'Invitation Sent',
            lastLogin: null,
            certificateEligible: false,
          };
          set((state) => ({
            students: [student, ...state.students],
            sections: state.sections.map((s) =>
              s.id === target.id
                ? { ...s, enrolled: s.enrolled + 1, inactive: s.inactive + 1 }
                : s,
            ),
          }));
          added += 1;
        }
        if (added > 0) get().notify(`Imported ${added} student${added === 1 ? '' : 's'}.`);
        else get().notify('No students imported. Check CSV rows and capacity.', 'warn');
        return added;
      },

      transferStudent: (studentId, grade, section) => {
        const student = get().students.find((s) => s.id === studentId);
        if (!student) return false;
        const target = findSection(get().sections, grade, section);
        if (!target) {
          get().notify(`Destination Grade ${grade}${section} not found.`, 'warn');
          return false;
        }
        if (student.grade === grade && student.section === section) {
          get().notify('Student is already in that section.', 'warn');
          return false;
        }
        if (target.enrolled >= target.capacity) {
          get().notify('Destination section is at capacity.', 'warn');
          return false;
        }
        const fromKey = `${student.grade}${student.section}`;
        set((state) => ({
          students: state.students.map((s) =>
            s.id === studentId ? { ...s, grade, section } : s,
          ),
          sections: state.sections.map((sec) => {
            if (`${sec.grade}${sec.section}` === fromKey && !sec.archived) {
              return {
                ...sec,
                enrolled: Math.max(0, sec.enrolled - 1),
                active: student.status === 'Active' ? Math.max(0, sec.active - 1) : sec.active,
                inactive:
                  student.status !== 'Active' ? Math.max(0, sec.inactive - 1) : sec.inactive,
              };
            }
            if (sec.id === target.id) {
              return {
                ...sec,
                enrolled: sec.enrolled + 1,
                active: student.status === 'Active' ? sec.active + 1 : sec.active,
                inactive: student.status !== 'Active' ? sec.inactive + 1 : sec.inactive,
              };
            }
            return sec;
          }),
        }));
        get().notify(`${student.name} transferred to Grade ${grade}${section}.`);
        return true;
      },

      promoteStudents: ({ ids, fromGrade, fromSection, toGrade, toSection }) => {
        if (fromGrade >= 12) {
          get().notify('Grade 12 cannot be promoted.', 'warn');
          return false;
        }
        if (fromGrade === toGrade && fromSection === toSection) {
          get().notify('Destination must differ from current class.', 'warn');
          return false;
        }
        const target = findSection(get().sections, toGrade, toSection);
        if (!target) {
          // Auto-create destination section so promotion can complete in preview
          get().addSection({ grade: toGrade, section: toSection, capacity: 45 });
        }
        const dest = findSection(get().sections, toGrade, toSection);
        if (!dest) return false;

        const movers = get().students.filter(
          (s) =>
            ids.includes(s.id) &&
            s.certificateEligible &&
            s.grade === fromGrade &&
            s.section === fromSection,
        );
        if (movers.length === 0) {
          get().notify('No eligible students selected.', 'warn');
          return false;
        }
        if (dest.enrolled + movers.length > dest.capacity) {
          get().notify(
            `Destination capacity exceeded (${dest.enrolled}/${dest.capacity}). Free seats or raise capacity.`,
            'warn',
          );
          return false;
        }

        const batch: PromoteBatch = {
          id: `promo-${Date.now()}`,
          at: Date.now(),
          fromGrade,
          fromSection,
          toGrade,
          toSection,
          students: movers.map((s) => ({ id: s.id, grade: s.grade, section: s.section })),
        };

        const moverIds = new Set(movers.map((m) => m.id));
        set((state) => ({
          students: state.students.map((s) =>
            moverIds.has(s.id)
              ? { ...s, grade: toGrade, section: toSection, certificateEligible: false }
              : s,
          ),
          sections: state.sections.map((sec) => {
            if (sec.grade === fromGrade && sec.section === fromSection && !sec.archived) {
              const leaving = movers.length;
              return {
                ...sec,
                enrolled: Math.max(0, sec.enrolled - leaving),
                active: Math.max(0, sec.active - movers.filter((m) => m.status === 'Active').length),
              };
            }
            if (sec.id === dest.id) {
              return {
                ...sec,
                enrolled: sec.enrolled + movers.length,
                active: sec.active + movers.filter((m) => m.status === 'Active').length,
              };
            }
            return sec;
          }),
          promoteHistory: [batch, ...state.promoteHistory].slice(0, 10),
        }));
        get().notify(`Promoted ${movers.length} student${movers.length === 1 ? '' : 's'}.`);
        return true;
      },

      undoLastPromotion: () => {
        const batch = get().promoteHistory[0];
        if (!batch) {
          get().notify('No promotion batch to undo.', 'warn');
          return false;
        }
        const ageMs = Date.now() - batch.at;
        const windowMs = 24 * 60 * 60 * 1000;
        if (ageMs > windowMs) {
          get().notify('Reversal window expired (24 hours).', 'warn');
          return false;
        }
        const ids = new Set(batch.students.map((s) => s.id));
        set((state) => ({
          students: state.students.map((s) => {
            const prior = batch.students.find((p) => p.id === s.id);
            return prior
              ? {
                  ...s,
                  grade: prior.grade,
                  section: prior.section,
                  certificateEligible: true,
                }
              : s;
          }),
          sections: state.sections.map((sec) => {
            if (
              sec.grade === batch.toGrade &&
              sec.section === batch.toSection &&
              !sec.archived
            ) {
              return {
                ...sec,
                enrolled: Math.max(0, sec.enrolled - batch.students.length),
              };
            }
            if (
              sec.grade === batch.fromGrade &&
              sec.section === batch.fromSection &&
              !sec.archived
            ) {
              return { ...sec, enrolled: sec.enrolled + batch.students.length };
            }
            return sec;
          }),
          promoteHistory: state.promoteHistory.slice(1),
        }));
        get().notify(`Undid promotion of ${batch.students.length} student(s).`);
        return true;
      },

      addTeacher: ({ name, email, mobile }) => {
        if (!name.trim() || !email.trim()) {
          get().notify('Name and email are required.', 'warn');
          return false;
        }
        const teacher: TeacherRow = {
          id: nextTeacherId(get().teachers),
          name: name.trim(),
          email: email.trim().toLowerCase(),
          mobile: mobile.trim() || '—',
          status: 'Invitation Sent',
          assignments: [],
          academicYear: get().academicYear,
        };
        set((state) => ({ teachers: [teacher, ...state.teachers] }));
        get().notify(`Invite sent to ${teacher.name} (72h activation window).`);
        return true;
      },

      assignTeacherSections: (teacherId, assignments) => {
        const teacher = get().teachers.find((t) => t.id === teacherId);
        if (!teacher) return;
        set((state) => {
          const prev = teacher.assignments;
          const next = assignments;
          return {
            teachers: state.teachers.map((t) =>
              t.id === teacherId ? { ...t, assignments: next } : t,
            ),
            sections: state.sections.map((sec) => {
              const label = sectionLabel(sec.grade, sec.section);
              let teachers = sec.teachers.filter((n) => n !== teacher.name);
              if (next.includes(label)) teachers = [...teachers, teacher.name];
              // Drop if previously assigned but removed
              if (prev.includes(label) && !next.includes(label)) {
                teachers = teachers.filter((n) => n !== teacher.name);
              }
              return { ...sec, teachers: Array.from(new Set(teachers)) };
            }),
          };
        });
        get().notify(`Assignments updated for ${teacher.name}.`);
      },

      resendTeacherInvite: (teacherId) => {
        const teacher = get().teachers.find((t) => t.id === teacherId);
        if (!teacher) return false;
        if (teacher.status === 'Account Activated') {
          get().notify('Account already activated — invite not needed.', 'warn');
          return false;
        }
        set((state) => ({
          teachers: state.teachers.map((t) =>
            t.id === teacherId ? { ...t, status: 'Invitation Sent' } : t,
          ),
        }));
        get().notify(`Invite resent to ${teacher.email}.`);
        return true;
      },

      toggleTeacherActive: (teacherId) => {
        const teacher = get().teachers.find((t) => t.id === teacherId);
        if (!teacher) return false;
        if (teacher.status === 'Invitation Sent' || teacher.status === 'Invitation Expired') {
          get().notify('Activate via invite first.', 'warn');
          return false;
        }
        const next =
          teacher.status === 'Account Activated' ? 'Account Deactivated' : 'Account Activated';
        set((state) => ({
          teachers: state.teachers.map((t) =>
            t.id === teacherId ? { ...t, status: next } : t,
          ),
        }));
        get().notify(`${teacher.name} is now ${next}.`);
        return true;
      },
    }),
    {
      name: 'edinnoverse.schoolAdmin.store',
      skipHydration: true,
      partialize: (state) => ({
        academicYear: state.academicYear,
        sections: state.sections,
        students: state.students,
        teachers: state.teachers,
        promoteHistory: state.promoteHistory,
      }),
    },
  ),
);

/** Scale dashboard mock numbers by year + activity window for preview filters. */
export function getDashboardView(year: string, rangeDays: string) {
  const yearFactor =
    year === SA_ACADEMIC_YEARS[0] ? 1 : year === SA_ACADEMIC_YEARS[1] ? 0.82 : 0.64;
  const rangeFactor =
    rangeDays === '7' ? 0.28 : rangeDays === 'custom' ? 0.55 : 1;

  const scale = (n: number) => Math.max(0, Math.round(n * yearFactor * (rangeDays === '30' ? 1 : rangeFactor)));
  const scaleYearOnly = (n: number) => Math.max(0, Math.round(n * yearFactor));

  return {
    ...dashboardMock,
    academicYear: year,
    inviteTotal: scaleYearOnly(dashboardMock.inviteTotal),
    classCodeTotal: scaleYearOnly(dashboardMock.classCodeTotal),
    activeStudents: scale(dashboardMock.activeStudents),
    inactiveStudents: scale(dashboardMock.inactiveStudents),
    certificatesTotal: scaleYearOnly(dashboardMock.certificatesTotal),
    platform: {
      videos: scale(dashboardMock.platform.videos),
      watchMins: scale(dashboardMock.platform.watchMins),
      ebooks: scale(dashboardMock.platform.ebooks),
      diy: scale(dashboardMock.platform.diy),
      assessments: scale(dashboardMock.platform.assessments),
    },
    daily: {
      ...dashboardMock.daily,
      diy: scale(dashboardMock.daily.diy),
      active: scale(dashboardMock.daily.active),
      inactive: scale(dashboardMock.daily.inactive),
      platformHours: scale(dashboardMock.daily.platformHours),
      videoMins: scale(dashboardMock.daily.videoMins),
      dayLabel:
        rangeDays === '7'
          ? 'Last 7 days (rolling)'
          : rangeDays === 'custom'
            ? 'Custom range (preview sample)'
            : dashboardMock.daily.dayLabel,
    },
    domains: dashboardMock.domains.map((d) => ({
      ...d,
      students: scaleYearOnly(d.students),
      usageMins: scale(d.usageMins),
      diy: scale(d.diy),
    })),
    certificatesByClass: dashboardMock.certificatesByClass.map((c) => ({
      ...c,
      count: scaleYearOnly(c.count),
    })),
    enrolmentByClass: dashboardMock.enrolmentByClass.map((r) => ({
      ...r,
      invite: scaleYearOnly(r.invite),
      classCode: scaleYearOnly(r.classCode),
    })),
    activityByClass: dashboardMock.activityByClass.map((r) => ({
      ...r,
      active: scale(r.active),
      inactive: scale(r.inactive),
      neverLoggedIn: scale(r.neverLoggedIn),
    })),
    videoByClass: dashboardMock.videoByClass.map((r) => ({
      ...r,
      videos: scale(r.videos),
      watchMins: scale(r.watchMins),
      activeStudents: scale(r.activeStudents),
      avgMins: r.avgMins,
    })),
  };
}
