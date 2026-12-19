import { apiRequest } from './client';

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
};

export type AuthUser = {
  id: string;
  email: string;
  createdAt: string;
};

export const authApi = {
  register(email: string, password: string) {
    return apiRequest<AuthTokens>('/auth/register', {
      method: 'POST', body: { email, password }, token: null,
    });
  },
  login(email: string, password: string) {
    return apiRequest<AuthTokens>('/auth/login', {
      method: 'POST', body: { email, password }, token: null,
    });
  },
  refresh(refreshToken: string) {
    return apiRequest<AuthTokens>('/auth/refresh', {
      method: 'POST', body: { refreshToken }, token: null,
    });
  },
  logout(refreshToken: string) {
    return apiRequest<{ ok: true }>('/auth/logout', {
      method: 'POST', body: { refreshToken },
    });
  },
  me(accessToken: string) {
    // Explicit token: hydrate sırasında auth handler henüz hazır değil.
    return apiRequest<AuthUser>('/auth/me', { method: 'GET', token: accessToken });
  },
};
