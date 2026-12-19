// PDF dışa aktarma (içine düzenlenebilir veri gömülü) ve PDF içe aktarma.
import { loadCoverPhoto } from './journal-templates.js';
import {
  PDFDocument, rgb, PDFName, PDFDict, PDFArray, PDFStream, decodePDFRawStream, BlendMode,
} from '../vendor/pdf-lib.esm.min.js';
import { renderPageCanvas, strokeOutline, outlineToSvgPath, TOOLS, fillSvgPath, FILL_ALPHA } from './render.js';
import { plannerLinks } from './templates.js';
import { FORMAT, FORMAT_VERSION, PAGE_W, uid, parseIso, weekStartOf, iso } from './model.js';

const A4_W = 595.28;
const pdfWidth = (page) => (page.w > page.h ? 841.89 : A4_W); // yatay sayfa: A4 yatay
const ATTACH_GZ = 'fairy-notebook.json.gz';
const ATTACH_RAW = 'fairy-notebook.json';

function hexToRgb(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}
const canvasToJpeg = (c, q = 0.86) => new Promise((res) => c.toBlob((b) => b.arrayBuffer().then((a) => res(new Uint8Array(a))), 'image/jpeg', q));

async function gzip(str) {
  if (typeof CompressionStream === 'undefined') return { bytes: new TextEncoder().encode(str), gz: false };
  const stream = new Blob([str]).stream().pipeThrough(new CompressionStream('gzip'));
  return { bytes: new Uint8Array(await new Response(stream).arrayBuffer()), gz: true };
}
async function gunzip(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).text();
}

// Ajanda bağlantısının hedef sayfasını bul (yoksa en yakın üst sayfa)
export function buildTargetResolver(pages, nb) {
  const month = new Map(), day = new Map(), week = new Map(); let year = -1;
  pages.forEach((p, i) => {
    const m = p.meta || {};
    if (p.template === 'p-year') year = i;
    if (p.template === 'p-month') month.set(m.year + '-' + m.month, i);
    if (p.template === 'p-day') day.set(m.date, i);
    if (p.template === 'p-week') week.set(m.week, i);
  });
  return (t) => {
    if (t.kind === 'year') return year >= 0 ? year : null;
    if (t.kind === 'month') return month.get(t.year + '-' + t.month) ?? null;
    if (t.kind === 'week') {
      if (week.has(t.week)) return week.get(t.week);
      const d = parseIso(t.week); return month.get(d.getFullYear() + '-' + d.getMonth()) ?? month.get(t.year + '-0') ?? null;
    }
    if (t.kind === 'day') {
      if (day.has(t.date)) return day.get(t.date);
      const d = parseIso(t.date); const ws = iso(weekStartOf(d, nb.weekStart ?? 1));
      if (week.has(ws)) return week.get(ws);
      return month.get(d.getFullYear() + '-' + d.getMonth()) ?? null;
    }
    return null;
  };
}

export async function exportPdf(nb, pages, onProgress = () => {}) {
  if (nb.coverImage) await loadCoverPhoto(nb.coverImage);
  const doc = await PDFDocument.create();
  doc.setTitle(nb.title || 'Fairy Notebook');
  doc.setCreator('Fairy Notebook');
  doc.setProducer('Fairy Notebook (pdf-lib)');
  doc.setSubject('Bu PDF, Fairy Notebook\'a geri yüklenince düzenlenebilir notları içerir.');
  const bgCache = new Map();
  const pdfPages = [];

  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    onProgress(i, pages.length);
    const pw = pdfWidth(page), ph = (pw * page.h) / page.w, k = pw / page.w;
    const pp = doc.addPage([pw, ph]);
    pdfPages.push(pp);
    // 1) Arka plan + öğeler → resim (aynı boş şablonlar tek kez gömülür)
    const plain = !page.items?.length && !page.template.startsWith('p-') && page.template !== 'pdf';
    const key = plain ? page.template + '|' + nb.paper + '|' + page.w + 'x' + page.h : null;
    let img = key && bgCache.get(key);
    if (!img) {
      const scale = page.template.startsWith('p-') ? 1.3 : 1.6;
      const c = await renderPageCanvas(page, nb, scale, { ink: false });
      img = await doc.embedJpg(await canvasToJpeg(c));
      if (key) bgCache.set(key, img);
    }
    pp.drawImage(img, { x: 0, y: 0, width: pw, height: ph });
    // 2) Mürekkep vektör olarak (her zoomda net)
    const order = [...page.strokes.filter((s) => s.t === 'hl'), ...page.strokes.filter((s) => s.t !== 'hl')];
    for (const st of order) {
      if (st.fill) pp.drawSvgPath(fillSvgPath(st), { x: 0, y: ph, scale: k, color: hexToRgb(st.fill), opacity: FILL_ALPHA, borderWidth: 0 });
      const path = outlineToSvgPath(strokeOutline(st));
      if (!path) continue;
      const cfg = TOOLS[st.t] || TOOLS.pen;
      pp.drawSvgPath(path, {
        x: 0, y: ph, scale: k, color: hexToRgb(st.c), opacity: st.o ?? cfg.opacity, borderWidth: 0,
        blendMode: st.t === 'hl' ? BlendMode.Multiply : undefined,
      });
    }
    // Ezber bantları (kapalı olanlar) yazının üstüne
    for (const it of page.items || []) {
      if (it.type !== 'mask' || it.covered === false) continue;
      pp.drawRectangle({ x: it.x * k, y: ph - (it.y + it.h) * k, width: it.w * k, height: it.h * k, color: hexToRgb(it.color || '#f7a8c4') });
    }
    if (i % 8 === 7) await new Promise((r) => setTimeout(r, 0)); // arayüz donmasın
  }

  // 3) Ajanda bağlantıları (PDF içinde de tıklanır)
  if (nb.kind === 'planner') {
    const resolve = buildTargetResolver(pages, nb);
    pages.forEach((page, i) => {
      const links = plannerLinks(page, nb);
      if (!links.length) return;
      const pp = pdfPages[i]; const pw = pdfWidth(page); const k = pw / page.w; const ph = (pw * page.h) / page.w;
      const refs = [];
      for (const l of links) {
        const ti = resolve(l.target);
        if (ti == null || ti === i) continue;
        const annot = doc.context.obj({
          Type: 'Annot', Subtype: 'Link',
          Rect: [l.x * k, ph - (l.y + l.h) * k, (l.x + l.w) * k, ph - l.y * k],
          Border: [0, 0, 0],
          Dest: [pdfPages[ti].ref, 'Fit'],
        });
        refs.push(doc.context.register(annot));
      }
      if (refs.length) pp.node.set(PDFName.of('Annots'), doc.context.obj(refs));
    });
  }

  // 4) Düzenlenebilir veri: PDF'in içine ek dosya olarak
  const payload = JSON.stringify({ format: FORMAT, version: FORMAT_VERSION, exportedAt: new Date().toISOString(), notebook: nb, pages });
  const { bytes, gz } = await gzip(payload);
  await doc.attach(bytes, gz ? ATTACH_GZ : ATTACH_RAW, {
    mimeType: gz ? 'application/gzip' : 'application/json',
    description: 'Fairy Notebook düzenlenebilir not verisi',
    creationDate: new Date(), modificationDate: new Date(),
  });
  onProgress(pages.length, pages.length);
  return doc.save({ useObjectStreams: true });
}

// ---- İçe aktarma ----
function walkNameTree(dict, out) {
  const names = dict.lookup(PDFName.of('Names'));
  if (names instanceof PDFArray) for (let i = 0; i + 1 < names.size(); i += 2) out.push(names.lookup(i + 1));
  const kids = dict.lookup(PDFName.of('Kids'));
  if (kids instanceof PDFArray) for (let i = 0; i < kids.size(); i++) { const k = kids.lookup(i); if (k instanceof PDFDict) walkNameTree(k, out); }
}
export async function findEmbeddedData(bytes) {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  const names = doc.catalog.lookup(PDFName.of('Names'));
  if (!(names instanceof PDFDict)) return null;
  const ef = names.lookup(PDFName.of('EmbeddedFiles'));
  if (!(ef instanceof PDFDict)) return null;
  const specs = []; walkNameTree(ef, specs);
  for (const spec of specs) {
    if (!(spec instanceof PDFDict)) continue;
    const fname = (spec.lookup(PDFName.of('UF')) || spec.lookup(PDFName.of('F')))?.decodeText?.() || '';
    if (!fname.startsWith('fairy-notebook.json')) continue;
    const efd = spec.lookup(PDFName.of('EF'));
    const stream = efd instanceof PDFDict ? efd.lookup(PDFName.of('F')) : null;
    if (!(stream instanceof PDFStream)) continue;
    const raw = decodePDFRawStream(stream).decode();
    const text = fname.endsWith('.gz') ? await gunzip(raw) : new TextDecoder().decode(raw);
    const data = JSON.parse(text);
    if (data?.format === FORMAT) return data;
  }
  return null;
}

// Fairy verisi olmayan herhangi bir PDF: sayfaları arka plan resmi olarak aç, üstüne yaz
export async function pdfToPages(bytes, onProgress = () => {}) {
  const pdfjs = await import('../vendor/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdf.worker.min.mjs', import.meta.url).href;
  const pdf = await pdfjs.getDocument({ data: bytes.slice() }).promise;
  const out = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    onProgress(n - 1, pdf.numPages);
    const p = await pdf.getPage(n);
    const vp1 = p.getViewport({ scale: 1 });
    const scale = 1500 / vp1.width;
    const vp = p.getViewport({ scale });
    const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
    await p.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    const bg = c.toDataURL('image/jpeg', 0.85);
    out.push({ id: uid(), template: 'pdf', w: PAGE_W, h: Math.round((PAGE_W * vp1.height) / vp1.width), bg, strokes: [], items: [] });
  }
  onProgress(pdf.numPages, pdf.numPages);
  return out;
}

export function downloadBytes(bytes, filename) {
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return blob;
}
export function safeFileName(s) {
  return (s || 'defter').replace(/[^\p{L}\p{N} ._-]+/gu, '').trim().slice(0, 60) || 'defter';
}
