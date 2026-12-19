// Welcome — first-run cover. Starts the onboarding flow.

import { View, Text, ScrollView } from 'react-native';
import { ScreenShell } from '../../shared/components/layout';
import { Button, Mono, Sparkle } from '../../shared/components/ui';
import { usePalette } from '../../shared/theme/ThemeProvider';
import { Space } from '../../shared/theme/tokens';

export function WelcomeScreen({ onLogin, onRegister }: {
  onLogin?: () => void;
  onRegister?: () => void;
}) {
  const p = usePalette();
  return (
    <ScreenShell>
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 28, paddingVertical: 40, justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Sparkle size={18} />
          <Mono>MAILMIND</Mono>
        </View>

        <View style={{ gap: 16, marginTop: 60 }}>
          <Text style={{ fontSize: 38, fontWeight: '700', color: p.fg, lineHeight: 42, letterSpacing: -1 }}>
            Gelen kutun{'\n'}
            <Text style={{ color: p.ai }}>kendi kendine</Text>{'\n'}
            yönetilsin.
          </Text>
          <Text style={{ color: p.fgSoft, fontSize: 16, lineHeight: 23, maxWidth: 320 }}>
            Mailleri özetler, kategoriler, görev ve etkinlikleri çıkarır. Sen sadece onaylarsın.
          </Text>
        </View>

        <View style={{ gap: 10 }}>
          <Button label="Hesap oluştur" variant="primary" block onPress={onRegister} />
          <Button label="Zaten hesabım var — Giriş yap" variant="ghost" block onPress={onLogin} />
          <Text style={{ fontSize: 11, color: p.fgMute, textAlign: 'center', marginTop: Space[1] + 2 }}>
            Devam ederek Kullanım Şartları ve Gizlilik'i kabul edersin.
          </Text>
        </View>
      </ScrollView>
    </ScreenShell>
  );
}
