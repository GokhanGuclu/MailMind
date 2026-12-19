// Bildirimler modalı — Inbox AppBar'daki bell ikonundan açılır.
// /notifications endpoint'inden çeker, tıklanınca okundu işaretler.

import { useMemo } from 'react';
import {
  Modal, View, Text, Pressable, FlatList, ActivityIndicator,
} from 'react-native';
import { ScreenShell, AppBar } from '../../shared/components/layout';
import { IconButton, Icons, Mono, Button } from '../../shared/components/ui';
import { usePalette } from '../../shared/theme/ThemeProvider';
import { Radius, Space } from '../../shared/theme/tokens';
import { notificationsApi, type Notification } from '../../shared/api/notifications';
import { useAsync } from '../../shared/hooks/useAsync';
import { shortDate } from '../../shared/format/mail';

export function NotificationsModal({
  visible, onClose,
}: { visible: boolean; onClose: () => void }) {
  const p = usePalette();

  const { data, loading, error, reload } = useAsync(
    () => notificationsApi.list({ limit: 50 }),
    [visible], // modal her açılışta yenile
  );

  // Backend ya {items, unreadCount} ya da düz array dönebilir — ikisini de tolere et
  const items: Notification[] = useMemo(() => {
    if (!data) return [];
    if (Array.isArray(data)) return data;
    return data.items ?? [];
  }, [data]);

  const unread = items.filter(n => !n.readAt);

  const handleTap = async (n: Notification) => {
    if (n.readAt) return;
    try { await notificationsApi.markRead(n.id); reload(); } catch { /* sessiz */ }
  };

  const markAll = async () => {
    if (unread.length === 0) return;
    try { await notificationsApi.markAllRead(); reload(); } catch { /* sessiz */ }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <ScreenShell>
        <AppBar
          title="Bildirimler"
          left={<IconButton icon={Icons.x} onPress={onClose} />}
          right={
            unread.length > 0 ? (
              <View style={{ marginLeft: 4 }}>
                <Button label="Tümünü okundu işaretle" variant="ghost" size="sm" onPress={markAll} />
              </View>
            ) : null
          }
        />

        {loading && items.length === 0 ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator color={p.fgMute} />
          </View>
        ) : error ? (
          <View style={{ padding: 24 }}>
            <Text style={{ color: p.fgMute, fontSize: 13, textAlign: 'center' }}>{error.message}</Text>
          </View>
        ) : items.length === 0 ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
            <Text style={{ fontSize: 28, marginBottom: 10 }}>🔔</Text>
            <Text style={{ color: p.fg, fontSize: 14, fontWeight: '600', marginBottom: 4 }}>Bildirim yok</Text>
            <Text style={{ color: p.fgMute, fontSize: 12, textAlign: 'center' }}>
              Yeni mail veya AI önerileri burada görünür.
            </Text>
          </View>
        ) : (
          <FlatList
            data={items}
            keyExtractor={(n) => n.id}
            contentContainerStyle={{ padding: Space[3] + 2 }}
            ItemSeparatorComponent={() => <View style={{ height: 6 }} />}
            renderItem={({ item }) => <NotifRow n={item} onPress={() => handleTap(item)} />}
          />
        )}
      </ScreenShell>
    </Modal>
  );
}

function NotifRow({ n, onPress }: { n: Notification; onPress: () => void }) {
  const p = usePalette();
  const unread = !n.readAt;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [{
        flexDirection: 'row', gap: 10, alignItems: 'flex-start',
        padding: 12, borderRadius: Radius.lg,
        borderWidth: 1, borderColor: unread ? p.aiLine : p.line,
        backgroundColor: unread ? p.aiSoft : (pressed ? p.tap : p.bg),
      }]}
    >
      <View style={{ width: 8, marginTop: 6 }}>
        {unread ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: p.ai }} /> : null}
      </View>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          <Text style={{ flex: 1, color: p.fg, fontSize: 14, fontWeight: unread ? '700' : '500' }}>{n.title}</Text>
          <Mono>{shortDate(n.createdAt)}</Mono>
        </View>
        {n.body ? (
          <Text style={{ color: p.fgMute, fontSize: 12.5, marginTop: 3, lineHeight: 18 }} numberOfLines={3}>
            {n.body}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}
