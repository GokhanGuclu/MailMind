import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { ApiError, setAuthHandler } from '../api/client';
import { authApi, type AuthTokens, type AuthUser } from '../api/auth';
import { loadStoredAuth, saveStoredAuth } from './token-storage';

type AuthStatus = 'unauthenticated' | 'authenticating' | 'authenticated' | 'hydrating';

type AuthContextValue = {
  status: AuthStatus;
  user: AuthUser | null;
  tokens: AuthTokens | null;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('hydrating');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [tokens, setTokens] = useState<AuthTokens | null>(null);
  const tokensRef = useRef<AuthTokens | null>(null);
  tokensRef.current = tokens;

  const applyAuth = useCallback(async (next: AuthTokens, hydratedUser?: AuthUser | null) => {
    let me = hydratedUser ?? null;
    if (!me) me = await authApi.me(next.accessToken);
    setUser(me);
    setTokens(next);
    setStatus('authenticated');
    await saveStoredAuth({ tokens: next, user: me });
  }, []);

  const clearAuth = useCallback(async () => {
    setTokens(null);
    setUser(null);
    setStatus('unauthenticated');
    await saveStoredAuth(null);
  }, []);

  // Boot'ta storage'dan hydrate et — kullanıcı her açışta yeniden login olmasın.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const stored = await loadStoredAuth();
      if (cancelled) return;
      if (!stored) {
        setStatus('unauthenticated');
        return;
      }
      // Saklanan token'ı uygula; /auth/me ile doğrula (401 → refresh dene).
      try {
        await applyAuth(stored.tokens, stored.user);
      } catch {
        if (cancelled) return;
        // Token geçersiz olabilir — refresh dene, yoksa temizle.
        try {
          const refreshed = await authApi.refresh(stored.tokens.refreshToken);
          if (!cancelled) await applyAuth(refreshed);
        } catch {
          if (!cancelled) await clearAuth();
        }
      }
    })();
    return () => { cancelled = true; };
  }, [applyAuth, clearAuth]);

  // 401 → otomatik refresh. client.ts'e refresh handler'ı geç.
  useEffect(() => {
    setAuthHandler({
      getAccessToken: () => tokensRef.current?.accessToken ?? null,
      refresh: async () => {
        const rt = tokensRef.current?.refreshToken;
        if (!rt) throw new Error('No refresh token');
        const next = await authApi.refresh(rt);
        await applyAuth(next);
        return next.accessToken;
      },
      onExpired: () => { void clearAuth(); },
    });
  }, [applyAuth, clearAuth]);

  const login = useCallback(async (email: string, password: string) => {
    setStatus('authenticating');
    try {
      const next = await authApi.login(email, password);
      await applyAuth(next);
    } catch (err) {
      setStatus('unauthenticated');
      throw err;
    }
  }, [applyAuth]);

  const register = useCallback(async (email: string, password: string) => {
    setStatus('authenticating');
    try {
      const next = await authApi.register(email, password);
      await applyAuth(next);
    } catch (err) {
      setStatus('unauthenticated');
      throw err;
    }
  }, [applyAuth]);

  const logout = useCallback(async () => {
    if (tokens?.refreshToken) {
      try { await authApi.logout(tokens.refreshToken); } catch { /* noop */ }
    }
    await clearAuth();
  }, [tokens, clearAuth]);

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, tokens, login, register, logout }),
    [status, user, tokens, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export { ApiError };
