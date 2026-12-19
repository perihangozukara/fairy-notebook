// Fairy Notebook — veri modeli, şablon listesi, takvim yardımcıları, ajanda üretici
import { EXTRA_TEMPLATE_NAMES, NOTEBOOK_TYPES } from './journal-templates.js';
export const PAGE_W = 1000;
export const PAGE_H = 1414; // A4 oranı (1 : 1.414)
export const FORMAT = 'fairy-notebook';
export const FORMAT_VERSION = 1;

export const uid = () =>
  (Date.now().toString(36) + Math.random().toString(36).slice(2, 9)).toUpperCase();

export const TR_MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
export const TR_MONTHS_SHORT = ['OCA', 'ŞUB', 'MAR', 'NİS', 'MAY', 'HAZ', 'TEM', 'AĞU', 'EYL', 'EKİ', 'KAS', 'ARA'];
export const TR_DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
export const TR_DAYS_SHORT = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

export const PAPER_COLORS = {
  white: { name: 'Beyaz', bg: '#ffffff', line: '#cfd8e3', dot: '#b8c2cf' },
  cream: { name: 'Krem', bg: '#fdf8ee', line: '#e2d6bf', dot: '#cdbfa4' },
  gray: { name: 'Gri', bg: '#f3f4f6', line: '#d3d7de', dot: '#bcc2cc' },
  dark: { name: 'Koyu', bg: '#26272b', line: '#3d3f46', dot: '#4b4e57' },
};

export const COVER_COLORS = ['#b9a7f5', '#f7a8c4', '#9fd8c8', '#ffd28a', '#a9cdf5', '#f6b38f', '#c7d59a', '#3d3a5c', '#e8e1d5', '#ff8fa3'];

// Sayfa şablonları (defter sayfaları)
export const PAGE_TEMPLATES = [
  { id: 'lined', name: 'Çizgili' },
  { id: 'grid', name: 'Kareli' },
  { id: 'dot', name: 'Noktalı' },
  { id: 'blank', name: 'Boş' },
  { id: 'cornell', name: 'Cornell' },
  { id: 'todo', name: 'Yapılacaklar' },
];

export const LINE_GAP = 44; // çizgili / kareli aralık (sayfa birimi)

// ---- Türkiye resmî tatilleri ----
// Sabit tatiller her yıl aynı. Dinî bayramlar Diyanet takviminden (2026, 2027).
const FIXED_HOLIDAYS = {
  '01-01': 'Yılbaşı',
  '04-23': 'Ulusal Egemenlik ve Çocuk Bayramı',
  '05-01': 'Emek ve Dayanışma Günü',
  '05-19': 'Atatürk\'ü Anma, Gençlik ve Spor Bayramı',
  '07-15': 'Demokrasi ve Millî Birlik Günü',
  '08-30': 'Zafer Bayramı',
  '10-29': 'Cumhuriyet Bayramı',
};
const RELIGIOUS = {
  2026: { '03-19': 'Ramazan Bayramı Arefesi', '03-20': 'Ramazan Bayramı', '03-21': 'Ramazan Bayramı', '03-22': 'Ramazan Bayramı',
          '05-26': 'Kurban Bayramı Arefesi', '05-27': 'Kurban Bayramı', '05-28': 'Kurban Bayramı', '05-29': 'Kurban Bayramı', '05-30': 'Kurban Bayramı' },
  2027: { '03-08': 'Ramazan Bayramı Arefesi', '03-09': 'Ramazan Bayramı', '03-10': 'Ramazan Bayramı', '03-11': 'Ramazan Bayramı',
          '05-15': 'Kurban Bayramı Arefesi', '05-16': 'Kurban Bayramı', '05-17': 'Kurban Bayramı', '05-18': 'Kurban Bayramı', '05-19': 'Kurban Bayramı' },
};
export function holidayOf(date) {
  const key = pad(date.getMonth() + 1) + '-' + pad(date.getDate());
  const rel = RELIGIOUS[date.getFullYear()]?.[key];
  const fix = FIXED_HOLIDAYS[key];
  if (rel && fix) return fix + ' · ' + rel;
  return rel || fix || null;
}
export const hasReligiousData = (year) => !!RELIGIOUS[year];

// ---- Tarih yardımcıları ----
export const pad = (n) => String(n).padStart(2, '0');
export const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const parseIso = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export function weekStartOf(d, weekStart = 1) {
  const diff = (d.getDay() - weekStart + 7) % 7;
  return addDays(d, -diff);
}
export function isoWeekNumber(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t - y0) / 86400000 + 1) / 7);
}
export const daysInMonth = (y, m) => new Date(y, m + 1, 0).getDate();
export const trUpper = (s) => s.toLocaleUpperCase('tr-TR');

export function formatLongDate(d) {
  return d.getDate() + ' ' + TR_MONTHS[d.getMonth()] + ' ' + d.getFullYear() + ', ' + TR_DAYS[d.getDay()];
}

// ---- Nesne oluşturucular ----
export function newPage(template, extra = {}) {
  return { id: uid(), template, w: PAGE_W, h: PAGE_H, strokes: [], items: [], ...extra };
}

// Defterin yönüne göre sayfa (dikey: 1000×1414, yatay: 1414×1000)
export const dimsFor = (nb) => (nb?.orient === 'landscape' ? { w: PAGE_H, h: PAGE_W } : { w: PAGE_W, h: PAGE_H });
export function newPageFor(nb, template, extra = {}) { return newPage(template, { ...dimsFor(nb), ...extra }); }

export function newNotebook({ title, cover, defaultTemplate = 'lined', paper = 'white', pages = 1, orient = 'portrait', type = 'blank', coverDesign = null }) {
  const nb = {
    id: uid(), kind: 'notebook', title: title || 'Yeni defter', cover: cover || COVER_COLORS[0],
    defaultTemplate, paper, orient, type, coverDesign, createdAt: Date.now(), updatedAt: Date.now(), pageIds: [],
  };
  const pageObjs = [];
  if (coverDesign) pageObjs.push(newPageFor(nb, 'cover'));
  const typeDef = NOTEBOOK_TYPES.find((x) => x.id === type);
  if (typeDef && Array.isArray(typeDef.pages)) typeDef.pages.forEach((t) => pageObjs.push(newPageFor(nb, t)));
  else for (let i = 0; i < pages; i++) pageObjs.push(newPageFor(nb, defaultTemplate));
  nb.pageIds = pageObjs.map((p) => p.id);
  return { nb, pages: pageObjs };
}

// Ajanda üretici: yılı seç, bütün sayfalar oluşsun
// layout: 'classic' (yıllık + aylık + haftalık) ya da 'monthly' (her ay tek geniş sayfa)
export function newPlanner({ title, cover, year, weekStart = 1, weekly = true, daily = false, notes = 6, paper = 'white', orient = 'portrait', layout = 'classic', goals = true, coverDesign = null }) {
  const nb = {
    id: uid(), kind: 'planner', title: title || (year + ' Ajandam'), cover: cover || COVER_COLORS[0],
    defaultTemplate: 'dot', paper, year, weekStart, orient, layout, coverDesign, createdAt: Date.now(), updatedAt: Date.now(), pageIds: [],
  };
  if (layout === 'monthly') weekly = false;
  const newPage = (t, extra) => newPageFor(nb, t, extra);
  const pages = [];
  pages.push(newPage('p-cover', { meta: { year } }));
  pages.push(newPage('p-year', { meta: { year } }));
  if (goals) pages.push(newPage('p-goals', { meta: { year } }));
  const seenWeeks = new Set();
  for (let m = 0; m < 12; m++) {
    pages.push(newPage('p-month', { meta: { year, month: m } }));
    if (weekly) {
      // Pazartesisi (hafta başı) bu ayda olan haftalar; yılın ilk haftası önceki yıldan başlayabilir
      let d = new Date(year, m, 1);
      const end = new Date(year, m, daysInMonth(year, m));
      for (; d <= end; d = addDays(d, 1)) {
        const ws = weekStartOf(d, weekStart);
        const key = iso(ws);
        const belongs = (ws.getMonth() === m && ws.getFullYear() === year) || (m === 0 && ws.getFullYear() < year);
        if (belongs && !seenWeeks.has(key)) {
          seenWeeks.add(key);
          pages.push(newPage('p-week', { meta: { year, week: key } }));
        }
      }
    }
    if (daily) {
      for (let day = 1; day <= daysInMonth(year, m); day++) {
        pages.push(newPage('p-day', { meta: { year, date: iso(new Date(year, m, day)) } }));
      }
    }
  }
  for (let i = 0; i < notes; i++) pages.push(newPage('p-notes', { meta: { year } }));
  nb.pageIds = pages.map((p) => p.id);
  return { nb, pages };
}

// Ajandada bir sayfanın tarih sırasındaki yeri (yeni günlük/haftalık sayfa eklerken)
export function plannerSortKey(page) {
  const t = page.template, m = page.meta || {};
  if (t === 'p-cover') return '0000';
  if (t === 'p-year') return '0001';
  if (t === 'p-goals') return '0002';
  if (t === 'p-month') return m.year + '-' + pad(m.month + 1) + '-00-0';
  if (t === 'p-week') {
    const ws = parseIso(m.week);
    // Önceki yıldan başlayan ilk hafta Ocak'a ait
    const d = ws.getFullYear() < m.year ? new Date(m.year, 0, 1) : ws;
    return iso(d) + '-1';
  }
  if (t === 'p-day') return m.date + '-2';
  return null; // notlar ve diğer sayfalar: yer değiştirmez
}

export function pageTitle(page) {
  const t = page.template, m = page.meta || {};
  switch (t) {
    case 'p-cover': return 'Kapak';
    case 'p-year': return m.year + ' Yıllık';
    case 'p-goals': return 'Yıllık hedefler';
    case 'p-month': return TR_MONTHS[m.month] + ' ' + m.year;
    case 'p-week': {
      const ws = parseIso(m.week); const we = addDays(ws, 6);
      return 'Hafta ' + isoWeekNumber(ws) + ' · ' + ws.getDate() + ' ' + TR_MONTHS[ws.getMonth()].slice(0, 3) + ' – ' + we.getDate() + ' ' + TR_MONTHS[we.getMonth()].slice(0, 3);
    }
    case 'p-day': {
      const d = parseIso(m.date);
      const st = { diary: ' · Günlük not', gratitude: ' · Şükür', schedule: ' · Saatlik', blank: ' · Boş', dotted: ' · Noktalı' }[m.style] || '';
      return d.getDate() + ' ' + TR_MONTHS[d.getMonth()] + ' ' + TR_DAYS_SHORT[d.getDay()] + st;
    }
    case 'p-notes': return 'Notlar';
    case 'pdf': return 'PDF sayfası';
    case 'cover': return 'Kapak';
    default: return EXTRA_TEMPLATE_NAMES[t] || (PAGE_TEMPLATES.find((x) => x.id === t) || { name: 'Sayfa' }).name;
  }
}
