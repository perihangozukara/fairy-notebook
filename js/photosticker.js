// Fotoğraftan sticker: biçim kırpma, düz arka planı kaldırma, beyaz kenar.
export const STICKER_SHAPES = [
  ['none', 'Olduğu gibi'], ['round', 'Yuvarlak köşe'], ['circle', 'Daire'], ['heart', 'Kalp'], ['star', 'Yıldız'],
];

function shapePath(ctx, shape, w, h) {
  ctx.beginPath();
  if (shape === 'round') { const r = Math.min(w, h) * 0.12; ctx.roundRect(0, 0, w, h, r); }
  else if (shape === 'circle') ctx.arc(w / 2, h / 2, Math.min(w, h) / 2, 0, Math.PI * 2);
  else if (shape === 'heart') {
    const s = w / 100;
    ctx.moveTo(50 * s, 92 * s);
    ctx.bezierCurveTo(12 * s, 66 * s, 0, 44 * s, 6 * s, 26 * s);
    ctx.bezierCurveTo(14 * s, 4 * s, 42 * s, 2 * s, 50 * s, 24 * s);
    ctx.bezierCurveTo(58 * s, 2 * s, 86 * s, 4 * s, 94 * s, 26 * s);
    ctx.bezierCurveTo(100 * s, 44 * s, 88 * s, 66 * s, 50 * s, 92 * s);
  } else if (shape === 'star') {
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, r = (i % 2 ? 0.24 : 0.5) * w;
      ctx.lineTo(w / 2 + Math.cos(a) * r, h / 2 + 0.04 * h + Math.sin(a) * r);
    }
  } else ctx.rect(0, 0, w, h);
  ctx.closePath();
}

// Kenarlardan başlayarak arka plan rengine yakın pikselleri saydam yap
function removeBackground(c) {
  const ctx = c.getContext('2d'), { width: W, height: H } = c;
  const d = ctx.getImageData(0, 0, W, H), p = d.data;
  const at = (x, y) => (y * W + x) * 4;
  const corners = [at(0, 0), at(W - 1, 0), at(0, H - 1), at(W - 1, H - 1)];
  const bg = [0, 1, 2].map((k) => corners.map((i) => p[i + k]).sort((a, b) => a - b)[1]);
  const dist = (i) => Math.abs(p[i] - bg[0]) + Math.abs(p[i + 1] - bg[1]) + Math.abs(p[i + 2] - bg[2]);
  const TOL = 90, seen = new Uint8Array(W * H), stack = [];
  const push = (x, y) => { const n = y * W + x; if (!seen[n] && dist(n * 4) < TOL) { seen[n] = 1; stack.push(n); } };
  for (let x = 0; x < W; x++) { push(x, 0); push(x, H - 1); }
  for (let y = 0; y < H; y++) { push(0, y); push(W - 1, y); }
  let removed = 0;
  while (stack.length) {
    const n = stack.pop(), x = n % W, y = (n / W) | 0;
    p[n * 4 + 3] = 0; removed++;
    if (x > 0) push(x - 1, y); if (x < W - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1); if (y < H - 1) push(x, y + 1);
  }
  // kenar yumuşatma: saydam bölgeye komşu, renge yakın pikseller yarı saydam
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const n = y * W + x; if (seen[n]) continue;
    if (seen[n - 1] || seen[n + 1] || seen[n - W] || seen[n + W]) {
      const dd = dist(n * 4); if (dd < TOL * 1.8) p[n * 4 + 3] = Math.round(255 * Math.min(1, (dd - TOL) / (TOL * 0.8) + 0.25));
    }
  }
  ctx.putImageData(d, 0, 0);
  return removed / (W * H);
}

function trim(c) {
  const ctx = c.getContext('2d'), { width: W, height: H } = c, p = ctx.getImageData(0, 0, W, H).data;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (p[(y * W + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return c;
  const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
  o.getContext('2d').drawImage(c, -x0, -y0);
  return o;
}

// img: HTMLImageElement → { canvas, removedShare }
export function makePhotoSticker(img, { shape = 'none', removeBg = false, border = true } = {}) {
  const max = 560, k = Math.min(1, max / Math.max(img.width, img.height));
  let w = Math.round(img.width * k), h = Math.round(img.height * k);
  let c = document.createElement('canvas');
  let sx = 0, sy = 0, sw = img.width, sh = img.height;
  if (['circle', 'heart', 'star'].includes(shape)) { const m = Math.min(img.width, img.height); sx = (img.width - m) / 2; sy = (img.height - m) / 2; sw = sh = m; w = h = Math.min(max, Math.round(m * k) || max); }
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  let removedShare = 0;
  if (removeBg) { removedShare = removeBackground(c); c = trim(c); }
  if (shape !== 'none') {
    const m = document.createElement('canvas'); m.width = c.width; m.height = c.height;
    const mc = m.getContext('2d'); shapePath(mc, shape, m.width, m.height); mc.clip(); mc.drawImage(c, 0, 0);
    c = m;
  }
  if (!border) return { canvas: c, removedShare };
  const pad = Math.round(Math.max(c.width, c.height) * 0.035) + 6;
  const sil = document.createElement('canvas'); sil.width = c.width; sil.height = c.height;
  const sc = sil.getContext('2d'); sc.drawImage(c, 0, 0); sc.globalCompositeOperation = 'source-in'; sc.fillStyle = '#fff'; sc.fillRect(0, 0, sil.width, sil.height);
  const out = document.createElement('canvas'); out.width = c.width + pad * 2 + 6; out.height = c.height + pad * 2 + 6;
  const oc = out.getContext('2d');
  oc.save(); oc.shadowColor = 'rgba(0,0,0,0.25)'; oc.shadowBlur = 8; oc.shadowOffsetY = 3;
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; oc.drawImage(sil, pad + Math.cos(a) * pad, pad + Math.sin(a) * pad); }
  oc.restore();
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; oc.drawImage(sil, pad + Math.cos(a) * pad, pad + Math.sin(a) * pad); }
  oc.drawImage(c, pad, pad);
  return { canvas: out, removedShare };
}
