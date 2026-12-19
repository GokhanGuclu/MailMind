// MailMind Mobile — shared UI primitives.
// Theme-aware components: AppBar, TabBar, Button, Chip, AiCard, MailRow,
// Avatar, CategoryBadge, KpiCard, ProviderTile, IconButton, Toggle.

import { Pressable, Text, View, StyleSheet, type ViewStyle, type TextStyle, type StyleProp, type PressableProps } from 'react-native';
import {
  ArrowLeft, X, MoreHorizontal, Search, Filter, ChevronDown, ChevronLeft, ChevronRight,
  Plus, Check, RefreshCw, Edit3, Star, Archive, Trash2, Reply, Forward, Send,
  Paperclip, Calendar, Bell, BellOff, User, Settings, Inbox, FileText, AlertTriangle,
  Pause, Play, BarChart3, Clock, Lock, Eye, Download, Globe, Moon, Sun, Repeat,
  Sparkles, Shield, Zap, List,
} from 'lucide-react-native';
import { usePalette } from '../theme/ThemeProvider';
import { Radius, Space, Type, type Palette } from '../theme/tokens';

// ── Icon barrel (lucide re-export for consistency) ─────────────
export const Icons = {
  back: ArrowLeft, x: X, more: MoreHorizontal, search: Search, filter: Filter,
  chevDn: ChevronDown, chevL: ChevronLeft, chevR: ChevronRight, plus: Plus, check: Check, refresh: RefreshCw,
  edit: Edit3, star: Star, archive: Archive, trash: Trash2, reply: Reply, forward: Forward,
  send: Send, attach: Paperclip, calendar: Calendar, bell: Bell, bellOff: BellOff,
  user: User, settings: Settings, inbox: Inbox, drafts: FileText, alert: AlertTriangle,
  pause: Pause, play: Play, chart: BarChart3, clock: Clock, lock: Lock, eye: Eye,
  download: Download, globe: Globe, moon: Moon, sun: Sun, repeat: Repeat,
  sparkles: Sparkles, shield: Shield, zap: Zap, list: List, spam: Shield,
};

// ── Sparkle — the single AI motif ──────────────────────────────
export function Sparkle({ size = 14, color }: { size?: number; color?: string }) {
  const p = usePalette();
  return <Sparkles size={size} color={color ?? p.ai} strokeWidth={1.7} />;
}

// ── Mono caption ───────────────────────────────────────────────
export function Mono({ children, style, color }: { children: React.ReactNode; style?: StyleProp<TextStyle>; color?: string }) {
  const p = usePalette();
  return (
    <Text style={[{ ...Type.mono, color: color ?? p.fgMute }, style]}>
      {typeof children === 'string' ? children.toUpperCase() : children}
    </Text>
  );
}

// ── Button ─────────────────────────────────────────────────────
type ButtonVariant = 'primary' | 'ghost' | 'ai';
export function Button({
  label, onPress, variant = 'primary', icon: IconComp, block, size = 'md', disabled, style,
}: {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  icon?: React.ComponentType<{ size?: number; color?: string }>;
  block?: boolean;
  size?: 'sm' | 'md';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const p = usePalette();
  const h = size === 'sm' ? 36 : 46;
  const variantStyle: ViewStyle =
    variant === 'primary' ? { backgroundColor: p.fg } :
    variant === 'ai'      ? { backgroundColor: p.ai } :
                            { backgroundColor: 'transparent', borderWidth: 1, borderColor: p.line };
  const textColor = variant === 'ghost' ? p.fg : (variant === 'ai' ? p.aiText : p.bg);
  const iconColor = textColor;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        btnStyles.base,
        { height: h, opacity: disabled ? 0.4 : (pressed ? 0.85 : 1) },
        variantStyle,
        block && { alignSelf: 'stretch' },
        style,
      ]}
    >
      {IconComp ? <IconComp size={size === 'sm' ? 14 : 16} color={iconColor} /> : null}
      <Text style={{ color: textColor, fontWeight: '600', fontSize: size === 'sm' ? 13 : 15, letterSpacing: -0.1 }}>{label}</Text>
    </Pressable>
  );
}
const btnStyles = StyleSheet.create({
  base: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingHorizontal: 16, borderRadius: Radius.lg,
  },
});

// ── IconButton ─────────────────────────────────────────────────
export function IconButton({ icon: IconComp, onPress, size = 36, color }: {
  icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  onPress?: () => void;
  size?: number;
  color?: string;
}) {
  const p = usePalette();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        { width: size, height: size, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.md, backgroundColor: pressed ? p.tap : 'transparent' },
      ]}
    >
      <IconComp size={size * 0.55} color={color ?? p.fg} strokeWidth={1.7} />
    </Pressable>
  );
}

// ── Chip ───────────────────────────────────────────────────────
export function Chip({
  label, active, ai, icon: IconComp, onPress,
}: {
  label: string;
  active?: boolean;
  ai?: boolean;
  icon?: React.ComponentType<{ size?: number; color?: string }>;
  onPress?: () => void;
}) {
  const p = usePalette();
  const bg = active ? p.fg : ai ? p.aiSoft : p.bg;
  const fg = active ? p.bg : ai ? p.ai : p.fgSoft;
  const bd = active ? p.fg : ai ? p.aiLine : p.line;
  return (
    <Pressable onPress={onPress} style={[chipStyles.chip, { backgroundColor: bg, borderColor: bd }]}>
      {IconComp ? <IconComp size={12} color={fg} /> : null}
      <Text style={{ color: fg, fontSize: 12, fontWeight: '500' }}>{label}</Text>
    </Pressable>
  );
}
const chipStyles = StyleSheet.create({
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 10, height: 28, borderRadius: Radius.pill, borderWidth: 1,
  },
});

// ── AI Pill (smaller, inline) ──────────────────────────────────
export function AiPill({ label }: { label: string }) {
  const p = usePalette();
  return (
    <View style={[aiPillStyles.pill, { backgroundColor: p.aiSoft, borderColor: p.aiLine }]}>
      <Sparkle size={10} />
      <Text style={{ color: p.ai, fontSize: 10.5, fontWeight: '700', letterSpacing: 0.1 }}>{label}</Text>
    </View>
  );
}
const aiPillStyles = StyleSheet.create({
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.pill, borderWidth: 1,
    alignSelf: 'flex-start',
  },
});

// ── AI Card ────────────────────────────────────────────────────
export function AiCard({ label, children, style, time }: {
  label: string;
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  time?: string;
}) {
  const p = usePalette();
  return (
    <View style={[aiCardStyles.card, { backgroundColor: p.aiSoft, borderColor: p.aiLine }, style]}>
      <View style={aiCardStyles.head}>
        <Sparkle size={11} />
        <Text style={[Type.mono, { color: p.ai, marginLeft: 4 }]}>{label}</Text>
        {time ? <Text style={[Type.mono, { color: p.fgMute, marginLeft: 'auto', fontWeight: '400' }]}>{time}</Text> : null}
      </View>
      {children}
    </View>
  );
}
const aiCardStyles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: Radius.xl, padding: Space[3] + 2 },
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
});

// ── Avatar ─────────────────────────────────────────────────────
export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const p = usePalette();
  const initials = name.split(' ').map(s => s[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: p.bgSunk, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: p.fgSoft, fontWeight: '600', fontSize: size * 0.36 }}>{initials}</Text>
    </View>
  );
}

// ── Category badge ─────────────────────────────────────────────
// MessageScreen'deki categoryUiKey() backend kategori string'lerini bu
// normalize edilmiş 6 anahtara indirger. Renkler palette üzerinden.
export type CategoryUiKey = 'urgent' | 'personal' | 'notify' | 'security' | 'spam' | 'other';
const CAT_TO_KEY: Record<CategoryUiKey, keyof Palette> = {
  urgent: 'catUrgent', personal: 'catPersonal', notify: 'catNotify',
  security: 'catSecurity', spam: 'catSpam', other: 'catOther',
};
export function CategoryBadge({ category, label }: {
  category: CategoryUiKey;
  label: string;
}) {
  const p = usePalette();
  const tone = (p as any)[CAT_TO_KEY[category]] as { bg: string; fg: string; bd: string };
  return (
    <View style={[catBadgeStyles.b, { backgroundColor: tone.bg, borderColor: tone.bd }]}>
      <View style={[catBadgeStyles.dot, { backgroundColor: tone.fg }]} />
      <Text style={{ color: tone.fg, fontSize: 11, fontWeight: '700' }}>{label}</Text>
    </View>
  );
}
const catBadgeStyles = StyleSheet.create({
  b: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, paddingVertical: 2, borderRadius: Radius.pill, borderWidth: 1, alignSelf: 'flex-start' },
  dot: { width: 6, height: 6, borderRadius: 3 },
});

// ── KPI tile ───────────────────────────────────────────────────
export function KpiCard({ label, value, hint, icon: IconComp, accent }: {
  label: string; value: string; hint?: string;
  icon?: React.ComponentType<{ size?: number; color?: string }>;
  accent?: boolean;
}) {
  const p = usePalette();
  return (
    <View style={[kpiStyles.card, { backgroundColor: p.bg, borderColor: p.line }]}>
      <View style={kpiStyles.head}>
        {IconComp ? <IconComp size={12} color={p.fgMute} /> : null}
        <Mono style={{ marginLeft: 4 }}>{label}</Mono>
      </View>
      <Text style={{ fontSize: 26, fontWeight: '700', color: accent ? p.ai : p.fg, letterSpacing: -0.8 }}>{value}</Text>
      {hint ? <Text style={{ fontSize: 11, color: p.fgMute }}>{hint}</Text> : null}
    </View>
  );
}
const kpiStyles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: Radius.xl, padding: Space[3] + 2, gap: 4, flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: 2 },
});

// ── Provider tile ──────────────────────────────────────────────
export function ProviderTile({ provider, email, hint, onPress }: {
  provider: 'gmail' | 'icloud' | 'outlook' | 'yahoo' | 'imap';
  email?: string;
  hint?: string;
  onPress?: () => void;
}) {
  const p = usePalette();
  const cfg = {
    gmail:   { letters: 'G',  label: 'Gmail'    },
    icloud:  { letters: '☁', label: 'iCloud'   },
    outlook: { letters: 'O',  label: 'Outlook'  },
    yahoo:   { letters: 'Y!', label: 'Yahoo'    },
    imap:    { letters: '@',  label: 'IMAP / SMTP' },
  }[provider];
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [
      provStyles.tile,
      { backgroundColor: pressed ? p.tap : p.bg, borderColor: p.line },
    ]}>
      <View style={[provStyles.icon, { backgroundColor: p.bgSunk }]}>
        <Text style={{ color: p.fg, fontWeight: '700', fontSize: 18 }}>{cfg.letters}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: p.fg, fontWeight: '600', fontSize: 15 }}>{cfg.label}</Text>
        <Text style={{ color: p.fgMute, fontSize: 12, marginTop: 2 }}>{email ?? hint}</Text>
      </View>
      <Icons.chevR size={18} color={p.fgFaint} strokeWidth={1.7} />
    </Pressable>
  );
}
const provStyles = StyleSheet.create({
  tile: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: Space[3] + 2, borderRadius: Radius.xl, borderWidth: 1,
  },
  icon: { width: 40, height: 40, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
});

// ── Toggle (switch-like, theme-aware) ──────────────────────────
export function Toggle({ value, onChange }: { value: boolean; onChange?: (v: boolean) => void }) {
  const p = usePalette();
  return (
    <Pressable onPress={() => onChange?.(!value)} style={{
      width: 38, height: 22, borderRadius: 11, padding: 1.5,
      backgroundColor: value ? p.ai : p.bgSunk,
      borderWidth: 1, borderColor: p.line,
    }}>
      <View style={{
        width: 17, height: 17, borderRadius: 8.5, backgroundColor: '#fff',
        marginLeft: value ? 16 : 0,
      }} />
    </Pressable>
  );
}

// ── Field (form input row) ─────────────────────────────────────
export function FieldLabel({ children }: { children: React.ReactNode }) {
  return <Mono style={{ marginBottom: 6 }}>{children}</Mono>;
}
