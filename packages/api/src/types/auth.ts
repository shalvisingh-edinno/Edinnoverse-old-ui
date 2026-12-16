export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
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

export interface User {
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

export interface AuthTokens {
  access_token: string;
  id_token: string;
  refresh_token: string;
  expires_in: number;
}
