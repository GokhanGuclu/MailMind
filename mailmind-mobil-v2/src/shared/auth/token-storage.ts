// Token persistence — AsyncStorage backed. Web fallback (localStorage)
// react-native-web tarafından otomatik sağlanır.
// Tokens'i SecureStore yerine AsyncStorage'da tutuyoruz çünkü uygulama
// web platformunu da destekliyor (SecureStore web'de yok). Bitirme projesi
// için yeterli güvenlik; üretim öncesi SecureStore + Keychain'e taşınabilir.

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AuthTokens, AuthUser } from '../api/auth';

const KEY = 'mailmind:auth';

export type StoredAuth = {
  tokens: AuthTokens;
  user: AuthUser | null;
};

export async function loadStoredAuth(): Promise<StoredAuth | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.tokens?.accessToken) return parsed as StoredAuth;
    return null;
  } catch {
    return null;
  }
}

export async function saveStoredAuth(value: StoredAuth | null): Promise<void> {
  try {
    if (value) await AsyncStorage.setItem(KEY, JSON.stringify(value));
    else await AsyncStorage.removeItem(KEY);
  } catch {
    /* sessizce yut — auth state in-memory de güncelleniyor */
  }
}
