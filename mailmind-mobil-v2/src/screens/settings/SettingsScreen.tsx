// Settings — profile header, AI summary card, grouped option rows.

import { View, Text, ScrollView, Pressable } from 'react-native';
import { ScreenShell, AppBar, SectionLabel } from '../../shared/components/layout';
import { IconButton, Icons, AiCard, Avatar, Toggle, Button, Sparkle, Mono } from '../../shared/components/ui';
import { useTheme, usePalette } from '../../shared/theme/ThemeProvider';
import { Radius, Space } from '../../shared/theme/tokens';
import { useAuth } from '../../shared/auth/auth-context';
import { accountsApi } from '../../shared/api/accounts';
import { aiStatsApi } from '../../shared/api/ai-stats';
import { useAsync } from '../../shared/hooks/useAsync';

export function SettingsScreen({ onOpenAccounts }: { onOpenAccounts?: () => void }) {
  const p = usePalette();
  // AI vurgu seviyesi seçeneği kaldırıldı — herkes için 'balanced' sabit (App.tsx initialAi).
  const { mode, setMode } = useTheme();
  const { logout, user } = useAuth();
  const { data: accounts } = useAsync(() => accountsApi.list(), []);
  const { data: stats } = useAsync(() => aiStatsApi.summary(30), []);
  const accountCount = accounts?.length ?? 0;
  const displayName = user?.email?.split('@')[0] ?? 'Kullanıcı';

  return (
    <ScreenShell>
      <AppBar title="Profil" right={<IconButton icon={Icons.more} />} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 20 }}>

        {/* Profile header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 20 }}>
          <Avatar name={displayName} size={56} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 18, fontWeight: '600', color: p.fg, letterSpacing: -0.2 }}>{displayName}</Text>
            <Text style={{ fontSize: 13, color: p.fgMute, marginTop: 2 }}>{user?.email ?? ''}</Text>
          </View>
          <Button label="Düzenle" variant="ghost" size="sm" />
        </View>

        {/* AI summary */}
        <View style={{ paddingHorizontal: Space[3] + 2, marginBottom: Space[3] + 2 }}>
          <AiCard label="SON 30 GÜNDE AI SENİN İÇİN">
            <View style={{ flexDirection: 'row', gap: 14, marginTop: 2 }}>
              <Stat value={formatCount(stats?.totalAnalyses)} label="mail analiz" />
              <View style={{ width: 1, backgroundColor: p.aiLine }} />
              <Stat value={String(stats?.proposalsCreated ?? 0)} label="öneri üretti" accent />
              <View style={{ width: 1, backgroundColor: p.aiLine }} />
              <Stat value={String(stats?.latency?.p50Ms ?? 0)} suffix="ms" label="ortanca yanıt" />
            </View>
          </AiCard>
        </View>

        {/* HESAPLAR */}
        <SectionLabel>HESAPLAR</SectionLabel>
        <Card>
          <Row icon={Icons.inbox} label="Bağlı mail kutuları" right={`${accountCount}`} onPress={onOpenAccounts} />
          <Sep />
          <Row icon={Icons.bell} label="Bildirimler" rightNode={<Toggle value={true} />} chev={false} />
        </Card>

        {/* GÖRÜNÜM */}
        <SectionLabel>GÖRÜNÜM</SectionLabel>
        <Card>
          <Row icon={mode === 'dark' ? Icons.moon : Icons.sun} label="Tema" rightNode={
            <ThemeSelector mode={mode} onChange={setMode} />
          } chev={false} />
          <Sep />
          <Row icon={Icons.globe} label="Dil" right="Türkçe" />
        </Card>

        {/* GİZLİLİK */}
        <SectionLabel>GİZLİLİK</SectionLabel>
        <Card>
          <Row icon={Icons.shield} label="AI veri kullanımı" rightNode={<Toggle value={true} />} chev={false} />
          <Sep />
          <Row icon={Icons.lock} label="Veri & güvenlik" />
        </Card>

        {/* DİĞER */}
        <SectionLabel>DİĞER</SectionLabel>
        <Card>
          <Row icon={Icons.shield} label="Hakkında"         right="v1.0.0 · 142" />
          <Sep />
          <Row icon={Icons.bellOff} label="Geri bildirim" />
          <Sep />
          <Row icon={Icons.x} label="Çıkış yap" onPress={logout} />
        </Card>
      </ScrollView>
    </ScreenShell>
  );
}

// ── Helpers ─────────────────────────────────────────────────────
function formatCount(n: number | undefined): string {
  if (!n) return '0';
  if (n < 1000) return String(n);
  return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
}

function Stat({ value, label, suffix, accent }: { value: string; label: string; suffix?: string; accent?: boolean }) {
  const p = usePalette();
  return (
    <View style={{ flex: 1 }}>
      <Text style={{ fontSize: 22, fontWeight: '700', color: accent ? p.ai : p.fg, letterSpacing: -0.5 }}>
        {value}{suffix ? <Text style={{ fontSize: 12, color: p.fgMute, fontWeight: '600' }}>{suffix}</Text> : null}
      </Text>
      <Text style={{ fontSize: 11, color: p.fgMute }}>{label}</Text>
    </View>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  const p = usePalette();
  return (
    <View style={{ paddingHorizontal: Space[3] + 2 }}>
      <View style={{ borderRadius: Radius.xl, borderWidth: 1, borderColor: p.line, backgroundColor: p.bg, overflow: 'hidden' }}>
        {children}
      </View>
    </View>
  );
}

function Sep() {
  const p = usePalette();
  return <View style={{ height: 1, backgroundColor: p.lineSoft }} />;
}

function Row({
  icon: IconComp, label, right, rightNode, onPress, chev = true,
}: {
  icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  label: string;
  right?: string;
  rightNode?: React.ReactNode;
  onPress?: () => void;
  chev?: boolean;
}) {
  const p = usePalette();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{
      flexDirection: 'row', alignItems: 'center', gap: 12,
      paddingVertical: 14, paddingHorizontal: 14,
      backgroundColor: pressed ? p.tap : 'transparent',
    }]}>
      <IconComp size={18} color={p.fgMute} strokeWidth={1.7} />
      <Text style={{ flex: 1, fontSize: 14, color: p.fg }}>{label}</Text>
      {right ? <Text style={{ fontSize: 13, color: p.fgMute }}>{right}</Text> : null}
      {rightNode}
      {chev ? <Icons.chevR size={16} color={p.fgFaint} strokeWidth={1.7} /> : null}
    </Pressable>
  );
}

// Theme segmented selector (light / dark)
function ThemeSelector({ mode, onChange }: { mode: 'light' | 'dark'; onChange: (m: 'light' | 'dark') => void }) {
  const p = usePalette();
  const item = (v: 'light' | 'dark', label: string) => {
    const on = mode === v;
    return (
      <Pressable key={v} onPress={() => onChange(v)} style={{
        paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.md,
        backgroundColor: on ? p.fg : 'transparent',
      }}>
        <Text style={{ color: on ? p.bg : p.fg, fontSize: 12, fontWeight: '600' }}>{label}</Text>
      </Pressable>
    );
  };
  return (
    <View style={{ flexDirection: 'row', padding: 2, borderRadius: Radius.md, backgroundColor: p.bgSunk, gap: 2 }}>
      {item('light', 'Aydınlık')}
      {item('dark',  'Karanlık')}
    </View>
  );
}

