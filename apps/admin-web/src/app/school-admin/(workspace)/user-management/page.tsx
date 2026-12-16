'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Shield, Users } from 'lucide-react';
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
import { canRead, canWrite, resolveSchoolAdminActor } from '@/lib/school-admin-access';
import type { SaCatalogModule, SaManagedUser, SaSchoolRole } from '@/lib/school-admin-rbac';
import type { SaModuleInput } from '@/lib/school-admin-rbac-api';
import {
  getAssignableRoles,
  useSchoolAdminRbacStore,
} from '@/lib/school-admin-rbac-store';
import { cn } from '@/lib/utils';

type Tab = 'roles' | 'users';

type DraftModule = SaCatalogModule & { canRead: boolean; canWrite: boolean };

function selectedModules(drafts: DraftModule[]): SaModuleInput[] {
  return drafts
    .filter((mod) => !mod.isExclusive && (mod.canRead || mod.canWrite))
    .map((mod) => ({
      module_code: mod.moduleCode,
      can_read: mod.canRead,
      can_write: mod.canWrite,
    }));
}

const FALLBACK_MODULES: SaCatalogModule[] = [
  ['Dashboard', 'dashboard'],
  ['Teacher Management', 'teachers'],
  ['Student Management', 'students'],
  ['Grade Management', 'grades'],
  ['Classrooms / Sections', 'classrooms'],
  ['Courses', 'courses'],
  ['Profile', 'profile'],
  ['Reports & Exports', 'reports'],
  ['Audit', 'audit'],
].map(([moduleName, moduleCode]) => ({
  moduleName,
  moduleCode,
  readAvailable: true,
  writeAvailable: true,
  isExclusive: false,
}));

FALLBACK_MODULES.push({
  moduleName: 'User Management',
  moduleCode: 'users',
  readAvailable: false,
  writeAvailable: false,
  isExclusive: true,
  note: 'User Management cannot be delegated to custom roles (Principal only).',
});

function formatResendWait(seconds: number): string {
  if (seconds >= 3600) return `${Math.ceil(seconds / 3600)}h`;
  if (seconds >= 60) return `${Math.ceil(seconds / 60)}m`;
  return `${seconds}s`;
}

export default function UserManagementPage() {
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);
  const [canManageRoles, setCanManageRoles] = useState(false);
  const [canManageUsers, setCanManageUsers] = useState(false);
  const [tab, setTab] = useState<Tab>('users');

  const roles = useSchoolAdminRbacStore((s) => s.roles);
  const users = useSchoolAdminRbacStore((s) => s.users);
  const source = useSchoolAdminRbacStore((s) => s.source);
  const hydrateFromApi = useSchoolAdminRbacStore((s) => s.hydrateFromApi);
  const createRole = useSchoolAdminRbacStore((s) => s.createRole);
  const updateRole = useSchoolAdminRbacStore((s) => s.updateRole);
  const setRoleStatus = useSchoolAdminRbacStore((s) => s.setRoleStatus);
  const createUser = useSchoolAdminRbacStore((s) => s.createUser);
  const updateUser = useSchoolAdminRbacStore((s) => s.updateUser);
  const setUserStatus = useSchoolAdminRbacStore((s) => s.setUserStatus);
  const resendUserInvite = useSchoolAdminRbacStore((s) => s.resendUserInvite);
  const loadRoles = useSchoolAdminRbacStore((s) => s.loadRoles);
  const loadModules = useSchoolAdminRbacStore((s) => s.loadModules);
  const loadUsers = useSchoolAdminRbacStore((s) => s.loadUsers);
  const userTotal = useSchoolAdminRbacStore((s) => s.userTotal);
  const userPage = useSchoolAdminRbacStore((s) => s.userPage);
  const userLimit = useSchoolAdminRbacStore((s) => s.userLimit);

  const [roleStatusFilter, setRoleStatusFilter] = useState('all');
  const [userStatusFilter, setUserStatusFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [query, setQuery] = useState('');

  const [roleModal, setRoleModal] = useState<'create' | 'edit' | null>(null);
  const [editingRole, setEditingRole] = useState<SaSchoolRole | null>(null);
  const [roleName, setRoleName] = useState('');
  const [roleDescription, setRoleDescription] = useState('');
  const [draftModules, setDraftModules] = useState<DraftModule[]>([]);
  const [saving, setSaving] = useState(false);

  const [userModal, setUserModal] = useState<'create' | 'edit' | null>(null);
  const [editingUser, setEditingUser] = useState<SaManagedUser | null>(null);
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userMobile, setUserMobile] = useState('');
  const [userRoleId, setUserRoleId] = useState('');

  useEffect(() => {
    const actor = resolveSchoolAdminActor();
    const allowedModules = canRead('users', actor) || canRead('roles', actor);
    if (!allowedModules) {
      router.replace('/school-admin');
      return;
    }
    const canManageUserModule = canWrite('users', actor) || canWrite('roles', actor);
    setCanManageRoles(canManageUserModule);
    setCanManageUsers(canManageUserModule);
    setAllowed(true);
    void hydrateFromApi();
  }, [hydrateFromApi, router]);

  const filteredRoles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return roles.filter((r) => {
      if (roleStatusFilter !== 'all' && r.status !== roleStatusFilter) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q)
      );
    });
  }, [roles, roleStatusFilter, query]);

  const filteredUsers = useMemo(() => {
    if (source === 'api') return users;
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (userStatusFilter === 'invitation_sent' && u.invitationStatus !== 'invitation_sent') return false;
      if (userStatusFilter === 'active' && u.invitationStatus !== 'account_activated') return false;
      if (userStatusFilter === 'inactive' && u.invitationStatus !== null) return false;
      if (roleFilter !== 'all' && u.roleId !== roleFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.roleName || '').toLowerCase().includes(q) ||
        (u.mobile || '').toLowerCase().includes(q)
      );
    });
  }, [users, userStatusFilter, roleFilter, query, source]);

  useEffect(() => {
    if (source !== 'api' || tab !== 'users') return undefined;
    const timer = window.setTimeout(() => {
      void loadUsers({
        page: 1,
        search: query,
        status:
          userStatusFilter === 'invitation_sent' ||
          userStatusFilter === 'active' ||
          userStatusFilter === 'inactive'
            ? userStatusFilter
            : undefined,
        roleId: roleFilter === 'all' ? undefined : roleFilter,
      });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [source, tab, query, userStatusFilter, roleFilter, loadUsers]);

  async function draftsFromRole(role: SaSchoolRole | null): Promise<DraftModule[]> {
    let catalog = useSchoolAdminRbacStore.getState().modules;
    if (source === 'api') {
      try {
        catalog = await loadModules();
      } catch {
        catalog = [];
      }
    }
    const grants = new Map((role?.grants ?? []).map((grant) => [grant.moduleCode, grant]));
    const rows = catalog.length ? catalog : FALLBACK_MODULES;
    return rows.map((mod) => {
      const grant = grants.get(mod.moduleCode);
      const locked = mod.isExclusive;
      return {
        ...mod,
        canRead: !locked && Boolean(grant?.canRead),
        canWrite: !locked && Boolean(grant?.canWrite),
      };
    });
  }

  const openCreateRole = () => {
    setEditingRole(null);
    setRoleName('');
    setRoleDescription('');
    setDraftModules([]);
    setRoleModal('create');
    void draftsFromRole(null).then(setDraftModules);
  };

  const openEditRole = (role: SaSchoolRole) => {
    if (role.isSystemRole) return;
    setEditingRole(role);
    setRoleName(role.name);
    setRoleDescription(role.description);
    setDraftModules([]);
    setRoleModal('edit');
    void draftsFromRole(role).then(setDraftModules);
  };

  const openCreateUser = () => {
    setEditingUser(null);
    setUserName('');
    setUserEmail('');
    setUserMobile('');
    const assignable = roles.filter((role) => !role.isSystemRole);
    const preferred = assignable.find((role) => role.status === 'active') ?? assignable[0];
    setUserRoleId(preferred?.id ?? '');
    setUserModal('create');
    void loadRoles();
  };

  const openEditUser = (user: SaManagedUser) => {
    setEditingUser(user);
    setUserName(user.name);
    setUserEmail(user.email);
    setUserMobile(user.mobile);
    setUserRoleId(user.roleId ?? '');
    setUserModal('edit');
    void loadRoles();
  };

  const onSaveRole = async () => {
    setSaving(true);
    try {
      const modules = selectedModules(draftModules);
      const ok =
        roleModal === 'edit' && editingRole
          ? await updateRole({
              id: editingRole.id,
              name: roleName,
              description: roleDescription,
              modules,
            })
          : await createRole({
              name: roleName,
              description: roleDescription,
              modules,
            });
      if (ok) setRoleModal(null);
    } finally {
      setSaving(false);
    }
  };

  const onSaveUser = async () => {
    setSaving(true);
    try {
      const ok =
        userModal === 'edit' && editingUser
          ? await updateUser({
              id: editingUser.id,
              name: userName,
              phone: userMobile,
              roleId: userRoleId,
            })
          : await createUser({
              name: userName,
              email: userEmail,
              mobile: userMobile,
              roleId: userRoleId,
            });
      if (ok) setUserModal(null);
    } finally {
      setSaving(false);
    }
  };

  const userStatusTone = (status: SaManagedUser['status']) => {
    if (status === 'Account Activated') return 'success' as const;
    if (status === 'Account Deactivated') return 'neutral' as const;
    if (status === 'Invitation Expired') return 'danger' as const;
    return 'warn' as const;
  };

  const assignableForForm = roles.filter((role) => !role.isSystemRole);

  if (!allowed) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-[13px] text-[#6B8299]">
        Checking access…
      </div>
    );
  }

  return (
    <div>
      <SaPageHeader
        eyebrow="Principal only"
        title="User Management"
        description="Create custom operational roles and invite school staff with action-level access. This module cannot be delegated to custom roles."
        actions={
          tab === 'roles' ? (
            canManageRoles ? <SaButton onClick={openCreateRole}>Add role</SaButton> : null
          ) : canManageUsers ? (
            <SaButton onClick={openCreateUser}>Add user</SaButton>
          ) : null
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-lg border border-[#D7E6F0] bg-white p-1 shadow-sm">
          {(
            [
              { id: 'users' as const, label: 'Users', icon: Users },
              { id: 'roles' as const, label: 'Roles & Permissions', icon: Shield },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setQuery('');
                }}
                className={cn(
                  'inline-flex h-9 items-center gap-2 rounded-md px-3.5 text-[13px] font-semibold transition',
                  active
                    ? 'bg-[#1A4B7C] text-white'
                    : 'text-[#3D5A73] hover:bg-[#F8FBFE]',
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {tab === 'roles' ? (
        <>
          <SaFilterBar>
            <SaField label="Search">
              <input
                className={cn(saInputClass, 'min-w-[200px]')}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Role name or description"
              />
            </SaField>
            <SaSelect
              label="Status"
              value={roleStatusFilter}
              onChange={setRoleStatusFilter}
              options={[
                { value: 'all', label: 'All' },
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' },
              ]}
            />
          </SaFilterBar>

          <SaPanel>
            <SaTable
              headers={['Role name', 'Users', 'Active', 'Actions']}
              stickyLastColumn
              rows={filteredRoles.map((role) => [
                <div key={`${role.id}-n`}>
                  <p className="font-semibold text-[#1A4B7C]">{role.name}</p>
                  <p className="max-w-xs whitespace-normal text-[11px] text-[#8AA4B8]">
                    {role.description || '—'}
                  </p>
                </div>,
                String(role.usersCount ?? 0),
                <SaBadge
                  key={`${role.id}-s`}
                  tone={role.status === 'active' ? 'success' : 'neutral'}
                >
                  {role.status === 'active' ? 'Active' : 'Inactive'}
                </SaBadge>,
                <div key={`${role.id}-a`} className="flex flex-wrap gap-2">
                  {!role.isSystemRole && canManageRoles ? (
                    <>
                      <SaButton
                        variant="ghost"
                        className="!h-7 !px-2 !text-[12px]"
                        onClick={() => openEditRole(role)}
                      >
                        Edit
                      </SaButton>
                      <SaButton
                        variant="ghost"
                        className="!h-7 !px-2 !text-[12px]"
                        onClick={() =>
                          void setRoleStatus(
                            role.id,
                            role.status === 'active' ? 'inactive' : 'active',
                          )
                        }
                      >
                        {role.status === 'active' ? 'Deactivate' : 'Activate'}
                      </SaButton>
                    </>
                  ) : (
                    <span className="text-[11.5px] text-[#8AA4B8]">View only</span>
                  )}
                </div>,
              ])}
            />
            {filteredRoles.length === 0 ? (
              <p className="mt-4 text-center text-[13px] text-[#8AA4B8]">No roles match filters.</p>
            ) : null}
          </SaPanel>
        </>
      ) : (
        <>
          <SaFilterBar>
            <SaField label="Search">
              <input
                className={cn(saInputClass, 'min-w-[200px]')}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Name, email, or mobile"
              />
            </SaField>
            <SaSelect
              label="Role"
              value={roleFilter}
              onChange={setRoleFilter}
              options={[
                { value: 'all', label: 'All roles' },
                ...getAssignableRoles(roles).map((role) => ({ value: role.id, label: role.name })),
              ]}
            />
            <SaSelect
              label="Status"
              value={userStatusFilter}
              onChange={setUserStatusFilter}
              options={[
                { value: 'all', label: 'All' },
                { value: 'invitation_sent', label: 'Invitation Sent' },
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' },
              ]}
            />
          </SaFilterBar>

          <SaPanel>
            <SaTable
              headers={['User', 'Email', 'Mobile', 'Role', 'Status', 'Actions']}
              stickyLastColumn
              rows={filteredUsers.map((user) => {
                const canResend =
                  user.invitationStatus === 'invitation_sent' || user.invitationStatus === 'expired';
                const resendWait = user.resendAvailableInSeconds ?? 0;
                return [
                  <p key={`${user.id}-n`} className="font-semibold text-[#1A4B7C]">
                    {user.name}
                  </p>,
                  user.email,
                  user.mobile || '—',
                  user.roleName || '—',
                  <SaBadge key={`${user.id}-s`} tone={userStatusTone(user.status)}>
                    {user.invitationStatus == null ? 'Inactive' : user.status}
                  </SaBadge>,
                  <div key={`${user.id}-a`} className="flex flex-wrap items-center gap-2">
                    {canManageUsers ? (
                      <>
                        <SaButton
                          variant="ghost"
                          className="!h-7 !px-2 !text-[12px]"
                          onClick={() => openEditUser(user)}
                        >
                          Edit
                        </SaButton>
                        {canResend ? (
                          <SaButton
                            variant="ghost"
                            className="!h-7 !px-2 !text-[12px]"
                            disabled={resendWait > 0}
                            onClick={() => void resendUserInvite(user.id)}
                          >
                            {resendWait > 0 ? `Resend in ${formatResendWait(resendWait)}` : 'Resend'}
                          </SaButton>
                        ) : null}
                        {user.invitationStatus == null ? (
                          <SaButton
                            variant="ghost"
                            className="!h-7 !px-2 !text-[12px]"
                            onClick={() => void setUserStatus(user.id, true)}
                          >
                            Activate
                          </SaButton>
                        ) : (
                          <SaButton
                            variant="ghost"
                            className="!h-7 !px-2 !text-[12px]"
                            onClick={() => void setUserStatus(user.id, false)}
                          >
                            Deactivate
                          </SaButton>
                        )}
                      </>
                    ) : (
                      <span className="text-[11.5px] text-[#8AA4B8]">View only</span>
                    )}
                  </div>,
                ];
              })}
            />
            {source === 'api' && userTotal > userLimit ? (
              <div className="mt-4 flex items-center justify-between text-[12.5px] text-[#3D5A73]">
                <span>
                  Page {userPage} of {Math.max(1, Math.ceil(userTotal / userLimit))}
                </span>
                <div className="flex gap-2">
                  <SaButton
                    variant="secondary"
                    className="!h-8"
                    disabled={userPage <= 1}
                    onClick={() =>
                      void loadUsers({
                        page: userPage - 1,
                        search: query,
                        roleId: roleFilter === 'all' ? undefined : roleFilter,
                        status:
                          userStatusFilter === 'all'
                            ? undefined
                            : (userStatusFilter as 'invitation_sent' | 'active' | 'inactive'),
                      })
                    }
                  >
                    Previous
                  </SaButton>
                  <SaButton
                    variant="secondary"
                    className="!h-8"
                    disabled={userPage * userLimit >= userTotal}
                    onClick={() =>
                      void loadUsers({
                        page: userPage + 1,
                        search: query,
                        roleId: roleFilter === 'all' ? undefined : roleFilter,
                        status:
                          userStatusFilter === 'all'
                            ? undefined
                            : (userStatusFilter as 'invitation_sent' | 'active' | 'inactive'),
                      })
                    }
                  >
                    Next
                  </SaButton>
                </div>
              </div>
            ) : null}
            {filteredUsers.length === 0 ? (
              <p className="mt-4 text-center text-[13px] text-[#8AA4B8]">No users match filters.</p>
            ) : null}
          </SaPanel>
        </>
      )}

      <SaModal
        open={roleModal !== null}
        size="lg"
        title={roleModal === 'edit' ? 'Edit role' : 'Create custom role'}
        subtitle="Tick Read and Write for each module. User Management stays disabled."
        onClose={() => setRoleModal(null)}
        footer={
          <>
            <SaButton variant="secondary" onClick={() => setRoleModal(null)}>
              Cancel
            </SaButton>
            <SaButton disabled={saving} onClick={() => void onSaveRole()}>
              {saving ? 'Saving…' : roleModal === 'edit' ? 'Save changes' : 'Create role'}
            </SaButton>
          </>
        }
      >
        <div className="space-y-4">
          <SaField label="Role name *">
            <input
              className={saInputClass}
              value={roleName}
              onChange={(e) => setRoleName(e.target.value)}
              placeholder="e.g. Academic Coordinator"
            />
          </SaField>
          <SaField label="Description">
            <textarea
              className={cn(saInputClass, 'h-20 resize-none py-2')}
              value={roleDescription}
              onChange={(e) => setRoleDescription(e.target.value)}
              placeholder="Optional summary of responsibilities"
            />
          </SaField>

          <div>
            <p className="mb-2 text-[11.5px] font-semibold text-[#6B8299]">Modules</p>
            <div className="max-h-[36vh] space-y-2 overflow-y-auto rounded-lg border border-[#D7E6F0] bg-[#F8FBFE] p-3">
              {draftModules.length === 0 ? (
                <p className="text-[12.5px] text-[#8AA4B8]">Loading modules…</p>
              ) : (
                draftModules.map((mod) => {
                  const locked = mod.isExclusive;
                  return (
                    <div key={mod.moduleCode} className="rounded-md border border-[#E4EEF5] bg-white p-3">
                      <p className="text-[13px] font-bold text-[#1A4B7C]">{mod.moduleName}</p>
                      {mod.note ? (
                        <p className="mt-1 text-[11px] text-[#8AA4B8]">{mod.note}</p>
                      ) : null}
                      <div className="mt-2 flex gap-4">
                        <label className={cn('inline-flex items-center gap-2 text-[12.5px] font-medium text-[#3D5A73]', locked && 'opacity-50')}>
                          <input
                            type="checkbox"
                            disabled={locked || !mod.readAvailable}
                            className="h-3.5 w-3.5 rounded border-[#B9D0DE] text-[#1A4B7C]"
                            checked={!locked && mod.canRead}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              setDraftModules((prev) =>
                                prev.map((item) =>
                                  item.moduleCode === mod.moduleCode
                                    ? {
                                        ...item,
                                        canRead: checked,
                                        canWrite: checked ? item.canWrite : false,
                                      }
                                    : item,
                                ),
                              );
                            }}
                          />
                          Read
                        </label>
                        <label className={cn('inline-flex items-center gap-2 text-[12.5px] font-medium text-[#3D5A73]', locked && 'opacity-50')}>
                          <input
                            type="checkbox"
                            disabled={locked || !mod.writeAvailable}
                            className="h-3.5 w-3.5 rounded border-[#B9D0DE] text-[#1A4B7C]"
                            checked={!locked && mod.canWrite}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              setDraftModules((prev) =>
                                prev.map((item) =>
                                  item.moduleCode === mod.moduleCode
                                    ? { ...item, canWrite: checked, canRead: checked ? true : item.canRead }
                                    : item,
                                ),
                              );
                            }}
                          />
                          Write
                        </label>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </SaModal>

      <SaModal
        open={userModal !== null}
        title={userModal === 'edit' ? 'Edit user' : 'Add user'}
        subtitle={
          userModal === 'edit'
            ? 'Name and mobile can change here. Email stays the same. Changing the role replaces the previous custom role.'
            : 'Sends an invitation email. The link works for 72 hours.'
        }
        onClose={() => setUserModal(null)}
        footer={
          <>
            <SaButton variant="secondary" onClick={() => setUserModal(null)}>
              Cancel
            </SaButton>
            <SaButton disabled={saving} onClick={() => void onSaveUser()}>
              {saving ? 'Saving…' : userModal === 'edit' ? 'Save' : 'Send invitation'}
            </SaButton>
          </>
        }
      >
        <div className="space-y-4">
          <SaField label="Name *">
            <input
              className={saInputClass}
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="Full name"
            />
          </SaField>
          <SaField label="Email *">
            <input
              type="email"
              className={saInputClass}
              value={userEmail}
              onChange={(e) => setUserEmail(e.target.value)}
              placeholder="name@school.edu"
              disabled={userModal === 'edit'}
            />
          </SaField>
          <SaField label="Mobile">
            <input
              className={saInputClass}
              value={userMobile}
              onChange={(e) => setUserMobile(e.target.value)}
              placeholder="Optional"
            />
          </SaField>
          <SaField label="Assigned role *">
            <select
              className={saInputClass}
              value={userRoleId}
              onChange={(e) => setUserRoleId(e.target.value)}
            >
              <option value="">Select role</option>
              {assignableForForm.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                  {r.status !== 'active' ? ' (inactive)' : ''}
                </option>
              ))}
            </select>
          </SaField>
          {assignableForForm.length === 0 ? (
            <p className="text-[12px] text-amber-700">
              Create an active custom role before inviting users.
            </p>
          ) : null}
        </div>
      </SaModal>
    </div>
  );
}
