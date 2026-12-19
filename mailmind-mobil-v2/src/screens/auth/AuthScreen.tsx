// AuthScreen — Welcome → Login / Register stack.

import { useState, useCallback } from 'react';
import { WelcomeScreen } from '../welcome/WelcomeScreen';
import { LoginScreen } from './LoginScreen';
import { RegisterScreen } from './RegisterScreen';

type Route = 'welcome' | 'login' | 'register';

export function AuthScreen() {
  const [route, setRoute] = useState<Route>('welcome');
  const go = useCallback((r: Route) => () => setRoute(r), []);

  if (route === 'login')    return <LoginScreen    onBack={go('welcome')} onGoRegister={go('register')} />;
  if (route === 'register') return <RegisterScreen onBack={go('welcome')} onGoLogin={go('login')} />;
  return <WelcomeScreen onLogin={go('login')} onRegister={go('register')} />;
}
