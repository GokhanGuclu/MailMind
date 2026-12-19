/* eslint-disable */
// MailMind — kritik uzun dosyaların metod haritası.
// Çıktı: MailMind_Kod_Haritasi.docx
// Amaç: Sunum sırasında "X kodunu göster" denildiğinde, hangi dosyada
// hangi satıra gitmen gerektiğini saniyeler içinde okuyabilesin.
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun,
  HeadingLevel, AlignmentType, PageNumber, Footer,
  Table, TableRow, TableCell, WidthType, BorderStyle,
} = require('docx');

const FONT = 'Calibri';
const MONO = 'Consolas';
const NAVY = '1F3A5F';
const ACCENT = '2E75B6';
const MUTED = '595959';
const SOFT = '4A6B8A';
const GREEN = '2E7D5B';
const RED = 'C0392B';
const ROW_ALT = 'F4F8FC';

function t(text, opts = {}) {
  return new TextRun({
    text, size: opts.size ?? 22, font: opts.font ?? FONT,
    color: opts.color, bold: opts.bold, italics: opts.italics,
  });
}
function p(text, opts = {}) {
  return new Paragraph({
    spacing: { after: opts.after ?? 100, before: opts.before ?? 0 },
    alignment: opts.align,
    indent: opts.indent,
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
    children: [t(text, { size: 24, bold: true, color: NAVY })],
  });
}
function intro(text) {
  return new Paragraph({
    spacing: { after: 200, before: 40 },
    children: [t(text, { size: 22, italics: true, color: SOFT })],
  });
}
function filePath(p2) {
  return new Paragraph({
    spacing: { before: 100, after: 200 },
    children: [
      t('📂 ', { size: 22 }),
      t(p2, { size: 20, font: MONO, color: NAVY, bold: true }),
    ],
  });
}
function tip(text) {
  return new Paragraph({
    spacing: { before: 100, after: 200 },
    indent: { left: 240, right: 240 },
    children: [
      t('💡  ', { size: 22 }),
      t(text, { size: 21, italics: true, color: SOFT }),
    ],
  });
}

const noBorder = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const thinBorder = { style: BorderStyle.SINGLE, size: 4, color: 'CCDDEE' };

function methodTable(rows) {
  const tableRows = [
    // Başlık satırı
    new TableRow({
      tableHeader: true,
      children: [
        cell('Satır', { bold: true, bg: NAVY, color: 'FFFFFF', width: 12 }),
        cell('Metod', { bold: true, bg: NAVY, color: 'FFFFFF', mono: true, width: 30 }),
        cell('Ne yapıyor (savunmada söyleyeceğin cümle)', { bold: true, bg: NAVY, color: 'FFFFFF', width: 58 }),
      ],
    }),
    ...rows.map((r, i) => new TableRow({
      children: [
        cell(String(r[0]), { mono: true, color: ACCENT, bold: true, bg: i % 2 ? ROW_ALT : 'FFFFFF', width: 12 }),
        cell(r[1], { mono: true, color: NAVY, bold: true, bg: i % 2 ? ROW_ALT : 'FFFFFF', width: 30 }),
        cell(r[2], { bg: i % 2 ? ROW_ALT : 'FFFFFF', width: 58 }),
      ],
    })),
  ];
  return new Table({
    rows: tableRows,
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: thinBorder, bottom: thinBorder, left: thinBorder, right: thinBorder,
      insideHorizontal: thinBorder, insideVertical: thinBorder,
    },
  });
}
function cell(text, opts = {}) {
  return new TableCell({
    width: { size: opts.width ?? 33, type: WidthType.PERCENTAGE },
    shading: opts.bg ? { fill: opts.bg } : undefined,
    children: [new Paragraph({
      spacing: { before: 40, after: 40 },
      children: [t(text, {
        size: opts.size ?? 19,
        font: opts.mono ? MONO : FONT,
        bold: opts.bold,
        color: opts.color,
      })],
    })],
  });
}

// ─── İçerik ───────────────────────────────────────────────────────────────
const FILES = [
  {
    title: '1. mailbox-messages.service.ts',
    file: 'src/modules/mailbox/application/mailbox-messages.service.ts',
    role: 'Mail listeleme, arama, klasör/kategori değiştirme, özetleme, yeniden sınıflandırma.',
    tldr: 'Hoca "kategori değişince ne oluyor", "mail listesi", "spam taşıma" sorarsa burası.',
    rows: [
      ['31', 'list()', 'Tek hesaba ait mailleri cursor pagination ile getirir; folder filtresi uygular.'],
      ['98', 'listAll()', 'Tüm hesapları birleştirip "Tüm Gelen Kutusu" listesi döner; FTS varsa searchAll\'a yönlendirir.'],
      ['249', 'listAllStarred()', 'Yıldızlı maillerin tüm hesaplar üzerinden birleşik listesi.'],
      ['306', 'getOne()', 'Tek mailin tüm detayını (body, ekler, headers) getirir.'],
      ['338', 'getOneByIdForUser()', 'Ownership doğrulayıp mail detayını döner — inline CID image resolve dahil.'],
      ['446', 'getThread()', 'Bir mailin bağlı olduğu konuşma şeridinin (thread) diğer mailleri.'],
      ['551', 'markAsRead() / markAsUnread()', 'IsRead bayrağını güncelleyip IMAP\'e seen flag\'i yazar.'],
      ['595', 'unreadCount()', 'Okunmamış mail sayısı — sidebar rozetini besler.'],
      ['608', 'toggleStar()', 'Yıldız aç/kapa.'],
      ['634', 'updateCategory()', 'Manuel kategori değişimi. Spam seçilirse folder=SPAM yapıp PENDING AiAnalysis siliyor ve PROPOSED önerileri CANCELLED\'a çekiyor.'],
      ['716', 'hardDelete()', 'Kalıcı silme — yalnız TRASH klasöründekiler için kabul edilir; IMAP + DB\'den siler.'],
      ['761', 'moveToFolder()', 'INBOX/SENT/TRASH/SPAM arası taşıma.'],
      ['790', 'listStarred()', 'Tek hesabın yıldızlı maillerini cursor ile listeler.'],
      ['840', 'summarize()', 'Manuel "Özetle" akışı. Mevcut analiz varsa PENDING\'e resetler (unique violation\'ı önler), analyzer.process\'i skipFolderFilter:true ile çağırır.'],
      ['877', 'reclassifyAllForUser()', 'Tüm mailleri yeniden sınıflandırır; force=false ise manuel düzeltmeleri (confidence=1) atlar.'],
    ],
  },

  {
    title: '2. email-analyzer.service.ts',
    file: 'src/modules/ai/application/email-analyzer.service.ts',
    role: 'AI pipeline\'ın kalbi: mail → LLM → AnalysisResult → Task/CalendarEvent/Reminder persist.',
    tldr: 'Hoca "AI nasıl çalışıyor?" diye sorarsa direkt buraya gel.',
    rows: [
      ['42', 'process(analysisId, opts)', 'Bir analizi PROCESSING\'e claim eder; klasör filtresinden geçirir; LLM çağırıp ICS merge yapıp persist eder. opts.skipFolderFilter manuel summarize için.'],
      ['81', 'folder switch', 'INBOX→incoming, SENT→outgoing; diğer klasörler markSkipped olur (opts.skipFolderFilter ile bypass edilebilir).'],
      ['158', 'persist() çağrısı', 'Tüm AI çıktısını DB\'ye yazan transaction\'a girer.'],
      ['211', 'recoverStuck()', 'PROCESSING\'de 5 dk\'dan fazla takılı analizleri PENDING\'e döndürür — at-least-once delivery için.'],
      ['255', 'handleFailure()', 'Bir analiz hata aldığında attempt sayacını artırır, MAX_ATTEMPTS\'ı geçerse FAILED\'a çeker; aksi halde exponential backoff ile yeniden zamanlar.'],
      ['~320', 'persist() (private)', 'Past-action filter, future-only persist; PROPOSED Task/CalendarEvent/Reminder kayıtlarını üretir.'],
      ['~500', 'applyUpdates()', 'AI\'nın CANCEL/RESCHEDULE update\'lerini mevcut event\'lere eşleyip uygular; confidence < eşik ise reddeder.'],
      ['608', 'safeRrule()', 'LLM\'in döndürdüğü RRULE\'i validate eder; geçersizse null.'],
      ['618', 'markSkipped()', 'AiAnalysis\'i DONE + summary=null + processedAt damgalar.'],
      ['638', 'reanalyzeByAnalysisId()', 'Bir maili sıfırdan yeniden analiz et — eski PROPOSED öneriler silinir, PENDING/ACTIVE/CONFIRMED olanlar korunur.'],
    ],
  },

  {
    title: '3. ollama.provider.ts',
    file: 'src/modules/ai/infrastructure/ollama/ollama.provider.ts',
    role: 'Lokal LLM (qwen2.5) HTTP istemcisi: prompt kurma + Zod ile JSON parse + güvenli alan dönüşümleri.',
    tldr: 'Hoca "LLM\'i nasıl çağırıyorsun?" / "prompt\'ta ne var?" derse burası.',
    rows: [
      ['~1-80', 'Sistem prompt sabitleri', 'Üstte SYSTEM_PROMPT, JSON şema açıklaması, gün ipuçları (dayMap) sabit metinleri.'],
      ['522', 'constructor()', 'Ollama URL ve model adı env\'den okunur.'],
      ['535', 'analyzeEmail(content)', 'Asıl giriş: prompt kurar, /api/chat\'e POST atar, response\'u parseResponse\'a verir.'],
      ['563', 'response error path', '!res.ok ise AiProviderError fırlatır — yukarıda handleFailure yakalar.'],
      ['586', 'buildUserMessage()', 'Mailin metnini + categoryConfidence ipucunu + prior messages\'ı prompt\'a formatlar.'],
      ['603', 'category hint', 'Sınıflandırıcı yüksek güvenle (≥0.6) bir kategori demişse LLM\'e ipucu olarak verilir.'],
      ['618', 'prior messages block', 'Aynı thread\'in önceki mailleri bağlam için ekleniyor.'],
      ['652', 'day hints', '"Yarın", "gelecek hafta" gibi göreli ifadeler için bugüne karşılık tarih sözlüğü.'],
      ['664', 'parseResponse(raw)', 'LLM ham çıktısını JSON\'a çevirir, Zod ile AnalysisResult şemasına validate eder.'],
      ['693', 'parseUpdates()', 'updates[] alanını AnalysisUpdateResult\'lara dönüştürür (CANCEL/RESCHEDULE).'],
      ['719', 'parseTasks() / 733 parseEvents() / 761 parseReminders()', 'AI çıktısındaki listeleri tip güvenli VO\'lara çevirir.'],
      ['779', 'safeConfidence() / 787 parsePriority()', 'Bozuk / eksik alanları default\'a düşüren güvenli dönüştürücüler.'],
      ['792', 'safeDate() / 798 safeRruleString()', 'Tarihi ve RRULE\'i validate eden helper\'lar.'],
    ],
  },

  {
    title: '4. mailbox-sync-worker.service.ts',
    file: 'src/modules/mailbox/infrastructure/providers/sync/mailbox-sync-worker.service.ts',
    role: 'IMAP\'ten yeni mailleri çekip DB\'ye yazan ve outbox event üreten arka plan worker\'ı.',
    tldr: 'Hoca "mail nasıl geliyor?" / "sync döngüsü?" derse burası.',
    rows: [
      ['33', 'onModuleInit()', 'Worker\'ı 1 saniye interval\'le başlatır; WORKERS_ENABLED=false ise hiç başlamaz.'],
      ['56', 'recoverOrphanedRunningOnBoot()', 'Boot anında RUNNING\'de takılı job\'ları PENDING\'e döndürür (önceki crash\'ten kalmış).'],
      ['75', 'enqueueForMailbox()', 'Initial sync için PENDING job açar — yeni hesap aktive edilince çağrılır.'],
      ['94', 'enqueueIncrementalForMailbox()', 'Anlık incremental sync isteği — manuel "yenile" için.'],
      ['121', 'processOnce()', 'Tick döngüsünün ana metodu: PENDING job claim et, çalıştır, hata yönetimi yap.'],
      ['191', 'attempt limit kontrolü', 'MAX_ATTEMPTS aşılırsa FAILED\'a çek, aksi halde retry zamanı belirle.'],
      ['235', 'maybeAutoPauseMailbox()', 'Bir hesap çok kere üst üste fail olursa PAUSED\'a alır — log spam etmesin.'],
      ['270', 'recoverStaleRunningJobs()', 'RUNNING\'de uzun süre takılı kalan job\'ları PENDING\'e geri çeker.'],
      ['~290', 'fetchAndPersistFolders()', 'Klasör listesini gezip her birinden yeni mesajları çeker.'],
      ['347', 'mesaj döngüsü', 'Her mail için: var mı kontrol → threadId hesapla → sınıflandır → folder route (Spam→SPAM) → tx persist.'],
      ['~430', 'Spam yönlendirme', 'classification.category === "Spam" ise folder\'ı INBOX yerine SPAM olarak yazar.'],
      ['458', 'threadId backfill', 'Yetim cevaplar bu mailin Message-ID\'sini threadId tutuyorsa onları aynı thread\'e bağla.'],
      ['483', 'ek (attachment) yazımı', 'mailboxAttachment.createMany ile bytea olarak ekleri DB\'ye yazar.'],
      ['540', 'scheduleOverdueIncrementals()', 'Düzenli aralıklarla ACTIVE hesaplara incremental sync job\'u açar.'],
      ['604', 'parseCursor()', 'Job cursor string\'ini parse eder (UIDVALIDITY + son UID).'],
    ],
  },

  {
    title: '5. imap.provider.ts',
    file: 'src/modules/mailbox/infrastructure/providers/imap/imap.provider.ts',
    role: 'IMAPFlow library wrapper\'ı — bağlantı, klasör keşfi, mail çekme, parse, ek extraction.',
    tldr: 'Hoca "IMAP\'e nasıl bağlanıyorsun?" / "MIME parse?" derse burası.',
    rows: [
      ['36', 'discoverFolders()', 'IMAP\'e bağlanıp tüm klasörleri listeler; INBOX/SENT/TRASH/SPAM eşlemesi yapar.'],
      ['~80', 'fetchFolder()', 'Bir folder\'dan UID aralığını çekip her mesajı parse eder.'],
      ['122', 'msg.source parse', 'mailparser ile MIME\'i çözer — from/to/cc/subject/body text+html/attachments çıkar.'],
      ['144', 'ICS extraction', 'Eklerden .ics dosyalarını ayrı topla — AI tarafı bunlardan VEVENT çıkaracak.'],
      ['161', 'attachment cap', 'Per-file (10MB) ve per-message (25MB) sınırlarını uygular — büyük ekler kuyruğu şişirmesin.'],
      ['220', 'In-Reply-To / References', 'Reply zinciri header\'larını mesaja iliştir — threadId hesabı için sync worker kullanacak.'],
      ['279', 'sendFlag() / 329 deleteMessage()', 'Server-side flag (Seen, Deleted) yazma — okundu/silindi state\'i için.'],
      ['364', 'createClient()', 'ImapFlow client kurulumu — host, port, TLS, timeout ayarları.'],
      ['419', 'resolveImapConfig()', 'Provider tipine göre (Gmail XOAUTH2 / iCloud / generic) doğru config\'i seçer.'],
      ['427', 'GMAIL path', 'Google access token süresi dolmuşsa refresh et, XOAUTH2 SASL ile bağlan.'],
      ['449', 'mapFolders()', 'IMAP folder flag\'lerinden (\\Inbox, \\Junk, \\Sent...) FolderType eşlemesi yapar.'],
      ['479', 'makeSnippet()', 'Body text\'ten ilk N karakteri liste için snippet olarak çıkarır.'],
      ['493', 'loadImapCredentials()', 'DB\'den şifreli credential\'ı çekip CredentialCipher ile çözer.'],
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
      spacing: { before: 2200, after: 200 },
      children: [t('MailMind', { size: 56, bold: true, color: NAVY })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 120 },
      children: [t('Kod Haritası', { size: 36, bold: true, color: ACCENT })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 1600 },
      children: [t('5 kritik dosya · metod-satır-amaç tablosu · panik anı kurtarıcı', { size: 22, italics: true, color: SOFT })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [t('Gökhan Güçlü · 2026', { size: 22, color: MUTED })],
    }),
  );

  // Panik kuralları
  children.push(
    new Paragraph({ pageBreakBefore: true, children: [t('')] }),
    h1('Panik Anı — 3 Kural'),
    intro('Soru gelince düşüneceğin sıra. Bunu kafanda tut; satır numarası ezberleme — bu sayfaya bak.'),
  );

  const panicRules = [
    ['1️⃣  Dosya adı yeter', 'İlk cümlen "Bu kod `şu_dosya.ts` içinde, `şu_metod` metodunda" olsun. Aç bile değil — söyleyince çoğu hoca tatmin olur ve devam eder. Açmak istersen 2 saniyede aç.'],
    ['2️⃣  IDE Ctrl+P ile dosya, Ctrl+G ile satır', 'Bu tabloda satır numarası var. VS Code\'da Ctrl+G basıp yazıyorsun. 3 saniyede yerinde. Scroll etme.'],
    ['3️⃣  Bilmiyorsan katmanı söyle', '"Bu mantık application katmanında olmalı, infrastructure değil. Şu an net hatırlamıyorum ama mimari olarak şu servise düşer." Yön ver, bilmiyorum deme.'],
  ];

  panicRules.forEach(([title, body]) => {
    children.push(new Paragraph({
      spacing: { before: 180, after: 60 },
      children: [t(title, { size: 24, bold: true, color: NAVY })],
    }));
    children.push(new Paragraph({
      spacing: { after: 120 },
      indent: { left: 360 },
      children: [t(body, { size: 21 })],
    }));
  });

  children.push(tip(
    'Bu PDF/docx\'i sunum sırasında telefon veya ikinci ekranda açık tut. Bir soru gelince göz ucuyla dosya adını bul, sözlü cevap ver, sonra istersen IDE\'de aç.'
  ));

  // Hızlı soru-dosya eşleştirme cetveli
  children.push(
    new Paragraph({ pageBreakBefore: true, children: [t('')] }),
    h1('Hızlı Soru → Dosya Eşleştirmesi'),
    intro('İlk geçişinde göz ucu cetveli. Soru kalıbı solda, hangi dosyaya bakacağın sağda.'),
  );

  const qmap = [
    ['Login / register akışı', 'iam/application/iam-auth.service.ts'],
    ['JWT üretimi', 'iam/infrastructure/security/jwt-issuer.service.ts'],
    ['Parola hash', 'iam/infrastructure/security/password-hasher.argon2.ts'],
    ['Korumalı endpoint', 'iam/presentation/http/jwt-access.guard.ts'],
    ['Mail kategori değiştirme / Spam akışı', 'mailbox/application/mailbox-messages.service.ts → updateCategory'],
    ['Mail listesi / arama', 'mailbox/application/mailbox-messages.service.ts → list / listAll'],
    ['Mail özetleme (manuel)', 'mailbox/application/mailbox-messages.service.ts → summarize'],
    ['IMAP\'ten mail çekme', 'mailbox/infrastructure/providers/imap/imap.provider.ts'],
    ['Mail sync worker döngüsü', 'mailbox/infrastructure/providers/sync/mailbox-sync-worker.service.ts → processOnce'],
    ['Outbox pattern', 'mailbox/infrastructure/outbox/outbox-worker.service.ts'],
    ['Şifreleme (AES-GCM)', 'shared/infrastructure/security/credential-cipher.ts'],
    ['Sınıflandırıcı çağrısı', 'mail-classifier/mail-classifier.service.ts'],
    ['Sınıflandırıcı modeli (Python)', 'ml/server.py'],
    ['AI worker tick', 'ai/application/ai-worker.service.ts'],
    ['Mail → LLM → öneri pipeline', 'ai/application/email-analyzer.service.ts → process'],
    ['LLM HTTP çağrısı + prompt', 'ai/infrastructure/ollama/ollama.provider.ts → analyzeEmail'],
    ['LLM çıktısı doğrulama', 'ai/domain/value-objects/analysis-result.vo.ts'],
    ['RRULE çıkarımı', 'ai/application/recurrence-detector.service.ts'],
    ['ICS parse', 'ai/application/util/parse-ics.ts'],
    ['Quoted text temizliği', 'ai/application/util/strip-quoted.ts'],
    ['Reminder ne zaman fire eder', 'ai/application/reminder-scheduler.service.ts'],
    ['Google Calendar push', 'integrations/application/google-calendar-push.worker.ts'],
    ['Veri modeli', 'prisma/schema.prisma'],
    ['Migration tarihçesi', 'prisma/migrations/'],
  ];

  const qmapRows = [
    new TableRow({
      tableHeader: true,
      children: [
        cell('Soru', { bold: true, bg: NAVY, color: 'FFFFFF', width: 40 }),
        cell('Dosya', { bold: true, bg: NAVY, color: 'FFFFFF', width: 60 }),
      ],
    }),
    ...qmap.map((r, i) => new TableRow({
      children: [
        cell(r[0], { bg: i % 2 ? ROW_ALT : 'FFFFFF', width: 40 }),
        cell(r[1], { mono: true, color: NAVY, bg: i % 2 ? ROW_ALT : 'FFFFFF', width: 60 }),
      ],
    })),
  ];
  children.push(new Table({
    rows: qmapRows,
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: thinBorder, bottom: thinBorder, left: thinBorder, right: thinBorder,
      insideHorizontal: thinBorder, insideVertical: thinBorder,
    },
  }));

  // 5 kritik dosya
  FILES.forEach((f) => {
    children.push(new Paragraph({ pageBreakBefore: true, children: [t('')] }));
    children.push(h1(f.title));
    children.push(filePath(f.file));
    children.push(intro(f.role));
    children.push(new Paragraph({
      spacing: { before: 80, after: 200 },
      children: [
        t('🎯 ', { size: 22 }),
        t(f.tldr, { size: 21, bold: true, color: GREEN }),
      ],
    }));
    children.push(methodTable(f.rows));
  });

  // Çalışma yöntemi
  children.push(
    new Paragraph({ pageBreakBefore: true, children: [t('')] }),
    h1('Bu Akşam Bu Dosyalarla Ne Yap?'),
    intro('Saat ayırmaya değer kısa pratik bir prova.'),
  );

  const studyPlan = [
    ['1. Her dosyayı 5 dakika tara (toplam 25 dk)',
     'Sırayla 5 dosyayı VS Code\'da aç. Sadece Ctrl+G ile yukarıdaki satırlara git, etrafa bir göz at. İçeri girip okuma — sadece "burada bu var" diye tanı.'],
    ['2. Her dosya için 1 sözlü prova (toplam 15 dk)',
     'Kendi kendine: "Eğer hoca X sorarsa şuraya gideceğim, şu cümleyi söyleyeceğim." Tabloda her satır bunun için. 3 dakikada her dosyayı bitirebilirsin.'],
    ['3. 3 zor soru senaryosu (15 dk)',
     'Aşağıdaki 3 zor soru üzerinden zihinsel prova yap:'],
  ];
  studyPlan.forEach(([title, body]) => {
    children.push(new Paragraph({
      spacing: { before: 160, after: 60 },
      children: [t(title, { size: 22, bold: true, color: NAVY })],
    }));
    children.push(new Paragraph({
      spacing: { after: 100 },
      indent: { left: 360 },
      children: [t(body, { size: 21 })],
    }));
  });

  const hardQs = [
    ['"Bir mail Spam olarak işaretlenince tam olarak hangi kod çalışıyor?"',
     '→ mailbox-messages.service.ts → updateCategory (satır 634). Transaction içinde folder=SPAM, PENDING AiAnalysis silinir, PROPOSED Task/CalendarEvent/Reminder CANCELLED yapılır.'],
    ['"LLM çıktısı bozuksa ne oluyor?"',
     '→ ollama.provider.ts → parseResponse (satır 664) Zod ile validate eder, exception fırlatır. email-analyzer.service.ts → handleFailure (satır 255) attempt artırır, exponential backoff ile retry zamanlar.'],
    ['"Worker crash olursa veri kaybı olur mu?"',
     '→ Hayır. recoverStuck (email-analyzer 211) ve recoverStaleRunningJobs (sync-worker 270) PROCESSING\'de takılı işleri PENDING\'e döndürür. At-least-once delivery + idempotent claim.'],
  ];
  hardQs.forEach(([q, a]) => {
    children.push(new Paragraph({
      spacing: { before: 140, after: 60 },
      indent: { left: 360 },
      children: [
        t('S: ', { size: 22, bold: true, color: RED }),
        t(q, { size: 21, bold: true, color: NAVY }),
      ],
    }));
    children.push(new Paragraph({
      spacing: { after: 100 },
      indent: { left: 600 },
      children: [
        t('C: ', { size: 22, bold: true, color: GREEN }),
        t(a, { size: 21 }),
      ],
    }));
  });

  children.push(tip(
    'Bu üç senaryoyu kafanda canlandırırsan, gerçek sorularda %70 ihtimal benzerini görürsün. Spesifik satır değil, AKIŞ ezberlenir.'
  ));

  const doc = new Document({
    creator: 'MailMind',
    title: 'MailMind — Kod Haritası',
    description: 'Kritik uzun dosyaların metod-satır-amaç tablosu; sunum panik anı için.',
    styles: { default: { document: { run: { font: FONT, size: 22 } } } },
    sections: [{
      properties: {},
      footers: {
        default: new Footer({
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              t('MailMind · Kod Haritası · Sayfa ', { size: 18, color: MUTED }),
              new TextRun({ children: [PageNumber.CURRENT], size: 18, color: MUTED, font: FONT }),
              t(' / ', { size: 18, color: MUTED }),
              new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 18, color: MUTED, font: FONT }),
            ],
          })],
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
  const out = path.join(__dirname, 'MailMind_Kod_Haritasi.docx');
  fs.writeFileSync(out, buf);
  console.log('✓ Yazıldı:', out, `(${(buf.length / 1024).toFixed(1)} KB)`);
}

main().catch((e) => { console.error('Hata:', e); process.exit(1); });
