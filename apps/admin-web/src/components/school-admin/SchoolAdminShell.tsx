'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  Bell,
  BookOpen,
  ClipboardList,
  FileSpreadsheet,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  QrCode,
  School,
  Settings,
  Shield,
  UserRound,
  Users,
  UsersRound,
  X,
  type LucideIcon,
} from 'lucide-react';
import {
  exitSchoolAdminPreview,
  readPreviewSession,
  type SchoolAdminPreviewSession,
} from '@/lib/school-admin-auth';
import {
  buildNavItemsFromPermissions,
  resolveSchoolAdminActor,
  type SchoolAdminActor,
} from '@/lib/school-admin-access';
import { performLogout, tokenManager } from '@/lib/auth';
import { cn } from '@/lib/utils';
import { SaButton, SaDrawer, SaToastHost } from '@/components/school-admin/SaUi';
import { useSchoolAdminStore } from '@/lib/school-admin-store';

/** Icons only — labels and visibility come from Login API `role.permission`. */
const MODULE_ICONS: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard,
  grades: School,
  students: Users,
  teachers: UsersRound,
  courses: BookOpen,
  reports: FileSpreadsheet,
  settings: Settings,
  users: Shield,
  roles: Shield,
  classrooms: GraduationCap,
  audit: ClipboardList,
  lab_assets: Package,
  projects: FolderKanban,
  profile: UserRound,
  scan_device_qr: QrCode,
};

const PREVIEW_NOTIFICATIONS = [
  {
    id: 'n1',
    title: 'Promotion window open',
    body: 'Grade 6 → 7 promotion can be reviewed in Student Management.',
    time: '2h ago',
  },
  {
    id: 'n2',
    title: 'Certificate batch ready',
    body: '142 grade-completion certificates are eligible for export.',
    time: 'Yesterday',
  },
  {
    id: 'n3',
    title: 'Students needing intervention',
    body: '118 Needs Attention and 50 At Risk in the last 30 days — review on Dashboard.',
    time: '2 days ago',
  },
];

export function SchoolAdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [session, setSession] = useState<SchoolAdminPreviewSession | null>(null);
  const [actor, setActor] = useState<SchoolAdminActor>({
    roleName: 'School Admin',
    roleSlug: null,
    modulePermissions: [],
    isPreview: false,
  });
  const [displayName, setDisplayName] = useState('School');
  const [notifyOpen, setNotifyOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const toast = useSchoolAdminStore((s) => s.toast);
  const clearToast = useSchoolAdminStore((s) => s.clearToast);
  const academicYear = useSchoolAdminStore((s) => s.academicYear);

  useEffect(() => {
    const preview = readPreviewSession();
    const nextActor = resolveSchoolAdminActor();
    setSession(preview);
    setActor(nextActor);
    const user = !nextActor.isPreview ? tokenManager.getUser() : null;
    setDisplayName(
      (typeof user?.name === 'string' && user.name) ||
        preview?.schoolName ||
        (nextActor.isPreview ? 'Demo School' : 'School'),
    );
    const result = useSchoolAdminStore.persist.rehydrate();
    Promise.resolve(result).finally(() => setHydrated(true));
  }, []);

  // Re-resolve when returning to the tab (e.g. after login in another window).
  useEffect(() => {
    const sync = () => {
      const preview = readPreviewSession();
      const nextActor = resolveSchoolAdminActor();
      setSession(preview);
      setActor(nextActor);
      const user = !nextActor.isPreview ? tokenManager.getUser() : null;
      setDisplayName(
        (typeof user?.name === 'string' && user.name) ||
          preview?.schoolName ||
          (nextActor.isPreview ? 'Demo School' : 'School'),
      );
    };
    window.addEventListener('focus', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('focus', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileNavOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileNavOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [mobileNavOpen]);

  const navItems = buildNavItemsFromPermissions(actor.modulePermissions);

  const renderNavLinks = (onNavigate?: () => void) => {
    if (navItems.length === 0) {
      return (
        <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-4 text-[12px] leading-relaxed text-slate-500">
          No modules available for this role. Sidebar items come from login permissions with read
          access.
        </p>
      );
    }

    return navItems.map((item) => {
      const active = item.exact
        ? pathname === item.href
        : pathname === item.href || pathname.startsWith(`${item.href}/`);
      const Icon = MODULE_ICONS[item.moduleKey] ?? LayoutDashboard;
      return (
        <Link
          key={`${item.moduleKey}-${item.href}`}
          href={item.href}
          onClick={onNavigate}
          className={cn(
            'group flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-semibold transition duration-200',
            active
              ? 'sa-nav-active'
              : 'text-slate-600 hover:-translate-y-0.5 hover:bg-slate-50 hover:text-[var(--sa-sea)]',
          )}
        >
          <span
            className={cn(
              'flex h-9 w-9 items-center justify-center rounded-lg transition duration-200',
              active
                ? 'bg-[#f5a623] text-white'
                : 'bg-sky-50 text-[var(--sa-sea)] group-hover:bg-orange-50 group-hover:text-orange-600',
            )}
          >
            <Icon className="h-4 w-4" />
          </span>
          {item.label}
        </Link>
      );
    });
  };

  const onLogout = () => {
    exitSchoolAdminPreview();
    performLogout();
  };

  const schoolName = displayName;
  const adminName =
    (typeof actor.roleName === 'string' && actor.roleName) ||
    session?.adminName ||
    'School Admin';

  return (
    <div className="sa-app min-h-screen">
      <div className="sa-atmosphere" aria-hidden />
      <div className="relative z-10 flex min-h-screen">
        <aside className="sa-sidebar sticky top-0 hidden h-screen w-[280px] shrink-0 flex-col px-4 py-6 lg:flex">
          <div className="mb-7 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
              School Admin
            </p>
          </div>

          <nav className="flex flex-1 flex-col gap-1.5">{renderNavLinks()}</nav>

          <div className="mt-auto space-y-3 rounded-lg border border-slate-200 bg-white p-3.5 shadow-sm">
            <div className="flex items-start gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1a2b8c] text-white">
                <GraduationCap className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-bold text-[#1A4B7C]">{schoolName}</p>
                <p className="text-[11.5px] text-[#8AA4B8]">
                  {session?.academicYear ?? academicYear}
                </p>
              </div>
            </div>
            <div className="rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-[11px] font-semibold leading-snug text-orange-800">
              Empowering Future Ready Learners
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#f5a623] px-3 py-2.5 text-[12px] font-bold text-white transition hover:bg-orange-600"
            >
              <LogOut className="h-3.5 w-3.5" />
              Exit
            </button>
          </div>
        </aside>

        <div className="sa-main flex min-w-0 flex-1 flex-col">
          <header className="sa-topbar sticky top-0 z-20 flex items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-2.5 lg:hidden">
              <button
                type="button"
                aria-label={mobileNavOpen ? 'Close modules menu' : 'Open modules menu'}
                aria-expanded={mobileNavOpen}
                aria-controls="sa-mobile-nav"
                onClick={() => setMobileNavOpen((open) => !open)}
                className="sa-icon-btn inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[var(--sa-ink)]"
              >
                {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--sa-muted)]">
                  School Admin
                </p>
              </div>
            </div>
            <div className="hidden min-w-0 lg:block">
              <p className="text-[15px] font-bold text-[#1A4B7C]">
                Welcome back, {schoolName}
              </p>
              <p className="mt-0.5 text-[11.5px] font-medium text-[#8AA4B8]">
                Signed in as {adminName} · Academic year {session?.academicYear ?? academicYear}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                aria-label="Notifications"
                onClick={() => setNotifyOpen(true)}
                className="sa-icon-btn relative inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--sa-ink)]"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[var(--sa-ember)] ring-2 ring-white" />
              </button>
              <button
                type="button"
                aria-label="Profile"
                onClick={() => setProfileOpen(true)}
                className="sa-icon-btn inline-flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3 text-[var(--sa-ink)]"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#f5a623] text-white">
                  <UserRound className="h-3.5 w-3.5" />
                </span>
                <span className="hidden text-xs font-bold sm:inline">{adminName.split(' ')[0]}</span>
              </button>
            </div>
          </header>

          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
            {hydrated ? (
              children
            ) : (
              <div className="sa-panel-surface rounded-lg p-8 text-[12.5px] text-[#6B8299]">
                Loading school admin workspace…
              </div>
            )}
          </main>
        </div>
      </div>

      {mobileNavOpen ? (
        <div className="fixed inset-0 z-[90] lg:hidden" role="dialog" aria-modal="true">
          <button
            type="button"
            className="absolute inset-0 bg-[var(--sa-ink)]/45 backdrop-blur-sm"
            aria-label="Close modules menu"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside
            id="sa-mobile-nav"
            className="sa-sidebar relative flex h-full w-[min(300px,88vw)] flex-col px-4 py-5 shadow-2xl"
          >
            <div className="mb-5 flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
                  School Admin
                </p>
              </div>
              <button
                type="button"
                aria-label="Close modules menu"
                onClick={() => setMobileNavOpen(false)}
                className="rounded-lg p-2 text-[var(--sa-muted)] hover:bg-[var(--sa-wash)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex flex-1 flex-col gap-1.5 overflow-y-auto">
              {renderNavLinks(() => setMobileNavOpen(false))}
            </nav>

            <div className="mt-4 space-y-3 rounded-lg border border-slate-200 bg-white p-3.5 shadow-sm">
              <div className="flex items-start gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1a2b8c] text-white">
                  <GraduationCap className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-bold text-[#1A4B7C]">{schoolName}</p>
                  <p className="text-[11.5px] text-[#8AA4B8]">
                    {session?.academicYear ?? academicYear}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  onLogout();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#f5a623] px-3 py-2.5 text-[12px] font-bold text-white transition hover:bg-orange-600"
              >
                <LogOut className="h-3.5 w-3.5" />
                Exit
              </button>
            </div>
          </aside>
        </div>
      ) : null}

      <SaDrawer
        open={notifyOpen}
        title="Notifications"
        subtitle="School ops alerts · preview sample"
        onClose={() => setNotifyOpen(false)}
      >
        <ul className="m-0 list-none space-y-3 p-0">
          {PREVIEW_NOTIFICATIONS.map((n) => (
            <li
              key={n.id}
              className="rounded-lg border border-[var(--sa-line)] bg-[var(--sa-wash)]/70 px-4 py-3"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="m-0 text-[13px] font-bold text-[#1A4B7C]">{n.title}</p>
                <span className="shrink-0 text-[11px] font-semibold text-[#8AA4B8]">
                  {n.time}
                </span>
              </div>
              <p className="mt-1 text-[12.5px] leading-relaxed text-[#6B8299]">{n.body}</p>
            </li>
          ))}
        </ul>
      </SaDrawer>

      <SaDrawer
        open={profileOpen}
        title="Profile"
        subtitle="School admin account"
        onClose={() => setProfileOpen(false)}
      >
        <div className="rounded-lg border border-[var(--sa-line)] bg-[var(--sa-wash)]/70 p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#f5a623] text-white">
              <UserRound className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[17px] font-bold text-[#1A4B7C]">{adminName}</p>
              <p className="text-[12.5px] text-[#6B8299]">{schoolName}</p>
            </div>
          </div>
          <dl className="mt-4 space-y-2 text-[12.5px]">
            <div className="flex justify-between gap-3">
              <dt className="text-[#8AA4B8]">Role</dt>
              <dd className="font-semibold text-[#1A4B7C]">School Admin</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[#8AA4B8]">Academic year</dt>
              <dd className="font-semibold text-[#1A4B7C]">
                {session?.academicYear ?? academicYear}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[#8AA4B8]">Mode</dt>
              <dd className="font-semibold text-[var(--sa-ember)]">Preview</dd>
            </div>
          </dl>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <SaButton
            variant="secondary"
            onClick={() => {
              setProfileOpen(false);
              router.push('/school-admin/students');
            }}
          >
            Student directory
          </SaButton>
          <SaButton variant="primary" onClick={onLogout}>
            <LogOut className="h-4 w-4" />
            Exit preview
          </SaButton>
        </div>
      </SaDrawer>

      <SaToastHost message={toast?.message ?? null} onDismiss={clearToast} />
    </div>
  );
}
