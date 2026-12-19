// MailRow — a single mail entry row used in Inbox / Drafts / Sent /
// Starred / Spam. Theme-aware, supports unread dot + AI-summary pill.
// Artık doğrudan ApiMessage tipini (veya minimum subset'i) kabul eder.

import { Pressable, Text, View, StyleSheet } from 'react-native';
import { usePalette } from '../theme/ThemeProvider';
import { Radius, Space } from '../theme/tokens';
import { Avatar, AiPill, CategoryBadge, Icons } from './ui';
import type { ApiMessage } from '../api/messages';
import { senderName, shortDate, preview, categoryUiKey } from '../format/mail';

// Row için gereken minimum field seti — API mesajının subset'i.
// Stub/draft listelerinde (henüz API'ye bağlı değiller) inline objelerle
// de doldurulabilir; bu yüzden tüm alanlar opsiyonel.
export type MailRowMessage = Partial<Pick<ApiMessage, 'id' | 'subject' | 'snippet' | 'bodyText' | 'aiSummary' | 'category'>> & {
  // Override-friendly UI alanları (formatlanmış görünüm istenirse direkt verilebilir)
  from?: string | null;
  sender?: string;
  date?: string;        // ISO veya kısa string
  preview?: string;
  unread?: boolean;
  hasAi?: boolean;
  attachments?: string[];
};

export function MailRow({ msg, onPress }: {
  msg: MailRowMessage;
  onPress?: () => void;
}) {
  const p = usePalette();

  const sender = msg.sender ?? senderName(msg.from ?? null);
  const subject = msg.subject ?? '(Konusuz)';
  const prev = msg.preview ?? preview({ snippet: msg.snippet ?? null, bodyText: msg.bodyText ?? null });
  const dateStr = msg.date && /\d{4}-\d{2}-\d{2}/.test(msg.date) ? shortDate(msg.date) : (msg.date ?? '');
  const hasAi = msg.hasAi ?? Boolean(msg.aiSummary);
  const attachments = msg.attachments ?? [];
  const catKey = categoryUiKey(msg.category);
  const catLabel = msg.category ?? null;

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [
      mailRowStyles.row,
      { borderBottomColor: p.lineSoft, backgroundColor: pressed ? p.tap : 'transparent' },
    ]}>
      {/* Unread dot */}
      {msg.unread ? (
        <View style={[mailRowStyles.dot, { backgroundColor: hasAi ? p.ai : p.fg }]} />
      ) : (
        <View style={mailRowStyles.dotPlaceholder} />
      )}

      <Avatar name={sender} />

      <View style={{ flex: 1, gap: 3 }}>
        <View style={mailRowStyles.topRow}>
          <Text numberOfLines={1} style={{ flex: 1, color: p.fg, fontWeight: msg.unread ? '700' : '600', fontSize: 14, letterSpacing: -0.1 }}>
            {sender}
          </Text>
          <Text style={{ color: p.fgMute, fontSize: 11 }}>{dateStr}</Text>
        </View>
        <Text numberOfLines={1} style={{ color: p.fg, fontSize: 14, fontWeight: msg.unread ? '600' : '400' }}>
          {subject}
        </Text>
        <Text numberOfLines={1} style={{ color: p.fgMute, fontSize: 13 }}>
          {prev}
        </Text>
        {(catKey || hasAi || attachments.length > 0) && (
          <View style={mailRowStyles.metaRow}>
            {catKey && catLabel ? <CategoryBadge category={catKey} label={catLabel} /> : null}
            {hasAi ? <AiPill label="AI özet" /> : null}
            {attachments.map((a) => (
              <View key={a} style={[mailRowStyles.attach, { backgroundColor: p.bg, borderColor: p.line }]}>
                <Icons.attach size={11} color={p.fgMute} strokeWidth={1.7} />
                <Text style={{ color: p.fgSoft, fontSize: 11 }}>{a}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </Pressable>
  );
}

const mailRowStyles = StyleSheet.create({
  row: {
    flexDirection: 'row', gap: 10, paddingVertical: 14, paddingHorizontal: Space[3] + 2,
    borderBottomWidth: StyleSheet.hairlineWidth, alignItems: 'flex-start',
  },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 16, marginRight: 0, marginLeft: -2 },
  dotPlaceholder: { width: 6, marginTop: 16, marginRight: 0, marginLeft: -2 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  attach: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: Radius.pill, borderWidth: 1,
  },
});
