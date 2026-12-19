import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { buildPalette, type Palette, type ThemeMode, type AiEmphasis } from './tokens';

type ThemeCtx = {
  mode: ThemeMode;
  ai: AiEmphasis;
  palette: Palette;
  setMode: (m: ThemeMode) => void;
  setAi: (a: AiEmphasis) => void;
};

const Ctx = createContext<ThemeCtx | null>(null);

export function ThemeProvider({ children, initialMode = 'light', initialAi = 'balanced' }: {
  children: ReactNode;
  initialMode?: ThemeMode;
  initialAi?: AiEmphasis;
}) {
  const [mode, setMode] = useState<ThemeMode>(initialMode);
  const [ai, setAi] = useState<AiEmphasis>(initialAi);
  const value = useMemo<ThemeCtx>(() => ({
    mode, ai, palette: buildPalette(mode, ai), setMode, setAi,
  }), [mode, ai]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTheme(): ThemeCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error('useTheme must be used within ThemeProvider');
  return c;
}

// Yardımcı: yalnızca palet lazım olduğunda
export function usePalette(): Palette {
  return useTheme().palette;
}
