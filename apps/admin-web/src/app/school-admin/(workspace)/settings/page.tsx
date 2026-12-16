'use client';

import { SaPageHeader, SaPanel } from '@/components/school-admin/SaUi';
import { useSchoolAdminRbacStore } from '@/lib/school-admin-rbac-store';
import { useSchoolAdminStore } from '@/lib/school-admin-store';

export default function SchoolAdminSettingsPage() {
  const academicYear = useSchoolAdminStore((s) => s.academicYear);
  const resetDemoData = useSchoolAdminStore((s) => s.resetDemoData);
  const resetRbacPreview = useSchoolAdminRbacStore((s) => s.resetPreviewData);

  return (
    <div>
      <SaPageHeader
        title="Settings"
        description="School Admin preferences and preview tools for this workspace."
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <SaPanel>
          <h2 className="text-[17px] font-bold text-[#1A4B7C]">School context</h2>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#6B8299]">
            Active academic year in the local preview store: <strong>{academicYear}</strong>
          </p>
          <p className="mt-3 text-[12.5px] leading-relaxed text-[#6B8299]">
            Risk thresholds (Progress vs grade average, Assessment 40/20, Activity 7/14 days) follow
            the School Learning Dashboard specification. Live LMS configuration will replace mock
            values when school-admin APIs are connected.
          </p>
        </SaPanel>
        <SaPanel>
          <h2 className="text-[17px] font-bold text-[#1A4B7C]">Demo data</h2>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#6B8299]">
            Reset students, teachers, sections, and User Management preview roles/users without
            affecting real LMS accounts.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => resetDemoData()}
              className="inline-flex h-9 items-center rounded-lg bg-[#1A4B7C] px-4 text-[13px] font-bold text-white transition hover:bg-[#123B6D]"
            >
              Reset demo data
            </button>
            <button
              type="button"
              onClick={() => resetRbacPreview()}
              className="inline-flex h-9 items-center rounded-lg border border-[#D7E6F0] bg-white px-4 text-[13px] font-bold text-[#3D5A73] transition hover:border-[#B9D0DE]"
            >
              Reset User Management
            </button>
          </div>
        </SaPanel>
      </div>
    </div>
  );
}
