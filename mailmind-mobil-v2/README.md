# MailMind Mobile — yeni mobil tasarım

Mevcut Expo + React Native projesinin (`mailmind-mobil/`) tamamen yenilenmiş tasarımı.
Minimalist mono dil, ✦ Sparkle motifi etrafında AI kimliği, alt tab bar.

## Ne değişti?

**Yeni** (paket olarak `mailmind-mobil/src/` altına dağılır):
- `app/RootNavigator.tsx` — 5 alt sekme + her sekmenin kendi stack'i
- `shared/theme/` — light/dark + AI vurgu seviyesi (subtle/balanced/bold) token sistemi
- `shared/components/` — UI primitives (Button, Chip, AiCard, MailRow, Avatar, …)
- `shared/mock/data.ts` — Backend kontratıyla 1:1 mock data
- `shared/api/data-mode.ts` — Mock ↔ Real switch
- `screens/welcome/WelcomeScreen.tsx` — yeni karşılama
- `screens/auth/{Login,Register,ConnectMail}Screen.tsx` — yeniden tasarlandı, AuthProvider'a bağlı
- `screens/mail/{Inbox,Message,Compose,FolderDrawer,FolderListScreen,Drafts,Sent,Starred,Spam}Screen.tsx`
- `screens/ai/AiHubScreen.tsx` — Öneriler / Anımsatıcılar / İstatistikler (segmented)
- `screens/calendar/CalendarScreen.tsx`
- `screens/settings/{Settings,MailAccounts}Screen.tsx`

**Silinmesi gereken eski dosyalar** (yenileri replace ediyor):
- `src/screens/auth/styles.ts` *(zaten silindi)*
- `src/screens/mail/styles.ts`, `compose-styles.ts` *(eski palet)*
- `src/screens/mail/MailNavigator.tsx`, `MailDrawer.tsx` *(yeni navigator)*
- `src/screens/mail/{format,useTypewriter}.ts`, `page.mock-data.ts`, `page.settings.ts`
- `src/screens/auth/{page.mock-data,page.settings}.ts`
- `src/screens/welcome/{page.mock-data,page.settings,styles}.ts`
- `src/shared/components/AppButton.tsx`
- `src/shared/types/ui.ts` (varsa kontrol et)

**Korunan dosyalar**:
- `App.tsx`, `index.ts`, `app.json`, `tsconfig.json`
- `src/shared/api/{client,auth,messages,mailbox,ai}.ts` — backend bağlantısı
- `src/shared/auth/auth-context.tsx` — auth context

## Kurulum

```bash
cd mailmind-mobil
npm install        # mevcut bağımlılıklar — yeni paket eklenmedi
npm start          # expo start
```

Expo Go telefonunda veya emülatörde aç.

### Bağımlılıklar

Yeni paket eklenmedi. Sadece mevcut `package.json` deps kullanıldı:
- `react-native-svg` — AI stats grafiği için
- `lucide-react-native` — ikon seti
- `react-native-safe-area-context` — SafeAreaView
- `react-native-gesture-handler` — root view
- `expo-status-bar` — status bar
- `expo-navigation-bar` — Android nav bar

## Mock ↔ Real veri modu

`shared/api/data-mode.ts` tek noktadan kontrol:

```ts
import { DataMode } from './shared/api/data-mode';
DataMode.set('real');   // backend canlıyken
DataMode.set('mock');   // tasarım/preview
```

Build-time'da `.env`:
```
EXPO_PUBLIC_DATA_MODE=real
EXPO_PUBLIC_API_URL=http://10.0.2.2:4000   # Android emulator
```

Settings → Diğer → "Veri kaynağı" satırı modu gösterir; istersen bu satırı
on-tap toggle yapacak şekilde genişletebilirsin.

### API entegrasyonu

`shared/api/` altındaki modüller `apiRequest()` üzerinden konuşur. Ekranlar
şu an mock üzerinden çalışıyor — her ekranda veri yükleme noktası belirgin
(InboxScreen'deki `useMemo`, AI Hub'da group filtreleri vs.). Real moda
geçerken yapılacak:

1. `InboxScreen` → `messagesApi.list(accessToken, accountId)` çağrısı
2. `MessageScreen` → `messagesApi.get(...)` + `messagesApi.summarize(...)`
3. `AiHubScreen.ProposalsBody` → `proposalsApi.list(...)`
4. `AiHubScreen.RemindersBody` → `remindersApi.list(...)`
5. `AiHubScreen.StatsBody` → `aiStatsApi.summary(...)`
6. `CalendarScreen` → `calendarApi.list(...)` (henüz yok — backend route eklendiğinde)
7. `MailAccountsScreen` → `mailboxApi.accounts(...)`

`proposals`, `reminders`, `ai-stats` ve `calendar` modülleri için
`shared/api/` altına ekleyeceğin client'lar webdeki imzalarla aynı kalsın
(`shared/api/proposals.ts` ile aynı return tipi vs.).

## Tema & AI vurgu

Settings ekranındaki segmented control:
- **Tema**: Aydınlık / Karanlık
- **AI vurgu**: Mono · Denge · Cesur (AI yüzeylerinin renk yoğunluğu)

Tüm ekranlar `usePalette()` hook'u üzerinden tema değişikliklerine canlı tepki verir.

## Navigasyon haritası

```
Auth (not authenticated)
  Welcome
   ├── Login
   └── Register

Root (authenticated) — 5 tab + Compose modal
  ┌─ Inbox tab  ─── Inbox → Message
  │                 Inbox → Drawer → {Drafts | Sent | Starred | Spam}
  ├─ AI tab    ─── Hub (Proposals · Reminders · Stats)
  ├─ Compose   ─── Modal (her yerden açılır)
  ├─ Calendar  ─── Calendar
  └─ Profil    ─── Settings → MailAccounts → ConnectMail
```

`react-navigation` kullanılmadı — mevcut hand-rolled state-based pattern
genişletildi. Daha karmaşık deep-linking gerekirse `@react-navigation/native`
+ `@react-navigation/bottom-tabs` ile geçişi 1 günde yaparsın.

## Yapısı

```
mailmind-mobil/
  App.tsx
  index.ts
  app.json
  src/
    app/
      App.tsx                # ThemeProvider + AuthProvider + RootSwitch
      RootNavigator.tsx      # 5-tab + modal switcher
    shared/
      api/                   # client + data-mode + (gelecek) proposals/reminders/...
      auth/                  # auth-context (mevcut)
      mock/data.ts
      theme/{tokens,ThemeProvider}.ts
      components/{ui,layout,MailRow}.tsx
    screens/
      welcome/WelcomeScreen.tsx
      auth/{AuthScreen,LoginScreen,RegisterScreen,ConnectMailScreen}.tsx
      mail/
        InboxScreen.tsx
        MessageScreen.tsx
        ComposeScreen.tsx
        FolderDrawer.tsx
        FolderListScreen.tsx
        {Drafts,Sent,Starred,Spam}Screen.tsx
      ai/AiHubScreen.tsx
      calendar/CalendarScreen.tsx
      settings/{SettingsScreen,MailAccountsScreen}.tsx
```

## Bilinen sınırlar

- Gerçek mail listesi (`messagesApi.list`) henüz Inbox'a bağlanmadı — eski
  bağlantı kaldırıldı, mock list gösteriliyor. Bir sonraki adım bu.
- Compose modu hiçbir `messagesApi.send` çağırmaz; AI taslak üretme `claude.complete`
  veya backend'in `/ai/draft` endpoint'i ile bağlanmalı.
- AI grafiği `react-native-svg` ile çiziliyor — eğer paket build edilemezse
  `react-native-skia`'ya geç veya basit bar chart'a düşür.

## Lisans

Üst repo ile aynı.
