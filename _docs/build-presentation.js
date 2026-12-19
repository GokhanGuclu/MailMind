/* eslint-disable */
// MailMind sunum üretici — 19 slayt, 16:9, web v1 temasında.
const PptxGenJS = require('pptxgenjs');
const path = require('path');
const fs = require('fs');

const HERE = __dirname;
const out = path.join(HERE, 'MailMind_Sunum.pptx');

const pptx = new PptxGenJS();
pptx.layout = 'LAYOUT_WIDE'; // 13.33 x 7.5 inch (16:9)
pptx.title = 'MailMind — Backend Odaklı Sunum';
pptx.author = 'Gökhan Güçlü';
pptx.subject = 'MailMind: AI Destekli Mail Yönetim Sistemi';

// ─── Tema ─────────────────────────────────────────────────────────────────
const NAVY = '1F3A5F';        // primary
const NAVY_DARK = '14283F';
const ACCENT = '2E75B6';       // secondary
const ACCENT_SOFT = '4A8FCB';
const BG = 'FFFFFF';
const BG_SOFT = 'F2F6FA';
const FG = '202327';
const FG_MUTED = '595959';
const FG_SUBTLE = '8A8E94';
const DANGER = 'C0392B';
const SUCCESS = '2E7D5B';

const FONT_HEAD = 'Cambria';
const FONT_BODY = 'Calibri';
const FONT_MONO = 'Consolas';

// Slayt boyutları (inch)
const W = 13.33;
const H = 7.5;

// ─── Layout helpers ────────────────────────────────────────────────────────
function bgFill(slide, fill = BG) {
  slide.background = { color: fill };
}

// Üst başlık + ince alt çizgi
function header(slide, title, kicker) {
  // Üst sol kicker (kategori)
  if (kicker) {
    slide.addText(kicker.toUpperCase(), {
      x: 0.6, y: 0.35, w: 8, h: 0.3,
      fontFace: FONT_BODY, fontSize: 11, bold: true,
      color: ACCENT, charSpacing: 2,
    });
  }
  slide.addText(title, {
    x: 0.6, y: kicker ? 0.62 : 0.5, w: 12.13, h: 0.8,
    fontFace: FONT_HEAD, fontSize: 32, bold: true, color: NAVY,
  });
  // İnce vurgu çizgisi başlığın solunda
  slide.addShape('rect', {
    x: 0.6, y: 1.5, w: 0.5, h: 0.05, fill: { color: ACCENT }, line: { color: ACCENT },
  });
}

function footer(slide, pageNum, total) {
  // Sol alt: marka
  slide.addText('MailMind · AI Destekli Mail Yönetim Sistemi', {
    x: 0.6, y: 7.05, w: 8, h: 0.3,
    fontFace: FONT_BODY, fontSize: 9, color: FG_SUBTLE,
  });
  // Sağ alt: sayfa numarası
  if (pageNum) {
    slide.addText(`${pageNum} / ${total}`, {
      x: 11.5, y: 7.05, w: 1.2, h: 0.3,
      fontFace: FONT_BODY, fontSize: 9, color: FG_SUBTLE, align: 'right',
    });
  }
}

// Sol şerit (dark accent bar) — markalaşma motifi
function leftStripe(slide, color = NAVY) {
  slide.addShape('rect', { x: 0, y: 0, w: 0.18, h: H, fill: { color }, line: { color } });
}

// Bullet list yardımcısı
function bullets(slide, items, opts = {}) {
  const x = opts.x ?? 0.7;
  const y = opts.y ?? 1.85;
  const w = opts.w ?? 12;
  const h = opts.h ?? 4.8;
  const fontSize = opts.fontSize ?? 15;
  slide.addText(items.map((t) => ({
    text: typeof t === 'string' ? t : t.text,
    options: {
      bullet: { type: 'bullet', code: '25A0' }, // ▪
      paraSpaceAfter: 6,
      indentLevel: typeof t === 'object' && t.indent ? t.indent : 0,
      bold: typeof t === 'object' ? !!t.bold : false,
      color: typeof t === 'object' && t.color ? t.color : FG,
    },
  })), {
    x, y, w, h,
    fontFace: FONT_BODY, fontSize, color: FG,
    valign: 'top',
  });
}

// Vurgu kutu (renkli bg, başlık + paragraf)
function callout(slide, x, y, w, h, title, body, color = ACCENT) {
  slide.addShape('roundRect', {
    x, y, w, h, rectRadius: 0.08,
    fill: { color: BG_SOFT }, line: { color: color, width: 1 },
  });
  slide.addText(title, {
    x: x + 0.2, y: y + 0.15, w: w - 0.4, h: 0.4,
    fontFace: FONT_HEAD, fontSize: 14, bold: true, color: color,
  });
  slide.addText(body, {
    x: x + 0.2, y: y + 0.55, w: w - 0.4, h: h - 0.7,
    fontFace: FONT_BODY, fontSize: 12, color: FG, valign: 'top',
  });
}

// Tag chip
function chip(slide, x, y, text, color = ACCENT) {
  const w = 0.18 + text.length * 0.085;
  slide.addShape('roundRect', {
    x, y, w, h: 0.32, rectRadius: 0.16,
    fill: { color: color }, line: { color: color },
  });
  slide.addText(text, {
    x, y, w, h: 0.32,
    fontFace: FONT_BODY, fontSize: 10, bold: true, color: 'FFFFFF',
    align: 'center', valign: 'middle',
  });
  return w;
}

let pageCounter = 0;
const TOTAL = 19;

// ═════════════════════════════════════════════════════════════════════════
// SLAYT 1 — KAPAK
// ═════════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  bgFill(s, NAVY_DARK);

  // Üst dekorasyon: diagonal vurgular
  s.addShape('rect', { x: 0, y: 0, w: W, h: 0.12, fill: { color: ACCENT }, line: { color: ACCENT } });
  s.addShape('rect', { x: 0, y: H - 0.12, w: W, h: 0.12, fill: { color: ACCENT }, line: { color: ACCENT } });

  // Sol üst kicker
  s.addText('LİSANS BİTİRME PROJESİ · BAHAR DÖNEMİ', {
    x: 0.8, y: 1.0, w: 10, h: 0.35,
    fontFace: FONT_BODY, fontSize: 12, bold: true,
    color: ACCENT_SOFT, charSpacing: 3,
  });

  // Ana logo/başlık
  s.addText('MailMind', {
    x: 0.8, y: 1.7, w: 12, h: 1.6,
    fontFace: FONT_HEAD, fontSize: 96, bold: true, color: 'FFFFFF',
  });

  // Alt başlık
  s.addText('AI Destekli Mail Yönetim Sistemi', {
    x: 0.8, y: 3.4, w: 12, h: 0.6,
    fontFace: FONT_HEAD, fontSize: 28, italic: true, color: ACCENT_SOFT,
  });

  // İnce ayırıcı
  s.addShape('rect', { x: 0.8, y: 4.3, w: 1.5, h: 0.04, fill: { color: ACCENT }, line: { color: ACCENT } });

  // Tek satır iddia
  s.addText('Yerel LLM ve fine-tune BERTurk ile öneri-onay tabanlı, modüler monolit mimaride mail istemcisi', {
    x: 0.8, y: 4.5, w: 11.5, h: 0.9,
    fontFace: FONT_BODY, fontSize: 16, color: 'D5E1F0',
  });

  // Hazırlayan / Danışman blokları (sağ alt)
  s.addText('HAZIRLAYAN', {
    x: 0.8, y: 6.0, w: 4, h: 0.25,
    fontFace: FONT_BODY, fontSize: 10, bold: true, color: ACCENT_SOFT, charSpacing: 2,
  });
  s.addText('Gökhan Güçlü', {
    x: 0.8, y: 6.25, w: 5, h: 0.35,
    fontFace: FONT_HEAD, fontSize: 18, bold: true, color: 'FFFFFF',
  });
  s.addText('222201339', {
    x: 0.8, y: 6.6, w: 5, h: 0.25,
    fontFace: FONT_MONO, fontSize: 12, color: ACCENT_SOFT,
  });

  s.addText('DANIŞMAN', {
    x: 7.5, y: 6.0, w: 4, h: 0.25,
    fontFace: FONT_BODY, fontSize: 10, bold: true, color: ACCENT_SOFT, charSpacing: 2,
  });
  s.addText('Doç. Dr. Bekir Parlak', {
    x: 7.5, y: 6.25, w: 5.2, h: 0.35,
    fontFace: FONT_HEAD, fontSize: 18, bold: true, color: 'FFFFFF',
  });

  pageCounter = 1;
}

// ═════════════════════════════════════════════════════════════════════════
// SLAYT 2 — PROBLEM
// ═════════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  bgFill(s);
  leftStripe(s);
  header(s, 'Problem: Mail bir veri yığını, dikkat ise kıt kaynak', 'Motivasyon');

  // Sol: 3 stat callout
  const stats = [
    { num: '120+', label: 'Bir bilgi çalışanının günde aldığı ortalama mail sayısı' },
    { num: '%28', label: 'Bu maillerin gerçekten okunup işleme alınma oranı' },
    { num: '23 dk', label: 'Bir bildirimden sonra odağa geri dönüş süresi' },
  ];
  for (let i = 0; i < stats.length; i++) {
    const y = 2 + i * 1.55;
    s.addShape('rect', { x: 0.7, y, w: 0.04, h: 1.3, fill: { color: ACCENT }, line: { color: ACCENT } });
    s.addText(stats[i].num, {
      x: 0.9, y, w: 2.4, h: 0.8,
      fontFace: FONT_HEAD, fontSize: 44, bold: true, color: NAVY,
    });
    s.addText(stats[i].label, {
      x: 3.35, y: y + 0.15, w: 4, h: 1.1,
      fontFace: FONT_BODY, fontSize: 13, color: FG_MUTED, valign: 'top',
    });
  }

  // Sağ panel — "Klasik mail istemcisinin yapamadıkları"
  s.addShape('roundRect', {
    x: 8, y: 1.85, w: 4.73, h: 4.7, rectRadius: 0.1,
    fill: { color: BG_SOFT }, line: { color: ACCENT, width: 1 },
  });
  s.addText('Klasik istemcide eksik kalan', {
    x: 8.2, y: 2.05, w: 4.4, h: 0.35,
    fontFace: FONT_HEAD, fontSize: 14, bold: true, color: ACCENT,
  });
  const lacks = [
    'Maildeki görev/randevu manuel takvime aktarılır',
    'Spam dışı kategoriler (fatura, sosyal, eğitim) yok',
    'Doğal dil araması: yalnız konu + gönderen taranır',
    '"Bana yarın 14:00\'te hatırlat" gibi niyetler işlenmez',
    'Veri yabancı bulutta — kurumsal gizlilik kaygısı',
  ];
  bullets(s, lacks, { x: 8.3, y: 2.5, w: 4.3, h: 3.9, fontSize: 12 });

  footer(s, ++pageCounter, TOTAL);
}

// ═════════════════════════════════════════════════════════════════════════
// SLAYT 3 — ÇÖZÜM
// ═════════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  bgFill(s);
  leftStripe(s);
  header(s, 'MailMind: maili yalnız taşımaz, anlamlandırır', 'Çözüm');

  // 3 sütunlu pillar grid
  const cards = [
    {
      title: 'Otomatik Kategorizasyon',
      body: 'Fine-tune edilmiş BERTurk modeli 10 sınıfta etiketler: İş/Acil, Fatura, Pazarlama, Spam, Eğitim, Sağlık, ...',
      icon: '⊕',
    },
    {
      title: 'LLM Aksiyon Çıkarımı',
      body: 'Yerel Ollama (qwen2.5) maili okur ve Task, CalendarEvent, Reminder önerileri üretir. ICS davetleri deterministik parse edilir.',
      icon: '⌘',
    },
    {
      title: 'İnsan-Onaylı Akış',
      body: 'AI çıktısı doğrudan uygulanmaz. PROPOSED → APPROVED/REJECTED. Kullanıcı kontrolde, model hatası kullanıcıyı bağlamaz.',
      icon: '✓',
    },
  ];

  const cardW = 3.95;
  const gap = 0.25;
  const startX = 0.6;
  const cardY = 1.95;

  for (let i = 0; i < cards.length; i++) {
    const x = startX + i * (cardW + gap);
    s.addShape('roundRect', {
      x, y: cardY, w: cardW, h: 4.5, rectRadius: 0.12,
      fill: { color: BG_SOFT }, line: { color: ACCENT_SOFT, width: 1 },
    });
    // Üst renkli çubuk
    s.addShape('roundRect', {
      x, y: cardY, w: cardW, h: 0.5, rectRadius: 0.12,
      fill: { color: NAVY }, line: { color: NAVY },
    });
    s.addShape('rect', {
      x, y: cardY + 0.3, w: cardW, h: 0.2,
      fill: { color: NAVY }, line: { color: NAVY },
    });
    s.addText(cards[i].icon, {
      x: x + 0.3, y: cardY + 0.05, w: 0.6, h: 0.4,
      fontFace: FONT_HEAD, fontSize: 22, bold: true, color: 'FFFFFF',
      align: 'center', valign: 'middle',
    });
    s.addText(`0${i + 1}`, {
      x: x + cardW - 0.7, y: cardY + 0.05, w: 0.5, h: 0.4,
      fontFace: FONT_MONO, fontSize: 14, bold: true, color: ACCENT_SOFT,
      align: 'right', valign: 'middle',
    });
    s.addText(cards[i].title, {
      x: x + 0.25, y: cardY + 0.75, w: cardW - 0.5, h: 0.85,
      fontFace: FONT_HEAD, fontSize: 18, bold: true, color: NAVY,
    });
    s.addText(cards[i].body, {
      x: x + 0.25, y: cardY + 1.7, w: cardW - 0.5, h: 2.5,
      fontFace: FONT_BODY, fontSize: 13, color: FG, valign: 'top',
    });
  }

  // Alt iddia
  s.addText('Tek cümlede: "Maili gönderen başkası, yöneten sistem değil — sen.', {
    x: 0.6, y: 6.7, w: 12, h: 0.35,
    fontFace: FONT_BODY, fontSize: 12, italic: true, color: FG_MUTED,
  });

  footer(s, ++pageCounter, TOTAL);
}

// ═════════════════════════════════════════════════════════════════════════
// SLAYT 4 — SİSTEM MİMARİSİ (üst seviye)
// ═════════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  bgFill(s);
  leftStripe(s);
  header(s, 'Sistem Mimarisi: Üst Seviye Bakış', 'Mimari');

  // Üç katman: Client / API / Servisler
  // KATMAN 1: Client (tek frontend kutusu)
  s.addShape('roundRect', { x: 0.7, y: 1.85, w: 11.93, h: 1.0, rectRadius: 0.08,
    fill: { color: BG_SOFT }, line: { color: ACCENT_SOFT, width: 1 } });
  s.addText('İSTEMCİ KATMANI', { x: 0.85, y: 1.9, w: 3, h: 0.3,
    fontFace: FONT_BODY, fontSize: 10, bold: true, color: ACCENT, charSpacing: 2 });
  s.addShape('roundRect', { x: 3.85, y: 2.2, w: 5.65, h: 0.55, rectRadius: 0.08,
    fill: { color: 'FFFFFF' }, line: { color: ACCENT, width: 1.5 } });
  s.addText('Frontend (Web + Mobil)', { x: 3.85, y: 2.22, w: 5.65, h: 0.3,
    fontFace: FONT_HEAD, fontSize: 14, bold: true, color: NAVY, align: 'center' });
  s.addText('React · React Native · Aynı REST API\'ye konuşur', { x: 3.85, y: 2.5, w: 5.65, h: 0.25,
    fontFace: FONT_BODY, fontSize: 10.5, color: FG_MUTED, align: 'center' });

  // Aşağı ok (tek)
  s.addShape('downArrow', { x: 6.45, y: 2.9, w: 0.45, h: 0.4,
    fill: { color: ACCENT }, line: { color: ACCENT } });

  // KATMAN 2: API (NestJS)
  s.addShape('roundRect', { x: 0.7, y: 3.4, w: 11.93, h: 1.45, rectRadius: 0.08,
    fill: { color: NAVY }, line: { color: NAVY } });
  s.addText('REST API · NestJS · TypeScript · Modüler Monolit', {
    x: 0.85, y: 3.5, w: 11.7, h: 0.4,
    fontFace: FONT_HEAD, fontSize: 16, bold: true, color: 'FFFFFF',
  });
  s.addText('JwtAccessGuard ▪ ValidationPipe ▪ DDD katmanları ▪ 10 modül', {
    x: 0.85, y: 3.9, w: 11.7, h: 0.3,
    fontFace: FONT_BODY, fontSize: 11, color: ACCENT_SOFT,
  });
  // Modül chip'leri
  const mods = ['iam', 'mailbox', 'mail-classifier', 'ai', 'tasks', 'calendar', 'reminders', 'drafts', 'notifications', 'integrations'];
  let cx = 0.85;
  for (const m of mods) {
    const w = chip(s, cx, 4.35, m, ACCENT);
    cx += w + 0.08;
  }

  // Aşağı oklar (4)
  const downXs = [1.7, 4.5, 7.7, 10.6];
  for (const x of downXs) {
    s.addShape('downArrow', { x, y: 4.92, w: 0.45, h: 0.4,
      fill: { color: ACCENT }, line: { color: ACCENT } });
  }

  // KATMAN 3: Veri & dış servisler — 4 kutu
  const ext = [
    { x: 0.7, w: 2.7, label: 'PostgreSQL', sub: 'Prisma ORM\nFTS tsvector + GIN' },
    { x: 3.6, w: 2.7, label: 'Ollama LLM', sub: 'qwen2.5:7b\nlocalhost:11434' },
    { x: 6.5, w: 2.7, label: 'BERTurk Classifier', sub: 'FastAPI sidecar\n:8001 (Python)' },
    { x: 9.4, w: 3.23, label: 'IMAP · SMTP · OAuth', sub: 'Gmail · iCloud · Outlook\nXOAUTH2 + password' },
  ];
  for (const e of ext) {
    s.addShape('roundRect', { x: e.x, y: 5.45, w: e.w, h: 1.4, rectRadius: 0.08,
      fill: { color: BG_SOFT }, line: { color: ACCENT, width: 1 } });
    s.addText(e.label, { x: e.x + 0.1, y: 5.55, w: e.w - 0.2, h: 0.4,
      fontFace: FONT_HEAD, fontSize: 13, bold: true, color: NAVY, align: 'center' });
    s.addText(e.sub, { x: e.x + 0.1, y: 5.95, w: e.w - 0.2, h: 0.85,
      fontFace: FONT_MONO, fontSize: 9.5, color: FG_MUTED, align: 'center', valign: 'top' });
  }

  footer(s, ++pageCounter, TOTAL);
}

// ═════════════════════════════════════════════════════════════════════════
// SLAYT 5 — CLEAN ARCHITECTURE
// ═════════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  bgFill(s);
  leftStripe(s);
  header(s, 'Clean Architecture: Bağımlılık tek yönlüdür', 'Backend Felsefesi 1/2');

  // Sol: 4 katman halka diyagramı (concentric)
  const cx = 3.6, cy = 4.45;
  const layers = [
    { r: 2.3, color: BG_SOFT, label: 'Presentation', sub: 'Controllers, HTTP DTO', textColor: NAVY },
    { r: 1.85, color: 'E1ECF6', label: 'Infrastructure', sub: 'Prisma, IMAP, SMTP, OAuth', textColor: NAVY },
    { r: 1.35, color: 'C4D9EC', label: 'Application', sub: 'Use-case servisleri', textColor: NAVY },
    { r: 0.85, color: NAVY, label: 'Domain', sub: 'Entities + VO', textColor: 'FFFFFF' },
  ];
  for (const L of layers) {
    s.addShape('ellipse', {
      x: cx - L.r, y: cy - L.r, w: L.r * 2, h: L.r * 2,
      fill: { color: L.color }, line: { color: ACCENT, width: 0.5 },
    });
  }
  // Label'lar
  s.addText('Domain', { x: cx - 0.85, y: cy - 0.18, w: 1.7, h: 0.32,
    fontFace: FONT_HEAD, fontSize: 13, bold: true, color: 'FFFFFF', align: 'center' });
  s.addText('Application', { x: cx - 1.35, y: cy - 1.15, w: 2.7, h: 0.3,
    fontFace: FONT_HEAD, fontSize: 12, bold: true, color: NAVY, align: 'center' });
  s.addText('Infrastructure', { x: cx - 1.85, y: cy - 1.65, w: 3.7, h: 0.3,
    fontFace: FONT_HEAD, fontSize: 11, bold: true, color: NAVY, align: 'center' });
  s.addText('Presentation', { x: cx - 2.3, y: cy - 2.15, w: 4.6, h: 0.3,
    fontFace: FONT_HEAD, fontSize: 11, bold: true, color: NAVY, align: 'center' });

  // Ok: dışarıdan içeri
  s.addText('Bağımlılık →', { x: cx - 0.7, y: cy + 1.95, w: 1.4, h: 0.3,
    fontFace: FONT_BODY, fontSize: 10, italic: true, color: ACCENT, align: 'center' });

  // Sağ: katmanların ne yaptığı (daha somut + örnekli)
  s.addText('Her katmanın görevi (somut örnekle)', {
    x: 7.4, y: 1.95, w: 5.5, h: 0.35,
    fontFace: FONT_HEAD, fontSize: 14, bold: true, color: NAVY,
  });

  const layerDetails = [
    {
      label: 'Domain',
      desc: 'İş kuralları + saf TypeScript class\'lar. Bir mail yıldızlanabilir mi, hesap hangi durumda olabilir? Burada cevaplanır. Framework, DB, HTTP bilmez → kolayca test edilir.',
      example: 'MailboxAccount, MailboxMessage, IamUser',
    },
    {
      label: 'Application',
      desc: 'Use-case orkestrasyonu. "Maili okundu yap" senaryosu: önce ownership, sonra DB güncelle, sonra IMAP\'e flag at. Adım sırasını burada kurar.',
      example: 'MailboxMessagesService, EmailAnalyzerService',
    },
    {
      label: 'Infrastructure',
      desc: 'Dış dünya bağlantıları: Prisma, IMAP, SMTP, OAuth, Python sidecar HTTP istemci. Bir kütüphane değişirse sadece burası dokunur.',
      example: 'ImapProvider, MailboxSyncWorker, OllamaProvider',
    },
    {
      label: 'Presentation',
      desc: 'HTTP arayüzü: hangi URL hangi servise çağrı atar, gelen JSON doğrulanır, çıkan JSON şekillendirilir.',
      example: 'MailboxMessagesController, IamAuthController',
    },
  ];

  for (let i = 0; i < layerDetails.length; i++) {
    const y = 2.32 + i * 1.13;
    s.addShape('rect', { x: 7.4, y, w: 0.05, h: 1.0,
      fill: { color: ACCENT }, line: { color: ACCENT } });
    s.addText(layerDetails[i].label, {
      x: 7.55, y, w: 1.6, h: 0.3,
      fontFace: FONT_HEAD, fontSize: 12, bold: true, color: NAVY,
    });
    s.addText(layerDetails[i].desc, {
      x: 7.55, y: y + 0.3, w: 5.25, h: 0.5,
      fontFace: FONT_BODY, fontSize: 10.5, color: FG, valign: 'top',
    });
    s.addText('Örnek: ' + layerDetails[i].example, {
      x: 7.55, y: y + 0.78, w: 5.25, h: 0.22,
      fontFace: FONT_MONO, fontSize: 9, italic: true, color: ACCENT,
    });
  }

  // Alt yatay vurgu: temel fayda
  s.addShape('roundRect', { x: 0.7, y: 6.85, w: 11.93, h: 0.32, rectRadius: 0.05,
    fill: { color: NAVY }, line: { color: NAVY } });
  s.addText('Temel fayda: Bağımlılık dışarıdan içeri akar; içteki iş kuralı, dıştaki kütüphane değişikliğinden hiç etkilenmez.', {
    x: 0.85, y: 6.85, w: 11.7, h: 0.32,
    fontFace: FONT_BODY, fontSize: 11, italic: true, color: 'FFFFFF', valign: 'middle',
  });

  footer(s, ++pageCounter, TOTAL);
}

// ═════════════════════════════════════════════════════════════════════════
// SLAYT 6 — MODÜLER MONOLİT
// ═════════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  bgFill(s);
  leftStripe(s);
  header(s, 'Modüler Monolit: Sınırı içeride çizdik, dışarıda değil', 'Backend Felsefesi 2/2');

  // Üst kısa açıklama
  s.addText('Monolit gibi tek deploy birimi, mikroservis gibi modül başına bağımsız sorumluluk. Mikroservis karmaşıklığına girmeden bounded context disiplinini koruyoruz.', {
    x: 0.7, y: 1.85, w: 12, h: 0.7,
    fontFace: FONT_BODY, fontSize: 13, italic: true, color: FG_MUTED,
  });

  // Karşılaştırma 3 sütun: Monolit / **MM Modüler Monolit** / Mikroservis
  const cols = [
    { title: 'Klasik Monolit', tag: 'Tek paket — sınırsız iç içe geçiş',
      items: ['Hızlı geliştirme', '+ Hızlı release', '- Modüller iç içe geçer', '- Tek yerde bir bug her şeyi indirir', '- Test izolasyonu zayıf'],
      color: FG_MUTED },
    { title: 'Modüler Monolit ⭐', tag: 'MailMind\'in seçimi',
      items: ['Modüller bounded context', '+ Tek DB transaction', '+ Tek deploy / tek log akışı', '+ İleride mikroservis\'e ayrılması kolay', '+ DDD katmanları modül başına'],
      color: ACCENT },
    { title: 'Mikroservisler', tag: 'Çok paket — ağ üstünden konuşur',
      items: ['Bağımsız ölçeklenebilir', '+ Takım izolasyonu', '- Distributed transaction', '- Saga, retry, idempotency yükü', '- 1 öğrenci için fazla altyapı'],
      color: FG_MUTED },
  ];
  const cardW = 3.95;
  const gap = 0.2;
  const startX = 0.7;
  const yC = 2.75;

  for (let i = 0; i < cols.length; i++) {
    const x = startX + i * (cardW + gap);
    const isHighlight = i === 1;
    s.addShape('roundRect', {
      x, y: yC, w: cardW, h: 3.75, rectRadius: 0.1,
      fill: { color: isHighlight ? BG_SOFT : 'FFFFFF' },
      line: { color: cols[i].color, width: isHighlight ? 2 : 1 },
    });
    // Başlık şeridi
    s.addShape('rect', {
      x, y: yC, w: cardW, h: 0.55,
      fill: { color: cols[i].color }, line: { color: cols[i].color },
    });
    s.addText(cols[i].title, {
      x: x + 0.2, y: yC + 0.08, w: cardW - 0.4, h: 0.4,
      fontFace: FONT_HEAD, fontSize: 16, bold: true, color: 'FFFFFF',
    });
    s.addText(cols[i].tag, {
      x: x + 0.2, y: yC + 0.7, w: cardW - 0.4, h: 0.35,
      fontFace: FONT_BODY, fontSize: 11, italic: true, color: FG_MUTED,
    });
    s.addText(cols[i].items.map((it) => ({
      text: it,
      options: {
        bullet: { type: 'bullet', code: it.startsWith('+') ? '2713' : it.startsWith('-') ? '2718' : '25A0' },
        paraSpaceAfter: 5,
      },
    })), {
      x: x + 0.2, y: yC + 1.1, w: cardW - 0.35, h: 2.55,
      fontFace: FONT_BODY, fontSize: 12, color: FG, valign: 'top',
    });
  }

  // Alt vurgu — "MailMind'in pratik faydaları"
  s.addShape('roundRect', { x: 0.7, y: 6.65, w: 11.93, h: 0.42, rectRadius: 0.06,
    fill: { color: NAVY }, line: { color: NAVY } });
  s.addText('Pratik fayda: 10 modülü bir öğrenci paralel geliştirebilir; ürün tek `npm run dev` ile ayağa kalkar.', {
    x: 0.9, y: 6.7, w: 11.5, h: 0.35,
    fontFace: FONT_BODY, fontSize: 12, italic: true, color: 'FFFFFF', valign: 'middle',
  });

  footer(s, ++pageCounter, TOTAL);
}

// ═════════════════════════════════════════════════════════════════════════
// SLAYT 7 — BACKEND KLASÖR YAPISI
// ═════════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  bgFill(s);
  leftStripe(s);
  header(s, '10 Modül, 4 Katman: Klasör Haritası', 'Backend');

  // Sol: ağaç (mono)
  const tree =
`mailmind-api/
├─ src/
│  ├─ main.ts ─────────── bootstrap (port 4000)
│  ├─ app.module.ts ──── kök modül
│  │
│  ├─ shared/             ortak altyapı
│  │  └─ infrastructure/
│  │     ├─ prisma/       (PrismaService)
│  │     └─ security/     (CredentialCipher AES-GCM)
│  │
│  └─ modules/            10 feature modülü
│     ├─ iam/             auth + JWT
│     ├─ mailbox/         IMAP + SMTP + sync
│     ├─ mail-classifier/ BERTurk istemcisi
│     ├─ ai/              LLM analyzer + worker
│     ├─ tasks/           görevler
│     ├─ calendar/        etkinlikler
│     ├─ reminders/       anımsatıcılar
│     ├─ drafts/          taslaklar
│     ├─ notifications/   bildirimler
│     └─ integrations/    Google OAuth/Calendar
│
├─ prisma/  schema + migrations
├─ ml/      Python sınıflandırıcı sidecar
└─ test/    e2e Jest`;

  s.addShape('roundRect', { x: 0.7, y: 1.9, w: 6.6, h: 5.0, rectRadius: 0.06,
    fill: { color: NAVY_DARK }, line: { color: NAVY_DARK } });
  s.addText(tree, {
    x: 0.85, y: 2.0, w: 6.4, h: 4.85,
    fontFace: FONT_MONO, fontSize: 11.3, color: 'E1ECF6', valign: 'top',
  });

  // Sağ: her modülün 4 katmanı
  s.addText('Her modül kendi içinde 4 katman', {
    x: 7.55, y: 1.95, w: 5.4, h: 0.35,
    fontFace: FONT_HEAD, fontSize: 14, bold: true, color: NAVY,
  });

  const layerCards = [
    { label: 'domain/', desc: 'entities, value-objects, errors' },
    { label: 'application/', desc: 'services, DTO, use-case orkestrasyonu' },
    { label: 'infrastructure/', desc: 'Prisma, IMAP, SMTP, OAuth, HTTP istemcileri' },
    { label: 'presentation/', desc: 'controllers + HTTP guards' },
  ];
  for (let i = 0; i < layerCards.length; i++) {
    const y = 2.4 + i * 0.7;
    s.addShape('roundRect', { x: 7.55, y, w: 5.2, h: 0.6, rectRadius: 0.06,
      fill: { color: BG_SOFT }, line: { color: ACCENT_SOFT } });
    s.addText(layerCards[i].label, {
      x: 7.7, y, w: 1.8, h: 0.6,
      fontFace: FONT_MONO, fontSize: 12, bold: true, color: ACCENT, valign: 'middle',
    });
    s.addText(layerCards[i].desc, {
      x: 9.6, y, w: 3.15, h: 0.6,
      fontFace: FONT_BODY, fontSize: 11, color: FG, valign: 'middle',
    });
  }

  // Alt: kural
  s.addShape('roundRect', { x: 7.55, y: 5.4, w: 5.2, h: 1.45, rectRadius: 0.08,
    fill: { color: NAVY }, line: { color: NAVY } });
  s.addText('Kural', {
    x: 7.7, y: 5.5, w: 5, h: 0.3,
    fontFace: FONT_BODY, fontSize: 10, bold: true, color: ACCENT_SOFT, charSpacing: 2,
  });
  s.addText('Aynı isimli bağımlılık modüller arasında DOĞRUDAN import edilmez; PrismaService gibi paylaşımlar yalnız shared/ üzerinden.', {
    x: 7.7, y: 5.8, w: 4.95, h: 1.0,
    fontFace: FONT_BODY, fontSize: 11, color: 'FFFFFF', italic: true, valign: 'top',
  });

  footer(s, ++pageCounter, TOTAL);
}

// ═════════════════════════════════════════════════════════════════════════
// SLAYT 8 — VERİ MODELİ
// ═════════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  bgFill(s);
  leftStripe(s);
  header(s, 'Veri Modeli: PostgreSQL + Prisma', 'Backend');

  // 3 ana grup halinde sadeleştirilmiş şema
  // Grup 1: KULLANICI · Grup 2: MAİL · Grup 3: AI ÜRETİMLERİ

  const groupBoxH = 4.55;
  const groupY = 1.9;
  const gW = 3.9;
  const gGap = 0.15;
  const gXs = [0.7, 0.7 + gW + gGap, 0.7 + 2 * (gW + gGap)];

  const groupTitles = [
    { title: 'Kullanıcı & Hesap', tag: 'Kim, hangi mail kutusuna sahip' },
    { title: 'Mail & İlişkiler', tag: 'Mesajlar, ekler, konuşma zincirleri' },
    { title: 'AI Üretimleri', tag: 'Bir mailden çıkan yapılandırılmış aksiyonlar' },
  ];

  // Grup arka kutuları + başlık şeritleri
  for (let i = 0; i < 3; i++) {
    s.addShape('roundRect', { x: gXs[i], y: groupY, w: gW, h: groupBoxH, rectRadius: 0.1,
      fill: { color: BG_SOFT }, line: { color: ACCENT_SOFT, width: 1 } });
    s.addShape('rect', { x: gXs[i], y: groupY, w: gW, h: 0.45,
      fill: { color: NAVY }, line: { color: NAVY } });
    s.addText(groupTitles[i].title, {
      x: gXs[i] + 0.15, y: groupY + 0.04, w: gW - 0.3, h: 0.4,
      fontFace: FONT_HEAD, fontSize: 13, bold: true, color: 'FFFFFF',
    });
    s.addText(groupTitles[i].tag, {
      x: gXs[i] + 0.15, y: groupY + 0.55, w: gW - 0.3, h: 0.3,
      fontFace: FONT_BODY, fontSize: 10.5, italic: true, color: ACCENT,
    });
  }

  // Grup 1 entities
  const g1 = [
    { label: 'IamUser', fields: 'email, password\nsessions[]' },
    { label: 'MailboxAccount', fields: 'provider (Gmail/iCloud)\nemail, status' },
  ];
  for (let i = 0; i < g1.length; i++) {
    const y = groupY + 0.95 + i * 1.6;
    s.addShape('roundRect', { x: gXs[0] + 0.2, y, w: gW - 0.4, h: 1.4, rectRadius: 0.06,
      fill: { color: 'FFFFFF' }, line: { color: ACCENT, width: 1 } });
    s.addText(g1[i].label, { x: gXs[0] + 0.3, y: y + 0.08, w: gW - 0.6, h: 0.35,
      fontFace: FONT_MONO, fontSize: 12, bold: true, color: NAVY });
    s.addText(g1[i].fields, { x: gXs[0] + 0.3, y: y + 0.5, w: gW - 0.6, h: 0.85,
      fontFace: FONT_MONO, fontSize: 10, color: FG, valign: 'top' });
  }
  // 1→2 ok (sahiplik 1-N)
  s.addShape('downArrow', { x: gXs[0] + gW / 2 - 0.1, y: groupY + 2.32, w: 0.2, h: 0.3,
    fill: { color: ACCENT }, line: { color: ACCENT } });
  s.addText('1-N', { x: gXs[0] + gW / 2 + 0.12, y: groupY + 2.35, w: 0.6, h: 0.25,
    fontFace: FONT_MONO, fontSize: 9, color: FG_MUTED });

  // Grup 2 entities
  const g2 = [
    { label: 'MailboxMessage', fields: 'subject, from, to, cc, bcc\nthreadId, isRead, category\nsearchVector (FTS)' },
    { label: 'MailboxAttachment', fields: 'filename, contentType\nsize, content (bytea)' },
  ];
  for (let i = 0; i < g2.length; i++) {
    const y = groupY + 0.95 + i * 1.6;
    s.addShape('roundRect', { x: gXs[1] + 0.2, y, w: gW - 0.4, h: 1.4, rectRadius: 0.06,
      fill: { color: 'FFFFFF' }, line: { color: ACCENT, width: 1 } });
    s.addText(g2[i].label, { x: gXs[1] + 0.3, y: y + 0.08, w: gW - 0.6, h: 0.35,
      fontFace: FONT_MONO, fontSize: 12, bold: true, color: NAVY });
    s.addText(g2[i].fields, { x: gXs[1] + 0.3, y: y + 0.5, w: gW - 0.6, h: 0.85,
      fontFace: FONT_MONO, fontSize: 10, color: FG, valign: 'top' });
  }
  s.addShape('downArrow', { x: gXs[1] + gW / 2 - 0.1, y: groupY + 2.32, w: 0.2, h: 0.3,
    fill: { color: ACCENT }, line: { color: ACCENT } });
  s.addText('1-N', { x: gXs[1] + gW / 2 + 0.12, y: groupY + 2.35, w: 0.6, h: 0.25,
    fontFace: FONT_MONO, fontSize: 9, color: FG_MUTED });

  // Grup 3 entities
  const g3 = [
    { label: 'AiAnalysis', fields: 'status (PENDING/DONE)\nsummary, confidence' },
    { label: 'Task · CalendarEvent · Reminder', fields: 'title, dueAt/startAt\nstatus (PROPOSED → APPROVED)' },
  ];
  for (let i = 0; i < g3.length; i++) {
    const y = groupY + 0.95 + i * 1.6;
    s.addShape('roundRect', { x: gXs[2] + 0.2, y, w: gW - 0.4, h: 1.4, rectRadius: 0.06,
      fill: { color: 'FFFFFF' }, line: { color: ACCENT, width: 1 } });
    s.addText(g3[i].label, { x: gXs[2] + 0.3, y: y + 0.08, w: gW - 0.6, h: 0.35,
      fontFace: FONT_MONO, fontSize: i === 1 ? 11 : 12, bold: true, color: NAVY });
    s.addText(g3[i].fields, { x: gXs[2] + 0.3, y: y + 0.5, w: gW - 0.6, h: 0.85,
      fontFace: FONT_MONO, fontSize: 10, color: FG, valign: 'top' });
  }
  s.addShape('downArrow', { x: gXs[2] + gW / 2 - 0.1, y: groupY + 2.32, w: 0.2, h: 0.3,
    fill: { color: ACCENT }, line: { color: ACCENT } });
  s.addText('1-N', { x: gXs[2] + gW / 2 + 0.12, y: groupY + 2.35, w: 0.6, h: 0.25,
    fontFace: FONT_MONO, fontSize: 9, color: FG_MUTED });

  // Gruplar arası yatay oklar (1→2, 2→3)
  s.addShape('rightArrow', { x: gXs[0] + gW - 0.05, y: groupY + 2.0, w: 0.2, h: 0.18,
    fill: { color: ACCENT }, line: { color: ACCENT } });
  s.addShape('rightArrow', { x: gXs[1] + gW - 0.05, y: groupY + 2.0, w: 0.2, h: 0.18,
    fill: { color: ACCENT }, line: { color: ACCENT } });

  // Alt not (sade Türkçe)
  s.addText('Okuma kolaylığı: Bir kullanıcı birden fazla mail hesabına sahip olabilir; her hesabın birçok mesajı, her mesajın ekleri ve AI üretimleri vardır. Hesap silinirse alttaki tüm kayıtlar otomatik düşer (cascade delete).', {
    x: 0.7, y: 6.6, w: 11.95, h: 0.5,
    fontFace: FONT_BODY, fontSize: 10.5, italic: true, color: FG_MUTED, valign: 'top',
  });

  footer(s, ++pageCounter, TOTAL);
}

// ═════════════════════════════════════════════════════════════════════════
// SLAYT 9 — MAIL SYNC
// ═════════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  bgFill(s);
  leftStripe(s);
  header(s, 'Mail Senkronizasyonu: IMAP\'ten DB\'ye', 'Backend Pipeline');

  // Üst akış: 6 adımlı pipeline
  const steps = [
    { label: 'Sync Worker\n(tick 2 sn)', color: NAVY },
    { label: 'ImapFlow\nfetchFolder', color: ACCENT },
    { label: 'mailparser\nparse + ekler', color: ACCENT },
    { label: 'Classifier\nBERTurk', color: ACCENT },
    { label: 'threadId\nhesaplama', color: ACCENT },
    { label: 'Prisma\ntx persist', color: NAVY },
  ];
  const stepW = 1.85;
  const stepGap = 0.18;
  const stepStartX = 0.7;
  const stepY = 1.95;
  for (let i = 0; i < steps.length; i++) {
    const x = stepStartX + i * (stepW + stepGap);
    s.addShape('roundRect', { x, y: stepY, w: stepW, h: 1.05, rectRadius: 0.1,
      fill: { color: steps[i].color }, line: { color: steps[i].color } });
    s.addText(`0${i + 1}`, { x: x + 0.1, y: stepY + 0.05, w: 0.5, h: 0.3,
      fontFace: FONT_MONO, fontSize: 11, bold: true, color: ACCENT_SOFT });
    s.addText(steps[i].label, { x: x + 0.1, y: stepY + 0.32, w: stepW - 0.2, h: 0.7,
      fontFace: FONT_BODY, fontSize: 11.5, bold: true, color: 'FFFFFF',
      align: 'center', valign: 'top' });
    // ok
    if (i < steps.length - 1) {
      s.addShape('rightArrow', { x: x + stepW + 0.0, y: stepY + 0.42, w: 0.18, h: 0.22,
        fill: { color: ACCENT }, line: { color: ACCENT } });
    }
  }

  // Alt: tek hikaye anlatımı (kod yok)
  s.addShape('roundRect', { x: 0.7, y: 3.4, w: 11.93, h: 3.5, rectRadius: 0.1,
    fill: { color: BG_SOFT }, line: { color: ACCENT_SOFT, width: 1 } });

  s.addText('Senaryo: Yeni bir mail kutuya düştüğünde ne oluyor?', {
    x: 0.9, y: 3.55, w: 11.5, h: 0.35,
    fontFace: FONT_HEAD, fontSize: 14, bold: true, color: NAVY,
  });

  const story = [
    { n: '1', t: 'Backend, her birkaç saniyede bir mail sunucusuna soruyor: "Yeni mail var mı?"' },
    { n: '2', t: 'Varsa konu, gönderici, içerik ve dosya ekleri (PDF, resim, takvim daveti) indiriliyor.' },
    { n: '3', t: 'Python sınıflandırıcıya gönderiliyor → "Bu, iş maili mi yoksa pazarlama mı?"' },
    { n: '4', t: 'Aynı konuşmanın parçası mı diye bakılıyor (yanıt/forward zinciri) ve thread\'e bağlanıyor.' },
    { n: '5', t: 'Her şey tek bir veritabanı işleminde yazılıyor — yarıda kalmaz, kopuk kayıt oluşmaz.' },
    { n: '6', t: 'Yeni mail olduğu işaretleniyor (event) → AI analizi sıraya giriyor → kullanıcıya öneri üretiliyor.' },
  ];
  for (let i = 0; i < story.length; i++) {
    const y = 3.95 + i * 0.46;
    s.addShape('ellipse', { x: 1.0, y, w: 0.32, h: 0.32,
      fill: { color: NAVY }, line: { color: NAVY } });
    s.addText(story[i].n, { x: 1.0, y, w: 0.32, h: 0.32,
      fontFace: FONT_HEAD, fontSize: 12, bold: true, color: 'FFFFFF',
      align: 'center', valign: 'middle' });
    s.addText(story[i].t, { x: 1.5, y, w: 11.0, h: 0.42,
      fontFace: FONT_BODY, fontSize: 12.5, color: FG, valign: 'middle' });
  }

  // Alt küçük not
  s.addText('Pratik dayanıklılık: Mail sunucusu cevap vermezse hesap "bekleme" moduna alınır, kullanıcı tek tuşla devam ettirir; süreç kullanıcıya pürüzsüz görünür.', {
    x: 0.9, y: 6.6, w: 11.7, h: 0.3,
    fontFace: FONT_BODY, fontSize: 10.5, italic: true, color: FG_MUTED,
  });

  footer(s, ++pageCounter, TOTAL);
}

// ═════════════════════════════════════════════════════════════════════════
// SLAYT 10 — AI PIPELINE (özet)
// ═════════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  bgFill(s);
  leftStripe(s);
  header(s, 'AI Pipeline: İki Katmanlı Tasarım', 'AI Çekirdek');

  // Üstte 2 sütun: hızlı sınıflandırıcı + derin analyzer (sade)
  // Sütun 1
  s.addShape('roundRect', { x: 0.7, y: 1.95, w: 5.9, h: 2.5, rectRadius: 0.1,
    fill: { color: BG_SOFT }, line: { color: ACCENT, width: 1 } });
  s.addShape('rect', { x: 0.7, y: 1.95, w: 5.9, h: 0.5,
    fill: { color: NAVY }, line: { color: NAVY } });
  s.addText('① Hızlı Sınıflandırıcı — BERTurk', {
    x: 0.85, y: 2.0, w: 5.6, h: 0.4,
    fontFace: FONT_HEAD, fontSize: 15, bold: true, color: 'FFFFFF',
  });
  s.addText('Bir mail saniyenin altında etiketlenir.', {
    x: 0.85, y: 2.55, w: 5.6, h: 0.3,
    fontFace: FONT_BODY, fontSize: 11, italic: true, color: ACCENT,
  });
  s.addText('Her gelen mail 10 sınıftan birine atanır: İş/Acil, Fatura, Pazarlama, Spam, Eğitim, Sağlık, Kişisel...\n\nPazarlama veya Spam tespit edilirse pahalı LLM çağrısı hiç yapılmaz — kaynak tasarrufu.', {
    x: 0.85, y: 2.85, w: 5.6, h: 1.5,
    fontFace: FONT_BODY, fontSize: 12, color: FG, valign: 'top',
  });

  // Sütun 2
  s.addShape('roundRect', { x: 6.85, y: 1.95, w: 5.78, h: 2.5, rectRadius: 0.1,
    fill: { color: BG_SOFT }, line: { color: ACCENT, width: 1 } });
  s.addShape('rect', { x: 6.85, y: 1.95, w: 5.78, h: 0.5,
    fill: { color: ACCENT }, line: { color: ACCENT } });
  s.addText('② Derin Analizci — Yerel LLM', {
    x: 7.0, y: 2.0, w: 5.5, h: 0.4,
    fontFace: FONT_HEAD, fontSize: 15, bold: true, color: 'FFFFFF',
  });
  s.addText('Bilgisayarda çalışan dil modeli, maili "okur".', {
    x: 7.0, y: 2.55, w: 5.5, h: 0.3,
    fontFace: FONT_BODY, fontSize: 11, italic: true, color: ACCENT,
  });
  s.addText('Maildeki tarihleri, görevleri, randevuları anlamlandırır ve yapılandırılmış öneriler üretir (Görev / Etkinlik / Anımsatıcı).\n\nVeri bilgisayardan dışarı çıkmaz — gizlilik korunur.', {
    x: 7.0, y: 2.85, w: 5.5, h: 1.5,
    fontFace: FONT_BODY, fontSize: 12, color: FG, valign: 'top',
  });

  // Alt: somut örnek senaryosu
  s.addShape('roundRect', { x: 0.7, y: 4.7, w: 11.93, h: 2.4, rectRadius: 0.1,
    fill: { color: NAVY }, line: { color: NAVY } });
  s.addText('Örnek: tek bir mailin yolculuğu', {
    x: 0.9, y: 4.8, w: 11.5, h: 0.3,
    fontFace: FONT_BODY, fontSize: 10.5, bold: true, color: ACCENT_SOFT, charSpacing: 2,
  });

  // 4 kutu: mail → classifier → analyzer → öneri
  const flow = [
    { title: 'Mail Geldi', body: '"Yarın 15:00 toplantı, salon B. Notları getir."', color: ACCENT_SOFT },
    { title: 'Sınıflandırıldı', body: 'Etiket: İş/Acil (%92 güven)', color: ACCENT_SOFT },
    { title: 'LLM Çözümledi', body: 'Tarih: yarın 15:00 · Eylem: Notları getir', color: ACCENT_SOFT },
    { title: 'Önerildi', body: 'CalendarEvent + Task (PROPOSED)\nKullanıcı onayında kayıt olur', color: ACCENT_SOFT },
  ];
  const fW = 2.75;
  const fGap = 0.18;
  const fX0 = 0.95;
  for (let i = 0; i < flow.length; i++) {
    const x = fX0 + i * (fW + fGap);
    s.addShape('roundRect', { x, y: 5.2, w: fW, h: 1.65, rectRadius: 0.08,
      fill: { color: NAVY_DARK }, line: { color: ACCENT, width: 1 } });
    s.addText(flow[i].title, { x: x + 0.12, y: 5.27, w: fW - 0.24, h: 0.32,
      fontFace: FONT_HEAD, fontSize: 12.5, bold: true, color: 'FFFFFF' });
    s.addText(flow[i].body, { x: x + 0.12, y: 5.6, w: fW - 0.24, h: 1.2,
      fontFace: FONT_BODY, fontSize: 10.5, color: 'D5E1F0', valign: 'top' });
    if (i < flow.length - 1) {
      s.addShape('rightArrow', { x: x + fW + 0.0, y: 5.95, w: 0.15, h: 0.18,
        fill: { color: ACCENT }, line: { color: ACCENT } });
    }
  }

  footer(s, ++pageCounter, TOTAL);
}

// ═════════════════════════════════════════════════════════════════════════
// SLAYT 11 — AI METRİKLERİ (görseller)
// ═════════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  bgFill(s);
  leftStripe(s);
  header(s, 'Classifier Performansı: Metrikler', 'Değerlendirme');

  // Sol: confusion matrix
  s.addText('Confusion Matrix (normalize)', {
    x: 0.7, y: 1.95, w: 6, h: 0.3,
    fontFace: FONT_HEAD, fontSize: 12, bold: true, color: NAVY,
  });
  s.addImage({
    path: path.join(HERE, 'confusion_matrix_normalized.png'),
    x: 0.7, y: 2.3, w: 6, h: 4.5,
    altText: 'BERTurk confusion matrix — normalized',
  });

  // Sağ üst: F1 karşılaştırma
  s.addText('Model karşılaştırması (F1-macro)', {
    x: 7.0, y: 1.95, w: 5.7, h: 0.3,
    fontFace: FONT_HEAD, fontSize: 12, bold: true, color: NAVY,
  });
  s.addImage({
    path: path.join(HERE, 'model_comparison_f1_macro.png'),
    x: 7.0, y: 2.3, w: 5.7, h: 2.2,
    altText: 'Model comparison F1 macro',
  });

  // Sağ alt: per-class
  s.addText('Per-class F1', {
    x: 7.0, y: 4.55, w: 5.7, h: 0.3,
    fontFace: FONT_HEAD, fontSize: 12, bold: true, color: NAVY,
  });
  s.addImage({
    path: path.join(HERE, 'per_class_f1.png'),
    x: 7.0, y: 4.9, w: 5.7, h: 2.0,
    altText: 'Per-class F1 chart',
  });

  footer(s, ++pageCounter, TOTAL);
}

// ═════════════════════════════════════════════════════════════════════════
// SLAYT 12 — GÜVENLİK & VERİ
// ═════════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  bgFill(s);
  leftStripe(s);
  header(s, 'Güvenlik ve Veri Sahipliği', 'Backend');

  // 2x2 büyük kart — her başlık altında açıklama paragrafı
  const blocks = [
    {
      title: 'Kimlik ve Oturum',
      icon: '🔐',
      intro: 'Kullanıcı kim? Hangi cihazdan bağlandı?',
      detail: 'Her giriş kısa ömürlü bir erişim biletine (access token) ve uzun ömürlü bir yenileme biletine (refresh token) çevrilir. Yenileme her kullanıldığında değişir — çalınmış bir bilet bir kere işe yarar, ikinci sefer reddedilir. Aynı kullanıcı birden çok cihazdan eş zamanlı bağlanabilir; her cihazın oturumu ayrıca takip edilir.',
    },
    {
      title: 'Hassas Veri Şifreleme',
      icon: '🛡',
      intro: 'IMAP şifreleri, OAuth tokenları diskte açık durmaz.',
      detail: 'Mail sunucusu parolası, SMTP parolası ve OAuth refresh tokenları endüstri standardı AES-256-GCM ile şifrelenir. Anahtar çevre değişkeninden okunur — kod tabanında veya veritabanında ham olarak görünmez. Veritabanı sızdırılırsa bile parolalar kullanılamaz.',
    },
    {
      title: 'Yetki Kontrolü',
      icon: '⚖',
      intro: 'Bir kullanıcı başkasının mailini görebilir mi?',
      detail: 'Hayır. Tüm endpoint\'ler erişim biletini doğrulayan bir koruyucudan (JwtAccessGuard) geçer. Servis katmanı her isteğin başında "Bu mesaj/hesap gerçekten bu kullanıcının mı?" sorusunu çalıştırır. Kalıcı silme gibi kritik işlemler ek kısıtlara tabidir (örn. yalnız Çöp Kutusu\'nda).',
    },
    {
      title: 'Veri Bütünlüğü',
      icon: '🗄',
      intro: 'Kayıtlar yarım kalmaz, kopuk veri oluşmaz.',
      detail: 'Bir mail kaydedilirken hem mesaj, hem ekleri, hem AI analizi tek bir veritabanı işleminde (transaction) yazılır — biri başarısız olursa tamamı geri alınır. Hesap silinince ona bağlı tüm mesaj-ek-analiz zinciri otomatik düşer (cascade delete). Şema değişiklikleri sıralı migration\'larla uygulanır; ortam-arası tutarlılık korunur.',
    },
  ];

  const cardW = 5.9;
  const cardH = 2.4;
  const gapX = 0.13;
  const gapY = 0.2;
  const yTop = 1.95;
  for (let i = 0; i < 4; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 0.7 + col * (cardW + gapX);
    const y = yTop + row * (cardH + gapY);
    s.addShape('roundRect', { x, y, w: cardW, h: cardH, rectRadius: 0.1,
      fill: { color: BG_SOFT }, line: { color: ACCENT_SOFT, width: 1 } });
    // Üst başlık çubuğu
    s.addShape('rect', { x, y, w: cardW, h: 0.55,
      fill: { color: NAVY }, line: { color: NAVY } });
    s.addText(blocks[i].icon, { x: x + 0.15, y: y + 0.05, w: 0.55, h: 0.45,
      fontFace: FONT_HEAD, fontSize: 22, color: 'FFFFFF', valign: 'middle' });
    s.addText(blocks[i].title, {
      x: x + 0.75, y: y + 0.05, w: cardW - 0.85, h: 0.45,
      fontFace: FONT_HEAD, fontSize: 16, bold: true, color: 'FFFFFF', valign: 'middle',
    });
    s.addText(blocks[i].intro, {
      x: x + 0.2, y: y + 0.65, w: cardW - 0.4, h: 0.3,
      fontFace: FONT_BODY, fontSize: 11.5, italic: true, color: ACCENT,
    });
    s.addText(blocks[i].detail, {
      x: x + 0.2, y: y + 0.95, w: cardW - 0.4, h: cardH - 1.05,
      fontFace: FONT_BODY, fontSize: 11.5, color: FG, valign: 'top',
    });
  }

  // Alt vurgu şerit
  s.addShape('roundRect', { x: 0.7, y: 6.9, w: 11.93, h: 0.3, rectRadius: 0.05,
    fill: { color: NAVY }, line: { color: NAVY } });
  s.addText('Veri yerelde, parolalar şifreli, sahiplik her istekte doğrulanır.', {
    x: 0.85, y: 6.9, w: 11.7, h: 0.3,
    fontFace: FONT_BODY, fontSize: 11, italic: true, color: 'FFFFFF', valign: 'middle',
  });

  footer(s, ++pageCounter, TOTAL);
}

// ═════════════════════════════════════════════════════════════════════════
// SLAYT 13 — FRONTEND WEB
// ═════════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  bgFill(s);
  leftStripe(s);
  header(s, 'MailMind Web Arayüzü', 'Frontend');

  // Sol: ne işe yarar + temel açıklama
  s.addShape('roundRect', { x: 0.7, y: 1.95, w: 6.0, h: 4.9, rectRadius: 0.1,
    fill: { color: BG_SOFT }, line: { color: ACCENT_SOFT, width: 1 } });
  s.addShape('rect', { x: 0.7, y: 1.95, w: 6.0, h: 0.55,
    fill: { color: NAVY }, line: { color: NAVY } });
  s.addText('Genel Bakış', { x: 0.85, y: 2.0, w: 5.7, h: 0.4,
    fontFace: FONT_HEAD, fontSize: 16, bold: true, color: 'FFFFFF', valign: 'middle' });

  s.addText('Kullanıcının her gün açtığı yer.', {
    x: 0.85, y: 2.65, w: 5.7, h: 0.3,
    fontFace: FONT_BODY, fontSize: 12, italic: true, color: ACCENT,
  });
  s.addText('Web arayüzü, mail kutusunu görmek, mail okumak, yanıtlamak, yıldızlamak, AI önerilerini onaylamak ve takvim/görev/anımsatıcılarını yönetmek için tasarlandı.\n\nReact ve TypeScript ile yazıldı; arka uç REST API\'siyle JWT üzerinden konuşur. Tarayıcıda çalıştığı için ek kurulum gerektirmez.', {
    x: 0.85, y: 3.0, w: 5.7, h: 3.7,
    fontFace: FONT_BODY, fontSize: 12, color: FG, valign: 'top',
  });

  // Sağ: ekranlar listesi
  s.addShape('roundRect', { x: 6.85, y: 1.95, w: 5.78, h: 4.9, rectRadius: 0.1,
    fill: { color: BG_SOFT }, line: { color: ACCENT_SOFT, width: 1 } });
  s.addShape('rect', { x: 6.85, y: 1.95, w: 5.78, h: 0.55,
    fill: { color: ACCENT }, line: { color: ACCENT } });
  s.addText('Ana Ekranlar', { x: 7.0, y: 2.0, w: 5.5, h: 0.4,
    fontFace: FONT_HEAD, fontSize: 16, bold: true, color: 'FFFFFF', valign: 'middle' });

  const screens = [
    { name: 'Gelen Kutusu', desc: 'Tüm hesaplar birleşik · arama · kategori filtreleri' },
    { name: 'Mesaj Okuyucu', desc: 'Konuşma şeridi · ekler · AI özeti · CC/BCC' },
    { name: 'Yeni Mail', desc: 'Yanıt/yönlendir · ek ekle · AI ile yaz' },
    { name: 'AI Önerileri', desc: 'PROPOSED görevler · etkinlikler · anımsatıcılar' },
    { name: 'Takvim & Görevler', desc: 'Onaylananlar listelenir · manuel ekleme' },
    { name: 'Ayarlar', desc: 'Mail hesapları · bildirimler · dil (TR/EN)' },
  ];
  for (let i = 0; i < screens.length; i++) {
    const y = 2.65 + i * 0.68;
    s.addShape('rect', { x: 7.0, y: y + 0.05, w: 0.04, h: 0.55,
      fill: { color: ACCENT }, line: { color: ACCENT } });
    s.addText(screens[i].name, { x: 7.15, y, w: 5.4, h: 0.3,
      fontFace: FONT_HEAD, fontSize: 12.5, bold: true, color: NAVY });
    s.addText(screens[i].desc, { x: 7.15, y: y + 0.3, w: 5.4, h: 0.35,
      fontFace: FONT_BODY, fontSize: 11, color: FG_MUTED, valign: 'top' });
  }

  // Alt: önemli yetenekler chip kuşağı
  s.addText('Web arayüzünde desteklenen özellikler', {
    x: 0.7, y: 6.95, w: 12, h: 0.25,
    fontFace: FONT_BODY, fontSize: 10, bold: true, color: ACCENT, charSpacing: 1.5,
  });
  // (chip'leri kaldırıyoruz — alt vurgu yeterli, slayt artık daha temel)

  footer(s, ++pageCounter, TOTAL);
}

// ═════════════════════════════════════════════════════════════════════════
// SLAYT 14 — MOBİL
// ═════════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  bgFill(s);
  leftStripe(s);
  header(s, 'Mobil: React Native ile aynı API', 'Frontend');

  // Sol: stack + ekranlar
  s.addText('mailmind-mobil-v2', { x: 0.7, y: 1.95, w: 6, h: 0.4,
    fontFace: FONT_HEAD, fontSize: 18, bold: true, color: NAVY });
  s.addText('React Native · Expo · TypeScript', { x: 0.7, y: 2.35, w: 6, h: 0.3,
    fontFace: FONT_MONO, fontSize: 12, color: ACCENT });

  const groups = [
    { title: 'Mail', screens: ['Inbox', 'Starred', 'Sent', 'Spam', 'Drafts', 'Message', 'Compose', 'FolderList'] },
    { title: 'AI Hub', screens: ['Önerilen aksiyonlar', 'Reanalyze trigger\'ı'] },
    { title: 'Calendar', screens: ['Etkinlik takvimi'] },
    { title: 'Settings', screens: ['Hesap, MailAccounts, dil'] },
    { title: 'Auth', screens: ['Login, Register, Welcome'] },
  ];
  const baseY = 2.9;
  for (let i = 0; i < groups.length; i++) {
    const y = baseY + i * 0.78;
    s.addShape('rect', { x: 0.7, y, w: 0.06, h: 0.65,
      fill: { color: ACCENT }, line: { color: ACCENT } });
    s.addText(groups[i].title, { x: 0.85, y, w: 1.3, h: 0.3,
      fontFace: FONT_HEAD, fontSize: 12, bold: true, color: NAVY, valign: 'top' });
    s.addText(groups[i].screens.join(' · '), { x: 0.85, y: y + 0.28, w: 5.8, h: 0.36,
      fontFace: FONT_BODY, fontSize: 11, color: FG_MUTED, valign: 'top' });
  }

  // Sağ: paralelizm vurgusu
  s.addShape('roundRect', { x: 7.3, y: 1.95, w: 5.4, h: 4.9, rectRadius: 0.1,
    fill: { color: NAVY }, line: { color: NAVY } });
  s.addText('Tek backend, üç istemci', { x: 7.5, y: 2.1, w: 5.0, h: 0.4,
    fontFace: FONT_HEAD, fontSize: 16, bold: true, color: 'FFFFFF' });
  s.addText('Aynı REST endpoint\'leri (4000), aynı JWT, aynı veri modeli.', {
    x: 7.5, y: 2.55, w: 5.0, h: 0.4,
    fontFace: FONT_BODY, fontSize: 12, italic: true, color: ACCENT_SOFT,
  });

  const wins = [
    'Mobilde "compose" web ile birebir veri uyumlu',
    'AI Hub ekranı — UI farkı, mantık aynı',
    'JWT refresh akışı paylaşılmış: token süresi dolunca tek noktadan',
    'Push notification altyapısı placeholder — bildirim modülü REST\'ten yardımcı',
  ];
  s.addText(wins.map((t) => ({ text: t, options: {
    bullet: { type: 'bullet', code: '25A0' }, paraSpaceAfter: 7, color: 'D5E1F0',
  } })), {
    x: 7.5, y: 3.1, w: 5.0, h: 3.5, fontFace: FONT_BODY, fontSize: 12,
  });

  footer(s, ++pageCounter, TOTAL);
}

// ═════════════════════════════════════════════════════════════════════════
// SLAYT 15 — SEKTÖREL: BİLİNEN MARKALAR
// ═════════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  bgFill(s);
  leftStripe(s);
  header(s, 'Sektörel Konumlandırma — Bilinen markalar', 'Karşılaştırma 1/2');

  const rows = [
    { name: 'Gmail',         scope: 'Google · cloud, ücretsiz + workspace',
      ai: 'Gemini akıllı yanıt + özet (Workspace)',
      auto: 'Sınırlı — toplantı önerisi',
      tr: 'Yok (genel İngilizce odaklı)',
      oss: 'Kapalı' },
    { name: 'Outlook',       scope: 'Microsoft · cloud + masaüstü',
      ai: 'Copilot (abonelik)',
      auto: 'Kalendar entegrasyonu güçlü',
      tr: 'Genel çok dilli',
      oss: 'Kapalı' },
    { name: 'Thunderbird',   scope: 'Mozilla · masaüstü',
      ai: 'Yok (eklenti gerekir)',
      auto: 'Yok',
      tr: 'UI çevirisi var, NLP yok',
      oss: 'Açık' },
    { name: 'Apple Mail',    scope: 'Apple · macOS / iOS',
      ai: 'Sınırlı (tarih/kişi tanıma)',
      auto: 'Tarih → takvim önerisi',
      tr: 'Sistem dili (sınırlı)',
      oss: 'Kapalı' },
    { name: 'Yahoo Mail',    scope: 'Yahoo · web/mobil',
      ai: 'Smart Views (kural tabanlı)',
      auto: 'Yok',
      tr: 'Yok',
      oss: 'Kapalı' },
    { name: 'MailMind',       scope: 'Bu proje',
      ai: 'Yerel LLM + BERTurk + onay akışı',
      auto: 'Görev + Etkinlik + Anımsatıcı',
      tr: 'BERTurk fine-tune',
      oss: 'Açık', highlight: true },
  ];

  const colX = [0.7, 2.0, 4.1, 6.7, 9.0, 11.0, 12.63];
  const colW = [colX[1]-colX[0], colX[2]-colX[1], colX[3]-colX[2], colX[4]-colX[3], colX[5]-colX[4], colX[6]-colX[5]];
  const headerY = 1.95;
  const rowH = 0.62;

  // Header
  s.addShape('rect', { x: 0.7, y: headerY, w: 11.93, h: 0.45,
    fill: { color: NAVY }, line: { color: NAVY } });
  const headers = ['Marka', 'Kapsam', 'AI Yetenekleri', 'Otomatik Aksiyon', 'Türkçe Optimizasyon', 'Açık Kod'];
  for (let i = 0; i < headers.length; i++) {
    s.addText(headers[i], {
      x: colX[i] + 0.08, y: headerY, w: colW[i] - 0.1, h: 0.45,
      fontFace: FONT_BODY, fontSize: 10.5, bold: true, color: 'FFFFFF',
      valign: 'middle', charSpacing: 1.5,
    });
  }

  // Rows
  for (let i = 0; i < rows.length; i++) {
    const y = headerY + 0.45 + i * rowH;
    const isLast = rows[i].highlight;
    s.addShape('rect', { x: 0.7, y, w: 11.93, h: rowH,
      fill: { color: isLast ? 'E1ECF6' : (i % 2 === 0 ? BG_SOFT : 'FFFFFF') },
      line: { color: 'D6DCE3', width: 0.5 } });

    const vals = [rows[i].name, rows[i].scope, rows[i].ai, rows[i].auto, rows[i].tr, rows[i].oss];
    for (let j = 0; j < vals.length; j++) {
      s.addText(vals[j], {
        x: colX[j] + 0.08, y: y + 0.04, w: colW[j] - 0.1, h: rowH - 0.06,
        fontFace: j === 0 ? FONT_HEAD : FONT_BODY,
        fontSize: j === 0 ? 12 : 10,
        bold: j === 0 || isLast, color: isLast ? NAVY : FG,
        valign: 'middle',
      });
    }
    if (isLast) {
      s.addShape('rect', { x: 0.7, y, w: 0.08, h: rowH,
        fill: { color: ACCENT }, line: { color: ACCENT } });
    }
  }

  // Alt not
  s.addText('Gri tonlu satırlar referans noktasıdır; alttaki vurgulu satır MailMind\'in tablodaki konumudur.', {
    x: 0.7, y: headerY + 0.45 + rows.length * rowH + 0.15, w: 12, h: 0.3,
    fontFace: FONT_BODY, fontSize: 10, italic: true, color: FG_SUBTLE,
  });

  footer(s, ++pageCounter, TOTAL);
}

// ═════════════════════════════════════════════════════════════════════════
// SLAYT 16 — SEKTÖREL: NİŞ MARKALAR
// ═════════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  bgFill(s);
  leftStripe(s);
  header(s, 'Sektörel Konumlandırma — Niş/Boutique markalar', 'Karşılaştırma 2/2');

  const rows = [
    { name: 'Proton Mail',  scope: 'İsviçre · gizlilik odaklı',
      ai: 'Scribe (sınırlı yazma asistanı)',
      auto: 'Yok',
      tr: 'UI çevirisi var',
      oss: 'Açık (istemci)' },
    { name: 'Tutanota',     scope: 'Almanya · gizlilik odaklı',
      ai: 'Yok',
      auto: 'Yok',
      tr: 'UI çevirisi var',
      oss: 'Açık' },
    { name: 'Fastmail',     scope: 'Avustralya · profesyonel',
      ai: 'Yok (kural tabanlı arama)',
      auto: 'Yok',
      tr: 'Yok',
      oss: 'Kapalı' },
    { name: 'Hey (Basecamp)',scope: 'ABD · UX odaklı',
      ai: 'Yok',
      auto: 'Yok',
      tr: 'Yok',
      oss: 'Kapalı' },
    { name: 'Spike',        scope: 'İsrail · sohbet tarzı',
      ai: 'Magic AI (yazma/özet)',
      auto: 'Sınırlı tarih ayıklama',
      tr: 'Yok',
      oss: 'Kapalı' },
    { name: 'Superhuman',   scope: 'ABD · hızlı UX (abonelik)',
      ai: 'AI compose + triage (GPT-4)',
      auto: 'Toplantı önerisi',
      tr: 'Yok',
      oss: 'Kapalı' },
    { name: 'Mailspring',   scope: 'Açık kaynak masaüstü',
      ai: 'Yok (eklenti planlı)',
      auto: 'Yok',
      tr: 'UI çevirisi var',
      oss: 'Açık' },
    { name: 'Canary Mail',  scope: 'ABD · AI-first',
      ai: 'Sidekick AI (yazma/özet)',
      auto: 'Sınırlı tarih ayıklama',
      tr: 'Yok',
      oss: 'Kapalı' },
    { name: 'MailMind',     scope: 'Bu proje',
      ai: 'Yerel LLM + BERTurk + onay',
      auto: 'Görev + Etkinlik + Anımsatıcı',
      tr: 'BERTurk fine-tune',
      oss: 'Açık', highlight: true },
  ];

  const colX = [0.7, 2.35, 4.45, 6.95, 9.4, 11.1, 12.63];
  const colW = [colX[1]-colX[0], colX[2]-colX[1], colX[3]-colX[2], colX[4]-colX[3], colX[5]-colX[4], colX[6]-colX[5]];
  const headerY = 1.85;
  const rowH = 0.48;

  s.addShape('rect', { x: 0.7, y: headerY, w: 11.93, h: 0.4,
    fill: { color: NAVY }, line: { color: NAVY } });
  const headers = ['Marka', 'Kapsam', 'AI Yetenekleri', 'Otomatik Aksiyon', 'Türkçe Optim.', 'Açık Kod'];
  for (let i = 0; i < headers.length; i++) {
    s.addText(headers[i], {
      x: colX[i] + 0.08, y: headerY, w: colW[i] - 0.1, h: 0.4,
      fontFace: FONT_BODY, fontSize: 10, bold: true, color: 'FFFFFF',
      valign: 'middle', charSpacing: 1.5,
    });
  }

  for (let i = 0; i < rows.length; i++) {
    const y = headerY + 0.4 + i * rowH;
    const isLast = rows[i].highlight;
    s.addShape('rect', { x: 0.7, y, w: 11.93, h: rowH,
      fill: { color: isLast ? 'E1ECF6' : (i % 2 === 0 ? BG_SOFT : 'FFFFFF') },
      line: { color: 'D6DCE3', width: 0.5 } });
    const vals = [rows[i].name, rows[i].scope, rows[i].ai, rows[i].auto, rows[i].tr, rows[i].oss];
    for (let j = 0; j < vals.length; j++) {
      s.addText(vals[j], {
        x: colX[j] + 0.08, y: y + 0.02, w: colW[j] - 0.1, h: rowH - 0.04,
        fontFace: j === 0 ? FONT_HEAD : FONT_BODY,
        fontSize: j === 0 ? 11.5 : 9.8,
        bold: j === 0 || isLast, color: isLast ? NAVY : FG,
        valign: 'middle',
      });
    }
    if (isLast) {
      s.addShape('rect', { x: 0.7, y, w: 0.08, h: rowH,
        fill: { color: ACCENT }, line: { color: ACCENT } });
    }
  }

  // Alt vurgu
  s.addText('Niş AI-first istemcilerin çoğu yazma asistanı düzeyinde kalır; mailden yapılandırılmış aksiyon (görev/etkinlik/anımsatıcı) üretme yeteneği nadirdir ve Türkçe\'ye özel optimizasyon yok denecek kadar azdır.', {
    x: 0.7, y: headerY + 0.4 + rows.length * rowH + 0.15, w: 12, h: 0.4,
    fontFace: FONT_BODY, fontSize: 10, italic: true, color: FG_SUBTLE, valign: 'top',
  });

  footer(s, ++pageCounter, TOTAL);
}

// ═════════════════════════════════════════════════════════════════════════
// SLAYT 17 — MAILMIND'İN FARKLARI
// ═════════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  bgFill(s);
  leftStripe(s);
  header(s, 'MailMind\'i Diğerlerinden Ayıran Beş Karar', 'Konum');

  const items = [
    { num: '01', t: 'Yerel LLM', d: 'qwen2.5:7b makinede koşar; içerik dışarı çıkmaz. Veri özerkliği ödün vermesiz.' },
    { num: '02', t: 'Onay Tabanlı AI', d: 'PROPOSED → APPROVED akışı. Hataları kullanıcıyı bağlamaz; "AI önerir, insan karar verir".' },
    { num: '03', t: 'Türkçe Sınıflandırıcı', d: 'BERTurk fine-tune 10 sınıf. F1-macro 0.885 — Türkçe maile özel performans.' },
    { num: '04', t: 'Modüler Monolit + DDD', d: 'Mikroservise kapı açık tek-paket. 10 modül, 4 katman; tek `npm run dev`.' },
    { num: '05', t: 'Açık Şema & Self-host', d: 'Şema Prisma\'da açık; her şey lokal dockerize. Kurumsal/akademik dağıtıma uygun.' },
  ];

  for (let i = 0; i < items.length; i++) {
    const y = 1.95 + i * 0.95;
    s.addShape('roundRect', { x: 0.7, y, w: 11.93, h: 0.83, rectRadius: 0.06,
      fill: { color: BG_SOFT }, line: { color: ACCENT_SOFT } });
    // Sol numara
    s.addShape('roundRect', { x: 0.85, y: y + 0.13, w: 0.6, h: 0.58, rectRadius: 0.06,
      fill: { color: NAVY }, line: { color: NAVY } });
    s.addText(items[i].num, { x: 0.85, y: y + 0.13, w: 0.6, h: 0.58,
      fontFace: FONT_HEAD, fontSize: 18, bold: true, color: 'FFFFFF',
      align: 'center', valign: 'middle' });
    s.addText(items[i].t, { x: 1.65, y: y + 0.08, w: 4.0, h: 0.7,
      fontFace: FONT_HEAD, fontSize: 16, bold: true, color: NAVY, valign: 'middle' });
    s.addText(items[i].d, { x: 5.8, y: y + 0.08, w: 6.7, h: 0.7,
      fontFace: FONT_BODY, fontSize: 12, color: FG, valign: 'middle' });
  }

  footer(s, ++pageCounter, TOTAL);
}

// ═════════════════════════════════════════════════════════════════════════
// SLAYT 18 — KULLANIM SENARYOSU / DEMO AKIŞI
// ═════════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  bgFill(s);
  leftStripe(s);
  header(s, 'Kullanım Senaryosu: Bir İş Mailinin Yolculuğu', 'Demo Akışı');

  // Üst tek satır: senaryo kutusu
  s.addShape('roundRect', { x: 0.7, y: 1.95, w: 11.93, h: 0.85, rectRadius: 0.08,
    fill: { color: BG_SOFT }, line: { color: ACCENT_SOFT, width: 1 } });
  s.addText('Senaryo', {
    x: 0.9, y: 2.0, w: 2, h: 0.3,
    fontFace: FONT_BODY, fontSize: 10, bold: true, color: ACCENT, charSpacing: 2,
  });
  s.addText('"Merhaba Gökhan, yarın 15:00\'te Z14 toplantı salonunda görüşelim. Sunum dosyasını da yanında getirmen gerek. Ayrıca bu hafta sonu da rapor için son hatırlatma. — Ahmet"', {
    x: 0.9, y: 2.3, w: 11.6, h: 0.5,
    fontFace: FONT_BODY, fontSize: 12, italic: true, color: FG, valign: 'middle',
  });

  // 5 adımlık görsel akış — büyük renkli kutular
  const flow = [
    {
      num: '1', title: 'Mail Geldi', sub: 'IMAP üzerinden indirildi',
      body: 'Backend yeni maili çekti, içerik ayrıştırıldı (gönderici, konu, gövde, ek).',
      color: ACCENT_SOFT,
    },
    {
      num: '2', title: 'Sınıflandırıldı', sub: 'BERTurk — %92 güven',
      body: 'Etiket: İş/Acil. Mail "Önemli" sekmesinde öne çıkar.',
      color: ACCENT_SOFT,
    },
    {
      num: '3', title: 'AI Analiz Etti', sub: 'Yerel LLM (qwen2.5)',
      body: 'Mailden iki niyet çıktı: bir randevu + bir hatırlatma.',
      color: ACCENT,
    },
    {
      num: '4', title: 'Önerildi', sub: 'PROPOSED durumda 2 aksiyon',
      body: 'CalendarEvent: Yarın 15:00 Z14 ▪ Reminder: Bu hafta sonu rapor',
      color: ACCENT,
    },
    {
      num: '5', title: 'Kullanıcı Onayladı', sub: 'Tek tıkla',
      body: 'Etkinlik takvime düştü, anımsatıcı kuruldu. Mail "okundu" oldu.',
      color: NAVY,
    },
  ];
  const fW = 2.35;
  const fH = 3.2;
  const fGap = 0.07;
  const fStartX = 0.7;
  const fY = 3.05;
  for (let i = 0; i < flow.length; i++) {
    const x = fStartX + i * (fW + fGap);
    // Ana kart
    s.addShape('roundRect', { x, y: fY, w: fW, h: fH, rectRadius: 0.1,
      fill: { color: BG_SOFT }, line: { color: flow[i].color, width: 1.5 } });
    // Üst numara dairesi
    s.addShape('ellipse', { x: x + fW / 2 - 0.35, y: fY - 0.25, w: 0.7, h: 0.7,
      fill: { color: flow[i].color }, line: { color: 'FFFFFF', width: 3 } });
    s.addText(flow[i].num, { x: x + fW / 2 - 0.35, y: fY - 0.25, w: 0.7, h: 0.7,
      fontFace: FONT_HEAD, fontSize: 22, bold: true, color: 'FFFFFF',
      align: 'center', valign: 'middle' });
    // Başlık
    s.addText(flow[i].title, { x: x + 0.1, y: fY + 0.55, w: fW - 0.2, h: 0.4,
      fontFace: FONT_HEAD, fontSize: 14, bold: true, color: NAVY, align: 'center' });
    // Alt başlık
    s.addText(flow[i].sub, { x: x + 0.1, y: fY + 0.95, w: fW - 0.2, h: 0.3,
      fontFace: FONT_BODY, fontSize: 10, italic: true, color: ACCENT, align: 'center' });
    // İnce ayırıcı
    s.addShape('rect', { x: x + 0.5, y: fY + 1.3, w: fW - 1.0, h: 0.02,
      fill: { color: ACCENT_SOFT }, line: { color: ACCENT_SOFT } });
    // Gövde
    s.addText(flow[i].body, { x: x + 0.15, y: fY + 1.4, w: fW - 0.3, h: fH - 1.55,
      fontFace: FONT_BODY, fontSize: 10.5, color: FG, valign: 'top', align: 'center' });

    // Adımlar arası ok
    if (i < flow.length - 1) {
      s.addShape('rightArrow', { x: x + fW - 0.05, y: fY + fH / 2 - 0.1, w: 0.18, h: 0.2,
        fill: { color: ACCENT }, line: { color: ACCENT } });
    }
  }

  // Alt vurgu
  s.addShape('roundRect', { x: 0.7, y: 6.7, w: 11.93, h: 0.5, rectRadius: 0.06,
    fill: { color: NAVY }, line: { color: NAVY } });
  s.addText('Sonuç: 30 saniyelik bir maile insan müdahalesi yalnız son tıkta. Takvim, görev ve anımsatıcı tek mailden, kullanıcının onayı altında oluştu.', {
    x: 0.9, y: 6.7, w: 11.5, h: 0.5,
    fontFace: FONT_BODY, fontSize: 12, italic: true, color: 'FFFFFF', valign: 'middle',
  });

  footer(s, ++pageCounter, TOTAL);
}

// ═════════════════════════════════════════════════════════════════════════
// SLAYT 19 — TEŞEKKÜRLER / SORULAR
// ═════════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  bgFill(s, NAVY_DARK);

  s.addShape('rect', { x: 0, y: 0, w: W, h: 0.12, fill: { color: ACCENT }, line: { color: ACCENT } });
  s.addShape('rect', { x: 0, y: H - 0.12, w: W, h: 0.12, fill: { color: ACCENT }, line: { color: ACCENT } });

  s.addText('Teşekkürler', {
    x: 0.6, y: 2.3, w: 12, h: 1.6,
    fontFace: FONT_HEAD, fontSize: 88, bold: true, color: 'FFFFFF',
  });
  s.addText('Sorular & Tartışma', {
    x: 0.6, y: 3.9, w: 12, h: 0.6,
    fontFace: FONT_HEAD, fontSize: 28, italic: true, color: ACCENT_SOFT,
  });

  s.addShape('rect', { x: 0.6, y: 4.8, w: 1.5, h: 0.04, fill: { color: ACCENT }, line: { color: ACCENT } });

  // Sağ alt: kim
  s.addText('Gökhan Güçlü', { x: 0.6, y: 5.0, w: 12, h: 0.5,
    fontFace: FONT_HEAD, fontSize: 22, bold: true, color: 'FFFFFF' });
  s.addText('222201339 · Lisans Bitirme Projesi', {
    x: 0.6, y: 5.45, w: 12, h: 0.3,
    fontFace: FONT_MONO, fontSize: 13, color: ACCENT_SOFT,
  });
  s.addText('Danışman: Doç. Dr. Bekir Parlak', {
    x: 0.6, y: 5.78, w: 12, h: 0.3,
    fontFace: FONT_BODY, fontSize: 13, italic: true, color: 'D5E1F0',
  });
}

// ─── Yaz ──────────────────────────────────────────────────────────────────
pptx.writeFile({ fileName: out }).then((f) => {
  console.log('OK →', f);
});
