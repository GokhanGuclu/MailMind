// MailMind Mobile — design tokens (light/dark + AI emphasis levels).
// CSS değil RN olduğundan oklch yerine hex'e indirgenmiş paleti tutuyoruz;
// hex'ler webdeki oklch çıktılarının yakın karşılıklarıdır.

export type ThemeMode = 'light' | 'dark';
export type AiEmphasis = 'subtle' | 'balanced' | 'bold';

export type Palette = {
  bg: string;
  bgSoft: string;
  bgSunk: string;
  fg: string;
  fgSoft: string;
  fgMute: string;
  fgFaint: string;
  line: string;
  lineSoft: string;
  tap: string;
  ai: string;
  aiSoft: string;
  aiLine: string;
  aiText: string;

  // Category tones (background + text + border)
  catUrgent:   { bg: string; fg: string; bd: string };
  catPersonal: { bg: string; fg: string; bd: string };
  catNotify:   { bg: string; fg: string; bd: string };
  catSecurity: { bg: string; fg: string; bd: string };
  catSpam:     { bg: string; fg: string; bd: string };
  catOther:    { bg: string; fg: string; bd: string };

  // Status colors
  success: string;
  warning: string;
  danger: string;
};

const LIGHT: Palette = {
  bg: '#ffffff',
  bgSoft: '#fafafa',
  bgSunk: '#f4f4f4',
  fg: '#0a0a0a',
  fgSoft: '#4a4a4a',
  fgMute: '#8a8a8a',
  fgFaint: '#b8b8b8',
  line: 'rgba(10,10,10,0.08)',
  lineSoft: 'rgba(10,10,10,0.05)',
  tap: 'rgba(10,10,10,0.04)',

  // AI default (balanced) — overridden per emphasis below
  ai: '#7849c2',
  aiSoft: '#f3edff',
  aiLine: '#d8c9f0',
  aiText: '#ffffff',

  catUrgent:   { bg: '#fdecec', fg: '#a32b2b', bd: '#f3c2c2' },
  catPersonal: { bg: '#fdebf3', fg: '#a32b6a', bd: '#f3c2dc' },
  catNotify:   { bg: '#ebf2fd', fg: '#1f5bb8', bd: '#c2d6f3' },
  catSecurity: { bg: '#fdf4e3', fg: '#996015', bd: '#f3d99a' },
  catSpam:     { bg: '#f3f3f3', fg: '#5a5a5a', bd: '#dcdcdc' },
  catOther:    { bg: '#eef0f4', fg: '#4a5a72', bd: '#c8cdd8' },

  success: '#1f8a5b',
  warning: '#996015',
  danger: '#a32b2b',
};

const DARK: Palette = {
  bg: '#0a0a0a',
  bgSoft: '#131313',
  bgSunk: '#1c1c1c',
  fg: '#f5f5f5',
  fgSoft: '#c4c4c4',
  fgMute: '#7a7a7a',
  fgFaint: '#555555',
  line: 'rgba(255,255,255,0.08)',
  lineSoft: 'rgba(255,255,255,0.05)',
  tap: 'rgba(255,255,255,0.04)',

  ai: '#a98aff',
  aiSoft: '#221a35',
  aiLine: '#3d2f5a',
  aiText: '#ffffff',

  catUrgent:   { bg: '#3a1818', fg: '#f0a5a5', bd: '#6b2828' },
  catPersonal: { bg: '#3a1830', fg: '#f0a5d4', bd: '#6b285c' },
  catNotify:   { bg: '#15233a', fg: '#a5c4f0', bd: '#28456b' },
  catSecurity: { bg: '#33260e', fg: '#f0c98a', bd: '#6b5028' },
  catSpam:     { bg: '#1a1a1a', fg: '#a8a8a8', bd: '#383838' },
  catOther:    { bg: '#1a1f28', fg: '#9ba8be', bd: '#383f4a' },

  success: '#5fc491',
  warning: '#e5b06a',
  danger: '#e88a8a',
};

// AI emphasis tints — palette her seferinde yeniden kurulurken bu fonksiyon
// 'balanced' palette'in üzerine 'subtle' (mono) veya 'bold' (saturated) bindirir.
function applyEmphasis(p: Palette, mode: ThemeMode, emp: AiEmphasis): Palette {
  if (emp === 'subtle') {
    // Mono: AI yüzeyleri default surface'lerle aynı renkte olur.
    return {
      ...p,
      ai: mode === 'dark' ? '#cfcfcf' : '#3a3a3a',
      aiSoft: p.bgSoft,
      aiLine: p.line,
    };
  }
  if (emp === 'bold') {
    return {
      ...p,
      ai: mode === 'dark' ? '#c4a8ff' : '#5d2bb0',
      aiSoft: mode === 'dark' ? '#2a1d45' : '#ece2ff',
      aiLine: mode === 'dark' ? '#5e468f' : '#bea2ea',
    };
  }
  return p;
}

export function buildPalette(mode: ThemeMode, emp: AiEmphasis): Palette {
  return applyEmphasis(mode === 'dark' ? DARK : LIGHT, mode, emp);
}

// ── Layout tokens ──────────────────────────────────────────────
export const Radius = { xs: 6, sm: 8, md: 10, lg: 12, xl: 14, xxl: 18, pill: 100 };
export const Space  = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 7: 32, 8: 40 };

// ── Typography tokens ──────────────────────────────────────────
export const Type = {
  h1:   { fontSize: 32, fontWeight: '700' as const, letterSpacing: -0.8, lineHeight: 36 },
  h2:   { fontSize: 22, fontWeight: '600' as const, letterSpacing: -0.4, lineHeight: 26 },
  h3:   { fontSize: 17, fontWeight: '600' as const, letterSpacing: -0.2, lineHeight: 22 },
  body: { fontSize: 14.5, fontWeight: '400' as const, lineHeight: 21 },
  small:{ fontSize: 12.5, fontWeight: '400' as const, lineHeight: 17 },
  tiny: { fontSize: 11, fontWeight: '400' as const, lineHeight: 14 },
  mono: { fontSize: 10, fontFamily: 'monospace' as const, letterSpacing: 1.2, fontWeight: '600' as const },
};
