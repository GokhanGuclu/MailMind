// Inbox screen — large-title app bar, filter chips (status + category),
// then a list of MailRow entries grouped by date.

import { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, ActivityIndicator, TextInput, Pressable } from 'react-native';
import { ScreenShell, AppBar, SectionLabel } from '../../shared/components/layout';
import { IconButton, Icons, Chip, Mono } from '../../shared/components/ui';
import { SwipeableMailRow } from '../../shared/components/SwipeableMailRow';
import { usePalette } from '../../shared/theme/ThemeProvider';
import { messagesApi, type ApiMessage } from '../../shared/api/messages';
import { useAsync } from '../../shared/hooks/useAsync';
import { useAuth } from '../../shared/auth/auth-context';
import { notificationsApi } from '../../shared/api/notifications';
import { NotificationsModal } from '../notifications/NotificationsModal';
import { Radius, Space } from '../../shared/theme/tokens';

export function InboxScreen({
  onOpenMessage, onOpenDrawer,
}: {
  onOpenMessage?: (id: string) => void;
  onOpenDrawer?: () => void;
  onOpenAi?: () => void;
}) {
  const p = usePalette();
  const { user } = useAuth();
  const [filter, setFilter] = useState<'all' | 'unread' | 'ai'>('all');
  // Seçili kategori (null = tüm kategoriler)
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  // Kategori chip listesi açık mı
  const [showCategories, setShowCategories] = useState(false);
  // Arama: AppBar yerini alır, query 300ms debounce ile server-side filtreye gider
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setSearchQuery(searchInput.trim()), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { data, loading, error, reload } = useAsync(
    () => messagesApi.listAll({
      folder: searchQuery ? undefined : 'INBOX',  // arama tüm klasörlerde dolaşsın
      q: searchQuery || undefined,
      limit: 50,
    }),
    [searchQuery],
  );

  const closeSearch = () => {
    setSearchOpen(false);
    setSearchInput('');
    setSearchQuery('');
  };

  // Bildirimler modalı + unread sayım
  const [notifOpen, setNotifOpen] = useState(false);
  const { data: notifUnread, reload: reloadNotif } = useAsync(
    () => notificationsApi.unreadCount(),
    [],
  );

  // Swipe aksiyonları — backend'de ARCHIVE klasörü yok; arşivleme
  // pratikte "okundu işaretle + listede bırak" demek. Sil ise TRASH'e taşır.
  const archiveMessage = async (msg: ApiMessage) => {
    try {
      if (!msg.isRead) {
        await messagesApi.markAsRead(msg.mailboxAccountId, msg.id);
      }
      reload();
    } catch { /* sessiz — bir sonraki reload'ta tutarlı olur */ }
  };

  const deleteMessage = async (msg: ApiMessage) => {
    try {
      await messagesApi.move(msg.mailboxAccountId, msg.id, 'TRASH');
      reload();
    } catch { /* sessiz */ }
  };

  const all = data?.items ?? [];

  // Kategorileri ve adetlerini hesapla (sadece gelen kutusu içinden)
  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    all.forEach(m => {
      if (m.category) counts.set(m.category, (counts.get(m.category) ?? 0) + 1);
    });
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [all]);

  const messages = useMemo(() => {
    let xs = all;
    if (filter === 'unread') xs = xs.filter(m => !m.isRead);
    if (filter === 'ai')     xs = xs.filter(m => Boolean(m.aiSummary));
    if (categoryFilter)      xs = xs.filter(m => m.category === categoryFilter);
    return xs;
  }, [all, filter, categoryFilter]);

  const unreadCount = all.filter(m => !m.isRead).length;
  const aiCount     = all.filter(m => Boolean(m.aiSummary)).length;

  const today = messages.slice(0, 4);
  const older = messages.slice(4);

  return (
    <ScreenShell>
      {searchOpen ? (
        <View style={{
          flexDirection: 'row', alignItems: 'center', gap: 8,
          paddingHorizontal: 12, paddingTop: 12, paddingBottom: 8,
          borderBottomWidth: 1, borderBottomColor: p.line,
        }}>
          <View style={{
            flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8,
            paddingHorizontal: 12, paddingVertical: 8,
            borderRadius: Radius.md, backgroundColor: p.bgSoft,
          }}>
            <Icons.search size={16} color={p.fgMute} strokeWidth={1.7} />
            <TextInput
              value={searchInput}
              onChangeText={setSearchInput}
              placeholder="Posta, kişi, ek dosya ara..."
              placeholderTextColor={p.fgFaint}
              autoFocus
              returnKeyType="search"
              style={{ flex: 1, color: p.fg, fontSize: 14, padding: 0 }}
            />
            {searchInput.length > 0 ? (
              <Pressable onPress={() => setSearchInput('')} hitSlop={8}>
                <Icons.x size={14} color={p.fgMute} strokeWidth={1.7} />
              </Pressable>
            ) : null}
          </View>
          <Pressable onPress={closeSearch} hitSlop={8} style={{ paddingHorizontal: 6 }}>
            <Text style={{ color: p.fg, fontSize: 14, fontWeight: '500' }}>İptal</Text>
          </Pressable>
        </View>
      ) : (
        <AppBar
          large
          subtitle={
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Mono>{user?.email ?? '—'}</Mono>
              <Icons.chevDn size={11} color={p.fgFaint} strokeWidth={1.7} />
            </View>
          }
          title="Gelen kutusu"
          right={<>
            <IconButton icon={Icons.search} onPress={() => setSearchOpen(true)} />
            <View>
              <IconButton icon={Icons.bell} onPress={() => setNotifOpen(true)} />
              {(notifUnread?.count ?? 0) > 0 ? (
                <View style={{
                  position: 'absolute', top: 6, right: 6, minWidth: 14, height: 14, paddingHorizontal: 3,
                  borderRadius: 7, backgroundColor: p.danger, alignItems: 'center', justifyContent: 'center',
                }}>
                  <Text style={{ color: '#fff', fontSize: 9, fontWeight: '700' }}>
                    {notifUnread!.count > 9 ? '9+' : notifUnread!.count}
                  </Text>
                </View>
              ) : null}
            </View>
            <IconButton icon={Icons.more} onPress={onOpenDrawer} />
          </>}
        />
      )}

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 16 }}>
        {/* Filter chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: Space[3] + 2, paddingTop: Space[2] + 2, paddingBottom: Space[2], gap: 6 }}>
          <Chip label={`Tümü · ${all.length}`}         active={filter === 'all' && !categoryFilter} onPress={() => { setFilter('all'); setCategoryFilter(null); }} />
          <Chip label={`Okunmamış · ${unreadCount}`}   active={filter === 'unread'} onPress={() => setFilter('unread')} />
          <Chip label={categoryFilter ? `Kategori: ${categoryFilter}` : 'Kategori'}
                icon={Icons.filter}
                active={showCategories || Boolean(categoryFilter)}
                onPress={() => setShowCategories(s => !s)} />
          <Chip label={`AI özetli · ${aiCount}`}       active={filter === 'ai'}     onPress={() => setFilter('ai')} />
        </ScrollView>

        {/* Kategori chip listesi (açıldığında) */}
        {showCategories && categories.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: Space[3] + 2, paddingBottom: Space[2] + 2, gap: 6 }}>
            <Chip
              label="Tüm kategoriler"
              active={categoryFilter === null}
              onPress={() => setCategoryFilter(null)}
            />
            {categories.map(([cat, count]) => (
              <Chip
                key={cat}
                label={`${cat} · ${count}`}
                active={categoryFilter === cat}
                onPress={() => setCategoryFilter(categoryFilter === cat ? null : cat)}
              />
            ))}
          </ScrollView>
        ) : null}

        {loading && all.length === 0 ? (
          <View style={{ paddingVertical: 48, alignItems: 'center' }}>
            <ActivityIndicator color={p.fgMute} />
          </View>
        ) : error ? (
          <View style={{ padding: 24 }}>
            <Text style={{ color: p.fgMute, fontSize: 13, textAlign: 'center' }}>
              Gelen kutusu yüklenemedi.
            </Text>
            <Text style={{ color: p.fgFaint, fontSize: 11, marginTop: 6, textAlign: 'center' }}>
              {error.message}
            </Text>
          </View>
        ) : (
          <>
            <SectionLabel right={<IconButton icon={Icons.refresh} size={28} color={p.fgMute} onPress={reload} />}>
              {today.length > 0 ? 'SON GELENLER' : ' '}
            </SectionLabel>
            {today.map((m: ApiMessage) => (
              <SwipeableMailRow
                key={m.id}
                msg={m}
                onPress={() => onOpenMessage?.(m.id)}
                onArchive={() => archiveMessage(m)}
                onDelete={() => deleteMessage(m)}
              />
            ))}

            {older.length > 0 ? (
              <>
                <SectionLabel>ÖNCEKİ</SectionLabel>
                {older.map((m: ApiMessage) => (
                  <SwipeableMailRow
                    key={m.id}
                    msg={m}
                    onPress={() => onOpenMessage?.(m.id)}
                    onArchive={() => archiveMessage(m)}
                    onDelete={() => deleteMessage(m)}
                  />
                ))}
              </>
            ) : null}

            {messages.length === 0 ? (
              <View style={{ paddingVertical: 32, alignItems: 'center' }}>
                <Text style={{ color: p.fgMute, fontSize: 13 }}>
                  {categoryFilter || filter !== 'all' ? 'Bu filtreye uyan mail yok.' : 'Henüz mail yok.'}
                </Text>
              </View>
            ) : null}
          </>
        )}

      </ScrollView>

      <NotificationsModal
        visible={notifOpen}
        onClose={() => { setNotifOpen(false); reloadNotif(); }}
      />
    </ScreenShell>
  );
}
