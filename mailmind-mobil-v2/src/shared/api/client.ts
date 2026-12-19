import { Platform } from 'react-native';

const envUrl = process.env.EXPO_PUBLIC_API_URL;
/**
 * Android emülatöründe host makineye `10.0.2.2`, diğer durumlarda `localhost` kullanılır.
 * Gerçek cihazda test için `.env` ya da app config üzerinden EXPO_PUBLIC_API_URL geç.
 */
const defaultUrl = Platform.OS === 'android' ? 'http://10.0.2.2:4000' : 'http://localhost:4000';

export const API_URL = (envUrl && envUrl.length > 0 ? envUrl : defaultUrl).replace(/\/+$/, '');

export class ApiError extends Error {
  status: number;
  payload: unknown;
  constructor(status: number, message: string, payload: unknown) {
    super(message);
    this.status = status;
    this.payload = payload;
  }
}

// ─── Auth handler: 401 olunca otomatik refresh + token sahibinden token al ──
// AuthProvider boot'ta setAuthHandler ile bağlar; api modülleri her çağrıda
// token geçmek zorunda kalmaz, client otomatik enjekte eder.
export type AuthHandler = {
  getAccessToken: () => string | null;
  refresh: () => Promise<string>;
  onExpired: () => void;
};

let _auth: AuthHandler | null = null;
let _refreshPromise: Promise<string> | null = null;

export function setAuthHandler(h: AuthHandler | null) {
  _auth = h;
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** Açık verilirse auth handler bypass edilir. Genelde gerek yok. */
  token?: string | null;
  signal?: AbortSignal;
  /** Internal — 401 retry guard'ı; tekrar denenmesin diye işaretlenir. */
  _retried?: boolean;
};

async function rawRequest<T>(path: string, options: RequestOptions): Promise<T> {
  const { method = 'GET', body, token, signal } = options;

  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  // Auth: explicit token > auth handler'dan al > yok
  const effectiveToken = token !== undefined ? token : _auth?.getAccessToken() ?? null;
  if (effectiveToken) headers['Authorization'] = `Bearer ${effectiveToken}`;

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  });

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try { data = JSON.parse(text); } catch { data = text; }
  }

  if (!res.ok) {
    const message =
      data && typeof data === 'object' && 'message' in data && typeof (data as { message: unknown }).message === 'string'
        ? (data as { message: string }).message
        : `Request failed with status ${res.status}`;
    throw new ApiError(res.status, message, data);
  }

  return data as T;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  try {
    return await rawRequest<T>(path, options);
  } catch (e) {
    // 401 + auth handler var + bu çağrı login/register/refresh değil → bir kez refresh dene
    const isAuthEndpoint = path === '/auth/refresh' || path === '/auth/login' || path === '/auth/register';
    if (
      e instanceof ApiError && e.status === 401 &&
      _auth && !options._retried && !isAuthEndpoint
    ) {
      try {
        if (!_refreshPromise) {
          _refreshPromise = _auth.refresh().finally(() => { _refreshPromise = null; });
        }
        const newToken = await _refreshPromise;
        return await rawRequest<T>(path, { ...options, token: newToken, _retried: true });
      } catch {
        _auth.onExpired();
      }
    }
    throw e;
  }
}
