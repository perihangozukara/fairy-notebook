// "Güzel yazma": seçili el yazısını düzleştirir, kelime aralıklarını eşitler, çizgiye oturtur, yumuşatır.
import { strokeBBox, clearStrokeCaches } from './render.js';
import { LINE_GAP } from './model.js';

function forEachPt(st, fn) { for (let i = 0; i < st.pts.length; i += 3) fn(i); }
function translate(st, dx, dy) { forEachPt(st, (i) => { st.pts[i] += dx; st.pts[i + 1] += dy; }); clearStrokeCaches(st); }
function rotate(st, cx, cy, a) {
  const c = Math.cos(a), s = Math.sin(a);
  forEachPt(st, (i) => {
    const x = st.pts[i] - cx, y = st.pts[i + 1] - cy;
    st.pts[i] = cx + x * c - y * s; st.pts[i + 1] = cy + x * s + y * c;
  });
  clearStrokeCaches(st);
}
const bboxOf = (arr) => arr.map(strokeBBox).reduce((a, b) => ({
  x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1), x2: Math.max(a.x2, b.x2), y2: Math.max(a.y2, b.y2),
}));

// Satırlara ayır (dikey merkezlere göre)
function groupLines(strokes) {
  const items = strokes.map((s) => { const b = strokeBBox(s); return { s, b, cy: (b.y1 + b.y2) / 2, h: b.y2 - b.y1 }; })
    .sort((a, b) => a.cy - b.cy);
  const medH = median(items.map((i) => i.h)) || 30;
  const lines = [];
  for (const it of items) {
    const last = lines[lines.length - 1];
    if (last && Math.abs(it.cy - last.cy) < Math.max(18, medH * 0.75)) {
      last.items.push(it); last.cy = last.items.reduce((a, b) => a + b.cy, 0) / last.items.length;
    } else lines.push({ cy: it.cy, items: [it] });
  }
  return lines;
}
function median(a) { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; }

export function beautify(strokes, { snapLines = false, pageTemplate = 'blank' } = {}) {
  const ink = strokes.filter((s) => s.t !== 'hl');
  if (!ink.length) return;
  for (const line of groupLines(ink)) {
    const arr = line.items.map((i) => i.s);
    // 1) Eğimi düzelt: tüm noktalardan doğrusal regresyon
    let n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
    arr.forEach((st) => forEachPt(st, (i) => { const x = st.pts[i], y = st.pts[i + 1]; n++; sx += x; sy += y; sxx += x * x; sxy += x * y; }));
    const den = n * sxx - sx * sx;
    if (n > 4 && Math.abs(den) > 1e-6) {
      const slope = (n * sxy - sx * sy) / den;
      const ang = Math.atan(slope);
      const bb = bboxOf(arr);
      if (Math.abs(ang) < 0.6 && bb.x2 - bb.x1 > 60) arr.forEach((st) => rotate(st, sx / n, sy / n, -ang));
    }
    // 2) Kelimelere ayır ve kelime aralığını eşitle
    const parts = arr.map((s) => ({ s, b: strokeBBox(s) })).sort((a, b) => a.b.x1 - b.b.x1);
    const hMed = median(parts.map((p) => p.b.y2 - p.b.y1)) || 30;
    const words = [];
    for (const p of parts) {
      const w = words[words.length - 1];
      if (w && p.b.x1 - w.x2 < hMed * 0.45) { w.list.push(p); w.x2 = Math.max(w.x2, p.b.x2); }
      else words.push({ list: [p], x1: p.b.x1, x2: p.b.x2 });
    }
    if (words.length > 1) {
      const gaps = []; for (let i = 1; i < words.length; i++) gaps.push(words[i].x1 - words[i - 1].x2);
      const target = Math.max(hMed * 0.55, Math.min(hMed * 1.2, median(gaps)));
      let cursor = words[0].x2;
      for (let i = 1; i < words.length; i++) {
        const dx = cursor + target - words[i].x1;
        words[i].list.forEach((p) => translate(p.s, dx, 0));
        cursor = words[i].x2 + dx;
      }
      // 3) Her kelimeyi satırın ortak tabanına hizala (hafif)
      const bases = words.map((w) => w.list.reduce((m, p) => Math.max(m, strokeBBox(p.s).y2), -Infinity));
      const baseMed = median(bases);
      words.forEach((w, i) => { const dy = (baseMed - bases[i]) * 0.6; if (Math.abs(dy) < hMed * 0.6) w.list.forEach((p) => translate(p.s, 0, dy)); });
    }
    // 4) Çizgili sayfada satırı en yakın çizgiye oturt
    if (snapLines && (pageTemplate === 'lined' || pageTemplate === 'grid')) {
      const b = bboxOf(arr);
      const base = b.y2 - (b.y2 - b.y1) * 0.12;
      const origin = pageTemplate === 'lined' ? 150 : 58;
      const k = Math.round((base - origin) / LINE_GAP);
      const target = origin + k * LINE_GAP - 4;
      const dy = target - base;
      if (Math.abs(dy) < LINE_GAP * 0.7) arr.forEach((st) => translate(st, 0, dy));
    }
  }
  smooth(ink, 1);
}

// Noktaları hafifçe yumuşat (titrek çizgileri azaltır)
export function smooth(strokes, passes = 2) {
  for (const st of strokes) {
    const p = st.pts; const n = p.length / 3;
    if (n < 5) continue;
    for (let k = 0; k < passes; k++) {
      const copy = p.slice();
      for (let i = 1; i < n - 1; i++) {
        p[i * 3] = (copy[(i - 1) * 3] + copy[i * 3] * 2 + copy[(i + 1) * 3]) / 4;
        p[i * 3 + 1] = (copy[(i - 1) * 3 + 1] + copy[i * 3 + 1] * 2 + copy[(i + 1) * 3 + 1]) / 4;
      }
    }
    clearStrokeCaches(st);
  }
}

// Karalayarak silme: zikzak hareket mi?
export function isScribble(pts) {
  const n = pts.length / 3;
  if (n < 16) return false;
  let x1 = Infinity, x2 = -Infinity, y1 = Infinity, y2 = -Infinity;
  for (let i = 0; i < pts.length; i += 3) { x1 = Math.min(x1, pts[i]); x2 = Math.max(x2, pts[i]); y1 = Math.min(y1, pts[i + 1]); y2 = Math.max(y2, pts[i + 1]); }
  const w = x2 - x1, h = y2 - y1;
  const horizontal = w >= h;
  const span = horizontal ? w : h;
  if (span < 30) return false;
  let rev = 0, dir = 0, acc = 0, len = 0;
  for (let i = 3; i < pts.length; i += 3) {
    const d = horizontal ? pts[i] - pts[i - 3] : pts[i + 1] - pts[i - 2];
    len += Math.hypot(pts[i] - pts[i - 3], pts[i + 1] - pts[i - 2]);
    if (Math.abs(d) < 0.01) continue;
    const s = Math.sign(d);
    if (s === dir) acc += Math.abs(d);
    else { if (acc > span * 0.25) rev++; dir = s; acc = Math.abs(d); }
  }
  return rev >= 5 && len > span * 4;
}
