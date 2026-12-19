// Hazır sayfa şablonları (niyet, rutin, günlük tutma, kelime, okuma, bütçe, yemek, ders) ve kapak tasarımları.
// Bütün ölçüler sayfa boyutundan hesaplanır: dikey ve yatay sayfada çalışır.
const TR_MONTHS_SHORT = ['OCA', 'ŞUB', 'MAR', 'NİS', 'MAY', 'HAZ', 'TEM', 'AĞU', 'EYL', 'EKİ', 'KAS', 'ARA'];

const SANS = '"Avenir Next", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif';
const SERIF = '"Iowan Old Style", "Palatino", Georgia, serif';
const font = (ctx, size, weight = 500, family = SANS) => { ctx.font = `${weight} ${size}px ${family}`; };
const hline = (ctx, x1, x2, y) => { ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke(); };
const vline = (ctx, x, y1, y2) => { ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x, y2); ctx.stroke(); };
function rrect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function alpha(hex, a) { const n = parseInt(String(hex).slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; }
const ink = (nb) => (nb?.paper === 'dark' ? '#e9e9ee' : '#2b2b33');
const soft = (nb) => (nb?.paper === 'dark' ? '#9a9caa' : '#8a8f9c');
const isLand = (page) => page.w > page.h;
function starShape(ctx, x, y, R, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r : R; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath();
}
function heartShape(ctx, x, y, s) {
  ctx.beginPath(); ctx.moveTo(x, y + s * 0.3);
  ctx.bezierCurveTo(x, y, x - s * 0.5, y, x - s * 0.5, y + s * 0.3); ctx.bezierCurveTo(x - s * 0.5, y + s * 0.6, x, y + s * 0.8, x, y + s);
  ctx.bezierCurveTo(x, y + s * 0.8, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.3); ctx.bezierCurveTo(x + s * 0.5, y, x, y, x, y + s * 0.3); ctx.closePath();
}
function faceShape(ctx, cx, cy, r, mood, color) {
  ctx.lineWidth = 2; ctx.strokeStyle = color;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = color; [-1, 1].forEach((k) => { ctx.beginPath(); ctx.arc(cx + k * r * 0.35, cy - r * 0.2, r * 0.09, 0, Math.PI * 2); ctx.fill(); });
  ctx.beginPath(); const my = cy + r * 0.35, c = (mood - 2) * r * 0.22;
  ctx.moveTo(cx - r * 0.4, my - c * 0.3); ctx.quadraticCurveTo(cx, my + c, cx + r * 0.4, my - c * 0.3); ctx.stroke();
}

// ---------- Ortak parçalar ----------
// Başlık: sol üstte büyük başlık, sağda "TARİH" çizgisi. İçeriğin başladığı y'yi döndürür.
function head(ctx, page, nb, P, A, title, { date = true, sub = '' } = {}) {
  const land = isLand(page), W = page.w;
  font(ctx, land ? 42 : 50, 600, SERIF); ctx.fillStyle = ink(nb); ctx.fillText(title, 60, land ? 82 : 100);
  if (sub) { font(ctx, 18, 600); ctx.fillStyle = A; ctx.fillText(sub, 62, land ? 108 : 132); }
  if (date) {
    font(ctx, 15, 700); ctx.fillStyle = soft(nb); ctx.textAlign = 'right';
    ctx.fillText('TARİH  ____ / ____ / ________', W - 60, land ? 80 : 98); ctx.textAlign = 'left';
  }
  const y = land ? 122 : 152;
  ctx.strokeStyle = alpha(A, 0.85); ctx.lineWidth = 3; hline(ctx, 60, W - 60, y);
  ctx.lineWidth = 1.4; ctx.strokeStyle = P.line;
  return y + 22;
}
function title(ctx, nb, A, text, x, y) { font(ctx, 16.5, 800); ctx.fillStyle = A; ctx.fillText(text, x, y); }
function linesArea(ctx, P, x1, x2, y1, y2, gap = 42) { ctx.strokeStyle = P.line; ctx.lineWidth = 1.4; for (let y = y1 + gap; y <= y2 - 2; y += gap) hline(ctx, x1, x2, y); }
function checkRow(ctx, P, A, x, y, w) {
  ctx.lineWidth = 2; ctx.strokeStyle = alpha(A, 0.75); rrect(ctx, x + 2, y - 20, 22, 22, 5); ctx.stroke();
  ctx.lineWidth = 1.4; ctx.strokeStyle = P.line; hline(ctx, x + 36, x + w, y + 6);
}
function numRow(ctx, nb, P, A, x, y, w, n) {
  ctx.fillStyle = alpha(A, 0.18); ctx.beginPath(); ctx.arc(x + 14, y - 6, 13, 0, Math.PI * 2); ctx.fill();
  font(ctx, 14, 700); ctx.fillStyle = ink(nb); ctx.textAlign = 'center'; ctx.fillText(String(n), x + 14, y - 1); ctx.textAlign = 'left';
  ctx.strokeStyle = P.line; ctx.lineWidth = 1.4; hline(ctx, x + 38, x + w, y + 8);
}

// Bölümleri sütunlara yerleştirir. sec: {t: başlık, k: tür, w: ağırlık, n: sayı, labels}
function stack(ctx, page, nb, P, A, y0, sections, { cols } = {}) {
  const W = page.w, H = page.h, bottom = H - 50;
  const ncol = cols ?? (isLand(page) ? 2 : 1);
  const colW = (W - 120 - (ncol - 1) * 40) / ncol;
  const per = Math.ceil(sections.length / ncol);
  for (let c = 0; c < ncol; c++) {
    const list = sections.slice(c * per, (c + 1) * per);
    const x = 60 + c * (colW + 40);
    const total = list.reduce((s, q) => s + (q.w || 1), 0);
    const avail = bottom - y0;
    let y = y0;
    for (const s of list) {
      const h = (avail * (s.w || 1)) / total;
      drawSection(ctx, nb, P, A, s, x, y, colW, h);
      y += h;
    }
  }
}
function drawSection(ctx, nb, P, A, s, x, y, w, h) {
  const top = s.t ? y + 22 : y;
  if (s.t) title(ctx, nb, A, s.t, x, y + 12);
  const end = y + h - 14;
  switch (s.k) {
    case 'lines': linesArea(ctx, P, x, x + w, top, end, s.gap || 42); break;
    case 'box': {
      ctx.fillStyle = alpha(A, 0.09); rrect(ctx, x, top + 6, w, end - top - 6, 16); ctx.fill();
      if (!s.empty) linesArea(ctx, P, x + 16, x + w - 16, top + 6, end - 8, 42);
      break;
    }
    case 'frame': ctx.strokeStyle = alpha(A, 0.55); ctx.lineWidth = 2; ctx.setLineDash([8, 7]); rrect(ctx, x, top + 6, w, end - top - 6, 16); ctx.stroke(); ctx.setLineDash([]); break;
    case 'checks': for (let yy = top + 40; yy < end; yy += 46) checkRow(ctx, P, A, x, yy, w); break;
    case 'numbered': {
      const n = s.n || Math.floor((end - top) / 50);
      const gap = Math.min(52, (end - top - 10) / n);
      for (let i = 0; i < n; i++) numRow(ctx, nb, P, A, x, top + 34 + i * gap, w, i + 1);
      break;
    }
    case 'fields': {
      const gap = Math.min(56, (end - top) / s.labels.length);
      s.labels.forEach((l, i) => {
        const yy = top + 30 + i * gap;
        font(ctx, 16, 700); ctx.fillStyle = soft(nb); ctx.fillText(l, x, yy);
        const lw = ctx.measureText(l).width + 14;
        ctx.strokeStyle = P.line; ctx.lineWidth = 1.4; hline(ctx, x + lw, x + w, yy + 4);
      });
      break;
    }
    case 'faces': for (let i = 0; i < 5; i++) faceShape(ctx, x + 32 + i * 76, top + 38, 25, 4 - i, alpha(A, 0.9)); break;
    case 'stars': ctx.strokeStyle = alpha(A, 0.9); ctx.lineWidth = 2; for (let i = 0; i < 5; i++) { starShape(ctx, x + 30 + i * 62, top + 36, 24, 10); ctx.stroke(); } break;
    case 'scale': {
      const n = 10, gap = Math.min(62, w / n);
      for (let i = 0; i < n; i++) {
        const cx = x + gap / 2 + i * gap;
        ctx.strokeStyle = alpha(A, 0.8); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, top + 34, Math.min(22, gap / 2 - 4), 0, Math.PI * 2); ctx.stroke();
        font(ctx, 15, 700); ctx.fillStyle = ink(nb); ctx.textAlign = 'center'; ctx.fillText(String(i + 1), cx, top + 39); ctx.textAlign = 'left';
      }
      break;
    }
    case 'days': {
      const n = s.n || 21, per = Math.min(7, n), rows = Math.ceil(n / per);
      const gx = w / per, gy = Math.min(90, (end - top - 10) / rows), r = Math.min(30, gx / 2 - 8, gy / 2 - 6);
      for (let i = 0; i < n; i++) {
        const cx = x + gx / 2 + (i % per) * gx, cy = top + 14 + gy / 2 + Math.floor(i / per) * gy;
        ctx.strokeStyle = alpha(A, 0.75); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
        font(ctx, 14, 700); ctx.fillStyle = soft(nb); ctx.textAlign = 'center'; ctx.fillText(String(i + 1), cx, cy + 5); ctx.textAlign = 'left';
      }
      break;
    }
  }
}
// Tablo: cols = [{t: başlık, f: genişlik oranı}]
function table(ctx, nb, P, A, x, y, w, h, cols, { rowH = 46, headH = 42, check = null } = {}) {
  const sum = cols.reduce((s, c) => s + (c.f || 1), 0);
  ctx.fillStyle = alpha(A, 0.16); rrect(ctx, x, y, w, headH, 10); ctx.fill();
  let cx = x; const xs = [];
  font(ctx, 14.5, 800); ctx.fillStyle = ink(nb);
  for (const c of cols) {
    const cw = (w * (c.f || 1)) / sum; xs.push([cx, cw]);
    ctx.textAlign = c.center ? 'center' : 'left';
    ctx.fillText(c.t, c.center ? cx + cw / 2 : cx + 10, y + headH / 2 + 5);
    cx += cw;
  }
  ctx.textAlign = 'left';
  ctx.strokeStyle = P.line; ctx.lineWidth = 1.4;
  const rows = Math.floor((h - headH) / rowH);
  for (let r = 1; r <= rows; r++) hline(ctx, x, x + w, y + headH + r * rowH);
  xs.slice(1).forEach(([px]) => vline(ctx, px, y + headH, y + headH + rows * rowH));
  if (check) {
    for (let r = 0; r < rows; r++) for (const ci of check) {
      const [px, cw] = xs[ci];
      const n = cols[ci].boxes || 1, bw = 18, gap = (cw - n * bw) / (n + 1);
      for (let b = 0; b < n; b++) { ctx.strokeStyle = alpha(A, 0.6); ctx.lineWidth = 1.8; rrect(ctx, px + gap + b * (bw + gap), y + headH + r * rowH + rowH / 2 - 9, bw, bw, 4); ctx.stroke(); }
      ctx.strokeStyle = P.line; ctx.lineWidth = 1.4;
    }
  }
  return { rows, xs };
}

// ---------- Şablonlar ----------
const T = {};
// Niyet
T.intent = (ctx, page, nb, P, A) => stack(ctx, page, nb, P, A, head(ctx, page, nb, P, A, 'Niyetim'), [
  { t: 'NİYETİM', k: 'box', w: 1.3 }, { t: 'NEDEN İSTİYORUM?', k: 'lines' },
  { t: 'GERÇEKLEŞTİĞİNDE NASIL HİSSEDECEĞİM?', k: 'lines' }, { t: 'BUGÜN ATACAĞIM KÜÇÜK ADIMLAR', k: 'checks', w: 0.8 },
  { t: 'TEŞEKKÜR EDİYORUM', k: 'lines', w: 0.8 },
]);
T.affirm = (ctx, page, nb, P, A) => {
  const y0 = head(ctx, page, nb, P, A, 'Olumlamalarım');
  const land = isLand(page), cols = land ? 2 : 1, colW = (page.w - 120 - (cols - 1) * 40) / cols;
  const n = land ? 8 : 12, gap = (page.h - 60 - y0) / n;
  for (let c = 0; c < cols; c++) for (let i = 0; i < n; i++) {
    const x = 60 + c * (colW + 40), y = y0 + 30 + i * gap;
    ctx.fillStyle = alpha(A, 0.5); heartShape(ctx, x + 12, y - 22, 22); ctx.fill();
    ctx.strokeStyle = P.line; ctx.lineWidth = 1.4; hline(ctx, x + 40, x + colW, y + 6);
  }
};
T.vision = (ctx, page, nb, P, A) => {
  const y0 = head(ctx, page, nb, P, A, 'Hayal panom', { date: false, sub: 'Fotoğraf, sticker ya da çizimle doldur' });
  const names = ['SAĞLIK', 'AŞK & AİLE', 'KARİYER', 'PARA', 'SEYAHAT', 'EV & YAŞAM'];
  const land = isLand(page), cols = land ? 3 : 2, rows = land ? 2 : 3;
  const gw = (page.w - 120 - (cols - 1) * 24) / cols, gh = (page.h - 50 - y0 - (rows - 1) * 24) / rows;
  names.forEach((nm, i) => {
    const x = 60 + (i % cols) * (gw + 24), y = y0 + Math.floor(i / cols) * (gh + 24);
    ctx.fillStyle = alpha(A, 0.08); rrect(ctx, x, y, gw, gh, 18); ctx.fill();
    ctx.strokeStyle = alpha(A, 0.45); ctx.lineWidth = 2; ctx.setLineDash([8, 7]); rrect(ctx, x + 10, y + 10, gw - 20, gh - 20, 12); ctx.stroke(); ctx.setLineDash([]);
    font(ctx, 15, 800); ctx.fillStyle = A; ctx.fillText(nm, x + 24, y + 38);
  });
};
T.m369 = (ctx, page, nb, P, A) => {
  const y0 = head(ctx, page, nb, P, A, '3 · 6 · 9 Yöntemi');
  const W = page.w; font(ctx, 16, 700); ctx.fillStyle = soft(nb); ctx.fillText('OLUMLAMAM:', 60, y0 + 14);
  ctx.strokeStyle = P.line; hline(ctx, 190, W - 60, y0 + 18);
  stack(ctx, page, nb, P, A, y0 + 44, [
    { t: 'SABAH · 3 KEZ', k: 'numbered', n: 3, w: 3.4 }, { t: 'ÖĞLEDEN SONRA · 6 KEZ', k: 'numbered', n: 6, w: 6.4 },
    { t: 'GECE · 9 KEZ', k: 'numbered', n: 9, w: 9.4 },
  ], { cols: isLand(page) ? 3 : 1 });
};
T.intent21 = (ctx, page, nb, P, A) => {
  const y0 = head(ctx, page, nb, P, A, '21 günlük niyet', { date: false });
  stack(ctx, page, nb, P, A, y0, [
    { t: '', k: 'fields', labels: ['NİYETİM:', 'BAŞLANGIÇ:', 'BİTİŞ:'], w: 0.9 },
    { t: 'HER GÜN İŞARETLE', k: 'days', n: 21, w: 1.6 }, { t: 'FARK ETTİKLERİM', k: 'lines', w: 1.2 },
  ], { cols: 1 });
};
// Rutin
T.routine = (ctx, page, nb, P, A) => {
  const y0 = head(ctx, page, nb, P, A, 'Günlük rutinim');
  const land = isLand(page);
  stack(ctx, page, nb, P, A, y0, [
    { t: '☀  SABAH RUTİNİ', k: 'checks', w: 1.2 }, { t: 'GÜN İÇİ', k: 'checks', w: 0.8 },
    { t: '☾  AKŞAM RUTİNİ', k: 'checks', w: 1.2 }, { t: 'NOTLAR', k: 'lines', w: 0.6 },
  ], { cols: land ? 2 : 1 });
};
T.habit = (ctx, page, nb, P, A) => {
  const y0 = head(ctx, page, nb, P, A, 'Alışkanlık takibi', { date: false, sub: 'AY: ______________' });
  const W = page.w, H = page.h, land = isLand(page);
  const nameW = land ? 260 : 210, x0 = 60 + nameW, days = 31, cw = (W - 60 - x0) / days;
  const rows = land ? 12 : 18, rh = Math.min(56, (H - 60 - y0 - 40) / rows);
  font(ctx, 11.5, 700); ctx.fillStyle = soft(nb); ctx.textAlign = 'center';
  for (let d = 0; d < days; d++) ctx.fillText(String(d + 1), x0 + d * cw + cw / 2, y0 + 22);
  ctx.textAlign = 'left';
  font(ctx, 14.5, 800); ctx.fillStyle = A; ctx.fillText('ALIŞKANLIK', 60, y0 + 22);
  for (let r = 0; r < rows; r++) {
    const y = y0 + 36 + r * rh;
    if (r % 2 === 0) { ctx.fillStyle = alpha(A, 0.06); ctx.fillRect(60, y, W - 120, rh); }
    ctx.strokeStyle = P.line; ctx.lineWidth = 1.2; hline(ctx, 60, W - 60, y + rh);
    for (let d = 0; d < days; d++) { ctx.strokeStyle = alpha(A, 0.4); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(x0 + d * cw + cw / 2, y + rh / 2, Math.min(cw / 2 - 2.5, rh / 2 - 6), 0, Math.PI * 2); ctx.stroke(); }
  }
  ctx.strokeStyle = P.line; vline(ctx, x0, y0 + 36, y0 + 36 + rows * rh);
};
T.weekroutine = (ctx, page, nb, P, A) => {
  const y0 = head(ctx, page, nb, P, A, 'Haftalık rutin', { date: false, sub: 'HAFTA: ______________' });
  table(ctx, nb, P, A, 60, y0, page.w - 120, page.h - 60 - y0,
    [{ t: 'SAAT', f: 0.7 }, ...['PZT', 'SAL', 'ÇAR', 'PER', 'CUM', 'CMT', 'PAZ'].map((t) => ({ t, f: 1, center: true }))], { rowH: isLand(page) ? 52 : 60 });
};
// Günlük tutma
T.journal = (ctx, page, nb, P, A) => {
  const y0 = head(ctx, page, nb, P, A, 'Sevgili günlük');
  font(ctx, 15, 800); ctx.fillStyle = A; ctx.fillText('BUGÜN KENDİMİ', 60, y0 + 18);
  for (let i = 0; i < 5; i++) faceShape(ctx, 240 + i * 64, y0 + 12, 20, 4 - i, alpha(A, 0.9));
  linesArea(ctx, P, 60, page.w - 60, y0 + 46, page.h - 50, 44);
};
T.gratitude = (ctx, page, nb, P, A) => stack(ctx, page, nb, P, A, head(ctx, page, nb, P, A, 'Şükür sayfası'), [
  { t: 'BUGÜN ŞÜKRETTİĞİM 3 ŞEY', k: 'numbered', n: 3, w: 1 }, { t: 'RUH HÂLİM', k: 'faces', w: 0.55 },
  { t: 'BUGÜNÜN EN GÜZEL ANI', k: 'box', w: 1.2 }, { t: 'KENDİME NOTUM', k: 'lines', w: 0.9 }, { t: 'YARIN İÇİN', k: 'lines', w: 0.8 },
]);
T.monthreview = (ctx, page, nb, P, A) => stack(ctx, page, nb, P, A, head(ctx, page, nb, P, A, 'Ay sonu değerlendirmesi', { date: false, sub: 'AY: ______________' }), [
  { t: 'BU AY NELER İYİ GİTTİ?', k: 'lines' }, { t: 'NELER ÖĞRENDİM?', k: 'lines' }, { t: 'ZORLANDIĞIM ŞEYLER', k: 'lines' },
  { t: 'AYIN PUANI', k: 'scale', w: 0.5 }, { t: 'GELECEK AY HEDEFLERİM', k: 'checks' }, { t: 'BU AYIN EN GÜZEL ANISI', k: 'box', w: 0.9 },
]);
T.mood = (ctx, page, nb, P, A) => {
  const y0 = head(ctx, page, nb, P, A, 'Ruh hâli takvimi', { date: false, sub: 'YIL: ________   Her güne ruh hâline uygun renk boya' });
  const W = page.w, H = page.h, land = isLand(page);
  const legendH = 70, x0 = 100, cw = (W - 60 - x0 - (land ? 230 : 0)) / 12, rh = (H - 50 - y0 - 36 - (land ? 0 : legendH)) / 31;
  font(ctx, 13, 800); ctx.fillStyle = A; ctx.textAlign = 'center';
  for (let m = 0; m < 12; m++) ctx.fillText(TR_MONTHS_SHORT[m], x0 + m * cw + cw / 2, y0 + 22);
  ctx.fillStyle = soft(nb); font(ctx, 12, 700);
  for (let d = 0; d < 31; d++) ctx.fillText(String(d + 1), 78, y0 + 36 + d * rh + rh / 2 + 4);
  ctx.textAlign = 'left';
  ctx.strokeStyle = P.line; ctx.lineWidth = 1.2;
  for (let m = 0; m < 12; m++) for (let d = 0; d < 31; d++) { rrect(ctx, x0 + m * cw + 3, y0 + 36 + d * rh + 2, cw - 6, rh - 4, 4); ctx.stroke(); }
  const moods = [['Harika', '#ffd45c'], ['Mutlu', '#9fd8a8'], ['Sakin', '#a9cdf5'], ['Yorgun', '#c9b6ff'], ['Üzgün', '#8fa3c7'], ['Gergin', '#ff9e8a']];
  const lx = land ? W - 270 : 60, ly = land ? y0 + 50 : H - 50 - legendH + 30;
  moods.forEach(([n, c], i) => {
    const x = land ? lx : lx + i * ((W - 120) / 6), y = land ? ly + i * 44 : ly;
    ctx.fillStyle = c; rrect(ctx, x, y - 16, 26, 22, 5); ctx.fill();
    font(ctx, 14, 600); ctx.fillStyle = ink(nb); ctx.fillText(n, x + 34, y);
  });
};
// Kelime ezberi
T.vocab = (ctx, page, nb, P, A) => {
  const y0 = head(ctx, page, nb, P, A, 'Kelime listesi', { sub: 'DİL: ______________' });
  table(ctx, nb, P, A, 60, y0, page.w - 120, page.h - 55 - y0,
    [{ t: 'KELİME', f: 1.1 }, { t: 'ANLAMI', f: 1.1 }, { t: 'ÖRNEK CÜMLE', f: 2 }, { t: 'TEKRAR', f: 0.75, center: true, boxes: 3 }],
    { rowH: 62, check: [3] });
};
T.vocabcards = (ctx, page, nb, P, A) => {
  const y0 = head(ctx, page, nb, P, A, 'Kelime kartları', { date: false, sub: 'Üst yarıya kelimeyi, alt yarıya anlamını yaz. Alt yarıyı elinle kapatıp kendini dene.' });
  const land = isLand(page), cols = land ? 4 : 2, rows = land ? 2 : 4;
  const gw = (page.w - 120 - (cols - 1) * 22) / cols, gh = (page.h - 50 - y0 - (rows - 1) * 22) / rows;
  for (let i = 0; i < cols * rows; i++) {
    const x = 60 + (i % cols) * (gw + 22), y = y0 + Math.floor(i / cols) * (gh + 22);
    ctx.fillStyle = alpha(A, 0.07); rrect(ctx, x, y, gw, gh, 16); ctx.fill();
    ctx.strokeStyle = alpha(A, 0.5); ctx.lineWidth = 2; rrect(ctx, x, y, gw, gh, 16); ctx.stroke();
    ctx.setLineDash([6, 6]); hline(ctx, x + 12, x + gw - 12, y + gh / 2); ctx.setLineDash([]);
    font(ctx, 12.5, 800); ctx.fillStyle = A; ctx.fillText('KELİME', x + 16, y + 26); ctx.fillText('ANLAMI', x + 16, y + gh / 2 + 26);
  }
};
T.vocabreview = (ctx, page, nb, P, A) => {
  const y0 = head(ctx, page, nb, P, A, 'Tekrar takvimi', { date: false, sub: 'Aralıklı tekrar: öğrendiğin günden 1, 3, 7, 14 ve 30 gün sonra tekrar et' });
  table(ctx, nb, P, A, 60, y0, page.w - 120, page.h - 55 - y0,
    [{ t: 'TARİH', f: 0.9 }, { t: 'KELİMELER / KONU', f: 2.4 }, ...['1. GÜN', '3. GÜN', '7. GÜN', '14. GÜN', '30. GÜN'].map((t) => ({ t, f: 0.8, center: true, boxes: 1 }))],
    { rowH: 56, check: [2, 3, 4, 5, 6] });
};
// Okuma
T.readlist = (ctx, page, nb, P, A) => {
  const y0 = head(ctx, page, nb, P, A, 'Okuma listesi', { date: false });
  const { rows, xs } = table(ctx, nb, P, A, 60, y0, page.w - 120, page.h - 55 - y0,
    [{ t: 'KİTAP', f: 2.2 }, { t: 'YAZAR', f: 1.4 }, { t: 'BAŞLADIM', f: 0.9, center: true }, { t: 'BİTİRDİM', f: 0.9, center: true }, { t: 'PUAN', f: 1.2, center: true }], { rowH: 56 });
  const [px, cw] = xs[4];
  for (let r = 0; r < rows; r++) for (let s = 0; s < 5; s++) { ctx.strokeStyle = alpha(A, 0.55); ctx.lineWidth = 1.5; starShape(ctx, px + cw / 2 + (s - 2) * Math.min(22, cw / 5.5), y0 + 42 + r * 56 + 28, 9, 4); ctx.stroke(); }
};
T.bookreview = (ctx, page, nb, P, A) => {
  const y0 = head(ctx, page, nb, P, A, 'Kitap notlarım', { date: false });
  stack(ctx, page, nb, P, A, y0, [
    { t: '', k: 'fields', labels: ['KİTAP:', 'YAZAR:', 'TÜR:', 'BAŞLAMA – BİTİŞ:'], w: 1 }, { t: 'PUANIM', k: 'stars', w: 0.45 },
    { t: 'KISACA KONUSU', k: 'lines', w: 0.9 }, { t: 'SEVDİĞİM ALINTILAR', k: 'box', w: 1.2 }, { t: 'DÜŞÜNCELERİM', k: 'lines', w: 1.1 },
  ]);
};
// Bütçe
T.budget = (ctx, page, nb, P, A) => {
  const y0 = head(ctx, page, nb, P, A, 'Aylık bütçe', { date: false, sub: 'AY: ______________' });
  const land = isLand(page), W = page.w, H = page.h;
  if (land) {
    const cw = (W - 120 - 40) / 2;
    title(ctx, nb, A, 'GELİRLER', 60, y0 + 12); table(ctx, nb, P, A, 60, y0 + 24, cw, (H - 60 - y0) * 0.42, [{ t: 'KAYNAK', f: 2 }, { t: 'TUTAR', f: 1 }]);
    title(ctx, nb, A, 'ÖZET', 60, y0 + (H - 60 - y0) * 0.5 + 12);
    stack(ctx, { w: cw + 120, h: H }, nb, P, A, y0 + (H - 60 - y0) * 0.5 + 24, [{ t: '', k: 'fields', labels: ['TOPLAM GELİR:', 'TOPLAM GİDER:', 'KALAN / BİRİKİM:'] }], { cols: 1 });
    title(ctx, nb, A, 'GİDERLER', 60 + cw + 40, y0 + 12); table(ctx, nb, P, A, 60 + cw + 40, y0 + 24, cw, H - 60 - y0 - 24, [{ t: 'KATEGORİ', f: 1.6 }, { t: 'PLAN', f: 1 }, { t: 'GERÇEK', f: 1 }]);
    return;
  }
  title(ctx, nb, A, 'GELİRLER', 60, y0 + 12); table(ctx, nb, P, A, 60, y0 + 24, W - 120, 250, [{ t: 'KAYNAK', f: 2 }, { t: 'TUTAR', f: 1 }]);
  const gy = y0 + 300;
  title(ctx, nb, A, 'GİDERLER', 60, gy + 12); table(ctx, nb, P, A, 60, gy + 24, W - 120, H - 230 - gy, [{ t: 'KATEGORİ', f: 1.8 }, { t: 'PLANLANAN', f: 1 }, { t: 'GERÇEKLEŞEN', f: 1 }, { t: 'FARK', f: 0.8 }]);
  stack(ctx, page, nb, P, A, H - 200, [{ t: 'ÖZET', k: 'fields', labels: ['TOPLAM GELİR:', 'TOPLAM GİDER:', 'KALAN / BİRİKİM:'] }], { cols: 1 });
};
T.expense = (ctx, page, nb, P, A) => {
  const y0 = head(ctx, page, nb, P, A, 'Harcama takibi', { date: false, sub: 'AY: ______________' });
  table(ctx, nb, P, A, 60, y0, page.w - 120, page.h - 55 - y0, [{ t: 'TARİH', f: 0.8 }, { t: 'AÇIKLAMA', f: 2.4 }, { t: 'KATEGORİ', f: 1.2 }, { t: 'TUTAR', f: 0.9 }], { rowH: 50 });
};
// Yemek ve alışveriş
T.meal = (ctx, page, nb, P, A) => {
  const y0 = head(ctx, page, nb, P, A, 'Haftalık yemek planı', { date: false, sub: 'HAFTA: ______________' });
  const H = page.h, land = isLand(page);
  const h = land ? H - 55 - y0 : (H - 55 - y0) * 0.72;
  const rowH = (h - 42) / 7;
  const { xs } = table(ctx, nb, P, A, 60, y0, page.w - 120, h, [{ t: '', f: 0.6 }, { t: 'KAHVALTI', f: 1 }, { t: 'ÖĞLE', f: 1 }, { t: 'AKŞAM', f: 1 }, { t: 'ARA ÖĞÜN', f: 0.9 }], { rowH });
  font(ctx, 15, 800); ctx.fillStyle = A;
  ['PZT', 'SAL', 'ÇAR', 'PER', 'CUM', 'CMT', 'PAZ'].forEach((d, i) => ctx.fillText(d, xs[0][0] + 12, y0 + 42 + i * rowH + rowH / 2 + 5));
  if (!land) stack(ctx, page, nb, P, A, y0 + h + 20, [{ t: 'ALINACAKLAR', k: 'checks' }], { cols: 2 });
};
T.shopping = (ctx, page, nb, P, A) => {
  const y0 = head(ctx, page, nb, P, A, 'Alışveriş listesi');
  const cats = ['MANAV', 'ŞARKÜTERİ & SÜT', 'KASAP & BALIK', 'FIRIN', 'TEMİZLİK', 'DİĞER'];
  const land = isLand(page), cols = land ? 3 : 2, rows = Math.ceil(cats.length / cols);
  const gw = (page.w - 120 - (cols - 1) * 30) / cols, gh = (page.h - 50 - y0) / rows;
  cats.forEach((c, i) => {
    const x = 60 + (i % cols) * (gw + 30), y = y0 + Math.floor(i / cols) * gh;
    drawSection(ctx, nb, P, A, { t: c, k: 'checks' }, x, y, gw, gh);
  });
};
// Ders ve verim
T.studyplan = (ctx, page, nb, P, A) => {
  const y0 = head(ctx, page, nb, P, A, 'Ders çalışma planı', { date: false, sub: 'HAFTA: ______________' });
  const H = page.h, land = isLand(page), h = land ? H - 55 - y0 : (H - 55 - y0) * 0.7;
  table(ctx, nb, P, A, 60, y0, page.w - 120, h, [{ t: 'SAAT', f: 0.7 }, ...['PZT', 'SAL', 'ÇAR', 'PER', 'CUM', 'CMT', 'PAZ'].map((t) => ({ t, f: 1, center: true }))], { rowH: 54 });
  if (!land) stack(ctx, page, nb, P, A, y0 + h + 16, [{ t: 'BU HAFTA BİTİRİLECEK KONULAR', k: 'checks' }, { t: 'SINAVLAR & ÖDEVLER', k: 'checks' }], { cols: 2 });
};
T.priority = (ctx, page, nb, P, A) => {
  const y0 = head(ctx, page, nb, P, A, 'Öncelik matrisi');
  const W = page.w, H = page.h, gw = (W - 120 - 24) / 2, gh = (H - 50 - y0 - 24) / 2;
  const q = [['ACİL VE ÖNEMLİ', 'Hemen yap', '#ff8a8a'], ['ÖNEMLİ, ACİL DEĞİL', 'Planla', '#9fd8a8'], ['ACİL, ÖNEMLİ DEĞİL', 'Devret', '#ffd28a'], ['NE ACİL NE ÖNEMLİ', 'Bırak', '#a9cdf5']];
  q.forEach(([t, s, c], i) => {
    const x = 60 + (i % 2) * (gw + 24), y = y0 + Math.floor(i / 2) * (gh + 24);
    ctx.fillStyle = alpha(c, 0.22); rrect(ctx, x, y, gw, gh, 18); ctx.fill();
    font(ctx, 16, 800); ctx.fillStyle = ink(nb); ctx.fillText(t, x + 20, y + 34);
    font(ctx, 14, 600); ctx.fillStyle = soft(nb); ctx.fillText(s, x + 20, y + 56);
    for (let yy = y + 100; yy < y + gh - 10; yy += 46) checkRow(ctx, P, A, x + 18, yy, gw - 36);
  });
};
T.smart = (ctx, page, nb, P, A) => {
  const y0 = head(ctx, page, nb, P, A, 'SMART hedef');
  font(ctx, 16, 700); ctx.fillStyle = soft(nb); ctx.fillText('HEDEFİM:', 60, y0 + 14);
  ctx.strokeStyle = P.line; hline(ctx, 160, page.w - 60, y0 + 18);
  const rows = [['S', 'Belirli', 'Tam olarak ne istiyorum?'], ['M', 'Ölçülebilir', 'Başardığımı nasıl anlayacağım?'], ['A', 'Ulaşılabilir', 'Bunu yapabilir miyim? Neye ihtiyacım var?'], ['R', 'Anlamlı', 'Bu hedef benim için neden önemli?'], ['T', 'Zamanlı', 'Ne zamana kadar?']];
  const top = y0 + 44, h = (page.h - 50 - top) / rows.length;
  rows.forEach(([l, n, q], i) => {
    const y = top + i * h;
    ctx.fillStyle = alpha(A, 0.16); rrect(ctx, 60, y + 6, 74, h - 16, 14); ctx.fill();
    font(ctx, 40, 700, SERIF); ctx.fillStyle = A; ctx.textAlign = 'center'; ctx.fillText(l, 97, y + h / 2 + 8); ctx.textAlign = 'left';
    font(ctx, 17, 800); ctx.fillStyle = ink(nb); ctx.fillText(n, 152, y + 32);
    font(ctx, 14, 600); ctx.fillStyle = soft(nb); ctx.fillText(q, 152 + ctx.measureText(n).width + 60, y + 32);
    linesArea(ctx, P, 152, page.w - 60, y + 36, y + h - 8, 40);
  });
};

export const TEMPLATE_GROUPS = [
  { id: 'niyet', name: 'Niyet', items: [['intent', 'Niyet sayfası'], ['affirm', 'Olumlamalar'], ['m369', '3·6·9 yöntemi'], ['intent21', '21 günlük niyet'], ['vision', 'Hayal panosu']] },
  { id: 'rutin', name: 'Rutin', items: [['routine', 'Günlük rutin'], ['habit', 'Alışkanlık takibi'], ['weekroutine', 'Haftalık rutin']] },
  { id: 'gunluk', name: 'Günlük tutma', items: [['journal', 'Sevgili günlük'], ['gratitude', 'Şükür sayfası'], ['monthreview', 'Ay sonu değerlendirmesi'], ['mood', 'Ruh hâli takvimi']] },
  { id: 'kelime', name: 'Kelime ezberi', items: [['vocab', 'Kelime listesi'], ['vocabcards', 'Kelime kartları'], ['vocabreview', 'Tekrar takvimi']] },
  { id: 'okuma', name: 'Okuma', items: [['readlist', 'Okuma listesi'], ['bookreview', 'Kitap notları']] },
  { id: 'butce', name: 'Bütçe', items: [['budget', 'Aylık bütçe'], ['expense', 'Harcama takibi']] },
  { id: 'yemek', name: 'Yemek & alışveriş', items: [['meal', 'Haftalık yemek planı'], ['shopping', 'Alışveriş listesi']] },
  { id: 'verim', name: 'Ders & verim', items: [['studyplan', 'Ders çalışma planı'], ['priority', 'Öncelik matrisi'], ['smart', 'SMART hedef']] },
];
export const EXTRA_TEMPLATE_NAMES = Object.fromEntries(TEMPLATE_GROUPS.flatMap((g) => g.items));
export function drawExtraTemplate(ctx, page, nb, P) {
  const fn = T[page.template];
  if (!fn) return false;
  fn(ctx, page, nb, P, nb?.cover || '#b9a7f5');
  return true;
}

// ---------- Defter türleri ----------
// pages: oluşturulunca gelen sayfalar (sıralı)
export const NOTEBOOK_TYPES = [
  { id: 'blank', name: 'Boş defter', icon: '📒', desc: 'Çizgili, kareli, noktalı ya da boş sayfalar', pages: null, cover: 'solid' },
  { id: 'niyet', name: 'Niyet defteri', icon: '✨', desc: 'Niyet, olumlama, 3·6·9, hayal panosu, 21 gün', cover: 'stars',
    pages: ['intent', 'affirm', 'vision', 'intent21', 'm369', 'm369', 'm369', 'gratitude', 'lined', 'lined'] },
  { id: 'rutin', name: 'Rutin defteri', icon: '🌿', desc: 'Sabah-akşam rutini, alışkanlık takibi, haftalık rutin', cover: 'botanical',
    pages: ['routine', 'habit', 'weekroutine', 'routine', 'routine', 'habit', 'dot'] },
  { id: 'ajanda', name: 'Ajanda', icon: '📅', desc: 'Yıllık, aylık, haftalık, günlük sayfalar', pages: 'planner', cover: 'floral' },
  { id: 'gunluk', name: 'Günlük tutma defteri', icon: '📖', desc: 'Sevgili günlük, şükür, ruh hâli takvimi, ay sonu', cover: 'floral',
    pages: ['mood', 'journal', 'journal', 'journal', 'journal', 'journal', 'gratitude', 'gratitude', 'monthreview'] },
  { id: 'kelime', name: 'Kelime ezberi defteri', icon: '🔤', desc: 'Kelime listesi, kelime kartları, aralıklı tekrar', cover: 'gingham',
    pages: ['vocabreview', 'vocab', 'vocab', 'vocab', 'vocab', 'vocab', 'vocabcards', 'vocabcards'] },
  { id: 'okuma', name: 'Okuma defteri', icon: '📚', desc: 'Okuma listesi ve kitap notları', cover: 'leather',
    pages: ['readlist', 'bookreview', 'bookreview', 'bookreview', 'bookreview', 'lined'] },
  { id: 'butce', name: 'Bütçe defteri', icon: '💰', desc: 'Aylık bütçe ve harcama takibi', cover: 'minimal',
    pages: ['budget', 'expense', 'expense', 'budget', 'expense', 'expense'] },
  { id: 'yemek', name: 'Yemek & alışveriş', icon: '🥗', desc: 'Haftalık yemek planı ve alışveriş listesi', cover: 'confetti',
    pages: ['meal', 'shopping', 'meal', 'shopping', 'lined'] },
  { id: 'ders', name: 'Ders defteri', icon: '🎓', desc: 'Çalışma planı, Cornell not sayfaları, öncelikler', cover: 'waves',
    pages: ['studyplan', 'priority', 'cornell', 'cornell', 'cornell', 'cornell', 'cornell', 'smart'] },
];

// ---------- Kapak tasarımları ----------
export const COVER_DESIGNS = [
  ['solid', 'Düz'], ['stripes', 'Çizgili'], ['dots', 'Puantiye'], ['gingham', 'Kareli'], ['floral', 'Çiçekli'], ['botanical', 'Yapraklar'],
  ['stars', 'Yıldızlı gece'], ['clouds', 'Bulutlar'], ['waves', 'Boho kemer'], ['sunset', 'Gün batımı'], ['marble', 'Mermer'],
  ['confetti', 'Konfeti'], ['leather', 'Deri & lastik'], ['minimal', 'Minimal çizgi'],
  ['turkiye', 'Ay yıldız'], ['magic', 'Sihirli gece'], ['potion', 'Büyü kitabı'],
];
// Fotoğraf kapaklar: resimler bir kez yüklenip saklanır; yüklenince ekranlar yeniden çizilir.
const photoCache = new Map();
export function loadCoverPhoto(src) {
  if (!src) return Promise.resolve(null);
  let e = photoCache.get(src);
  if (!e) {
    const img = new Image();
    e = { img, ready: false };
    e.promise = new Promise((res) => {
      img.onload = () => { e.ready = true; res(img); window.dispatchEvent(new Event('fn-photo-loaded')); };
      img.onerror = () => res(null);
    });
    img.src = src; photoCache.set(src, e);
  }
  return e.promise;
}
function drawPhoto(ctx, W, H, src) {
  const e = photoCache.get(src);
  if (!e?.ready) { loadCoverPhoto(src); return false; }
  const im = e.img, k = Math.max(W / im.width, H / im.height);
  const w = im.width * k, h = im.height * k;
  ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
  return true;
}
function crescent(ctx, cx, cy, r, color, bg) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(cx + r * 0.25, cy, r * 0.8, 0, Math.PI * 2); ctx.fill();
}
function star5(ctx, cx, cy, r, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.382 : r; ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill();
}
function mix(hex, to, t) {
  const a = parseInt(hex.slice(1), 16), b = parseInt(to.slice(1), 16);
  const c = [16, 8, 0].map((s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
function rand(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
export function drawCoverArt(ctx, W, H, design, color, photo) {
  const light = mix(color, '#ffffff', 0.55), dark = mix(color, '#2b2840', 0.35), white = 'rgba(255,255,255,0.55)';
  const R = rand(7);
  ctx.save();
  ctx.fillStyle = color; ctx.fillRect(0, 0, W, H);
  switch (design) {
    case 'stripes': ctx.fillStyle = white; for (let x = -H; x < W; x += 70) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 30, 0); ctx.lineTo(x + 30 + H, H); ctx.lineTo(x + H, H); ctx.fill(); } break;
    case 'dots': ctx.fillStyle = white; for (let y = 30; y < H; y += 64) for (let x = (y / 64) % 2 ? 62 : 30; x < W; x += 64) { ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.fill(); } break;
    case 'gingham':
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      for (let x = 0; x < W; x += 80) ctx.fillRect(x, 0, 40, H);
      for (let y = 0; y < H; y += 80) ctx.fillRect(0, y, W, 40);
      break;
    case 'floral':
      ctx.fillStyle = light; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 46; i++) {
        const x = R() * W, y = R() * H, r = 14 + R() * 22;
        ctx.fillStyle = [color, dark, '#ffffff'][i % 3];
        for (let k = 0; k < 5; k++) { const a = (k * Math.PI * 2) / 5; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7, r * 0.55, r * 0.38, a, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = '#ffd45c'; ctx.beginPath(); ctx.arc(x, y, r * 0.3, 0, Math.PI * 2); ctx.fill();
      }
      break;
    case 'botanical':
      ctx.fillStyle = light; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 16; i++) {
        const x = R() * W, y = R() * H, len = 120 + R() * 160, ang = R() * Math.PI * 2;
        ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
        ctx.strokeStyle = dark; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * 0.5, -20, len, 0); ctx.stroke();
        for (let k = 1; k < 7; k++) { const t = k / 7; ctx.fillStyle = k % 2 ? color : dark; [-1, 1].forEach((s) => { ctx.beginPath(); ctx.ellipse(len * t, -10 * t + s * 18, 22, 9, s * 0.6, 0, Math.PI * 2); ctx.fill(); }); }
        ctx.restore();
      }
      break;
    case 'stars': {
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1e1b3a'); g.addColorStop(1, dark);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 160; i++) { ctx.fillStyle = `rgba(255,255,255,${0.3 + R() * 0.7})`; ctx.beginPath(); ctx.arc(R() * W, R() * H, R() * 2.4 + 0.6, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#fff3b0'; for (let i = 0; i < 9; i++) { starShape(ctx, R() * W, R() * H, 16, 6); ctx.fill(); }
      ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(W * 0.78, H * 0.14, 60, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1e1b3a'; ctx.beginPath(); ctx.arc(W * 0.78 + 28, H * 0.14 - 14, 56, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'clouds': {
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, light); g.addColorStop(1, color);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 9; i++) { const x = R() * W, y = R() * H, s = 40 + R() * 50; [[0, 0, 1], [s * 0.9, -s * 0.3, 1.2], [s * 1.9, 0, 0.9]].forEach(([dx, dy, k]) => { ctx.beginPath(); ctx.arc(x + dx, y + dy, s * k, 0, Math.PI * 2); ctx.fill(); }); }
      break;
    }
    case 'waves': {
      ctx.fillStyle = light; ctx.fillRect(0, 0, W, H);
      const cols = [color, dark, '#f3d9c4', mix(color, '#ff9e7a', 0.4)];
      for (let i = 0; i < 6; i++) {
        const cx = (i % 3) * (W / 2.2) + W * 0.1, cy = H * (0.35 + Math.floor(i / 3) * 0.45);
        for (let k = 0; k < 4; k++) { ctx.fillStyle = cols[(k + i) % 4]; ctx.beginPath(); ctx.arc(cx, cy, 170 - k * 38, Math.PI, 0); ctx.lineTo(cx + 170 - k * 38, cy + 4); ctx.lineTo(cx - 170 + k * 38, cy + 4); ctx.fill(); }
      }
      break;
    }
    case 'sunset': {
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, mix(color, '#ffd9a8', 0.5)); g.addColorStop(1, color);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fff1c9'; ctx.beginPath(); ctx.arc(W / 2, H * 0.62, W * 0.3, Math.PI, 0); ctx.fill();
      [0.66, 0.74, 0.84].forEach((t, i) => { ctx.fillStyle = mix(color, '#2b2840', 0.15 + i * 0.15); ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, H * t); for (let x = 0; x <= W; x += W / 6) ctx.quadraticCurveTo(x + W / 12, H * t - 40 - i * 10, x + W / 6, H * t); ctx.lineTo(W, H); ctx.fill(); });
      break;
    }
    case 'marble': {
      ctx.fillStyle = light; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 26; i++) {
        ctx.strokeStyle = i % 3 ? alpha(color.startsWith('#') ? color : '#b9a7f5', 0.35) : 'rgba(200,170,90,0.55)'; ctx.lineWidth = 1 + R() * 3;
        ctx.beginPath(); let x = R() * W, y = 0; ctx.moveTo(x, y);
        while (y < H) { x += (R() - 0.5) * 120; y += 40 + R() * 60; ctx.quadraticCurveTo(x + (R() - 0.5) * 80, y - 30, x, y); }
        ctx.stroke();
      }
      break;
    }
    case 'confetti': {
      ctx.fillStyle = '#fffaf3'; ctx.fillRect(0, 0, W, H);
      const cs = [color, dark, '#ffd45c', '#9fd8c8', '#ff8fa3'];
      for (let i = 0; i < 140; i++) { ctx.save(); ctx.translate(R() * W, R() * H); ctx.rotate(R() * Math.PI); ctx.fillStyle = cs[i % cs.length]; if (i % 3) ctx.fillRect(-9, -4, 18, 8); else { ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill(); } ctx.restore(); }
      break;
    }
    case 'leather': {
      ctx.fillStyle = dark; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 1600; i++) { ctx.fillStyle = `rgba(0,0,0,${R() * 0.12})`; ctx.fillRect(R() * W, R() * H, 2, 2); }
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; ctx.setLineDash([14, 10]); rrect(ctx, 30, 30, W - 60, H - 60, 30); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#1d1b2c'; ctx.fillRect(W - 120, 0, 34, H);
      break;
    }
    case 'photo':
      if (!photo || !drawPhoto(ctx, W, H, photo)) {
        ctx.fillStyle = light; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.font = `600 ${W * 0.06}px system-ui, sans-serif`; ctx.textAlign = 'center';
        ctx.fillText(photo ? 'Fotoğraf yükleniyor…' : 'Fotoğraf seç', W / 2, H * 0.7);
      }
      break;
    case 'turkiye': {
      const red = '#e30a17';
      ctx.fillStyle = red; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 2;
      for (let r = 120; r < H * 1.3; r += 70) { ctx.beginPath(); ctx.arc(W * 0.2, H * 0.22, r, 0, Math.PI * 2); ctx.stroke(); }
      crescent(ctx, W * 0.42, H * 0.2, W * 0.17, '#fff', red);
      ctx.fillStyle = '#fff'; star5(ctx, W * 0.62, H * 0.2, W * 0.065, -0.3);
      ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fillRect(0, H * 0.9, W, H * 0.018);
      break;
    }
    case 'magic': {
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#16123a'); g.addColorStop(0.6, mix(color, '#16123a', 0.55)); g.addColorStop(1, '#2a1f5c');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 160; i++) { ctx.fillStyle = `rgba(255,255,240,${0.3 + R() * 0.7})`; ctx.beginPath(); ctx.arc(R() * W, R() * H * 0.8, 1 + R() * 3, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#ffe9a8'; for (let i = 0; i < 9; i++) star5(ctx, R() * W, R() * H * 0.75, 10 + R() * 16, R());
      crescent(ctx, W * 0.75, H * 0.15, W * 0.1, '#fff3c4', '#1a1540');
      ctx.fillStyle = '#0d0b24'; ctx.beginPath(); ctx.moveTo(0, H);
      [[0, 0.86], [0.12, 0.8], [0.22, 0.84], [0.36, 0.74], [0.5, 0.82], [0.64, 0.76], [0.8, 0.84], [0.92, 0.79], [1, 0.83]].forEach(([x, y]) => ctx.lineTo(x * W, y * H));
      ctx.lineTo(W, H); ctx.fill();
      break;
    }
    case 'potion': {
      ctx.fillStyle = mix(color, '#3a2416', 0.55); ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 1400; i++) { ctx.fillStyle = `rgba(0,0,0,${R() * 0.1})`; ctx.fillRect(R() * W, R() * H, 2, 2); }
      ctx.strokeStyle = '#e8c36a'; ctx.lineWidth = 8; rrect(ctx, 50, 50, W - 100, H - 100, 24); ctx.stroke();
      ctx.lineWidth = 3; rrect(ctx, 74, 74, W - 148, H - 148, 16); ctx.stroke();
      ctx.fillStyle = '#e8c36a';
      for (const [x, y] of [[74, 74], [W - 74, 74], [74, H - 74], [W - 74, H - 74]]) star5(ctx, x, y, 26);
      // ortada göz biçimli süs ve yıldızlar
      ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(W / 2, H * 0.72, W * 0.2, W * 0.09, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(W / 2, H * 0.72, W * 0.05, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 7; i++) star5(ctx, W / 2 + (i - 3) * 70, H * 0.84, 10 + (i % 2) * 6);
      break;
    }
    case 'minimal':
      ctx.fillStyle = '#f7f3ec'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = color; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(W * 0.3, H * 0.28, W * 0.18, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(W * 0.68, H * 0.78, W * 0.22, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(W * 0.1, H * 0.92); ctx.bezierCurveTo(W * 0.4, H * 0.6, W * 0.6, H * 1.0, W * 0.95, H * 0.66); ctx.stroke();
      break;
    default: {
      const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, color); g.addColorStop(1, light);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
  }
  ctx.restore();
}
// Kapakta isim etiketi
export function drawCoverLabel(ctx, W, H, titleText, sub) {
  const bw = Math.min(W * 0.72, 640), bh = Math.max(170, H * 0.13), bx = (W - bw) / 2, by = H * 0.36;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.15)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 6;
  ctx.fillStyle = 'rgba(255,255,255,0.95)'; rrect(ctx, bx, by, bw, bh, 22); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.textAlign = 'center'; ctx.fillStyle = '#3b3550';
  let size = 56; font(ctx, size, 600, SERIF);
  while (ctx.measureText(titleText).width > bw - 60 && size > 26) { size -= 2; font(ctx, size, 600, SERIF); }
  ctx.fillText(titleText, W / 2, by + bh / 2 + (sub ? 4 : size * 0.35));
  if (sub) { font(ctx, 18, 700); ctx.fillStyle = '#8a84a3'; ctx.fillText(sub, W / 2, by + bh / 2 + 44); }
  ctx.restore();
}
