# MailMind — Hi-fi Prototype

Tasarlanmış tüm sayfaları içeren, AI destekli mail istemcisinin React + Babel tabanlı **clickable prototipi**.

## Hızlı başlangıç

```bash
# 1. Klasörü aç
cd mailmind-prototype

# 2. Bağımlılıkları yükle (sadece Vite — başka hiçbir paket yok)
npm install

# 3. Geliştirme sunucusunu başlat
npm run dev
# → http://localhost:5173/
```

Tarayıcı otomatik açılır. `index.html` Vite tarafından statik olarak servis edilir; React ve Babel CDN'den gelir, JSX dosyaları tarayıcıda transpile edilir.

## Production build

```bash
npm run build
# → dist/index.html (+ ilişkili JS/CSS) üretir
```

`dist/` klasörünü herhangi bir statik hosting'e (Vercel, Netlify, Nginx) atabilirsin.

## Dosya yapısı

```
mailmind-prototype/
├── index.html             ← entrypoint
├── package.json
├── vite.config.js
├── styles.css             ← design tokens + tüm component stilleri
├── api.js                 ← gerçek backend API katmanı (mailmind-api)
├── copy.js                ← TR + EN tüm UI metinleri
├── icons.jsx              ← Lucide-stili inline SVG ikon seti
├── tweaks-panel.jsx       ← Tweaks paneli (host protocol)
├── state.jsx              ← Auth/UI/Nav/Toast context'leri
├── app.jsx                ← Root + router
└── views/
    ├── public.jsx                    ← Home / Auth / Connect-mail
    ├── shell.jsx                     ← Topbar + Sidebar + Mail shell
    ├── mail-main.jsx                 ← Dashboard / Inbox / Reader / Folder views
    ├── mail-compose-proposals.jsx    ← Compose + AI Önerileri
    ├── mail-pim.jsx                  ← Calendar / Tasks / Reminders
    └── mail-system.jsx               ← AI Stats / Accounts / Settings
```

## Backend

Tüm API çağrıları tek bir noktadan geçer: `window.mailmindApi`. Uygulama doğrudan
`mailmind-api` backend'ine bağlanır (mock veri yoktur).

Varsayılan backend adresi `http://localhost:4000`. Değiştirmek için:
1. **Ayarlar** sayfası → "API base URL" alanını düzenle → Kaydet
2. Konfigürasyon `localStorage`'a yazılır

VEYA programlı olarak:
```js
window.mailmindApiConfig.setBaseUrl("http://localhost:4000");
```

> Çalıştırmadan önce `mailmind-api` `:4000`'de ayakta olmalı (Postgres + backend).

### Endpoint eşleşmesi

`api.js`'deki her metod, `mailmind-api`'nin mevcut route'larıyla birebir eşleşir:

| API metodu                                | Backend endpoint                                |
| ----------------------------------------- | ----------------------------------------------- |
| `auth.login(email, pw)`                   | `POST /auth/login`                              |
| `auth.me(token)`                          | `GET /auth/me`                                  |
| `mailbox.listAccounts(token)`             | `GET /mailbox/accounts`                         |
| `mailbox.createAccount(token, input)`     | `POST /mailbox/accounts`                        |
| `mailbox.activateAccount(token, id, in)`  | `POST /mailbox/accounts/:id/activate`           |
| `messages.listAll(token, opts)`           | `GET /mailbox/messages?folder=&q=&cursor=`      |
| `messages.listAllStarred(token)`          | `GET /mailbox/messages/starred`                 |
| `messages.markAsRead(token, aid, mid)`    | `PATCH /mailbox/accounts/:aid/messages/:mid/read` |
| `messages.toggleStar(token, aid, mid)`    | `PATCH /mailbox/accounts/:aid/messages/:mid/star` |
| `messages.send(token, aid, payload)`      | `POST /mailbox/accounts/:aid/messages/send`     |
| `proposals.list(token)`                   | `GET /ai/proposals`                             |
| `proposals.approve(token, kind, id)`      | `POST /ai/proposals/:kind/:id/approve`          |
| `tasks.list/create/update/remove`         | `GET/POST/PATCH/DELETE /tasks[/:id]`            |
| `reminders.*`                             | `/reminders[/:id]`                              |
| `calendar.*`                              | `/calendar/events[/:id]`                        |
| `aiStats.summary(token, days)`            | `GET /ai/stats?days=`                           |
| `notifications.*`                         | `/notifications[/:id/read,/read-all]`           |

## Klavye kısayolları (giriş yaptıktan sonra)

| Tuş   | Aksiyon              |
| ----- | -------------------- |
| `c`   | Yeni posta yaz       |
| `g i` | Gelen kutusu         |
| `g p` | AI Önerileri         |
| `g d` | Pano                 |
| `g s` | Yıldızlılar          |
| `g t` | Görevler             |

## Giriş

Backend'de kayıtlı bir hesapla giriş yapılır. Hesabın yoksa **Kayıt ol**
sayfasından oluştur — `mailmind-api`'ye gerçek `POST /auth/register` isteği gider.

## Tasarım sistemini `mailmind-web`'e port etmek

Tasarım sistemini gerçek React projeye taşımak istersen:

1. **Renk token'ları** → `styles.css` içindeki `:root` ve `[data-theme="dark"]` blokları
2. **Component stilleri** → aynı dosyada `.btn`, `.row`, `.widget`, `.proposal-card` vs.
3. **Layout** → `views/shell.jsx`'teki Topbar + Sidebar yapısı → `MailLayout.tsx`'e
4. **API çağrıları** → projenin halihazırda `shared/api/*.ts` dosyaları zaten doğru shape'te; bu prototip onları taklit ediyor
5. **State** → `state.jsx`'teki Context'ler proje yapısına uyarlanabilir

## Lisans

MIT — projenin geri kalanıyla aynı.
