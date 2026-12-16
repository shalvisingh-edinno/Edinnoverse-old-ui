import { getUserApiUrl } from '@edinnoverse/config';
import { staticAuthService } from './static-auth';

// Real API client
export const apiClient = {
  post: async <T>(url: string, data?: unknown): Promise<{ data: T }> => {
    const response = await fetch(getUserApiUrl(url), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Request failed: ${response.status}`);
    }

    const responseData = await response.json();
    return { data: responseData };
  },
  get: async <T>(url: string): Promise<{ data: T }> => {
    const response = await fetch(getUserApiUrl(url), {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Request failed: ${response.status}`);
    }

    const responseData = await response.json();
    return { data: responseData };
  },
};

export const authService = {
  ...staticAuthService,
  refreshToken: async (_refreshToken: string) => ({
    data: {
      tokens: { access_token: 'static-token', refresh_token: 'static-refresh' },
    },
  }),
  forgotPassword: async (_email: string) => ({
    data: { message: 'Reset code sent (local mock).' },
  }),
  resetPassword: async (_email: string, _otp: string, _newPassword: string) => ({
    data: { message: 'Password reset (local mock).' },
  }),
};
