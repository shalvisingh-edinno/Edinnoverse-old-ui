export enum UserRole {
  STUDENT = 'STUDENT',
  TEACHER = 'TEACHER',
  ADMIN = 'ADMIN',
  PARENT = 'PARENT',
  SUPER_ADMIN = 'SUPER_ADMIN',
}

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  schoolId?: string;
}

export interface School {
  id: string;
  name: string;
  code: string;
  createdAt: string;
}

export interface ApiResponse<T> {
  data: T;
  message: string;
  success: boolean;
}
