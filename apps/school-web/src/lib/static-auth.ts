export type AppRole = 'admin' | 'school';

/** API/JWT admin roles that belong to the admin app, not the school LMS. */
const ADMIN_APP_ROLES = new Set(['admin', 'super_admin', 'platform_admin']);

/**
 * Map a raw API/JWT role (student, teacher, school_admin, …) onto the two
 * app buckets used by school-web routing. Identity roles are not the same as
 * AppRole — without this, RoleGuard treated every student as a mismatch and
 * bounced deep LMS URLs back to /lms on refresh.
 */
export function resolveAppRole(role: string | undefined | null): AppRole | null {
  if (!role) return null;
  if (role === 'school' || role === 'admin') return role;
  return ADMIN_APP_ROLES.has(role) ? 'admin' : 'school';
}

export const STATIC_USERS: Record<string, { password: string; role: AppRole }> = {
  'admin@edinnoverse.io': { password: 'Admin@1234', role: 'admin' },
  'school@edinnoverse.io': { password: 'School@1234', role: 'school' },
};

export const staticAuthService = {
  login: async (credentials: { email: string; password: string }) => {
    const user = STATIC_USERS[credentials.email.toLowerCase()];
    if (!user || user.password !== credentials.password) {
      throw new Error('Invalid email or password.');
    }
    return {
      data: {
        tokens: { access_token: 'static-token', refresh_token: 'static-refresh' },
        user: { email: credentials.email, role: user.role },
      },
    };
  },
};

export function getPostLoginPath(role: AppRole): string {
  return role === 'admin' ? '/admin/dashboard' : '/lms';
}
