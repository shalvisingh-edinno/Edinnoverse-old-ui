import { withUserApiPath } from '@edinnoverse/config';
import { ApiClient } from '../config/api';
import { LoginRequest, LoginResponse, User, AuthTokens } from '../types/auth';

export class AuthService {
  private apiClient: ApiClient;

  constructor(apiClient: ApiClient) {
    this.apiClient = apiClient;
  }

  async login(credentials: LoginRequest): Promise<LoginResponse> {
    try {
      const response = await this.apiClient.post<LoginResponse>(withUserApiPath('/auth/login'), credentials);
      
      if (response.success && response.data) {
        this.apiClient.setTokens({
          access_token: response.data.access_token,
          id_token: response.data.id_token,
          refresh_token: response.data.refresh_token,
          expires_in: response.data.expires_in,
        });
      }
      
      return response;
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  }

  async logout(): Promise<void> {
    try {
      await this.apiClient.post(withUserApiPath('/auth/logout'));
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      this.apiClient.clearTokens();
    }
  }

  async refreshToken(): Promise<AuthTokens> {
    try {
      const storedRefreshToken =
        typeof window !== 'undefined' ? localStorage.getItem('refresh_token') : null;

      if (!storedRefreshToken) {
        throw new Error('No refresh token available');
      }

      const response = await this.apiClient.post<{ data: AuthTokens }>(
        withUserApiPath('/auth/refresh'),
        { refresh_token: storedRefreshToken },
      );

      const tokens = response.data;
      if (tokens?.access_token) {
        this.apiClient.setTokens({
          access_token: tokens.access_token,
          id_token: tokens.id_token ?? tokens.access_token,
          refresh_token: tokens.refresh_token ?? storedRefreshToken,
          expires_in: tokens.expires_in ?? 3600,
        });
      }

      return tokens;
    } catch (error) {
      console.error('Token refresh error:', error);
      this.apiClient.clearTokens();
      throw error;
    }
  }

  async getCurrentUser(): Promise<User> {
    try {
      const response = await this.apiClient.get<{ data: User }>(withUserApiPath('/auth/me'));
      return response.data;
    } catch (error) {
      console.error('Get current user error:', error);
      throw error;
    }
  }

  async updateProfile(userData: Partial<User>): Promise<User> {
    try {
      const response = await this.apiClient.put<{ data: User }>(withUserApiPath('/auth/profile'), userData);
      return response.data;
    } catch (error) {
      console.error('Update profile error:', error);
      throw error;
    }
  }

  async changePassword(oldPassword: string, newPassword: string): Promise<void> {
    try {
      await this.apiClient.post(withUserApiPath('/auth/change-password'), {
        old_password: oldPassword,
        new_password: newPassword,
      });
    } catch (error) {
      console.error('Change password error:', error);
      throw error;
    }
  }

  async resetPassword(email: string, otp: string, newPassword: string): Promise<any> {
    try {
      const response = await this.apiClient.post(withUserApiPath('/auth/reset-password'), {
        email: email,
        otp: otp,
        new_password: newPassword
      });
      
      return response;
    } catch (error) {
      console.error('Reset password error:', error);
      throw error;
    }
  }

  isAuthenticated(): boolean {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('access_token');
      const expiresAt = localStorage.getItem('token_expires_in');
      
      if (!token || !expiresAt) {
        return false;
      }
      
      const expirationTime = parseInt(expiresAt) * 1000; // Convert to milliseconds
      return Date.now() < expirationTime;
    }
    return false;
  }

  getStoredUser(): User | null {
    if (typeof window !== 'undefined') {
      const userStr = localStorage.getItem('user');
      return userStr ? JSON.parse(userStr) : null;
    }
    return null;
  }

  setStoredUser(user: User): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem('user', JSON.stringify(user));
    }
  }

  clearStoredUser(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('user');
    }
  }
}
