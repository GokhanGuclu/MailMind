// ConnectMail screen — OAuth provider picker.
// Backend OAuth handshake'i için /mailbox/accounts ile entegre olmaya hazır.

import { View, Text, ScrollView } from 'react-native';
import { ScreenShell, AppBar } from '../../shared/components/layout';
import { IconButton, Icons, ProviderTile, AiCard, AiPill } from '../../shared/components/ui';
import { usePalette } from '../../shared/theme/ThemeProvider';

export function ConnectMailScreen({ onBack }: { onBack?: () => void }) {
  const p = usePalette();
  return (
    <ScreenShell>
      <AppBar
        left={<IconButton icon={Icons.back} onPress={onBack} />}
        right={<Text style={{ fontSize: 11, color: p.fgMute, fontWeight: '600', letterSpacing: 1, marginRight: 4 }}>1/2</Text>}
      />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 24 }}>
        <View style={{ marginBottom: 12 }}>
          <AiPill label="İLK HESAP BAĞLAMA" />
        </View>
        <Text style={{ fontSize: 28, fontWeight: '700', color: p.fg, lineHeight: 32, letterSpacing: -0.8 }}>Mail kutunu{'\n'}bağla.</Text>
        <Text style={{ color: p.fgMute, marginTop: 8, marginBottom: 22, fontSize: 14, lineHeight: 20 }}>
          OAuth ile bağlanır, şifren MailMind'a gelmez. İstediğin zaman bağlantıyı kesebilirsin.
        </Text>

        <View style={{ gap: 10 }}>
          <ProviderTile provider="gmail"   hint="OAuth — Read & label" />
          <ProviderTile provider="icloud"  hint="App-specific password" />
          <ProviderTile provider="outlook" hint="Microsoft 365 + Outlook.com" />
          <ProviderTile provider="yahoo"   hint="App-specific password" />
          <ProviderTile provider="imap"    hint="Diğer sağlayıcılar (gelişmiş)" />
        </View>

        <AiCard label="AI NE YAPIYOR?" style={{ marginTop: 22 }}>
          <Text style={{ fontSize: 13, lineHeight: 20, color: p.fgSoft }}>
            Bağlanan kutudaki yeni mailleri okur, kategoriler ve özetler. Toplantı/ödeme gibi durumlarda görev, etkinlik, anımsatıcı üretir — sen onaylayana kadar takvimine yazılmaz.
          </Text>
        </AiCard>

        <Text style={{ fontSize: 11.5, color: p.fgMute, textAlign: 'center', marginTop: 22 }}>
          Sonra bağlamak istersen Profil → Hesaplar'dan yapabilirsin.
        </Text>
      </ScrollView>
    </ScreenShell>
  );
}
