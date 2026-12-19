// Veri kaynağı seçimi: 'mock' veya 'real'.
// EXPO_PUBLIC_DATA_MODE env ile build-time, DataMode.set() ile runtime
// override edilir. Tüm api modülleri buradan sorar.

export type DataMode = 'mock' | 'real';

function resolveMode(): DataMode {
  const env = process.env.EXPO_PUBLIC_DATA_MODE;
  if (env === 'real' || env === 'mock') return env;
  // Default: real — uygulama gerçek backend'e bağlanır.
  // Mock moduna geçmek için EXPO_PUBLIC_DATA_MODE=mock kullanılabilir.
  return 'real';
}

let _mode: DataMode = resolveMode();

export const DataMode = {
  get(): DataMode { return _mode; },
  set(m: DataMode) { _mode = m; },
  isMock(): boolean { return _mode === 'mock'; },
  isReal(): boolean { return _mode === 'real'; },
};
