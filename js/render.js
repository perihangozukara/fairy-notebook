// Çizgi geometrisi (kalem basıncı ile), sayfa çizimi, resim önbelleği.
import { getStroke } from '../vendor/perfect-freehand.mjs';
import { drawPageBackground } from './templates.js';
import { itemBackgroundSvg, svgUrl, itemTextStyle } from './stickers.js';

export const TOOLS = {
  pen:    { name: 'Tükenmez', thinning: 0.18, smoothing: 0.6, streamline: 0.42, opacity: 1 },
  brush:  { name: 'Dolma kalem', thinning: 0.68, smoothing: 0.62, streamline: 0.45, opacity: 1 },
  marker: { name: 'Keçeli (kalın)', thinning: 0, smoothing: 0.6, streamline: 0.5, opacity: 1 },
  pencil: { name: 'Kurşun kalem', thinning: 0.3, smoothing: 0.5, streamline: 0.35, opacity: 0.82 },
  hl:     { name: 'Fosforlu', thinning: 0, smoothing: 0.7, streamline: 0.6, opacity: 0.36 },
};

let userSmoothing = 0.5; // 0..1 ayardan
export function setUserSmoothing(v) { userSmoothing = v; outlineCache = new WeakMap(); }

let outlineCache = new WeakMap();
export function strokeOutline(st) {
  let o = outlineCache.get(st);
  if (o) return o;
  const cfg = TOOLS[st.t] || TOOLS.pen;
  const pts = [];
  for (let i = 0; i < st.pts.length; i += 3) pts.push([st.pts[i], st.pts[i + 1], st.pts[i + 2]]);
  const extra = (userSmoothing - 0.5) * 0.5;
  o = getStroke(pts, {
    size: st.w,
    thinning: st.shape ? 0 : cfg.thinning,
    smoothing: st.shape ? 0.25 : Math.min(0.99, Math.max(0, cfg.smoothing + extra)),
    streamline: st.shape ? 0.05 : Math.min(0.95, Math.max(0.05, cfg.streamline + extra * 0.8)),
    simulatePressure: !!st.sim,
    last: true,
    start: { cap: true, taper: st.t === 'brush' ? st.w * 1.2 : 0 },
    end: { cap: true, taper: st.t === 'brush' ? st.w * 1.6 : 0 },
  });
  outlineCache.set(st, o);
  return o;
}
export function invalidateOutline(st) { outlineCache.delete(st); }

let pathCache = new WeakMap();
export function strokePath(st) {
  let p = pathCache.get(st);
  if (p && p._len === st.pts.length) return p;
  const o = strokeOutline(st);
  p = new Path2D(outlineToSvgPath(o));
  p._len = st.pts.length;
  pathCache.set(st, p);
  return p;
}
export function clearStrokeCaches(st) { outlineCache.delete(st); pathCache.delete(st); }

export function outlineToSvgPath(points) {
  if (!points.length) return '';
  const avg = (a, b) => (a + b) / 2;
  let d = `M${points[0][0].toFixed(2)} ${points[0][1].toFixed(2)} Q`;
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    d += `${a[0].toFixed(2)} ${a[1].toFixed(2)} ${avg(a[0], b[0]).toFixed(2)} ${avg(a[1], b[1]).toFixed(2)} `;
  }
  return d + 'Z';
}

// Şekil içi dolgu (yarı saydam)
let fillCache = new WeakMap();
export function fillPath(st) {
  let p = fillCache.get(st);
  if (p && p._len === st.pts.length && p._x === st.pts[0]) return p;
  p = new Path2D(fillSvgPath(st)); p._len = st.pts.length; p._x = st.pts[0];
  fillCache.set(st, p); return p;
}
export function fillSvgPath(st) {
  let d = '';
  for (let i = 0; i < st.pts.length; i += 3) d += (i ? 'L' : 'M') + st.pts[i].toFixed(1) + ' ' + st.pts[i + 1].toFixed(1) + ' ';
  return d + 'Z';
}
export const FILL_ALPHA = 0.3;
export function drawStroke(ctx, st) {
  const cfg = TOOLS[st.t] || TOOLS.pen;
  if (st.fill) { ctx.globalAlpha = FILL_ALPHA; ctx.fillStyle = st.fill; ctx.fill(fillPath(st)); }
  ctx.globalAlpha = st.o ?? cfg.opacity;
  ctx.fillStyle = st.c;
  ctx.fill(strokePath(st));
  ctx.globalAlpha = 1;
}
export function drawStrokes(ctx, strokes, which) {
  for (const st of strokes) {
    const isHl = st.t === 'hl';
    if (which === 'hl' && !isHl) continue;
    if (which === 'ink' && isHl) continue;
    if (isHl && which !== 'hl') ctx.globalCompositeOperation = 'multiply';
    drawStroke(ctx, st);
    ctx.globalCompositeOperation = 'source-over';
  }
}

// ---- Resim önbelleği ----
const imgCache = new Map();
export function loadImage(src) {
  if (!src) return Promise.resolve(null);
  if (imgCache.has(src)) return imgCache.get(src);
  const p = new Promise((res) => {
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => res(im);
    im.onerror = () => res(null);
    im.src = src;
  });
  imgCache.set(src, p);
  return p;
}
export function itemImageSrc(it) {
  if (it.type === 'image') return it.src;
  const svg = itemBackgroundSvg(it);
  return svg ? svgUrl(svg) : null;
}

export function wrapLines(ctx, text, maxW) {
  const out = [];
  for (const para of String(text || '').split('\n')) {
    const words = para.split(' '); let line = '';
    for (const w of words) {
      const t = line ? line + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
    }
    out.push(line);
  }
  return out;
}

// Öğeleri (sticker, not, bant...) tuvale çizer — PDF ve küçük resimler için
export function drawMasks(ctx, items) {
  for (const it of items) {
    if (it.type !== 'mask' || it.covered === false) continue;
    ctx.fillStyle = it.color || '#f7a8c4'; ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(it.x, it.y, it.w, it.h, 6) : ctx.rect(it.x, it.y, it.w, it.h); ctx.fill();
  }
}
export async function drawItems(ctx, items) {
  for (const it of items) {
    if (it.type === 'mask') continue;
    ctx.save();
    ctx.translate(it.x + it.w / 2, it.y + it.h / 2);
    ctx.rotate(((it.rot || 0) * Math.PI) / 180);
    ctx.translate(-it.w / 2, -it.h / 2);
    if (it.type === 'sticky') { ctx.shadowColor = 'rgba(0,0,0,0.18)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5; }
    const src = itemImageSrc(it);
    if (src) {
      const im = await loadImage(src);
      if (im) ctx.drawImage(im, 0, 0, it.w, it.h);
    }
    ctx.shadowColor = 'transparent';
    const ts = itemTextStyle(it);
    if (ts && it.text) {
      ctx.fillStyle = ts.color;
      ctx.font = `${ts.weight} ${ts.size}px "Avenir Next", "Segoe UI", system-ui, sans-serif`;
      ctx.textBaseline = 'top';
      const x0 = ts.padLeft, x1 = it.w - (ts.padRight ?? ts.pad), y0 = ts.padTop ?? ts.pad, y1 = it.h - (ts.padBottom ?? ts.pad);
      const lines = wrapLines(ctx, it.text, Math.max(10, x1 - x0));
      const lh = ts.size * 1.3;
      let y = ts.center ? y0 + (y1 - y0 - lines.length * lh) / 2 + ts.size * 0.12 : y0;
      ctx.textAlign = ts.align === 'center' ? 'center' : 'left';
      const tx = ts.align === 'center' ? (x0 + x1) / 2 : x0;
      for (const l of lines) { ctx.fillText(l, tx, y); y += lh; if (y > it.h) break; }
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    }
    ctx.restore();
  }
}

// Bir sayfayı tek tuvale çizer (küçük resim / dışa aktarma)
export async function renderPageCanvas(page, nb, scale, { ink = true, items = true, background = true } = {}) {
  const c = document.createElement('canvas');
  c.width = Math.round(page.w * scale); c.height = Math.round(page.h * scale);
  const ctx = c.getContext('2d');
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const images = new Map();
  if (page.template === 'pdf' && page.bg) images.set(page.bg, await loadImage(page.bg));
  if (background) drawPageBackground(ctx, page, nb, images);
  if (items) await drawItems(ctx, page.items || []);
  if (ink) { drawStrokes(ctx, page.strokes, 'hl'); drawStrokes(ctx, page.strokes, 'ink'); drawMasks(ctx, page.items || []); }
  return c;
}

// ---- Geometri yardımcıları ----
export function strokeBBox(st) {
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  for (let i = 0; i < st.pts.length; i += 3) {
    const x = st.pts[i], y = st.pts[i + 1];
    if (x < x1) x1 = x; if (y < y1) y1 = y; if (x > x2) x2 = x; if (y > y2) y2 = y;
  }
  const r = st.w / 2;
  return { x1: x1 - r, y1: y1 - r, x2: x2 + r, y2: y2 + r };
}
export function distToSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay; const l = dx * dx + dy * dy;
  let t = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0; t = Math.max(0, Math.min(1, t));
  const x = ax + t * dx, y = ay + t * dy; return Math.hypot(px - x, py - y);
}
export function pointInPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
