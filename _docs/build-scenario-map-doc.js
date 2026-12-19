/* eslint-disable */
// MailMind — "X nerede yapılıyor?" senaryo haritası.
// Çıktı: MailMind_Senaryo_Haritasi.docx
// Hoca somut soru sorduğunda (kullanıcı nerde oluşur, şifre nasıl hash'lenir,
// AI nerede çalışır...) tek bakışta dosya+metod+satır.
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
    spacing: { before: 280, after: 140 },
    children: [t(text, { size: 26, bold: true, color: NAVY })],
  });
}
function intro(text) {
  return new Paragraph({
    spacing: { after: 200, before: 40 },
    children: [t(text, { size: 22, italics: true, color: SOFT })],
  });
}
function tip(text) {
  return new Paragraph({
    spacing: { before: 80, after: 200 },
    indent: { left: 240, right: 240 },
    children: [
      t('💡  ', { size: 22 }),
      t(text, { size: 21, italics: true, color: SOFT }),
    ],
  });
}

const thinBorder = { style: BorderStyle.SINGLE, size: 4, color: 'CCDDEE' };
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

// Senaryo girişi: soru başlık + dosya:metod:satır + kısa açıklama + savunma cümlesi
function scenario(s) {
  const out = [];
  out.push(new Paragraph({
    spacing: { before: 220, after: 50 },
    children: [
      t('▸ ', { size: 24, bold: true, color: ACCENT }),
      t(s.q, { size: 23, bold: true, color: NAVY }),
    ],
  }));
  // Dosya satırı
  out.push(new Paragraph({
    spacing: { after: 50 },
    indent: { left: 240 },
    children: [
      t('📂 ', { size: 20 }),
      t(s.file, { size: 19, font: MONO, color: NAVY, bold: true }),
    ],
  }));
  // Metod / satır
  if (s.method) {
    out.push(new Paragraph({
      spacing: { after: 80 },
      indent: { left: 240 },
      children: [
        t('🎯 ', { size: 20 }),
        t(s.method, { size: 20, font: MONO, color: ACCENT, bold: true }),
        s.line ? t(`  ·  satır ${s.line}`, { size: 19, color: MUTED }) : null,
      ].filter(Boolean),
    }));
  }
  // Açıklama
  if (s.desc) {
    out.push(new Paragraph({
      spacing: { after: 80 },
      indent: { left: 240 },
      children: [t(s.desc, { size: 21 })],
    }));
  }
  // Savunma cümlesi
  if (s.say) {
    out.push(new Paragraph({
      spacing: { after: 100 },
      indent: { left: 240 },
      children: [
        t('💬 Söyleyeceğin: ', { size: 20, bold: true, color: GREEN }),
        t('"' + s.say + '"', { size: 20, italics: true, color: SOFT }),
      ],
    }));
  }
  return out;
}

// ─── SENARYOLAR (kategoriye göre gruplu) ────────────────────────────────
const GROUPS = [
  {
    title: 'A. Kimlik / Kullanıcı / Şifre',
    intro: 'Hoca "kullanıcı nasıl oluşturuluyor, şifre nasıl saklanıyor, login nasıl?" gibi sorarsa.',
    items: [
      {
        q: 'Kullanıcı nerede oluşturuluyor (register)?',
        file: 'iam/application/iam-auth.service.ts',
        method: 'async register(email, password)',
        line: 32,
        desc: 'Email\'i normalize eder, parolayı Argon2 ile hash\'ler, IamUser kaydını açar, oturum üretip access+refresh token döner.',
        say: 'Register iam-auth.service.ts\'in 32. satırında. Parolayı hash\'leyip kullanıcıyı yarattıktan sonra direkt oturum açıp token döndürüyorum.',
      },
      {
        q: 'Şifre nasıl hash\'leniyor?',
        file: 'iam/infrastructure/security/password-hasher.argon2.ts',
        method: 'hash(raw)',
        line: 6,
        desc: 'argon2.hash() çağrısı. Argon2id varsayılan parametrelerle — memory-hard, GPU/ASIC saldırılarına dirençli.',
        say: 'Argon2id kullanıyorum, OWASP 2024 önerisi. password-hasher.argon2.ts\'in 6. satırında tek satırda hash, 10. satırda verify.',
      },
      {
        q: 'Login nasıl çalışıyor?',
        file: 'iam/application/iam-auth.service.ts',
        method: 'async login(email, password)',
        line: 55,
        desc: 'User\'ı bulur, hash\'i argon2.verify ile karşılaştırır, başarılıysa yeni session açıp token çifti döner.',
        say: 'Login 55. satırda; verify başarısızsa InvalidCredentials atıyor — timing attack için sabit zaman karşılaştırma argon2 içinde.',
      },
      {
        q: 'Refresh token nasıl yenileniyor (rotation)?',
        file: 'iam/application/iam-auth.service.ts',
        method: 'async refresh(refreshToken)',
        line: 74,
        desc: 'JWT verify → DB\'deki session\'ı bul → eskisini revoke et → yenisini üret. Aynı refresh ikinci kez gelirse "muhtemelen çalındı" diye tüm session iptal olur.',
        say: 'Refresh rotation 74. satırda. Eski token tekrar kullanılırsa stolen-token detection devreye giriyor.',
      },
      {
        q: 'JWT (access token) nasıl üretiliyor?',
        file: 'iam/infrastructure/security/jwt-issuer.service.ts',
        method: 'jwt.sign(payload, accessSecret, { expiresIn })',
        line: 26,
        desc: 'jsonwebtoken kütüphanesi HS256 ile imzalar. Access kısa ömürlü (15dk), refresh uzun (7g) — ayrı secret\'larla.',
        say: 'JWT üretimi 26. satırda; access için kısa TTL, refresh için uzun TTL ve ayrı secret kullanıyorum.',
      },
      {
        q: 'JWT doğrulama (korumalı endpoint) nerede?',
        file: 'iam/presentation/http/jwt-access.guard.ts',
        method: 'canActivate(context)',
        line: null,
        desc: 'Her korumalı route\'tan önce çalışır; Authorization header\'dan Bearer token\'ı alır, verify eder, geçersizse 401 atar.',
        say: 'Korumalı endpoint\'lerde JwtAccessGuard her isteği keser; geçerli token yoksa 401.',
      },
      {
        q: 'IMAP/SMTP şifreleri nasıl şifrelenip DB\'ye yazılıyor?',
        file: 'shared/infrastructure/security/credential-cipher.ts',
        method: 'encrypt(plaintext)',
        line: 20,
        desc: 'AES-256-GCM ile şifreler; rastgele IV + auth tag üretir, base64\'e çevirip tek string olarak döner. Anahtar env\'den.',
        say: 'AES-256-GCM kullanıyorum, hem encryption hem integrity (auth tag). DB sızsa bile parolalar kullanılamaz.',
      },
    ],
  },

  {
    title: 'B. Mail / Senkronizasyon / IMAP',
    intro: 'Hoca "mail nasıl geliyor, nasıl okuyup yazıyorsun?" diye sorarsa.',
    items: [
      {
        q: 'Yeni mail nasıl çekiliyor (sync döngüsü)?',
        file: 'mailbox/infrastructure/providers/sync/mailbox-sync-worker.service.ts',
        method: 'processOnce()',
        line: 121,
        desc: 'Her saniye uyanır, PENDING job\'u atomic claim eder, IMAP\'ten mail çeker, sınıflandırır, DB\'ye yazar.',
        say: 'Sync worker processOnce\'da, satır 121. Atomic claim sayesinde iki worker aynı job\'u kapamaz.',
      },
      {
        q: 'IMAP\'e nasıl bağlanılıyor?',
        file: 'mailbox/infrastructure/providers/imap/imap.provider.ts',
        method: 'createClient(config)',
        line: 364,
        desc: 'ImapFlow library\'si kurulur — host/port/TLS/timeout. Gmail için XOAUTH2, diğerleri parolayla.',
        say: 'ImapFlow client 364. satırda kuruluyor; Gmail XOAUTH2 path\'i 427\'de access token refresh ile.',
      },
      {
        q: 'Klasör keşfi (INBOX/SENT/SPAM/TRASH) nerede?',
        file: 'mailbox/infrastructure/providers/imap/imap.provider.ts',
        method: 'discoverFolders(mailboxAccountId)',
        line: 36,
        desc: 'IMAP server\'dan klasör listesini alır, flag\'lerinden (\\Inbox, \\Junk, \\Sent) FolderType eşler.',
        say: 'Klasör keşfi 36. satırda; mapFolders 449\'da flag\'leri okuyup INBOX/SPAM/SENT/TRASH\'a haritalıyor.',
      },
      {
        q: 'MIME (body + ekler) nasıl parse ediliyor?',
        file: 'mailbox/infrastructure/providers/imap/imap.provider.ts',
        method: 'mailparser ile msg.source parse',
        line: 122,
        desc: 'mailparser kütüphanesi MIME multipart\'ı çözer; text/html, ekler, ICS dosyaları ayrılır.',
        say: 'MIME 122\'de mailparser ile parse ediliyor; ICS ekleri 144\'de ayrı toplanıyor — AI tarafı bunlardan VEVENT çıkaracak.',
      },
      {
        q: 'Konuşma zinciri (threadId) nasıl hesaplanıyor?',
        file: 'mailbox/infrastructure/providers/sync/mailbox-sync-worker.service.ts',
        method: 'In-Reply-To / References parse',
        line: 385,
        desc: 'Header\'lardan parent Message-ID\'leri çıkarır, DB\'de aynı thread\'li mesajı bulur, threadId\'sini taşır. Yetim cevaplar 458\'de backfill.',
        say: 'ThreadId Message-ID\'ler üzerinden, sunucudaki klasör adına bağımlı değilim. Backfill 458\'de yetim çocukları parent\'ına bağlıyor.',
      },
      {
        q: 'Mail nasıl gönderiliyor (SMTP)?',
        file: 'mailbox/infrastructure/smtp/mailbox-smtp.service.ts',
        method: 'send(userId, accountId, dto)',
        line: 27,
        desc: 'Nodemailer ile SMTP üzerinden gönderir. OAuth varsa XOAUTH2, parola varsa AES-GCM\'den çözüp kullanır.',
        say: 'SMTP send 27. satırda; OAuth path\'i XOAUTH2 ile Google\'a parolasız bağlanıyor.',
      },
      {
        q: 'Mail listesi (pagination + arama) nasıl çalışıyor?',
        file: 'mailbox/application/mailbox-messages.service.ts',
        method: 'list() / listAll()',
        line: 31,
        desc: 'Cursor pagination (date keyset). FTS sorgusu varsa listAll → searchAll\'a yönlendirir; PostgreSQL tsvector kullanır.',
        say: 'Liste cursor-based, offset değil — sayfa 100\'de bile sorgu süresi sabit. FTS için tsvector index var.',
      },
      {
        q: 'Mail klasör değiştirme (örn. Spam\'e atma)?',
        file: 'mailbox/application/mailbox-messages.service.ts',
        method: 'moveToFolder() / updateCategory()',
        line: 761,
        desc: 'moveToFolder basit folder update; updateCategory (634) Spam seçilirse transaction\'da folder=SPAM yapıp PENDING analizi siler, PROPOSED öneriler CANCELLED.',
        say: 'Move 761\'de, ama Spam akışının asıl sihri 634\'teki updateCategory\'de — folder + analiz + öneri üçü tek tx\'te güncelleniyor.',
      },
      {
        q: 'Kalıcı silme (hard delete) nerede?',
        file: 'mailbox/application/mailbox-messages.service.ts',
        method: 'hardDelete()',
        line: 716,
        desc: 'Sadece TRASH klasöründekiler için kabul. Önce IMAP\'ten siler (best effort), sonra DB\'den siler — cascade ile ekler ve analiz de düşer.',
        say: 'Kalıcı silme 716\'da; defansif: TRASH dışı mesaja izin yok ki kullanıcı yanlışlıkla inbox\'ı silmesin.',
      },
      {
        q: 'Mail hesabı ekleme / aktivasyon?',
        file: 'mailbox/application/mailbox-accounts.service.ts',
        method: 'create() / activate()',
        line: 259,
        desc: 'create kayıt açar (INACTIVE), activate IMAP credential\'ı şifreleyip kaydeder, durum ACTIVE olur, initial sync job\'u açılır.',
        say: 'Hesap önce INACTIVE; activate (47) credential\'ı AES-GCM\'le şifreleyip ACTIVE\'e çekiyor ve sync job açıyor.',
      },
    ],
  },

  {
    title: 'C. Sınıflandırma (BERTurk)',
    intro: 'Hoca "sınıflandırma nerede yapılıyor, model nerede?" diye sorarsa.',
    items: [
      {
        q: 'Sınıflandırıcı çağrısı (NestJS tarafı) nerede?',
        file: 'mail-classifier/mail-classifier.service.ts',
        method: 'async classify({ subject, body, from })',
        line: 39,
        desc: 'FastAPI /classify endpoint\'ine POST atar (2sn timeout). Body 8KB\'a kırpılır. Fail-soft: hata olursa null döner.',
        say: 'Sınıflandırma sidecar pattern\'le ayrı çalışıyor; Nest tarafında 39\'da HTTP istemci, fail-soft ile pipeline\'ı bozmuyor.',
      },
      {
        q: 'Sınıflandırıcı modelinin kendisi (Python)?',
        file: 'ml/server.py',
        method: 'FastAPI /classify endpoint',
        line: null,
        desc: 'BERTurk fine-tune modelini Hugging Face transformers ile yükler. Input → tokenize → forward → softmax → top class.',
        say: 'Model Python\'da, sidecar olarak çalışıyor; server.py FastAPI ile serve ediyor. BERTurk + fine-tune.',
      },
      {
        q: 'BERTurk modeli (eğitilmiş ağırlıklar) nerede?',
        file: 'ml/model_bert_10/final/',
        method: 'pytorch_model.bin + config.json + tokenizer files',
        line: null,
        desc: '10 sınıflı fine-tuned BERTurk\'ün son ağırlıkları. transformers from_pretrained ile yüklenir.',
        say: 'Fine-tune sonrası ağırlıklar ml/model_bert_10/final/\'de; Hugging Face formatında, transformers from_pretrained ile çalışıyor.',
      },
      {
        q: 'Sınıflandırıcı post-processing kuralları (domain allowlist)?',
        file: 'mail-classifier/mail-classifier.service.ts',
        method: 'postProcessByFrom(category, from)',
        line: 105,
        desc: 'Tanınmış marka domain\'leri (apple.com, gmail.com) Spam etiketinden kurtarır → Pazarlama\'ya çeker. Banka/fatura domain\'leri Abonelik/Fatura\'ya.',
        say: 'Küçük dataset\'le eğitim olduğu için "logoyu görünce Spam" hataları olabiliyor; 105\'te deterministik allowlist ile düzeltiyorum.',
      },
      {
        q: 'Tüm mailleri yeniden sınıflandırma?',
        file: 'mailbox/application/mailbox-messages.service.ts',
        method: 'reclassifyAllForUser(userId, force)',
        line: 877,
        desc: '5\'erli paralel chunk\'larla tüm mailleri yeniden sınıflandırır. force=false ise manuel düzeltmeleri (confidence=1) atlar.',
        say: 'Reclassify 877\'de; manuel düzeltmeleri korumak için confidence=1 sentinel\'i sayesinde modelin user override\'ı ezmesini engelliyorum.',
      },
      {
        q: 'Sınıflandırıcı metrikleri (accuracy, F1) nerede?',
        file: 'ml/model_result/classification_report.json',
        method: 'JSON output (precision/recall/F1 per class + accuracy)',
        line: null,
        desc: 'Test setinde accuracy 0.901, macro F1 0.884. Görseller: confusion_matrix_normalized.png, per_class_f1.png.',
        say: 'Test setinde accuracy 0.901, macro F1 0.884. Sunumda gösterdiğim grafikler model_result klasöründen geliyor.',
      },
    ],
  },

  {
    title: 'D. AI / LLM / Email Analizi',
    intro: 'Hoca "mail nasıl analiz ediliyor, AI ne çıkarıyor?" diye sorarsa.',
    items: [
      {
        q: 'AI worker tick (her saniye ne yapıyor)?',
        file: 'ai/application/ai-worker.service.ts',
        method: 'tick() / processOnce()',
        line: 47,
        desc: '2sn\'de bir uyanır, PENDING AiAnalysis kaydı bulur, analyzer.process\'e verir. Her 60sn\'de bir stuck recovery.',
        say: 'AI worker 2sn\'de tick; processOnce PENDING bul, process et. Stuck recovery 60sn\'de bir.',
      },
      {
        q: 'Email analizi pipeline\'ı (kalbi) nerede?',
        file: 'ai/application/email-analyzer.service.ts',
        method: 'async process(analysisId)',
        line: 42,
        desc: 'PROCESSING\'e claim → folder filter → prompt kur → LLM çağır → ICS merge → persist (Task/CalendarEvent/Reminder).',
        say: 'AI pipeline\'ın kalbi 42\'de; claim → klasör kontrolü → LLM → Zod validate → DB persist. Tek satırda söylemem gerekirse: "AI çağrısı 128. satırda, persist 165\'te."',
      },
      {
        q: 'LLM\'e (Ollama) HTTP çağrısı nerede?',
        file: 'ai/infrastructure/ollama/ollama.provider.ts',
        method: 'async analyzeEmail(content)',
        line: 535,
        desc: '/api/chat\'e POST atar. Prompt: sistem talimatı + buildUserMessage çıktısı. JSON mode aktif. Hata → AiProviderError.',
        say: 'Ollama\'ya çağrı analyzeEmail\'de, 535. JSON mode aktif, çıkan response\'u parseResponse Zod ile validate ediyor.',
      },
      {
        q: 'Prompt nasıl kuruluyor (mail içeriği LLM\'e nasıl veriliyor)?',
        file: 'ai/infrastructure/ollama/ollama.provider.ts',
        method: 'buildUserMessage(content)',
        line: 586,
        desc: 'Subject + temizlenmiş body + categoryConfidence ipucu + prior thread mailleri + relative-date hints birleştirilir.',
        say: 'Prompt buildUserMessage\'da; AI sadece yeni yazılan kısmı görsün diye strip-quoted ile alıntıları temizliyoruz, prior thread ayrı blokta veriliyor.',
      },
      {
        q: 'LLM çıktısı (JSON) nasıl doğrulanıyor?',
        file: 'ai/infrastructure/ollama/ollama.provider.ts',
        method: 'parseResponse(raw)',
        line: 664,
        desc: 'JSON.parse → Zod ile AnalysisResult şemasına validate. Bozuk çıktı → exception → handleFailure retry.',
        say: '664. satırda Zod ile parse; LLM şema dışı çıktı verirse exception atılıyor, exponential backoff ile yeniden deneniyor.',
      },
      {
        q: 'Mailden çıkan Task/CalendarEvent/Reminder nasıl yazılıyor?',
        file: 'ai/application/email-analyzer.service.ts',
        method: 'private async persist()',
        line: 299,
        desc: 'Past-action filter (yapıldı bitti olanlar atılır), future-only check, PROPOSED status\'la transaction\'da yazılır.',
        say: 'persist 299\'da; "yapıldı bitti" maillerinden Task üretmemek için past-action filter var, sadece geleceği yazıyorum.',
      },
      {
        q: 'AI önerisi onaylama / reddetme?',
        file: 'ai/application/ai-proposals.service.ts',
        method: 'approve() / reject()',
        line: 144,
        desc: 'PROPOSED Task → PENDING; PROPOSED CalendarEvent → PENDING (sonra Google push); PROPOSED Reminder → ACTIVE.',
        say: 'Approve 144, reject 157. AI fully autonomous değil; öneri-onay döngüsü kullanıcıyı human-in-the-loop\'ta tutuyor.',
      },
      {
        q: 'Manuel "Bu maili özetle" nerede?',
        file: 'mailbox/application/mailbox-messages.service.ts',
        method: 'summarize()',
        line: 840,
        desc: 'Mevcut analizi PENDING\'e resetle (unique violation\'ı önler), analyzer.process\'i skipFolderFilter:true ile çağır.',
        say: 'Summarize 840\'da; SPAM/TRASH mailler de manuel istekte özetlensin diye skipFolderFilter flag\'i ile bypass ediyorum.',
      },
      {
        q: 'AI çıktısındaki "iptal et / ertele" güncellemeleri (CANCEL/RESCHEDULE)?',
        file: 'ai/application/email-analyzer.service.ts',
        method: 'applyUpdates(updates)',
        line: 502,
        desc: 'Title+tarih benzerliğiyle mevcut CalendarEvent\'i bulur; confidence eşik üstüyse uygular. ICS METHOD=CANCEL deterministik.',
        say: 'AI CANCEL diyince applyUpdates 502\'de event-matcher ile event\'i buluyor; düşük güvenli ise atlıyor — yanlış event iptal etmemek için.',
      },
      {
        q: 'AI ile mail taslağı yazma (compose)?',
        file: 'ai/application/ai-compose.service.ts',
        method: 'async compose(dto)',
        line: 68,
        desc: 'Tone + topic + recipient prompt\'a girer, LLM\'den draft döner. Reply ise eski mail context\'e eklenir.',
        say: 'Compose 68\'de; tone (formal/casual) ve topic prompt\'a injected — LLM Türkçe + İngilizce draft üretebiliyor.',
      },
      {
        q: 'AI istatistikleri (token, latency, başarı)?',
        file: 'ai/application/ai-stats.service.ts',
        method: 'getStats(userId)',
        line: null,
        desc: 'AiAnalysis kayıtlarından aggregate: toplam token, ortalama latency, başarı oranı, başarısız nedenleri.',
        say: 'Stats AiAnalysis tablosundan aggregate edilir; her analiz attempt\'inde token ve latency damgalanıyor.',
      },
    ],
  },

  {
    title: 'E. Görev / Etkinlik / Hatırlatıcı',
    intro: 'Hoca "AI çıktıları nasıl saklanıyor, takvime nasıl atılıyor?" diye sorarsa.',
    items: [
      {
        q: 'Görev (Task) oluşturma?',
        file: 'tasks/application/tasks.service.ts',
        method: 'async create(userId, dto)',
        line: 35,
        desc: 'Manuel oluşturma — user kendisi ekledi (aiAnalysisId=null). AI üretimleri ayrı, email-analyzer.persist üzerinden.',
        say: 'Tasks.service 35\'te manuel create; AI tarafı persist edince aiAnalysisId set ediliyor, manuel ise null.',
      },
      {
        q: 'Takvim etkinliği oluşturma?',
        file: 'calendar/application/calendar.service.ts',
        method: 'async create(userId, dto)',
        line: 42,
        desc: 'CalendarEvent yazar; status=PENDING (onaylanmış varsayım) → push worker bunu Google\'a iletir.',
        say: 'Calendar.create 42\'de; status PENDING\'le yazılır, push worker 30sn içinde Google Calendar\'a iletir.',
      },
      {
        q: 'Takvim etkinliği güncelleme?',
        file: 'calendar/application/calendar.service.ts',
        method: 'async update(userId, eventId, dto)',
        line: 59,
        desc: 'Lokal kayıt güncellenir; externalId varsa push worker patch için PENDING\'e geri çekilir.',
        say: 'Update 59\'da; başka bir cihazda Google\'da varsa patch ile sync ediliyor.',
      },
      {
        q: 'Google Calendar\'a push (sync) nasıl çalışıyor?',
        file: 'integrations/application/google-calendar-push.worker.ts',
        method: 'tick() / pushOne(ev)',
        line: 62,
        desc: '30sn\'de bir PENDING + externalId=null event\'leri bulur, Google API\'ye insert atar. Başarısızlıkta exponential backoff.',
        say: 'Push worker 62\'de tick; lokal kayıt önce DB\'ye yazılır, sonra arka planda Google\'a iletilir — user request\'i bekletmiyorum.',
      },
      {
        q: 'Hatırlatıcı (Reminder) ne zaman fire eder?',
        file: 'ai/application/reminder-scheduler.service.ts',
        method: 'tick(now)',
        line: 67,
        desc: 'Dakikada bir ACTIVE Reminder\'lara bakar. fireAt geçenler için notification üretip status\'ü COMPLETED (tek seferlik) veya bir sonraki RRULE occurrence\'a kaydırır.',
        say: 'Reminder scheduler 67\'de tick; tek seferli COMPLETED olur, RRULE\'lü ise bir sonraki occurrence için fireAt güncellenir.',
      },
      {
        q: 'Tekrar eden etkinlik (RRULE) UI\'da nasıl yayılıyor?',
        file: 'mailmind-web-v2/views/mail-pim.jsx',
        method: 'expandRrule() + eventsByDay useMemo',
        line: null,
        desc: 'Backend RRULE\'i tek satırda saklar; frontend görünen ay penceresine occurrence\'ları açar. Google Calendar push native handle eder.',
        say: 'DB\'de occurrence başına satır tutmuyorum; frontend her ay expand ediyor — storage düşük, RRULE değişince single update yetiyor.',
      },
    ],
  },

  {
    title: 'F. Outbox / Worker\'lar / Pipeline',
    intro: 'Hoca "iki şey birbirine nasıl bağlanıyor, event-driven nerede?" diye sorarsa.',
    items: [
      {
        q: 'Yeni mail event\'i AI\'ya nasıl ulaşıyor?',
        file: 'mailbox/infrastructure/outbox/outbox-worker.service.ts',
        method: 'processOnce() / handleEvent()',
        line: 70,
        desc: 'OutboxEvent tablosundan MESSAGE_SYNCED event\'i tüketir, INBOX + son 7 gün filtresi uygular, aiAnalysis.createMany({ skipDuplicates: true }).',
        say: 'Outbox pattern: sync worker mail + event\'i tek tx\'te yazıyor, outbox worker async tüketip AI analizi açıyor. Dual-write problemi yok.',
      },
      {
        q: 'Outbox worker hata yönetimi (retry)?',
        file: 'mailbox/infrastructure/outbox/outbox-worker.service.ts',
        method: 'handleFailure() + recoverStuck()',
        line: null,
        desc: 'attemptCount artar, exponential backoff ile nextRetryAt set edilir. MAX_ATTEMPTS aşılırsa FAILED. Stuck recovery PROCESSING\'de takılı kalanları geri çeker.',
        say: 'Retry policy + stuck recovery birlikte at-least-once delivery sağlıyor; idempotency (skipDuplicates) ile exactly-once benzeri davranış çıkıyor.',
      },
      {
        q: 'Sync worker fail olursa hesap ne olur?',
        file: 'mailbox/infrastructure/providers/sync/mailbox-sync-worker.service.ts',
        method: 'maybeAutoPauseMailbox()',
        line: 235,
        desc: 'Üst üste belli sayıda FAILED job\'tan sonra hesap PAUSED\'a alınır — log spam etmesin. Kullanıcı credential\'ı yenileyince devam.',
        say: 'Auto-pause 235\'te; eski parolayla saatlerce yeniden denemek hem log\'ları hem sunucuyu yorardı.',
      },
    ],
  },

  {
    title: 'G. Veri / Şema / Güvenlik',
    intro: 'Hoca "veri modelin nasıl, neye dikkat ettin?" diye sorarsa.',
    items: [
      {
        q: 'Veritabanı şeması (modeller) nerede?',
        file: 'prisma/schema.prisma',
        method: 'tüm model tanımları',
        line: null,
        desc: 'IamUser, MailboxAccount, MailboxMessage, MailboxAttachment, AiAnalysis, Task, CalendarEvent, Reminder, OutboxEvent — tek dosyada.',
        say: 'Tek schema.prisma kaynağı; migration\'lar ondan üretiliyor, kod ondan üretiliyor — single source of truth.',
      },
      {
        q: 'Migration tarihçesi?',
        file: 'prisma/migrations/',
        method: '<tarih>_<isim>/migration.sql',
        line: null,
        desc: 'Her klasör bir versiyon. Sıralı uygulanır; dev ve production aynı versiyonu paylaşır.',
        say: '27 migration var, hepsi versiyonlu SQL. Production\'a deploy ettiğimde aynısı koşuyor, schema drift yok.',
      },
      {
        q: 'Cascade delete (hesap silinince mailler de gider mi)?',
        file: 'prisma/schema.prisma',
        method: 'onDelete: Cascade ilişkileri',
        line: null,
        desc: 'MailboxAccount → messages → attachments + AiAnalysis zincirleme düşer. Manuel cleanup gereksiz.',
        say: 'Cascade FK\'ler şemada tanımlı; öksüz kayıt oluşmuyor. Hesap silmek tek satırlık delete yetiyor.',
      },
      {
        q: 'Tek mailin sahiplik kontrolü (yetki)?',
        file: 'mailbox/application/mailbox-messages.service.ts',
        method: 'assertOwnership() çağrısı her metodun başında',
        line: null,
        desc: 'JWT kullanıcı id\'sini verir; ownership check "bu mailbox gerçekten bu kullanıcının mı?" sorusunu DB\'den doğrular.',
        say: 'JWT authentication\'ı sağlar, ownership check authorization\'ı. İkisi farklı — her servis metodunda explicit kontrol var.',
      },
    ],
  },

  {
    title: 'H. Frontend (Web)',
    intro: 'Hoca "UI tarafı nasıl, bir buton nasıl çalışıyor?" diye sorarsa.',
    items: [
      {
        q: 'Spam onay modalı nerede?',
        file: 'mailmind-web-v2/views/mail-main.jsx',
        method: 'changeCategory() + spamConfirm state',
        line: null,
        desc: 'Kategori Spam seçilince spamConfirm state true olur, in-app modal render edilir. "Spam\'e taşı" → applyCategoryChange.',
        say: 'Native confirm() yerine in-app modal kullandım — tema ile uyumlu, kullanıcı deneyimi daha temiz.',
      },
      {
        q: 'AI özeti gösterimi?',
        file: 'mailmind-web-v2/views/mail-main.jsx',
        method: 'aiSummary card render',
        line: null,
        desc: 'GET /messages/:id ile gelen aiSummary alanı kartta gösterilir. "Yenile" butonu summarize endpoint\'i tetikler.',
        say: 'Özet liste isteğinden gelmiyor; tek mail detayında ayrı çekiliyor — liste sorgusu hafif kalsın diye.',
      },
      {
        q: 'Confidence rozeti (%XX güven)?',
        file: 'mailmind-web-v2/views/mail-main.jsx',
        method: 'cat-confidence span',
        line: null,
        desc: 'msg.categoryConfidence varsa rozet gösterir; 1.0 ise "Manuel", aksi halde %91 güven formatında.',
        say: 'confidence=1 sentinel\'i UI\'da "Manuel" gösteriyor; kullanıcı modelin kararından kendi düzeltmesini ayırt edebiliyor.',
      },
      {
        q: 'Takvimde RRULE expansion?',
        file: 'mailmind-web-v2/views/mail-pim.jsx',
        method: 'expandRrule() generator',
        line: null,
        desc: 'parseRrule + expandRrule helper\'ı görünen pencereye occurrence\'ları açar. WEEKLY/DAILY/MONTHLY/YEARLY destekli.',
        say: 'Backend tek RRULE saklıyor, frontend her ay genişletiyor; storage tasarrufu + Google Calendar zaten native RRULE handle ediyor.',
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
      spacing: { before: 2200, after: 200 },
      children: [t('MailMind', { size: 56, bold: true, color: NAVY })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 120 },
      children: [t('Senaryo Haritası', { size: 36, bold: true, color: ACCENT })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 1600 },
      children: [t('"X nerede yapılıyor?" sorularının dosya · metod · satır cevapları', { size: 22, italics: true, color: SOFT })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [t('Gökhan Güçlü · 2026', { size: 22, color: MUTED })],
    }),
  );

  // Nasıl kullanılır
  children.push(
    new Paragraph({ pageBreakBefore: true, children: [t('')] }),
    h1('Nasıl Kullanılır?'),
    intro('Sunum / savunma sırasında ikinci ekranda açık kalsın. Soru gelince Ctrl+F ile anahtar kelimeyi ara, dosya+metod+satır + sözlü cümleyi gör.'),
  );
  [
    ['🔍 Ctrl+F yap', 'Soru içindeki anahtar kelimeyi ara (örn. "şifre", "spam", "JWT", "RRULE"). Saniyede bul.'],
    ['📂 Dosya yolu söyle', 'Açma. Sadece dosya adı + metod söyle. Genellikle yeter.'],
    ['💬 Söyleyeceğin cümle hazır', 'Her senaryoda "Söyleyeceğin:" var. Onu söyle, devam et. Açıklama derinleştirmek istersen "açayım mı?" diye sor.'],
    ['🎯 Açmak gerekirse', 'VS Code: Ctrl+P → dosya adının son kısmı yaz → enter. Ctrl+G → satır numarası → enter.'],
  ].forEach(([title, body]) => {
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

  // İçindekiler
  children.push(
    new Paragraph({ pageBreakBefore: true, children: [t('')] }),
    h1('İçindekiler'),
  );
  GROUPS.forEach((g) => {
    children.push(new Paragraph({
      spacing: { after: 60 },
      indent: { left: 240 },
      children: [t(g.title, { size: 22 })],
    }));
  });
  children.push(new Paragraph({
    spacing: { after: 60, before: 200 },
    indent: { left: 240 },
    children: [t('Toplam ' + GROUPS.reduce((n, g) => n + g.items.length, 0) + ' senaryo', { size: 20, italics: true, color: MUTED })],
  }));

  // Bölümler
  GROUPS.forEach((g) => {
    children.push(new Paragraph({ pageBreakBefore: true, children: [t('')] }));
    children.push(h1(g.title));
    if (g.intro) children.push(intro(g.intro));
    g.items.forEach((s) => {
      scenario(s).forEach(par => children.push(par));
    });
  });

  // Son sayfa: süpriz soru çıkarsa
  children.push(
    new Paragraph({ pageBreakBefore: true, children: [t('')] }),
    h1('Hiç Beklemediğin Soru Gelirse'),
    intro('Bilmediğin somut bir kod yeri sorulursa, kafayı bozma; akış şu:'),
  );
  [
    ['1. Akışı söyle', '"Bu mantık şu modülün application katmanında yaşar — örneğin mailbox/application/... gibi. Net dosya adını şu an hatırlamıyorum ama mimari olarak şu servise düşer."'],
    ['2. Yön ver', '"Genel olarak X modülünde tek bir servis bütün business logic\'i tutuyor; presentation sadece controller ince katmanı."'],
    ['3. Açmak istersen IDE\'yi aç ve modül klasörünü göster', '"İsterseniz modülün klasörünü açıp gösteririm" de — açtığında okuyup buluyorsun. Hocalar bu offer\'ı genelde kabul etmez, "tamam geç" der.'],
  ].forEach(([title, body]) => {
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

  children.push(tip(
    'Hocalar genelde tek bir spesifik kod satırı bekleyecek diye düşünmez; "bu işin nasıl yapıldığını anlatabiliyor mu" diye bakarlar. Dosya yolunu doğru söylediğin sürece kazanırsın.'
  ));

  const doc = new Document({
    creator: 'MailMind',
    title: 'MailMind — Senaryo Haritası',
    description: '"X nerede yapılıyor?" sorularının kesin lokasyonları.',
    styles: { default: { document: { run: { font: FONT, size: 22 } } } },
    sections: [{
      properties: {},
      footers: {
        default: new Footer({
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              t('MailMind · Senaryo Haritası · Sayfa ', { size: 18, color: MUTED }),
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
  const out = path.join(__dirname, 'MailMind_Senaryo_Haritasi.docx');
  fs.writeFileSync(out, buf);
  console.log('✓ Yazıldı:', out, `(${(buf.length / 1024).toFixed(1)} KB)`);
}

main().catch((e) => { console.error('Hata:', e); process.exit(1); });
