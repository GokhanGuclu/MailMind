// Genel oluşturma modalı — Etkinlik / Görev / Anımsatıcı için kullanılır.
// Calendar ve AI Hub ekranlarından çağrılır; `initialKind` ile hangi sekmeyle
// açılacağı belirlenir, kullanıcı içeride sekme değiştirebilir.

import { useEffect, useState } from 'react';
import {
  Modal, View, Text, TextInput, Pressable, Alert,
  KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { ScreenShell, AppBar } from './layout';
import { Button, IconButton, Icons, Mono } from './ui';
import { usePalette } from '../theme/ThemeProvider';
import { Radius, Space } from '../theme/tokens';
import { calendarApi } from '../api/calendar';
import { tasksApi } from '../api/tasks';
import { remindersApi } from '../api/reminders';

export type CreateKind = 'event' | 'task' | 'reminder';

const pad2 = (n: number) => String(n).padStart(2, '0');

function toIso(date: Date, hhmm: string): string | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return null;
  const h = parseInt(m[1], 10);
  const min = parseInt(m[2], 10);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  const d = new Date(date);
  d.setHours(h, min, 0, 0);
  return d.toISOString();
}

function formatDateLabel(d: Date): string {
  return d.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
}

const KIND_OPTIONS: { k: CreateKind; label: string }[] = [
  { k: 'event',    label: 'Etkinlik' },
  { k: 'task',     label: 'Görev' },
  { k: 'reminder', label: 'Anımsatıcı' },
];

const KIND_TITLE: Record<CreateKind, string> = {
  event:    'Yeni etkinlik',
  task:     'Yeni görev',
  reminder: 'Yeni anımsatıcı',
};

export function CreateItemModal({
  visible, onClose, onCreated, defaultDate, initialKind = 'event',
}: {
  visible: boolean;
  onClose: () => void;
  /** Oluşturma başarılı olduğunda parent reload yapsın. */
  onCreated: () => void;
  /** Tarih (default = bugün). Görev/Anımsatıcı için "ne zaman"ı belirler. */
  defaultDate: Date;
  /** Modal açıldığında hangi tip seçili olsun. */
  initialKind?: CreateKind;
}) {
  const p = usePalette();
  const [kind, setKind] = useState<CreateKind>(initialKind);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:00');
  const [busy, setBusy] = useState(false);

  // Modal her açıldığında temiz state + initial kind
  useEffect(() => {
    if (visible) {
      setKind(initialKind);
      setTitle('');
      setNotes('');
      const h = new Date().getHours();
      setStartTime(`${pad2(Math.min(23, h + 1))}:00`);
      setEndTime(`${pad2(Math.min(23, h + 2))}:00`);
    }
  }, [visible, initialKind]);

  const submit = async () => {
    if (busy) return;
    if (!title.trim()) { Alert.alert('Başlık gerekli', 'Lütfen bir başlık yaz.'); return; }
    const startIso = toIso(defaultDate, startTime);
    if (!startIso) { Alert.alert('Saat geçersiz', 'HH:MM formatında olmalı.'); return; }

    setBusy(true);
    try {
      if (kind === 'event') {
        const endIso = endTime.trim() ? toIso(defaultDate, endTime) : null;
        await calendarApi.create({
          title: title.trim(),
          notes: notes.trim() || undefined,
          startAt: startIso,
          endAt: endIso ?? undefined,
        });
      } else if (kind === 'task') {
        await tasksApi.create({
          title: title.trim(),
          notes: notes.trim() || undefined,
          due: startIso,
        });
      } else {
        // reminder
        await remindersApi.create({
          title: title.trim(),
          notes: notes.trim() || undefined,
          fireAt: startIso,
        });
      }
      onCreated();
      onClose();
    } catch (err: any) {
      Alert.alert('Oluşturulamadı', err?.message ?? String(err));
    } finally {
      setBusy(false);
    }
  };

  const timeLabel =
    kind === 'event' ? 'BAŞLAMA' :
    kind === 'task'  ? 'SON TARİH (SAAT)' :
    'HATIRLAT';

  const titlePlaceholder =
    kind === 'event'    ? 'Standup, görüşme, randevu...' :
    kind === 'task'     ? 'Faturayı öde, rapor yaz...' :
                          'Sabah ilacı, su iç...';

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <ScreenShell>
        <AppBar
          title={KIND_TITLE[kind]}
          left={<IconButton icon={Icons.x} onPress={onClose} />}
          right={
            <View style={{ marginLeft: 4 }}>
              <Button
                label={busy ? 'Kaydediliyor…' : 'Kaydet'}
                variant="primary"
                size="sm"
                icon={Icons.check}
                onPress={submit}
              />
            </View>
          }
        />

        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={{ padding: Space[3] + 2, gap: 14 }}>
            {/* Tip seçici */}
            <View style={{ flexDirection: 'row', padding: 3, borderRadius: Radius.lg, backgroundColor: p.bgSoft, gap: 3 }}>
              {KIND_OPTIONS.map(opt => {
                const on = kind === opt.k;
                return (
                  <Pressable
                    key={opt.k}
                    onPress={() => setKind(opt.k)}
                    style={{
                      flex: 1, alignItems: 'center', paddingVertical: 9,
                      borderRadius: Radius.md,
                      backgroundColor: on ? p.fg : 'transparent',
                    }}
                  >
                    <Text style={{ color: on ? p.bg : p.fg, fontWeight: '600', fontSize: 12.5 }}>{opt.label}</Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Tarih */}
            <View style={{ padding: 12, borderRadius: Radius.lg, borderWidth: 1, borderColor: p.line, backgroundColor: p.bg }}>
              <Mono style={{ marginBottom: 4 }}>TARİH</Mono>
              <Text style={{ color: p.fg, fontSize: 14 }}>{formatDateLabel(defaultDate)}</Text>
              <Text style={{ color: p.fgFaint, fontSize: 11, marginTop: 2 }}>
                Takvimde seçili gün — değiştirmek için takvimden bir gün seç.
              </Text>
            </View>

            {/* Başlık */}
            <Field label="BAŞLIK">
              <TextInput
                value={title} onChangeText={setTitle}
                placeholder={titlePlaceholder}
                placeholderTextColor={p.fgFaint}
                style={{ color: p.fg, fontSize: 15, padding: 0 }}
                autoFocus
              />
            </Field>

            {/* Saatler */}
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Field label={timeLabel}>
                  <TextInput
                    value={startTime} onChangeText={setStartTime}
                    placeholder="HH:MM" placeholderTextColor={p.fgFaint}
                    style={{ color: p.fg, fontSize: 15, padding: 0 }}
                    keyboardType="numbers-and-punctuation"
                  />
                </Field>
              </View>
              {kind === 'event' ? (
                <View style={{ flex: 1 }}>
                  <Field label="BİTİŞ">
                    <TextInput
                      value={endTime} onChangeText={setEndTime}
                      placeholder="HH:MM" placeholderTextColor={p.fgFaint}
                      style={{ color: p.fg, fontSize: 15, padding: 0 }}
                      keyboardType="numbers-and-punctuation"
                    />
                  </Field>
                </View>
              ) : null}
            </View>

            {/* Notlar */}
            <Field label="NOTLAR (opsiyonel)">
              <TextInput
                value={notes} onChangeText={setNotes}
                placeholder="Açıklama, link, detay..."
                placeholderTextColor={p.fgFaint}
                multiline
                style={{ color: p.fg, fontSize: 14, padding: 0, minHeight: 80, textAlignVertical: 'top' }}
              />
            </Field>
          </ScrollView>
        </KeyboardAvoidingView>
      </ScreenShell>
    </Modal>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  const p = usePalette();
  return (
    <View style={{ padding: 12, borderRadius: Radius.lg, borderWidth: 1, borderColor: p.line, backgroundColor: p.bg }}>
      <Mono style={{ marginBottom: 6 }}>{label}</Mono>
      {children}
    </View>
  );
}
