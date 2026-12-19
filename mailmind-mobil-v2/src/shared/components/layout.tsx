// MailMind Mobile — layout shells: AppBar, TabBar, ScreenShell.

import { useState } from 'react';
import { View, Text, StyleSheet, Pressable, type ViewStyle, type StyleProp } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePalette } from '../theme/ThemeProvider';
import { Radius, Space, Type } from '../theme/tokens';
import { Sparkle, Icons } from './ui';

// ── ScreenShell ────────────────────────────────────────────────
export function ScreenShell({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const p = usePalette();
  return (
    <SafeAreaView edges={['top', 'bottom']} style={[{ flex: 1, backgroundColor: p.bg }, style]}>
      {children}
    </SafeAreaView>
  );
}

// ── AppBar ─────────────────────────────────────────────────────
export function AppBar({
  title, large, left, right, subtitle,
}: {
  title?: string;
  large?: boolean;
  left?: React.ReactNode;
  right?: React.ReactNode;
  subtitle?: React.ReactNode; // mono caption above title (e.g. account email)
}) {
  const p = usePalette();
  return (
    <View style={[
      appBarStyles.bar,
      large ? appBarStyles.barLarge : null,
      { borderBottomColor: p.line, backgroundColor: p.bg },
    ]}>
      <View style={{ flex: 1, flexDirection: large ? 'column' : 'row', alignItems: large ? 'flex-start' : 'center', gap: 4 }}>
        {left ? <View style={appBarStyles.left}>{left}</View> : null}
        {subtitle ? <View style={{ marginBottom: 2 }}>{subtitle}</View> : null}
        {title ? (
          <Text style={[large ? appBarStyles.titleLarge : appBarStyles.titleSmall, { color: p.fg }]} numberOfLines={1}>
            {title}
          </Text>
        ) : null}
      </View>
      {right ? <View style={appBarStyles.right}>{right}</View> : null}
    </View>
  );
}
const appBarStyles = StyleSheet.create({
  bar: {
    height: 52, paddingHorizontal: Space[3] + 2,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  barLarge: {
    height: 'auto', paddingTop: Space[2], paddingBottom: Space[3] + 2,
    paddingHorizontal: Space[5], alignItems: 'stretch',
  },
  left: { flexDirection: 'row', alignItems: 'center', gap: 4, marginRight: 6 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  titleSmall: { fontSize: 17, fontWeight: '600', letterSpacing: -0.2 },
  titleLarge: { fontSize: 28, fontWeight: '700', letterSpacing: -0.8 },
});

// ── Section label (mono caption between groups) ─────────────────
export function SectionLabel({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  const p = usePalette();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: Space[3] + 2, paddingTop: Space[3] + 2, paddingBottom: Space[1] + 2 }}>
      <Text style={{ ...Type.mono, color: p.fgMute, flex: 1 }}>
        {typeof children === 'string' ? children.toUpperCase() : children}
      </Text>
      {right}
    </View>
  );
}

// ── Bottom tab bar ─────────────────────────────────────────────
export type TabId = 'inbox' | 'ai' | 'compose' | 'cal' | 'me';

export function TabBar({ active, onChange }: { active: TabId; onChange?: (t: TabId) => void }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();

  const tab = (id: TabId, IconComp: any, label: string, isAi?: boolean) => {
    const on = active === id;
    const color = on ? (isAi ? p.ai : p.fg) : p.fgMute;
    return (
      <Pressable key={id} onPress={() => onChange?.(id)} style={tabStyles.btn}>
        {isAi ? <Sparkle size={20} color={color} /> : <IconComp size={20} color={color} strokeWidth={1.7} />}
        <Text style={{ color, fontSize: 10, fontWeight: '500', marginTop: 3 }}>{label}</Text>
      </Pressable>
    );
  };

  // Bar'ı ikiye bölüyoruz; ortadaki boşluk transparan, arkadaki mail
  // listesi oradan görünür. FAB bu boşluğun üstüne absolute yerleşir.
  const halfStyle = {
    borderTopColor: p.line,
    backgroundColor: p.bg,
    paddingBottom: insets.bottom > 0 ? 0 : 8,
  };
  return (
    <View style={{ position: 'relative', flexDirection: 'row', alignItems: 'flex-end' }}>
      {/* SOL yarı */}
      <View style={[tabStyles.barHalf, halfStyle, { borderTopRightRadius: 14 }]}>
        {tab('inbox', Icons.inbox, 'Gelen')}
        {tab('ai', null, 'AI', true)}
      </View>

      {/* ORTA — transparan boşluk; arkasındaki mail listesi görünür */}
      <View style={{ width: 100 }} />

      {/* SAĞ yarı */}
      <View style={[tabStyles.barHalf, halfStyle, { borderTopLeftRadius: 14 }]}>
        {tab('cal', Icons.calendar, 'Takvim')}
        {tab('me', Icons.user, 'Profil')}
      </View>

      {/* FAB absolute — şeffaf boşluğun üstüne havalanır */}
      <Pressable
        onPress={() => onChange?.('compose')}
        style={[tabStyles.fab, {
          backgroundColor: p.fg,
          shadowColor: '#000',
          left: '50%',
          marginLeft: -44, // FAB genişliği 88 → /2
          top: -22,
        }]}
        hitSlop={10}
      >
        <Icons.edit size={22} color={p.bg} strokeWidth={1.8} />
      </Pressable>
    </View>
  );
}
const tabStyles = StyleSheet.create({
  // İki yarım bar — ortadaki boşluk şeffaf
  barHalf: {
    flex: 1,
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 4, paddingTop: 8, paddingBottom: 8, gap: 2,
  },
  btn: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 2 },
  fab: {
    position: 'absolute',
    // Yatayda yayılır, dikeyde alçalır → oval / pill üst
    width: 88, height: 48,
    // Üst yarısı oval (yarım daire), alt yarısı hafif yuvarlatılmış kare
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    alignItems: 'center', justifyContent: 'center',
    // Yükseklik hissi
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 10,
    zIndex: 10,
  },
});

// ── Field input ────────────────────────────────────────────────
import { TextInput, type TextInputProps } from 'react-native';
export function FieldInput(props: TextInputProps & { big?: boolean }) {
  const p = usePalette();
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      {...props}
      onFocus={(e) => { setFocused(true); props.onFocus?.(e); }}
      onBlur={(e) => { setFocused(false); props.onBlur?.(e); }}
      placeholderTextColor={p.fgFaint}
      style={[
        {
          height: 48, borderRadius: Radius.lg, borderWidth: 1,
          paddingHorizontal: 14, fontSize: props.big ? 17 : 15,
          color: p.fg, backgroundColor: p.bg,
          borderColor: focused ? p.fg : p.line,
        },
        props.style,
      ]}
    />
  );
}
