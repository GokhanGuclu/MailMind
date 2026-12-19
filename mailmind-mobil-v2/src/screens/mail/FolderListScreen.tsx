// Generic folder list — used by Drafts / Sent / Starred / Spam.
// Tüm hesaplar üstünden /mailbox/messages?folder=... ile çeker.

import { View, Text, ScrollView, ActivityIndicator } from 'react-native';
import { ScreenShell, AppBar, SectionLabel } from '../../shared/components/layout';
import { IconButton, Icons, AiCard } from '../../shared/components/ui';
import { MailRow } from '../../shared/components/MailRow';
import { usePalette } from '../../shared/theme/ThemeProvider';
import { Space, Radius } from '../../shared/theme/tokens';
import { messagesApi } from '../../shared/api/messages';
import { useAsync } from '../../shared/hooks/useAsync';

type Folder = 'drafts' | 'sent' | 'starred' | 'spam';

const FOLDER_CFG: Record<Folder, {
  title: string;
  folderParam?: string;
  starredOnly?: boolean;
  banner?: { tone: 'ai' | 'warn'; text: string };
}> = {
  drafts:  { title: 'Taslaklar',  folderParam: 'DRAFTS',
             banner: { tone: 'ai', text: 'Taslakların burada listelenir.' } },
  sent:    { title: 'Gönderilen', folderParam: 'SENT' },
  starred: { title: 'Yıldızlı',   starredOnly: true },
  spam:    { title: 'Spam',       folderParam: 'SPAM',
             banner: { tone: 'warn', text: 'AI bu maillerin spam olduğunu tahmin etti. Otomatik silmeden önce 30 gün burada tutulur.' } },
};

export function FolderListScreen({
  folder, onBack, onOpenMessage,
}: {
  folder: Folder;
  onBack?: () => void;
  onOpenMessage?: (id: string) => void;
}) {
  const p = usePalette();
  const cfg = FOLDER_CFG[folder];

  const { data, loading, error, reload } = useAsync(
    () => cfg.starredOnly
      ? messagesApi.listAllStarred({ limit: 50 })
      : messagesApi.listAll({ folder: cfg.folderParam, limit: 50 }),
    [folder],
  );

  const msgs = data?.items ?? [];

  return (
    <ScreenShell>
      <AppBar
        title={cfg.title}
        left={<IconButton icon={Icons.back} onPress={onBack} />}
        right={<>
          <IconButton icon={Icons.search} />
          <IconButton icon={Icons.more} />
        </>}
      />

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 16 }}>
        {cfg.banner ? (
          <View style={{ paddingHorizontal: Space[3] + 2, paddingTop: Space[2] }}>
            {cfg.banner.tone === 'ai' ? (
              <AiCard label="AI">
                <Text style={{ fontSize: 13, lineHeight: 20, color: p.fgSoft }}>{cfg.banner.text}</Text>
              </AiCard>
            ) : (
              <View style={{ padding: 12, borderRadius: Radius.xl, borderWidth: 1, borderColor: p.catSecurity.bd, backgroundColor: p.catSecurity.bg }}>
                <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
                  <Icons.shield size={14} color={p.catSecurity.fg} strokeWidth={1.7} />
                  <Text style={{ flex: 1, fontSize: 12.5, lineHeight: 18, color: p.catSecurity.fg }}>{cfg.banner.text}</Text>
                </View>
              </View>
            )}
          </View>
        ) : null}

        <SectionLabel right={<IconButton icon={Icons.refresh} size={28} color={p.fgMute} onPress={reload} />}>
          {`${msgs.length} MAİL`}
        </SectionLabel>

        {loading ? (
          <ActivityIndicator color={p.fgMute} style={{ paddingVertical: 32 }} />
        ) : error ? (
          <Text style={{ padding: 24, color: p.fgMute, fontSize: 13 }}>{error.message}</Text>
        ) : msgs.length === 0 ? (
          <Text style={{ textAlign: 'center', paddingVertical: 32, color: p.fgMute, fontSize: 13 }}>
            Bu klasör boş.
          </Text>
        ) : (
          msgs.map((m) => (
            <MailRow key={m.id} msg={m} onPress={() => onOpenMessage?.(m.id)} />
          ))
        )}
      </ScrollView>
    </ScreenShell>
  );
}
