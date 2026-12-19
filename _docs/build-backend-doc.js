/* eslint-disable */
// MailMind backend klasör dokümanı üretici.
// Çıktı: MailMind_Backend_Klasor_Rehberi.docx
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  AlignmentType, LevelFormat, HeadingLevel, BorderStyle, WidthType,
  ShadingType, PageOrientation, PageNumber, Footer, Header,
} = require('docx');

// ─── Style helpers ─────────────────────────────────────────────────────────
const FONT = 'Calibri';
const MONO = 'Consolas';
const NAVY = '1F3A5F';
const ACCENT = '2E75B6';
const MUTED = '595959';
const SOFT_BG = 'F2F6FA';

const border = { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' };
const borders = { top: border, bottom: border, left: border, right: border };

function p(text, opts = {}) {
  return new Paragraph({
    spacing: { after: opts.after ?? 100 },
    alignment: opts.align,
    children: [new TextRun({ text, size: opts.size ?? 22, font: FONT, color: opts.color, bold: opts.bold, italics: opts.italics })],
  });
}

function bullet(text) {
  return new Paragraph({
    numbering: { reference: 'bullets', level: 0 },
    spacing: { after: 60 },
    children: [new TextRun({ text, size: 22, font: FONT })],
  });
}

function code(text) {
  return new Paragraph({
    spacing: { after: 80, before: 40 },
    indent: { left: 360 },
    children: [new TextRun({ text, size: 20, font: MONO, color: NAVY })],
  });
}

function h1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    pageBreakBefore: false,
    spacing: { before: 360, after: 180 },
    children: [new TextRun({ text, size: 36, bold: true, font: FONT, color: NAVY })],
  });
}

function h2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 280, after: 140 },
    children: [new TextRun({ text, size: 28, bold: true, font: FONT, color: NAVY })],
  });
}

function h3(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 200, after: 100 },
    children: [new TextRun({ text, size: 24, bold: true, font: FONT, color: ACCENT })],
  });
}

function pathTitle(folderPath) {
  // Klasör yolu için monospace gri başlık
  return new Paragraph({
    spacing: { before: 160, after: 100 },
    children: [
      new TextRun({ text: '📁 ', size: 24 }),
      new TextRun({ text: folderPath, size: 22, font: MONO, bold: true, color: NAVY }),
    ],
  });
}

// 2-sütunlu mini bilgi kartı: "Ne işe yarar?" / "Nasıl kullanılır?"
function infoTable(rows) {
  const W = 9360;
  const COL = [2400, 6960];
  return new Table({
    width: { size: W, type: WidthType.DXA },
    columnWidths: COL,
    rows: rows.map(([label, value]) => new TableRow({
      children: [
        new TableCell({
          borders, width: { size: COL[0], type: WidthType.DXA },
          shading: { fill: SOFT_BG, type: ShadingType.CLEAR },
          margins: { top: 80, bottom: 80, left: 140, right: 100 },
          children: [new Paragraph({ children: [new TextRun({ text: label, size: 20, bold: true, font: FONT, color: NAVY })] })],
        }),
        new TableCell({
          borders, width: { size: COL[1], type: WidthType.DXA },
          margins: { top: 80, bottom: 80, left: 140, right: 140 },
          children: [new Paragraph({ children: [new TextRun({ text: value, size: 21, font: FONT })] })],
        }),
      ],
    })),
  });
}

// Folder block: path + purpose + how-used + children list (opsiyonel)
function folder({ path: fp, purpose, role, contents }) {
  const blocks = [pathTitle(fp)];
  blocks.push(infoTable([
    ['Amaç', purpose],
    ['Rol / Görev', role],
  ]));
  if (contents && contents.length > 0) {
    blocks.push(p('İçeriği:', { bold: true, after: 60, size: 20, color: MUTED }));
    for (const c of contents) blocks.push(bullet(c));
  }
  blocks.push(p('', { after: 60 }));
  return blocks;
}

// ─── Belge içeriği ─────────────────────────────────────────────────────────
const children = [];

// Kapak
children.push(new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { before: 1200, after: 200 },
  children: [new TextRun({ text: 'MailMind', size: 64, bold: true, font: FONT, color: NAVY })],
}));
children.push(new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { after: 120 },
  children: [new TextRun({ text: 'Backend Klasör Rehberi', size: 40, font: FONT, color: ACCENT })],
}));
children.push(new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { after: 600 },
  children: [new TextRun({ text: 'mailmind-api projesinde her klasörün amacı, rolü ve hangi parçaya hizmet ettiği', size: 22, italics: true, font: FONT, color: MUTED })],
}));
children.push(new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { after: 120 },
  children: [new TextRun({ text: 'Haziran 2026', size: 22, font: FONT, color: MUTED })],
}));
children.push(new Paragraph({ children: [new TextRun({ text: '', break: 1 })] }));

// Giriş
children.push(h1('Genel Bakış'));
children.push(p('MailMind backend\'i NestJS + Prisma üzerine kurulu, Domain-Driven Design (DDD) klasör yapısını izleyen bir API\'dir. Her modül kendi içinde 4 katmana ayrılır:'));
children.push(bullet('domain — iş kuralları, entity\'ler, value object\'ler (framework\'ten bağımsız saf TypeScript)'));
children.push(bullet('application — use-case\'leri yürüten servisler ve DTO\'lar'));
children.push(bullet('infrastructure — Prisma, IMAP, SMTP, OAuth, harici servis adaptörleri'));
children.push(bullet('presentation — HTTP controller\'lar (REST endpoint\'leri)'));
children.push(p('Bu doküman önce kök dizini, sonra her modülü ve modüller içindeki alt klasörleri tek tek anlatır.', { after: 200 }));

// ═══════════ KÖK ═══════════
children.push(h1('Proje Kökü (mailmind-api/)'));

children.push(...folder({
  path: 'mailmind-api/',
  purpose: 'Backend monolitinin kök dizini. Tüm Node.js paketleri, Prisma şeması, Python ML sidecar\'ı, Docker compose ve dokümantasyon burada toplanır.',
  role: 'Geliştirici "buradan çalıştırırım" dediği yer. `npm run dev` ile NestJS, `docker compose up` ile Postgres + classifier ayağa kalkar.',
  contents: [
    'src/ — TypeScript kaynak kodu (asıl NestJS uygulaması)',
    'prisma/ — veritabanı şeması + migration geçmişi',
    'ml/ — Python sınıflandırıcı sidecar (FastAPI)',
    'eval/ — AI prompt değerlendirme korpus\'u ve sonuçları',
    'scripts/ — bir kerelik bakım scriptleri',
    'test/ — uçtan uca (e2e) Jest testleri',
    'docker-compose.yml — Postgres + classifier servislerini kaldırır',
    'package.json, tsconfig.json, nest-cli.json — Node + TypeScript yapılandırması',
  ],
}));

children.push(...folder({
  path: 'mailmind-api/src/',
  purpose: 'NestJS uygulamasının asıl TypeScript kaynak kodu. main.ts buradan boot eder, app.module.ts tüm modülleri bir araya getirir.',
  role: 'Çalıştırılabilir backend\'in beyni. Tüm endpoint\'ler, iş kuralları ve harici entegrasyonlar bu ağacın altında.',
  contents: [
    'main.ts — uygulama bootstrap, Express body limit (30 MB), global validation pipe, CORS',
    'app.module.ts — kök modül, tüm feature modüllerini import eder',
    'modules/ — özellik bazlı (feature) modüller (10 adet)',
    'shared/ — modüller arası ortak altyapı (Prisma client, şifreleme, vb.)',
  ],
}));

children.push(...folder({
  path: 'mailmind-api/prisma/',
  purpose: 'Veritabanı şeması ve migration tarihçesi. Prisma ORM bu klasörden çalışır.',
  role: 'Tek doğruluk kaynağı: hangi tablo hangi alana sahip → schema.prisma. Üretim DB\'sini değiştirmek için → migrations/.',
  contents: [
    'schema.prisma — tüm modellerin (MailboxAccount, MailboxMessage, MailboxAttachment, AiAnalysis, Task, CalendarEvent, Reminder, vb.) tanımı',
    'migrations/ — uygulanmış her şema değişikliği için tarih sıralı SQL dosyaları (ör. 20260526000003_mailbox_message_search)',
    'migrations/migration_lock.toml — DB sağlayıcısı kilidi',
  ],
}));

children.push(...folder({
  path: 'mailmind-api/ml/',
  purpose: 'Python tabanlı mail sınıflandırıcı sidecar\'ı. NestJS\'ten bağımsız, kendi Docker container\'ında 8001 portunda FastAPI ile koşar.',
  role: '"Bu mail iş mi spam mi pazarlama mı?" sorusunu cevaplar. NestJS HTTP üzerinden çağırır; sonuç MailboxMessage.category alanına yazılır.',
  contents: [
    'server.py — FastAPI uygulaması; /classify ve /health endpoint\'leri; tfidf veya bert backend\'i (env üzerinden seçilir)',
    'mail_classifier_model/ — eski TF-IDF + LinearSVC modeli ve Python predictor paketi',
    'mail_classifier_bert_model/ — yeni BERTurk fine-tune modeli paketi',
    'model/, model_bert_10/ — eğitilmiş model dosyaları (.pkl, .safetensors)',
    'Dockerfile — Python 3.11 slim image, torch CPU build',
    'requirements.txt — scikit-learn, fastapi, transformers, torch',
    'mailler.csv, mailler_augmented.csv — eğitim veri setleri',
    'confusion_matrix_advanced.png, model_result/ — eğitim sonuçları',
    'smoke_test.py — manuel duman testi',
  ],
}));

children.push(...folder({
  path: 'mailmind-api/eval/',
  purpose: 'AI analiz pipeline\'ının regresyon ölçümü. Sabit korpus üzerinde her prompt değişikliğinde "9/9 mu hâlâ?" diye bakmak için.',
  role: 'AI çıktısının kalitesini sürekli izlemek için referans tablo. Yeni LLM modeli/prompt geldiğinde buradan score alınır.',
  contents: [
    'ai/ — değerlendirilen mail örnekleri ve beklenen çıktılar (JSON)',
  ],
}));

children.push(...folder({
  path: 'mailmind-api/scripts/',
  purpose: 'Bir kerelik bakım/migration script\'leri. Ana akışın parçası değil; manuel çalıştırılır.',
  role: 'DB\'de tek seferlik data transformation gerektiğinde buraya konur (örn. eski plaintext credentials\'ı şifrelenmiş kolona taşıma).',
  contents: [
    'migrate-mailbox-plaintext.js — geçmiş plaintext IMAP şifrelerini CredentialCipher ile şifreleyen one-shot script',
  ],
}));

children.push(...folder({
  path: 'mailmind-api/test/',
  purpose: 'Uçtan uca (e2e) test paketi. Servisi gerçekten ayağa kaldırıp HTTP üzerinden senaryo testi yapar.',
  role: 'CI\'da "auth akışı + mailbox CRUD" gibi smoke testlerin koştuğu yer. Unit testler ilgili modül klasörünün içinde (.spec.ts), bunlar dış kabuk testleri.',
  contents: [
    'iam.e2e-spec.ts — login/register/refresh akışları',
    'mailbox.e2e-spec.ts — hesap oluşturma, aktive, mesaj listeleme',
    'jest-e2e.json — jest yapılandırması',
  ],
}));

// ═══════════ SRC/SHARED ═══════════
children.push(h1('src/shared/ — Ortak Altyapı'));
children.push(p('Hiçbir modüle özel olmayan, neredeyse her yerden ihtiyaç duyulan parçalar. Tek tip Prisma client\'ı, simetrik şifreleme, ortak DDD sınıfları.'));

children.push(...folder({
  path: 'src/shared/',
  purpose: 'Modüller-arası ortak kod. Belirli bir özelliğe bağlı değil, neredeyse her yerden import edilir.',
  role: 'Tekrarı önler: Prisma client\'ı tek yerden, AES-GCM şifreleme tek sınıftan, ortak base entity\'ler tek yerden gelir.',
  contents: [
    'shared/infrastructure/ — Prisma + güvenlik araçları',
    'shared/application/, shared/domain/ — ortak base sınıflar (genişleme noktası)',
  ],
}));

children.push(...folder({
  path: 'src/shared/infrastructure/prisma/',
  purpose: 'Tüm uygulamanın kullandığı tek Prisma client instance\'ı.',
  role: 'PrismaService = NestJS-uyumlu DB bağlantı sınıfı. Her servis `constructor(private prisma: PrismaService)` ile inject eder; sql connection pool tek elden yönetilir.',
  contents: [
    'prisma.service.ts — onModuleInit\'te $connect, onModuleDestroy\'de $disconnect',
  ],
}));

children.push(...folder({
  path: 'src/shared/infrastructure/security/',
  purpose: 'Hassas veri (IMAP şifreleri, OAuth refresh token\'ları, SMTP parolaları) için simetrik şifreleme katmanı.',
  role: 'CredentialCipher = AES-256-GCM sarmalayıcı. Disk\'e veya DB\'ye yazılacak her şey önce buradan geçer; APP_CREDENTIAL_KEY env\'inden anahtarı okur.',
  contents: [
    'credential-cipher.ts — encrypt / decrypt fonksiyonları, IV + tag yönetimi',
  ],
}));

children.push(...folder({
  path: 'src/shared/application/, src/shared/domain/',
  purpose: 'Şu an kullanılmıyor ama ileride büyüyecek katmanlar için yer tutucu. Modüller-arası ortak base servisler / value-object\'ler buraya gider.',
  role: 'Genişleme noktası: yeni bir cross-cutting concern (örn. ortak event bus) çıkarsa burada toplanır.',
}));

// ═══════════ MODULES ═══════════
children.push(h1('src/modules/ — Özellik Modülleri'));
children.push(p('Her modül kendi içinde bir mini-mikroservis: kendi controller\'ı, servisi, DTO\'su, gerekirse entity\'si vardır. Tek bir module.ts dosyası ile NestJS\'e tanıtılır. Toplam 10 modül var.'));

const moduleOrder = [
  'iam', 'mailbox', 'mail-classifier', 'ai',
  'tasks', 'calendar', 'reminders', 'drafts',
  'notifications', 'integrations',
];
children.push(p('Modüller (önerilen okuma sırasıyla):', { bold: true, after: 60 }));
for (const m of moduleOrder) children.push(bullet(m));
children.push(p('', { after: 100 }));

// ─── IAM ───
children.push(h2('1) iam/ — Identity & Access Management'));
children.push(p('"Kullanıcı kim?" sorusunun cevaplandığı modül. Kayıt, giriş, JWT access/refresh token, oturum yenileme, çıkış.'));

children.push(...folder({
  path: 'modules/iam/',
  purpose: 'Kullanıcı hesabı + kimlik doğrulama. Diğer tüm modüller bu modülün ürettiği JWT\'ye güvenir.',
  role: 'Auth merkezi. JwtAccessGuard tüm korumalı endpoint\'lerde kullanılır; req.user.id buradan gelir.',
  contents: [
    'domain/ — IamUser entity, errors, email/password value object\'leri',
    'application/ — iam-auth.service (kayıt, login, refresh, logout, /me)',
    'infrastructure/persistence/ — Prisma tabanlı user repository',
    'infrastructure/security/ — JWT imzalama, bcrypt parola hash\'i',
    'presentation/http/ — iam-auth.controller + JwtAccessGuard',
  ],
}));

children.push(...folder({
  path: 'modules/iam/domain/entities/',
  purpose: 'IamUser entity — kullanıcı kimliğinin saf iş modeli.',
  role: 'Email + hashed password + createdAt. Framework\'e bağımlılığı yok; saf TypeScript class.',
}));

children.push(...folder({
  path: 'modules/iam/domain/value-objects/',
  purpose: 'Email ve Password için strongly-typed sarmalayıcılar.',
  role: 'Email format kontrolü, parola uzunluk/güç doğrulaması constructor\'da yapılır → invariant ihlali compile-time/runtime\'da yakalanır.',
}));

children.push(...folder({
  path: 'modules/iam/application/',
  purpose: 'Auth use-case\'leri.',
  role: 'iam-auth.service: register (parola hash\'le + user oluştur), login (parola karşılaştır + access+refresh üret), refresh (rotation), logout (refresh\'i invalidate). time.ts saat soyutlaması (test edilebilirlik için).',
}));

children.push(...folder({
  path: 'modules/iam/infrastructure/persistence/',
  purpose: 'IamUser\'ı Postgres\'e bağlayan Prisma adaptörü.',
  role: 'Repository pattern: domain user ↔ Prisma row dönüşümü.',
}));

children.push(...folder({
  path: 'modules/iam/infrastructure/security/',
  purpose: 'JWT imzalama + bcrypt parola hash\'i.',
  role: 'JWT_ACCESS_SECRET / JWT_REFRESH_SECRET ile token üretir/doğrular. Bcrypt round sayısı env\'den ayarlanabilir.',
}));

children.push(...folder({
  path: 'modules/iam/presentation/http/',
  purpose: 'REST endpoint\'leri ve auth guard\'ı.',
  role: 'iam-auth.controller: POST /auth/{register,login,refresh,logout}, GET /auth/me. JwtAccessGuard: Authorization header\'ı doğrular, req.user\'ı doldurur.',
}));

// ─── MAILBOX ───
children.push(h2('2) mailbox/ — Mail Hesapları & Mesajlar'));
children.push(p('Projenin en büyük modülü. IMAP/Gmail OAuth bağlantısı, mail çekme, listeleme, okuma, gönderme, klasör taşıma, kalıcı silme, ek indirme — hepsi burada.'));

children.push(...folder({
  path: 'modules/mailbox/',
  purpose: 'Mail kutusu hesapları ve içindeki mesajlarla ilgili tüm operasyonlar.',
  role: 'Kullanıcının "gerçek mail dünyası" ile köprüsü. Sync worker arka planda IMAP\'ten yeni mailleri çeker; controller\'lar UI\'a sunar.',
  contents: [
    'domain/ — MailboxAccount, MailboxMessage entity\'leri ve error\'lar',
    'application/ — accounts + messages servisleri, DTO\'lar, port arayüzleri',
    'infrastructure/providers/ — IMAP, OAuth, sync worker',
    'infrastructure/smtp/ — gönderme (nodemailer)',
    'infrastructure/outbox/ — domain event publishing',
    'infrastructure/persistence/ — Prisma repository\'leri',
    'presentation/ — 4 controller (accounts, messages, unified-messages, hub)',
    'retry-policy.ts — IMAP/SMTP geri çekilme/backoff politikası',
  ],
}));

children.push(...folder({
  path: 'modules/mailbox/domain/entities/',
  purpose: 'MailboxAccount + MailboxMessage iş modelleri.',
  role: 'Hesap statüsü (PENDING/ACTIVE/PAUSED/FAILED) durum makinesi; mesajın iş kuralları (örn. yıldız atılabilir mi).',
}));

children.push(...folder({
  path: 'modules/mailbox/domain/errors/',
  purpose: 'Domain-spesifik hata sınıfları.',
  role: 'MailboxNotFound, OwnershipViolation, CredentialDecryptFailed gibi typed exception\'lar — controller\'lar HTTP status\'a çevirir.',
}));

children.push(...folder({
  path: 'modules/mailbox/domain/value-objects/',
  purpose: 'Mail adresi, klasör tipi (INBOX/SENT/TRASH/SPAM), providerMessageId formatı gibi tip-güvenli sarmalayıcılar.',
  role: 'Stringly-typed kod yerine domain anlamı taşıyan tipler; constructor\'da format doğrulaması.',
}));

children.push(...folder({
  path: 'modules/mailbox/application/',
  purpose: 'Mailbox use-case\'leri.',
  role: 'mailbox-accounts.service: hesap CRUD, activate/pause/resume/revoke. mailbox-messages.service: listAll, list, getOne, markAsRead/Unread, toggleStar, moveToFolder, hardDelete, summarize, reclassifyAll, getThread, getAttachment, FTS path (searchAll).',
}));

children.push(...folder({
  path: 'modules/mailbox/application/dto/',
  purpose: 'HTTP request gövdelerinin tip + doğrulama tanımları.',
  role: 'ListMessagesDto (cursor/limit/folder/q), SendMessageDto (to/cc/bcc/attachments), MoveMessageDto, UpdateCategoryDto — class-validator decorator\'ları ile geçersiz girdi 400 olur.',
}));

children.push(...folder({
  path: 'modules/mailbox/application/ports/',
  purpose: 'Application katmanının infrastructure\'a bağımlı olmadan kullanabilmesi için soyut port arayüzleri.',
  role: 'Mail sağlayıcısı abstract\'ı: ileride POP3 veya Microsoft Graph eklenirse application katmanı değişmez.',
}));

children.push(...folder({
  path: 'modules/mailbox/infrastructure/providers/imap/',
  purpose: 'IMAP protokolü ile mail çekme + flag güncelleme + kalıcı silme.',
  role: 'imap.provider.ts: ImapFlow kütüphanesini sarmalar; fetchFolder (envelope + headers + body + attachments parse), setReadFlag (\\Seen), deleteMessage (\\Deleted + expunge), discoverFolders.',
}));

children.push(...folder({
  path: 'modules/mailbox/infrastructure/providers/oauth/',
  purpose: 'Gmail için OAuth 2.0 token yenileme + IMAP XOAUTH2 inşası.',
  role: 'google-token.service.ts: Google\'dan gelen access token süresi dolunca refresh token ile yenisini alır; sync ve SMTP servislerinin "bana çalışan token ver" dediği yer.',
}));

children.push(...folder({
  path: 'modules/mailbox/infrastructure/providers/sync/',
  purpose: 'Arka plan senkronizasyon worker\'ı.',
  role: 'mailbox-sync-worker.service.ts: 2sn\'de bir tick; PENDING/INCREMENTAL job\'ları işler, IMAP\'ten mailleri çeker, classifier\'a sokar, DB\'ye yazar, threadId hesaplar, attachment\'ları persist eder. Cooldown + auto-pause (3 ardışık FAILED) burada.',
}));

children.push(...folder({
  path: 'modules/mailbox/infrastructure/smtp/',
  purpose: 'Mail gönderme.',
  role: 'mailbox-smtp.service.ts: nodemailer ile Gmail XOAUTH2 veya iCloud/generic IMAP SMTP submission. Attachments base64 → Buffer dönüşümü, In-Reply-To/References zincirleme, post-send sync trigger (immediate + 5s + 15s).',
}));

children.push(...folder({
  path: 'modules/mailbox/infrastructure/outbox/',
  purpose: 'Domain event\'leri DB tablosu üzerinden güvenli yayma (Outbox Pattern).',
  role: 'outbox-worker.service.ts: yeni mail geldiğinde MESSAGE_SYNCED event\'i DB\'ye yazılır; worker bunu okur ve AiAnalysis (PENDING) yaratır. Transaction sınırını korumak için.',
}));

children.push(...folder({
  path: 'modules/mailbox/infrastructure/persistence/',
  purpose: 'MailboxAccount\'u DB\'ye bağlayan Prisma repository.',
  role: 'Domain ↔ persistence dönüşümü; status değişimlerini transaction içinde tutar.',
}));

children.push(...folder({
  path: 'modules/mailbox/infrastructure/sync/',
  purpose: 'Şu an boş — providers/sync\'in eski yeri ya da gelecek için yer tutucu.',
  role: 'Plansız boş klasör; tarihsel artık veya gelecek refactor noktası.',
}));

children.push(...folder({
  path: 'modules/mailbox/presentation/',
  purpose: 'Mailbox REST endpoint\'leri.',
  role: 'mailbox-accounts.controller: hesap CRUD. mailbox-messages.controller: per-account mesaj operasyonları + attachment download. mailbox-unified-messages.controller: tüm hesapların birleşik görünümü + reclassify-all. mailbox.controller: hub-level utility.',
}));

// ─── MAIL-CLASSIFIER ───
children.push(h2('3) mail-classifier/ — Python Sidecar HTTP İstemcisi'));
children.push(...folder({
  path: 'modules/mail-classifier/',
  purpose: 'Python ML sidecar\'ına HTTP üzerinden classify çağrısı atan ince istemci. Yalnız iki TS dosyası.',
  role: 'Sync worker yeni mail kaydederken bu servisi çağırır: { subject, body } → { category, confidence }. 2sn timeout; servis düşse null döner (graceful degrade).',
  contents: [
    'mail-classifier.module.ts — NestJS modül kaydı',
    'mail-classifier.service.ts — HTTP istemci (MAIL_CLASSIFIER_URL env)',
    'mail-classifier.service.spec.ts — unit test (timeout, error handling)',
  ],
}));

// ─── AI ───
children.push(h2('4) ai/ — LLM Analiz Pipeline\'ı'));
children.push(p('Mailden Task/CalendarEvent/Reminder çıkartan AI çekirdeği. Ollama (qwen2.5/llama3.1) tabanlı; PROPOSED → APPROVED akışında insan-onaylı.'));

children.push(...folder({
  path: 'modules/ai/',
  purpose: 'Mail içeriğini LLM\'e gönderip yapılandırılmış aksiyon önerisi çıkarmak.',
  role: 'En "akıllı" modül. Her yeni mail için bir AiAnalysis (PENDING) açılır; worker LLM\'i çalıştırır, JSON cevabı parse eder, Task/CalendarEvent/Reminder kayıtlarını PROPOSED durumda yazar. Kullanıcı UI\'dan approve/reject yapar.',
  contents: [
    'domain/ — AiAnalysis entity, Confidence value object\'i, ML hatları',
    'application/ — analyzer + worker + scheduler + matcher + 5 service',
    'infrastructure/ollama/ — OpenAI SDK uyumlu Ollama provider',
    'infrastructure/persistence/ — AiAnalysis repository',
    'presentation/ — 5 controller (analyses, proposals, stats, suggestions, compose)',
  ],
}));

children.push(...folder({
  path: 'modules/ai/domain/entities/',
  purpose: 'AiAnalysis entity — bir mailin LLM analiz "bileti".',
  role: 'Statü: PENDING → DONE / FAILED. processedAt, error, summary, üretilen action\'ların referansları.',
}));

children.push(...folder({
  path: 'modules/ai/domain/value-objects/',
  purpose: 'Confidence (0..1), AiActionStatus (PROPOSED/APPROVED/REJECTED/CANCELLED), aksiyon kind\'ları için tip-güvenli sarmalayıcılar.',
  role: 'Geçersiz değerleri compile-time veya constructor\'da yakalar.',
}));

children.push(...folder({
  path: 'modules/ai/domain/errors/',
  purpose: 'AI tarafına özel domain hatalar.',
  role: 'LlmParseFailed, AnalysisAlreadyDone gibi typed exception\'lar.',
}));

children.push(...folder({
  path: 'modules/ai/application/',
  purpose: 'AI use-case orkestrasyonu.',
  role: 'email-analyzer.service: mail → prompt → LLM call → JSON parse → DB persist (transaction\'la). ai-worker.service: 2sn tick, PENDING analizleri çeker. recurrence-detector: RRULE algılama. event-matcher: tekrarlanan davetleri eşleme. reminder-scheduler: notification cron\'u. ai-suggestions: kullanıcı bazlı global öneri.',
}));

children.push(...folder({
  path: 'modules/ai/application/dto/',
  purpose: 'AI controller\'larının HTTP DTO\'ları.',
  role: 'Compose request, reanalyze request, action edit gövdeleri.',
}));

children.push(...folder({
  path: 'modules/ai/application/ports/',
  purpose: 'AiProviderPort abstract — LLM sağlayıcısının bağımlı olduğu arayüz.',
  role: 'Sağlayıcı swap edilebilir: Ollama, OpenAI, Anthropic — application katmanı değişmeden.',
}));

children.push(...folder({
  path: 'modules/ai/application/util/',
  purpose: 'Prompt template\'leri, response sanitization, quoted text stripping gibi yardımcı saf fonksiyonlar.',
  role: 'Test edilebilirlik için servisten ayrıştırılmış mantık parçaları.',
}));

children.push(...folder({
  path: 'modules/ai/infrastructure/ollama/',
  purpose: 'AiProviderPort\'un Ollama implementasyonu.',
  role: 'ollama.provider.ts: OpenAI SDK uyumlu HTTP client ile localhost:11434/v1 endpoint\'ine konuşur; per-token confidence skoru çıkarır.',
}));

children.push(...folder({
  path: 'modules/ai/infrastructure/persistence/',
  purpose: 'AiAnalysis\'i Prisma\'ya bağlayan repository.',
  role: 'DONE/FAILED durumlarına atomik geçiş; üretilen Task/Event/Reminder satırlarını tek transaction\'da yazar.',
}));

children.push(...folder({
  path: 'modules/ai/presentation/',
  purpose: 'AI REST endpoint\'leri.',
  role: 'ai-analysis.controller: list, getOne, reanalyzeByMessage/ById/All. ai-proposals.controller: PROPOSED action\'lar için approve/reject + by-message. ai-stats.controller: günlük timeseries + toplam başarı. ai-suggestions.controller: global öneri listesi. ai-compose.controller: "AI ile yaz" → konu+gövde.',
}));

// ─── TASKS ───
children.push(h2('5) tasks/ — Görevler'));
children.push(...folder({
  path: 'modules/tasks/',
  purpose: 'Kullanıcının görev (TO-DO) listesi. AI tarafından PROPOSED olarak yaratılır; kullanıcı approve eder; manuel olarak da CRUD yapabilir.',
  role: 'Mailden çıkan "X\'i yap" çıkarımları ve manuel notlar için. Reminder modülü ile bağ kuran taslak veri kaynağı.',
  contents: [
    'application/tasks.service.ts — list/create/update/delete',
    'application/dto/ — task body/patch DTO\'ları',
    'presentation/ — REST: GET/POST /tasks, PATCH/DELETE /tasks/:id',
  ],
}));

// ─── CALENDAR ───
children.push(h2('6) calendar/ — Takvim Etkinlikleri'));
children.push(...folder({
  path: 'modules/calendar/',
  purpose: 'Toplantı / etkinlik kayıtları. AI .ics davetlerinden veya mail içeriğinden çıkarır; manuel ekleme + Google Calendar push altyapısı.',
  role: 'Mail → takvim köprüsü. RRULE recurrence destekli. CalendarEvent.externalSystem alanı sayesinde ileride Google\'a push edilebilir.',
  contents: [
    'application/calendar.service.ts — list/create/update/delete',
    'application/dto/ — event body DTO\'ları',
    'presentation/ — REST: GET/POST /calendar/events, PATCH/DELETE /calendar/events/:id',
  ],
}));

// ─── REMINDERS ───
children.push(h2('7) reminders/ — Anımsatıcılar'));
children.push(...folder({
  path: 'modules/reminders/',
  purpose: 'Belirli bir zamanda kullanıcıyı uyaracak hatırlatmalar. AI önerir veya kullanıcı manuel kurar; scheduler tetikler.',
  role: 'reminder-scheduler.service (ai/application altında) bu modülün kayıtlarını cron benzeri okur ve notification yaratır.',
  contents: [
    'application/reminders.service.ts — status (PENDING/FIRED) yönetimi',
    'application/reminders.service.spec.ts — unit testler',
    'application/dto/ — reminder body DTO\'ları',
    'presentation/ — REST: GET/POST /reminders, PATCH/DELETE /reminders/:id',
  ],
}));

// ─── DRAFTS ───
children.push(h2('8) drafts/ — Taslaklar'));
children.push(...folder({
  path: 'modules/drafts/',
  purpose: 'Yazılmaya başlanmış ama gönderilmemiş mailler. Compose ekranında autosave ile yazılır; gönderince silinir.',
  role: 'Şu an sadece DB\'de tutulur; IMAP Drafts klasörüne henüz senkronize edilmez (potansiyel iyileştirme).',
  contents: [
    'application/drafts.service.ts — list/create/update/delete (per-account)',
    'application/dto/ — draft body DTO\'ları',
    'presentation/ — REST: GET/POST /mailbox/accounts/:aid/drafts, PATCH/DELETE /:id',
  ],
}));

// ─── NOTIFICATIONS ───
children.push(h2('9) notifications/ — Bildirimler'));
children.push(...folder({
  path: 'modules/notifications/',
  purpose: 'Kullanıcının "çan ikonu"nda görünen sistem bildirimleri. AI bir aksiyon önerdi, reminder tetiklendi, vb.',
  role: 'Cross-cutting: birçok modül buraya yazar (reminder-scheduler, ai-worker), kullanıcı okur.',
  contents: [
    'application/notifications.service.ts — list/unreadCount/markRead/markAllRead',
    'application/notifications.service.spec.ts — unit testler',
    'presentation/ — REST: GET /notifications + /unread-count + POST /:id/read + /read-all',
  ],
}));

// ─── INTEGRATIONS ───
children.push(h2('10) integrations/ — Üçüncü Parti Servisler'));
children.push(...folder({
  path: 'modules/integrations/',
  purpose: 'Google Calendar gibi harici servislerle iki yönlü senkronizasyon. Mailbox\'tan ayrı tutulur çünkü mail dışı entegrasyonlar.',
  role: 'Google OAuth (mail + calendar scope birleşik), CalendarEvent → Google Calendar push worker\'ı. İleride Microsoft Graph buraya eklenebilir.',
  contents: [
    'application/google-oauth.service.ts — OAuth akışı (consent, callback, token store)',
    'application/google-account.service.ts — bağlı Google hesabı yönetimi',
    'application/google-calendar.service.ts — Calendar API client',
    'application/google-calendar-push.worker.ts — local CalendarEvent → Google push worker',
    'domain/, infrastructure/, presentation/ — DDD katmanları',
  ],
}));

// ═══════════ SON ═══════════
children.push(h1('Sonsöz'));
children.push(p('MailMind backend\'i, klasör yapısını DDD\'ye sadık tutarak (domain / application / infrastructure / presentation) her modülü test edilebilir ve değiştirilebilir parçalara böler.'));
children.push(p('Yeni bir özellik eklerken sırasıyla şu adımları izle:', { after: 60 }));
children.push(bullet('Schema değişikliği → prisma/ (şema + migration)'));
children.push(bullet('İş kuralı → ilgili modülün domain/ veya application/ katmanı'));
children.push(bullet('Harici bağlantı → infrastructure/ (DB, IMAP, SMTP, HTTP istemci)'));
children.push(bullet('Yeni HTTP endpoint → presentation/ controller + DTO'));
children.push(bullet('Cross-cutting altyapı → shared/'));
children.push(p('Bu yapı sayesinde 10 modül birbirine bulaşmadan paralel geliştirilebiliyor; AI modülü Ollama\'dan OpenAI\'a swap edildiğinde tek bir adapter değişiyor, başka kod dokunulmuyor.', { after: 200 }));

// ─── Doc ───
const doc = new Document({
  styles: {
    default: { document: { run: { font: FONT, size: 22 } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { size: 36, bold: true, font: FONT, color: NAVY },
        paragraph: { spacing: { before: 360, after: 180 }, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { size: 28, bold: true, font: FONT, color: NAVY },
        paragraph: { spacing: { before: 280, after: 140 }, outlineLevel: 1 } },
      { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { size: 24, bold: true, font: FONT, color: ACCENT },
        paragraph: { spacing: { before: 200, after: 100 }, outlineLevel: 2 } },
    ],
  },
  numbering: {
    config: [{
      reference: 'bullets',
      levels: [{
        level: 0, format: LevelFormat.BULLET, text: '•',
        alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 720, hanging: 360 } } },
      }],
    }],
  },
  sections: [{
    properties: {
      page: {
        size: { width: 11906, height: 16838 }, // A4
        margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
      },
    },
    headers: {
      default: new Header({ children: [new Paragraph({
        alignment: AlignmentType.RIGHT,
        children: [new TextRun({ text: 'MailMind · Backend Klasör Rehberi', size: 18, color: MUTED, italics: true, font: FONT })],
      })] }),
    },
    footers: {
      default: new Footer({ children: [new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({ text: 'Sayfa ', size: 18, color: MUTED, font: FONT }),
          new TextRun({ children: [PageNumber.CURRENT], size: 18, color: MUTED, font: FONT }),
          new TextRun({ text: ' / ', size: 18, color: MUTED, font: FONT }),
          new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 18, color: MUTED, font: FONT }),
        ],
      })] }),
    },
    children,
  }],
});

Packer.toBuffer(doc).then((buf) => {
  const out = path.join(__dirname, 'MailMind_Backend_Klasor_Rehberi.docx');
  fs.writeFileSync(out, buf);
  console.log('OK →', out, '(', buf.length, 'bytes )');
});
