// FolderDrawer — slide-up sheet listing folders + AI sections + accounts.
// Hesaplar API'den; proposals badge proposals.count'tan; user auth context'ten.

import { View, Text, ScrollView, Pressable } from 'react-native';
import { ScreenShell, AppBar } from '../../shared/components/layout';
import { IconButton, Icons, Avatar, AiPill, Mono } from '../../shared/components/ui';
import { usePalette } from '../../shared/theme/ThemeProvider';
import { Radius, Space } from '../../shared/theme/tokens';
import { useAuth } from '../../shared/auth/auth-context';
import { accountsApi } from '../../shared/api/accounts';
import { proposalsApi } from '../../shared/api/proposals';
import { useAsync } from '../../shared/hooks/useAsync';

type FolderId = 'inbox' | 'drafts' | 'sent' | 'starred' | 'spam';

export function FolderDrawer({
  onClose, onPickFolder, onOpenSettings,
}: { onClose?: () => void; onPickFolder?: (f: FolderId) => void; onOpenSettings?: () => void }) {
  const p = usePalette();
  const { user } = useAuth();

  const { data: accounts } = useAsync(() => accountsApi.list(), []);
  const { data: proposalsCount } = useAsync(() => proposalsApi.count(), []);

  const accs = accounts ?? [];
  const proposalsTotal = proposalsCount?.total ?? 0;

  const row = (
    Icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>,
    label: string, count: string | number, active = false, aiBadge = false,
    onPress?: () => void,
  ) => (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [{
        flexDirection: 'row', alignItems: 'center', gap: 12,
        paddingHorizontal: 12, paddingVertical: 11, borderRadius: Radius.md,
        backgroundColor: active ? p.bgSoft : (pressed ? p.tap : 'transparent'),
      }]}
    >
      <Icon size={18} color={active ? p.fg : p.fgMute} strokeWidth={1.7} />
      <Text style={{ flex: 1, fontSize: 14, fontWeight: active ? '600' : '500', color: p.fg }}>{label}</Text>
      {aiBadge ? <AiPill label="AI" /> : null}
      <Mono>{count}</Mono>
    </Pressable>
  );

  const displayName = user?.email?.split('@')[0] ?? 'Kullanıcı';

  return (
    <ScreenShell>
      <AppBar left={<IconButton icon={Icons.x} onPress={onClose} />} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: Space[3] + 2, paddingBottom: 16 }}>
        {/* Profile header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 14 }}>
          <Avatar name={displayName} size={42} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: p.fg, fontWeight: '600', fontSize: 15 }}>{displayName}</Text>
            <Text style={{ color: p.fgMute, fontSize: 12, marginTop: 2 }}>{user?.email ?? ''}</Text>
          </View>
          <IconButton icon={Icons.settings} onPress={onOpenSettings} />
        </View>

        <Mono style={{ marginTop: 6, marginBottom: 4 }}>KLASÖRLER</Mono>
        <View style={{ gap: 2 }}>
          {row(Icons.inbox,   'Gelen kutusu', '',     true,  false, () => onPickFolder?.('inbox'))}
          {row(Icons.star,    'Yıldızlı',     '',     false, false, () => onPickFolder?.('starred'))}
          {row(Icons.drafts,  'Taslaklar',    '',     false, false, () => onPickFolder?.('drafts'))}
          {row(Icons.send,    'Gönderilen',   '',     false, false, () => onPickFolder?.('sent'))}
          {row(Icons.shield,  'Spam',         '',     false, true,  () => onPickFolder?.('spam'))}
          {row(Icons.trash,   'Çöp kutusu',   '')}
        </View>

        <Mono style={{ marginTop: 14, marginBottom: 4 }}>AI</Mono>
        <View style={{ gap: 2 }}>
          {row(Icons.sparkles, 'Öneriler',      proposalsTotal)}
          {row(Icons.bell,     'Anımsatıcılar', '')}
          {row(Icons.chart,    'İstatistikler', '30g')}
        </View>

        <Mono style={{ marginTop: 14, marginBottom: 4 }}>{`HESAPLAR · ${accs.length}`}</Mono>
        <View style={{ gap: 2 }}>
          {accs.map(a => (
            <View key={a.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 10, borderRadius: Radius.md }}>
              <View style={{ width: 24, height: 24, borderRadius: 6, backgroundColor: p.bgSunk, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: p.fg, fontWeight: '700', fontSize: 11 }}>
                  {a.provider === 'gmail' ? 'G' : a.provider === 'icloud' ? '☁' : a.provider === 'outlook' ? 'O' : '✉'}
                </Text>
              </View>
              <Text numberOfLines={1} style={{ flex: 1, fontSize: 13, color: p.fg }}>{a.email}</Text>
              <Mono color={a.status === 'active' ? p.success : p.fgMute}>
                {a.status === 'active' ? '●' : '○'}
              </Mono>
            </View>
          ))}
          {accs.length === 0 ? (
            <Text style={{ paddingHorizontal: 12, paddingVertical: 8, fontSize: 12, color: p.fgMute }}>
              Henüz bağlı hesap yok.
            </Text>
          ) : null}
        </View>
      </ScrollView>
    </ScreenShell>
  );
}
