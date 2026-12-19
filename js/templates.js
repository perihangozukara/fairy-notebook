// Sayfa arka planlarını (şablonları) çizer ve ajandadaki tıklanabilir bağlantı alanlarını verir.
import {
  PAPER_COLORS, LINE_GAP, TR_MONTHS, TR_MONTHS_SHORT, TR_DAYS, TR_DAYS_SHORT, holidayOf, iso, parseIso,
  addDays, weekStartOf, isoWeekNumber, daysInMonth, trUpper,
} from './model.js';

const SANS = '"Avenir Next", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif';
const SERIF = '"Iowan Old Style", "Palatino", Georgia, serif';
const HOLIDAY = '#e0503f';
const CONTENT_R = 905; // içerik sağ sınırı (sağda ay sekmeleri var)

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
  else if (t.startsWith('p-')) drawPlannerPage(ctx, page, nb, P);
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
  const tabs = tabRects(page);
  tabs.forEach((r, i) => {
    const active = (i === 0 && page.template === 'p-year') || (i > 0 && i - 1 === cur);
    ctx.fillStyle = active ? accent : alpha(accent, i % 2 ? 0.28 : 0.42);
    rrect(ctx, r.x, r.y, r.w + 14, r.h - 6, 10); ctx.fill();
    font(ctx, 15, 700); ctx.fillStyle = active ? '#fff' : (nb.paper === 'dark' ? '#e9e9ee' : '#4a4660');
    ctx.textAlign = 'center';
    ctx.fillText(i === 0 ? 'YIL' : TR_MONTHS_SHORT[i - 1], r.x + r.w / 2 + 2, r.y + r.h / 2 + 3);
    ctx.textAlign = 'left';
  });
}
function tabRects(page) {
  const top = 110, bottom = page.h - 60, n = 13, h = (bottom - top) / n;
  const out = [];
  for (let i = 0; i < n; i++) out.push({ x: page.w - 76, y: top + i * h, w: 62, h });
  return out;
}
function weekMonth(m) {
  const ws = parseIso(m.week);
  return ws.getFullYear() < m.year ? 0 : ws.getMonth();
}

function header(ctx, nb, accent, big, small) {
  font(ctx, 58, 600, SERIF); ctx.fillStyle = ink(nb); ctx.fillText(big, 60, 108);
  if (small) { font(ctx, 22, 600); ctx.fillStyle = accent; ctx.fillText(small, 62, 145); }
  ctx.strokeStyle = alpha(accent, 0.8); ctx.lineWidth = 3; hline(ctx, 60, CONTENT_R, 165);
}

function drawCover(ctx, page, nb, accent) {
  const W = page.w, H = page.h;
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, alpha(accent, 0.95)); g.addColorStop(1, alpha(accent, 0.55));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  for (let i = 0; i < 26; i++) { // yıldız tozu
    const x = (i * 397) % W, y = (i * 613) % H, r = 2 + (i % 4) * 2;
    star(ctx, x, y, r * 2, r);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.92)'; rrect(ctx, 120, 470, W - 240, 420, 40); ctx.fill();
  ctx.textAlign = 'center';
  font(ctx, 150, 600, SERIF); ctx.fillStyle = '#3b3550'; ctx.fillText(String(page.meta?.year || ''), W / 2, 680);
  font(ctx, 34, 500); ctx.fillStyle = '#6b6385'; ctx.fillText(nb.title || 'Ajanda', W / 2, 760);
  font(ctx, 20, 600); ctx.fillStyle = accent; ctx.fillText('✦  FAIRY NOTEBOOK  ✦', W / 2, 830);
  ctx.textAlign = 'left';
}
function star(ctx, x, y, R, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill();
}

function monthCells(year, month, weekStart) {
  const first = new Date(year, month, 1);
  const start = weekStartOf(first, weekStart);
  const offset = Math.round((first - start) / 86400000);
  const rows = Math.ceil((offset + daysInMonth(year, month)) / 7);
  return { start, rows };
}

function drawYear(ctx, page, nb, P, accent) {
  const y0 = page.meta.year;
  header(ctx, nb, accent, String(y0), 'YILLIK BAKIŞ');
  const ws = nb.weekStart ?? 1;
  for (let i = 0; i < 12; i++) {
    const r = yearMiniRect(i);
    font(ctx, 22, 700); ctx.fillStyle = accent; ctx.fillText(trUpper(TR_MONTHS[i]), r.x + 6, r.y + 26);
    const cw = r.w / 7;
    font(ctx, 13, 700); ctx.fillStyle = soft(nb); ctx.textAlign = 'center';
    for (let d = 0; d < 7; d++) ctx.fillText(TR_DAYS_SHORT[(d + ws) % 7], r.x + cw * d + cw / 2, r.y + 54);
    const { start } = monthCells(y0, i, ws);
    font(ctx, 16, 500);
    for (let k = 0; k < 42; k++) {
      const d = addDays(start, k); if (d.getMonth() !== i) continue;
      const col = k % 7, row = Math.floor(k / 7);
      const hol = holidayOf(d);
      const wk = d.getDay() === 0 || d.getDay() === 6;
      ctx.fillStyle = hol ? HOLIDAY : wk ? soft(nb) : ink(nb);
      ctx.fillText(String(d.getDate()), r.x + cw * col + cw / 2, r.y + 84 + row * 30);
    }
    ctx.textAlign = 'left';
  }
}
function yearMiniRect(i) {
  const col = i % 3, row = Math.floor(i / 3);
  const x = 60 + col * 285, y = 190 + row * 300;
  return { x, y, w: 265, h: 280 };
}

function drawGoals(ctx, page, nb, P, accent) {
  header(ctx, nb, accent, 'Yıllık hedefler', String(page.meta.year));
  const names = ['Sağlık', 'Kariyer', 'Öğrenme', 'İlişkiler', 'Para', 'Kendim için'];
  names.forEach((n, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 60 + col * 430, y = 200 + row * 385, w = 410, h = 365;
    ctx.fillStyle = alpha(accent, 0.12); rrect(ctx, x, y, w, h, 18); ctx.fill();
    font(ctx, 22, 700); ctx.fillStyle = ink(nb); ctx.fillText(n, x + 20, y + 38);
    ctx.strokeStyle = P.line; ctx.lineWidth = 1.4; linesIn(ctx, x + 20, x + w - 20, y + 50, y + h - 10);
  });
}

function drawMonth(ctx, page, nb, P, accent) {
  const { year, month } = page.meta;
  header(ctx, nb, accent, TR_MONTHS[month], String(year));
  const ws = nb.weekStart ?? 1;
  const g = monthGrid(page, nb);
  font(ctx, 15, 700); ctx.fillStyle = soft(nb); ctx.textAlign = 'center';
  for (let d = 0; d < 7; d++) ctx.fillText(trUpper(TR_DAYS_SHORT[(d + ws) % 7]), g.x + g.cw * d + g.cw / 2, g.y - 12);
  ctx.textAlign = 'left';
  ctx.strokeStyle = P.line; ctx.lineWidth = 1.4;
  for (let r = 0; r <= g.rows; r++) hline(ctx, g.x - 40, g.x + g.cw * 7, g.y + r * g.rh);
  for (let c = 0; c <= 7; c++) vline(ctx, g.x + c * g.cw, g.y, g.y + g.rows * g.rh);
  for (let k = 0; k < g.rows * 7; k++) {
    const d = addDays(g.start, k); const col = k % 7, row = Math.floor(k / 7);
    const x = g.x + col * g.cw, y = g.y + row * g.rh;
    if (col === 0) { // hafta numarası
      font(ctx, 13, 700); ctx.fillStyle = alpha(accent, 0.95); ctx.fillText('H' + isoWeekNumber(d), g.x - 36, y + 22);
    }
    const inMonth = d.getMonth() === month;
    const hol = inMonth && holidayOf(d);
    if (hol) { ctx.fillStyle = alpha(HOLIDAY, 0.08); ctx.fillRect(x + 1, y + 1, g.cw - 2, g.rh - 2); }
    font(ctx, 20, 600);
    ctx.fillStyle = !inMonth ? alpha('#9aa0ac', 0.45) : hol ? HOLIDAY : ink(nb);
    ctx.fillText(String(d.getDate()), x + 8, y + 26);
    if (hol) { font(ctx, 10.5, 600); ctx.fillStyle = HOLIDAY; wrapText(ctx, hol, x + 6, y + g.rh - 26, g.cw - 10, 12, 2); }
  }
  const by = g.y + g.rows * g.rh + 40;
  ['Hedefler', 'Notlar'].forEach((n, i) => {
    const x = 60 + i * 430, w = 410;
    font(ctx, 20, 700); ctx.fillStyle = accent; ctx.fillText(trUpper(n), x, by);
    ctx.strokeStyle = P.line; linesIn(ctx, x, x + w, by + 4, page.h - 60, 42);
  });
}
function monthGrid(page, nb) {
  const { year, month } = page.meta;
  const { start, rows } = monthCells(year, month, nb.weekStart ?? 1);
  const x = 104, y = 215, cw = (CONTENT_R - x) / 7, rh = Math.min(118, 700 / rows);
  return { x, y, cw, rh, rows, start };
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
  const out = []; const top = 190, bottom = page.h - 50, bh = (bottom - top) / 4;
  for (let i = 0; i < 8; i++) { const col = i < 4 ? 0 : 1, row = i % 4; out.push({ x: 60 + col * 430, y: top + row * bh, w: 410, h: bh - 14 }); }
  return out;
}
function drawWeek(ctx, page, nb, P, accent) {
  const ws = parseIso(page.meta.week); const we = addDays(ws, 6);
  header(ctx, nb, accent, 'Hafta ' + isoWeekNumber(ws),
    trUpper(ws.getDate() + ' ' + TR_MONTHS[ws.getMonth()] + ' – ' + we.getDate() + ' ' + TR_MONTHS[we.getMonth()] + ' ' + we.getFullYear()));
  const blocks = weekBlocks(page);
  blocks.forEach((b, i) => {
    ctx.strokeStyle = P.line; ctx.lineWidth = 1.4;
    if (i < 7) {
      const d = addDays(ws, i); const hol = holidayOf(d);
      ctx.fillStyle = alpha(hol ? HOLIDAY : accent, 0.13); rrect(ctx, b.x, b.y, b.w, 40, 12); ctx.fill();
      font(ctx, 19, 700); ctx.fillStyle = hol ? HOLIDAY : ink(nb);
      ctx.fillText(TR_DAYS[d.getDay()], b.x + 14, b.y + 27);
      font(ctx, 19, 600); ctx.textAlign = 'right'; ctx.fillText(d.getDate() + ' ' + TR_MONTHS[d.getMonth()].slice(0, 3), b.x + b.w - 14, b.y + 27); ctx.textAlign = 'left';
      if (hol) { font(ctx, 12, 600); ctx.fillStyle = HOLIDAY; ctx.fillText(hol.slice(0, 44), b.x + 14, b.y + 58); }
      linesIn(ctx, b.x + 6, b.x + b.w - 6, b.y + 40, b.y + b.h, 40);
    } else {
      font(ctx, 19, 700); ctx.fillStyle = accent; ctx.fillText('YAPILACAKLAR', b.x + 4, b.y + 27);
      for (let y = b.y + 60; y < b.y + b.h - 10; y += 40) {
        ctx.lineWidth = 2; ctx.strokeStyle = alpha(accent, 0.7); rrect(ctx, b.x + 6, y - 18, 20, 20, 5); ctx.stroke();
        ctx.lineWidth = 1.4; ctx.strokeStyle = P.line; hline(ctx, b.x + 36, b.x + b.w - 6, y + 4);
      }
    }
  });
}

function drawDay(ctx, page, nb, P, accent) {
  const d = parseIso(page.meta.date);
  const hol = holidayOf(d);
  font(ctx, 96, 600, SERIF); ctx.fillStyle = hol ? HOLIDAY : ink(nb); ctx.fillText(String(d.getDate()), 60, 135);
  const nx = 60 + ctx.measureText(String(d.getDate())).width + 22;
  font(ctx, 30, 600); ctx.fillStyle = ink(nb); ctx.fillText(TR_DAYS[d.getDay()], nx, 88);
  font(ctx, 22, 600); ctx.fillStyle = accent; ctx.fillText(trUpper(TR_MONTHS[d.getMonth()] + ' ' + d.getFullYear()) + '  ·  HAFTA ' + isoWeekNumber(d), nx, 124);
  if (hol) { font(ctx, 18, 700); ctx.fillStyle = HOLIDAY; ctx.fillText(hol, nx, 152); }
  ctx.strokeStyle = alpha(accent, 0.8); ctx.lineWidth = 3; hline(ctx, 60, CONTENT_R, 170);
  // Program
  font(ctx, 18, 700); ctx.fillStyle = accent; ctx.fillText('PROGRAM', 60, 210);
  ctx.strokeStyle = P.line; ctx.lineWidth = 1.4;
  const top = 225, rowH = (page.h - 60 - top) / 16;
  for (let i = 0; i < 16; i++) {
    const y = top + i * rowH;
    font(ctx, 15, 600); ctx.fillStyle = soft(nb); ctx.fillText(String(7 + i).padStart(2, '0') + ':00', 60, y + 22);
    hline(ctx, 60, 430, y + rowH);
  }
  vline(ctx, 118, top, page.h - 60);
  // Öncelikler
  const rx = 465, rw = CONTENT_R - rx;
  font(ctx, 18, 700); ctx.fillStyle = accent; ctx.fillText('ÖNCELİKLER', rx, 210);
  for (let i = 0; i < 3; i++) {
    const y = 250 + i * 50;
    ctx.fillStyle = alpha(accent, 0.18); ctx.beginPath(); ctx.arc(rx + 14, y - 6, 13, 0, Math.PI * 2); ctx.fill();
    font(ctx, 15, 700); ctx.fillStyle = ink(nb); ctx.textAlign = 'center'; ctx.fillText(String(i + 1), rx + 14, y - 1); ctx.textAlign = 'left';
    ctx.strokeStyle = P.line; hline(ctx, rx + 38, rx + rw, y + 8);
  }
  // Yapılacaklar
  font(ctx, 18, 700); ctx.fillStyle = accent; ctx.fillText('YAPILACAKLAR', rx, 430);
  for (let i = 0; i < 8; i++) {
    const y = 470 + i * 46;
    ctx.lineWidth = 2; ctx.strokeStyle = alpha(accent, 0.7); rrect(ctx, rx + 2, y - 20, 22, 22, 5); ctx.stroke();
    ctx.lineWidth = 1.4; ctx.strokeStyle = P.line; hline(ctx, rx + 36, rx + rw, y + 6);
  }
  // Notlar
  const ny = 870;
  font(ctx, 18, 700); ctx.fillStyle = accent; ctx.fillText('NOTLAR', rx, ny);
  ctx.strokeStyle = P.line; linesIn(ctx, rx, rx + rw, ny + 4, page.h - 140, 42);
  // Su takibi
  font(ctx, 16, 700); ctx.fillStyle = accent; ctx.fillText('SU', rx, page.h - 88);
  for (let i = 0; i < 8; i++) {
    const cx = rx + 60 + i * 44, cy = page.h - 94;
    ctx.lineWidth = 2; ctx.strokeStyle = alpha('#5aa9e6', 0.8);
    ctx.beginPath(); ctx.moveTo(cx, cy - 16); ctx.quadraticCurveTo(cx + 13, cy, cx + 11, cy + 6);
    ctx.arc(cx, cy + 4, 11, 0.2, Math.PI - 0.2); ctx.quadraticCurveTo(cx - 13, cy, cx, cy - 16); ctx.stroke();
  }
}

function drawNotesP(ctx, page, nb, P, accent) {
  header(ctx, nb, accent, 'Notlar', '');
  ctx.fillStyle = P.dot; drawDots(ctx, 50, 175, CONTENT_R, page.h - 50);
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
      const r = yearMiniRect(i);
      links.push({ x: r.x, y: r.y, w: r.w, h: 36, target: { kind: 'month', year, month: i } });
      const ws = nb.weekStart ?? 1; const cw = r.w / 7; const { start } = monthCells(year, i, ws);
      for (let k = 0; k < 42; k++) {
        const d = addDays(start, k); if (d.getMonth() !== i) continue;
        const col = k % 7, row = Math.floor(k / 7);
        links.push({ x: r.x + cw * col, y: r.y + 64 + row * 30, w: cw, h: 28, target: { kind: 'day', date: iso(d) } });
      }
    }
  } else if (t === 'p-month') {
    const g = monthGrid(page, nb);
    for (let k = 0; k < g.rows * 7; k++) {
      const d = addDays(g.start, k); const col = k % 7, row = Math.floor(k / 7);
      if (col === 0) links.push({ x: g.x - 40, y: g.y + row * g.rh, w: 40, h: g.rh, target: { kind: 'week', week: iso(d), year } });
      if (d.getMonth() === m.month) links.push({ x: g.x + col * g.cw, y: g.y + row * g.rh, w: 56, h: 40, target: { kind: 'day', date: iso(d) } });
    }
  } else if (t === 'p-week') {
    const ws = parseIso(m.week);
    weekBlocks(page).slice(0, 7).forEach((b, i) => links.push({ x: b.x, y: b.y, w: b.w, h: 40, target: { kind: 'day', date: iso(addDays(ws, i)) } }));
    links.push({ x: 60, y: 40, w: 500, h: 120, target: { kind: 'month', year, month: weekMonth(m) } });
  } else if (t === 'p-day') {
    const d = parseIso(m.date);
    links.push({ x: 60, y: 40, w: 640, h: 125, target: { kind: 'week', week: iso(weekStartOf(d, nb.weekStart ?? 1)), year } });
  }
  return links;
}
