// Login screen — minimalist mono. Wired to existing AuthProvider.

import { useState } from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { ScreenShell, AppBar, FieldInput } from '../../shared/components/layout';
import { Button, IconButton, Icons, FieldLabel } from '../../shared/components/ui';
import { usePalette } from '../../shared/theme/ThemeProvider';
import { useAuth, ApiError } from '../../shared/auth/auth-context';
import { Space } from '../../shared/theme/tokens';

export function LoginScreen({ onBack, onGoRegister }: { onBack?: () => void; onGoRegister?: () => void }) {
  const p = usePalette();
  const { login, status } = useAuth();
  const [email, setEmail] = useState('gokhan@mailmind.app');
  const [pw, setPw]       = useState('');
  const [err, setErr]     = useState<string | null>(null);

  const busy = status === 'authenticating';
  const submit = async () => {
    setErr(null);
    try { await login(email.trim(), pw); }
    catch (e) { setErr(e instanceof ApiError ? e.message : 'Giriş başarısız.'); }
  };

  return (
    <ScreenShell>
      <AppBar left={<IconButton icon={Icons.back} onPress={onBack} />} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 8, paddingBottom: 24 }}>
          <Text style={{ fontSize: 30, fontWeight: '700', color: p.fg, lineHeight: 34, letterSpacing: -0.8 }}>Tekrar{'\n'}hoş geldin.</Text>
          <Text style={{ color: p.fgMute, marginTop: 8, marginBottom: 28, fontSize: 14 }}>MailMind hesabınla giriş yap.</Text>

          <View style={{ gap: 14 }}>
            <View>
              <FieldLabel>E-posta</FieldLabel>
              <FieldInput value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
            </View>
            <View>
              <FieldLabel>Şifre</FieldLabel>
              <FieldInput value={pw} onChangeText={setPw} secureTextEntry placeholder="••••••••••••" />
            </View>

            {err ? <Text style={{ color: p.danger, fontSize: 13, fontWeight: '600' }}>{err}</Text> : null}

            <Button label={busy ? 'Giriş yapılıyor…' : 'Giriş yap'} variant="primary" block disabled={busy} onPress={submit} style={{ marginTop: Space[3] + 2 }} />

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18, marginBottom: 6 }}>
              <View style={{ flex: 1, height: 1, backgroundColor: p.line }} />
              <Text style={{ color: p.fgMute, fontSize: 10, letterSpacing: 1.2, fontWeight: '600' }}>VEYA</Text>
              <View style={{ flex: 1, height: 1, backgroundColor: p.line }} />
            </View>

            <Button label="Google ile devam et" variant="ghost" block />
            <Button label="Apple / iCloud ile devam et" variant="ghost" block />
          </View>

          <Text style={{ color: p.fgMute, fontSize: 13, textAlign: 'center', marginTop: 22 }}>
            Hesabın yok mu?{' '}
            <Text onPress={onGoRegister} style={{ color: p.fg, fontWeight: '600' }}>Kaydol</Text>
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenShell>
  );
}
