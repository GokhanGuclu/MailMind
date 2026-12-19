// Compose — webdeki ComposeView'in mobil eşdeğeri.
// Özellikler:
//   - Hesap seçici (ActionSheet)
//   - Alıcı + Cc chip girişi (Enter / virgül / space ile chip oluşturur)
//   - Cc/Bcc toggle
//   - Konu
//   - Çok satırlı düz metin gövde
//   - Ton seçici (4 kart) + AI ile yaz (POST /ai/compose)
//   - Autosave taslak (800ms debounce → POST/PATCH /drafts)
//   - Gönder (POST /messages/send) → başarılı ise taslak silinir

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View, Text, ScrollView, TextInput, Pressable, KeyboardAvoidingView,
  Platform, Alert, ActionSheetIOS, ActivityIndicator,
} from 'react-native';
import { ScreenShell, AppBar } from '../../shared/components/layout';
import { IconButton, Icons, Button, Mono, Sparkle } from '../../shared/components/ui';
import { usePalette } from '../../shared/theme/ThemeProvider';
import { Radius, Space } from '../../shared/theme/tokens';
import { accountsApi, type MailboxAccount } from '../../shared/api/accounts';
import { messagesApi } from '../../shared/api/messages';
import { aiApi } from '../../shared/api/ai-compose';
import { draftsApi } from '../../shared/api/drafts';
import { useAsync } from '../../shared/hooks/useAsync';

type Tone = { key: 'formal' | 'friendly' | 'concise' | 'persuasive'; em: string; sub: string };
const TONES: Tone[] = [
  { key: 'formal',     em: 'Profesyonel', sub: 'Net ve resmi' },
  { key: 'friendly',   em: 'Sıcak',       sub: 'Samimi ton' },
  { key: 'concise',    em: 'Kısa',        sub: 'Direkt, 3 cümle' },
  { key: 'persuasive', em: 'İkna edici',  sub: 'Eylem odaklı' },
];

export type ComposePrefill = {
  to?: string[];
  cc?: string[];
  subject?: string;
  body?: string;
  /** Reply/forward'tan geliyorsa o mailin hesabıyla başla. */
  accountId?: string;
};

export function ComposeScreen({ onClose, prefill }: { onClose?: () => void; prefill?: ComposePrefill }) {
  const p = usePalette();

  // Hesap
  const { data: accounts } = useAsync(() => accountsApi.list(), []);
  const [accountId, setAccountId] = useState<string | null>(prefill?.accountId ?? null);
  useEffect(() => {
    if (!accountId && accounts && accounts.length > 0) {
      const active = accounts.find(a => a.status === 'active') ?? accounts[0];
      setAccountId(active.id);
    }
  }, [accounts, accountId]);
  const activeAccount = accounts?.find(a => a.id === accountId) ?? null;

  // Alıcılar & alanlar — prefill ile başlat
  const [recipients, setRecipients] = useState<string[]>(prefill?.to ?? []);
  const [toBuf, setToBuf] = useState('');
  const [showCc, setShowCc] = useState((prefill?.cc?.length ?? 0) > 0);
  const [cc, setCc] = useState<string[]>(prefill?.cc ?? []);
  const [ccBuf, setCcBuf] = useState('');
  const [subject, setSubject] = useState(prefill?.subject ?? '');
  const [body, setBody] = useState(prefill?.body ?? '');

  // Ton + AI durumu
  const [tone, setTone] = useState<number>(0);
  const [aiLoading, setAiLoading] = useState(false);

  // Draft & save durumu
  const [draftId, setDraftId] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [sending, setSending] = useState(false);

  // ── Chip giriş yardımcıları ───────────────────────────────────
  const commitRecipient = (raw: string, target: 'to' | 'cc') => {
    const v = raw.trim().replace(/[,;]+$/, '').trim();
    if (!v) return;
    if (target === 'to') {
      setRecipients(r => Array.from(new Set([...r, v])));
      setToBuf('');
    } else {
      setCc(r => Array.from(new Set([...r, v])));
      setCcBuf('');
    }
  };

  const handleChipKey = (
    text: string, target: 'to' | 'cc',
  ): boolean => {
    // Virgül / noktalı virgül yazılırsa chip oluştur
    if (/[,;]/.test(text)) {
      commitRecipient(text, target);
      return true;
    }
    return false;
  };

  // ── Autosave (debounce 800ms) ─────────────────────────────────
  const draftIdRef = useRef<string | null>(null);
  draftIdRef.current = draftId;

  useEffect(() => {
    if (!accountId) return;
    const isEmpty = !subject && !body.trim() && recipients.length === 0 && cc.length === 0;
    if (isEmpty) return;
    const t = setTimeout(async () => {
      try {
        const payload = {
          to: recipients, cc, subject,
          bodyText: body || undefined,
        };
        if (draftIdRef.current) {
          await draftsApi.update(accountId, draftIdRef.current, payload);
        } else {
          const d = await draftsApi.create(accountId, payload);
          setDraftId(d.id);
        }
        setSavedAt(new Date());
      } catch { /* sessiz — sonraki tickte tekrar denenir */ }
    }, 800);
    return () => clearTimeout(t);
  }, [accountId, recipients, cc, subject, body]);

  // ── Hesap seçim sheet'i ──────────────────────────────────────
  const pickAccount = useCallback(() => {
    if (!accounts || accounts.length < 2) return;
    const options = accounts.map(a => `${a.email} · ${a.provider}`);
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: [...options, 'İptal'], cancelButtonIndex: options.length, title: 'Gönderen hesap' },
        (idx) => {
          if (idx < options.length) setAccountId(accounts[idx].id);
        },
      );
    } else {
      Alert.alert('Gönderen hesap', undefined, [
        ...accounts.map((a) => ({ text: `${a.email} · ${a.provider}`, onPress: () => setAccountId(a.id) })),
        { text: 'İptal', style: 'cancel' as const },
      ]);
    }
  }, [accounts]);

  // ── AI ile yaz ────────────────────────────────────────────────
  const askAi = async () => {
    const prompt = (body.trim() || subject.trim());
    if (prompt.length < 3) {
      Alert.alert('AI taslak', 'Önce ne yazmak istediğini gir, sonra AI taslağı oluştursun.');
      return;
    }
    setAiLoading(true);
    try {
      const res = await aiApi.compose({
        prompt,
        language: 'tr',
        tone: TONES[tone].key,
        length: TONES[tone].key === 'concise' ? 'short' : 'normal',
      });
      if (res.subject) setSubject(res.subject);
      if (res.bodyText) setBody(res.bodyText);
      else if (res.bodyHtml) setBody(stripHtml(res.bodyHtml));
    } catch (err: any) {
      Alert.alert('AI yazımı başarısız', err?.message ?? String(err));
    } finally {
      setAiLoading(false);
    }
  };

  // ── Gönder ────────────────────────────────────────────────────
  const send = async () => {
    if (sending) return;
    // Tampondaki yazıyı chip'e dönüştür
    if (toBuf.trim()) commitRecipient(toBuf, 'to');
    if (ccBuf.trim()) commitRecipient(ccBuf, 'cc');

    if (!accountId) { Alert.alert('Gönderim hatası', 'Önce bir mail hesabı bağlamalısın.'); return; }
    if (recipients.length === 0 && !toBuf.trim()) {
      Alert.alert('Eksik bilgi', 'En az bir alıcı ekle.');
      return;
    }
    setSending(true);
    try {
      await messagesApi.send(accountId, {
        to: recipients,
        cc: cc.length > 0 ? cc : undefined,
        subject: subject.trim() || undefined,
        text: body || undefined,
      });
      // Başarılı → taslak varsa sil
      if (draftId) {
        try { await draftsApi.remove(accountId, draftId); } catch { /* ignore */ }
      }
      onClose?.();
    } catch (err: any) {
      Alert.alert('Gönderim başarısız', err?.message ?? String(err));
    } finally {
      setSending(false);
    }
  };

  const savedLabel = useMemo(() => {
    if (!savedAt) return 'Taslak kaydedilmedi';
    const secs = Math.max(1, Math.floor((Date.now() - savedAt.getTime()) / 1000));
    return `Taslak kaydedildi · ${secs}sn`;
  }, [savedAt]);

  // ── Render ────────────────────────────────────────────────────
  return (
    <ScreenShell>
      <AppBar
        title="Yeni mail"
        left={<IconButton icon={Icons.x} onPress={onClose} />}
        right={
          <View style={{ marginLeft: 4 }}>
            <Button
              label={sending ? 'Gönderiliyor…' : 'Gönder'}
              variant="primary" size="sm" icon={Icons.send}
              onPress={send}
            />
          </View>
        }
      />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled">
          {/* Draft status pill */}
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 18, paddingTop: 6 }}>
            <Text style={{ fontSize: 11, color: p.fgMute }}>{savedLabel}</Text>
          </View>

          {/* Hesap seçici */}
          <FieldRow label="GÖNDEREN">
            <Pressable
              onPress={pickAccount}
              style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}
            >
              <Text style={{ flex: 1, color: p.fg, fontSize: 14 }} numberOfLines={1}>
                {activeAccount ? `${activeAccount.email}` : 'Hesap yükleniyor…'}
              </Text>
              {(accounts?.length ?? 0) > 1 ? (
                <Icons.chevDn size={14} color={p.fgFaint} strokeWidth={1.7} />
              ) : (
                <Icons.lock size={14} color={p.fgFaint} strokeWidth={1.7} />
              )}
            </Pressable>
          </FieldRow>

          {/* Alıcılar */}
          <FieldRow label="KİME" actionLabel={showCc ? 'Cc gizle' : 'Cc / Bcc'} onAction={() => setShowCc(s => !s)}>
            <ChipInput
              chips={recipients}
              onRemove={(i) => setRecipients(r => r.filter((_, idx) => idx !== i))}
              value={toBuf}
              onChangeText={(t) => {
                if (!handleChipKey(t, 'to')) setToBuf(t);
              }}
              onSubmitEditing={() => commitRecipient(toBuf, 'to')}
              onBlur={() => toBuf.trim() && commitRecipient(toBuf, 'to')}
              placeholder={recipients.length === 0 ? 'ali@firma.com' : ''}
            />
          </FieldRow>

          {/* Cc */}
          {showCc ? (
            <FieldRow label="CC">
              <ChipInput
                chips={cc}
                onRemove={(i) => setCc(r => r.filter((_, idx) => idx !== i))}
                value={ccBuf}
                onChangeText={(t) => { if (!handleChipKey(t, 'cc')) setCcBuf(t); }}
                onSubmitEditing={() => commitRecipient(ccBuf, 'cc')}
                onBlur={() => ccBuf.trim() && commitRecipient(ccBuf, 'cc')}
                placeholder="cc@…"
              />
            </FieldRow>
          ) : null}

          {/* Konu */}
          <FieldRow label="KONU">
            <TextInput
              value={subject}
              onChangeText={setSubject}
              placeholder="Konu yaz…"
              placeholderTextColor={p.fgFaint}
              style={{ flex: 1, color: p.fg, fontSize: 14, padding: 0 }}
            />
          </FieldRow>

          {/* AI ton seçici */}
          <View style={{ paddingHorizontal: Space[3] + 2, paddingTop: Space[3] }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
              <Sparkle size={11} />
              <Mono color={p.ai}>AI ASİSTAN · TON</Mono>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
              {TONES.map((t, i) => (
                <Pressable key={t.key} onPress={() => setTone(i)} style={{
                  flexBasis: '48%', flexGrow: 1,
                  padding: 10, borderRadius: Radius.lg, borderWidth: 1,
                  borderColor: tone === i ? p.ai : p.line,
                  backgroundColor: tone === i ? p.aiSoft : p.bg,
                }}>
                  <Text style={{ color: tone === i ? p.ai : p.fg, fontSize: 13, fontWeight: '700' }}>{t.em}</Text>
                  <Text style={{ color: p.fgMute, fontSize: 11, marginTop: 2 }}>{t.sub}</Text>
                </Pressable>
              ))}
            </View>
            <Button
              label={aiLoading ? 'Yazılıyor…' : 'AI ile yaz'}
              variant="ai"
              icon={Icons.sparkles}
              onPress={askAi}
              block
              size="sm"
            />
            {aiLoading ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}>
                <ActivityIndicator size="small" color={p.ai} />
                <Text style={{ fontSize: 12, color: p.fgMute }}>Taslak oluşturuluyor…</Text>
              </View>
            ) : null}
          </View>

          {/* Gövde */}
          <TextInput
            value={body}
            onChangeText={setBody}
            multiline
            editable={!aiLoading}
            placeholder={'Mesajını yaz veya AI ile taslak oluştur…'}
            placeholderTextColor={p.fgFaint}
            style={{
              minHeight: 220,
              paddingHorizontal: 24, paddingTop: 18, paddingBottom: 24,
              fontSize: 14.5, lineHeight: 22, color: p.fg, textAlignVertical: 'top',
            }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenShell>
  );
}

// ── Reusable form row ────────────────────────────────────────
function FieldRow({
  label, actionLabel, onAction, children,
}: {
  label: string;
  actionLabel?: string;
  onAction?: () => void;
  children: React.ReactNode;
}) {
  const p = usePalette();
  return (
    <View style={{
      paddingHorizontal: 18,
      flexDirection: 'row', alignItems: 'flex-start', gap: 10,
      paddingVertical: 12,
      borderBottomWidth: 1, borderBottomColor: p.lineSoft,
    }}>
      <Mono style={{ width: 64, paddingTop: 2 }}>{label}</Mono>
      <View style={{ flex: 1 }}>{children}</View>
      {actionLabel ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={{ fontSize: 11, color: p.ai, fontWeight: '600' }}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

// ── Chip input (alıcılar) ────────────────────────────────────
function ChipInput({
  chips, onRemove, value, onChangeText, onSubmitEditing, onBlur, placeholder,
}: {
  chips: string[];
  onRemove: (i: number) => void;
  value: string;
  onChangeText: (t: string) => void;
  onSubmitEditing?: () => void;
  onBlur?: () => void;
  placeholder?: string;
}) {
  const p = usePalette();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
      {chips.map((c, i) => (
        <View key={`${c}-${i}`} style={{
          flexDirection: 'row', alignItems: 'center', gap: 4,
          paddingLeft: 10, paddingRight: 4, paddingVertical: 4,
          borderRadius: Radius.pill, backgroundColor: p.bgSoft, borderWidth: 1, borderColor: p.line,
        }}>
          <Text style={{ color: p.fg, fontSize: 12 }}>{c}</Text>
          <Pressable onPress={() => onRemove(i)} hitSlop={6} style={{
            width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center',
          }}>
            <Icons.x size={10} color={p.fgMute} strokeWidth={2} />
          </Pressable>
        </View>
      ))}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmitEditing}
        onBlur={onBlur}
        placeholder={placeholder}
        placeholderTextColor={p.fgFaint}
        autoCapitalize="none"
        keyboardType="email-address"
        autoCorrect={false}
        style={{ flexGrow: 1, minWidth: 120, color: p.fg, fontSize: 14, padding: 0, paddingVertical: 4 }}
      />
    </View>
  );
}

// HTML'i kaba düzleme — AI bodyHtml dönerse plaintext alana koymak için
function stripHtml(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
