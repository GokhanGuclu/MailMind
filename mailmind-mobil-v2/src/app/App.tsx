// MobileApp — root composition with theme + auth providers.

import { useEffect } from 'react';
import { ActivityIndicator, Platform, StatusBar, View } from 'react-native';
import * as NavigationBar from 'expo-navigation-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AuthScreen } from '../screens/auth/AuthScreen';
import { RootNavigator } from './RootNavigator';
import { AuthProvider, useAuth } from '../shared/auth/auth-context';
import { ThemeProvider, useTheme, usePalette } from '../shared/theme/ThemeProvider';

function RootSwitch() {
  const { status } = useAuth();
  const p = usePalette();
  // Boot'ta storage'dan token hydrate edilirken kısa süreliğine yanıp
  // sönen login ekranını engellemek için splash göster.
  if (status === 'hydrating') {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: p.bg }}>
        <ActivityIndicator color={p.fgMute} />
      </View>
    );
  }
  return status === 'authenticated' ? <RootNavigator /> : <AuthScreen />;
}

function ThemedShell() {
  const { mode, palette } = useTheme();
  useEffect(() => {
    if (Platform.OS === 'android') {
      void NavigationBar.setButtonStyleAsync(mode === 'dark' ? 'light' : 'dark').catch(() => {});
    }
  }, [mode]);
  return (
    <>
      <StatusBar barStyle={mode === 'dark' ? 'light-content' : 'dark-content'} backgroundColor={palette.bg} />
      <AuthProvider>
        <RootSwitch />
      </AuthProvider>
    </>
  );
}

export function MobileApp() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider initialMode="light" initialAi="balanced">
          <ThemedShell />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
