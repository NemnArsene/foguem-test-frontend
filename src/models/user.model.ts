export type UserRole = 'ADMIN' | 'CLIENT';

export type Region =
  | 'ADAMAOUA'
  | 'CENTRE'
  | 'EAST'
  | 'FAR_NORTH'
  | 'LITTORAL'
  | 'NORTH'
  | 'NORTH_WEST'
  | 'SOUTH'
  | 'SOUTH_WEST'
  | 'WEST';

export interface UserSummary {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  role: UserRole;
  phone: string | null;
  region: Region | null;
  enabled: boolean;
  createdAt: string;
}

export interface UserAuthorizationItem {
  code: string;
  key: string;
  label: string;
  description: string;
  resource: string;
  action: string;
  enabled: boolean;
  assigned: boolean;
  roleDefault: boolean;
}

export interface UserDetail extends UserSummary {
  updatedAt: string;
  authorizations: UserAuthorizationItem[];
}

export interface AuthorizationCatalogItem {
  id: string;
  code: string;
  key: string;
  label: string;
  description: string;
  resource: string;
  action: string;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateUserPayload {
  firstName: string;
  lastName: string;
  phone?: string | null;
  region?: Region | null;
  enabled: boolean;
  authorizationCodes: string[];
}

export interface UserQuery {
  search?: string;
  role?: '' | UserRole;
  page?: number;
  size?: number;
  sort?: string;
}
