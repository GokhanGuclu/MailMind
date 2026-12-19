// Calendar — week strip + selected day's events with AI-sourced highlight.
// /calendar/events üzerinden tüm event'leri çeker; kullanıcı haftaları ileri-geri
// kaydırabilir ve haftadaki bir günü seçebilir.

import { useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import { ScreenShell, AppBar, SectionLabel } from '../../shared/components/layout';
import { IconButton, Icons, AiPill, Mono } from '../../shared/components/ui';
import { usePalette } from '../../shared/theme/ThemeProvider';
import { Radius, Space } from '../../shared/theme/tokens';
import { calendarApi, type CalendarEvent } from '../../shared/api/calendar';
import { useAsync } from '../../shared/hooks/useAsync';
import { CreateItemModal } from '../../shared/components/CreateItemModal';

const DAY_LABELS = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const DAY_LABELS_LONG = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const MONTH_LABELS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
                      'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function timeRange(ev: CalendarEvent): string {
  const start = new Date(ev.startAt);
  const startStr = start.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  if (!ev.endAt) return startStr;
  const end = new Date(ev.endAt);
  const endStr = end.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  return `${startStr} – ${endStr}`;
}

function relativeLabel(date: Date, today: Date): string {
  if (sameDay(date, today)) return 'BUGÜN';
  const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
  if (sameDay(date, tomorrow)) return 'YARIN';
  const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1);
  if (sameDay(date, yesterday)) return 'DÜN';
  return `${DAY_LABELS_LONG[date.getDay()]} · ${date.getDate()} ${MONTH_LABELS[date.getMonth()].toUpperCase()}`;
}

export function CalendarScreen() {
  const p = usePalette();
  const { data, loading, error, reload } = useAsync(() => calendarApi.list(), []);
  const events = data ?? [];

  const today = useMemo(() => startOfDay(new Date()), []);
  // Hafta offset (0 = bu hafta, -1 = geçen hafta, +1 = gelecek hafta)
  const [weekOffset, setWeekOffset] = useState(0);
  // Seçili gün (null ise hafta değiştiğinde haftanın ilk gününe / bugünü içeriyorsa bugüne düşer)
  const [selectedDate, setSelectedDate] = useState<Date>(today);
  // Yeni etkinlik/görev modalı
  const [createOpen, setCreateOpen] = useState(false);

  // Hafta günleri (pzt başlangıç) — weekOffset'e göre kaydırılır
  const weekDays = useMemo(() => {
    const monday = startOfDay(new Date(today));
    const dow = (today.getDay() + 6) % 7; // pzt=0
    monday.setDate(today.getDate() - dow + weekOffset * 7);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return d;
    });
  }, [today, weekOffset]);

  // Gün başına etkinlik sayısı
  const eventCountsByDate = useMemo(() => {
    const map = new Map<string, number>();
    events.forEach(ev => {
      const k = startOfDay(new Date(ev.startAt)).toISOString();
      map.set(k, (map.get(k) ?? 0) + 1);
    });
    return map;
  }, [events]);

  // Seçili günün etkinlikleri
  const selectedEvents = useMemo(() => {
    return events
      .filter(ev => sameDay(new Date(ev.startAt), selectedDate))
      .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());
  }, [events, selectedDate]);

  // Ay başlığı = seçili haftanın çoğunluk ayı (perşembe günü)
  const weekRefDate = weekDays[3] ?? today;
  const titleLabel = `${MONTH_LABELS[weekRefDate.getMonth()]} ${weekRefDate.getFullYear()}`;
  const subtitleLabel = relativeLabel(selectedDate, today);
  const aiCount = selectedEvents.filter(e => e.source === 'AI').length;

  // Hafta gezinme
  const prevWeek = () => {
    setWeekOffset(o => o - 1);
    setSelectedDate(d => { const x = new Date(d); x.setDate(d.getDate() - 7); return x; });
  };
  const nextWeek = () => {
    setWeekOffset(o => o + 1);
    setSelectedDate(d => { const x = new Date(d); x.setDate(d.getDate() + 7); return x; });
  };
  const goToday = () => {
    setWeekOffset(0);
    setSelectedDate(today);
  };

  return (
    <ScreenShell>
      <AppBar
        large
        subtitle={<Mono>{subtitleLabel}</Mono>}
        title={titleLabel}
        right={<>
          <IconButton icon={Icons.refresh} onPress={reload} />
          <IconButton icon={Icons.plus} onPress={() => setCreateOpen(true)} />
        </>}
      />

      {/* Hafta navigasyonu */}
      <View style={{
        flexDirection: 'row', alignItems: 'center',
        paddingHorizontal: 12, paddingTop: 8, paddingBottom: 4, gap: 8,
      }}>
        <IconButton icon={Icons.chevL} onPress={prevWeek} size={32} />
        <View style={{ flex: 1, alignItems: 'center' }}>
          {weekOffset !== 0 ? (
            <Pressable onPress={goToday} style={{
              paddingHorizontal: 12, paddingVertical: 4, borderRadius: Radius.pill,
              backgroundColor: p.aiSoft, borderWidth: 1, borderColor: p.aiLine,
            }}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: p.ai }}>BUGÜNE DÖN</Text>
            </Pressable>
          ) : (
            <Text style={{ fontSize: 11, color: p.fgMute }}>
              {weekRefDate.getDate()} {MONTH_LABELS[weekRefDate.getMonth()]} haftası
            </Text>
          )}
        </View>
        <IconButton icon={Icons.chevR} onPress={nextWeek} size={32} />
      </View>

      {/* Week strip */}
      <View style={{ flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 8, gap: 4, borderBottomWidth: 1, borderBottomColor: p.line }}>
        {weekDays.map((d, i) => {
          const isToday = sameDay(d, today);
          const isSelected = sameDay(d, selectedDate);
          const count = eventCountsByDate.get(startOfDay(d).toISOString()) ?? 0;
          const bgColor = isSelected ? p.fg : (isToday ? p.bgSoft : 'transparent');
          const dayColor = isSelected ? p.bg : (isToday ? p.ai : p.fgMute);
          const dateColor = isSelected ? p.bg : p.fg;
          return (
            <Pressable
              key={i}
              onPress={() => setSelectedDate(d)}
              style={{
                flex: 1, alignItems: 'center', paddingVertical: 8,
                borderRadius: Radius.lg,
                backgroundColor: bgColor,
                borderWidth: isToday && !isSelected ? 1 : 0,
                borderColor: p.aiLine,
              }}
            >
              <Text style={{ fontSize: 10, fontWeight: '700', letterSpacing: 1, color: dayColor }}>
                {DAY_LABELS[d.getDay()].toUpperCase()}
              </Text>
              <Text style={{ fontSize: 17, fontWeight: '600', color: dateColor, marginTop: 2 }}>{d.getDate()}</Text>
              <View style={{ flexDirection: 'row', gap: 3, marginTop: 4, height: 4 }}>
                {[...Array(Math.min(count, 3))].map((_, j) => (
                  <View key={j} style={{
                    width: 3, height: 3, borderRadius: 2,
                    backgroundColor: isSelected ? p.bg : (j === 1 ? p.ai : p.fgMute),
                  }} />
                ))}
              </View>
            </Pressable>
          );
        })}
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: Space[3] + 2, paddingBottom: 16 }}>
        {loading ? (
          <ActivityIndicator color={p.fgMute} style={{ marginTop: 40 }} />
        ) : error ? (
          <Text style={{ padding: 24, color: p.fgMute, fontSize: 13 }}>{error.message}</Text>
        ) : (
          <>
            <SectionLabel right={aiCount > 0 ? <Mono color={p.ai}>{`${aiCount} AI`}</Mono> : null}>
              {`${subtitleLabel} · PROGRAM`}
            </SectionLabel>
            {selectedEvents.length === 0 ? (
              <View style={{ alignItems: 'center', paddingVertical: 32 }}>
                <Text style={{ color: p.fgMute, fontSize: 13 }}>Bu günde etkinlik yok.</Text>
              </View>
            ) : (
              <View style={{ gap: 8 }}>
                {selectedEvents.map((e) => <EventCard key={e.id} ev={e} />)}
              </View>
            )}
          </>
        )}
      </ScrollView>

      <CreateItemModal
        visible={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={reload}
        defaultDate={selectedDate}
        initialKind="event"
      />
    </ScreenShell>
  );
}

function EventCard({ ev }: { ev: CalendarEvent }) {
  const p = usePalette();
  const isAi = ev.source === 'AI';
  return (
    <View style={{
      padding: 14, borderRadius: Radius.xl, borderWidth: 1,
      borderColor: isAi ? p.aiLine : p.line,
      backgroundColor: isAi ? p.aiSoft : p.bg,
      position: 'relative',
    }}>
      <View style={{
        position: 'absolute', left: 0, top: 14, bottom: 14,
        width: 3, borderRadius: 3,
        backgroundColor: isAi ? p.ai : p.fg,
      }} />
      <View style={{ paddingLeft: 8 }}>
        <Mono color={isAi ? p.ai : p.fgMute}>{timeRange(ev).toUpperCase()}</Mono>
        <Text style={{ fontSize: 15, fontWeight: '600', color: p.fg, marginTop: 4, letterSpacing: -0.1 }}>{ev.title}</Text>
        {ev.notes ? (
          <Text style={{ fontSize: 12.5, color: p.fgMute, marginTop: 4, lineHeight: 18 }} numberOfLines={3}>{ev.notes}</Text>
        ) : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 }}>
          {isAi ? <AiPill label="MAİLDEN" /> : null}
          <Text style={{ fontSize: 11.5, color: p.fgMute }}>{isAi ? 'AI önerdi' : 'Manuel'}</Text>
        </View>
      </View>
    </View>
  );
}
