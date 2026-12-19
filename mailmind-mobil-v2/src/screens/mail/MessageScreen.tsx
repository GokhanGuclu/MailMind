// Message reader — AI summary card with extracted action chips, then body.
// Mesajı `getOneById` ile (account bilmeden) çeker; AI özet butonu ile sentez tetikler.

import { useState } from 'react';
import {
  View, Text, ScrollView, Pressable, ActivityIndicator, Alert,
  Platform, ActionSheetIOS,
} from 'react-native';
import { ScreenShell, AppBar } from '../../shared/components/layout';
import { IconButton, Icons, Avatar, CategoryBadge, AiCard, Button, Mono } from '../../shared/components/ui';
import { usePalette } from '../../shared/theme/ThemeProvider';
import { Radius, Space } from '../../shared/theme/tokens';
import { messagesApi, type ApiMessage } from '../../shared/api/messages';
import { useAsync } from '../../shared/hooks/useAsync';
import { senderName, senderEmail, shortDate, categoryUiKey, CATEGORY_OPTIONS } from '../../shared/format/mail';
import { MailBody } from '../../shared/components/MailBody';
import type { ComposePrefill } from './ComposeScreen';

export function MessageScreen({
  messageId, onBack, onReply,
}: {
  messageId: string;
  onBack?: () => void;
  /** Compose modal'ı belirli prefill ile açar (reply/forward). */
  onReply?: (prefill?: ComposePrefill) => void;
}) {
  const p = usePalette();
  const { data: m, loading, error, reload } = useAsync<ApiMessage>(
    () => messagesApi.getOneById(messageId),
    [messageId],
  );
  const [summarizing, setSummarizing] = useState(false);
  const [starBusy, setStarBusy] = useState(false);
  const [archiveBusy, setArchiveBusy] = useState(false);

  const summarize = async () => {
    if (!m || summarizing) return;
    setSummarizing(true);
    try {
      await messagesApi.summarize(m.mailboxAccountId, m.id);
      reload();
    } catch { /* hata sessiz — UI mevcut state'i korur */ }
    finally { setSummarizing(false); }
  };

  const toggleStar = async () => {
    if (!m || starBusy) return;
    setStarBusy(true);
    try {
      await messagesApi.toggleStar(m.mailboxAccountId, m.id);
      reload();
    } catch (err: any) {
      Alert.alert('Yıldız değiştirilemedi', err?.message ?? String(err));
    } finally {
      setStarBusy(false);
    }
  };

  const archive = () => {
    if (!m || archiveBusy) return;
    Alert.alert(
      'Maili sil',
      'Bu mail çöp kutusuna taşınsın mı?',
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Taşı', style: 'destructive', onPress: async () => {
            setArchiveBusy(true);
            try {
              await messagesApi.move(m.mailboxAccountId, m.id, 'TRASH');
              onBack?.();
            } catch (err: any) {
              Alert.alert('İşlem başarısız', err?.message ?? String(err));
            } finally {
              setArchiveBusy(false);
            }
          },
        },
      ],
    );
  };

  // Kategori dropdown — 10 BERTurk sınıfından birini seç → PATCH /category
  const pickCategory = () => {
    if (!m) return;
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: [...CATEGORY_OPTIONS, 'İptal'], cancelButtonIndex: CATEGORY_OPTIONS.length, title: 'Kategori seç' },
        async (idx) => {
          if (idx < CATEGORY_OPTIONS.length) await applyCategory(CATEGORY_OPTIONS[idx]);
        },
      );
    } else {
      // Android için Alert (3+ seçenek olduğu için sıralı dialog)
      Alert.alert('Kategori seç', undefined, [
        ...CATEGORY_OPTIONS.map((c) => ({ text: c, onPress: () => applyCategory(c) })),
        { text: 'İptal', style: 'cancel' as const },
      ]);
    }
  };

  const applyCategory = async (category: string) => {
    if (!m) return;
    try {
      await messagesApi.updateCategory(m.mailboxAccountId, m.id, category);
      reload();
    } catch (err: any) {
      Alert.alert('Kategori değiştirilemedi', err?.message ?? String(err));
    }
  };

  // Reply: alıcı = orijinal göndericinin e-posta adresi
  const reply = () => {
    if (!m) return;
    onReply?.({
      to: [senderEmail(m.from)].filter(Boolean) as string[],
      subject: prefixSubject(m.subject, 'Re:'),
      body: quoteBody(m, false),
      accountId: m.mailboxAccountId,
    });
  };

  // Forward: alıcı boş, gövdeye orijinal mail eklenir
  const forward = () => {
    if (!m) return;
    onReply?.({
      to: [],
      subject: prefixSubject(m.subject, 'Fwd:'),
      body: quoteBody(m, true),
      accountId: m.mailboxAccountId,
    });
  };

  if (loading || !m) {
    return (
      <ScreenShell>
        <AppBar left={<IconButton icon={Icons.back} onPress={onBack} />} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          {error ? (
            <Text style={{ color: p.fgMute, fontSize: 13 }}>{error.message}</Text>
          ) : (
            <ActivityIndicator color={p.fgMute} />
          )}
        </View>
      </ScreenShell>
    );
  }

  const uiKey = categoryUiKey(m.category);
  const senderStr = senderName(m.from);

  return (
    <ScreenShell>
      <AppBar
        left={<IconButton icon={Icons.back} onPress={onBack} />}
        right={<>
          <IconButton
            icon={Icons.star}
            color={m.isStarred ? p.warning : undefined}
            onPress={toggleStar}
          />
          <IconButton icon={Icons.archive} onPress={archive} />
          <IconButton icon={Icons.more} />
        </>}
      />

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 12 }}>
        {/* Subject header */}
        <View style={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            {/* Kategori rozeti tıklanabilir — kategoriyi değiştir */}
            <Pressable onPress={pickCategory} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              {uiKey && m.category ? (
                <CategoryBadge category={uiKey} label={m.category} />
              ) : (
                <View style={{
                  paddingHorizontal: 8, paddingVertical: 2, borderRadius: Radius.pill,
                  borderWidth: 1, borderColor: p.line, backgroundColor: p.bgSoft,
                }}>
                  <Text style={{ color: p.fgMute, fontSize: 11, fontWeight: '700' }}>Kategorisiz</Text>
                </View>
              )}
              <Icons.chevDn size={12} color={p.fgFaint} strokeWidth={1.7} />
            </Pressable>
            {m.categoryConfidence ? (
              <Mono>{`%${Math.round(m.categoryConfidence * 100)} GÜVEN`}</Mono>
            ) : null}
          </View>

          <Text style={{ fontSize: 22, fontWeight: '600', color: p.fg, lineHeight: 28, letterSpacing: -0.4, marginBottom: 14 }}>
            {m.subject ?? '(Konusuz)'}
          </Text>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Avatar name={senderStr} size={40} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: p.fg, fontWeight: '600', fontSize: 14 }}>{senderStr}</Text>
              <Text numberOfLines={1} style={{ color: p.fgMute, fontSize: 12, marginTop: 2 }}>
                {senderEmail(m.from)} · bana
              </Text>
            </View>
            <Mono>{shortDate(m.date).toUpperCase()}</Mono>
          </View>
        </View>

        {/* AI summary — mevcut veya tetiklenebilir */}
        <View style={{ paddingHorizontal: Space[3] + 2 }}>
          {m.aiSummary ? (
            <AiCard label="AI ÖZETİ" time="qwen2.5">
              <Text style={{ fontSize: 14, lineHeight: 22, color: p.fg }}>{m.aiSummary}</Text>
            </AiCard>
          ) : (
            <View style={{ padding: 14, borderRadius: Radius.xl, borderWidth: 1, borderColor: p.line, backgroundColor: p.bg }}>
              <Text style={{ fontSize: 13, color: p.fgMute, marginBottom: 10 }}>
                Bu mail için henüz AI özeti üretilmedi.
              </Text>
              <Button
                label={summarizing ? 'Üretiliyor…' : 'AI özeti üret'}
                variant="ai"
                icon={Icons.sparkles}
                size="sm"
                onPress={summarize}
              />
            </View>
          )}
        </View>

        {/* Body — HTML varsa WebView, yoksa düz metin */}
        <View style={{ height: Space[3] + 2 }} />
        <MailBody bodyHtml={m.bodyHtml ?? null} bodyText={m.bodyText ?? null} snippet={m.snippet ?? null} />
      </ScrollView>

      {/* Action bar — Yanıtla / İlet (AI yaz şimdilik kaldırıldı) */}
      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: Space[3] + 2, paddingVertical: 8, borderTopWidth: 1, borderTopColor: p.line }}>
        <View style={{ flex: 1 }}><Button label="Yanıtla" variant="ghost" icon={Icons.reply}   onPress={reply}   block /></View>
        <View style={{ flex: 1 }}><Button label="İlet"    variant="ghost" icon={Icons.forward} onPress={forward} block /></View>
      </View>
    </ScreenShell>
  );
}

// ── Yardımcılar ──────────────────────────────────────────────

function prefixSubject(subject: string | null | undefined, prefix: 'Re:' | 'Fwd:'): string {
  const s = (subject ?? '').trim();
  if (!s) return prefix;
  // Halihazırda aynı prefix varsa tekrar ekleme
  if (new RegExp(`^${prefix}\\s`, 'i').test(s)) return s;
  return `${prefix} ${s}`;
}

function quoteBody(m: ApiMessage, isForward: boolean): string {
  const sender = senderName(m.from);
  const date = m.date ? new Date(m.date).toLocaleString('tr-TR') : '';
  const original = (m.bodyText ?? m.snippet ?? '').trim();
  // Çok uzun gövdeleri 2000 karakterle sınırla
  const trimmed = original.length > 2000 ? original.slice(0, 2000) + '\n[...]' : original;
  const quoted = trimmed.split('\n').map(l => `> ${l}`).join('\n');
  if (isForward) {
    return `\n\n---------- İletilen ileti ----------\nKimden: ${sender} <${senderEmail(m.from)}>\nTarih: ${date}\nKonu: ${m.subject ?? ''}\n\n${trimmed}`;
  }
  return `\n\n${date} tarihinde ${sender} yazdı:\n${quoted}`;
}
