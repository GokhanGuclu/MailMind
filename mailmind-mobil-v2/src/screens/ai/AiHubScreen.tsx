// AI Hub — segmented 3 sub-screens: Proposals · Reminders · Stats.
// API-driven: /ai/proposals, /reminders, /ai/stats.

import { useMemo, useState } from 'react';
import { View, Text, ScrollView, ActivityIndicator, Pressable, Alert } from 'react-native';
import Svg, { Path, Line, Defs, LinearGradient, Stop } from 'react-native-svg';
import { ScreenShell, AppBar, SectionLabel } from '../../shared/components/layout';
import { IconButton, Icons, Chip, AiPill, AiCard, Button, KpiCard, Sparkle, Mono } from '../../shared/components/ui';
import { usePalette } from '../../shared/theme/ThemeProvider';
import { Radius, Space } from '../../shared/theme/tokens';
import { proposalsApi, type AiProposal, type ProposalKind } from '../../shared/api/proposals';
import { remindersApi, type Reminder } from '../../shared/api/reminders';
import { tasksApi, type Task } from '../../shared/api/tasks';
import { aiStatsApi } from '../../shared/api/ai-stats';
import { useAsync } from '../../shared/hooks/useAsync';
import { shortDate } from '../../shared/format/mail';
import { CreateItemModal, type CreateKind } from '../../shared/components/CreateItemModal';

type Sub = 'proposals' | 'tasks' | 'reminders' | 'stats';

export function AiHubScreen() {
  const p = usePalette();
  const [sub, setSub] = useState<Sub>('proposals');
  const [createOpen, setCreateOpen] = useState(false);

  const proposals = useAsync(() => proposalsApi.list(), []);
  const reminders = useAsync(() => remindersApi.list(), []);
  const tasks = useAsync(() => tasksApi.list(), []);

  const tasksP = proposals.data?.tasks ?? [];
  const eventsP = proposals.data?.calendarEvents ?? [];
  const remindersP = proposals.data?.reminders ?? [];
  const totalProposals = tasksP.length + eventsP.length + remindersP.length;

  // + butonu task veya reminder sekmesindeyken görünür
  const showCreate = sub === 'tasks' || sub === 'reminders';
  const createKind: CreateKind = sub === 'tasks' ? 'task' : 'reminder';
  const onCreated = () => {
    if (sub === 'tasks') tasks.reload();
    else if (sub === 'reminders') reminders.reload();
  };

  return (
    <ScreenShell>
      <AppBar
        large
        subtitle={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Sparkle size={11} /><Mono color={p.ai}>AI HUB</Mono>
        </View>}
        title={
          sub === 'proposals' ? 'Öneriler' :
          sub === 'tasks'     ? 'Görevler' :
          sub === 'reminders' ? 'Anımsatıcılar' :
                                'İstatistikler'
        }
        right={<>
          <IconButton icon={Icons.refresh} onPress={() => {
            if (sub === 'proposals') proposals.reload();
            else if (sub === 'reminders') reminders.reload();
            else if (sub === 'tasks') tasks.reload();
          }} />
          {showCreate ? <IconButton icon={Icons.plus} onPress={() => setCreateOpen(true)} /> : null}
        </>}
      />
      {/* Sub-tab chips — yatay ScrollView dikey alana taşmasın diye flexGrow:0 */}
      <View style={{ flexShrink: 0 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0 }}
          contentContainerStyle={{ paddingHorizontal: Space[3] + 2, paddingTop: 4, paddingBottom: Space[2], gap: 6 }}>
          <Chip label={`Öneriler · ${totalProposals}`}                  active={sub === 'proposals'}  onPress={() => setSub('proposals')} />
          <Chip label={`Görevler · ${tasks.data?.length ?? 0}`}          active={sub === 'tasks'}     onPress={() => setSub('tasks')} />
          <Chip label={`Anımsatıcılar · ${reminders.data?.length ?? 0}`} active={sub === 'reminders'} onPress={() => setSub('reminders')} />
          <Chip label="İstatistikler"                                    active={sub === 'stats'}     onPress={() => setSub('stats')} />
        </ScrollView>
      </View>

      {sub === 'proposals' && (
        <ProposalsBody
          loading={proposals.loading}
          error={proposals.error}
          tasks={tasksP}
          events={eventsP}
          reminders={remindersP}
          onChanged={proposals.reload}
        />
      )}
      {sub === 'tasks' && (
        <TasksBody
          loading={tasks.loading}
          error={tasks.error}
          data={tasks.data ?? []}
          onReload={tasks.reload}
        />
      )}
      {sub === 'reminders' && (
        <RemindersBody loading={reminders.loading} error={reminders.error} data={reminders.data ?? []} />
      )}
      {sub === 'stats' && <StatsBody />}

      <CreateItemModal
        visible={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={onCreated}
        defaultDate={new Date()}
        initialKind={createKind}
      />
    </ScreenShell>
  );
}

// ── Proposals ──────────────────────────────────────────────────
function ProposalsBody({
  loading, error, tasks, events, reminders, onChanged,
}: {
  loading: boolean;
  error: Error | null;
  tasks: AiProposal[];
  events: AiProposal[];
  reminders: AiProposal[];
  onChanged: () => void;
}) {
  const p = usePalette();
  const total = tasks.length + events.length + reminders.length;

  if (loading) {
    return <View style={{ flex: 1, alignItems: 'center', paddingTop: 40 }}><ActivityIndicator color={p.fgMute} /></View>;
  }
  if (error) {
    return <Text style={{ padding: 24, color: p.fgMute, fontSize: 13 }}>{error.message}</Text>;
  }

  if (total === 0) {
    return (
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 24, alignItems: 'center', justifyContent: 'center', flexGrow: 1 }}>
        <Text style={{ fontSize: 32, marginBottom: 12 }}>🎉</Text>
        <Text style={{ textAlign: 'center', color: p.fg, fontSize: 14, fontWeight: '600', marginBottom: 4 }}>
          Şu an bekleyen öneri yok
        </Text>
        <Text style={{ textAlign: 'center', color: p.fgMute, fontSize: 12.5, lineHeight: 18 }}>
          AI yeni mailleri inceledikçe görev / etkinlik / anımsatıcı önerileri burada listelenir.
        </Text>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: Space[3] + 2, paddingTop: Space[2], paddingBottom: 16 }}>
      <Text style={{ fontSize: 13, color: p.fgSoft, lineHeight: 20, paddingBottom: 8 }}>
        AI son senkronizasyonda <Text style={{ fontWeight: '700', color: p.fg }}>{total} öneri</Text> üretti. Onaylarsan kayıt oluşur; reddedersen kaybolur.
      </Text>

      {events.length > 0 ? (
        <>
          <GroupHeader icon={Icons.calendar} color={p.ai}>{`ETKİNLİK · ${events.length}`}</GroupHeader>
          <View style={{ gap: 8, marginBottom: 16 }}>
            {events.map(x => <ProposalCard key={x.id} kind="calendar-event" item={x} onChanged={onChanged} />)}
          </View>
        </>
      ) : null}

      {tasks.length > 0 ? (
        <>
          <GroupHeader icon={Icons.check} color={p.success}>{`GÖREV · ${tasks.length}`}</GroupHeader>
          <View style={{ gap: 8, marginBottom: 16 }}>
            {tasks.map(x => <ProposalCard key={x.id} kind="task" item={x} onChanged={onChanged} />)}
          </View>
        </>
      ) : null}

      {reminders.length > 0 ? (
        <>
          <GroupHeader icon={Icons.bell} color={p.warning}>{`ANIMSATICI · ${reminders.length}`}</GroupHeader>
          <View style={{ gap: 8 }}>
            {reminders.map(x => <ProposalCard key={x.id} kind="reminder" item={x} onChanged={onChanged} />)}
          </View>
        </>
      ) : null}
    </ScrollView>
  );
}

function GroupHeader({ icon: IconComp, color, children }: any) {
  const p = usePalette();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8 }}>
      <IconComp size={14} color={color} strokeWidth={1.7} />
      <Mono color={p.fgMute}>{children}</Mono>
    </View>
  );
}

function ProposalCard({ kind, item, onChanged }: { kind: ProposalKind; item: AiProposal; onChanged: () => void }) {
  const p = usePalette();
  const [busy, setBusy] = useState(false);

  const cfg = {
    'task':           { icon: Icons.check,    label: 'Görev',      sub: item.due ? shortDate(item.due) : null,                   fg: p.success },
    'calendar-event': { icon: Icons.calendar, label: 'Etkinlik',   sub: item.startAt ? shortDate(item.startAt) : null,           fg: p.ai },
    'reminder':       { icon: Icons.bell,     label: 'Anımsatıcı', sub: item.fireAt ? shortDate(item.fireAt) : null,             fg: p.warning },
  }[kind];
  const IconComp = cfg.icon;

  const approve = async () => {
    if (busy) return;
    setBusy(true);
    try { await proposalsApi.approve(kind, item.id); onChanged(); } catch { /* sessiz */ }
    finally { setBusy(false); }
  };
  const reject = async () => {
    if (busy) return;
    setBusy(true);
    try { await proposalsApi.reject(kind, item.id); onChanged(); } catch { /* sessiz */ }
    finally { setBusy(false); }
  };

  return (
    <View style={{ padding: 14, borderRadius: Radius.xl, borderWidth: 1, borderColor: p.line, backgroundColor: p.bg, opacity: busy ? 0.5 : 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
        <IconComp size={14} color={cfg.fg} strokeWidth={1.7} />
        <Mono color={cfg.fg}>{cfg.label.toUpperCase()}</Mono>
        {item.confidence != null ? (
          <View style={{ marginLeft: 'auto' }}>
            <AiPill label={`%${Math.round(item.confidence * 100)}`} />
          </View>
        ) : null}
      </View>
      <Text style={{ fontSize: 15, fontWeight: '600', color: p.fg, marginBottom: 4 }}>{item.title}</Text>
      {cfg.sub ? <Text style={{ fontSize: 12, color: p.fgMute, marginBottom: 8 }}>{cfg.sub}</Text> : null}
      {item.sourceSubject ? (
        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: p.bgSoft, marginBottom: 10 }}>
          <Icons.inbox size={11} color={p.fgMute} strokeWidth={1.7} />
          <Text numberOfLines={1} style={{ flex: 1, fontSize: 11.5, color: p.fgMute }}>{item.sourceSubject}</Text>
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', gap: 6 }}>
        <View style={{ flex: 1 }}><Button label="Onayla" variant="primary" icon={Icons.check} size="sm" onPress={approve} block /></View>
        <Button label="" variant="ghost" icon={Icons.x} size="sm" onPress={reject} />
      </View>
    </View>
  );
}

// ── Tasks ──────────────────────────────────────────────────────
function TasksBody({
  loading, error, data, onReload,
}: { loading: boolean; error: Error | null; data: Task[]; onReload: () => void }) {
  const p = usePalette();

  const toggleDone = async (t: Task) => {
    try {
      await tasksApi.update(t.id, { status: t.status === 'DONE' ? 'PENDING' : 'DONE' });
      onReload();
    } catch { /* sessiz */ }
  };

  const remove = (t: Task) => {
    Alert.alert('Görevi sil', `"${t.title}" silinsin mi?`, [
      { text: 'İptal', style: 'cancel' },
      {
        text: 'Sil', style: 'destructive', onPress: async () => {
          try { await tasksApi.remove(t.id); onReload(); } catch { /* sessiz */ }
        },
      },
    ]);
  };

  if (loading) {
    return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={p.fgMute} /></View>;
  }
  if (error) {
    return <View style={{ flex: 1 }}><Text style={{ padding: 24, color: p.fgMute, fontSize: 13 }}>{error.message}</Text></View>;
  }
  if (data.length === 0) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Text style={{ fontSize: 28, marginBottom: 10 }}>✅</Text>
        <Text style={{ color: p.fg, fontSize: 14, fontWeight: '600', marginBottom: 4 }}>Görev yok</Text>
        <Text style={{ color: p.fgMute, fontSize: 12.5, textAlign: 'center' }}>
          Sağ üstteki + ile yeni görev ekleyebilirsin.
        </Text>
      </View>
    );
  }

  const pending = data.filter(t => t.status !== 'DONE');
  const done    = data.filter(t => t.status === 'DONE');

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: Space[3] + 2, paddingTop: Space[2], paddingBottom: 16 }}>
      {pending.length > 0 ? (
        <>
          <SectionLabel>BEKLEYEN · {pending.length}</SectionLabel>
          <View style={{ gap: 6 }}>{pending.map(t => <TaskCard key={t.id} t={t} onToggle={toggleDone} onRemove={remove} />)}</View>
        </>
      ) : null}
      {done.length > 0 ? (
        <>
          <SectionLabel>TAMAMLANDI · {done.length}</SectionLabel>
          <View style={{ gap: 6 }}>{done.map(t => <TaskCard key={t.id} t={t} onToggle={toggleDone} onRemove={remove} />)}</View>
        </>
      ) : null}
    </ScrollView>
  );
}

function TaskCard({ t, onToggle, onRemove }: {
  t: Task;
  onToggle: (t: Task) => void;
  onRemove: (t: Task) => void;
}) {
  const p = usePalette();
  const done = t.status === 'DONE';
  const isAi = t.source === 'AI';
  return (
    <View style={{
      padding: 12, borderRadius: Radius.xl, borderWidth: 1, borderColor: p.line,
      backgroundColor: p.bg, opacity: done ? 0.55 : 1,
      flexDirection: 'row', alignItems: 'center', gap: 10,
    }}>
      <Pressable onPress={() => onToggle(t)} hitSlop={8} style={{
        width: 24, height: 24, borderRadius: 6,
        borderWidth: 1.5, borderColor: done ? p.success : p.line,
        backgroundColor: done ? p.success : 'transparent',
        alignItems: 'center', justifyContent: 'center',
      }}>
        {done ? <Icons.check size={14} color={p.bg} strokeWidth={2.5} /> : null}
      </Pressable>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={{
            flex: 1, fontSize: 14, fontWeight: '600', color: p.fg,
            textDecorationLine: done ? 'line-through' : 'none',
          }}>{t.title}</Text>
          {isAi ? <AiPill label="AI" /> : null}
        </View>
        {t.due ? (
          <Text style={{ fontSize: 12, color: p.fgMute, marginTop: 3 }}>{shortDate(t.due)}</Text>
        ) : null}
      </View>
      <Pressable onPress={() => onRemove(t)} hitSlop={8} style={{ padding: 6 }}>
        <Icons.x size={14} color={p.fgMute} strokeWidth={1.7} />
      </Pressable>
    </View>
  );
}

// ── Reminders ──────────────────────────────────────────────────
function RemindersBody({ loading, error, data }: { loading: boolean; error: Error | null; data: Reminder[] }) {
  const p = usePalette();
  const groups = useMemo(() => ({
    ACTIVE:    data.filter(r => r.status === 'ACTIVE'),
    PAUSED:    data.filter(r => r.status === 'PAUSED'),
    COMPLETED: data.filter(r => r.status === 'COMPLETED'),
  }), [data]);

  if (loading) {
    return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={p.fgMute} /></View>;
  }
  if (error) {
    return <View style={{ flex: 1 }}><Text style={{ padding: 24, color: p.fgMute, fontSize: 13 }}>{error.message}</Text></View>;
  }
  if (data.length === 0) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Text style={{ color: p.fgMute, fontSize: 13 }}>Henüz anımsatıcı yok.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: Space[3] + 2, paddingTop: Space[2], paddingBottom: 16 }}>
      {groups.ACTIVE.length > 0 ? (
        <>
          <SectionLabel>AKTİF</SectionLabel>
          <View style={{ gap: 6 }}>{groups.ACTIVE.map(r => <ReminderCard key={r.id} r={r} />)}</View>
        </>
      ) : null}

      {groups.PAUSED.length > 0 ? (
        <>
          <SectionLabel>DURAKLATILDI</SectionLabel>
          <View style={{ gap: 6 }}>{groups.PAUSED.map(r => <ReminderCard key={r.id} r={r} />)}</View>
        </>
      ) : null}

      {groups.COMPLETED.length > 0 ? (
        <>
          <SectionLabel>TAMAMLANDI</SectionLabel>
          <View style={{ gap: 6 }}>{groups.COMPLETED.map(r => <ReminderCard key={r.id} r={r} />)}</View>
        </>
      ) : null}

    </ScrollView>
  );
}

function ReminderCard({ r }: { r: Reminder }) {
  const p = usePalette();
  const done = r.status === 'COMPLETED';
  const isAi = r.source === 'AI';
  const IconLeft = done ? Icons.check : r.rrule ? Icons.repeat : Icons.bell;
  return (
    <View style={{ padding: 12, borderRadius: Radius.xl, borderWidth: 1, borderColor: p.line, backgroundColor: p.bg, opacity: done ? 0.55 : 1 }}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{
          width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center',
          backgroundColor: r.status === 'ACTIVE' ? p.bgSoft : 'transparent',
          borderWidth: done ? 1 : 0, borderColor: p.line,
        }}>
          <IconLeft size={15} color={isAi ? p.ai : p.fg} strokeWidth={1.7} />
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={{ flex: 1, fontSize: 14, fontWeight: '600', color: p.fg, textDecorationLine: done ? 'line-through' : 'none' }}>{r.title}</Text>
            {isAi ? <AiPill label="AI" /> : null}
          </View>
          <Text style={{ fontSize: 12, color: p.fgMute, marginTop: 3 }}>
            {shortDate(r.fireAt)}{r.rrule ? ` · ${r.rrule}` : ''}
          </Text>
        </View>
        {!done ? (
          <IconButton icon={r.status === 'ACTIVE' ? Icons.pause : Icons.play} size={32} />
        ) : null}
      </View>
    </View>
  );
}

// ── Stats ──────────────────────────────────────────────────────
function StatsBody() {
  const p = usePalette();
  const { data: s, loading, error } = useAsync(() => aiStatsApi.summary(30), []);

  if (loading || !s) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        {error ? <Text style={{ color: p.fgMute, fontSize: 13 }}>{error.message}</Text> : <ActivityIndicator color={p.fgMute} />}
      </View>
    );
  }

  const daily = s.daily ?? [];
  const max = daily.length > 0 ? Math.max(...daily) : 1;
  const W = 320, H = 110, padX = 4, padY = 6;
  const pts = daily.map((v, i) => {
    const x = padX + (i / Math.max(1, daily.length - 1)) * (W - 2 * padX);
    const y = H - padY - (v / max) * (H - 2 * padY);
    return [x, y] as const;
  });
  const path = pts.length > 0 ? 'M' + pts.map(([x, y]) => `${x},${y}`).join(' L') : '';
  const area = path ? path + ` L${W - padX},${H - padY} L${padX},${H - padY} Z` : '';

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: Space[3] + 2, paddingBottom: 16 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingBottom: 12 }}>
        <Chip label="7 gün" />
        <Chip label="30 gün" active />
        <Chip label="90 gün" />
      </ScrollView>

      <AiCard label="DEĞERLENDİRME" style={{ marginBottom: Space[3] }}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: p.fg, marginBottom: 2 }}>AI son {s.windowDays} günde verimli çalıştı.</Text>
        <Text style={{ fontSize: 12, color: p.fgSoft, lineHeight: 18 }}>
          {s.totalAnalyses.toLocaleString('tr-TR')} analiz, %{(100 - s.failureRate * 100).toFixed(1)} başarı, medyan {s.latency.p50Ms}ms.
        </Text>
      </AiCard>

      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
        <KpiCard icon={Icons.zap}      label="ANALİZ"  value={s.totalAnalyses.toLocaleString('tr-TR')} hint={`${s.windowDays} gün penceresi`} />
        <KpiCard icon={Icons.sparkles} label="ÖNERİ"   value={String(s.proposalsCreated)}             hint="onay bekliyor" accent />
      </View>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
        <KpiCard icon={Icons.clock}  label="P50 LATENCY" value={`${s.latency.p50Ms}ms`} hint={`p95 ${(s.latency.p95Ms/1000).toFixed(2)}s`} />
        <KpiCard icon={Icons.shield} label="HATA"        value={`${(s.failureRate*100).toFixed(1)}%`} hint={`${s.failed} / ${s.totalAnalyses}`} />
      </View>

      {daily.length > 0 ? (
        <View style={{ padding: 14, borderRadius: Radius.xl, borderWidth: 1, borderColor: p.line, backgroundColor: p.bg, marginBottom: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <Icons.chart size={14} color={p.ai} strokeWidth={1.7} />
            <Mono style={{ marginLeft: 6 }}>GÜNLÜK HACİM · {daily.length} GÜN</Mono>
            <View style={{ marginLeft: 'auto' }}><Mono>{`MAX ${max}`}</Mono></View>
          </View>
          <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
            <Defs>
              <LinearGradient id="aiArea" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={p.ai} stopOpacity={0.25} />
                <Stop offset="100%" stopColor={p.ai} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Line x1={padX} x2={W - padX} y1={H - padY} y2={H - padY} stroke={p.line} strokeWidth={0.5} />
            <Path d={area} fill="url(#aiArea)" />
            <Path d={path} stroke={p.ai} strokeWidth={1.5} fill="none" />
          </Svg>
        </View>
      ) : null}

      <View style={{ padding: 14, borderRadius: Radius.xl, borderWidth: 1, borderColor: p.line, backgroundColor: p.bg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
          <Icons.zap size={14} color={p.fg} strokeWidth={1.7} />
          <Mono style={{ marginLeft: 6 }}>MODEL & TOKEN</Mono>
        </View>
        {[
          ['Aktif model', s.topModel?.name ?? '—'],
          ['Input token', s.totalInputTokens.toLocaleString('tr-TR')],
          ['Output token', s.totalOutputTokens.toLocaleString('tr-TR')],
          ['Toplam', s.totalTokens.toLocaleString('tr-TR')],
          ['API maliyeti', '$0.00 · Lokal Ollama'],
        ].map(([k, v], i, arr) => (
          <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: i < arr.length - 1 ? 1 : 0, borderBottomColor: p.lineSoft }}>
            <Text style={{ color: p.fgMute, fontSize: 13 }}>{k}</Text>
            <Text style={{ color: k === 'API maliyeti' ? p.success : p.fg, fontSize: 13, fontWeight: k === 'Toplam' ? '700' : '400' }}>{v}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
