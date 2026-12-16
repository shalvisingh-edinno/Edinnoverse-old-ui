'use client';

import { useRouter } from 'next/navigation';
import { enterSchoolAdminPreview } from '@/lib/school-admin-auth';
import { SaButton } from '@/components/school-admin/SaUi';

export default function SchoolAdminGatePage() {
  const router = useRouter();

  const enter = () => {
    enterSchoolAdminPreview();
    router.replace('/school-admin');
  };

  return (
    <div className="sa-app relative min-h-screen overflow-hidden">
      <div className="sa-atmosphere" aria-hidden />
      <div className="relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-6 py-16">
        <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#D7E6F0] bg-[#F8FBFE] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#3D5A73]">
              Edinnoverse · School Admin Platform
            </p>
            <h1 className="max-w-xl text-[34px] font-extrabold leading-tight tracking-tight text-[#1A4B7C] sm:text-[42px]">
              Manage your school learning journey in one place.
            </h1>
            <p className="mt-4 max-w-lg text-[13.5px] leading-relaxed text-[#6B8299]">
              Enrolment, grades, teachers, student progress, certificates, and course preview —
              designed for school administrators. Backend school-admin RBAC is still landing, so
              this build opens in a safe preview mode with PRD-shaped mock data.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <SaButton onClick={enter}>Enter School Admin Preview</SaButton>
              <SaButton
                variant="secondary"
                onClick={() => {
                  window.location.href = '/login';
                }}
              >
                Use real login (when ready)
              </SaButton>
            </div>
          </div>

          <div className="sa-panel-surface rounded-lg p-6">
            <p className="text-[11.5px] font-semibold text-[#6B8299]">Included modules</p>
            <ul className="mt-3 space-y-2.5 text-[12.5px] text-[#1A4B7C]">
              {[
                'Dashboard — enrolment, activity, platform usage, certificates, daily & domain trends',
                'Grade Management — sections, capacity, class codes, archive',
                'Student Management — directory, invite, bulk upload, transfer, promotion',
                'Teacher Management — invite, assign grades/sections',
                'Courses — student preview mode (no progress saved)',
                'Reports & Exports — Excel-ready filtered extracts',
              ].map((item) => (
                <li
                  key={item}
                  className="flex gap-3 rounded-lg border border-[#D7E6F0] bg-[#F8FBFE] px-4 py-3"
                >
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#F5A623]" />
                  <span className="font-medium leading-snug">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
