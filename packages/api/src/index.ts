import { getApiBaseUrl } from '@edinnoverse/config';
import { ApiClient } from './config/api';
import { AuthService } from './services/auth.service';

export { ApiClient, AuthService };
export * from './types/auth';

// Default API client factory
export const createApiClient = (baseURL?: string) => {
  const defaultBaseURL = baseURL || getApiBaseUrl();
  return ApiClient.getInstance({ baseURL: defaultBaseURL });
};

// Service factory
export const createAuthService = (baseURL?: string) => {
  const apiClient = createApiClient(baseURL);
  return new AuthService(apiClient);
};
