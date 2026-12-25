// Sayfa arka planlarını (şablonları) çizer ve ajandadaki tıklanabilir bağlantı alanlarını verir.
import {
  PAPER_COLORS, LINE_GAP, TR_MONTHS, TR_MONTHS_SHORT, TR_DAYS, TR_DAYS_SHORT, holidayOf, iso, parseIso,
  addDays, weekStartOf, isoWeekNumber, daysInMonth, trUpper,
} from './model.js';
import { drawExtraTemplate, drawCoverArt, drawCoverLabel, NOTEBOOK_TYPES } from './journal-templates.js';

const SANS = '"Avenir Next", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif';
const SERIF = '"Iowan Old Style", "Palatino", Georgia, serif';
const HOLIDAY = '#e0503f';

export function paperOf(nb) { return PAPER_COLORS[nb?.paper] || PAPER_COLORS.white; }
function ink(nb) { return nb?.paper === 'dark' ? '#e9e9ee' : '#2b2b33'; }
function soft(nb) { return nb?.paper === 'dark' ? '#9a9caa' : '#8a8f9c'; }

function font(ctx, size, weight = 500, family = SANS) { ctx.font = `${weight} ${size}px ${family}`; }
function hline(ctx, x1, x2, y) { ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke(); }
function vline(ctx, x, y1, y2) { ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x, y2); ctx.stroke(); }
function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function alpha(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
function linesIn(ctx, x1, x2, y1, y2, gap = LINE_GAP) { for (let y = y1 + gap; y <= y2 - 4; y += gap) hline(ctx, x1, x2, y); }

// ---------- Ana çizim fonksiyonu ----------
// ctx dönüşümü: 1 birim = 1 sayfa birimi olacak şekilde ayarlı olmalı.
export function drawPageBackground(ctx, page, nb, images) {
  const P = paperOf(nb);
  const W = page.w, H = page.h;
  ctx.save();
  ctx.fillStyle = P.bg; ctx.fillRect(0, 0, W, H);
  ctx.lineWidth = 1.4; ctx.strokeStyle = P.line; ctx.fillStyle = P.dot;
  const t = page.template;
  if (t === 'pdf') {
    const img = images?.get(page.bg);
    if (img) ctx.drawImage(img, 0, 0, W, H);
  } else if (t === 'lined') drawLined(ctx, W, H, P);
  else if (t === 'grid') drawGrid(ctx, W, H, P);
  else if (t === 'dot') drawDots(ctx, 50, 50, W - 50, H - 50, P);
  else if (t === 'cornell') drawCornell(ctx, W, H, P, nb);
  else if (t === 'todo') drawTodo(ctx, W, H, P, nb);
  else if (t === 'cover') {
    drawCoverArt(ctx, W, H, nb?.coverDesign || 'solid', nb?.cover || '#b9a7f5', nb?.coverImage);
    const typeName = NOTEBOOK_TYPES.find((x) => x.id === nb?.type)?.name;
    drawCoverLabel(ctx, W, H, nb?.title || 'Defter', nb?.type && nb.type !== 'blank' ? typeName.toLocaleUpperCase('tr-TR') : '', nb?.coverDesign);
  }
  else if (t.startsWith('p-')) drawPlannerPage(ctx, page, nb, P);
  else drawExtraTemplate(ctx, page, nb, P);
  ctx.restore();
}

function drawLined(ctx, W, H, P) {
  for (let y = 150; y < H - 50; y += LINE_GAP) hline(ctx, 50, W - 50, y);
  ctx.strokeStyle = 'rgba(230,110,110,0.45)'; vline(ctx, 120, 40, H - 40);
}
function drawGrid(ctx, W, H) {
  for (let x = 60; x <= W - 50; x += LINE_GAP) vline(ctx, x, 50, H - 50);
  for (let y = 58; y <= H - 50; y += LINE_GAP) hline(ctx, 50, W - 50, y);
}
function drawDots(ctx, x1, y1, x2, y2) {
  for (let y = y1 + 10; y <= y2; y += LINE_GAP) for (let x = x1 + 10; x <= x2; x += LINE_GAP) {
    ctx.beginPath(); ctx.arc(x, y, 2.1, 0, Math.PI * 2); ctx.fill();
  }
}
function drawCornell(ctx, W, H, P, nb) {
  font(ctx, 20, 600); ctx.fillStyle = soft(nb);
  ctx.fillText('Konu:', 60, 100); ctx.fillText('Tarih:', W - 300, 100);
  ctx.lineWidth = 2; hline(ctx, 50, W - 50, 140);
  ctx.lineWidth = 1.4;
  for (let y = 140 + LINE_GAP; y < H - 300; y += LINE_GAP) hline(ctx, 300, W - 50, y);
  ctx.lineWidth = 2; vline(ctx, 290, 140, H - 300); hline(ctx, 50, W - 50, H - 300);
  font(ctx, 18, 600); ctx.fillText('Anahtar sözcükler', 60, 175); ctx.fillText('Özet', 60, H - 265);
  ctx.lineWidth = 1.4; for (let y = H - 300 + LINE_GAP * 1.5; y < H - 50; y += LINE_GAP) hline(ctx, 60, W - 50, y);
}
function drawTodo(ctx, W, H, P, nb) {
  font(ctx, 40, 600, SERIF); ctx.fillStyle = ink(nb); ctx.fillText('Yapılacaklar', 60, 105);
  ctx.lineWidth = 1.4;
  for (let y = 180; y < H - 60; y += 56) {
    hline(ctx, 60, W - 60, y + 14);
    ctx.strokeStyle = P.line; ctx.lineWidth = 2; rrect(ctx, 64, y - 22, 26, 26, 6); ctx.stroke(); ctx.lineWidth = 1.4;
  }
}

// ---------- Ajanda ----------
// Sayfa dikey (portrait) ya da yatay (landscape) olabilir; bütün ölçüler sayfa boyutundan hesaplanır.
const R = (page) => page.w - 95; // içerik sağ sınırı (sağda ay sekmeleri var)
const isLand = (page) => page.w > page.h;

function drawPlannerPage(ctx, page, nb, P) {
  const m = page.meta || {};
  const accent = nb.cover || '#b9a7f5';
  switch (page.template) {
    case 'p-cover': return drawCover(ctx, page, nb, accent);
    case 'p-year': drawYear(ctx, page, nb, P, accent); break;
    case 'p-goals': drawGoals(ctx, page, nb, P, accent); break;
    case 'p-month': drawMonth(ctx, page, nb, P, accent); break;
    case 'p-week': drawWeek(ctx, page, nb, P, accent); break;
    case 'p-day': drawDay(ctx, page, nb, P, accent); break;
    case 'p-notes': drawNotesP(ctx, page, nb, P, accent); break;
  }
  drawTabs(ctx, page, nb, accent, m);
}

function drawTabs(ctx, page, nb, accent, m) {
  const cur = page.template === 'p-month' ? m.month
    : page.template === 'p-day' ? (parseIso(m.date).getFullYear() < (m.year || 0) ? 0 : parseIso(m.date).getMonth())
    : page.template === 'p-week' ? weekMonth(m, nb) : -1;
  tabRects(page).forEach((r, i) => {
    const active = (i === 0 && page.template === 'p-year') || (i > 0 && i - 1 === cur);
    ctx.fillStyle = active ? accent : alpha(accent, i % 2 ? 0.28 : 0.42);
    rrect(ctx, r.x, r.y, r.w + 14, r.h - 5, 10); ctx.fill();
    font(ctx, isLand(page) ? 14 : 15, 700); ctx.fillStyle = active ? '#fff' : (nb.paper === 'dark' ? '#e9e9ee' : '#4a4660');
    ctx.textAlign = 'center';
    ctx.fillText(i === 0 ? 'YIL' : TR_MONTHS_SHORT[i - 1], r.x + r.w / 2 + 2, r.y + r.h / 2 + 3);
    ctx.textAlign = 'left';
  });
}
function tabRects(page) {
  const top = isLand(page) ? 70 : 110, bottom = page.h - (isLand(page) ? 30 : 60), n = 13, h = (bottom - top) / n;
  const out = [];
  for (let i = 0; i < n; i++) out.push({ x: page.w - 76, y: top + i * h, w: 62, h });
  return out;
}
function weekMonth(m) {
  const ws = parseIso(m.week);
  return ws.getFullYear() < m.year ? 0 : ws.getMonth();
}

function header(ctx, page, nb, accent, big, small) {
  const land = isLand(page);
  font(ctx, land ? 48 : 58, 600, SERIF); ctx.fillStyle = ink(nb); ctx.fillText(big, 60, land ? 88 : 108);
  if (small) {
    font(ctx, land ? 20 : 22, 600); ctx.fillStyle = accent;
    if (land) { const w = ctx.measureText(big); void w; font(ctx, 48, 600, SERIF); const bw = ctx.measureText(big).width; font(ctx, 20, 600); ctx.fillText(small, 60 + bw + 20, 86); }
    else ctx.fillText(small, 62, 145);
  }
  ctx.strokeStyle = alpha(accent, 0.8); ctx.lineWidth = 3; hline(ctx, 60, R(page), headerBottom(page));
}
const headerBottom = (page) => (isLand(page) ? 112 : 165);

function drawCover(ctx, page, nb, accent) {
  const W = page.w, H = page.h;
  if (nb.coverDesign) drawCoverArt(ctx, W, H, nb.coverDesign, accent, nb.coverImage);
  else {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, alpha(accent, 0.95)); g.addColorStop(1, alpha(accent, 0.55));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    for (let i = 0; i < 26; i++) { const x = (i * 397) % W, y = (i * 613) % H, r = 2 + (i % 4) * 2; star(ctx, x, y, r * 2, r); }
  }
  const bw = Math.min(W - 240, 760), bh = 420, bx = (W - bw) / 2, by = (H - bh) / 2;
  ctx.fillStyle = 'rgba(255,255,255,0.92)'; rrect(ctx, bx, by, bw, bh, 40); ctx.fill();
  ctx.textAlign = 'center';
  font(ctx, 150, 600, SERIF); ctx.fillStyle = '#3b3550'; ctx.fillText(String(page.meta?.year || ''), W / 2, by + 210);
  font(ctx, 34, 500); ctx.fillStyle = '#6b6385'; ctx.fillText(nb.title || 'Ajanda', W / 2, by + 290);
  font(ctx, 20, 600); ctx.fillStyle = accent; ctx.fillText('✦  FAIRY NOTEBOOK  ✦', W / 2, by + 360);
  ctx.textAlign = 'left';
}
function star(ctx, x, y, Rr, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : Rr; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill();
}

function monthCells(year, month, weekStart) {
  const first = new Date(year, month, 1);
  const start = weekStartOf(first, weekStart);
  const offset = Math.round((first - start) / 86400000);
  const rows = Math.ceil((offset + daysInMonth(year, month)) / 7);
  return { start, rows };
}

function yearMiniRect(page, i) {
  const land = isLand(page);
  const cols = land ? 4 : 3, rows = land ? 3 : 4;
  const top = headerBottom(page) + 22, availW = R(page) - 60, availH = page.h - 40 - top;
  const cw = availW / cols, ch = availH / rows;
  const col = i % cols, row = Math.floor(i / cols);
  const r = { x: 60 + col * cw, y: top + row * ch, w: cw - 20, h: ch - 18 };
  r.step = Math.min(30, (r.h - 72) / 6);
  return r;
}
function drawYear(ctx, page, nb, P, accent) {
  const y0 = page.meta.year;
  header(ctx, page, nb, accent, String(y0), 'YILLIK BAKIŞ');
  const ws = nb.weekStart ?? 1;
  for (let i = 0; i < 12; i++) {
    const r = yearMiniRect(page, i);
    font(ctx, 21, 700); ctx.fillStyle = accent; ctx.fillText(trUpper(TR_MONTHS[i]), r.x + 6, r.y + 26);
    const cw = r.w / 7;
    font(ctx, 12.5, 700); ctx.fillStyle = soft(nb); ctx.textAlign = 'center';
    for (let d = 0; d < 7; d++) ctx.fillText(TR_DAYS_SHORT[(d + ws) % 7], r.x + cw * d + cw / 2, r.y + 52);
    const { start } = monthCells(y0, i, ws);
    font(ctx, 15.5, 500);
    for (let k = 0; k < 42; k++) {
      const d = addDays(start, k); if (d.getMonth() !== i) continue;
      const col = k % 7, row = Math.floor(k / 7);
      const hol = holidayOf(d); const wk = d.getDay() === 0 || d.getDay() === 6;
      ctx.fillStyle = hol ? HOLIDAY : wk ? soft(nb) : ink(nb);
      ctx.fillText(String(d.getDate()), r.x + cw * col + cw / 2, r.y + 80 + row * r.step);
    }
    ctx.textAlign = 'left';
  }
}

function drawGoals(ctx, page, nb, P, accent) {
  header(ctx, page, nb, accent, 'Yıllık hedefler', String(page.meta.year));
  const names = ['Sağlık', 'Kariyer', 'Öğrenme', 'İlişkiler', 'Para', 'Kendim için'];
  const land = isLand(page), cols = land ? 3 : 2, rows = land ? 2 : 3;
  const top = headerBottom(page) + 30, cw = (R(page) - 60) / cols, ch = (page.h - 40 - top) / rows;
  names.forEach((n, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    const x = 60 + col * cw, y = top + row * ch, w = cw - 20, h = ch - 20;
    ctx.fillStyle = alpha(accent, 0.12); rrect(ctx, x, y, w, h, 18); ctx.fill();
    font(ctx, 22, 700); ctx.fillStyle = ink(nb); ctx.fillText(n, x + 20, y + 38);
    ctx.strokeStyle = P.line; ctx.lineWidth = 1.4; linesIn(ctx, x + 20, x + w - 20, y + 50, y + h - 10);
  });
}

function monthGrid(page, nb) {
  const { year, month } = page.meta;
  const { start, rows } = monthCells(year, month, nb.weekStart ?? 1);
  const land = isLand(page), big = nb.layout === 'monthly';
  const x = 104, y = headerBottom(page) + (land ? 44 : 50);
  let right = R(page), bottom;
  if (land) { right = R(page) - (big ? 230 : 260); bottom = page.h - 40; }
  else bottom = big ? page.h - 270 : y + Math.min(118 * rows, 700);
  const cw = (right - x) / 7, rh = (bottom - y) / rows;
  return { x, y, cw, rh, rows, start, right, bottom, land, big };
}
function drawMonth(ctx, page, nb, P, accent) {
  const { year, month } = page.meta;
  header(ctx, page, nb, accent, TR_MONTHS[month], String(year));
  const ws = nb.weekStart ?? 1;
  const g = monthGrid(page, nb);
  font(ctx, 15, 700); ctx.fillStyle = soft(nb); ctx.textAlign = 'center';
  for (let d = 0; d < 7; d++) ctx.fillText(trUpper(TR_DAYS_SHORT[(d + ws) % 7]), g.x + g.cw * d + g.cw / 2, g.y - 12);
  ctx.textAlign = 'left';
  // Hücre içi yazı çizgileri (geniş aylık sayfada kısa notlar için)
  if (g.big || g.land) {
    ctx.strokeStyle = P.line; ctx.globalAlpha = 0.55; ctx.lineWidth = 1;
    for (let r = 0; r < g.rows; r++) for (let yy = g.y + r * g.rh + 64; yy < g.y + (r + 1) * g.rh - 8; yy += 30) hline(ctx, g.x + 6, g.right - 6, yy);
    ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = P.line; ctx.lineWidth = 1.4;
  for (let r = 0; r <= g.rows; r++) hline(ctx, g.x - 40, g.right, g.y + r * g.rh);
  for (let c = 0; c <= 7; c++) vline(ctx, g.x + c * g.cw, g.y, g.y + g.rows * g.rh);
  for (let k = 0; k < g.rows * 7; k++) {
    const d = addDays(g.start, k); const col = k % 7, row = Math.floor(k / 7);
    const x = g.x + col * g.cw, y = g.y + row * g.rh;
    if (col === 0) { font(ctx, 13, 700); ctx.fillStyle = alpha(accent, 0.95); ctx.fillText('H' + isoWeekNumber(d), g.x - 36, y + 22); }
    const inMonth = d.getMonth() === month;
    const hol = inMonth && holidayOf(d);
    if (hol) { ctx.fillStyle = alpha(HOLIDAY, 0.08); ctx.fillRect(x + 1, y + 1, g.cw - 2, g.rh - 2); }
    font(ctx, 20, 600);
    ctx.fillStyle = !inMonth ? alpha('#9aa0ac', 0.45) : hol ? HOLIDAY : ink(nb);
    ctx.fillText(String(d.getDate()), x + 8, y + 26);
    if (hol) {
      font(ctx, 10.5, 600); ctx.fillStyle = HOLIDAY;
      if (g.big || g.land) wrapText(ctx, hol, x + 36, y + 16, g.cw - 42, 12, 2);
      else wrapText(ctx, hol, x + 6, y + g.rh - 26, g.cw - 10, 12, 2);
    }
  }
  if (g.land) {
    const x = g.right + 30, w = R(page) - x;
    const half = (page.h - 40 - g.y) / 2;
    [['HEDEFLER', g.y - 6], ['NOTLAR', g.y + half]].forEach(([n, yy]) => {
      font(ctx, 18, 700); ctx.fillStyle = accent; ctx.fillText(n, x, yy + 10);
      ctx.strokeStyle = P.line; linesIn(ctx, x, x + w, yy + 16, yy + half - 10, 38);
    });
  } else {
    const by = g.bottom + 44;
    ['Hedefler', 'Notlar'].forEach((n, i) => {
      const half = (R(page) - 60) / 2;
      const x = 60 + i * half, w = half - 20;
      font(ctx, 20, 700); ctx.fillStyle = accent; ctx.fillText(trUpper(n), x, by);
      ctx.strokeStyle = P.line; linesIn(ctx, x, x + w, by + 4, page.h - 50, 42);
    });
  }
}
function wrapText(ctx, text, x, y, maxW, lh, maxLines = 3) {
  const words = text.split(' '); let line = '', n = 0;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, y); y += lh; line = w; if (++n >= maxLines - 1) break; } else line = test;
  }
  if (line) ctx.fillText(line, x, y);
}

function weekBlocks(page) {
  const land = isLand(page), cols = land ? 4 : 2, rows = land ? 2 : 4;
  const top = headerBottom(page) + 25, bottom = page.h - 40;
  const bw = (R(page) - 60) / cols, bh = (bottom - top) / rows;
  const out = [];
  for (let i = 0; i < 8; i++) {
    const col = land ? i % cols : (i < 4 ? 0 : 1), row = land ? Math.floor(i / cols) : i % 4;
    out.push({ x: 60 + col * bw, y: top + row * bh, w: bw - 20, h: bh - 14 });
  }
  return out;
}
function drawWeek(ctx, page, nb, P, accent) {
  const ws = parseIso(page.meta.week); const we = addDays(ws, 6);
  header(ctx, page, nb, accent, 'Hafta ' + isoWeekNumber(ws),
    trUpper(ws.getDate() + ' ' + TR_MONTHS[ws.getMonth()] + ' – ' + we.getDate() + ' ' + TR_MONTHS[we.getMonth()] + ' ' + we.getFullYear()));
  weekBlocks(page).forEach((b, i) => {
    ctx.strokeStyle = P.line; ctx.lineWidth = 1.4;
    if (i < 7) {
      const d = addDays(ws, i); const hol = holidayOf(d);
      ctx.fillStyle = alpha(hol ? HOLIDAY : accent, 0.13); rrect(ctx, b.x, b.y, b.w, 40, 12); ctx.fill();
      font(ctx, 18, 700); ctx.fillStyle = hol ? HOLIDAY : ink(nb);
      ctx.fillText(TR_DAYS[d.getDay()], b.x + 12, b.y + 27);
      font(ctx, 18, 600); ctx.textAlign = 'right'; ctx.fillText(d.getDate() + ' ' + TR_MONTHS[d.getMonth()].slice(0, 3), b.x + b.w - 12, b.y + 27); ctx.textAlign = 'left';
      if (hol) { font(ctx, 12, 600); ctx.fillStyle = HOLIDAY; wrapText(ctx, hol, b.x + 12, b.y + 58, b.w - 20, 13, 2); }
      linesIn(ctx, b.x + 6, b.x + b.w - 6, b.y + 40, b.y + b.h, 40);
    } else {
      font(ctx, 18, 700); ctx.fillStyle = accent; ctx.fillText('YAPILACAKLAR', b.x + 4, b.y + 27);
      for (let y = b.y + 60; y < b.y + b.h - 10; y += 40) {
        ctx.lineWidth = 2; ctx.strokeStyle = alpha(accent, 0.7); rrect(ctx, b.x + 6, y - 18, 20, 20, 5); ctx.stroke();
        ctx.lineWidth = 1.4; ctx.strokeStyle = P.line; hline(ctx, b.x + 36, b.x + b.w - 6, y + 4);
      }
    }
  });
}

function dayLayout(page) {
  const land = isLand(page);
  if (!land) return { land, progR: 430, rx: 465, rw: R(page) - 465, notesX: 465, notesW: R(page) - 465, notesY: 870 };
  const colW = (R(page) - 60 - 60) / 3;
  return { land, progR: 60 + colW, rx: 60 + colW + 30, rw: colW, notesX: 60 + colW * 2 + 60, notesW: colW, notesY: 200 };
}
// Günlük sayfa türleri
export const DAY_STYLES = [
  { id: 'planner', name: 'Günlük planlayıcı', desc: 'Program, öncelikler, yapılacaklar, notlar' },
  { id: 'diary', name: 'Günlük not', desc: 'Tarih ve tam sayfa çizgili yazı alanı' },
  { id: 'gratitude', name: 'Şükür ve ruh hâli', desc: '3 şükür, ruh hâli, günün anı, yarın için' },
  { id: 'schedule', name: 'Saatlik program', desc: '06:00–23:00 yarım saatlik dilimler' },
  { id: 'blank', name: 'Düz boş', desc: 'Yalnızca tarih; altı tamamen boş' },
  { id: 'dotted', name: 'Noktalı', desc: 'Tarih ve noktalı sayfa' },
];
function dayHeader(ctx, page, nb, accent) {
  const d = parseIso(page.meta.date); const hol = holidayOf(d); const land = isLand(page);
  font(ctx, land ? 80 : 96, 600, SERIF); ctx.fillStyle = hol ? HOLIDAY : ink(nb); ctx.fillText(String(d.getDate()), 60, land ? 100 : 135);
  const nx = 60 + ctx.measureText(String(d.getDate())).width + 22;
  font(ctx, land ? 26 : 30, 600); ctx.fillStyle = ink(nb); ctx.fillText(TR_DAYS[d.getDay()], nx, land ? 62 : 88);
  font(ctx, land ? 19 : 22, 600); ctx.fillStyle = accent; ctx.fillText(trUpper(TR_MONTHS[d.getMonth()] + ' ' + d.getFullYear()) + '  ·  HAFTA ' + isoWeekNumber(d), nx, land ? 94 : 124);
  if (hol) { font(ctx, 17, 700); ctx.fillStyle = HOLIDAY; if (land) ctx.fillText(hol, nx + 420, 94); else ctx.fillText(hol, nx, 152); }
  const hb = land ? 118 : 170;
  ctx.strokeStyle = alpha(accent, 0.8); ctx.lineWidth = 3; hline(ctx, 60, R(page), hb);
  return hb;
}
function face(ctx, cx, cy, r, mood, color) {
  ctx.lineWidth = 2; ctx.strokeStyle = color;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = color; [-1, 1].forEach((k) => { ctx.beginPath(); ctx.arc(cx + k * r * 0.35, cy - r * 0.2, r * 0.09, 0, Math.PI * 2); ctx.fill(); });
  ctx.beginPath();
  const my = cy + r * 0.35, c = (mood - 2) * r * 0.22; // -2..2 → üzgün..mutlu
  ctx.moveTo(cx - r * 0.4, my - c * 0.3); ctx.quadraticCurveTo(cx, my + c, cx + r * 0.4, my - c * 0.3); ctx.stroke();
}
function section(ctx, nb, accent, title, x, y) { font(ctx, 18, 700); ctx.fillStyle = accent; ctx.fillText(title, x, y); }
function drawDayAlt(ctx, page, nb, P, accent, style) {
  const hb = dayHeader(ctx, page, nb, accent);
  const land = isLand(page), Rr = R(page), H = page.h;
  ctx.strokeStyle = P.line; ctx.lineWidth = 1.4;
  if (style === 'blank') return;
  if (style === 'dotted') { ctx.fillStyle = P.dot; drawDots(ctx, 50, hb + 6, Rr, H - 50); return; }
  if (style === 'diary') {
    linesIn(ctx, 60, Rr, hb + 10, H - 120, LINE_GAP);
    section(ctx, nb, accent, 'RUH HÂLİM', 60, H - 70);
    for (let i = 0; i < 5; i++) face(ctx, 210 + i * 64, H - 77, 20, 4 - i, alpha(accent, 0.9));
    return;
  }
  if (style === 'gratitude') {
    const colW = land ? (Rr - 60 - 40) / 2 : Rr - 60;
    const x1 = 60, x2 = land ? 60 + colW + 40 : 60;
    let y = hb + 40;
    section(ctx, nb, accent, 'BUGÜN ŞÜKRETTİĞİM 3 ŞEY', x1, y);
    for (let i = 0; i < 3; i++) {
      const yy = y + 46 + i * 52;
      ctx.fillStyle = alpha(accent, 0.18); ctx.beginPath(); ctx.arc(x1 + 14, yy - 6, 13, 0, Math.PI * 2); ctx.fill();
      font(ctx, 15, 700); ctx.fillStyle = ink(nb); ctx.textAlign = 'center'; ctx.fillText(String(i + 1), x1 + 14, yy - 1); ctx.textAlign = 'left';
      ctx.strokeStyle = P.line; hline(ctx, x1 + 38, x1 + colW, yy + 8);
    }
    y += 230;
    section(ctx, nb, accent, 'RUH HÂLİM', x1, y);
    for (let i = 0; i < 5; i++) face(ctx, x1 + 30 + i * 74, y + 50, 25, 4 - i, alpha(accent, 0.9));
    y += 110;
    section(ctx, nb, accent, 'BUGÜNÜN EN GÜZEL ANI', x1, y);
    const momentEnd = land ? H - 50 : y + 230;
    ctx.fillStyle = alpha(accent, 0.08); rrect(ctx, x1, y + 14, colW, momentEnd - y - 14, 16); ctx.fill();
    ctx.strokeStyle = P.line; linesIn(ctx, x1 + 14, x1 + colW - 14, y + 14, momentEnd - 6, 42);
    let y2 = land ? hb + 40 : momentEnd + 50;
    const rest = (H - 50 - y2) / 2;
    section(ctx, nb, accent, 'KENDİME NOTUM', x2, y2); ctx.strokeStyle = P.line; linesIn(ctx, x2, x2 + colW, y2 + 6, y2 + rest - 20, 42);
    y2 += rest;
    section(ctx, nb, accent, 'YARIN İÇİN', x2, y2); ctx.strokeStyle = P.line; linesIn(ctx, x2, x2 + colW, y2 + 6, H - 50, 42);
    return;
  }
  if (style === 'schedule') {
    const listX = land ? Rr - (Rr - 60) * 0.3 : Rr - 300;
    const top = hb + 30, rows = 18, rh = (H - 50 - top) / rows;
    for (let i = 0; i < rows; i++) {
      const y = top + i * rh;
      font(ctx, 15, 600); ctx.fillStyle = soft(nb); ctx.fillText(String(6 + i).padStart(2, '0') + ':00', 60, y + 20);
      ctx.strokeStyle = P.line; ctx.lineWidth = 1.4; hline(ctx, 60, listX - 30, y + rh);
      ctx.setLineDash([4, 6]); ctx.globalAlpha = 0.7; hline(ctx, 130, listX - 30, y + rh / 2); ctx.setLineDash([]); ctx.globalAlpha = 1;
    }
    vline(ctx, 122, top, H - 50);
    section(ctx, nb, accent, 'YAPILACAKLAR', listX, top + 4);
    const half = top + (H - 50 - top) * 0.55;
    for (let y = top + 44; y < half; y += 44) {
      ctx.lineWidth = 2; ctx.strokeStyle = alpha(accent, 0.7); rrect(ctx, listX + 2, y - 20, 22, 22, 5); ctx.stroke();
      ctx.lineWidth = 1.4; ctx.strokeStyle = P.line; hline(ctx, listX + 36, Rr, y + 6);
    }
    section(ctx, nb, accent, 'NOTLAR', listX, half + 30);
    ctx.strokeStyle = P.line; linesIn(ctx, listX, Rr, half + 36, H - 50, 42);
  }
}
function drawDay(ctx, page, nb, P, accent) {
  const style = page.meta.style || 'planner';
  if (style !== 'planner') return drawDayAlt(ctx, page, nb, P, accent, style);
  const d = parseIso(page.meta.date);
  const hol = holidayOf(d);
  const L = dayLayout(page);
  const bigY = L.land ? 100 : 135;
  font(ctx, L.land ? 80 : 96, 600, SERIF); ctx.fillStyle = hol ? HOLIDAY : ink(nb); ctx.fillText(String(d.getDate()), 60, bigY);
  const nx = 60 + ctx.measureText(String(d.getDate())).width + 22;
  font(ctx, L.land ? 26 : 30, 600); ctx.fillStyle = ink(nb); ctx.fillText(TR_DAYS[d.getDay()], nx, L.land ? 62 : 88);
  font(ctx, L.land ? 19 : 22, 600); ctx.fillStyle = accent; ctx.fillText(trUpper(TR_MONTHS[d.getMonth()] + ' ' + d.getFullYear()) + '  ·  HAFTA ' + isoWeekNumber(d), nx, L.land ? 94 : 124);
  if (hol) { font(ctx, 17, 700); ctx.fillStyle = HOLIDAY; if (L.land) ctx.fillText(hol, nx + 420, 94); else ctx.fillText(hol, nx, 152); }
  const hb = L.land ? 118 : 170;
  ctx.strokeStyle = alpha(accent, 0.8); ctx.lineWidth = 3; hline(ctx, 60, R(page), hb);
  // Program
  const ty = hb + 38;
  font(ctx, 18, 700); ctx.fillStyle = accent; ctx.fillText('PROGRAM', 60, ty);
  ctx.strokeStyle = P.line; ctx.lineWidth = 1.4;
  const top = ty + 14, rowH = (page.h - 50 - top) / 16;
  for (let i = 0; i < 16; i++) {
    const y = top + i * rowH;
    font(ctx, 14.5, 600); ctx.fillStyle = soft(nb); ctx.fillText(String(7 + i).padStart(2, '0') + ':00', 60, y + Math.min(22, rowH * 0.6));
    hline(ctx, 60, L.progR, y + rowH);
  }
  vline(ctx, 118, top, page.h - 50);
  // Öncelikler
  const rx = L.rx, rw = L.rw;
  font(ctx, 18, 700); ctx.fillStyle = accent; ctx.fillText('ÖNCELİKLER', rx, ty);
  for (let i = 0; i < 3; i++) {
    const y = ty + 40 + i * 50;
    ctx.fillStyle = alpha(accent, 0.18); ctx.beginPath(); ctx.arc(rx + 14, y - 6, 13, 0, Math.PI * 2); ctx.fill();
    font(ctx, 15, 700); ctx.fillStyle = ink(nb); ctx.textAlign = 'center'; ctx.fillText(String(i + 1), rx + 14, y - 1); ctx.textAlign = 'left';
    ctx.strokeStyle = P.line; hline(ctx, rx + 38, rx + rw, y + 8);
  }
  // Yapılacaklar
  const tdy = ty + 220;
  font(ctx, 18, 700); ctx.fillStyle = accent; ctx.fillText('YAPILACAKLAR', rx, tdy);
  const tdEnd = L.land ? page.h - 50 : L.notesY - 50;
  for (let y = tdy + 40; y < tdEnd; y += 46) {
    ctx.lineWidth = 2; ctx.strokeStyle = alpha(accent, 0.7); rrect(ctx, rx + 2, y - 20, 22, 22, 5); ctx.stroke();
    ctx.lineWidth = 1.4; ctx.strokeStyle = P.line; hline(ctx, rx + 36, rx + rw, y + 6);
  }
  // Notlar
  const ny = L.land ? ty : L.notesY;
  font(ctx, 18, 700); ctx.fillStyle = accent; ctx.fillText('NOTLAR', L.notesX, ny);
  ctx.strokeStyle = P.line; linesIn(ctx, L.notesX, L.notesX + L.notesW, ny + 4, page.h - 140, 42);
  // Su takibi
  font(ctx, 16, 700); ctx.fillStyle = accent; ctx.fillText('SU', L.notesX, page.h - 88);
  for (let i = 0; i < 8; i++) {
    const cx = L.notesX + 60 + i * Math.min(44, (L.notesW - 70) / 8), cy = page.h - 94;
    ctx.lineWidth = 2; ctx.strokeStyle = alpha('#5aa9e6', 0.8);
    ctx.beginPath(); ctx.moveTo(cx, cy - 16); ctx.quadraticCurveTo(cx + 13, cy, cx + 11, cy + 6);
    ctx.arc(cx, cy + 4, 11, 0.2, Math.PI - 0.2); ctx.quadraticCurveTo(cx - 13, cy, cx, cy - 16); ctx.stroke();
  }
}

function drawNotesP(ctx, page, nb, P, accent) {
  header(ctx, page, nb, accent, 'Notlar', '');
  ctx.fillStyle = P.dot; drawDots(ctx, 50, headerBottom(page) + 10, R(page), page.h - 50);
}

// ---------- Bağlantılar (dokununca ilgili sayfaya git) ----------
export function plannerLinks(page, nb) {
  if (!page.template?.startsWith('p-') || page.template === 'p-cover') return [];
  const links = [];
  const year = nb.year || page.meta?.year;
  tabRects(page).forEach((r, i) => links.push({ ...r, target: i === 0 ? { kind: 'year' } : { kind: 'month', year, month: i - 1 } }));
  const t = page.template, m = page.meta || {};
  if (t === 'p-year') {
    for (let i = 0; i < 12; i++) {
      const r = yearMiniRect(page, i);
      links.push({ x: r.x, y: r.y, w: r.w, h: 36, target: { kind: 'month', year, month: i } });
      const ws = nb.weekStart ?? 1; const cw = r.w / 7; const { start } = monthCells(year, i, ws);
      for (let k = 0; k < 42; k++) {
        const d = addDays(start, k); if (d.getMonth() !== i) continue;
        const col = k % 7, row = Math.floor(k / 7);
        links.push({ x: r.x + cw * col, y: r.y + 62 + row * r.step, w: cw, h: r.step, target: { kind: 'day', date: iso(d) } });
      }
    }
  } else if (t === 'p-month') {
    const g = monthGrid(page, nb);
    for (let k = 0; k < g.rows * 7; k++) {
      const d = addDays(g.start, k); const col = k % 7, row = Math.floor(k / 7);
      if (col === 0 && nb.layout !== 'monthly') links.push({ x: g.x - 40, y: g.y + row * g.rh, w: 40, h: g.rh, target: { kind: 'week', week: iso(d), year } });
      if (d.getMonth() === m.month) links.push({ x: g.x + col * g.cw, y: g.y + row * g.rh, w: 40, h: 36, target: { kind: 'day', date: iso(d) } });
    }
  } else if (t === 'p-week') {
    const ws = parseIso(m.week);
    weekBlocks(page).slice(0, 7).forEach((b, i) => links.push({ x: b.x, y: b.y, w: b.w, h: 40, target: { kind: 'day', date: iso(addDays(ws, i)) } }));
    links.push({ x: 60, y: 30, w: 500, h: headerBottom(page) - 40, target: { kind: 'month', year, month: weekMonth(m) } });
  } else if (t === 'p-day') {
    const d = parseIso(m.date);
    const target = nb.layout === 'monthly' ? { kind: 'month', year, month: d.getFullYear() < year ? 0 : d.getMonth() } : { kind: 'week', week: iso(weekStartOf(d, nb.weekStart ?? 1)), year };
    links.push({ x: 60, y: 30, w: 640, h: (isLand(page) ? 118 : 170) - 40, target });
  }
  return links;
}
