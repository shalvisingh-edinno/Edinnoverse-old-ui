import { createAuthService, createApiClient } from '@edinnoverse/api';
import { getApiBaseUrl } from '@edinnoverse/config';

// Create API client with your base URL
const apiClient = createApiClient(getApiBaseUrl());

// Create auth service instance
export const authService = createAuthService(getApiBaseUrl());
// Export the raw API client for custom requests
export { apiClient };

// Example usage:
/*
import { authService } from '@/lib/api';

// Login
const handleLogin = async (email: string, password: string) => {
  try {
    const response = await authService.login({ email, password });
    console.log('Login successful:', response.data);
    // Redirect or update UI
  } catch (error) {
    console.error('Login failed:', error);
  }
};

// Get current user
const getCurrentUser = async () => {
  try {
    const user = await authService.getCurrentUser();
    console.log('Current user:', user);
    return user;
  } catch (error) {
    console.error('Failed to get current user:', error);
  }
};

// Logout
const handleLogout = async () => {
  try {
    await authService.logout();
    // Redirect to login page
  } catch (error) {
    console.error('Logout failed:', error);
  }
};

// Check if user is authenticated
const checkAuth = () => {
  return authService.isAuthenticated();
};
*/
