/* eslint-disable */
// MailMind backend — dosya bazında klasör rehberi.
// Çıktı: MailMind_Backend_Dosya_Rehberi.docx
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun,
  HeadingLevel, AlignmentType, PageNumber, Footer,
} = require('docx');

const FONT = 'Calibri';
const MONO = 'Consolas';
const NAVY = '1F3A5F';
const ACCENT = '2E75B6';
const MUTED = '595959';

function t(text, opts = {}) {
  return new TextRun({
    text,
    size: opts.size ?? 22,
    font: opts.font ?? FONT,
    color: opts.color,
    bold: opts.bold,
    italics: opts.italics,
  });
}
function p(text, opts = {}) {
  return new Paragraph({
    spacing: { after: opts.after ?? 100, before: opts.before ?? 0 },
    alignment: opts.align,
    children: [t(text, opts)],
  });
}
function h1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 320, after: 160 },
    children: [t(text, { size: 32, bold: true, color: NAVY })],
  });
}
function h2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 240, after: 120 },
    children: [t(text, { size: 26, bold: true, color: NAVY })],
  });
}
function h3(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 180, after: 80 },
    children: [t(text, { size: 22, bold: true, color: ACCENT })],
  });
}
function folder(name) {
  return new Paragraph({
    spacing: { before: 140, after: 60 },
    children: [
      t('📁  ', { size: 22 }),
      t(name, { size: 21, font: MONO, bold: true, color: NAVY }),
    ],
  });
}
function file(name, desc) {
  return new Paragraph({
    spacing: { after: 50 },
    indent: { left: 360 },
    children: [
      t('• ', { size: 22, color: MUTED }),
      t(name, { size: 20, font: MONO, bold: true, color: NAVY }),
      t('  —  ', { size: 20, color: MUTED }),
      t(desc, { size: 20 }),
    ],
  });
}

// ─── İçerik ───────────────────────────────────────────────────────────────
// Format: { folder: 'göreceli/yol/', files: [['ad.ext', 'açıklama'], ...] }
const SECTIONS = [
  {
    title: 'Proje Kökü',
    intro: 'NestJS uygulamasının kök dizini — pipeline ayarları, Prisma, Docker ve script\'ler.',
    groups: [
      {
        folder: 'mailmind-api/',
        files: [
          ['package.json', 'NestJS/Prisma bağımlılıkları, "start", "build", "test", "migrate" gibi npm script tanımları.'],
          ['package-lock.json', 'npm bağımlılık ağacının kesin sürüm kilidi — repro builds için.'],
          ['tsconfig.json', 'TypeScript derleyici ayarları (target ES2022, strict, decorator emit).'],
          ['tsconfig.build.json', 'Build aşaması için test/spec dosyalarını dışlayan tsconfig türevi.'],
          ['nest-cli.json', 'Nest CLI yapılandırması — kaynak kökü, generation defaults.'],
          ['eslint.config.mjs', 'ESLint flat-config — TypeScript + Nest convention\'larına göre lint kuralları.'],
          ['Dockerfile.dev', 'Geliştirme imajı — hot-reload destekli node + nest start --watch.'],
          ['docker-compose.yml', 'API + Postgres + Classifier (FastAPI) servislerini ayağa kaldıran compose dosyası.'],
          ['README.md', 'Backend için kısa kurulum, çalıştırma ve mimari özet.'],
        ],
      },
    ],
  },

  {
    title: 'src/ — Uygulama Girişi',
    intro: 'Bootstrap, kök modül ve sağlık endpoint\'i.',
    groups: [
      {
        folder: 'src/',
        files: [
          ['main.ts', 'Nest uygulamasını ayağa kaldırır; CORS, global pipe/filter, port (4000) bağlama.'],
          ['app.module.ts', 'Tüm feature modüllerini (iam, mailbox, ai, calendar...) birleştiren kök modül.'],
          ['app.controller.ts', 'Kök "/" endpoint\'i — basit "alive" yanıtı.'],
          ['app.service.ts', 'AppController için trivial servis (placeholder).'],
          ['health.controller.ts', '/health endpoint\'i — DB ping ve uptime ile readiness probe.'],
        ],
      },
    ],
  },

  {
    title: 'src/shared/ — Ortak Altyapı',
    intro: 'Tüm modüllerin paylaştığı Prisma client\'ı ve şifreleme yardımcıları.',
    groups: [
      {
        folder: 'src/shared/',
        files: [
          ['shared.module.ts', 'PrismaModule + güvenlik yardımcılarını global olarak expose eden modül.'],
        ],
      },
      {
        folder: 'src/shared/infrastructure/prisma/',
        files: [
          ['prisma.module.ts', 'PrismaService\'i singleton olarak provide eden modül.'],
          ['prisma.service.ts', 'PrismaClient extension\'ı — lifecycle hooks, connection logging.'],
        ],
      },
      {
        folder: 'src/shared/infrastructure/security/',
        files: [
          ['credential-cipher.ts', 'IMAP şifrelerini AES-256-GCM ile şifreleyip DB\'ye yazan/açan helper.'],
        ],
      },
    ],
  },

  {
    title: 'src/modules/iam/ — Kimlik ve Yetki',
    intro: 'Kullanıcı kayıt, login, JWT ve Argon2 parola yönetimi.',
    groups: [
      {
        folder: 'src/modules/iam/',
        files: [
          ['iam.module.ts', 'Auth servisleri, repository\'ler, JWT issuer ve controller bağlama.'],
        ],
      },
      {
        folder: 'src/modules/iam/application/',
        files: [
          ['iam-auth.service.ts', 'Register, login, refresh ve session iptal akışlarının iş mantığı.'],
          ['time.ts', 'Token TTL hesabı için saat dilimi/clock helper\'ları (testable now()).'],
        ],
      },
      {
        folder: 'src/modules/iam/domain/',
        files: [
          ['errors.ts', 'IAM\'a özgü domain hataları (InvalidCredentials, SessionExpired vb).'],
        ],
      },
      {
        folder: 'src/modules/iam/domain/entities/',
        files: [
          ['session.entity.ts', 'Session domain entity\'si — refresh token hash ve metadata.'],
        ],
      },
      {
        folder: 'src/modules/iam/domain/value-objects/',
        files: [
          ['email.vo.ts', 'E-posta adresini doğrulayıp normalize eden value object.'],
        ],
      },
      {
        folder: 'src/modules/iam/infrastructure/persistence/',
        files: [
          ['iam-session.repository.prisma.ts', 'Session tablosu için Prisma tabanlı repository (CRUD + revoke).'],
          ['iam-user.repository.prisma.ts', 'IamUser tablosu için Prisma repository (findByEmail, create).'],
        ],
      },
      {
        folder: 'src/modules/iam/infrastructure/security/',
        files: [
          ['jwt-issuer.service.ts', 'Access + refresh token üretimi, imzalama ve doğrulama.'],
          ['password-hasher.argon2.ts', 'Argon2id ile parola hash\'leme ve karşılaştırma.'],
        ],
      },
      {
        folder: 'src/modules/iam/presentation/http/',
        files: [
          ['iam-auth.controller.ts', '/auth/register, /auth/login, /auth/refresh, /auth/logout endpoint\'leri.'],
          ['jwt-access.guard.ts', 'Korumalı rotalarda access token doğrulayan Nest guard\'ı.'],
        ],
      },
    ],
  },

  {
    title: 'src/modules/mailbox/ — Mail Kutusu',
    intro: 'IMAP/SMTP entegrasyonu, mesaj depolama, sync worker ve outbox event pipeline\'ı.',
    groups: [
      {
        folder: 'src/modules/mailbox/',
        files: [
          ['mailbox.module.ts', 'Mailbox alanına ait tüm controller/service/worker bağlamaları.'],
          ['README.md', 'Mailbox akışlarının (sync, outbox, classifier) high-level açıklaması.'],
        ],
      },
      {
        folder: 'src/modules/mailbox/application/',
        files: [
          ['mailbox-accounts.service.ts', 'Mailbox hesabı ekleme, aktive etme, sil/listele iş mantığı + initial sync tetikleme.'],
          ['mailbox-messages.service.ts', 'Mesaj listeleme (pagination, FTS), kategori güncelleme, klasör taşıma, manuel özetleme.'],
        ],
      },
      {
        folder: 'src/modules/mailbox/application/dto/',
        files: [
          ['activate-mailbox-account.dto.ts', 'Hesap aktivasyon payload\'ı — IMAP host/port/credentials doğrulama.'],
          ['create-mailbox-account.dto.ts', 'Yeni mailbox hesabı yaratma DTO\'su (e-posta, sağlayıcı, displayName).'],
          ['list-messages.dto.ts', 'Liste sorgu parametreleri (limit, cursor, folder, q, order).'],
          ['move-message.dto.ts', 'Mesajı INBOX/SENT/TRASH/SPAM klasörlerine taşıma payload\'ı.'],
          ['send-message.dto.ts', 'SMTP üzerinden gönderim için to/cc/bcc/subject/body validasyonu.'],
          ['update-category.dto.ts', 'Manuel kategori değiştirme isteği (whitelisted enum).'],
        ],
      },
      {
        folder: 'src/modules/mailbox/application/ports/',
        files: [
          ['mailbox-account.repository.ts', 'MailboxAccount persistence port arabirimi (DDD adapter sınırı).'],
        ],
      },
      {
        folder: 'src/modules/mailbox/domain/entities/',
        files: [
          ['mailbox-account.entity.ts', 'MailboxAccount domain entity\'si — durum geçişleri ve invariants.'],
        ],
      },
      {
        folder: 'src/modules/mailbox/domain/errors/',
        files: [
          ['mailbox.errors.ts', 'Mailbox alanına özgü domain hataları (AccountInactive, ProviderUnreachable).'],
        ],
      },
      {
        folder: 'src/modules/mailbox/domain/value-objects/',
        files: [
          ['mail-provider.vo.ts', 'Sağlayıcı tipi (Gmail/Outlook/Generic IMAP) value object\'i.'],
        ],
      },
      {
        folder: 'src/modules/mailbox/infrastructure/',
        files: [
          ['retry-policy.ts', 'Eksponansiyel backoff + jitter ile retry zamanlaması hesabı.'],
        ],
      },
      {
        folder: 'src/modules/mailbox/infrastructure/outbox/',
        files: [
          ['outbox-worker.service.ts', 'MESSAGE_SYNCED gibi event\'leri tüketip AiAnalysis kuyruğu açan transactional outbox worker.'],
        ],
      },
      {
        folder: 'src/modules/mailbox/infrastructure/persistence/',
        files: [
          ['mailbox-account.repository.prisma.ts', 'MailboxAccount port\'unun Prisma implementasyonu.'],
        ],
      },
      {
        folder: 'src/modules/mailbox/infrastructure/providers/',
        files: [
          ['mail-provider.interface.ts', 'IMAP/SMTP sağlayıcılarının uyacağı ortak interface.'],
        ],
      },
      {
        folder: 'src/modules/mailbox/infrastructure/providers/imap/',
        files: [
          ['imap.provider.ts', 'IMAPFlow tabanlı bağlantı, klasör keşfi, UID FETCH, message parse pipeline\'ı.'],
          ['imap.types.ts', 'IMAP provider için ortak tip tanımları (FetchedMessage, FolderType).'],
        ],
      },
      {
        folder: 'src/modules/mailbox/infrastructure/providers/oauth/',
        files: [
          ['google-token.service.ts', 'Google access token refresh\'i — IMAP XOAUTH2 öncesi süresi dolmuş token\'ı yeniler.'],
        ],
      },
      {
        folder: 'src/modules/mailbox/infrastructure/providers/sync/',
        files: [
          ['mailbox-sync-worker.service.ts', 'INITIAL/INCREMENTAL sync job\'larını işleyen scheduler — sınıflandırma + spam yönlendirme dahil.'],
        ],
      },
      {
        folder: 'src/modules/mailbox/infrastructure/smtp/',
        files: [
          ['mailbox-smtp.service.ts', 'Nodemailer üzerinden SMTP gönderimi, OAuth/parola desteği.'],
        ],
      },
      {
        folder: 'src/modules/mailbox/presentation/',
        files: [
          ['mailbox.controller.ts', 'Mailbox kök endpoint\'leri — provider keşfi, manifest.'],
          ['mailbox-accounts.controller.ts', '/mailbox/accounts — hesap CRUD ve aktivasyon endpoint\'leri.'],
          ['mailbox-messages.controller.ts', '/mailbox/accounts/:aid/messages — listeleme, okuma, hareketli operasyonlar.'],
          ['mailbox-unified-messages.controller.ts', '/mailbox/messages — kullanıcının tüm hesaplarındaki birleşik akış.'],
        ],
      },
    ],
  },

  {
    title: 'src/modules/ai/ — AI Pipeline',
    intro: 'Ollama tabanlı analiz, özet, öneri ve compose servisleri.',
    groups: [
      {
        folder: 'src/modules/ai/',
        files: [
          ['ai.module.ts', 'AI servisleri, controller\'lar ve provider port binding\'i.'],
        ],
      },
      {
        folder: 'src/modules/ai/application/',
        files: [
          ['ai-compose.service.ts', 'Mail taslağı üretme/rewrite servisi — LLM\'e prompt template hazırlama.'],
          ['ai-proposals.service.ts', 'PROPOSED Task/CalendarEvent/Reminder kayıtlarını onaylama / reddetme akışı.'],
          ['ai-stats.service.ts', 'AI kullanım istatistikleri — token, latency, başarı oranı raporu.'],
          ['ai-suggestions.service.ts', 'Kullanıcının onayına sunulan AI önerilerini listeler ve aggregate eder.'],
          ['ai-worker.service.ts', '2 saniyede bir PENDING AiAnalysis\'i alıp processOnce çalıştıran scheduler.'],
          ['email-analyzer.service.ts', 'Mail içeriğini LLM\'e gönderip task/event/reminder persiste eden ana pipeline.'],
          ['event-matcher.service.ts', 'AI\'nın "CANCEL/RESCHEDULE" update\'lerini mevcut CalendarEvent\'lerle eşler.'],
          ['recurrence-detector.service.ts', 'Doğal dilden RRULE çıkarımı için heuristik + LLM birleşik dedektör.'],
          ['reminder-scheduler.service.ts', 'ACTIVE Reminder kayıtlarının remindAt\'i geldiğinde notification fire eden cron.'],
        ],
      },
      {
        folder: 'src/modules/ai/application/dto/',
        files: [
          ['compose-email.dto.ts', '/ai/compose isteği için tone, topic, recipient validasyonu.'],
        ],
      },
      {
        folder: 'src/modules/ai/application/ports/',
        files: [
          ['ai-provider.port.ts', 'LLM sağlayıcı arabirimi — analyzeEmail, composeReply, summarize.'],
        ],
      },
      {
        folder: 'src/modules/ai/application/util/',
        files: [
          ['parse-ics.ts', 'Mail eklerindeki .ics dosyalarını parse edip VEVENT\'leri çıkarır.'],
          ['strip-quoted.ts', 'Reply zincirinde alıntı (>) ve imza bloklarını temizleyen text helper\'ı.'],
        ],
      },
      {
        folder: 'src/modules/ai/domain/entities/',
        files: [
          ['ai-analysis.entity.ts', 'AiAnalysis domain entity\'si — status geçişleri, attempt sayacı.'],
        ],
      },
      {
        folder: 'src/modules/ai/domain/errors/',
        files: [
          ['ai.errors.ts', 'AI provider/parse hatalarının domain karşılıkları.'],
        ],
      },
      {
        folder: 'src/modules/ai/domain/value-objects/',
        files: [
          ['analysis-result.vo.ts', 'LLM çıktısının şemalı (Zod) value object\'i — confidence, summary, items.'],
        ],
      },
      {
        folder: 'src/modules/ai/infrastructure/ollama/',
        files: [
          ['ollama.provider.ts', 'qwen2.5 modelini çağırıp JSON çıktısını Zod ile parse eden Ollama HTTP istemcisi.'],
        ],
      },
      {
        folder: 'src/modules/ai/infrastructure/persistence/',
        files: [
          ['ai-analysis.repository.prisma.ts', 'AiAnalysis için Prisma repository — claim, persist, recover.'],
        ],
      },
      {
        folder: 'src/modules/ai/presentation/',
        files: [
          ['ai-analysis.controller.ts', '/ai/analyses — manuel analiz tetikleme ve durum sorgulama.'],
          ['ai-compose.controller.ts', '/ai/compose — taslak üretimi ve "rewrite tone" endpoint\'leri.'],
          ['ai-proposals.controller.ts', '/ai/proposals — proposed öğeleri approve/reject HTTP arayüzü.'],
          ['ai-stats.controller.ts', '/ai/stats — token, latency, başarı dashboard\'u için endpoint.'],
          ['ai-suggestions.controller.ts', '/ai/suggestions — kullanıcının bekleyen AI önerilerini döner.'],
        ],
      },
    ],
  },

  {
    title: 'src/modules/mail-classifier/ — Sınıflandırıcı İstemcisi',
    intro: 'Python (FastAPI) tarafındaki BERT/TF-IDF servisine HTTP istemci adapter\'ı.',
    groups: [
      {
        folder: 'src/modules/mail-classifier/',
        files: [
          ['mail-classifier.module.ts', 'MailClassifierService\'i global olarak expose eden modül.'],
          ['mail-classifier.service.ts', 'FastAPI /classify çağrısı + domain allowlist post-processing kuralları.'],
        ],
      },
    ],
  },

  {
    title: 'src/modules/calendar/ — Takvim',
    intro: 'CalendarEvent CRUD ve Google Calendar push\'a bağlanan modül.',
    groups: [
      {
        folder: 'src/modules/calendar/',
        files: [
          ['calendar.module.ts', 'Calendar servis/controller bağlama.'],
        ],
      },
      {
        folder: 'src/modules/calendar/application/',
        files: [
          ['calendar.service.ts', 'Etkinlik yaratma, güncelleme, silme + Google push outbox kaydı oluşturma.'],
        ],
      },
      {
        folder: 'src/modules/calendar/application/dto/',
        files: [
          ['create-calendar-event.dto.ts', 'Yeni etkinlik payload\'ı — startAt, endAt, rrule, attendees validasyonu.'],
          ['update-calendar-event.dto.ts', 'Partial update; rrule değişiminde push worker tetikleme bilgisi.'],
        ],
      },
      {
        folder: 'src/modules/calendar/presentation/',
        files: [
          ['calendar.controller.ts', '/calendar/events — list/create/update/delete endpoint\'leri.'],
        ],
      },
    ],
  },

  {
    title: 'src/modules/tasks/ — Görevler',
    intro: 'AI\'nın çıkardığı veya kullanıcının yarattığı görevlerin yönetimi.',
    groups: [
      {
        folder: 'src/modules/tasks/',
        files: [
          ['tasks.module.ts', 'Tasks servis/controller bağlama.'],
        ],
      },
      {
        folder: 'src/modules/tasks/application/',
        files: [
          ['tasks.service.ts', 'Görev CRUD + RRULE\'lü tekrar eden görevleri filtreleme.'],
        ],
      },
      {
        folder: 'src/modules/tasks/application/dto/',
        files: [
          ['create-task.dto.ts', 'Yeni görev payload\'ı (title, dueAt, priority, rrule).'],
          ['update-task.dto.ts', 'Partial update; status geçişi (PROPOSED → DONE) için validasyon.'],
        ],
      },
      {
        folder: 'src/modules/tasks/presentation/',
        files: [
          ['tasks.controller.ts', '/tasks endpoint\'leri — list, create, update, delete.'],
        ],
      },
    ],
  },

  {
    title: 'src/modules/reminders/ — Anımsatıcılar',
    intro: 'Belirli zamanda bildirim üretecek anımsatıcıların yönetimi.',
    groups: [
      {
        folder: 'src/modules/reminders/',
        files: [
          ['reminders.module.ts', 'Reminders servis/controller bağlama.'],
        ],
      },
      {
        folder: 'src/modules/reminders/application/',
        files: [
          ['reminders.service.ts', 'Reminder CRUD + scheduler için "due" sorgu helper\'ı.'],
        ],
      },
      {
        folder: 'src/modules/reminders/application/dto/',
        files: [
          ['create-reminder.dto.ts', 'Yeni anımsatıcı payload\'ı (title, remindAt, rrule).'],
          ['update-reminder.dto.ts', 'Partial update — pause/resume/cancel için status alanı.'],
        ],
      },
      {
        folder: 'src/modules/reminders/presentation/',
        files: [
          ['reminders.controller.ts', '/reminders endpoint\'leri — list, create, update, delete.'],
        ],
      },
    ],
  },

  {
    title: 'src/modules/drafts/ — Taslaklar',
    intro: 'Mail yazımı sürerken otomatik kaydedilen taslakların yönetimi.',
    groups: [
      {
        folder: 'src/modules/drafts/',
        files: [
          ['drafts.module.ts', 'Drafts servis/controller bağlama.'],
        ],
      },
      {
        folder: 'src/modules/drafts/application/',
        files: [
          ['drafts.service.ts', 'Taslak kaydet, listele, sil + auto-save debounce mantığı.'],
        ],
      },
      {
        folder: 'src/modules/drafts/application/dto/',
        files: [
          ['save-draft.dto.ts', 'Taslak yazma DTO\'su (to, subject, body, accountId).'],
        ],
      },
      {
        folder: 'src/modules/drafts/presentation/',
        files: [
          ['drafts.controller.ts', '/mailbox/accounts/:aid/drafts CRUD endpoint\'leri.'],
        ],
      },
    ],
  },

  {
    title: 'src/modules/integrations/ — Üçüncü Parti Entegrasyonlar',
    intro: 'Google OAuth, Google Calendar push, ileride eklenecek diğer harici servisler.',
    groups: [
      {
        folder: 'src/modules/integrations/',
        files: [
          ['integrations.module.ts', 'Google ve diğer entegrasyon servislerinin modül bağlaması.'],
        ],
      },
      {
        folder: 'src/modules/integrations/application/',
        files: [
          ['google-account.service.ts', 'Bağlı Google hesabını listele, kaldır, scope ve token durumu sorgula.'],
          ['google-calendar.service.ts', 'Google Calendar API çağrıları (events.insert/patch/delete) için thin client.'],
          ['google-calendar-push.worker.ts', 'PENDING CalendarEvent\'leri 30 saniyede bir Google\'a sync\'leyen worker.'],
          ['google-oauth.service.ts', 'OAuth2 authorization code akışı — token exchange, refresh.'],
        ],
      },
      {
        folder: 'src/modules/integrations/presentation/',
        files: [
          ['google-oauth.controller.ts', '/integrations/google/start ve /callback endpoint\'leri.'],
        ],
      },
    ],
  },

  {
    title: 'src/modules/notifications/ — Bildirimler',
    intro: 'Reminder ve sistem bildirimlerini yönetip kullanıcıya servis eden modül.',
    groups: [
      {
        folder: 'src/modules/notifications/',
        files: [
          ['notifications.module.ts', 'Notifications servis/controller bağlama.'],
        ],
      },
      {
        folder: 'src/modules/notifications/application/',
        files: [
          ['notifications.service.ts', 'Bildirim oluşturma, okundu işaretleme, listeleme.'],
        ],
      },
      {
        folder: 'src/modules/notifications/presentation/',
        files: [
          ['notifications.controller.ts', '/notifications endpoint\'leri — list, markRead, delete.'],
        ],
      },
    ],
  },

  {
    title: 'prisma/ — Veri Tabanı Şeması ve Migration\'lar',
    intro: 'PostgreSQL veri modelinin tek kaynağı — Prisma ORM ve migration tarihçesi.',
    groups: [
      {
        folder: 'prisma/',
        files: [
          ['schema.prisma', 'Tüm modeller (IamUser, MailboxMessage, AiAnalysis, Task, CalendarEvent...) tek dosyada.'],
        ],
      },
      {
        folder: 'prisma/migrations/',
        files: [
          ['<timestamp>_<name>/migration.sql', 'Her klasör tek bir versiyonlu SQL migrasyonu — schema değişimini sırayla uygular.'],
          ['migration_lock.toml', 'Veritabanı sağlayıcısı (postgresql) sabitleyen Prisma lock dosyası.'],
        ],
      },
    ],
  },

  {
    title: 'ml/ — Sınıflandırıcı (FastAPI + BERT)',
    intro: 'Mail sınıflandırma için Python servisi; NestJS\'in HTTP üzerinden çağırdığı microservice.',
    groups: [
      {
        folder: 'ml/',
        files: [
          ['server.py', 'FastAPI giriş noktası — /classify, /health endpoint\'leri ve TF-IDF/BERT backend seçimi.'],
          ['requirements.txt', 'Python bağımlılıkları (fastapi, transformers, scikit-learn, torch).'],
          ['Dockerfile', 'Python imajı — model dosyalarıyla birlikte serve eden konteyner.'],
          ['mailler.csv', 'Eğitim/test veri seti — etiketli ham mail örnekleri.'],
          ['mailler_augmented.csv', 'Sentetik artırılmış (paraphrase + back-translation) ek veri.'],
          ['smoke_test.py', 'Basit /classify smoke testleri — model yüklenince beklenen kategorileri kontrol eder.'],
          ['confusion_matrix_advanced.png', 'Eğitim sonrası karışıklık matrisi görseli (rapor için).'],
        ],
      },
      {
        folder: 'ml/mail_classifier_model/',
        files: [
          ['*', 'TF-IDF + LinearSVC baseline model artifact\'leri (vectorizer.pkl, classifier.pkl, label encoder).'],
        ],
      },
      {
        folder: 'ml/mail_classifier_bert_model/',
        files: [
          ['*', 'BERTurk fine-tune pipeline\'ının kaynak modülleri (predictor, tokenizer adapter).'],
        ],
      },
      {
        folder: 'ml/model_bert_10/final/',
        files: [
          ['*', '10 sınıflı fine-tuned BERTurk modelinin son ağırlık ve config dosyaları.'],
        ],
      },
      {
        folder: 'ml/model_result/',
        files: [
          ['classification_report.json', 'Per-class precision/recall/F1 ve genel accuracy raporu (canlı UI\'ya beslenir).'],
          ['classification_report.csv', 'Aynı raporun CSV türevi — tablo gösterimi için.'],
          ['confusion_matrix_normalized.png', 'Normalize edilmiş karışıklık matrisi görseli.'],
          ['confusion_matrix_raw.csv', 'Ham karışıklık matrisi sayıları (per-class true vs predicted).'],
          ['model_comparison_metrics.json', 'Birden fazla model (TF-IDF, BERT) için yan-yana metrik tablosu.'],
          ['model_comparison_metrics.csv', 'Aynı karşılaştırmanın CSV biçimi.'],
          ['model_comparison_f1_macro.png', 'Macro F1 bar grafiği — model seçim kararı için.'],
          ['per_class_f1.png', 'Sınıf bazlı F1 görseli (rapor görseli).'],
        ],
      },
    ],
  },

  {
    title: 'eval/ — Değerlendirme Script\'leri',
    intro: 'Sınıflandırıcı ve AI pipeline\'ı için tek seferlik değerlendirme/karşılaştırma araçları.',
    groups: [
      {
        folder: 'eval/',
        files: [
          ['*', 'Manuel eval script\'leri — model performans karşılaştırması ve dataset analizleri.'],
        ],
      },
    ],
  },

  {
    title: 'scripts/ — Operasyonel Script\'ler',
    intro: 'Tek seferlik bakım, seed, debug script\'leri.',
    groups: [
      {
        folder: 'scripts/',
        files: [
          ['*', 'DB seed, migration helper, hesap aktivasyon debug script\'leri.'],
        ],
      },
    ],
  },

  {
    title: 'test/ — E2E Testleri',
    intro: 'Supertest tabanlı end-to-end test takımı.',
    groups: [
      {
        folder: 'test/',
        files: [
          ['*.e2e-spec.ts', 'HTTP endpoint\'lere karşı koşan e2e senaryoları (login, mail listeleme vb).'],
          ['jest-e2e.json', 'E2E koşumu için Jest config\'i (test environment, transform).'],
        ],
      },
    ],
  },
];

// ─── Build ────────────────────────────────────────────────────────────────
function buildDoc() {
  const children = [];

  // Kapak
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 2400, after: 200 },
      children: [t('MailMind Backend', { size: 56, bold: true, color: NAVY })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 120 },
      children: [t('Dosya Bazında Klasör Rehberi', { size: 36, bold: true, color: ACCENT })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 2000 },
      children: [t('NestJS · Prisma · Ollama · BERTurk Classifier', { size: 24, italics: true, color: MUTED })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [t('Gökhan Güçlü · 2026', { size: 22, color: MUTED })],
      pageBreakBefore: false,
    }),
  );

  // İçindekiler benzeri liste
  children.push(
    new Paragraph({ pageBreakBefore: true, children: [t('')] }),
    h1('İçindekiler'),
  );
  SECTIONS.forEach((s, i) => {
    children.push(new Paragraph({
      spacing: { after: 60 },
      indent: { left: 240 },
      children: [
        t(`${i + 1}. `, { size: 22, bold: true, color: NAVY }),
        t(s.title, { size: 22 }),
      ],
    }));
  });

  // Bölümler
  SECTIONS.forEach((s, i) => {
    children.push(new Paragraph({ pageBreakBefore: true, children: [t('')] }));
    children.push(h1(`${i + 1}. ${s.title}`));
    if (s.intro) {
      children.push(p(s.intro, { italics: true, color: MUTED, after: 200 }));
    }
    s.groups.forEach((g) => {
      children.push(folder(g.folder));
      g.files.forEach(([name, desc]) => {
        children.push(file(name, desc));
      });
    });
  });

  const doc = new Document({
    creator: 'MailMind',
    title: 'MailMind Backend — Dosya Bazında Klasör Rehberi',
    description: 'Backend\'in her modülündeki her dosyanın amacını özetleyen rehber.',
    styles: {
      default: {
        document: {
          run: { font: FONT, size: 22 },
        },
      },
    },
    sections: [{
      properties: {},
      footers: {
        default: new Footer({
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                t('MailMind Backend — Dosya Rehberi · Sayfa ', { size: 18, color: MUTED }),
                new TextRun({ children: [PageNumber.CURRENT], size: 18, color: MUTED, font: FONT }),
                t(' / ', { size: 18, color: MUTED }),
                new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 18, color: MUTED, font: FONT }),
              ],
            }),
          ],
        }),
      },
      children,
    }],
  });

  return doc;
}

async function main() {
  const doc = buildDoc();
  const buf = await Packer.toBuffer(doc);
  const out = path.join(__dirname, 'MailMind_Backend_Dosya_Rehberi.docx');
  fs.writeFileSync(out, buf);
  console.log('✓ Yazıldı:', out, `(${(buf.length / 1024).toFixed(1)} KB)`);
}

main().catch((e) => {
  console.error('Hata:', e);
  process.exit(1);
});
