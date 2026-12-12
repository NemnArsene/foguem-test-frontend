import type { Region, UserRole } from './user.model';

export interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  role: UserRole;
  phone: string | null;
  region: Region | null;
  authorizations?: string[];
  authorizationKeys?: string[];
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone?: string;
  region: Region;
}

export interface SessionResponse {
  user: UserProfile | null;
}
