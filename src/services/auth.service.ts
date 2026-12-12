import { ApiClientError } from '@/lib/api-client';
import type {
  ApiErrorPayload,
  LoginPayload,
  RegisterPayload,
  SessionResponse,
  UserProfile,
} from '@/models';

async function parseAuthResponse(response: Response, fallbackMessage: string): Promise<UserProfile> {
  const data = (await response.json().catch(() => ({}))) as SessionResponse & Partial<ApiErrorPayload>;
  if (!response.ok || !data.user) {
    const details = data.details?.map((d) => `${d.field}: ${d.message}`).join(' · ');
    throw new ApiClientError(
      { ...data, message: details || data.message || fallbackMessage },
      response.status,
    );
  }
  return data.user;
}

export const authService = {
  async login(payload: LoginPayload): Promise<UserProfile> {
    const response = await fetch('/api/session/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return parseAuthResponse(response, 'Invalid email or password.');
  },

  async register(payload: RegisterPayload): Promise<UserProfile> {
    const response = await fetch('/api/session/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return parseAuthResponse(response, 'Registration failed.');
  },

  async logout(): Promise<void> {
    await fetch('/api/session/logout', { method: 'POST' });
  },

  async getMe(): Promise<UserProfile | null> {
    const response = await fetch('/api/session/me', { cache: 'no-store' });
    const data = (await response.json().catch(() => ({ user: null }))) as SessionResponse;
    return data.user ?? null;
  },
};
