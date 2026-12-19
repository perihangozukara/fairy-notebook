// Şekil tanıma: elle çizilen şekli (kalemi sonda bekletince) düzgün şekle çevirir.
const N = 64;

function pathLength(p) { let d = 0; for (let i = 1; i < p.length; i++) d += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return d; }
function resample(p, n = N) {
  const I = pathLength(p) / (n - 1); if (!I) return Array(n).fill(p[0]);
  const out = [p[0]]; let D = 0; const pts = p.map((q) => [...q]);
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (D + d >= I && d > 0) {
      const t = (I - D) / d;
      const q = [pts[i - 1][0] + t * (pts[i][0] - pts[i - 1][0]), pts[i - 1][1] + t * (pts[i][1] - pts[i - 1][1])];
      out.push(q); pts.splice(i, 0, q); D = 0;
    } else D += d;
  }
  while (out.length < n) out.push(pts[pts.length - 1]);
  return out.slice(0, n);
}
function bbox(p) {
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  for (const [x, y] of p) { x1 = Math.min(x1, x); y1 = Math.min(y1, y); x2 = Math.max(x2, x); y2 = Math.max(y2, y); }
  return { x1, y1, x2, y2, w: x2 - x1, h: y2 - y1 };
}
function normalize(p) { const b = bbox(p); return p.map(([x, y]) => [(x - b.x1) / (b.w || 1), (y - b.y1) / (b.h || 1)]); }
function closedPoly(vs, steps = 16) {
  const out = [];
  for (let i = 0; i < vs.length; i++) { const a = vs[i], b = vs[(i + 1) % vs.length]; for (let k = 0; k < steps; k++) out.push([a[0] + ((b[0] - a[0]) * k) / steps, a[1] + ((b[1] - a[1]) * k) / steps]); }
  out.push(vs[0]); return out;
}

// Birim kare içinde şablonlar
const SHAPES = {
  ellipse: { name: 'Daire', make: () => Array.from({ length: 97 }, (_, i) => { const t = (i / 96) * Math.PI * 2; return [0.5 + 0.5 * Math.cos(t), 0.5 + 0.5 * Math.sin(t)]; }) },
  rect: { name: 'Dikdörtgen', make: () => closedPoly([[0, 0], [1, 0], [1, 1], [0, 1]]) },
  triangle: { name: 'Üçgen', make: () => closedPoly([[0.5, 0], [1, 1], [0, 1]]) },
  diamond: { name: 'Baklava', make: () => closedPoly([[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]]) },
  heart: {
    name: 'Kalp', make: () => {
      const raw = Array.from({ length: 121 }, (_, i) => { const t = (i / 120) * Math.PI * 2; return [16 * Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; });
      return normalize(raw);
    },
  },
  star: {
    name: 'Yıldız', make: () => {
      const vs = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.4 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; });
      return normalize(closedPoly(vs, 8));
    },
  },
};
const TEMPLATES = Object.fromEntries(Object.entries(SHAPES).map(([k, v]) => [k, resample(v.make())]));

function score(a, b) {
  // En iyi başlangıç noktası ve yön (saat yönü / tersi)
  let best = Infinity;
  for (const dir of [1, -1]) {
    for (let s = 0; s < N; s += 2) {
      let d = 0;
      for (let i = 0; i < N; i++) {
        const j = ((dir === 1 ? i : N - 1 - i) + s) % N;
        d += Math.hypot(a[i][0] - b[j][0], a[i][1] - b[j][1]);
        if (d / N > best) break;
      }
      best = Math.min(best, d / N);
    }
  }
  return best;
}

// pts: [x,y,p,...] düz dizi. Dönüş: {kind, name, pts} ya da null
export function recognize(flat) {
  const p = []; for (let i = 0; i < flat.length; i += 3) p.push([flat[i], flat[i + 1]]);
  if (p.length < 4) return null;
  const b = bbox(p); const size = Math.max(b.w, b.h);
  const len = pathLength(p);
  if (size < 12) return null;
  const closeD = Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]);
  const closed = closeD < size * 0.3 && len > size * 2;
  if (!closed) return { kind: 'line', name: 'Çizgi' };
  const cand = resample(normalize(p));
  let bestK = null, bestS = Infinity;
  for (const [k, t] of Object.entries(TEMPLATES)) { const s = score(cand, t); if (s < bestS) { bestS = s; bestK = k; } }
  if (bestS > 0.11) return null;
  // Neredeyse kare / daireyse eşit kenarlı yap
  let { x1, y1, w, h } = b;
  if ((bestK === 'ellipse' || bestK === 'rect' || bestK === 'heart' || bestK === 'star') && Math.abs(w - h) / Math.max(w, h) < 0.15) {
    const m = (w + h) / 2; x1 += (w - m) / 2; y1 += (h - m) / 2; w = h = m;
  }
  const unit = SHAPES[bestK].make();
  const out = [];
  let prev = null;
  for (const [u, v] of unit) {
    const x = x1 + u * w, y = y1 + v * h;
    if (prev && Math.hypot(x - prev[0], y - prev[1]) < 3) continue;
    out.push(Math.round(x * 10) / 10, Math.round(y * 10) / 10, 0.5); prev = [x, y];
  }
  out.push(out[0], out[1], 0.5);
  return { kind: bestK, name: SHAPES[bestK].name, pts: out };
}

// Menüden seçilen şekil: (x1,y1)-(x2,y2) kutusuna çizilir
export const SHAPE_KINDS = [['line', 'Çizgi'], ['arrow', 'Ok'], ['rect', 'Dikdörtgen'], ['ellipse', 'Daire'], ['triangle', 'Üçgen'], ['diamond', 'Baklava'], ['star', 'Yıldız'], ['heart', 'Kalp']];
export function shapePoints(kind, x1, y1, x2, y2) {
  const out = [];
  const push = (x, y) => out.push(Math.round(x * 10) / 10, Math.round(y * 10) / 10, 0.5);
  const seg = (ax, ay, bx, by) => { const n = Math.max(2, Math.ceil(Math.hypot(bx - ax, by - ay) / 10)); for (let i = 0; i <= n; i++) push(ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n); };
  if (kind === 'line' || kind === 'arrow') {
    seg(x1, y1, x2, y2);
    if (kind === 'arrow') {
      const a = Math.atan2(y2 - y1, x2 - x1), L = Math.min(40, Math.hypot(x2 - x1, y2 - y1) * 0.35);
      const w1 = [x2 - L * Math.cos(a - 0.45), y2 - L * Math.sin(a - 0.45)], w2 = [x2 - L * Math.cos(a + 0.45), y2 - L * Math.sin(a + 0.45)];
      seg(x2, y2, w1[0], w1[1]); seg(w1[0], w1[1], x2, y2); seg(x2, y2, w2[0], w2[1]);
    }
    return out;
  }
  const bx = Math.min(x1, x2), by = Math.min(y1, y2), w = Math.abs(x2 - x1), h = Math.abs(y2 - y1);
  let prev = null;
  for (const [u, v] of SHAPES[kind].make()) {
    const x = bx + u * w, y = by + v * h;
    if (prev && Math.hypot(x - prev[0], y - prev[1]) < 3) continue;
    push(x, y); prev = [x, y];
  }
  out.push(out[0], out[1], 0.5);
  return out;
}
export const CLOSED_SHAPES = new Set(['rect', 'ellipse', 'triangle', 'diamond', 'star', 'heart']);
