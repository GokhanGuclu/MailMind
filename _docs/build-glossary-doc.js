/* eslint-disable */
// MailMind — sunum savunması için terim sözlüğü.
// Çıktı: MailMind_Terimler_Sozlugu.docx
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
const SOFT = '4A6B8A';
const GREEN = '2E7D5B';
const RED = 'C0392B';

function t(text, opts = {}) {
  return new TextRun({
    text, size: opts.size ?? 22, font: opts.font ?? FONT,
    color: opts.color, bold: opts.bold, italics: opts.italics,
  });
}
function p(children, opts = {}) {
  return new Paragraph({
    spacing: { after: opts.after ?? 100, before: opts.before ?? 0 },
    alignment: opts.align,
    children: Array.isArray(children) ? children : [children],
    indent: opts.indent,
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
function intro(text) {
  return new Paragraph({
    spacing: { after: 200, before: 40 },
    children: [t(text, { size: 22, italics: true, color: SOFT })],
  });
}
// Terim girdisi: monospace başlık + paragraf
function term(name, def, opts = {}) {
  return [
    new Paragraph({
      spacing: { before: 160, after: 40 },
      children: [
        t(name, { size: 22, font: MONO, bold: true, color: NAVY }),
        opts.alias ? t('  ·  ' + opts.alias, { size: 20, italics: true, color: MUTED }) : null,
      ].filter(Boolean),
    }),
    new Paragraph({
      spacing: { after: 100 },
      indent: { left: 200 },
      children: [t(def, { size: 21 })],
    }),
    opts.savunma ? new Paragraph({
      spacing: { after: 80 },
      indent: { left: 200 },
      children: [
        t('🎯 Savunma cümlesi: ', { size: 20, bold: true, color: GREEN }),
        t(opts.savunma, { size: 20, italics: true, color: SOFT }),
      ],
    }) : null,
  ].filter(Boolean);
}

// ═════════════════════════════════════════════════════════════════════════
const SECTIONS = [];

SECTIONS.push({
  title: '1. Mimari ve Tasarım Felsefesi',
  intro: 'Bu bölüm "Neden bu projeyi böyle kurdun?" sorularının cevabını verir. Hocanın "Clean Architecture neyi çözer?" gibi soruları için baz.',
  terms: [
    ['Clean Architecture', 'Yazılımı "iç" (iş kuralları) ve "dış" (DB, HTTP, kütüphaneler) olarak iki ana bölgeye ayırıp bağımlılık okunu daima dışarıdan içeriye akıtan mimari yaklaşımı. İçteki kod, dışarıda hangi veritabanı veya web framework kullanıldığını bilmez; bu yüzden dış katman değiştiğinde iş kuralları aynı kalır.',
      { savunma: 'Prisma\'yı yarın Drizzle\'a çevirsem domain ve application katmanlarına tek bir satır dokunmam gerekmez — sadece infrastructure değişir.' }],

    ['DDD (Domain-Driven Design)', 'Yazılımı, üzerinde çalıştığı iş alanının (domain) terimleriyle modelleme yaklaşımı. Mail, MailboxAccount, AiAnalysis gibi kavramlar kodda da aynı isimle, kendi davranışlarıyla yer alır. Amaç, teknik kavramlar (DB row, controller) değil iş kavramları üzerinden konuşmak.',
      { savunma: 'Hoca "iş kuralı ile DB modeli aynı şey mi?" derse: hayır — Entity benim iş kuralımdır, Prisma model\'i DB tablosu. Aralarında repository köprü kurar.' }],

    ['Bounded Context (Sınırlandırılmış Bağlam)', 'Bir kavramın anlam ve davranışının net olarak geçerli olduğu sınır. MailMind\'da "User" iam modülünün, "AiAnalysis" ai modülünün bounded context\'idir; biri diğerinin internal kavramlarını bilmez. Modüller arası iletişim açık kontratlar (port/event) üzerinden olur.',
      { savunma: 'Aynı isim iki bağlamda farklı şey olabilir — örn. "Status" iam\'de session, ai\'de analysis durumu demek; ikisini karıştırmamak için bounded context disiplini var.' }],

    ['Modüler Monolit', 'Tek bir uygulama olarak deploy edilen ama içeride birbirinden net sınırlarla ayrılmış modüller barındıran mimari. Mikroservis karmaşıklığına (ağ, distributed transaction, saga) girmeden modül izolasyonunu korur.',
      { savunma: 'Tek `npm run dev` ile çalışır, tek log akışı var; ileride bir modül büyürse ayrı servise ayırmak hazır — şu an gerek yok.' }],

    ['Katman: Domain', 'Saf TypeScript class\'larından oluşan, framework bilmeyen iç katman. Bir hesabın hangi durumlar arasında geçebileceği, bir mailin yıldızlanabilmesi için hangi koşulun gerektiği gibi iş kuralları burada yaşar. Test edilmesi kolay, dış dünyaya bağımlı değildir.',
      { savunma: 'Domain layer\'ı test ederken DB veya HTTP mock\'lamam gerekmez; pure fonksiyon gibi davranır.' }],

    ['Katman: Application', 'Use-case orkestrasyonunu yapan servisler katmanı. "Mesajı okundu işaretle" senaryosu için sırasıyla ownership doğrula → DB güncelle → IMAP\'e flag at adımlarını tetikler. Kendisi DB veya HTTP detayı bilmez; sadece port (interface) üzerinden infrastructure\'ı çağırır.',
      { savunma: 'Application servisi, "ne olmalı"yı tarif eder; "nasıl olacak"ı infrastructure çözer.' }],

    ['Katman: Infrastructure', 'Dış dünyayla bağlantı kuran somut implementasyonlar. Prisma repository\'leri, IMAP/SMTP provider\'ları, Ollama HTTP istemcisi, Python sınıflandırıcı adapter\'ı burada.',
      { savunma: 'Kütüphane sürümü yükseltilince ya da Postgres\'ten başka DB\'ye geçilse sadece bu katman değişir.' }],

    ['Katman: Presentation', 'Kullanıcı/HTTP arayüzü — Nest controller\'ları, gelen JSON\'u doğrulayan pipe\'lar, guard\'lar. URL → service çağrısı dönüşümünü yapar; iş kuralı barındırmaz.',
      { savunma: 'Controller "ince" tutulur; iş mantığı içeride. Bu yüzden GraphQL eklenmek istense Presentation\'a ek bir adapter yeter.' }],
  ],
});

SECTIONS.push({
  title: '2. Yazılım Desenleri (Patterns)',
  intro: 'Mimariyi ayakta tutan tekrar eden çözümler.',
  terms: [
    ['Repository Pattern', 'Veritabanı erişimini soyutlayan arabirim. Application "kullanıcıyı bul" der; arkada Prisma mı, raw SQL mi olduğunu bilmez. MailMind\'da `mailbox-account.repository.ts` (interface) + `.repository.prisma.ts` (implementation) ikilisi var.',
      { savunma: 'Domain DB\'ye bağımlı olmasın diye repository\'yi port olarak tanımladım; Prisma adapter sadece implementation.' }],

    ['DTO (Data Transfer Object)', 'HTTP üzerinden gelen veri için kullanılan, doğrulama kuralı içeren şema sınıfı. `CreateTaskDto` örneğin "title boş olmasın, priority enum içinde olsun" der. class-validator ile Nest pipe\'ları otomatik doğrular.',
      { savunma: 'Domain entity\'sini direkt HTTP\'ye açmıyorum; DTO request/response sınırını net tutuyor.' }],

    ['Value Object (VO)', 'Kendi başına anlamı olan, ama kimliği değil değeri ile tanımlanan küçük tip. `Email` VO\'su düzgün formata zorlar; iki Email objesi aynı string\'i içeriyorsa eşittir.',
      { savunma: 'Email\'i `string` yerine VO tutmam, parametre karışıklıklarını compile time\'da yakalar.' }],

    ['Entity', 'Kimliği (id) olan, hayat döngüsü boyunca takip edilen domain nesnesi. `MailboxAccount`, `MailboxMessage` birer entity. Aynı id\'ye sahip iki entity aynı şeydir, içerikleri farklı olsa da.',
      { savunma: 'VO\'da değer eşitliği, Entity\'de kimlik eşitliği — bu DDD\'nin temel ayrımı.' }],

    ['Port / Adapter (Hexagonal)', 'Domain veya Application\'ın "ben şu hizmeti bekliyorum" dediği interface (port) ve onu somut sağlayan adapter. `MailProvider` interface → `ImapProvider` adapter. Yarın POP3 adapter eklenirse domain hiç değişmez.',
      { savunma: 'Hexagonal mimaride dış teknolojiler hep adapter; bu sayede inversion of control korunur.' }],

    ['Use Case', 'Kullanıcının sistemden istediği tek bir senaryo. "Mesajı sil", "Mail gönder", "AI analizi tetikle" birer use case\'tir. Application servislerinin her metodu yaklaşık bir use case karşılar.',
      { savunma: 'Use case granularity sayesinde test ve loglama doğal sınırlardan geçer.' }],

    ['Transactional Outbox', 'Bir DB transaction içinde hem ana kaydı hem "şu event\'i sonra yayınla" mesajını yazıp, ayrı bir worker\'la event\'i tüketme deseni. MailMind\'da yeni mail kaydedilince `outboxEvent: MESSAGE_SYNCED` aynı tx\'te yazılır; outbox worker sonradan AI analizi açar.',
      { savunma: 'Dual-write problemini çözer: ya hem mail hem event yazılır, ya da hiçbiri.' }],

    ['Event-driven Pipeline', 'Bileşenlerin doğrudan birbirini çağırmak yerine event üretip dinleyici worker\'lar üzerinden tepki vermesi. Sync worker → outbox event → AI worker zinciri buna örnek. Loose coupling sağlar.',
      { savunma: 'Sync worker AI worker\'ı doğrudan tanımıyor; sadece event yayıyor — bu sayede AI worker durmuş olsa bile sync devam ediyor.' }],

    ['Worker / Scheduler', 'Belirli aralıklarla iş üretmeyi/tüketmeyi yapan arka plan süreci. AI Worker (2 sn), Sync Worker (1 sn), Reminder Scheduler (60 sn) gibi her birinin kendi ritmi var.',
      { savunma: 'Worker\'ları Nest\'in `setInterval` + `OnModuleInit` ile koştum; basit ve test edilebilir, ek bir queue altyapısı gerekmedi.' }],

    ['Idempotency (Idempotent İşlem)', 'Aynı isteği iki kez göndermenin tek kez göndermekle aynı etkiyi yaratması özelliği. `aiAnalysis.createMany({ skipDuplicates: true })` outbox retry\'de aynı analizi iki kere yaratmaz.',
      { savunma: 'At-least-once delivery\'de retry kaçınılmaz; idempotency olmadan duplicate data oluşur.' }],

    ['Cascade Delete', 'Üst kaydı silindiğinde alttaki bağlı kayıtların otomatik silinmesi. `MailboxAccount` silinince mesajları, ekleri, analizleri zincirleme düşer (Prisma `onDelete: Cascade`).',
      { savunma: 'Manuel cleanup yerine FK constraint\'e güveniyorum — tutarsız "öksüz" kayıt kalmaz.' }],

    ['Migration', 'Veritabanı şemasının versiyonlu değiştirilmesi. Her değişiklik `prisma/migrations/<tarih>_<isim>` klasöründe SQL olarak durur; sırayla uygulanır ve hangi ortamda hangi versiyonun olduğu loglanır.',
      { savunma: 'Migration olmadan production ile dev arasında "schema drift" olur; reproducible değildir.' }],

    ['Transaction', 'Ya hep ya hiç yazma operasyonu. Mail kaydedilirken mesaj + ekler + outbox event tek transaction\'da yazılır; birinde hata olursa hepsi geri alınır.',
      { savunma: 'Yarım kalmış state DB\'de oluşmasın diye kritik akışları `prisma.$transaction` ile sarmaladım.' }],

    ['Retry Policy (Exponential Backoff + Jitter)', 'Hata aldıktan sonra giderek artan bekleme süresiyle tekrar deneme stratejisi. Aynı anda binlerce başarısız işlem tekrar denemesin diye bir miktar rasgelelik (jitter) eklenir.',
      { savunma: 'Sabit retry interval\'de thundering herd olur; exponential + jitter standart industry çözüm.' }],
  ],
});

SECTIONS.push({
  title: '3. Backend Teknoloji Yığını',
  intro: 'Kullanılan kütüphane ve dillerin "neden bunu seçtin?" cevabı.',
  terms: [
    ['NestJS', 'Node.js üstünde çalışan, decorator ve dependency injection tabanlı, modüler yapıyı yerleşik olarak destekleyen backend framework\'ü. Angular benzeri modül/provider/controller yapısı sayesinde DDD katmanlarına doğal uyum sağlar.',
      { savunma: 'Express elle DI ve modül sınırı koymadan büyüyor; Nest framework opinion verdiği için disiplinli kalmamı sağladı.' }],

    ['TypeScript', 'JavaScript\'in tip güvenliği eklenmiş üst kümesi. Hatalar compile-time\'da yakalanır, IDE refactor güvenliği güçlü olur.',
      { savunma: 'Domain VO\'larından REST DTO\'larına kadar tipler compile zamanında kontrol ediliyor; runtime\'da "undefined" sürprizi yaşamıyorum.' }],

    ['Prisma', 'TypeScript için type-safe ORM. `schema.prisma`\'dan otomatik Prisma Client üretir; sorgular tipli, autocomplete\'li çalışır. Migration üretici de yerleşik.',
      { savunma: 'Raw SQL ile yazsam tip güvenliği kaybolur; TypeORM\'a göre daha modern ve schema-first.' }],

    ['PostgreSQL', 'Açık kaynaklı ilişkisel veritabanı. JSONB, full-text search (FTS), trigram extension gibi modern ihtiyaçları yerleşik destekler.',
      { savunma: 'FTS için PG\'nin `tsvector` + `websearch_to_tsquery` çözümünü kullandım, ayrıca ElasticSearch kurmaya gerek kalmadı.' }],

    ['Decorator', 'Class veya metoda metadata ekleyen TypeScript özelliği. `@Controller()`, `@Injectable()`, `@Get()` gibi Nest decorator\'ları runtime\'da modül grafini kurar.',
      { savunma: 'Annotation-driven yapı sayesinde boilerplate kod azalır; framework keşfi runtime metadata üzerinden çalışır.' }],

    ['Dependency Injection (DI)', 'Bir sınıfın bağımlılıklarını kendisinin yaratması yerine dışarıdan verilmesi. Nest DI container, constructor\'a yazılan tipleri otomatik provide eder.',
      { savunma: 'Test\'te `PrismaService`\'i mock\'la değiştirebilmem DI sayesinde; sıkı sıkıya bağlı kod test edilemez.' }],

    ['Module', 'Nest\'te birbirine ait provider/controller\'ları gruplayan birim. Her feature kendi modülü; modüller arasında sadece açıkça `exports` ettiği şeyler görünür.',
      { savunma: 'Modüller bounded context\'lere karşılık geliyor — sınır bilerek kuruldu.' }],

    ['Docker / docker-compose', 'Uygulama + bağımlılıkları (DB, classifier) izole konteynerlerde aynı tarifle çalıştırmayı sağlayan araç. `docker-compose up` ile tüm stack ayağa kalkar.',
      { savunma: 'Reviewer\'ın bilgisayarında "bende çalışıyordu" demem; aynı imaj heryerde aynı çalışır.' }],

    ['FastAPI (Python)', 'Python\'da modern, async, type-hint tabanlı web framework\'ü. ML servisini ayrı bir process olarak servis etmek için kullanıldı.',
      { savunma: 'BERTurk Python ekosisteminde yaşıyor; Node\'da serve etmek anlamsız — sidecar pattern\'iyle ayrı tuttum.' }],

    ['Sidecar Pattern', 'Ana uygulamanın yanında, ona destek için ayrı bir küçük servisin çalışması. MailMind\'da NestJS ana, FastAPI classifier sidecar.',
      { savunma: 'Ana uygulamayı Python\'a bulamadım; sidecar her dilin güçlü olduğu yerde yaşamasını sağladı.' }],
  ],
});

SECTIONS.push({
  title: '4. Mail Protokolleri ve Kavramları',
  intro: 'Mail dünyasının teknik dili — IMAP/SMTP soruları için.',
  terms: [
    ['IMAP', 'Internet Message Access Protocol — mail sunucusundan mesaj okuma protokolü. Mailler sunucuda kalır, istemci sadece görüntüler/işaretler. Senkronize klasör/etiket modeli vardır.',
      { savunma: 'POP3\'ten farkı: POP3 indirip siler, IMAP server-side state\'i korur; modern mail için IMAP standart.' }],

    ['SMTP', 'Simple Mail Transfer Protocol — mail GÖNDERME protokolü. Kullanıcı yazdığı maili SMTP üzerinden sunucuya teslim eder.',
      { savunma: 'IMAP okuma, SMTP yazma — kafa karışıklığını önlemek için iki protokol ayrı tutulur.' }],

    ['OAuth 2.0', 'Kullanıcı parolasını paylaşmadan üçüncü partiye sınırlı yetki veren protokol. Google ile login\'de access + refresh token alınır; uygulama parolayı asla görmez.',
      { savunma: 'Şifreyi DB\'de tutmak istemediğim için Gmail/iCloud akışlarında OAuth tercih ettim — refresh token AES-GCM ile şifreli saklanıyor.' }],

    ['XOAUTH2', 'IMAP/SMTP üzerinden OAuth2 access token\'ı kimlik doğrulama olarak kullanan SASL mekanizması. Google IMAP\'e parola yerine token ile bağlanmak buna örnek.',
      { savunma: 'Google "less secure apps" kapattığından beri token-based auth zorunlu; XOAUTH2 standart yol.' }],

    ['UID (Unique Identifier)', 'IMAP folder içinde her mesaja sunucu tarafından verilen sıra numarası. Sync\'te "şu UID\'den sonrakileri getir" cursor\'ı olarak kullanılır.',
      { savunma: 'UIDVALIDITY değişmediği sürece UID kararlıdır; incremental sync\'i bu kararlılık üstüne kurdum.' }],

    ['Message-ID Header', 'Mailin global unique kimliği — RFC 5322 header\'ı. `In-Reply-To` ve `References` zincirleri Message-ID üzerinden kurulur.',
      { savunma: 'ThreadId hesabını Message-ID\'ler üzerinden yaptım; sunucudaki klasör adına bağımlı değilim.' }],

    ['In-Reply-To / References', 'Bir mailin hangi mail(ler)e cevap olduğunu belirten header\'lar. Konuşma zincirinin (thread) kurulması için kritik.',
      { savunma: 'Bu iki header\'la threadId\'yi backfill ediyorum — yetim cevaplar bile sonradan thread\'e bağlanıyor.' }],

    ['Thread / Konuşma Şeridi', 'Aynı konunun cevap zinciri ile oluşan mail grubu. UI\'da tek bir konuşma olarak gösterilir.',
      { savunma: 'Thread hesabı UI değil DB seviyesinde — performans için tek indexli alan (`threadId`).' }],

    ['MIME', 'Multipurpose Internet Mail Extensions — mailin metin + HTML + ek (attachment) gibi parçalardan oluşmasını sağlayan format. `mailparser` library\'si MIME\'i parse eder.',
      { savunma: 'HTML body, plain text, inline image, attachment hepsi MIME multipart altında; mailparser ile çözüp ayrı kolonlara yazıyorum.' }],

    ['ICS (iCalendar)', 'RFC 5545 standardı takvim daveti formatı. Mail ekinde gelen `.ics` dosyası VEVENT/RRULE/METHOD içerir.',
      { savunma: 'ICS varsa LLM\'i değil deterministik parse\'ı kullanıyorum — confidence=1.0; LLM\'in yorum hatası olmasın.' }],

    ['RRULE', 'RFC 5545 recurrence rule — "her hafta", "her ayın 1\'i" gibi tekrar desenlerinin standart ifadesi. Örn. `FREQ=WEEKLY;BYDAY=TU` = her Salı.',
      { savunma: 'RRULE\'i DB\'de string olarak saklıyorum; Google Calendar push\'ta `recurrence: [RRULE:...]` doğrudan iletiliyor.' }],

    ['FTS (Full-Text Search)', 'Metni token\'lara ayırıp lemma/stem üzerinden indeksleyen arama yöntemi. PostgreSQL\'in `tsvector` + `to_tsquery` desteğiyle kelime aramaları LIKE\'tan çok hızlı.',
      { savunma: 'LIKE \'%foo%\' index kullanamaz, FTS GIN index kullanır — O(log N) arama yapar.' }],

    ['Cursor Pagination', 'Liste sayfalama için offset yerine son görülen kaydın id/date\'ini kullanma. Offset N büyüdükçe yavaşlar, cursor sabittir.',
      { savunma: 'Maillerde `date`\'i cursor olarak kullanıyorum; sayfa 100\'e gitsem bile sorgu süresi sabit.' }],
  ],
});

SECTIONS.push({
  title: '5. Güvenlik',
  intro: 'Authentication, authorization, şifreleme.',
  terms: [
    ['JWT (JSON Web Token)', 'JSON içeriği imzalı (HMAC veya RSA) olarak taşıyan token formatı. İçinde kullanıcı id, süre dolma zamanı gibi claim\'ler var; sunucu imzayı doğrular, payload\'a güvenir.',
      { savunma: 'Stateless auth: her istekte token gelir, server session DB\'ye bakmaz — yatay ölçek kolay.' }],

    ['Access Token vs Refresh Token', 'Access kısa ömürlü (15 dk), refresh uzun ömürlü (7 gün). Access istek başına gönderilir, refresh sadece yenilemede kullanılır.',
      { savunma: 'Access çalınırsa kısa sürede ölür; refresh DB\'de hash\'li ve rotate ediliyor — sızıntı şansı düşük.' }],

    ['Refresh Token Rotation', 'Refresh her kullanıldığında yenisi üretilir, eskisi geçersiz olur. Aynı refresh ikinci kez kullanılırsa "muhtemelen çalındı" diye tüm session iptal edilir.',
      { savunma: 'OWASP refresh rotation\'ı stolen-token detection için öneriyor — uyguladım.' }],

    ['Argon2 (Argon2id)', '2015 Password Hashing Competition kazananı, memory-hard parola hash algoritması. GPU/ASIC saldırılarına bcrypt\'ten dirençli.',
      { savunma: 'bcrypt eski, scrypt orta yol; OWASP 2024 önerisi Argon2id — onu seçtim.' }],

    ['AES-256-GCM', 'Endüstri standardı simetrik şifreleme; GCM modu hem gizlilik hem bütünlük (auth tag) sağlar. IMAP parolaları ve OAuth refresh token\'ları bununla şifrelenip DB\'ye yazılır.',
      { savunma: 'AES-CBC sadece gizlilik verir, tamper detect etmez; GCM hem encryption hem authentication tek operasyonda.' }],

    ['Environment Variables (.env)', 'Sırların (DB url, JWT secret, encryption key) koda gömülmeden process env\'inden okunması. Production\'da secret manager (Vault, AWS SM) ile beslenir.',
      { savunma: '12-Factor App prensibi: config code\'dan ayrı — git\'e secret commit etmem.' }],

    ['CORS', 'Cross-Origin Resource Sharing — tarayıcının başka origin\'lerden API\'ya istek atmasına izin verme politikası. Backend hangi origin\'leri kabul ettiğini header\'la söyler.',
      { savunma: 'CORS\'u sadece bilinen frontend origin\'ine açtım; wildcard `*` kullanmadım.' }],

    ['Guard', 'Nest\'te bir endpoint\'e geçişe izin veren/yasaklayan middleware tipi. `JwtAccessGuard` access token\'ı doğrular; geçersizse 401 döner.',
      { savunma: 'Guard\'ı global yerine route-level uyguluyorum; public endpoint\'ler (login, register) korumasız kalsın diye.' }],

    ['Ownership Check', 'Servis katmanında "bu kaynak gerçekten bu kullanıcının mı?" doğrulaması. Token geçerli olsa bile A kullanıcısı B\'nin mailini göremez.',
      { savunma: 'JWT authentication\'ı sağlar, ownership check authorization\'ı. İkisi farklı — her servis metodunda explicit kontrol var.' }],
  ],
});

SECTIONS.push({
  title: '6. AI / LLM Tarafı',
  intro: 'Yapay zeka, Ollama, prompt engineering.',
  terms: [
    ['LLM (Large Language Model)', 'Milyarlarca parametreli, doğal dil üreten/anlayan yapay zeka modeli. Bir prompt\'a karşılık metin üretir; yapısal sorulara da JSON dönebilir.',
      { savunma: 'Kategoriyi BERT yapıyor (sınıflandırma), LLM içerik anlama ve yapılandırılmış aksiyon çıkarma yapıyor — iş bölümü var.' }],

    ['Ollama', 'LLM\'leri lokal makinede HTTP API ile serve eden açık kaynaklı runtime. `ollama run qwen2.5` ile model ayağa kalkar, REST üzerinden çağrılır.',
      { savunma: 'OpenAI\'a istek atmıyorum; veriyi makineden çıkarmak istemedim — Ollama lokal inference için ideal.' }],

    ['qwen2.5 (7B-instruct)', 'Alibaba\'nın açık kaynak, 7 milyar parametreli, instruct-tuned LLM\'i. JSON output uyumu güçlü, Türkçe destekli.',
      { savunma: 'Llama3 8B daha popüler ama Türkçe\'de qwen2.5 daha tutarlı sonuç verdi — ampirik karşılaştırma yaptım.' }],

    ['Prompt', 'LLM\'e verilen talimat metni. Sistem prompt (rolünü tanımlar) + user prompt (mail içeriği) şeklinde iki katmanlı yapı var.',
      { savunma: 'Prompt template\'i versiyonlu tutuyorum — degradasyon olursa hangi prompt\'tan kaynaklandığını izleyebiliyorum.' }],

    ['JSON Mode / Structured Output', 'LLM\'in serbest metin yerine sıkı JSON şemasına uyan cevap üretmesi. Hata yapmasa da Zod ile parse edip şema dışı çıktıyı reddediyoruz.',
      { savunma: 'LLM "ben şu kadar emin değilim" demek için natural text dönmek ister; ben Zod ile JSON\'a zorluyorum, parse edemezsem retry.' }],

    ['Zod', 'TypeScript için runtime şema doğrulama kütüphanesi. LLM çıktısını `AnalysisResult` şemasına validate eder; geçersizse exception atar.',
      { savunma: 'Class-validator daha çok HTTP DTO için; Zod arbitrary JSON için daha güçlü, AI çıktısında onu seçtim.' }],

    ['Confidence (Güven Skoru)', 'Modelin tahmininden ne kadar emin olduğunu söyleyen 0-1 arası değer. BERTurk softmax çıktısı verir; LLM\'de prompt ile sorulur.',
      { savunma: 'UI\'da rozet olarak gösteriyorum (%91 güven); kullanıcı düşük güvenli tahminleri kendi düzeltebilir.' }],

    ['Local Inference (Yerel Çıkarım)', 'Modelin bulut yerine kullanıcının makinesinde koşması. Gizlilik + maliyet avantajı; latency makine donanımına bağlı.',
      { savunma: 'Maillerini OpenAI\'a göndermek istemeyen kullanıcılar için lokal inference temel ayrım.' }],

    ['Past-Action Filter', 'AI çıktısındaki "yapıldı bitti" bildirimlerini Task\'a çevirmeyi engelleyen filtre. "Toplantı dün yapıldı" maili → Task değil, sadece bilgi.',
      { savunma: 'Spec test\'le coverage altında: yaşananı task\'a çevirmek kullanıcı için spam üretir; deterministik post-filter ekledim.' }],
  ],
});

SECTIONS.push({
  title: '7. Makine Öğrenmesi ve BERTurk',
  intro: 'Sınıflandırıcı modelin "neden BERT, neden BERTurk?" cevapları.',
  terms: [
    ['Sınıflandırma (Classification)', 'Verilen girdiyi önceden tanımlı kategorilerden birine atamak. MailMind\'da 10 kategori: İş/Acil, Pazarlama, Sağlık, Spam, Kişisel, Bildirim, Güvenlik, Eğitim, Abonelik/Fatura, Diğer.',
      { savunma: 'Multi-class single-label — bir mail aynı anda iki sınıfa giremez; mutually exclusive seçim yaptık.' }],

    ['BERT (Bidirectional Encoder Representations from Transformers)', '2018\'de Google\'ın yayımladığı, transformer mimarisinin encoder kısmını kullanan, çift yönlü dil modeli. Pre-train + fine-tune paradigmasını popülerleştirdi.',
      { savunma: 'Eski LSTM/CNN tabanlı classifier\'lardan farkı: BERT bağlamı çift yönlü görür, daha güçlü semantic representation üretir.' }],

    ['BERTurk', 'Türkçe için Türkçe Wikipedia + OPUS + OSCAR korpusunda pre-train edilmiş BERT varyantı (`dbmdz/bert-base-turkish-cased`). Türkçe morfolojiyi çok-dilli BERT\'ten daha iyi yakalar.',
      { savunma: 'Multilingual BERT Türkçe\'de fena değil ama BERTurk same-domain pre-training yaptığı için Türkçe sınıflandırmada superior — F1 farkı ölçtüm.' }],

    ['Transformer', 'Attention is All You Need (2017) makalesinin ürünü olan, RNN\'siz, sadece self-attention\'a dayanan mimari. BERT bunun encoder yarısını kullanır.',
      { savunma: 'RNN\'lerin sıralı işlem darboğazını çözer; paralel eğitim mümkün, uzun bağımlılıkları yakalar.' }],

    ['Self-Attention', 'Bir cümledeki her kelimenin diğer her kelimeyle ilişkisini ağırlıklı olarak hesaplayan mekanizma. "Kara" kelimesinin "tahta" yanında ne demek olduğunu bağlamdan çıkarır.',
      { savunma: 'Attention head\'leri farklı dilbilgisel ilişkileri öğrenir — interpretability\'nin bir yolu.' }],

    ['Pre-train / Fine-tune', 'BERT önce büyük korpusta dil modelini öğrenir (pre-train, milyarlarca token); sonra spesifik göreve küçük etiketli veriyle uyarlanır (fine-tune).',
      { savunma: 'Transfer learning sayesinde 2000 örnekle bile başarılı sınıflandırıcı çıkıyor — pre-train gradient\'i taşıyor.' }],

    ['Transfer Learning', 'Bir görevde öğrenilen genel bilginin başka göreve aktarılması. BERTurk\'ün Wikipedia\'dan öğrendiği Türkçe morfoloji bilgisi mail sınıflandırmaya transfer ediliyor.',
      { savunma: 'Sıfırdan eğitim için Türkçe\'de etiketli mail veri seti yok; transfer learning sayesinde küçük dataset yetti.' }],

    ['Tokenizer / WordPiece', 'Metni model için sayısal id\'lere çeviren bileşen. BERTurk WordPiece kullanır: bilinmeyen kelimeleri alt parçalara böler ("yapıyorduk" → "yap", "##ıyor", "##duk").',
      { savunma: 'Türkçe agglutinative; WordPiece morfemleri ayırarak OOV (out-of-vocabulary) sorununu en aza indirir.' }],

    ['Embedding', 'Kelime/token\'ın vektör temsili. BERT\'te 768 boyutlu öğrenilmiş vektörler — semantik olarak benzer kelimeler birbirine yakın olur.',
      { savunma: 'Embedding\'ler bağlamsal; "bank" kelimesi nehir kıyısı mı banka mı bağlama göre farklı vektör alır.' }],

    ['Softmax', 'Çıkış katmanında ham logit\'leri olasılık dağılımına (toplamı 1) çeviren fonksiyon. En yüksek olasılık tahmini, değeri confidence olur.',
      { savunma: 'Sigmoid binary için; multi-class\'ta softmax doğal seçim — sınıflar arası "rekabet" matematiksel olarak doğru yansıtılıyor.' }],

    ['Cross-Entropy Loss', 'Sınıflandırmada gerçek etiketle tahmin edilen olasılık arasındaki farkı ölçen kayıp fonksiyonu. Eğitim bunu minimize eder.',
      { savunma: 'MSE kullanmıyorum çünkü sınıflandırmada bu non-convex; cross-entropy log-likelihood\'a doğal eşlenik.' }],

    ['Learning Rate / AdamW', 'Modelin her adımda parametrelerini ne kadar değiştireceği (lr) + bunu uyarlayan optimizer (AdamW). Fine-tune\'da küçük lr (2e-5) tipik.',
      { savunma: 'Yüksek lr pre-train bilgisini bozar; düşük lr ile fine-tune sırasında "catastrophic forgetting" azalır.' }],

    ['Epoch / Batch', 'Eğitim verisinin tamamının bir kez işlenmesi: 1 epoch. Batch: verinin küçük bir alt grubu üzerinde gradient hesaplama.',
      { savunma: '3-5 epoch BERT fine-tune\'da yaygın; üstü overfitting riski.' }],

    ['Overfitting', 'Modelin eğitim verisini ezberleyip test verisinde başarısız olması. Validation loss yükselirken train loss düşüyorsa olur.',
      { savunma: 'Erken durdurma (early stopping) ve validation split ile izledim; gerçek test seti üzerinde 0.90 accuracy aldım.' }],

    ['TF-IDF', 'Term Frequency × Inverse Document Frequency — bir kelimenin dokümanda ne kadar önemli olduğunu ölçen klasik özellik çıkarımı. Sparse vektör üretir.',
      { savunma: 'Baseline model TF-IDF + LinearSVC; BERT\'in eklediği değeri görmek için tutuyorum — F1 farkı raporda var.' }],

    ['LinearSVC', 'Linear Support Vector Classifier — sklearn\'deki hızlı linear sınıflandırıcı. Yüksek boyutlu TF-IDF vektörlerinde iyi çalışır.',
      { savunma: 'Logistic regression\'a yakın; metin sınıflandırmada literature\'da güçlü baseline olduğu için seçtim.' }],

    ['Veri Artırma (Data Augmentation)', 'Eldeki veriyi sentetik olarak çoğaltma. MailMind\'da paraphrase ve back-translation kullanıldı — `mailler_augmented.csv`.',
      { savunma: 'Bazı sınıflarda örnek azdı (Kişisel, Spam), class imbalance\'ı düzeltmek için augmentation şart.' }],

    ['Back-Translation', 'Metni başka dile çevirip geri çevirerek paraphrase üretme. "Toplantı yarın" → İngilizce → Türkçe → "Yarın bir toplantımız var".',
      { savunma: 'EDA (basit synonym replacement) Türkçe morfolojide bozuk cümle üretiyor; back-translation gramatical sonuçlar verdi.' }],

    ['Class Imbalance', 'Bir sınıfta diğerlerine göre çok daha az örnek olması. Spam=199, Bildirim=600 gibi durumlarda model azınlık sınıfını kaçırma eğilimindedir.',
      { savunma: 'Çözüm: augmentation + class-weighted loss + macro F1 ile ölçüm (accuracy yanıltıcı olur).' }],
  ],
});

SECTIONS.push({
  title: '8. Değerlendirme Metrikleri',
  intro: 'Modelin başarısını anlatan rakamlar.',
  terms: [
    ['Accuracy', 'Doğru tahmin / toplam tahmin. MailMind classifier\'da 0.901. Class imbalance varsa yanıltıcı olabilir.',
      { savunma: 'Tek başına accuracy bakmıyorum; macro F1 de raporluyorum çünkü minority class\'lar dahil değerlendirme yapıyor.' }],

    ['Precision', 'Pozitif tahminlerin gerçekten pozitif olma oranı. "Spam dedim, gerçekten Spam mıydı?" sorusunun cevabı.',
      { savunma: 'Yüksek precision = az false positive; Spam kategorisinde precision önemli çünkü meşru mail Spam\'e düşmesin.' }],

    ['Recall (Duyarlılık)', 'Gerçek pozitiflerin ne kadarını yakaladığımız. "Tüm Spam mailleri yakaladım mı?" sorusunun cevabı.',
      { savunma: 'Yüksek recall = az false negative; Sağlık gibi kritik sınıflarda recall öncelikli çünkü kaçırmak istemiyoruz.' }],

    ['F1 Score', 'Precision ve recall\'un harmonik ortalaması. İkisinden biri çok düşükse F1 düşer; dengeli ölçüm sağlar.',
      { savunma: 'F1 = 2·P·R/(P+R) — geometric mean olsaydı tek düşük değer toplam patlardı; harmonik mean daha forgiving.' }],

    ['Macro F1', 'Tüm sınıfların F1\'lerinin basit ortalaması (her sınıf eşit ağırlıkta). Class imbalance\'ta gerçek başarıyı gösterir.',
      { savunma: 'Modelimde macro F1 = 0.884; bu yüksek-örnekli + düşük-örnekli sınıfların ortalama performansı — accuracy\'den daha dürüst.' }],

    ['Weighted F1', 'F1\'lerin sınıf sayısıyla ağırlıklı ortalaması. Çoğunluk sınıfını daha çok yansıtır.',
      { savunma: 'Production\'da hangi mail dağılımı çok geliyorsa onun performansı daha çok yansır — weighted F1 onu yakalar.' }],

    ['Confusion Matrix', 'Gerçek sınıf × tahmin edilen sınıf matrisi. Köşegen doğru tahminler; off-diagonal hatalar — modelin "neyi neyle karıştırdığını" gösterir.',
      { savunma: 'Confusion matrix\'te en büyük confusion İş/Acil ↔ Kişisel; bu ikisi semantically benzer, augmentation ile iyileşti.' }],

    ['Support', 'Test setinde her sınıftan kaç örnek olduğu. Az support\'lu sınıfta yüksek F1 olsa bile statistik güveni düşüktür.',
      { savunma: 'Spam support = 199; macro F1\'de aynı ağırlığa sahip ama small-sample variance olduğunu raporda belirtiyorum.' }],

    ['Normalize Confusion Matrix', 'Satır toplamına bölünmüş confusion matrix — yüzde olarak okumayı sağlar. Class imbalance\'ı görsel olarak nötralize eder.',
      { savunma: 'Ham sayı matriste çoğunluk sınıf domine eder; normalize edince her sınıfın iç dağılımını adil karşılaştırabiliyorum.' }],
  ],
});

SECTIONS.push({
  title: '9. MailMind\'a Özel Kavramlar',
  intro: 'Sadece bu projeye özgü isimler — kod review\'da karşına çıkarsa.',
  terms: [
    ['Sync Worker (MailboxSyncWorkerService)', 'Her saniye uyanıp ACTIVE mailbox hesaplarına INCREMENTAL sync job\'u açan + job\'u çalıştırıp yeni mailleri çeken arka plan servisi.',
      { savunma: 'Her hesap için ayrı cooldown (DONE 30sn, FAILED 1 saat) — failed hesap log spam etmesin.' }],

    ['AI Worker (AiWorkerService)', '2 saniyede bir PENDING AiAnalysis kaydı arayıp EmailAnalyzer\'a verir. Stuck recovery 60sn\'de bir takılı PROCESSING\'leri PENDING\'e döndürür.',
      { savunma: 'Worker crash\'lerinde recovery sayesinde analiz halen PROCESSING\'de kalıp kaybolmuyor; idempotent claim ile aynı analizi iki worker kapamıyor.' }],

    ['Outbox Worker', 'OutboxEvent tablosundan event tüketip ilgili side-effect\'leri (örn. MESSAGE_SYNCED → AiAnalysis create) çalıştıran worker. Transactional outbox pattern\'in tüketici tarafı.',
      { savunma: 'Direkt sync worker\'dan AI worker\'a çağrı yapsaydım dual-write yaşardım; outbox decoupling sağlıyor.' }],

    ['Reminder Scheduler', 'Dakikada bir ACTIVE Reminder\'lara bakıp `remindAt` geçenlere notification üreten cron servisi.',
      { savunma: 'Worker döngüsünden ayrı tutmamın sebebi: AI pipeline 2sn, reminder 60sn — gereksiz CPU yakmıyorum.' }],

    ['Google Calendar Push Worker', '30 saniyede bir PENDING CalendarEvent\'leri Google Calendar API\'ye push eden worker. Başarısızlıkta exponential backoff ile retry.',
      { savunma: 'Push direkt user request\'inde yapılsaydı user response\'u Google latency\'sine bağımlı olurdu; arka plana aldım.' }],

    ['MailClassifierService', 'NestJS tarafındaki FastAPI classifier istemcisi. HTTP üzerinden /classify çağırır; 2sn timeout, fail-soft.',
      { savunma: 'Classifier servisi düşse bile mail pipeline\'ı durmasın diye null fallback var; category=null kalır, AI yine çalışır.' }],

    ['EmailAnalyzer', 'AI pipeline\'ın kalbi. Maili Ollama\'ya gönderir, AnalysisResult\'ı Zod ile parse eder, sonuçtan Task/CalendarEvent/Reminder PROPOSED olarak yazar.',
      { savunma: 'Provider\'ı port arkasında tuttum (`AiProviderPort`); Ollama yarın OpenAI olabilir, analyzer hiç değişmez.' }],

    ['AnalysisResult VO', 'LLM çıktısının Zod ile validate edilmiş şeması. Summary, tasks[], calendarEvents[], reminders[], updates[] alanlarını içerir. Şema dışı çıktı reddedilir.',
      { savunma: 'Type safety + runtime validation — LLM "hayır şu da var" diye field eklerse Zod yakalar.' }],

    ['PROPOSED → APPROVED Akışı', 'AI\'nın çıkardığı her aksiyon önce PROPOSED durumunda yazılır; kullanıcı onay kutusundan onaylayınca durumu değişir. Onaylanmadan takvime/Görev listesine girmez.',
      { savunma: 'AI fully autonomous değil; "öneri-onay" döngüsü kullanıcı kontrolünü koruyor — human-in-the-loop.' }],

    ['categoryConfidence', 'Sınıflandırıcının verdiği güven skoru (0..1). UI\'da rozet olarak gösterilir (%91 güven). Kullanıcı manuel değiştirirse 1.0\'a çekilir.',
      { savunma: 'confidence=1 sentinel\'i "user override" anlamına geliyor; reclassify çağrısı bu kayıtları korur, model ezmez.' }],

    ['Domain Allowlist (Post-Processing)', 'Sınıflandırıcı kararını gönderici domain\'ine göre düzelten kural seti. apple.com, gmail.com gibi marka domain\'leri Spam etiketinden kurtarır.',
      { savunma: 'Küçük dataset\'le eğitilen model "logoyu görünce Spam dedi" diyebiliyor; allowlist ile bu hataları ucuz ve deterministik düzeltiyorum.' }],

    ['Spam Otomatik Yönlendirme', 'Yeni mail Spam sınıflandırılırsa folder=SPAM ile yazılır; INBOX\'ta gözükmez, AI analizi tetiklenmez.',
      { savunma: 'AI worker INBOX-only filter\'la zaten atlıyor; folder rerouting ek savunma katmanı.' }],

    ['Stuck Recovery', 'PROCESSING\'de takılı kalmış (worker crash\'ından dolayı) job\'ların belirli süre sonra PENDING\'e dönmesi. Hem AI hem outbox worker\'ında var.',
      { savunma: 'At-least-once delivery için recovery şart; idempotency ile birlikte exactly-once benzeri davranış çıkıyor.' }],

    ['RRULE Expansion (Frontend)', 'Calendar UI\'de tekrar eden etkinliklerin görünen ay penceresine yayılması. Backend tek satırda RRULE saklar; frontend her ay yeniden expand eder.',
      { savunma: 'DB\'de occurrence başına satır tutmuyorum; storage düşük, RRULE değişince single update yetiyor.' }],

    ['Strip Quoted Text', 'Reply zincirindeki alıntı (>) ve imza bloklarını temizleyen util. AI sadece yeni yazılan kısmı görür — duplicate calendar event\'i engeller.',
      { savunma: 'Eski mailler quote olarak gelmeseydi her Re:Re:Re: thread\'inde aynı toplantıyı 3 kez yaratırdım.' }],

    ['Event Matcher', 'AI "şu toplantı iptal" derse, hangi CalendarEvent\'i kastettiğini eşleyen servis. Title + tarih benzerliği üzerinden bulur.',
      { savunma: 'AI exact-id veremez (göremez); semantic matching yapıyorum, eşik altı ise "match yok" döner — yanlış event\'i iptal etmem.' }],
  ],
});

SECTIONS.push({
  title: '10. Frontend ve Genel',
  intro: 'Web tarafında geçen ufak kavramlar.',
  terms: [
    ['React', 'Component tabanlı UI kütüphanesi. State değişince component yeniden render edilir; declarative model.',
      { savunma: 'JSX ile markup + logic aynı yerde; Babel transformer ile prototip yaptım, prod\'a Vite build alacağım.' }],

    ['Vite', 'Modern build tool — dev\'de ES module + HMR (hot module replacement), prod\'da Rollup bundler.',
      { savunma: 'Webpack\'e göre dev başlangıcı çok hızlı; native ESM kullandığı için cold start saniyeler değil milisaniyeler.' }],

    ['REST API', 'Resource-oriented HTTP API tarzı. URL kaynak, HTTP method (GET/POST/PATCH/DELETE) eylem.',
      { savunma: 'GraphQL\'in over-fetching çözümüne ihtiyacım yok; basit REST + cursor pagination yeterli.' }],

    ['Polling vs WebSocket', 'Polling: belli aralıklarla "yeni şey var mı?" diye sormak. WebSocket: kalıcı bağlantıdan server push.',
      { savunma: 'Şu an polling (basit); büyük ölçeğe çıkarsa WebSocket / SSE eklemek modüler olduğu için kolay.' }],

    ['Cursor (Frontend Pagination)', 'Sonsuz scroll için "son gördüğüm kayıt id\'si" gönderip sıradakileri istemek. Offset gibi yavaşlamaz.',
      { savunma: 'Mail listesinde 10000 mail olsa bile sayfa sayfa cursor ile gezerken sorgu süresi sabit.' }],

    ['Toast (Bildirim)', 'Ekranın bir köşesinde geçici uyarı kutusu. UX olarak alert\'ten daha az invaziv.',
      { savunma: 'Kullanıcı eyleminin (gönderildi, hata) feedback\'ini doğal akışı bozmadan veriyor.' }],

    ['Modal', 'Sayfayı yarı şeffaf overlay\'le karartıp önüne küçük dialog açan UI deseni. Onay / form için kullanılır.',
      { savunma: 'Spam onayında native confirm() yerine in-app modal kullandım — tema ile uyumlu, brand consistent.' }],
  ],
});

SECTIONS.push({
  title: '11. Sana Sorulabilecek Sorular ve Kısa Cevaplar',
  intro: 'Savunmada sık çıkacak soru-cevap kalıpları. Sözlü cevap için ezber değil yön niteliğinde.',
  qa: [
    ['Neden modüler monolit, neden mikroservis değil?',
      'Tek geliştiriciyim, distributed transaction ve saga yükü 1 bitirme projesi için fazla. Modüler monolit hem bounded context disiplinini koruyor hem tek deploy birimi olarak ayağa kalkıyor; ileride bir modül büyürse zaten port arkasında olduğu için ayrıştırması kolay.'],

    ['Clean Architecture kullanmasaydın ne kaybederdin?',
      'Bağımlılık yönü tek-yönlü olmazdı: domain Prisma\'ya, controller business logic\'e karışırdı. Bir kütüphane değişince yarısını yeniden yazmam gerekirdi. Test edilebilirlik düşerdi — domain class\'larını mock\'suz test edemezdim.'],

    ['Neden BERT, neden BERTurk, neden multilingual BERT değil?',
      'Pre-train aynı dil domain\'inde olunca downstream task daha iyi. BERTurk Türkçe Wikipedia + OSCAR ile eğitilmiş; multilingual BERT 104 dil arasında bölünmüş kapasite. Karşılaştırma yaptım: BERTurk macro F1\'de 4-5 puan daha iyi.'],

    ['Neden lokal LLM (Ollama), neden OpenAI değil?',
      'Mail içeriği hassas — bulutta üçüncü partiye göndermek kullanıcı güveni açısından sorunlu. Lokal inference offline çalışır, API maliyeti yok. Trade-off: latency ve donanım ihtiyacı; bu kabul edilebilir.'],

    ['Confidence skorunu nasıl üretiyorsun?',
      'BERTurk son katmanda softmax veriyor; en yüksek olasılık değeri confidence. Manuel kullanıcı düzeltmesinde confidence=1.0 sentinel\'ine çekiyorum — sonraki reclassify\'ler bu kayıtları atlasın diye.'],

    ['Spam mail için ne yapıyorsun?',
      'Üç katman: (1) classifier "Spam" derse sync sırasında folder=SPAM olarak yazılır — INBOX\'ta gözükmez. (2) AI worker INBOX-only çalıştığı için Spam mailler için pahalı LLM çağrısı hiç yapılmaz. (3) Kullanıcı manuel "Spam" derse modal çıkar, onaylanırsa bekleyen analiz silinir ve PROPOSED öneriler CANCELLED\'a çekilir.'],

    ['Veri tabanında neden Prisma?',
      'TypeScript için type-safe ORM, schema-first, migration\'lı. Raw SQL yazsam tip güvenliği kaybolur; TypeORM legacy ve decorator-heavy. Prisma daha modern ve auto-complete deneyimi güçlü.'],

    ['IMAP yerine Gmail API kullansaydın?',
      'Gmail API sadece Gmail için çalışır; iCloud, Outlook, custom IMAP\'i de desteklemem gerek. IMAP standart protokol, tüm sağlayıcılar konuşuyor — provider-agnostic mimari için tercih.'],

    ['Outbox pattern olmasaydı ne olurdu?',
      'Sync worker yeni mail kaydederken AI analizini doğrudan çağırırdı. AI down ise mail kaydı başarısız sayılır ya da rollback gerekir. Dual-write problemi — outbox ile mail kaydı + event tek tx\'te yazılıyor, AI ayrı asenkron işleniyor.'],

    ['Refresh token rotation neden önemli?',
      'Çalınmış refresh token tek seferlik işe yarar. Saldırgan kullanırsa eski token invalidate olur; yasal kullanıcı bir sonraki refresh\'te 401 alır ve "şüpheli aktivite" tetiklenir — tüm session iptal edilir. Stolen token detection için OWASP\'in önerdiği yol.'],

    ['Test coverage durumun nedir?',
      'Critical path\'leri spec\'le kapsadım: email-analyzer.persist-filter (past-action), email-analyzer.updates (CANCEL/RESCHEDULE), email-analyzer.robustness (retry/idempotency), recurrence-detector, parse-ics. E2E testler ayrı `test/` klasöründe HTTP endpoint\'lere koşuyor.'],

    ['Veri augmentation yöntemin?',
      'İki yöntem: (1) Back-translation (TR→EN→TR) gramatik paraphrase üretti. (2) Synonym/template-based augmentation — özellikle Spam ve Kişisel gibi az örnekli sınıflarda kullandım. Toplam dataset 2044 örnek; orijinal + augmented.'],

    ['Model performansını nasıl ölçtün?',
      '80/20 train/test split. Test setinde accuracy 0.901, macro F1 0.884, weighted F1 0.901. Confusion matrix\'i normalize edip her sınıfın iç dağılımına baktım — İş/Acil ↔ Kişisel arasında confusion vardı, augmentation ile azaldı.'],

    ['Eğer accuracy %90 ama bir mail yanlış sınıflandırılırsa?',
      'Kullanıcı kategoriyi UI\'dan değiştirebilir; confidence=1.0 olur, sonraki reclassify\'lerde manuel düzeltme korunur. Bir hata sürekli yapılıyorsa o sınıfa augmentation ekleyip retrain yapılabilir.'],

    ['Recurring etkinlik nasıl çalışıyor?',
      'Backend RRULE\'i tek satırda saklar (örn. FREQ=WEEKLY;BYDAY=TU). Frontend görünen ay penceresine occurrence\'ları expand eder. Google Calendar push\'ta `recurrence: [RRULE:...]` doğrudan iletilir — Google native handle eder.'],

    ['Maillerden duplicate event üretme riskine karşı ne yaptın?',
      'strip-quoted util ile reply zincirindeki alıntıları AI\'dan saklıyorum; aynı toplantı 3 kez geçmiyor. Ayrıca event-matcher.service.ts AI\'nın CANCEL update\'lerini mevcut event\'lere title+tarih benzerliğiyle eşliyor.'],

    ['Worker neden in-process, neden BullMQ / Redis kullanmadın?',
      'Şu an 1 instance çalışıyor, queue overhead\'i gereksiz. Postgres advisory locks ve outbox table ile durable queue elde ettim; horizontal scale olursa BullMQ/Temporal\'a geçmek port arkasında kolay.'],
  ],
});

// ─── Build ────────────────────────────────────────────────────────────────
function buildDoc() {
  const children = [];

  // Kapak
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 2400, after: 200 },
      children: [t('MailMind', { size: 56, bold: true, color: NAVY })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 120 },
      children: [t('Terimler Sözlüğü', { size: 36, bold: true, color: ACCENT })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 1600 },
      children: [t('Savunma için her terimin sade açıklaması ve kısa savunma cümlesi', { size: 22, italics: true, color: SOFT })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [t('Gökhan Güçlü · 2026', { size: 22, color: MUTED })],
    }),
  );

  // İçindekiler
  children.push(
    new Paragraph({ pageBreakBefore: true, children: [t('')] }),
    h1('İçindekiler'),
  );
  SECTIONS.forEach((s) => {
    children.push(new Paragraph({
      spacing: { after: 60 },
      indent: { left: 240 },
      children: [t(s.title, { size: 22 })],
    }));
  });

  // Bölümler
  SECTIONS.forEach((s) => {
    children.push(new Paragraph({ pageBreakBefore: true, children: [t('')] }));
    children.push(h1(s.title));
    if (s.intro) children.push(intro(s.intro));

    if (s.terms) {
      s.terms.forEach(([name, def, opts]) => {
        term(name, def, opts || {}).forEach(par => children.push(par));
      });
    }
    if (s.qa) {
      s.qa.forEach(([q, a]) => {
        children.push(new Paragraph({
          spacing: { before: 180, after: 60 },
          children: [
            t('S: ', { size: 22, bold: true, color: RED }),
            t(q, { size: 22, bold: true, color: NAVY }),
          ],
        }));
        children.push(new Paragraph({
          spacing: { after: 100 },
          indent: { left: 240 },
          children: [
            t('C: ', { size: 22, bold: true, color: GREEN }),
            t(a, { size: 21 }),
          ],
        }));
      });
    }
  });

  const doc = new Document({
    creator: 'MailMind',
    title: 'MailMind — Terimler Sözlüğü',
    description: 'Bitirme sunumu savunmasında geçecek tüm terimlerin sade açıklaması ve kısa savunma cümleleri.',
    styles: { default: { document: { run: { font: FONT, size: 22 } } } },
    sections: [{
      properties: {},
      footers: {
        default: new Footer({
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              t('MailMind · Terimler Sözlüğü · Sayfa ', { size: 18, color: MUTED }),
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
  const out = path.join(__dirname, 'MailMind_Terimler_Sozlugu.docx');
  fs.writeFileSync(out, buf);
  console.log('✓ Yazıldı:', out, `(${(buf.length / 1024).toFixed(1)} KB)`);
}

main().catch((e) => { console.error('Hata:', e); process.exit(1); });
