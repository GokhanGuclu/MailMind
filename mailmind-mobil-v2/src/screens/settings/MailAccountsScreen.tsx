// MailAccounts — manage connected mailboxes (API-driven).

import { View, Text, ScrollView, ActivityIndicator } from 'react-native';
import { ScreenShell, AppBar, SectionLabel } from '../../shared/components/layout';
import { IconButton, Icons, ProviderTile, Mono } from '../../shared/components/ui';
import { usePalette } from '../../shared/theme/ThemeProvider';
import { Radius, Space } from '../../shared/theme/tokens';
import { accountsApi } from '../../shared/api/accounts';
import { useAsync } from '../../shared/hooks/useAsync';

export function MailAccountsScreen({
  onBack, onAddAccount,
}: {
  onBack?: () => void;
  onAddAccount?: () => void;
}) {
  const p = usePalette();
  const { data, loading, error } = useAsync(() => accountsApi.list(), []);
  const accs = data ?? [];

  return (
    <ScreenShell>
      <AppBar
        title="Hesaplar"
        left={<IconButton icon={Icons.back} onPress={onBack} />}
        right={<IconButton icon={Icons.plus} onPress={onAddAccount} />}
      />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
        <SectionLabel>{`BAĞLI KUTULAR · ${accs.length}`}</SectionLabel>
        <View style={{ paddingHorizontal: Space[3] + 2, gap: 8 }}>
          {loading ? (
            <ActivityIndicator color={p.fgMute} style={{ paddingVertical: 24 }} />
          ) : error ? (
            <Text style={{ color: p.fgMute, fontSize: 13, paddingVertical: 12 }}>{error.message}</Text>
          ) : accs.length === 0 ? (
            <Text style={{ color: p.fgMute, fontSize: 13, paddingVertical: 12 }}>
              Henüz hesap eklenmemiş. Aşağıdan bağla.
            </Text>
          ) : (
            accs.map(a => (
              <View key={a.id} style={{
                flexDirection: 'row', alignItems: 'center', gap: 12,
                padding: Space[3] + 2, borderRadius: Radius.xl, borderWidth: 1,
                borderColor: p.line, backgroundColor: p.bg,
              }}>
                <View style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: p.bgSunk, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: p.fg, fontWeight: '700', fontSize: 16 }}>
                    {a.provider === 'gmail' ? 'G' : a.provider === 'icloud' ? '☁' : a.provider === 'outlook' ? 'O' : '✉'}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={{ fontWeight: '600', fontSize: 14, color: p.fg }}>{a.email}</Text>
                  <View style={{ flexDirection: 'row', gap: 6, marginTop: 3 }}>
                    <Text style={{ fontSize: 11, color: p.fgMute }}>{a.provider}</Text>
                    <Text style={{ fontSize: 11, color: p.fgMute }}>·</Text>
                    <Text style={{ fontSize: 11, color: a.status === 'active' ? p.success : p.fgMute }}>
                      {a.status === 'active' ? 'Senkron' : 'Duraklatıldı'}
                    </Text>
                  </View>
                </View>
                <IconButton icon={Icons.more} />
              </View>
            ))
          )}
        </View>

        <SectionLabel>EKLE</SectionLabel>
        <View style={{ paddingHorizontal: Space[3] + 2, gap: 8 }}>
          <ProviderTile provider="gmail"   hint="Yeni Gmail hesabı bağla" onPress={onAddAccount} />
          <ProviderTile provider="outlook" hint="Outlook / Microsoft 365" onPress={onAddAccount} />
          <ProviderTile provider="imap"    hint="IMAP / SMTP (gelişmiş)"  onPress={onAddAccount} />
        </View>

        <SectionLabel>İZİNLER</SectionLabel>
        <View style={{ paddingHorizontal: Space[3] + 2 }}>
          <View style={{ padding: Space[3] + 2, borderRadius: Radius.xl, borderWidth: 1, borderColor: p.line, backgroundColor: p.bg, gap: 4 }}>
            <PermRow label="AI analizine izin"           on />
            <View style={{ height: 1, backgroundColor: p.line, marginVertical: 4 }} />
            <PermRow label="Otomatik kategori"            on />
            <View style={{ height: 1, backgroundColor: p.line, marginVertical: 4 }} />
            <PermRow label="Önerileri otomatik onayla"    on={false} />
          </View>
        </View>
      </ScrollView>
    </ScreenShell>
  );
}

function PermRow({ label, on }: { label: string; on: boolean }) {
  const p = usePalette();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Text style={{ fontSize: 13, color: p.fg }}>{label}</Text>
      <Mono color={on ? p.ai : p.fgMute}>{on ? 'AÇIK' : 'KAPALI'}</Mono>
    </View>
  );
}
