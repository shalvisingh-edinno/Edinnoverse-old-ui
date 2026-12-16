# @edinnoverse/api

Shared API service package for Edinnoverse platform applications. This package provides a common API client and authentication service that can be used across both admin-web and school-web applications.

## Features

- ✅ Axios-based HTTP client with interceptors
- ✅ Automatic token management (access, refresh, ID tokens)
- ✅ Token refresh handling
- ✅ Request/response interceptors for authentication
- ✅ TypeScript support with full type definitions
- ✅ Authentication service with login, logout, and user management
- ✅ Environment-based configuration

## Installation

This package is available as a workspace package in the Edinnoverse monorepo. To use it in your application:

1. Add the dependency to your package.json:
```json
{
  "dependencies": {
    "@edinnoverse/api": "workspace:*"
  }
}
```

2. Install dependencies:
```bash
pnpm install
```

## Usage

### Basic Setup

```typescript
import { createAuthService, createApiClient } from '@edinnoverse/api';

// Create API client with your base URL
const apiClient = createApiClient(process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api-uat.edinnoverse.com');

// Create auth service instance
export const authService = createAuthService(process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api-uat.edinnoverse.com');
```

### Authentication

```typescript
import { authService } from '@/lib/api';

// Login
const handleLogin = async (email: string, password: string) => {
  try {
    const response = await authService.login({ email, password });
    console.log('Login successful:', response.data);
    
    // User data is automatically stored in localStorage
    // Tokens are managed automatically
  } catch (error) {
    console.error('Login failed:', error);
  }
};

// Get current user
const getCurrentUser = async () => {
  try {
    const user = await authService.getCurrentUser();
    return user;
  } catch (error) {
    console.error('Failed to get current user:', error);
  }
};

// Logout
const handleLogout = async () => {
  try {
    await authService.logout();
    // Tokens are automatically cleared
  } catch (error) {
    console.error('Logout failed:', error);
  }
};

// Check if user is authenticated
const isAuthenticated = authService.isAuthenticated();
```

### Direct API Client Usage

```typescript
import { apiClient } from '@/lib/api';

// Custom API requests
const fetchData = async () => {
  try {
    const response = await apiClient.get<CustomType>('/custom-endpoint');
    return response;
  } catch (error) {
    console.error('API request failed:', error);
  }
};

// POST request
const createData = async (data: CreateDataType) => {
  try {
    const response = await apiClient.post<ResponseType>('/endpoint', data);
    return response;
  } catch (error) {
    console.error('Create failed:', error);
  }
};
```

## Environment Variables

Create a `.env.local` file in your application root:

```env
NEXT_PUBLIC_API_BASE_URL=https://api-uat.edinnoverse.com
```

## API Response Format

The API service expects responses in this format:

```typescript
{
  success: boolean;
  status: number;
  message: string;
  data: T;
}
```

## Token Management

The API service automatically handles:

- **Access Token**: Used for API requests, stored in localStorage
- **Refresh Token**: Used to refresh access tokens when they expire
- **ID Token**: JWT token for user identification
- **Token Refresh**: Automatic refresh when access token expires
- **Token Cleanup**: Automatic cleanup on logout

## Error Handling

The API service includes built-in error handling:

- 401 errors trigger automatic token refresh
- Failed token refresh redirects to login
- Network errors are properly logged
- Type-safe error responses

## Types

```typescript
interface LoginRequest {
  email: string;
  password: string;
}

interface LoginResponse {
  success: boolean;
  status: number;
  message: string;
  data: {
    id: string;
    name: string;
    email: string;
    grade: number;
    tenant_id: string;
    school_id: string | null;
    access_token: string;
    id_token: string;
    refresh_token: string;
    expires_in: number;
    role: {
      id: string;
      name: string;
    };
  };
}

interface User {
  id: string;
  name: string;
  email: string;
  grade: number;
  tenant_id: string;
  school_id: string | null;
  role: {
    id: string;
    name: string;
  };
}
```

## Development

To build the API package:

```bash
cd packages/api
npm run build
```

To watch for changes during development:

```bash
cd packages/api
npm run dev
```

## Example Implementation

See `apps/admin-web/components/login-example.tsx` and `apps/school-web/components/login-example.tsx` for complete implementation examples.
