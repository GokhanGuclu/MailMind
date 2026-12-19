// Register screen — same mono visual language as Login.

import { useState } from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { ScreenShell, AppBar, FieldInput } from '../../shared/components/layout';
import { Button, IconButton, Icons, FieldLabel } from '../../shared/components/ui';
import { usePalette } from '../../shared/theme/ThemeProvider';
import { useAuth, ApiError } from '../../shared/auth/auth-context';
import { Radius } from '../../shared/theme/tokens';

export function RegisterScreen({ onBack, onGoLogin }: { onBack?: () => void; onGoLogin?: () => void }) {
  const p = usePalette();
  const { register, status } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pw, setPw]       = useState('');
  const [aiOk, setAiOk]   = useState(true);
  const [err, setErr]     = useState<string | null>(null);

  const busy = status === 'authenticating';
  const submit = async () => {
    setErr(null);
    try { await register(email.trim(), pw); }
    catch (e) { setErr(e instanceof ApiError ? e.message : 'Kayıt başarısız.'); }
  };

  const strength = Math.min(4, [pw.length >= 8, /[A-Z]/.test(pw), /[0-9]/.test(pw), /[^A-Za-z0-9]/.test(pw)].filter(Boolean).length);

  return (
    <ScreenShell>
      <AppBar left={<IconButton icon={Icons.back} onPress={onBack} />} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 8, paddingBottom: 24 }}>
          <Text style={{ fontSize: 30, fontWeight: '700', color: p.fg, lineHeight: 34, letterSpacing: -0.8 }}>Yeni{'\n'}hesap aç.</Text>
          <Text style={{ color: p.fgMute, marginTop: 8, marginBottom: 24, fontSize: 14 }}>30 saniye sürer. Mailleri sonra bağlarsın.</Text>

          <View style={{ gap: 14 }}>
            <View><FieldLabel>Ad soyad</FieldLabel><FieldInput value={name} onChangeText={setName} /></View>
            <View><FieldLabel>E-posta</FieldLabel><FieldInput value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" /></View>
            <View>
              <FieldLabel>Şifre</FieldLabel>
              <FieldInput value={pw} onChangeText={setPw} secureTextEntry placeholder="••••••••••••" />
              <Text style={{ fontSize: 12, color: p.fgMute, marginTop: 4 }}>En az 8 karakter, bir rakam, bir büyük harf.</Text>
              <View style={{ flexDirection: 'row', gap: 4, marginTop: 6 }}>
                {[0,1,2,3].map(i => (
                  <View key={i} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: i < strength ? p.fg : p.line }} />
                ))}
              </View>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 4 }}>
              <View
                onTouchEnd={() => setAiOk(v => !v)}
                style={{
                  width: 20, height: 20, borderRadius: 5, borderWidth: 1.5, borderColor: p.fg,
                  alignItems: 'center', justifyContent: 'center',
                  backgroundColor: aiOk ? p.fg : 'transparent',
                }}
              >
                {aiOk ? <Icons.check size={13} color={p.bg} strokeWidth={2.5} /> : null}
              </View>
              <Text style={{ flex: 1, fontSize: 12.5, color: p.fgSoft, lineHeight: 18 }}>
                AI'nın mail içeriklerini analiz etmesine, özet ve öneri üretmesine izin veriyorum. Veriler hesabıma bağlı kalır.
              </Text>
            </View>

            {err ? <Text style={{ color: p.danger, fontSize: 13, fontWeight: '600' }}>{err}</Text> : null}

            <Button label={busy ? 'Oluşturuluyor…' : 'Hesabı oluştur'} variant="primary" block disabled={busy} onPress={submit} />
          </View>

          <Text style={{ color: p.fgMute, fontSize: 13, textAlign: 'center', marginTop: 22 }}>
            Hesabın var mı?{' '}
            <Text onPress={onGoLogin} style={{ color: p.fg, fontWeight: '600' }}>Giriş yap</Text>
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenShell>
  );
}
