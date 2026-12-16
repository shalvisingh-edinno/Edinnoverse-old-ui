'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  isRbacApiAvailable,
  schoolAdminRbacApi,
  type SaModuleInput,
} from '@/lib/school-admin-rbac-api';
import type {
  SaCatalogModule,
  SaManagedUser,
  SaSchoolRole,
  SaUserListQuery,
} from '@/lib/school-admin-rbac';
import { useSchoolAdminStore } from '@/lib/school-admin-store';

function notify(message: string, tone: 'ok' | 'warn' = 'ok') {
  useSchoolAdminStore.getState().notify(message, tone);
}

function nowIso() {
  return new Date().toISOString();
}

function seedRoles(): SaSchoolRole[] {
  const ts = nowIso();
  return [
    {
      id: 'role-sys-principal',
      name: 'School Admin',
      description: 'Principal — full school access including User Management (system role).',
      status: 'active',
      isSystemRole: true,
      permissions: [],
      grants: [],
      usersCount: 0,
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: 'role-coord',
      name: 'Academic Coordinator',
      description: 'Oversees grades, students, and reports without teacher invites.',
      status: 'active',
      isSystemRole: false,
      permissions: ['dashboard.read', 'grades.read', 'students.read', 'reports.read'],
      grants: [],
      usersCount: 1,
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: 'role-it',
      name: 'IT Admin',
      description: 'Teacher accounts and course mapping support.',
      status: 'active',
      isSystemRole: false,
      permissions: ['dashboard.read', 'teachers.read', 'courses.read'],
      grants: [],
      usersCount: 1,
      createdAt: ts,
      updatedAt: ts,
    },
  ];
}

function seedUsers(): SaManagedUser[] {
  const ts = nowIso();
  return [
    {
      id: 'umu-01',
      name: 'Priya Sharma',
      email: 'priya.coordinator@demo.school',
      mobile: '+91 98765 43210',
      roleId: 'role-coord',
      roleName: 'Academic Coordinator',
      status: 'Account Activated',
      invitationStatus: 'account_activated',
      resendAvailableInSeconds: 0,
      isActive: true,
      invitedAt: ts,
      updatedAt: ts,
    },
    {
      id: 'umu-02',
      name: 'Rahul Mehta',
      email: 'rahul.it@demo.school',
      mobile: '+91 91234 56780',
      roleId: 'role-it',
      roleName: 'IT Admin',
      status: 'Invitation Sent',
      invitationStatus: 'invitation_sent',
      resendAvailableInSeconds: 0,
      isActive: false,
      invitedAt: ts,
      updatedAt: ts,
    },
  ];
}

type RbacState = {
  roles: SaSchoolRole[];
  users: SaManagedUser[];
  modules: SaCatalogModule[];
  userTotal: number;
  userPage: number;
  userLimit: number;
  loading: boolean;
  source: 'preview' | 'api';
  lastSyncedAt: string | null;
  hydrateFromApi: () => Promise<void>;
  loadRoles: () => Promise<void>;
  loadModules: () => Promise<SaCatalogModule[]>;
  loadUsers: (query?: SaUserListQuery) => Promise<void>;
  createRole: (input: {
    name: string;
    description: string;
    modules: SaModuleInput[];
  }) => Promise<boolean>;
  updateRole: (input: {
    id: string;
    name: string;
    description: string;
    modules: SaModuleInput[];
  }) => Promise<boolean>;
  setRoleStatus: (id: string, status: 'active' | 'inactive') => Promise<boolean>;
  createUser: (input: {
    name: string;
    email: string;
    mobile: string;
    roleId: string;
  }) => Promise<boolean>;
  updateUser: (input: {
    id: string;
    name: string;
    phone: string;
    roleId: string;
  }) => Promise<boolean>;
  setUserStatus: (id: string, activate: boolean) => Promise<boolean>;
  resendUserInvite: (id: string) => Promise<boolean>;
  resetPreviewData: () => void;
};

export const useSchoolAdminRbacStore = create<RbacState>()(
  persist(
    (set, get) => ({
      roles: seedRoles(),
      users: seedUsers(),
      modules: [],
      userTotal: 2,
      userPage: 1,
      userLimit: 20,
      loading: false,
      source: 'preview',
      lastSyncedAt: null,

      hydrateFromApi: async () => {
        if (!isRbacApiAvailable()) {
          set({ source: 'preview' });
          return;
        }
        set({ loading: true });
        try {
          const [roles, page] = await Promise.all([
            schoolAdminRbacApi.listRoles(),
            schoolAdminRbacApi.listUsers({ page: 1, limit: get().userLimit }),
          ]);
          set({
            roles,
            users: page.items,
            userTotal: page.total,
            userPage: page.page,
            userLimit: page.limit,
            source: 'api',
            lastSyncedAt: nowIso(),
            loading: false,
          });
        } catch (err) {
          set({ loading: false, source: 'api', roles: [], users: [], userTotal: 0 });
          notify(err instanceof Error ? err.message : 'Could not load User Management.', 'warn');
        }
      },

      loadRoles: async () => {
        if (!isRbacApiAvailable()) return;
        const roles = await schoolAdminRbacApi.listRoles();
        set({ roles, source: 'api' });
      },

      loadModules: async () => {
        if (!isRbacApiAvailable()) return get().modules;
        const modules = await schoolAdminRbacApi.listModules();
        set({ modules });
        return modules;
      },

      loadUsers: async (query) => {
        if (!isRbacApiAvailable()) return;
        set({ loading: true });
        try {
          const page = await schoolAdminRbacApi.listUsers({
            page: query?.page ?? get().userPage,
            limit: query?.limit ?? get().userLimit,
            search: query?.search,
            status: query?.status,
            roleId: query?.roleId,
          });
          set({
            users: page.items,
            userTotal: page.total,
            userPage: page.page,
            userLimit: page.limit,
            source: 'api',
            loading: false,
          });
        } catch (err) {
          set({ loading: false });
          notify(err instanceof Error ? err.message : 'Could not load users.', 'warn');
        }
      },

      createRole: async ({ name, description, modules }) => {
        const trimmed = name.trim();
        if (trimmed.length < 2) {
          notify('Role name must be at least 2 characters.', 'warn');
          return false;
        }
        if (!modules.some((mod) => mod.can_read || mod.can_write)) {
          notify('Select at least one module permission', 'warn');
          return false;
        }
        const duplicate = get().roles.some(
          (r) => r.name.toLowerCase() === trimmed.toLowerCase() && !r.isSystemRole,
        );
        if (duplicate) {
          notify('A role with this name already exists in this school.', 'warn');
          return false;
        }

        if (isRbacApiAvailable()) {
          try {
            await schoolAdminRbacApi.createRole({
              name: trimmed,
              description,
              modules,
            });
            const roles = await schoolAdminRbacApi.listRoles();
            set({ roles, source: 'api' });
            notify(`Role “${trimmed}” created.`);
            return true;
          } catch (err) {
            notify(err instanceof Error ? err.message : 'Failed to create role.', 'warn');
            return false;
          }
        }

        const role: SaSchoolRole = {
          id: `role-${Date.now()}`,
          name: trimmed,
          description: description.trim(),
          status: 'active',
          isSystemRole: false,
          permissions: [],
          grants: [],
          usersCount: 0,
          createdAt: nowIso(),
          updatedAt: nowIso(),
        };
        set((s) => ({ roles: [role, ...s.roles] }));
        notify(`Role “${trimmed}” created (preview).`);
        return true;
      },

      updateRole: async ({ id, name, description, modules }) => {
        const existing = get().roles.find((r) => r.id === id);
        if (!existing) return false;
        if (existing.isSystemRole) {
          notify('System roles cannot be edited.', 'warn');
          return false;
        }
        const trimmed = name.trim();
        if (trimmed.length < 2) {
          notify('Role name must be at least 2 characters.', 'warn');
          return false;
        }
        if (!modules.some((mod) => mod.can_read || mod.can_write)) {
          notify('Select at least one module permission', 'warn');
          return false;
        }
        const duplicate = get().roles.some(
          (r) =>
            r.id !== id &&
            !r.isSystemRole &&
            r.name.toLowerCase() === trimmed.toLowerCase(),
        );
        if (duplicate) {
          notify('A role with this name already exists in this school.', 'warn');
          return false;
        }

        if (isRbacApiAvailable()) {
          try {
            await schoolAdminRbacApi.updateRole(id, {
              name: trimmed,
              description,
              modules,
            });
            const roles = await schoolAdminRbacApi.listRoles();
            set({ roles, source: 'api' });
            notify(`Role “${trimmed}” updated.`);
            return true;
          } catch (err) {
            notify(err instanceof Error ? err.message : 'Failed to update role.', 'warn');
            return false;
          }
        }

        set((s) => ({
          roles: s.roles.map((r) =>
            r.id === id
              ? {
                  ...r,
                  name: trimmed,
                  description: description.trim(),
                  grants: [],
                  updatedAt: nowIso(),
                }
              : r,
          ),
        }));
        notify(`Role “${trimmed}” updated (preview).`);
        return true;
      },

      setRoleStatus: async (id, status) => {
        const existing = get().roles.find((r) => r.id === id);
        if (!existing) return false;
        if (existing.isSystemRole) {
          notify('System roles cannot be deactivated.', 'warn');
          return false;
        }

        if (isRbacApiAvailable()) {
          try {
            await schoolAdminRbacApi.setRoleStatus(id, status === 'active');
            const roles = await schoolAdminRbacApi.listRoles();
            set({ roles, source: 'api' });
            notify(
              status === 'active'
                ? `Role “${existing.name}” activated.`
                : `Role “${existing.name}” deactivated — reassign or deactivate existing users.`,
            );
            return true;
          } catch (err) {
            notify(err instanceof Error ? err.message : 'Failed to update role status.', 'warn');
            return false;
          }
        }

        set((s) => ({
          roles: s.roles.map((r) =>
            r.id === id ? { ...r, status, updatedAt: nowIso() } : r,
          ),
        }));
        notify(
          status === 'active'
            ? `Role “${existing.name}” activated (preview).`
            : `Role “${existing.name}” deactivated (preview). Existing users must be reassigned manually.`,
        );
        return true;
      },

      createUser: async ({ name, email, mobile, roleId }) => {
        const trimmedName = name.trim();
        const trimmedEmail = email.trim().toLowerCase();
        if (!trimmedName || !trimmedEmail) {
          notify('Name and email are required.', 'warn');
          return false;
        }
        if (!roleId) {
          notify('Select an active custom role.', 'warn');
          return false;
        }
        const role = get().roles.find((r) => r.id === roleId);
        if (!role || role.isSystemRole || role.status !== 'active') {
          notify('Only active custom roles can be assigned.', 'warn');
          return false;
        }
        if (isRbacApiAvailable()) {
          try {
            const invited = await schoolAdminRbacApi.inviteUser({
              name: trimmedName,
              email: trimmedEmail,
              mobile,
              roleId,
            });
            await get().loadUsers({ page: 1 });
            const extra =
              !invited.emailSent && invited.inviteWebLink
                ? ` Copy link: ${invited.inviteWebLink}`
                : '';
            notify(`${invited.message}${extra}`, invited.emailSent ? 'ok' : 'warn');
            return true;
          } catch (err) {
            notify(err instanceof Error ? err.message : 'Failed to send invitation.', 'warn');
            return false;
          }
        }

        const user: SaManagedUser = {
          id: `umu-${Date.now()}`,
          name: trimmedName,
          email: trimmedEmail,
          mobile: mobile.trim(),
          roleId,
          roleName: role.name,
          status: 'Invitation Sent',
          invitationStatus: 'invitation_sent',
          resendAvailableInSeconds: 0,
          isActive: false,
          invitedAt: nowIso(),
          updatedAt: nowIso(),
        };
        set((s) => ({ users: [user, ...s.users] }));
        notify(`Invitation sent to ${trimmedEmail} (preview · 72-hour window).`);
        return true;
      },

      updateUser: async ({ id, name, phone, roleId }) => {
        const existing = get().users.find((u) => u.id === id);
        if (!existing) return false;
        const trimmedName = name.trim();
        if (trimmedName.length < 2) {
          notify('Name must be at least 2 characters.', 'warn');
          return false;
        }
        const role = get().roles.find((r) => r.id === roleId);
        if (!role || role.isSystemRole) {
          notify('Assign an active custom role.', 'warn');
          return false;
        }
        if (role.status !== 'active' && roleId !== existing.roleId) {
          notify('Cannot assign an inactive role.', 'warn');
          return false;
        }

        if (isRbacApiAvailable()) {
          try {
            await schoolAdminRbacApi.updateUser(id, {
              name: trimmedName,
              phone: phone.trim(),
            });
            if (roleId && roleId !== existing.roleId) {
              await schoolAdminRbacApi.assignRole(id, roleId);
            }
            await get().loadUsers();
            notify(`User “${trimmedName}” updated.`);
            return true;
          } catch (err) {
            notify(err instanceof Error ? err.message : 'Failed to update user.', 'warn');
            return false;
          }
        }

        set((s) => ({
          users: s.users.map((u) =>
            u.id === id
              ? {
                  ...u,
                  name: trimmedName,
                  mobile: phone.trim(),
                  roleId,
                  roleName: role.name,
                  updatedAt: nowIso(),
                }
              : u,
          ),
        }));
        notify(`User “${trimmedName}” updated (preview).`);
        return true;
      },

      setUserStatus: async (id, activate) => {
        const existing = get().users.find((u) => u.id === id);
        if (!existing) return false;

        if (isRbacApiAvailable()) {
          try {
            await schoolAdminRbacApi.setUserStatus(id, activate ? 'active' : 'inactive');
            await get().loadUsers();
            notify(
              activate
                ? `User “${existing.name}” reactivated.`
                : `User “${existing.name}” deactivated — cannot log in.`,
            );
            return true;
          } catch (err) {
            notify(err instanceof Error ? err.message : 'Failed to update user status.', 'warn');
            return false;
          }
        }

        set((s) => ({
          users: s.users.map((u) =>
            u.id === id
              ? {
                  ...u,
                  status: activate ? 'Account Activated' : 'Account Deactivated',
                  updatedAt: nowIso(),
                }
              : u,
          ),
        }));
        notify(
          activate
            ? `User “${existing.name}” reactivated (preview).`
            : `User “${existing.name}” deactivated (preview).`,
        );
        return true;
      },

      resendUserInvite: async (id) => {
        const existing = get().users.find((u) => u.id === id);
        if (!existing) return false;

        if (isRbacApiAvailable()) {
          try {
            const resent = await schoolAdminRbacApi.resendInvite(id);
            await get().loadUsers();
            notify(resent.message);
            return true;
          } catch (err) {
            notify(err instanceof Error ? err.message : 'Failed to resend invitation.', 'warn');
            return false;
          }
        }

        set((s) => ({
          users: s.users.map((u) =>
            u.id === id
              ? { ...u, status: 'Invitation Sent', invitedAt: nowIso(), updatedAt: nowIso() }
              : u,
          ),
        }));
        notify(`Invitation resent to ${existing.email} (preview).`);
        return true;
      },

      resetPreviewData: () => {
        set({
          roles: seedRoles(),
          users: seedUsers(),
          source: 'preview',
          lastSyncedAt: null,
        });
        notify('User Management preview data reset.');
      },
    }),
    {
      name: 'edinnoverse.schoolAdmin.rbac',
      partialize: (s) => ({
        roles: s.roles,
        users: s.users,
        source: s.source,
      }),
    },
  ),
);

/** Assignable custom roles for the Users form (active only for new assignments). */
export function getAssignableRoles(
  roles: SaSchoolRole[],
  opts?: { includeInactiveId?: string | null },
): SaSchoolRole[] {
  return roles.filter(
    (r) =>
      !r.isSystemRole &&
      (r.status === 'active' || r.id === opts?.includeInactiveId),
  );
}
