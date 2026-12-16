'use client';

import { SaPageHeader, SaPanel } from '@/components/school-admin/SaUi';
import { ModuleAccessGate } from '@/components/school-admin/ModuleAccessGate';

export function ModulePlaceholderPage({
  moduleKey,
  title,
  description,
}: {
  moduleKey: string;
  title: string;
  description?: string;
}) {
  return (
    <ModuleAccessGate moduleKey={moduleKey}>
      <div className="space-y-5">
        <SaPageHeader title={title} description={description ?? 'This module is available for your role.'} />
        <SaPanel className="p-6 text-sm text-slate-600">
          Content for <span className="font-semibold text-slate-800">{title}</span> will appear here.
          Write actions are controlled by <code className="rounded bg-slate-100 px-1">wr_permission</code> for
          module key <code className="rounded bg-slate-100 px-1">{moduleKey}</code>.
        </SaPanel>
      </div>
    </ModuleAccessGate>
  );
}
