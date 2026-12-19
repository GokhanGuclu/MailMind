// API mesaj nesnesini UI'da görselleştirme için pratik dönüştürücüler.

import type { ApiMessage } from '../api/messages';

/**
 * "Apple <noreply@email.apple.com>" → "Apple"
 * "noreply@email.apple.com" → "noreply@email.apple.com"
 * Boş/null → "(bilinmeyen)"
 */
export function senderName(from: string | null | undefined): string {
  if (!from) return '(bilinmeyen)';
  const m = from.match(/^\s*"?([^"<]+?)"?\s*<.+>\s*$/);
  if (m && m[1].trim()) return m[1].trim();
  return from.trim();
}

/**
 * "Apple <noreply@email.apple.com>" → "noreply@email.apple.com"
 */
export function senderEmail(from: string | null | undefined): string {
  if (!from) return '';
  const m = from.match(/<([^>]+)>/);
  if (m) return m[1].trim();
  return from.trim();
}

/**
 * ISO tarih → UI'da kısa format:
 *  - bugünse "HH:MM"
 *  - dünse "Dün"
 *  - bu hafta içindeyse "Pzt" / "Sal" / ...
 *  - eski ise "DD MMM" (örn "5 Mar")
 */
const DAYS_TR = ['Pazar', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const MONTHS_TR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

export function shortDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const same = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  if (same(d, now)) {
    return d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  }
  const y = new Date(now);
  y.setDate(now.getDate() - 1);
  if (same(d, y)) return 'Dün';
  const diff = (now.getTime() - d.getTime()) / 86_400_000;
  if (diff < 7) return DAYS_TR[d.getDay()];
  return `${d.getDate()} ${MONTHS_TR[d.getMonth()]}`;
}

/**
 * Backend kategori string'i (örn "Güvenlik/Uyarı", "Pazarlama") →
 * CategoryBadge için 6 normalize edilmiş UI anahtarından biri.
 * Bilinmeyen kategori → 'notify' (genel bildirim grubu).
 */
export type CategoryUi = 'urgent' | 'personal' | 'security' | 'notify' | 'spam' | 'other';

// Manuel kategori değiştirme menüsünde gösterilen seçenekler.
// BERTurk fine-tune modelinin ürettiği 10 sınıfla birebir.
export const CATEGORY_OPTIONS = [
  'İş/Acil',
  'Kişisel',
  'Güvenlik/Uyarı',
  'Spam',
  'Pazarlama',
  'Sosyal Medya',
  'Abonelik/Fatura',
  'Eğitim/Öğretim',
  'Sağlık',
  'Diğer',
];

export function categoryUiKey(cat: string | null | undefined): CategoryUi | null {
  if (!cat) return null;
  if (cat.includes('İş') || cat.includes('Acil')) return 'urgent';
  if (cat === 'Kişisel') return 'personal';
  if (cat.includes('Güvenlik')) return 'security';
  if (cat === 'Spam') return 'spam';
  if (cat === 'Diğer') return 'other';
  // Pazarlama, Sosyal Medya, Abonelik/Fatura, Eğitim/Öğretim, Sağlık, Bildirim
  return 'notify';
}

export function preview(msg: Pick<ApiMessage, 'snippet' | 'bodyText'>): string {
  if (msg.snippet && msg.snippet.trim()) return msg.snippet.trim();
  if (msg.bodyText) {
    const t = msg.bodyText.replace(/\s+/g, ' ').trim();
    return t.length > 140 ? t.slice(0, 140) + '…' : t;
  }
  return '';
}
