/* eslint-disable */
// MailMind backend — "hiç bilmeyen birine" anlatım docx üretici.
// Çıktı: MailMind_Backend_Kolay_Anlatim.docx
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

function t(text, opts = {}) {
  return new TextRun({
    text, size: opts.size ?? 22, font: opts.font ?? FONT,
    color: opts.color, bold: opts.bold, italics: opts.italics,
  });
}
function p(text, opts = {}) {
  return new Paragraph({
    spacing: { after: opts.after ?? 120, before: opts.before ?? 0 },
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
function intro(text) {
  return new Paragraph({
    spacing: { after: 200, before: 40 },
    children: [t(text, { size: 22, italics: true, color: SOFT })],
  });
}
function folder(name) {
  return new Paragraph({
    spacing: { before: 180, after: 80 },
    children: [
      t('📁  ', { size: 22 }),
      t(name, { size: 21, font: MONO, bold: true, color: NAVY }),
    ],
  });
}
function file(name, desc) {
  return new Paragraph({
    spacing: { after: 70 },
    indent: { left: 360 },
    children: [
      t('• ', { size: 22, color: MUTED }),
      t(name, { size: 20, font: MONO, bold: true, color: NAVY }),
      t('  —  ', { size: 20, color: MUTED }),
      t(desc, { size: 21 }),
    ],
  });
}
function callout(text) {
  return new Paragraph({
    spacing: { before: 100, after: 200 },
    indent: { left: 240, right: 240 },
    children: [
      t('💡  ', { size: 22 }),
      t(text, { size: 21, italics: true, color: SOFT }),
    ],
  });
}

// Açıklamalar deliberately gündelik dilde. Hedef: hiç yazılım bilmeyen biri.
const SECTIONS = [
  {
    title: '1. Genel Bakış: Bu Backend Ne Yapıyor?',
    body: [
      'MailMind, kullanıcının e-postalarını okuyup yapay zeka yardımıyla bunlardan görev, takvim etkinliği ve hatırlatıcı çıkaran bir asistandır. "Backend" dediğimiz şey ise bütün bu işin sahne arkasında çalışan motorudur — kullanıcı bir butona basınca veya yeni bir mail gelince, perde arkasındaki bu motor görevini yapar.',
      'Bu rehber, motorun içindeki HER bir küçük parçanın ne işe yaradığını sade bir dille anlatıyor. Her klasör bir görev grubunu, her dosya da o görevin küçük bir parçasını temsil ediyor.',
      'Aşağıdaki şu mantıkla okumanı öneririm: her klasörün başında "burası ne için?" sorusunun cevabı, içinde de "bu küçük dosya ne yapıyor?" sorularının tek cümlelik karşılıkları var.',
    ],
  },

  {
    title: '2. Proje Kökü',
    intro: 'Tüm projenin başlangıç noktası. Burada kurulum dosyaları, ayarlar ve "bu projeyi nasıl çalıştırırım" bilgisi yer alır.',
    groups: [
      {
        folder: 'mailmind-api/',
        files: [
          ['package.json', 'Projenin kullandığı dış paketleri (hazır kütüphaneleri) listeleyen ve "şu komutu yazınca şu olsun" demek için kısayolların tutulduğu defter.'],
          ['package-lock.json', 'Yukarıdaki defterdeki paketlerin tam olarak hangi sürümünün kurulduğunu sabitleyen liste — bir başkası bilgisayarında kurduğunda da aynı şeyleri kurması için.'],
          ['tsconfig.json', 'Yazılım dilinin (TypeScript) nasıl davranacağını söyleyen ana ayar dosyası.'],
          ['tsconfig.build.json', 'Projeyi paketleyip teslim ederken test dosyalarını dışarıda bırakan ek ayar.'],
          ['nest-cli.json', 'Projenin iskeletini kuran "NestJS" aracının ayar dosyası — yeni dosya üretirken nasıl davransın diye söyler.'],
          ['eslint.config.mjs', 'Kodun yazım kurallarını (boşluklar, isimler, kötü alışkanlıklar) denetleyen otomatik öğretmen.'],
          ['Dockerfile.dev', 'Projeyi başkasının bilgisayarında hızlıca çalıştırabilmek için "kutuya koy" tarifi — geliştirme sürümü.'],
          ['docker-compose.yml', 'Birden fazla servisi (uygulama + veritabanı + sınıflandırıcı) tek komutla beraber ayağa kaldıran orkestra şefi.'],
          ['README.md', 'Projeyi yeni gören biri için "burada ne var, nasıl çalıştırırım" diyen kısa karşılama yazısı.'],
        ],
      },
    ],
  },

  {
    title: '3. src/ — Uygulamanın Beyni',
    intro: 'Asıl kodun bulunduğu klasör. Uygulama buradan başlar.',
    groups: [
      {
        folder: 'src/',
        files: [
          ['main.ts', 'Uygulamayı çalıştıran "açma tuşu" — başla, dinlemeye geç, hazır ol der.'],
          ['app.module.ts', 'Tüm modülleri (mail kutusu, takvim, AI, kullanıcı...) bir araya getiren ana iskelet.'],
          ['app.controller.ts', 'Tarayıcı ana sayfaya girdiğinde "evet ben buradayım" diyen küçük karşılama.'],
          ['app.service.ts', 'Yukarıdaki karşılamayı destekleyen yardımcı — şu an minik bir görev üstleniyor.'],
          ['health.controller.ts', '"Sistem ayakta mı?" sorusuna cevap veren nabız ölçer — izleme araçları bunu sorar.'],
        ],
      },
    ],
  },

  {
    title: '4. src/shared/ — Herkesin Ortak Kullandığı Şeyler',
    intro: 'Birden fazla yerde lazım olan ortak araçlar burada toplanmış.',
    groups: [
      {
        folder: 'src/shared/',
        files: [
          ['shared.module.ts', 'Bu klasördeki ortak araçları diğer modüllerin de kullanabilmesi için kapıyı açan dosya.'],
        ],
      },
      {
        folder: 'src/shared/infrastructure/prisma/',
        files: [
          ['prisma.module.ts', 'Veritabanına konuşan asistanı (Prisma) projenin her yerinden ulaşılabilir hâle getirir.'],
          ['prisma.service.ts', 'Veritabanına gerçek bağlantıyı kuran ve sorguları gönderen kişi.'],
        ],
      },
      {
        folder: 'src/shared/infrastructure/security/',
        files: [
          ['credential-cipher.ts', 'Kullanıcının mail şifrelerini kasaya koymadan önce kilitleyen, sonra ihtiyaç olunca açan güvenlik aleti.'],
        ],
      },
    ],
  },

  {
    title: '5. src/modules/iam/ — Kim Bu Kullanıcı?',
    intro: 'Kullanıcının kayıt olması, giriş yapması, "ben buyum" diye kanıtlaması ile ilgili her şey burada.',
    groups: [
      {
        folder: 'src/modules/iam/',
        files: [['iam.module.ts', 'Bu klasördeki tüm "kullanıcı işleri" parçalarını bir araya getiren iskelet.']],
      },
      {
        folder: 'src/modules/iam/application/',
        files: [
          ['iam-auth.service.ts', 'Kayıt ol, giriş yap, çıkış yap, oturum tazele gibi işlerin yapıldığı esas dosya.'],
          ['time.ts', '"Şimdi saat kaç?" sorusunu sorduran yardımcı — testlerde sahte saat verebilmek için ayrı tutuldu.'],
        ],
      },
      {
        folder: 'src/modules/iam/domain/',
        files: [['errors.ts', '"Şifre yanlış", "oturum süresi dolmuş" gibi hata mesajlarının kataloğu.']],
      },
      {
        folder: 'src/modules/iam/domain/entities/',
        files: [['session.entity.ts', 'Kullanıcı giriş yaptığında açılan "oturum" kaydının tanımı.']],
      },
      {
        folder: 'src/modules/iam/domain/value-objects/',
        files: [['email.vo.ts', 'E-posta adresinin geçerli olup olmadığını kontrol eden ve düzgün biçime getiren yardımcı.']],
      },
      {
        folder: 'src/modules/iam/infrastructure/persistence/',
        files: [
          ['iam-session.repository.prisma.ts', 'Oturumları (kullanıcı girişi kayıtlarını) veritabanına yazıp okuyan asistan.'],
          ['iam-user.repository.prisma.ts', 'Kullanıcıları veritabanına yazıp okuyan asistan.'],
        ],
      },
      {
        folder: 'src/modules/iam/infrastructure/security/',
        files: [
          ['jwt-issuer.service.ts', 'Giriş yapan kullanıcıya "bu sensin" diye damgalı bir bilet (token) üreten fırın.'],
          ['password-hasher.argon2.ts', 'Kullanıcının şifresini veritabanında düz okunmasın diye geri çevrilemez şekilde karıştıran makine.'],
        ],
      },
      {
        folder: 'src/modules/iam/presentation/http/',
        files: [
          ['iam-auth.controller.ts', '"/auth/login", "/auth/register" gibi internet adreslerine gelen istekleri karşılayan ön büro.'],
          ['jwt-access.guard.ts', 'Sadece giriş yapanın erişebileceği yerlerin kapısında "biletini görelim" diyen kontrolcü.'],
        ],
      },
    ],
    callout: 'Kısaca: Bir kullanıcı siteye girip "kayıt ol" / "giriş yap" yaptığında bu klasördeki dosyalar devreye girer.',
  },

  {
    title: '6. src/modules/mailbox/ — Mail Kutusu',
    intro: 'Kullanıcının Gmail / iCloud / Outlook hesabına bağlanıp mailleri okuyan, yeni gelenleri kaydeden, gönderim yapan büyük modül. Bu projenin kalbi.',
    groups: [
      {
        folder: 'src/modules/mailbox/',
        files: [
          ['mailbox.module.ts', 'Mail kutusuyla ilgili tüm dosyaları bir araya getiren iskelet.'],
          ['README.md', 'Bu klasörün özet açıklaması — okurken yön bulmak için.'],
        ],
      },
      {
        folder: 'src/modules/mailbox/application/',
        files: [
          ['mailbox-accounts.service.ts', 'Mail hesabı ekle, aktif et, sil; "ilk kez bağlandın, mailleri çekmeye başla" demek bu dosyanın işi.'],
          ['mailbox-messages.service.ts', 'Mailleri listele, ara, kategorisini değiştir, klasör değiştir (Spam\'e at vs.), özet üret işlemlerini yürüten esas dosya.'],
        ],
      },
      {
        folder: 'src/modules/mailbox/application/dto/',
        files: [
          ['activate-mailbox-account.dto.ts', '"Hesabı aktif et" isteğinde gelen verinin (host, port, şifre) doğru biçimde olup olmadığını kontrol eden form.'],
          ['create-mailbox-account.dto.ts', 'Yeni mail hesabı eklerken gelen verinin formu.'],
          ['list-messages.dto.ts', 'Mail listesi sorulurken "kaç tane, hangi sayfadan, hangi klasörden?" gibi parametrelerin formu.'],
          ['move-message.dto.ts', '"Bu maili şu klasöre taşı" isteğinin formu.'],
          ['send-message.dto.ts', 'Mail gönderirken (kime, konu, içerik) gelen verinin formu.'],
          ['update-category.dto.ts', '"Bu mailin kategorisini şuna değiştir" isteğinin formu.'],
        ],
      },
      {
        folder: 'src/modules/mailbox/application/ports/',
        files: [['mailbox-account.repository.ts', 'Veritabanına yazıp okurken hangi işlerin hangi şekilde yapılacağını söyleyen sözleşme — gerçek iş aşağıdaki Prisma dosyasında.']],
      },
      {
        folder: 'src/modules/mailbox/domain/entities/',
        files: [['mailbox-account.entity.ts', '"Mail hesabı" nesnesinin tanımı — hangi alanları olur, hangi kurallara uyar.']],
      },
      {
        folder: 'src/modules/mailbox/domain/errors/',
        files: [['mailbox.errors.ts', 'Mailbox\'a özgü hata mesajlarının (sunucuya bağlanılamadı, hesap pasif vb.) kataloğu.']],
      },
      {
        folder: 'src/modules/mailbox/domain/value-objects/',
        files: [['mail-provider.vo.ts', 'Hesabın türünü (Gmail / Outlook / genel IMAP) temsil eden küçük etiket.']],
      },
      {
        folder: 'src/modules/mailbox/infrastructure/',
        files: [['retry-policy.ts', 'Bir işlem başarısız olunca "ne kadar sonra tekrar dene?" sorusunun hesap yöntemi.']],
      },
      {
        folder: 'src/modules/mailbox/infrastructure/outbox/',
        files: [['outbox-worker.service.ts', 'Sistemde gelişen olayları (örn. "yeni mail geldi") sırayla işleyip ilgili yerlere (AI analizi gibi) haber salan dağıtıcı.']],
      },
      {
        folder: 'src/modules/mailbox/infrastructure/persistence/',
        files: [['mailbox-account.repository.prisma.ts', 'Mail hesaplarını veritabanına yazıp okuyan asistan (yukarıdaki sözleşmeyi gerçek hayata uygulayan).']],
      },
      {
        folder: 'src/modules/mailbox/infrastructure/providers/',
        files: [['mail-provider.interface.ts', 'IMAP/SMTP servislerinin uyacağı ortak şablon — "siz şu işleri yapabilmelisiniz" sözleşmesi.']],
      },
      {
        folder: 'src/modules/mailbox/infrastructure/providers/imap/',
        files: [
          ['imap.provider.ts', 'Gmail/iCloud/Outlook gibi mail sunucularına bağlanıp mailleri çeken esas çalışan dosya.'],
          ['imap.types.ts', 'Yukarıdaki dosyanın kullandığı veri tiplerinin (örn. "çekilmiş mail nasıl gözükür") tanımları.'],
        ],
      },
      {
        folder: 'src/modules/mailbox/infrastructure/providers/oauth/',
        files: [['google-token.service.ts', 'Google\'a bağlanırken kullanılan giriş anahtarının süresi dolmadan tazelenmesini sağlayan yardımcı.']],
      },
      {
        folder: 'src/modules/mailbox/infrastructure/providers/sync/',
        files: [['mailbox-sync-worker.service.ts', 'Her dakika çalışan ve "yeni mail var mı?" diye sunucuyu yoklayan, yeni gelenleri kaydedip sınıflandıran işçi.']],
      },
      {
        folder: 'src/modules/mailbox/infrastructure/smtp/',
        files: [['mailbox-smtp.service.ts', 'Mail GÖNDERME işini yapan dosya (okumak değil, yazmak).']],
      },
      {
        folder: 'src/modules/mailbox/presentation/',
        files: [
          ['mailbox.controller.ts', 'Mailbox\'la ilgili genel internet adreslerine gelen istekleri karşılayan ön büro.'],
          ['mailbox-accounts.controller.ts', '"Hesap ekle, çıkar, listele" isteklerini karşılayan ön büro.'],
          ['mailbox-messages.controller.ts', '"Mailleri listele, oku, sil, taşı" isteklerini karşılayan ön büro.'],
          ['mailbox-unified-messages.controller.ts', 'Birden fazla hesabı tek liste hâlinde gösteren ön büro — "tüm hesaplardaki mailler" görünümü.'],
        ],
      },
    ],
    callout: 'Mail gelir → sync worker yakalar → outbox haber salar → AI analiz eder → kullanıcı görür. Tüm bu zincir bu klasörde dönüyor.',
  },

  {
    title: '7. src/modules/ai/ — Yapay Zeka Beyni',
    intro: 'Maillerden özet çıkaran, görev/etkinlik öneren, "şu maile şöyle cevap yazabilirsin" diyen tüm yapay zekâ işlerinin yapıldığı klasör.',
    groups: [
      {
        folder: 'src/modules/ai/',
        files: [['ai.module.ts', 'Bu klasördeki AI parçalarını bir araya getiren iskelet.']],
      },
      {
        folder: 'src/modules/ai/application/',
        files: [
          ['ai-compose.service.ts', '"Bana bu maile cevap yaz" / "şu kişiye nazik bir mail yaz" gibi taslak yazım işini yapan.'],
          ['ai-proposals.service.ts', 'AI\'nın önerdiği görev/etkinlik/hatırlatıcıları kullanıcı onayladığında gerçek kayda dönüştüren.'],
          ['ai-stats.service.ts', '"AI kaç token kullandı, ne kadar sürdü, ne kadar başarılı?" sorularını cevaplayan rapor üreteci.'],
          ['ai-suggestions.service.ts', 'Kullanıcının onayını bekleyen tüm AI önerilerini bir araya getirip listeleyen.'],
          ['ai-worker.service.ts', 'Saniyede bir uyanıp "bekleyen analiz var mı?" diye soran, varsa başlatan işçi.'],
          ['email-analyzer.service.ts', 'Bir maili AI\'ya gönderip cevabını anlayan, sonuçtan görev/etkinlik/özet çıkarıp kaydeden ana motor.'],
          ['event-matcher.service.ts', 'AI "şu toplantı iptal" derse, hangi takvim etkinliğini kastettiğini bulan akıllı eşleştirici.'],
          ['recurrence-detector.service.ts', '"Her hafta", "her ay", "her Salı" gibi tekrar desenlerini metinden çıkaran dedektif.'],
          ['reminder-scheduler.service.ts', 'Her dakika çalışıp "vakti gelen hatırlatıcı var mı?" diye bakıp bildirim üreten saat.'],
        ],
      },
      {
        folder: 'src/modules/ai/application/dto/',
        files: [['compose-email.dto.ts', '"AI bana mail yazsın" isteğinde gelen verinin (ton, konu, kime) formu.']],
      },
      {
        folder: 'src/modules/ai/application/ports/',
        files: [['ai-provider.port.ts', 'AI motoruyla (Ollama, OpenAI vb.) konuşurken hangi soruların sorulabileceğini belirleyen sözleşme.']],
      },
      {
        folder: 'src/modules/ai/application/util/',
        files: [
          ['parse-ics.ts', 'Mail ekindeki takvim daveti dosyasını (.ics) okuyup "şu tarihte şu etkinlik var" diye çözen.'],
          ['strip-quoted.ts', 'Mail cevap zincirindeki "eski mailler" kısmını (> işaretliler ve imzaları) temizleyen — AI sadece yeni yazıyı görsün diye.'],
        ],
      },
      {
        folder: 'src/modules/ai/domain/entities/',
        files: [['ai-analysis.entity.ts', '"Bir mailin AI analizi" nesnesinin tanımı — hangi aşamada (bekliyor, işleniyor, bitti).']],
      },
      {
        folder: 'src/modules/ai/domain/errors/',
        files: [['ai.errors.ts', 'AI tarafında çıkabilecek hataların (model cevap vermedi, anlamsız JSON vb.) kataloğu.']],
      },
      {
        folder: 'src/modules/ai/domain/value-objects/',
        files: [['analysis-result.vo.ts', 'AI\'dan dönen cevabın şeklini (başlık, özet, görevler listesi) sıkı şekilde tanımlayan kalıp.']],
      },
      {
        folder: 'src/modules/ai/infrastructure/ollama/',
        files: [['ollama.provider.ts', 'Bilgisayarda lokal çalışan AI modeline (qwen2.5) bağlanıp soru-cevap yapan dosya.']],
      },
      {
        folder: 'src/modules/ai/infrastructure/persistence/',
        files: [['ai-analysis.repository.prisma.ts', 'AI analizlerinin veritabanına yazılıp okunmasını yapan asistan.']],
      },
      {
        folder: 'src/modules/ai/presentation/',
        files: [
          ['ai-analysis.controller.ts', '"Bu maili AI tekrar analiz etsin" gibi isteklere kapı açan ön büro.'],
          ['ai-compose.controller.ts', '"AI mail taslağı yazsın" isteklerini karşılayan ön büro.'],
          ['ai-proposals.controller.ts', '"AI\'nın önerisini onayladım" veya "reddettim" isteklerini karşılayan ön büro.'],
          ['ai-stats.controller.ts', '"AI istatistiklerini göster" sayfasına veri besleyen ön büro.'],
          ['ai-suggestions.controller.ts', 'Bekleyen AI önerilerini ön sayfaya gösteren liste kapısı.'],
        ],
      },
    ],
    callout: 'Bu klasör basitçe: "mail → AI → görev/özet/etkinlik" dönüşümünün yapıldığı yerdir.',
  },

  {
    title: '8. src/modules/mail-classifier/ — Mail Sınıflandırıcı',
    intro: 'Gelen mailin "İş", "Pazarlama", "Sağlık", "Spam" gibi hangi kategoriye girdiğini tahmin eden küçük modül. Asıl çalışan beyin Python tarafında ayrı bir servis; bu klasör sadece o servise telefon eden istemci.',
    groups: [
      {
        folder: 'src/modules/mail-classifier/',
        files: [
          ['mail-classifier.module.ts', 'Sınıflandırıcı istemcisini diğer modüllerin kullanabilmesi için açan kapı.'],
          ['mail-classifier.service.ts', 'Python servisine "bu maili sınıflandırır mısın?" diye soran ve cevabını alıp gerekirse domain bilgisiyle düzelten dosya.'],
        ],
      },
    ],
  },

  {
    title: '9. src/modules/calendar/ — Takvim',
    intro: 'AI\'nın çıkardığı veya kullanıcının manuel girdiği takvim etkinliklerinin tutulduğu modül.',
    groups: [
      {
        folder: 'src/modules/calendar/',
        files: [['calendar.module.ts', 'Takvim parçalarını bir araya getiren iskelet.']],
      },
      {
        folder: 'src/modules/calendar/application/',
        files: [['calendar.service.ts', 'Etkinlik oluştur, güncelle, sil; ayrıca Google Takvim\'e gönderilmesi için sıraya koy.']],
      },
      {
        folder: 'src/modules/calendar/application/dto/',
        files: [
          ['create-calendar-event.dto.ts', '"Yeni etkinlik ekle" isteğindeki verinin (başlangıç, bitiş, tekrar kuralı) formu.'],
          ['update-calendar-event.dto.ts', '"Bu etkinliği düzenle" isteğindeki verinin formu.'],
        ],
      },
      {
        folder: 'src/modules/calendar/presentation/',
        files: [['calendar.controller.ts', 'Takvim ile ilgili "listele, ekle, düzenle, sil" isteklerini karşılayan ön büro.']],
      },
    ],
  },

  {
    title: '10. src/modules/tasks/ — Görevler',
    intro: 'Maillerden çıkarılan veya kullanıcının manuel eklediği yapılacaklar listesi.',
    groups: [
      {
        folder: 'src/modules/tasks/',
        files: [['tasks.module.ts', 'Görev parçalarını bir araya getiren iskelet.']],
      },
      {
        folder: 'src/modules/tasks/application/',
        files: [['tasks.service.ts', 'Görev oluştur, güncelle, tamamla, sil işlerinin yapıldığı dosya.']],
      },
      {
        folder: 'src/modules/tasks/application/dto/',
        files: [
          ['create-task.dto.ts', 'Yeni görev için "başlık, son tarih, öncelik" formunun tanımı.'],
          ['update-task.dto.ts', '"Bu görevin durumu değişti" gibi düzenlemelerin formu.'],
        ],
      },
      {
        folder: 'src/modules/tasks/presentation/',
        files: [['tasks.controller.ts', 'Görevlerle ilgili istekleri karşılayan ön büro.']],
      },
    ],
  },

  {
    title: '11. src/modules/reminders/ — Hatırlatıcılar',
    intro: '"Şu vakit bana hatırlat" tipinde küçük zaman uyarıları.',
    groups: [
      {
        folder: 'src/modules/reminders/',
        files: [['reminders.module.ts', 'Hatırlatıcı parçalarını bir araya getiren iskelet.']],
      },
      {
        folder: 'src/modules/reminders/application/',
        files: [['reminders.service.ts', 'Hatırlatıcı oluştur, güncelle, sil ve "vakti gelenleri bul" işleri.']],
      },
      {
        folder: 'src/modules/reminders/application/dto/',
        files: [
          ['create-reminder.dto.ts', 'Yeni hatırlatıcı için verinin (başlık, zaman, tekrar) formu.'],
          ['update-reminder.dto.ts', 'Var olan hatırlatıcının düzenlenmesi için form.'],
        ],
      },
      {
        folder: 'src/modules/reminders/presentation/',
        files: [['reminders.controller.ts', 'Hatırlatıcı isteklerini karşılayan ön büro.']],
      },
    ],
  },

  {
    title: '12. src/modules/drafts/ — Taslaklar',
    intro: 'Kullanıcı bir mail yazarken, kaybolmasın diye otomatik olarak ara ara kaydedilen taslaklar.',
    groups: [
      {
        folder: 'src/modules/drafts/',
        files: [['drafts.module.ts', 'Taslak parçalarını bir araya getiren iskelet.']],
      },
      {
        folder: 'src/modules/drafts/application/',
        files: [['drafts.service.ts', 'Taslağı kaydet, listele, sil işlerini yapan dosya.']],
      },
      {
        folder: 'src/modules/drafts/application/dto/',
        files: [['save-draft.dto.ts', '"Bu taslağı kaydet" isteğindeki verinin formu.']],
      },
      {
        folder: 'src/modules/drafts/presentation/',
        files: [['drafts.controller.ts', 'Taslak işlemlerini karşılayan ön büro.']],
      },
    ],
  },

  {
    title: '13. src/modules/integrations/ — Dış Dünyaya Bağlantılar',
    intro: 'Google gibi dış servislere açılan kapılar burada. Şu an esas iş Google Calendar entegrasyonu.',
    groups: [
      {
        folder: 'src/modules/integrations/',
        files: [['integrations.module.ts', 'Tüm dış servis parçalarını bir araya getiren iskelet.']],
      },
      {
        folder: 'src/modules/integrations/application/',
        files: [
          ['google-account.service.ts', 'Kullanıcının bağladığı Google hesabını listeler, sökmesine izin verir.'],
          ['google-calendar.service.ts', 'Google Takvim\'e "etkinlik ekle, düzenle, sil" çağrılarını yapan dosya.'],
          ['google-calendar-push.worker.ts', '30 saniyede bir uyanıp "Google\'a iletmem gereken yeni etkinlik var mı?" diye soran işçi.'],
          ['google-oauth.service.ts', 'Kullanıcının Google hesabıyla giriş yapmasını sağlayan kapı (yetki alma süreci).'],
        ],
      },
      {
        folder: 'src/modules/integrations/presentation/',
        files: [['google-oauth.controller.ts', '"Google ile bağlan" butonunun arkasındaki ön büro.']],
      },
    ],
  },

  {
    title: '14. src/modules/notifications/ — Bildirimler',
    intro: 'Kullanıcıya "şu etkinlik yaklaşıyor" gibi uyarıları üretip listeleyen modül.',
    groups: [
      {
        folder: 'src/modules/notifications/',
        files: [['notifications.module.ts', 'Bildirim parçalarını bir araya getiren iskelet.']],
      },
      {
        folder: 'src/modules/notifications/application/',
        files: [['notifications.service.ts', 'Bildirim oluştur, listele, "okundu" işaretle, sil işleri.']],
      },
      {
        folder: 'src/modules/notifications/presentation/',
        files: [['notifications.controller.ts', 'Bildirim isteklerini karşılayan ön büro.']],
      },
    ],
  },

  {
    title: '15. prisma/ — Veritabanı Şeması',
    intro: 'Veritabanında hangi tabloların olduğu, hangi alanların bulunduğu BURADA yazıyor. Veriyi nereye nasıl koyacağımızın tek kaynağı.',
    groups: [
      {
        folder: 'prisma/',
        files: [['schema.prisma', 'Tüm tabloların (kullanıcı, mail, görev, etkinlik...) tek bir dosyada tarifi.']],
      },
      {
        folder: 'prisma/migrations/',
        files: [
          ['<tarih>_<isim>/migration.sql', 'Her klasör, veritabanı yapısında yapılan bir değişikliği saklar — sırayla uygulanır ve geriye dönük tarihçe oluşturur.'],
          ['migration_lock.toml', '"Bu proje PostgreSQL kullanıyor" bilgisini sabitleyen küçük kilit.'],
        ],
      },
    ],
    callout: 'Veritabanı yapısı değişecekse, kod değil burası önce değişir.',
  },

  {
    title: '16. ml/ — Mail Sınıflandırıcı Beyni (Python)',
    intro: 'NestJS\'ten ayrı, Python ile yazılmış küçük bir servis. "Bu mail spam mi, iş mi, sağlık mı?" sorularına eğitilmiş bir model üzerinden cevap veriyor.',
    groups: [
      {
        folder: 'ml/',
        files: [
          ['server.py', 'Python servisinin "açma tuşu" — sınıflandırma isteklerini karşılayan FastAPI uygulaması.'],
          ['requirements.txt', 'Python tarafında kullanılan hazır kütüphanelerin listesi.'],
          ['Dockerfile', 'Python servisini bir kutuya koyup başkasının bilgisayarında çalıştırılabilir hâle getiren tarif.'],
          ['mailler.csv', 'Modelin öğrenmesi için kullanılan etiketli mail örnekleri.'],
          ['mailler_augmented.csv', 'Yetersiz veriyi artırmak için sentetik olarak üretilmiş ek örnekler.'],
          ['smoke_test.py', 'Servis ayağa kalkınca "düzgün çalışıyor mu?" diye kısa kontrol yapan test.'],
          ['confusion_matrix_advanced.png', 'Modelin hangi sınıflarda ne kadar yanıldığını gösteren görsel — rapora konuyor.'],
        ],
      },
      {
        folder: 'ml/mail_classifier_model/',
        files: [['(içindekiler)', 'Eski, basit modelin (TF-IDF + LinearSVC) eğitilmiş hâli — yedek/başlangıç modeli.']],
      },
      {
        folder: 'ml/mail_classifier_bert_model/',
        files: [['(içindekiler)', 'Asıl kullanılan, daha güçlü BERTurk modelinin Python kod dosyaları.']],
      },
      {
        folder: 'ml/model_bert_10/final/',
        files: [['(içindekiler)', 'BERTurk modelinin eğitim sonrası kaydedilmiş ağırlık dosyaları — esas "öğrenmiş beyin".']],
      },
      {
        folder: 'ml/model_result/',
        files: [
          ['classification_report.json', 'Modelin her sınıfta ne kadar başarılı olduğunun (precision, recall, F1) raporu.'],
          ['classification_report.csv', 'Aynı raporun tablo (Excel\'de açılabilir) hâli.'],
          ['confusion_matrix_normalized.png', 'Modelin nerede yanıldığını yüzde olarak gösteren ısı haritası.'],
          ['confusion_matrix_raw.csv', 'Aynı haritanın ham sayı tablosu hâli.'],
          ['model_comparison_metrics.json', 'Eski model vs yeni model karşılaştırma rakamları.'],
          ['model_comparison_metrics.csv', 'Aynı karşılaştırmanın tablo hâli.'],
          ['model_comparison_f1_macro.png', '"Hangi model daha iyi?" sorusunu görsel olarak gösteren bar grafiği.'],
          ['per_class_f1.png', 'Her sınıfın başarı skoru (F1) görseli.'],
        ],
      },
    ],
  },

  {
    title: '17. eval/, scripts/, test/ — Yardımcı Klasörler',
    intro: 'Geliştirme sırasında işe yarayan ama günlük çalışmada doğrudan kullanılmayan ek araçlar.',
    groups: [
      {
        folder: 'eval/',
        files: [['(içindekiler)', 'Modelin başarısını ölçmek, farklı modelleri kıyaslamak için tek seferlik koşturulan script\'ler.']],
      },
      {
        folder: 'scripts/',
        files: [['(içindekiler)', 'Geliştirici için "şunu hızlıca yap" tarzı yardımcı script\'ler (veritabanı hazırlama, hesap aktivasyon debug vb.).']],
      },
      {
        folder: 'test/',
        files: [
          ['*.e2e-spec.ts', 'Uçtan uca testler — sanki gerçek bir kullanıcı gibi istek gönderip cevap doğru mu kontrol eder.'],
          ['jest-e2e.json', 'Testlerin nasıl çalıştırılacağını söyleyen küçük ayar dosyası.'],
        ],
      },
    ],
    callout: 'Bu klasörler olmasa da uygulama çalışır; ama olmadan iyi çalıştığından emin olamayız.',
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
      children: [t('Hiç Bilmeyen Birine', { size: 36, bold: true, color: ACCENT })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 2000 },
      children: [t('Klasör ve Dosya Rehberi — Sade Anlatım', { size: 24, italics: true, color: SOFT })],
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

    if (s.body) {
      s.body.forEach((para) => children.push(p(para, { after: 160 })));
      return;
    }
    if (s.intro) children.push(intro(s.intro));
    s.groups.forEach((g) => {
      children.push(folder(g.folder));
      g.files.forEach(([name, desc]) => children.push(file(name, desc)));
    });
    if (s.callout) children.push(callout(s.callout));
  });

  const doc = new Document({
    creator: 'MailMind',
    title: 'MailMind Backend — Hiç Bilmeyen Birine Anlatım',
    description: 'Backend\'in her dosyasını teknik jargon kullanmadan gündelik dille açıklayan rehber.',
    styles: { default: { document: { run: { font: FONT, size: 22 } } } },
    sections: [{
      properties: {},
      footers: {
        default: new Footer({
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              t('MailMind Backend — Sade Anlatım · Sayfa ', { size: 18, color: MUTED }),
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
  const out = path.join(__dirname, 'MailMind_Backend_Kolay_Anlatim.docx');
  fs.writeFileSync(out, buf);
  console.log('✓ Yazıldı:', out, `(${(buf.length / 1024).toFixed(1)} KB)`);
}

main().catch((e) => { console.error('Hata:', e); process.exit(1); });
