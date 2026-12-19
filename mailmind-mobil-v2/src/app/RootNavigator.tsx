// MailMind Mobile — root navigator (hand-rolled, no react-navigation).
// 5 alt sekme + her sekmenin kendi stack'i. Compose modal olarak açılır,
// her tab'ın üstüne biner.
//
// Sekme stack'leri:
//   inbox  → drawer? → folder (drafts/sent/starred/spam) → message
//   ai     → proposals | reminders | stats (segmented)
//   cal    → calendar
//   me     → settings → accounts → connect

import { useState, useCallback } from 'react';
import { View, Modal } from 'react-native';

import type { TabId } from '../shared/components/layout';
import { TabBar } from '../shared/components/layout';
import { usePalette } from '../shared/theme/ThemeProvider';

import { InboxScreen } from '../screens/mail/InboxScreen';
import { MessageScreen } from '../screens/mail/MessageScreen';
import { ComposeScreen, type ComposePrefill } from '../screens/mail/ComposeScreen';
import { FolderDrawer } from '../screens/mail/FolderDrawer';
import { DraftsScreen } from '../screens/mail/DraftsScreen';
import { SentScreen } from '../screens/mail/SentScreen';
import { StarredScreen } from '../screens/mail/StarredScreen';
import { SpamScreen } from '../screens/mail/SpamScreen';

import { AiHubScreen } from '../screens/ai/AiHubScreen';

import { CalendarScreen } from '../screens/calendar/CalendarScreen';

import { SettingsScreen } from '../screens/settings/SettingsScreen';
import { MailAccountsScreen } from '../screens/settings/MailAccountsScreen';
import { ConnectMailScreen } from '../screens/auth/ConnectMailScreen';

type InboxRoute =
  | { name: 'list' }
  | { name: 'message'; messageId: string }
  | { name: 'folder'; folder: 'drafts' | 'sent' | 'starred' | 'spam' };

type SettingsRoute =
  | { name: 'settings' }
  | { name: 'accounts' }
  | { name: 'connect' };

export function RootNavigator() {
  const p = usePalette();
  const [tab, setTab] = useState<TabId>('inbox');

  // Inbox stack
  const [inboxRoute, setInboxRoute] = useState<InboxRoute>({ name: 'list' });
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Settings stack
  const [settingsRoute, setSettingsRoute] = useState<SettingsRoute>({ name: 'settings' });

  // Compose modal
  const [composeOpen, setComposeOpen] = useState(false);
  const [composePrefill, setComposePrefill] = useState<ComposePrefill | undefined>(undefined);

  const openCompose = useCallback((pre?: ComposePrefill) => {
    setComposePrefill(pre);
    setComposeOpen(true);
  }, []);
  const closeCompose = useCallback(() => {
    setComposeOpen(false);
    // Modal kapandıktan sonra prefill'i temizle (bir sonraki açılışta sızmasın)
    setTimeout(() => setComposePrefill(undefined), 300);
  }, []);

  const onTabPress = useCallback((next: TabId) => {
    if (next === 'compose') { openCompose(); return; }
    setTab(next);
    // Tap on active tab resets its stack
    if (next === tab) {
      if (next === 'inbox') setInboxRoute({ name: 'list' });
      if (next === 'me')    setSettingsRoute({ name: 'settings' });
    }
  }, [tab]);

  // ── Render current tab ───────────────────────────────────────
  let body: React.ReactNode = null;
  if (tab === 'inbox') {
    if (inboxRoute.name === 'list') {
      body = (
        <InboxScreen
          onOpenMessage={(id) => setInboxRoute({ name: 'message', messageId: id })}
          onOpenDrawer={() => setDrawerOpen(true)}
          onOpenAi={() => setTab('ai')}
        />
      );
    } else if (inboxRoute.name === 'message') {
      body = (
        <MessageScreen
          messageId={inboxRoute.messageId}
          onBack={() => setInboxRoute({ name: 'list' })}
          onReply={(pre) => openCompose(pre)}
        />
      );
    } else if (inboxRoute.name === 'folder') {
      const folder = inboxRoute.folder;
      const onBack = () => setInboxRoute({ name: 'list' });
      const onOpenMessage = (id: string) => setInboxRoute({ name: 'message', messageId: id });
      if (folder === 'drafts')  body = <DraftsScreen  onBack={onBack} onOpenMessage={onOpenMessage} />;
      if (folder === 'sent')    body = <SentScreen    onBack={onBack} onOpenMessage={onOpenMessage} />;
      if (folder === 'starred') body = <StarredScreen onBack={onBack} onOpenMessage={onOpenMessage} />;
      if (folder === 'spam')    body = <SpamScreen    onBack={onBack} onOpenMessage={onOpenMessage} />;
    }
  } else if (tab === 'ai') {
    body = <AiHubScreen />;
  } else if (tab === 'cal') {
    body = <CalendarScreen />;
  } else if (tab === 'me') {
    if (settingsRoute.name === 'settings') {
      body = <SettingsScreen onOpenAccounts={() => setSettingsRoute({ name: 'accounts' })} />;
    } else if (settingsRoute.name === 'accounts') {
      body = <MailAccountsScreen
        onBack={() => setSettingsRoute({ name: 'settings' })}
        onAddAccount={() => setSettingsRoute({ name: 'connect' })}
      />;
    } else if (settingsRoute.name === 'connect') {
      body = <ConnectMailScreen onBack={() => setSettingsRoute({ name: 'accounts' })} />;
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <View style={{ flex: 1 }}>{body}</View>
      <TabBar active={tab} onChange={onTabPress} />

      {/* Drawer modal (slide from left) — kept simple as overlay */}
      <Modal visible={drawerOpen} animationType="slide" onRequestClose={() => setDrawerOpen(false)} presentationStyle="pageSheet">
        <FolderDrawer
          onClose={() => setDrawerOpen(false)}
          onPickFolder={(f) => {
            setDrawerOpen(false);
            if (f === 'inbox') { setInboxRoute({ name: 'list' }); return; }
            setInboxRoute({ name: 'folder', folder: f });
          }}
        />
      </Modal>

      {/* Compose modal */}
      <Modal visible={composeOpen} animationType="slide" onRequestClose={closeCompose} presentationStyle="pageSheet">
        <ComposeScreen onClose={closeCompose} prefill={composePrefill} />
      </Modal>
    </View>
  );
}
