// Defter düzenleyici: yakınlaştırma, kalemler, silgi, kement, öğeler, sayfalar.
import { db } from './db.js';
import {
  PAGE_TEMPLATES, newPageFor, pageTitle, plannerSortKey, uid, iso, parseIso, weekStartOf, TR_MONTHS, holidayOf,
} from './model.js';
import { drawPageBackground, plannerLinks, DAY_STYLES } from './templates.js';
import { TEMPLATE_GROUPS } from './journal-templates.js';
import {
  TOOLS, drawStrokes, drawStroke, strokePath, clearStrokeCaches, strokeBBox, distToSeg, pointInPoly, loadImage,
  itemImageSrc, renderPageCanvas, setUserSmoothing,
} from './render.js';
import { STICKERS, TAPE_PATTERNS, TAPE_COLORS, STICKY_COLORS, STICKY_STYLES, LABEL_COLORS, LABEL_STYLES, LABEL_TEXTS, tapeSvg, stickySvg, labelSvg, svgUrl, itemTextStyle } from './stickers.js';
import { beautify, smooth, isScribble } from './beautify.js';
import { recognize, shapePoints, SHAPE_KINDS, CLOSED_SHAPES } from './shapes.js';
import { exportPdf, downloadBytes, safeFileName, buildTargetResolver } from './pdfio.js';
import { icon, el, esc, toast, dialog, popover, closePopover, progressDialog } from './ui.js';
import { makePhotoSticker, STICKER_SHAPES } from './photosticker.js';

export const INK_COLORS = ['#1d1d1f', '#5b5b66', '#9a9aa5', '#ffffff', '#1f4e9c', '#2f7de1', '#5ac8fa', '#0f8a5f', '#34c759', '#a3d977',
  '#c2185b', '#e8453c', '#ff6b6b', '#ff9f0a', '#ffd60a', '#7b4fd6', '#af52de', '#ff7eb6', '#c69c6d', '#8b5e3c'];
export const HL_COLORS = ['#fff176', '#ffb3c7', '#b9f6ca', '#9ad0ff', '#ffcc80', '#d1b3ff'];

const DEFAULT_PRESETS = [
  { t: 'pen', c: '#1d1d1f', w: 3.2 }, { t: 'pen', c: '#1f4e9c', w: 3.2 }, { t: 'brush', c: '#c2185b', w: 5 },
  { t: 'marker', c: '#0f8a5f', w: 9 }, { t: 'pencil', c: '#5b5b66', w: 3 }, { t: 'hl', c: '#fff176', w: 24 }, { t: 'hl', c: '#ffb3c7', w: 24 },
];
const LS = {
  get(k, d) { try { const v = localStorage.getItem('fn.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('fn.' + k, JSON.stringify(v)); } catch { /* yok */ } },
};

export class Editor {
  constructor(root, app) {
    this.root = root; this.app = app;
    this.presets = LS.get('presets', DEFAULT_PRESETS);
    this.presetIdx = LS.get('presetIdx', 0);
    this.settings = Object.assign({ finger: 'auto', smoothing: 0.5, scribble: true, holdLine: true, snapLines: true, eraserMode: 'stroke', eraserSize: 18, eraserTarget: 'all', circleLasso: true, shapeKind: 'rect', shapeFill: false, maskColor: '#f7a8c4' }, LS.get('settings', {}));
    setUserSmoothing(this.settings.smoothing);
    this.penSeen = LS.get('penSeen', false);
    this.tool = 'draw';
    this.cam = { s: 1, x: 0, y: 0 };
    this.history = new Map();
    this.pointers = new Map();
    this.sel = null;
    this.clipboard = null;
    this.build();
  }

  // ---------- Arayüz ----------
  build() {
    this.root.innerHTML = `
      <div class="ed-bar">
        <div class="ed-row">
          <button class="ib" data-a="back" title="Kitaplık">${icon('back')}</button>
          <div class="ed-title"><span class="t"></span><span class="sub"></span></div>
          <button class="ib" data-a="undo" title="Geri al">${icon('undo')}</button>
          <button class="ib" data-a="redo" title="Yinele">${icon('redo')}</button>
          <span class="sep"></span>
          <button class="ib" data-a="pages" title="Sayfalar">${icon('pages')}</button>
          <button class="ib" data-a="addpage" title="Sayfa ekle">${icon('plus')}</button>
          <button class="ib" data-a="more" title="Menü">${icon('more')}</button>
        </div>
        <div class="ed-row tools">
          <div class="penbox"></div>
          <span class="sep"></span>
          <button class="ib tool has-menu" data-tool="eraser" title="Silgi">${icon('eraser')}<span class="caret" data-menu="eraser"></span></button>
          <button class="ib tool" data-tool="lasso" title="Kement (seç)">${icon('lasso')}</button>
          <button class="ib tool" data-tool="select" title="El: öğeleri taşı, kaydır">${icon('hand')}</button>
          <button class="ib tool has-menu" data-tool="shape" title="Şekil">${icon('shape')}<span class="caret" data-menu="shape"></span></button>
          <button class="ib tool has-menu" data-tool="mask" title="Ezber bandı">${icon('mask')}<span class="caret" data-menu="mask"></span></button>
          <button class="ib tool" data-tool="text" title="Klavyeyle yaz">${icon('text')}</button>
          <span class="sep"></span>
          <button class="addbtn" data-a="addmenu" title="Sticker, not, etiket, resim ekle">${icon('plus', 18)}<span>Ekle</span></button>
        </div>
      </div>
      <div class="viewport">
        <canvas class="c-bg"></canvas>
        <div class="items-layer"><div class="items-inner"></div></div>
        <canvas class="c-hl"></canvas>
        <canvas class="c-ink"></canvas>
        <div class="items-layer masks-layer"><div class="items-inner masks-inner"></div></div>
        <canvas class="c-live"></canvas>
        <div class="sel-menu"></div>
      </div>
      <div class="pagebar">
        <button class="ib" data-a="prev">${icon('left')}</button>
        <button class="pageinfo" data-a="pages"></button>
        <button class="ib" data-a="next">${icon('right')}</button>
        <button class="ib today" data-a="today" title="Bugün">${icon('today')}</button>
        <button class="zoomv" data-a="zoom100" title="Genişliğe sığdır">100%</button>
      </div>
      <aside class="thumbs"><div class="thumbs-head"><b>Sayfalar</b><button class="btn small" data-a="thselect">Seç</button><button class="ib" data-a="closethumbs">✕</button></div>
        <div class="thumbs-bar"><button class="btn small" data-a="thall">Tümünü seç</button><span class="th-count">0 sayfa seçili</span><button class="btn small danger" data-a="thdel">${icon('trash', 16)} Sil</button></div>
        <div class="thumbs-grid"></div></aside>
      <input type="file" class="img-input" accept="image/*" hidden>
      <input type="file" class="st-photo-input" accept="image/*" hidden>`;
    const q = (s) => this.root.querySelector(s);
    this.vp = q('.viewport');
    this.cBg = q('.c-bg'); this.cHl = q('.c-hl'); this.cInk = q('.c-ink'); this.cLive = q('.c-live');
    this.itemsInner = q('.items-inner:not(.masks-inner)'); this.masksInner = q('.masks-inner'); this.selMenu = q('.sel-menu');
    this.thumbs = q('.thumbs'); this.thumbsGrid = q('.thumbs-grid');
    this.selMenu.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.root.addEventListener('click', (e) => this.onClick(e));
    this.vp.addEventListener('pointerdown', (e) => this.onDown(e));
    this.vp.addEventListener('pointermove', (e) => this.onMove(e));
    this.vp.addEventListener('pointerup', (e) => this.onUp(e));
    this.vp.addEventListener('pointercancel', (e) => this.onUp(e, true));
    this.vp.addEventListener('wheel', (e) => this.onWheel(e), { passive: false });
    ['gesturestart', 'gesturechange', 'touchmove', 'contextmenu'].forEach((ev) => this.vp.addEventListener(ev, (e) => e.preventDefault(), { passive: false }));
    // Dokunuştan sonra tarayıcının ürettiği sahte fare olayları açık yazı kutusunu kapatmasın
    ['touchstart', 'touchend'].forEach((ev) => this.vp.addEventListener(ev, (e) => { if (!e.target.closest('.text-edit')) e.preventDefault(); }, { passive: false }));
    q('.img-input').addEventListener('change', (e) => this.onImagePicked(e));
    q('.st-photo-input').addEventListener('change', (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) this.photoStickerDialog(f); });
    window.addEventListener('resize', () => this.root.classList.contains('active') && this.resize());
    window.addEventListener('keydown', (e) => this.onKey(e));
    this.renderPenbox();
  }

  async open(nb, pages, index = 0) {
    this.nb = nb; this.pages = pages; this.idx = Math.min(index, pages.length - 1);
    this.sel = null; this.history.clear();
    this.root.querySelector('.ed-title .t').textContent = nb.title;
    this.root.querySelector('.today').style.display = nb.kind === 'planner' ? '' : 'none';
    this.root.classList.add('active');
    this.resize();
    await this.goTo(this.idx, true);
    this.updateToolUI();
    setTimeout(() => this.showTour(), 400);
  }
  close() { this.flushSave(); this.root.classList.remove('active'); closePopover(); this.thumbs.classList.remove('open'); }

  get page() { return this.pages[this.idx]; }

  resize() {
    const r = this.vp.getBoundingClientRect();
    this.vw = r.width; this.vh = r.height; this.dpr = Math.min(window.devicePixelRatio || 1, 3);
    for (const c of [this.cBg, this.cHl, this.cInk, this.cLive]) {
      c.width = Math.round(this.vw * this.dpr); c.height = Math.round(this.vh * this.dpr);
      c.style.width = this.vw + 'px'; c.style.height = this.vh + 'px';
    }
    if (this.page) { this.layout(); this.clampCam(); this.render(); }
  }

  // ---------- Belge düzeni: sayfalar alt alta (kaydırma) ya da tek sayfa ----------
  get scrollMode() { return this.settings.view !== 'single'; }
  layout() {
    const GAP = 28;
    this.maxW = Math.max(...this.pages.map((p) => p.w));
    this.tops = []; this.lefts = []; let y = 0;
    for (const p of this.pages) { this.lefts.push((this.maxW - p.w) / 2); this.tops.push(y); y += p.h + GAP; }
    this.docH = y - GAP;
  }
  off(i = this.idx) { return this.scrollMode ? { x: this.lefts[i], y: this.tops[i] } : { x: 0, y: 0 }; }
  docW() { return this.scrollMode ? this.maxW : this.page.w; }
  docHeight() { return this.scrollMode ? this.docH : this.page.h; }
  docPoint(e) {
    const r = this.vp.getBoundingClientRect();
    return { x: (e.clientX - r.left - this.cam.x) / this.cam.s, y: (e.clientY - r.top - this.cam.y) / this.cam.s };
  }
  pageAtDoc(y) {
    if (!this.scrollMode) return this.idx;
    let best = 0;
    for (let i = 0; i < this.pages.length; i++) { if (this.tops[i] - 14 <= y) best = i; else break; }
    return best;
  }
  // Sayfa değiştir ama kamerayı oynatma (kaydırma modunda aktif sayfa)
  activate(i) {
    if (i === this.idx || i < 0 || i >= this.pages.length) return;
    this.commitTextEdit?.();
    this.flushSave();
    this.idx = i; this.sel = null;
    const p = this.page;
    this.bgImages = new Map();
    if (p.template === 'pdf' && p.bg) loadImage(p.bg).then((im) => { this.bgImages.set(p.bg, im); this.requestRender(); });
    this.renderItems(); this.requestRender(); this.updatePageInfo();
  }
  updatePageInfo() {
    const p = this.page, i = this.idx;
    this.root.querySelector('.pageinfo').innerHTML = `<b>${i + 1}</b> / ${this.pages.length} · ${esc(pageTitle(p))}`;
    this.root.querySelector('.ed-title .sub').textContent = pageTitle(p);
    this.app.rememberPage(this.nb.id, i);
    this.markThumbs();
  }
  // Ekranın ortasındaki sayfayı aktif yap (kaydırma bitince)
  syncActiveToView() {
    if (!this.scrollMode || this.action) return;
    const mid = (this.vh * 0.4 - this.cam.y) / this.cam.s;
    this.activate(this.pageAtDoc(mid));
  }

  fitWidthScale() { return Math.min((this.vw - 24) / this.docW(), 3); }
  fitWidth() {
    const s = this.fitWidthScale();
    this.cam = { s, x: (this.vw - this.docW() * s) / 2, y: 12 - this.off().y * s };
  }
  fitPage() {
    const p = this.page; const s = Math.min((this.vw - 24) / p.w, (this.vh - 24) / p.h);
    const o = this.off();
    this.cam = { s, x: (this.vw - this.docW() * s) / 2, y: (this.vh - p.h * s) / 2 - o.y * s };
  }
  fitScale() { const p = this.page; return Math.min((this.vw - 24) / p.w, (this.vh - 24) / p.h); }
  clampCam() {
    const c = this.cam, W = this.docW(), H = this.docHeight();
    const minS = Math.min(this.fitScale(), this.fitWidthScale()) * 0.9, maxS = this.fitWidthScale() * 6;
    c.s = Math.max(minS, Math.min(maxS, c.s));
    const pw = W * c.s, ph = H * c.s;
    c.x = pw <= this.vw ? (this.vw - pw) / 2 : Math.min(40, Math.max(this.vw - pw - 40, c.x));
    c.y = ph <= this.vh ? Math.max(12, Math.min(c.y, this.vh - ph - 12)) : Math.min(60, Math.max(this.vh - ph - 90, c.y));
  }
  // Ekran → aktif sayfanın koordinatları
  toWorld(e) {
    const d = this.docPoint(e), o = this.off();
    return { x: d.x - o.x, y: d.y - o.y };
  }
  toScreen(x, y) { const o = this.off(); return { x: (x + o.x) * this.cam.s + this.cam.x, y: (y + o.y) * this.cam.s + this.cam.y }; }

  // ---------- Çizim ----------
  setCtx(ctx, i = this.idx) {
    const { s, x, y } = this.cam; const o = this.off(i);
    ctx.setTransform(this.dpr * s, 0, 0, this.dpr * s, this.dpr * (x + o.x * s), this.dpr * (y + o.y * s));
  }
  clear(ctx) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height); }
  render() { this.renderBg(); this.renderInk(); this.positionItems(); this.renderLive(); }
  requestRender() {
    if (this._raf) return;
    this._raf = requestAnimationFrame(() => { this._raf = null; this.render(); });
  }
  visiblePages() {
    if (!this.scrollMode) return [this.idx];
    const top = -this.cam.y / this.cam.s, bottom = (this.vh - this.cam.y) / this.cam.s;
    const out = [];
    for (let i = 0; i < this.pages.length; i++) {
      const t = this.tops[i], b = t + this.pages[i].h;
      if (b >= top - 50 && t <= bottom + 50) out.push(i);
      if (t > bottom + 50) break;
    }
    return out;
  }
  // Aktif olmayan sayfalar hazır görüntüden çizilir (hızlı kaydırma)
  pageImage(i) {
    this.pcache ||= new Map();
    const p = this.pages[i];
    const scale = Math.min(2.2, Math.max(0.35, Math.ceil(this.cam.s * this.dpr * 4) / 4));
    let c = this.pcache.get(p.id);
    const fresh = c && c.v === (p._v || 0) && c.scale >= scale * 0.99;
    if (!fresh && !(c && c.pending)) {
      const entry = c || {}; entry.pending = true; this.pcache.set(p.id, entry);
      renderPageCanvas(p, this.nb, scale).then((canvas) => {
        Object.assign(entry, { canvas, v: p._v || 0, scale, pending: false });
        this.pcache.delete(p.id); this.pcache.set(p.id, entry);
        while (this.pcache.size > 10) this.pcache.delete(this.pcache.keys().next().value);
        this.requestRender();
      });
    }
    return c?.canvas || null;
  }
  renderBg() {
    const ctx = this.cBg.getContext('2d'); this.clear(ctx);
    for (const i of this.visiblePages()) {
      const p = this.pages[i];
      this.setCtx(ctx, i);
      ctx.save(); ctx.shadowColor = 'rgba(40,30,80,0.16)'; ctx.shadowBlur = 24 / this.cam.s; ctx.shadowOffsetY = 6 / this.cam.s;
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, p.w, p.h); ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, p.w, p.h); ctx.clip();
      if (i === this.idx) drawPageBackground(ctx, p, this.nb, this.bgImages);
      else {
        const img = this.pageImage(i);
        if (img) ctx.drawImage(img, 0, 0, p.w, p.h);
        else drawPageBackground(ctx, p, this.nb, null);
      }
      ctx.restore();
    }
  }
  renderInk() {
    const p = this.page;
    const h = this.cHl.getContext('2d'); this.clear(h); this.setCtx(h); drawStrokes(h, p.strokes, 'hl');
    const k = this.cInk.getContext('2d'); this.clear(k); this.setCtx(k); drawStrokes(k, p.strokes, 'ink');
  }
  renderLive() {
    const ctx = this.cLive.getContext('2d'); this.clear(ctx); this.setCtx(ctx);
    const a = this.action;
    if (a?.type === 'shapedraw' && Math.hypot(a.end.x - a.start.x, a.end.y - a.start.y) > 4) drawStroke(ctx, this.shapeStroke(a));
    if (a?.type === 'maskdraw') { const r = maskRect(a); ctx.fillStyle = this.settings.maskColor; ctx.globalAlpha = 0.7; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.globalAlpha = 1; }
    if (a?.type === 'draw' && a.stroke.pts.length >= 3 && !a.circleSel) {
      if (a.stroke.t === 'hl') ctx.globalCompositeOperation = 'multiply';
      clearStrokeCaches(a.stroke); drawStroke(ctx, a.stroke);
      ctx.globalCompositeOperation = 'source-over';
    }
    if (a?.type === 'lasso' && a.poly.length > 1) {
      ctx.beginPath(); a.poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.lineWidth = 2 / this.cam.s; ctx.setLineDash([8 / this.cam.s, 6 / this.cam.s]); ctx.strokeStyle = '#7b61ff'; ctx.stroke();
      ctx.fillStyle = 'rgba(123,97,255,0.06)'; ctx.fill(); ctx.setLineDash([]);
    }
    if (a?.type === 'erase' && a.last) {
      ctx.beginPath(); ctx.arc(a.last.x, a.last.y, this.settings.eraserSize, 0, Math.PI * 2);
      ctx.lineWidth = 1.5 / this.cam.s; ctx.strokeStyle = 'rgba(80,80,100,0.6)'; ctx.stroke();
    }
    if (this.sel) this.drawSelection(ctx);
    this.positionSelMenu();
  }

  // ---------- Öğeler (DOM) ----------
  renderItems() {
    const p = this.page;
    for (const L of [this.itemsInner, this.masksInner]) { L.style.width = p.w + 'px'; L.style.height = p.h + 'px'; L.innerHTML = ''; }
    for (const it of p.items) {
      if (it.type === 'mask') {
        const m = document.createElement('div');
        m.className = 'item mask' + (it.covered === false ? ' open' : '');
        m.style.cssText = `left:${it.x}px;top:${it.y}px;width:${it.w}px;height:${it.h}px;--mc:${it.color || '#f7a8c4'}`;
        this.masksInner.appendChild(m); continue;
      }
      const d = document.createElement('div');
      d.className = 'item ' + it.type;
      d.style.cssText = `left:${it.x}px;top:${it.y}px;width:${it.w}px;height:${it.h}px;transform:rotate(${it.rot || 0}deg)`;
      const src = itemImageSrc(it);
      if (src) { const im = document.createElement('img'); im.src = src; im.draggable = false; d.appendChild(im); }
      const ts = itemTextStyle(it);
      if (ts) {
        const t = document.createElement('div'); t.className = 'itxt';
        t.style.cssText = `font-size:${ts.size}px;color:${ts.color};font-weight:${ts.weight};padding:${ts.padTop ?? ts.pad}px ${ts.padRight ?? ts.pad}px ${ts.padBottom ?? ts.pad}px ${ts.padLeft}px;text-align:${ts.align || 'left'};${ts.center ? `display:flex;align-items:center;justify-content:${ts.align === 'center' ? 'center' : 'flex-start'};` : ''}`;
        t.textContent = it.text || '';
        if (!it.text && it.type !== 'label') { t.textContent = it.type === 'text' ? 'Yazmak için dokun' : ''; t.classList.add('ph'); }
        d.appendChild(t);
      }
      this.itemsInner.appendChild(d);
    }
    this.positionItems();
  }
  positionItems() {
    const { s, x, y } = this.cam; const o = this.off();
    this.itemsInner.style.transform = this.masksInner.style.transform = `translate(${x + o.x * s}px,${y + o.y * s}px) scale(${s})`;
    const zb = this.root.querySelector('.zoomv');
    if (zb && this.page) zb.textContent = Math.round((s / this.fitWidthScale()) * 100) + '%';
  }

  // ---------- Sayfa gezintisi ----------
  async goTo(i, first = false) {
    if (i < 0 || i >= this.pages.length) return;
    if (!first) { this.commitTextEdit?.(); this.flushSave(); }
    this.idx = i; this.sel = null; this.action = null;
    this.stopInertia?.();
    const p = this.page;
    this.bgImages = new Map();
    if (p.template === 'pdf' && p.bg) this.bgImages.set(p.bg, await loadImage(p.bg));
    this.layout();
    const keepScale = this.scrollMode && !first && this.cam?.s;
    if (keepScale) { const s = this.cam.s; this.cam.y = 12 - this.off().y * s; }
    else this.fitWidth();
    this.clampCam();
    this.renderItems(); this.render();
    this.updatePageInfo();
  }

  // ---------- Kayıt ----------
  markDirty() {
    const p = this.page; p._v = (p._v || 0) + 1;
    this.dirty = this.dirty || new Set(); this.dirty.add(p);
    clearTimeout(this.saveTimer); this.saveTimer = setTimeout(() => this.flushSave(), 700);
  }
  flushSave() {
    clearTimeout(this.saveTimer);
    if (!this.dirty?.size) return;
    const list = [...this.dirty]; this.dirty.clear();
    this.nb.updatedAt = Date.now();
    db.saveAll(this.nb, list.map((p) => { const { _v, ...rest } = p; void _v; return rest; })).catch((e) => toast('Kayıt hatası: ' + e.message));
  }
  async saveStructure() {
    this.nb.pageIds = this.pages.map((p) => p.id); this.nb.updatedAt = Date.now();
    await db.putNotebook(this.nb);
  }

  // ---------- Geri al / yinele ----------
  hist() { const id = this.page.id; if (!this.history.has(id)) this.history.set(id, { u: [], r: [] }); return this.history.get(id); }
  snapshot() { return JSON.stringify({ s: this.page.strokes, i: this.page.items }); }
  pushHistory(snap = this.snapshot()) { const h = this.hist(); h.u.push(snap); if (h.u.length > 80) h.u.shift(); h.r = []; }
  restore(snap) { const o = JSON.parse(snap); this.page.strokes = o.s; this.page.items = o.i; this.sel = null; this.renderItems(); this.render(); this.markDirty(); }
  undo() { const h = this.hist(); if (!h.u.length) return toast('Geri alınacak bir şey yok'); h.r.push(this.snapshot()); this.restore(h.u.pop()); }
  redo() { const h = this.hist(); if (!h.r.length) return; h.u.push(this.snapshot()); this.restore(h.r.pop()); }

  // ---------- Kalem kutusu ----------
  renderPenbox() {
    const box = this.root.querySelector('.penbox');
    box.innerHTML = this.presets.map((p, i) => `<button class="pen ${i === this.presetIdx && this.tool === 'draw' ? 'on' : ''}" data-preset="${i}" title="${esc(TOOLS[p.t]?.name)}">
      <svg viewBox="0 0 24 40" width="20" height="34">${penGlyph(p)}</svg>${i === this.presetIdx && this.tool === 'draw' ? '<span class="pen-gear" title="Kalem ayarları">⋯</span>' : ''}</button>`).join('');
  }
  updateToolUI() {
    this.root.querySelectorAll('.tool').forEach((b) => b.classList.toggle('on', b.dataset.tool === this.tool));
    this.renderPenbox();
    this.vp.dataset.tool = this.tool;
  }
  setTool(t) { this.commitTextEdit(); this.tool = t; if (t !== 'lasso' && t !== 'select') this.sel = null; this.updateToolUI(); this.renderLive(); }

  openPenEditor(anchor, i) {
    const p = this.presets[i];
    const colors = p.t === 'hl' ? HL_COLORS : INK_COLORS;
    const types = Object.entries(TOOLS);
    const box = el(`<div class="pen-ed">
      <div class="seg">${types.map(([k, v]) => `<button data-t="${k}" class="${k === p.t ? 'on' : ''}">${v.name}</button>`).join('')}</div>
      <label class="row">Kalınlık <input type="range" min="${p.t === 'hl' ? 10 : 1}" max="${p.t === 'hl' ? 60 : 30}" step="0.5" value="${p.w}"><span class="val">${p.w}</span></label>
      <div class="swatches">${colors.map((c) => `<button class="sw ${c === p.c ? 'on' : ''}" data-c="${c}" style="background:${c}"></button>`).join('')}
        <label class="sw custom" title="Özel renk"><input type="color" value="${p.c}"></label></div>
      <div class="preview"><canvas width="300" height="60"></canvas></div></div>`);
    const prev = () => {
      const c = box.querySelector('canvas'); const ctx = c.getContext('2d'); ctx.clearRect(0, 0, 300, 60);
      const pts = []; for (let x = 0; x <= 260; x += 4) pts.push(20 + x, 30 + Math.sin(x / 30) * 14, 0.3 + 0.5 * Math.abs(Math.sin(x / 50)));
      drawStroke(ctx, { t: p.t, c: p.c, w: p.w, pts });
      box.querySelector('.val').textContent = p.w;
    };
    const save = () => { LS.set('presets', this.presets); this.renderPenbox(); prev(); };
    box.addEventListener('click', (e) => {
      const t = e.target.closest('[data-t]'); const c = e.target.closest('[data-c]');
      if (t) {
        const was = p.t; p.t = t.dataset.t;
        if ((p.t === 'hl') !== (was === 'hl')) { p.w = p.t === 'hl' ? 24 : 3.2; p.c = p.t === 'hl' ? HL_COLORS[0] : '#1d1d1f'; closePopover(); save(); return this.openPenEditor(anchor, i); }
        if (p.t === 'marker' && p.w < 6) p.w = 9;
        box.querySelectorAll('[data-t]').forEach((b) => b.classList.toggle('on', b === t)); box.querySelector('input[type=range]').value = p.w; save();
      }
      if (c) { p.c = c.dataset.c; box.querySelectorAll('.sw').forEach((b) => b.classList.toggle('on', b === c)); save(); }
    });
    box.querySelector('input[type=range]').addEventListener('input', (e) => { p.w = +e.target.value; save(); });
    box.querySelector('input[type=color]').addEventListener('input', (e) => { p.c = e.target.value; save(); });
    popover(anchor, box); prev();
  }

  // ---------- Tıklamalar ----------
  onClick(e) {
    const cm = e.target.closest('.caret');
    if (cm) {
      const t = cm.dataset.menu, btn = cm.closest('[data-tool]');
      if (this.tool !== t) this.setTool(t);
      const map = { eraser: 'openEraserMenu', shape: 'openShapeMenu', mask: 'openMaskMenu' };
      return this[map[t]](btn);
    }
    const pb = e.target.closest('[data-preset]');
    if (pb) {
      const i = +pb.dataset.preset;
      if (this.tool === 'draw' && i === this.presetIdx) return this.openPenEditor(pb, i);
      this.presetIdx = i; LS.set('presetIdx', i); this.setTool('draw'); this.toolHint('draw'); return;
    }
    const tb = e.target.closest('[data-tool]');
    if (tb) {
      if (tb.dataset.tool === 'eraser' && this.tool === 'eraser') return this.openEraserMenu(tb);
      if (tb.dataset.tool === 'shape' && this.tool === 'shape') return this.openShapeMenu(tb);
      if (tb.dataset.tool === 'mask' && this.tool === 'mask') return this.openMaskMenu(tb);
      this.setTool(tb.dataset.tool);
      this.toolHint(tb.dataset.tool);
      return;
    }
    const ab = e.target.closest('[data-a]');
    if (!ab) return;
    const a = ab.dataset.a;
    const map = {
      back: () => this.app.showLibrary(),
      undo: () => this.undo(), redo: () => this.redo(),
      prev: () => this.goTo(this.idx - 1), next: () => this.goTo(this.idx + 1),
      pages: () => this.toggleThumbs(), closethumbs: () => { this.setThumbSelect(false); this.toggleThumbs(false); },
      thselect: () => this.setThumbSelect(!this.thumbSelecting),
      thall: () => this.thumbSelectAll(),
      thdel: () => this.deleteSelectedPages(),
      addpage: () => this.addPageDialog(),
      more: () => this.openMenu(ab),
      stickers: () => this.openStickers(ab),
      sticky: () => this.openSticky(ab),
      tape: () => this.openTape(ab),
      label: () => this.openLabels(ab),
      addmenu: () => this.openAddMenu(ab),
      image: () => this.root.querySelector('.img-input').click(),
      today: () => this.navigateTarget({ kind: 'day', date: iso(new Date()) }),
      zoom100: () => { this.fitWidth(); this.clampCam(); this.render(); },
    };
    map[a]?.();
  }

  onKey(e) {
    if (!this.root.classList.contains('active') || e.target.closest('input,textarea,[contenteditable]')) return;
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? this.redo() : this.undo(); }
    else if (e.key === 'ArrowRight' || e.key === 'PageDown') this.goTo(this.idx + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') this.goTo(this.idx - 1);
    else if ((e.key === 'Delete' || e.key === 'Backspace') && this.sel) this.deleteSelection();
  }

  // ---------- İşaretçi (kalem / parmak) ----------
  canDraw(e) {
    if (e.pointerType === 'pen' || e.pointerType === 'mouse') return true;
    if (this.settings.finger === 'on') return true;
    if (this.settings.finger === 'off') return false;
    return !this.penSeen;
  }

  onDown(e) {
    if (e.button > 0 && e.pointerType === 'mouse') return;
    try { this.vp.setPointerCapture(e.pointerId); } catch { /* sentetik olay */ }
    if (e.pointerType === 'pen' && !this.penSeen) { this.penSeen = true; LS.set('penSeen', true); }
    if (e.pointerType === 'pen') this.penDown = true;
    // Avuç içi koruması: kalem ekrandayken ya da az önce kalktıysa parmak dokunuşlarını yok say
    if (e.pointerType === 'touch' && this.penSeen && this.settings.finger !== 'on') {
      const recent = performance.now() - (this.lastPenUp || 0) < 500;
      const big = (e.width || 0) > 40 && (e.height || 0) > 40;
      if (this.penDown || recent || big) return;
    }
    const touchCount = [...this.pointers.values()].filter((p) => p.type === 'touch').length + (e.pointerType === 'touch' ? 1 : 0);
    this.pointers.set(e.pointerId, { type: e.pointerType, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t0: performance.now() });

    if (e.pointerType === 'touch' && (!this.canDraw(e) || touchCount >= 2 || this.action?.type === 'gesture')) {
      // Parmak hareketi: kaydır / yakınlaştır
      if (this.action && this.action.type !== 'gesture' && this.action.pointerId != null) this.cancelAction();
      this.startGesture();
      return;
    }
    if (this.action) return; // başka bir çizim sürüyor
    this.stopInertia();
    if (this.scrollMode) this.activate(this.pageAtDoc(this.docPoint(e).y)); // dokunulan sayfa aktif olur
    const w = this.toWorld(e);
    // Ezber bandına dokununca aç / kapat
    if (this.tool !== 'select' && this.tool !== 'eraser') {
      const m = this.hitMask(w);
      if (m) { this.action = { type: 'masktap', pointerId: e.pointerId, m, start: w, moved: false }; return; }
    }
    // Seçim kutusu tutamakları
    if (this.sel && this.tool !== 'eraser') {
      const h = this.hitSelection(w);
      if (h) {
        const only = this.sel.items.size === 1 && !this.sel.strokes.size ? [...this.sel.items][0] : null;
        this.startTransform(h, w, e);
        if (h === 'move' && only && this.hitItem(w) === only && itemTextStyle(only)) this.action.tapEdit = only;
        return;
      }
      if (!(this.tool === 'select' && this.hitItem(w))) { this.sel = null; this.renderLive(); }
    }
    if (this.tool === 'draw') this.startDraw(e, w);
    else if (this.tool === 'shape') this.action = { type: 'shapedraw', pointerId: e.pointerId, start: w, end: w };
    else if (this.tool === 'mask') this.action = { type: 'maskdraw', pointerId: e.pointerId, start: w, end: w };
    else if (this.tool === 'eraser') this.startErase(e, w);
    else if (this.tool === 'lasso') this.action = { type: 'lasso', pointerId: e.pointerId, poly: [[w.x, w.y]] };
    else if (this.tool === 'text') this.action = { type: 'texttap', pointerId: e.pointerId, w };
    else if (this.tool === 'select') {
      const it = this.hitItem(w);
      const locked = !it && this.hitItem(w, true);
      if (it) {
        this.sel = this.makeSel(new Set(), new Set([it]));
        this.startTransform('move', w, e);
      } else if (locked) {
        this.sel = this.makeSel(new Set(), new Set([locked])); this.sel.locked = true; this.renderLive();
      } else if (e.pointerType === 'pen') {
        // El aracındayken kalemle boş yere yazınca doğrudan kaleme geç
        this.setTool('draw'); this.startDraw(e, w);
      } else if (e.pointerType === 'mouse') {
        this.action = { type: 'lasso', pointerId: e.pointerId, poly: [[w.x, w.y]] };
      } else this.startGesture();
    }
  }

  onMove(e) {
    const pt = this.pointers.get(e.pointerId);
    if (pt) { pt.x = e.clientX; pt.y = e.clientY; }
    const a = this.action;
    if (!a) return;
    if (a.type === 'gesture') return this.moveGesture();
    if (a.pointerId !== e.pointerId) return;
    let evs = e.getCoalescedEvents?.(); if (!evs || !evs.length) evs = [e];
    if (a.type === 'draw') {
      for (const ev of evs) this.addPoint(a, ev);
      this.renderLive();
    } else if (a.type === 'erase') {
      for (const ev of evs) this.eraseAt(a, this.toWorld(ev));
      this.renderLive();
    } else if (a.type === 'lasso') {
      const w = this.toWorld(e); a.poly.push([w.x, w.y]); this.renderLive();
    } else if (a.type === 'transform') this.moveTransform(this.toWorld(e));
    else if (a.type === 'shapedraw' || a.type === 'maskdraw') { a.end = this.toWorld(e); this.renderLive(); }
    else if (a.type === 'masktap') { const w = this.toWorld(e); if (Math.hypot(w.x - a.start.x, w.y - a.start.y) > 8) a.moved = true; }
  }

  onUp(e, cancelled = false) {
    const pt = this.pointers.get(e.pointerId);
    this.pointers.delete(e.pointerId);
    if (e.pointerType === 'pen') { this.penDown = false; this.lastPenUp = performance.now(); }
    const a = this.action;
    if (!a) return;
    if (a.type === 'gesture') return this.endGesture(pt, cancelled);
    if (a.pointerId !== e.pointerId) return;
    this.action = null;
    if (cancelled && a.type === 'draw') return this.renderLive();
    if (a.type === 'draw') this.endDraw(a, pt);
    else if (a.type === 'erase') this.endErase(a);
    else if (a.type === 'lasso') this.endLasso(a);
    else if (a.type === 'transform') this.endTransform(a);
    else if (a.type === 'texttap') return this.textTap(a.w);
    else if (a.type === 'masktap') { if (!a.moved) this.toggleMask(a.m); }
    else if (a.type === 'shapedraw') this.endShape(a);
    else if (a.type === 'maskdraw') this.endMask(a);
    this.renderLive();
  }

  cancelAction() { this.action = null; this.renderLive(); }

  // ---- Çizim ----
  startDraw(e, w) {
    const pr = this.presets[this.presetIdx];
    const st = { t: pr.t, c: pr.c, w: pr.w, pts: [], sim: e.pointerType !== 'pen' };
    this.action = { type: 'draw', pointerId: e.pointerId, pointerType: e.pointerType, t0: performance.now(), stroke: st, start: w, lastMove: performance.now(), lastPos: w, len: 0, straight: false };
    if (e.pointerType === 'touch' && !this._fingerTold) { this._fingerTold = true; toast('Parmakla yazma açık. Apple Pencil\'ı kullanınca parmak yalnızca kaydırır.', 3500); }
    this.addPoint(this.action, e);
    this.armHold();
  }
  addPoint(a, ev) {
    const w = this.toWorld(ev);
    let p = ev.pointerType === 'pen' ? ev.pressure : 0.5;
    if (ev.pointerType === 'pen') p = p > 0 ? Math.min(1, 0.12 + p * 0.95) : 0.5;
    const pts = a.stroke.pts;
    if (a.shaped || a.circleSel) return; // şekle dönüştü / seçim yapıldı; kalem kalkana kadar değişmez
    if (a.straight) { // düz çizgi modunda yalnızca uç nokta güncellenir
      a.end = w; a.stroke.pts = lineTo(a.start, w, 0.5); return;
    }
    const n = pts.length;
    if (n >= 3 && Math.hypot(pts[n - 3] - w.x, pts[n - 2] - w.y) < 0.35 / this.cam.s) return;
    if (n >= 3) a.len += Math.hypot(pts[n - 3] - w.x, pts[n - 2] - w.y);
    pts.push(Math.round(w.x * 10) / 10, Math.round(w.y * 10) / 10, Math.round(p * 100) / 100);
    if (Math.hypot(w.x - a.lastPos.x, w.y - a.lastPos.y) > 3 / this.cam.s) { a.lastPos = w; a.lastMove = performance.now(); this.armHold(); }
  }
  armHold() {
    clearTimeout(this.holdTimer);
    if (!this.settings.holdLine) return;
    this.holdTimer = setTimeout(() => {
      const a = this.action;
      if (a?.type === 'draw' && !a.straight && !a.shaped && !a.circleSel && a.len > 40) {
        if (this.settings.circleLasso && a.stroke.t !== 'hl') {
          const sel = this.circleSelect(a.stroke.pts);
          if (sel) { a.circleSel = sel; this.sel = sel; this.renderLive(); toast('Seçildi'); return; }
        }
        const r = recognize(a.stroke.pts);
        if (!r) return;
        if (r.kind === 'line') { a.straight = true; a.stroke.pts = lineTo(a.start, a.lastPos, 0.5); }
        else { a.shaped = true; a.stroke.pts = r.pts; a.stroke.shape = r.kind; toast(r.name); }
        a.stroke.sim = true; this.renderLive();
      }
    }, 600);
  }
  endDraw(a) {
    clearTimeout(this.holdTimer);
    const st = a.stroke;
    if (a.circleSel) { this.sel = a.circleSel; this.renderLive(); return; }
    if (st.pts.length < 3) return;
    // Parmakla kısa dokunuş: ajanda bağlantısı ya da öğe seçimi (çizgi bırakma)
    if (st.sim && a.len < 8 && performance.now() - a.t0 < 300 && a.pointerType === 'touch') {
      const w = a.start;
      const link = plannerLinks(this.page, this.nb).find((l) => w.x >= l.x && w.x <= l.x + l.w && w.y >= l.y && w.y <= l.y + l.h);
      if (link) { this.renderLive(); return this.navigateTarget(link.target); }
    }
    if (st.pts.length === 3) st.pts.push(st.pts[0] + 0.3, st.pts[1] + 0.3, st.pts[2]); // nokta
    // Karalayarak silme
    if (this.settings.scribble && st.t !== 'hl' && !a.straight && !a.shaped && isScribble(st.pts)) {
      const b = strokeBBox(st); const pad = 6;
      const victims = this.page.strokes.filter((s) => {
        let inside = 0, tot = 0;
        for (let i = 0; i < s.pts.length; i += 3) { tot++; const x = s.pts[i], y = s.pts[i + 1]; if (x > b.x1 - pad && x < b.x2 + pad && y > b.y1 - pad && y < b.y2 + pad) inside++; }
        return tot && inside / tot > 0.5;
      });
      if (victims.length) {
        this.pushHistory();
        this.page.strokes = this.page.strokes.filter((s) => !victims.includes(s));
        this.renderInk(); this.markDirty(); toast('Karalayarak silindi');
        return;
      }
      // Uzun bir çizginin yalnızca bir kısmı karalandıysa o kısmı sil
      const inBox = (x, y) => x > b.x1 && x < b.x2 && y > b.y1 && y < b.y2;
      if (this.page.strokes.some((s) => { for (let i = 0; i < s.pts.length; i += 3) if (inBox(s.pts[i], s.pts[i + 1])) return true; return false; })) {
        this.pushHistory();
        const out = [];
        for (const s of this.page.strokes) {
          let cur = [], cut = false; const parts = [];
          for (let i = 0; i < s.pts.length; i += 3) {
            if (inBox(s.pts[i], s.pts[i + 1])) { cut = true; if (cur.length >= 6) parts.push(cur); cur = []; } else cur.push(s.pts[i], s.pts[i + 1], s.pts[i + 2]);
          }
          if (cur.length >= 6) parts.push(cur);
          if (!cut) out.push(s); else parts.forEach((pp) => out.push({ ...s, pts: pp }));
        }
        this.page.strokes = out; this.renderInk(); this.markDirty(); toast('Karalayarak silindi');
        return;
      }
    }
    this.pushHistory();
    this.page.strokes.push(st);
    const ctx = (st.t === 'hl' ? this.cHl : this.cInk).getContext('2d'); this.setCtx(ctx);
    if (st.t === 'hl') { drawStroke(ctx, st); } else drawStroke(ctx, st);
    this.markDirty();
  }

  // ---- Silgi ----
  startErase(e, w) {
    this.action = { type: 'erase', pointerId: e.pointerId, snap: this.snapshot(), changed: false, last: null };
    this.eraseAt(this.action, w);
  }
  eraseAt(a, w) {
    const r = this.settings.eraserSize;
    const pts = [];
    if (a.last) { const d = Math.hypot(w.x - a.last.x, w.y - a.last.y); const n = Math.ceil(d / (r / 2)); for (let i = 1; i <= n; i++) pts.push({ x: a.last.x + ((w.x - a.last.x) * i) / n, y: a.last.y + ((w.y - a.last.y) * i) / n }); }
    else pts.push(w);
    a.last = w;
    const strokes = this.page.strokes; let changed = false;
    const tg = this.settings.eraserTarget;
    const can = (s) => tg === 'all' || (tg === 'hl') === (s.t === 'hl');
    if (this.settings.eraserMode === 'stroke') {
      const keep = strokes.filter((s) => !can(s) || !pts.some((p) => strokeHit(s, p.x, p.y, r)));
      if (keep.length !== strokes.length) { this.page.strokes = keep; changed = true; }
    } else {
      const out = [];
      for (const s of strokes) {
        const b = strokeBBox(s);
        if (!can(s)) { out.push(s); continue; }
        if (!pts.some((p) => p.x > b.x1 - r && p.x < b.x2 + r && p.y > b.y1 - r && p.y < b.y2 + r)) { out.push(s); continue; }
        const parts = []; let cur = []; let removed = false;
        for (let i = 0; i < s.pts.length; i += 3) {
          const x = s.pts[i], y = s.pts[i + 1];
          if (pts.some((p) => Math.hypot(p.x - x, p.y - y) < r + s.w / 2)) { removed = true; if (cur.length >= 6) parts.push(cur); cur = []; }
          else cur.push(x, y, s.pts[i + 2]);
        }
        if (cur.length >= 6) parts.push(cur);
        if (!removed) { out.push(s); continue; }
        changed = true;
        for (const pp of parts) out.push({ ...s, pts: pp });
      }
      if (changed) this.page.strokes = out;
    }
    if (changed) { a.changed = true; this.renderInk(); }
  }
  endErase(a) { if (a.changed) { this.pushHistory(a.snap); this.markDirty(); } }
  openEraserMenu(anchor) {
    const s = this.settings;
    const box = el(`<div class="pen-ed"><div class="seg">
      <button data-m="stroke" class="${s.eraserMode === 'stroke' ? 'on' : ''}">Bütün çizgiyi sil</button>
      <button data-m="precise" class="${s.eraserMode === 'precise' ? 'on' : ''}">Kısmi sil</button></div>
      <div class="seg">
        <button data-tg="all" class="${s.eraserTarget === 'all' ? 'on' : ''}">Hepsi</button>
        <button data-tg="ink" class="${s.eraserTarget === 'ink' ? 'on' : ''}">Yalnız kalem</button>
        <button data-tg="hl" class="${s.eraserTarget === 'hl' ? 'on' : ''}">Yalnız fosforlu</button></div>
      <label class="row">Boyut <input type="range" min="6" max="70" value="${s.eraserSize}"></label>
      <button class="btn danger wide" data-clear>Bu sayfadaki tüm yazıları sil</button></div>`);
    box.addEventListener('click', (e) => {
      const m = e.target.closest('[data-m]');
      if (m) { s.eraserMode = m.dataset.m; box.querySelectorAll('[data-m]').forEach((b) => b.classList.toggle('on', b === m)); LS.set('settings', s); }
      const tg = e.target.closest('[data-tg]');
      if (tg) { s.eraserTarget = tg.dataset.tg; box.querySelectorAll('[data-tg]').forEach((b) => b.classList.toggle('on', b === tg)); LS.set('settings', s); }
      if (e.target.closest('[data-clear]')) { this.pushHistory(); this.page.strokes = []; this.renderInk(); this.markDirty(); closePopover(); toast('Sayfadaki yazılar silindi (geri alabilirsin)'); }
    });
    box.querySelector('input').addEventListener('input', (e) => { s.eraserSize = +e.target.value; LS.set('settings', s); });
    popover(anchor, box);
  }

  // ---- Kement / seçim ----
  endLasso(a) {
    if (a.poly.length < 4) {
      // kısa dokunuş: kement modunda öğe seçimi
      const it = this.hitItem({ x: a.poly[0][0], y: a.poly[0][1] });
      if (it) this.sel = this.makeSel(new Set(), new Set([it]));
      return;
    }
    const poly = a.poly;
    const strokes = new Set();
    for (const s of this.page.strokes) {
      let inside = 0, tot = 0;
      for (let i = 0; i < s.pts.length; i += 6) { tot++; if (pointInPoly(s.pts[i], s.pts[i + 1], poly)) inside++; }
      if (tot && inside / tot >= 0.5) strokes.add(s);
    }
    const items = new Set(this.page.items.filter((it) => !it.locked && pointInPoly(it.x + it.w / 2, it.y + it.h / 2, poly)));
    this.sel = strokes.size || items.size ? this.makeSel(strokes, items) : null;
  }
  makeSel(strokes, items) { const s = { strokes, items }; s.box = this.selBox(s); return s; }
  selBox(s) {
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    for (const st of s.strokes) { const b = strokeBBox(st); x1 = Math.min(x1, b.x1); y1 = Math.min(y1, b.y1); x2 = Math.max(x2, b.x2); y2 = Math.max(y2, b.y2); }
    for (const it of s.items) for (const [x, y] of itemCorners(it)) { x1 = Math.min(x1, x); y1 = Math.min(y1, y); x2 = Math.max(x2, x); y2 = Math.max(y2, y); }
    return { x1: x1 - 6, y1: y1 - 6, x2: x2 + 6, y2: y2 + 6 };
  }
  drawSelection(ctx) {
    const b = this.sel.box, s = this.cam.s;
    ctx.lineWidth = 1.6 / s; ctx.strokeStyle = '#7b61ff'; ctx.setLineDash([7 / s, 5 / s]);
    ctx.strokeRect(b.x1, b.y1, b.x2 - b.x1, b.y2 - b.y1); ctx.setLineDash([]);
    const hr = 14 / s;
    ctx.fillStyle = '#fff'; ctx.lineWidth = 2 / s;
    for (const [x, y] of [[b.x1, b.y1], [b.x2, b.y1], [b.x1, b.y2], [b.x2, b.y2]]) { ctx.beginPath(); ctx.arc(x, y, hr, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    const cx = (b.x1 + b.x2) / 2, ry = b.y1 - 50 / s;
    ctx.beginPath(); ctx.moveTo(cx, b.y1); ctx.lineTo(cx, ry); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, ry, hr, 0, Math.PI * 2); ctx.fillStyle = '#7b61ff'; ctx.fill();
  }
  hitSelection(w) {
    if (this.sel.locked) return null;
    const b = this.sel.box, r = 34 / this.cam.s;
    const corners = { nw: [b.x1, b.y1], ne: [b.x2, b.y1], sw: [b.x1, b.y2], se: [b.x2, b.y2] };
    for (const [k, [x, y]] of Object.entries(corners)) if (Math.hypot(w.x - x, w.y - y) < r) return k;
    if (Math.hypot(w.x - (b.x1 + b.x2) / 2, w.y - (b.y1 - 50 / this.cam.s)) < r) return 'rot';
    if (w.x > b.x1 && w.x < b.x2 && w.y > b.y1 && w.y < b.y2) return 'move';
    return null;
  }
  hitItem(w, wantLocked = false) {
    const list = [...this.page.items.filter((x) => x.type !== 'mask'), ...this.page.items.filter((x) => x.type === 'mask')];
    for (let i = list.length - 1; i >= 0; i--) {
      const it = list[i];
      if (!!it.locked !== wantLocked) continue;
      const cx = it.x + it.w / 2, cy = it.y + it.h / 2, a = (-(it.rot || 0) * Math.PI) / 180;
      const dx = w.x - cx, dy = w.y - cy;
      const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
      if (Math.abs(lx) <= it.w / 2 && Math.abs(ly) <= it.h / 2) return it;
    }
    return null;
  }
  startTransform(mode, w, e) {
    const s = this.sel;
    if (s.locked) return;
    this.action = {
      type: 'transform', mode, pointerId: e.pointerId, start: w, snap: this.snapshot(), moved: false,
      box: { ...s.box },
      orig: { strokes: [...s.strokes].map((st) => [st, st.pts.slice(), st.w]), items: [...s.items].map((it) => [it, { ...it }]) },
    };
    this.selMenu.classList.remove('show');
  }
  moveTransform(w) {
    const a = this.action, b = a.box;
    const cx = (b.x1 + b.x2) / 2, cy = (b.y1 + b.y2) / 2;
    let fn, f = 1, ang = 0;
    if (a.mode === 'move') {
      const dx = w.x - a.start.x, dy = w.y - a.start.y;
      fn = (x, y) => [x + dx, y + dy];
    } else if (a.mode === 'rot') {
      ang = Math.atan2(w.y - cy, w.x - cx) - Math.atan2(a.start.y - cy, a.start.x - cx);
      const c = Math.cos(ang), s = Math.sin(ang);
      fn = (x, y) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
    } else {
      const anchor = { nw: [b.x2, b.y2], ne: [b.x1, b.y2], sw: [b.x2, b.y1], se: [b.x1, b.y1] }[a.mode];
      const d0 = Math.hypot(a.start.x - anchor[0], a.start.y - anchor[1]);
      f = Math.max(0.1, Math.hypot(w.x - anchor[0], w.y - anchor[1]) / (d0 || 1));
      fn = (x, y) => [anchor[0] + (x - anchor[0]) * f, anchor[1] + (y - anchor[1]) * f];
    }
    if (Math.hypot(w.x - a.start.x, w.y - a.start.y) > 2) a.moved = true;
    for (const [st, pts, sw] of a.orig.strokes) {
      for (let i = 0; i < pts.length; i += 3) { const [x, y] = fn(pts[i], pts[i + 1]); st.pts[i] = x; st.pts[i + 1] = y; }
      st.w = sw * f; clearStrokeCaches(st);
    }
    for (const [it, o] of a.orig.items) {
      const [ncx, ncy] = fn(o.x + o.w / 2, o.y + o.h / 2);
      it.w = o.w * f; it.h = o.h * f; it.x = ncx - it.w / 2; it.y = ncy - it.h / 2;
      it.rot = (o.rot || 0) + (ang * 180) / Math.PI;
      if (it.size && f !== 1) it.size = o.size * f;
    }
    this.sel.box = this.selBox(this.sel);
    this.renderInk(); if (a.orig.items.length) this.renderItems(); this.renderLive();
  }
  endTransform(a) {
    if (!a.moved && a.tapEdit) return this.editText(a.tapEdit);
    if (a.moved) {
      this.pushHistory(a.snap);
      for (const [st] of a.orig.strokes) for (let i = 0; i < st.pts.length; i++) if (i % 3 !== 2) st.pts[i] = Math.round(st.pts[i] * 10) / 10;
      this.markDirty();
    }
  }
  positionSelMenu() {
    const m = this.selMenu;
    if (!this.sel || this.action) { m.classList.remove('show'); return; }
    const hasStrokes = this.sel.strokes.size > 0;
    const textItem = [...this.sel.items].find((it) => itemTextStyle(it));
    const plainText = [...this.sel.items].some((it) => it.type === 'text');
    const bgItem = [...this.sel.items].some((it) => ['sticky', 'label', 'tape'].includes(it.type));
    const fillable = [...this.sel.strokes].some((st) => CLOSED_SHAPES.has(st.shape));
    const key = (this.sel.locked ? 'L' : '') + (hasStrokes ? 's' : '') + (this.sel.items.size ? 'i' : '') + (textItem ? 't' : '') + (plainText ? 'p' : '') + (bgItem ? 'b' : '') + (fillable ? 'f' : '');
    if (m.dataset.key !== key) {
      m.dataset.key = key;
      m.innerHTML = this.sel.locked ? `<button data-s="unlock">${icon('unlock', 18)}<span>Kilidi aç</span></button>` : [
        `<button data-s="del">${icon('trash', 18)}<span>Sil</span></button>`,
        fillable ? `<button data-s="fill">${icon('fill', 18)}<span>Doldur</span></button>` : '',
        this.sel.items.size && !hasStrokes ? `<button data-s="lock">${icon('lock', 18)}<span>Kilitle</span></button>` : '',
        `<button data-s="dup">${icon('copy', 18)}<span>Çoğalt</span></button>`,
        `<button data-s="copy">${icon('paste', 18)}<span>Kopyala</span></button>`,
        hasStrokes ? `<button data-s="color">${icon('palette', 18)}<span>Renk</span></button>` : '',
        hasStrokes ? `<button data-s="beauty">${icon('wand', 18)}<span>Güzelleştir</span></button>` : '',
        hasStrokes ? `<button data-s="smooth">${icon('smooth', 18)}<span>Yumuşat</span></button>` : '',
        textItem ? `<button data-s="edit">${icon('text', 18)}<span>Yaz</span></button>` : '',
        textItem ? `<button data-s="tsmall"><b class="aa">A−</b><span>Küçült</span></button>` : '',
        textItem ? `<button data-s="tbig"><b class="aa">A+</b><span>Büyüt</span></button>` : '',
        plainText ? `<button data-s="tcolor">${icon('palette', 18)}<span>Yazı rengi</span></button>` : '',
        bgItem ? `<button data-s="bg">${icon('palette', 18)}<span>Zemin</span></button>` : '',
        this.sel.items.size ? `<button data-s="front">${icon('front', 18)}<span>Öne</span></button>` : '',
        this.sel.items.size ? `<button data-s="backw">${icon('back2', 18)}<span>Arkaya</span></button>` : '',
      ].join('');
      m.onpointerdown = (e) => {
        const b = e.target.closest('[data-s]'); if (!b) return;
        e.preventDefault(); e.stopPropagation();
        this.commitTextEdit();
        this.selAction(b.dataset.s, b);
      };
    }
    const b = this.sel.box; const p1 = this.toScreen(b.x1, b.y1), p2 = this.toScreen(b.x2, b.y2);
    m.classList.add('show');
    const mw = m.offsetWidth, mh = m.offsetHeight;
    let left = Math.max(8, Math.min(this.vw - mw - 8, (p1.x + p2.x) / 2 - mw / 2));
    let top = p1.y - mh - 72; if (top < 8) top = Math.min(this.vh - mh - 8, p2.y + 16);
    m.style.left = left + 'px'; m.style.top = top + 'px';
  }
  selAction(k, btn) {
    const s = this.sel; if (!s) return;
    if (k === 'del') return this.deleteSelection();
    if (k === 'lock' || k === 'unlock') {
      this.pushHistory(); s.items.forEach((it) => { it.locked = k === 'lock'; });
      this.sel = null; this.renderItems(); this.renderLive(); this.markDirty();
      return toast(k === 'lock' ? 'Kilitlendi: artık yanlışlıkla kaymaz. Açmak için El aracıyla dokun.' : 'Kilit açıldı');
    }
    if (k === 'fill') {
      this.pushHistory(); const any = [...s.strokes].some((st) => st.fill);
      s.strokes.forEach((st) => { if (CLOSED_SHAPES.has(st.shape)) st.fill = any ? undefined : st.c; });
      this.renderInk(); this.markDirty(); return;
    }
    if (k === 'copy') { this.clipboard = JSON.stringify({ s: [...s.strokes], i: [...s.items] }); return toast('Kopyalandı. Başka sayfada ⋯ menüsünden yapıştır.'); }
    if (k === 'dup') return this.pasteData(JSON.stringify({ s: [...s.strokes], i: [...s.items] }), 30);
    if (k === 'color') {
      const box = el(`<div class="swatches">${INK_COLORS.map((c) => `<button class="sw" data-c="${c}" style="background:${c}"></button>`).join('')}</div>`);
      box.onclick = (e) => { const c = e.target.closest('[data-c]'); if (!c) return; this.pushHistory(); s.strokes.forEach((st) => { if (st.t !== 'hl') st.c = c.dataset.c; }); this.renderInk(); this.markDirty(); closePopover(); };
      return popover(btn, box);
    }
    if (k === 'beauty') {
      this.pushHistory(); beautify([...s.strokes], { snapLines: this.settings.snapLines, pageTemplate: this.page.template });
      s.box = this.selBox(s); this.renderInk(); this.renderLive(); this.markDirty(); return toast('Yazı düzleştirildi ve hizalandı ✨');
    }
    if (k === 'smooth') { this.pushHistory(); smooth([...s.strokes], 2); this.renderInk(); this.markDirty(); return; }
    if (k === 'edit') { const it = [...s.items].find((i) => itemTextStyle(i)); return this.editText(it); }
    if (k === 'tsmall' || k === 'tbig') {
      this.pushHistory();
      s.items.forEach((it) => {
        const ts = itemTextStyle(it); if (!ts) return;
        const f = k === 'tbig' ? 1.15 : 1 / 1.15;
        it.size = Math.max(12, Math.min(140, ts.size * f));
        if (it.type === 'text') { it.h *= f; it.w *= f; }
        if (it.type === 'text') { this.textSize = it.size; }
      });
      s.box = this.selBox(s); this.renderItems(); this.renderLive(); this.markDirty(); return;
    }
    if (k === 'tcolor' || k === 'bg') {
      const list = k === 'tcolor' ? INK_COLORS : [...new Set([...STICKY_COLORS, ...LABEL_COLORS, ...TAPE_COLORS])];
      const box = el(`<div class="swatches">${list.map((c) => `<button class="sw" data-c="${c}" style="background:${c}"></button>`).join('')}</div>`);
      box.onclick = (e) => {
        const c = e.target.closest('[data-c]'); if (!c) return;
        this.pushHistory();
        s.items.forEach((it) => { if (k === 'tcolor' && it.type === 'text') { it.color = c.dataset.c; this.textColor = c.dataset.c; } if (k === 'bg' && ['sticky', 'label', 'tape'].includes(it.type)) it.color = c.dataset.c; });
        this.renderItems(); this.markDirty(); closePopover();
      };
      return popover(btn, box);
    }
    if (k === 'front' || k === 'backw') {
      this.pushHistory();
      const rest = this.page.items.filter((it) => !s.items.has(it)); const mine = this.page.items.filter((it) => s.items.has(it));
      this.page.items = k === 'front' ? [...rest, ...mine] : [...mine, ...rest];
      this.renderItems(); this.markDirty();
    }
  }
  deleteSelection() {
    const s = this.sel; this.pushHistory();
    this.page.strokes = this.page.strokes.filter((st) => !s.strokes.has(st));
    this.page.items = this.page.items.filter((it) => !s.items.has(it));
    this.sel = null; this.renderItems(); this.render(); this.markDirty();
  }
  pasteData(json, offset = 0) {
    const o = JSON.parse(json);
    this.pushHistory();
    const strokes = o.s.map((st) => ({ ...st, pts: st.pts.map((v, i) => (i % 3 === 2 ? v : v + offset)) }));
    const items = o.i.map((it) => ({ ...it, id: uid(), x: it.x + offset, y: it.y + offset }));
    this.page.strokes.push(...strokes); this.page.items.push(...items);
    if (this.tool !== 'lasso' && this.tool !== 'select') this.setTool('lasso');
    this.sel = this.makeSel(new Set(strokes), new Set(items));
    this.renderItems(); this.render(); this.markDirty();
  }

  // ---- Parmak hareketleri ----
  stopInertia() { if (this._inertia) { cancelAnimationFrame(this._inertia); this._inertia = null; } }
  startInertia(vx, vy) {
    this.stopInertia();
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(40, now - last); last = now;
      vx *= Math.pow(0.94, dt / 16); vy *= Math.pow(0.94, dt / 16);
      if (Math.hypot(vx, vy) < 0.02) { this._inertia = null; this.syncActiveToView(); return; }
      const before = this.cam.y;
      this.cam.x += vx * dt; this.cam.y += vy * dt; this.clampCam();
      if (Math.abs(this.cam.y - before) < 0.01 && Math.abs(vx) < 0.05) { this._inertia = null; this.syncActiveToView(); this.render(); return; }
      this.render();
      this._inertia = requestAnimationFrame(step);
    };
    this._inertia = requestAnimationFrame(step);
  }
  startGesture() {
    this.stopInertia();
    const touches = [...this.pointers.values()].filter((p) => p.type === 'touch');
    const cen = centroid(touches);
    const g = this.action?.type === 'gesture' ? this.action : { type: 'gesture', t0: performance.now(), maxCount: 0, moved: 0, start: cen };
    g.maxCount = Math.max(g.maxCount, touches.length);
    g.cam0 = { ...this.cam }; g.c0 = cen; g.d0 = spread(touches); g.count = touches.length;
    this.action = g;
  }
  moveGesture() {
    const g = this.action;
    const touches = [...this.pointers.values()].filter((p) => p.type === 'touch');
    if (touches.length !== g.count) return this.startGesture();
    const cen = centroid(touches);
    g.moved = Math.max(g.moved, Math.hypot(cen.x - g.start.x, cen.y - g.start.y));
    const now = performance.now();
    if (g.lastC) { const dt = Math.max(1, now - g.lastT); g.vx = (cen.x - g.lastC.x) / dt; g.vy = (cen.y - g.lastC.y) / dt; }
    g.lastC = cen; g.lastT = now;
    const r = this.vp.getBoundingClientRect();
    let s = g.cam0.s;
    if (touches.length >= 2 && g.d0 > 0) s = g.cam0.s * (spread(touches) / g.d0);
    const minS = Math.min(this.fitScale(), this.fitWidthScale()) * 0.9, maxS = this.fitWidthScale() * 6;
    s = Math.max(minS, Math.min(maxS, s));
    const wx = (g.c0.x - r.left - g.cam0.x) / g.cam0.s, wy = (g.c0.y - r.top - g.cam0.y) / g.cam0.s;
    this.cam = { s, x: cen.x - r.left - wx * s, y: cen.y - r.top - wy * s };
    this.clampCam();
    this.requestRender();
  }
  endGesture(pt, cancelled) {
    const g = this.action;
    const remaining = [...this.pointers.values()].filter((p) => p.type === 'touch');
    if (remaining.length) { this.startGesture(); return; }
    this.action = null;
    if (cancelled) return;
    const dt = performance.now() - g.t0;
    // Tek parmakla hızlı kaydırma: ataletle devam et
    if (g.maxCount === 1 && g.moved > 12 && g.lastT && performance.now() - g.lastT < 80 && Math.hypot(g.vx || 0, g.vy || 0) > 0.25) {
      if (!this.scrollMode && Math.abs(g.vx) > Math.abs(g.vy)) { /* tek sayfa modunda yatay kaydırma sayfa değiştirir */ }
      else { const k = Math.min(1, 2.5 / Math.hypot(g.vx, g.vy)); this.startInertia(g.vx * k, g.vy * k); return; }
    }
    this.syncActiveToView();
    if (performance.now() - (this.lastPenUp || 0) < 900) return; // avuç içi: kalemden hemen sonra dokunuş sayılmaz
    if (g.moved < 12 && dt < 350) {
      if (g.maxCount === 2) return this.undo();
      if (g.maxCount === 3) return this.redo();
      if (g.maxCount === 1 && pt) return this.onTap(pt);
    }
    // Hızlı yatay kaydırma: sayfa değiştir (sayfa ekrana sığmışken)
    if (!this.scrollMode && g.maxCount === 1 && pt && dt < 450) {
      const dx = pt.x - pt.sx, dy = pt.y - pt.sy;
      const fits = this.page.w * this.cam.s <= this.vw + 2;
      if (fits && Math.abs(dx) > 90 && Math.abs(dy) < 70) this.goTo(this.idx + (dx < 0 ? 1 : -1));
    }
  }
  onTap(pt) {
    if (this.scrollMode) this.activate(this.pageAtDoc(this.docPoint({ clientX: pt.x, clientY: pt.y }).y));
    const w = this.toWorld({ clientX: pt.x, clientY: pt.y });
    const mk = this.tool !== 'select' && this.hitMask(w);
    if (mk) return this.toggleMask(mk);
    // Ajanda bağlantısı
    const link = plannerLinks(this.page, this.nb).find((l) => w.x >= l.x && w.x <= l.x + l.w && w.y >= l.y && w.y <= l.y + l.h);
    if (link) return this.navigateTarget(link.target);
    if (this.tool === 'text') return this.textTap(w);
    const it = this.hitItem(w);
    if (it && (this.tool === 'select' || this.tool === 'lasso')) {
      const only = this.sel && this.sel.items.size === 1 && !this.sel.strokes.size && this.sel.items.has(it);
      if (only && itemTextStyle(it)) return this.editText(it);
      this.sel = this.makeSel(new Set(), new Set([it])); this.renderLive();
    }
    else if (this.sel) { this.sel = null; this.renderLive(); }
  }
  onWheel(e) {
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) {
      const r = this.vp.getBoundingClientRect(); const f = Math.exp(-e.deltaY * 0.01);
      const wx = (e.clientX - r.left - this.cam.x) / this.cam.s, wy = (e.clientY - r.top - this.cam.y) / this.cam.s;
      this.cam.s *= f; this.clampCam();
      this.cam.x = e.clientX - r.left - wx * this.cam.s; this.cam.y = e.clientY - r.top - wy * this.cam.s;
    } else { this.cam.x -= e.deltaX; this.cam.y -= e.deltaY; }
    this.clampCam(); this.requestRender();
    clearTimeout(this._wheelT); this._wheelT = setTimeout(() => this.syncActiveToView(), 150);
  }

  // ---------- Ajanda bağlantıları ----------
  async navigateTarget(t) {
    const resolve = buildTargetResolver(this.pages, this.nb);
    const exact = () => this.pages.findIndex((p) =>
      (t.kind === 'day' && p.template === 'p-day' && p.meta.date === t.date) ||
      (t.kind === 'week' && p.template === 'p-week' && p.meta.week === t.week));
    if (t.kind === 'day' || t.kind === 'week') {
      let i = exact();
      if (i < 0) {
        if (this.nb.kind !== 'planner') return;
        const yr = t.kind === 'day' ? parseIso(t.date).getFullYear() : (t.year || this.nb.year);
        void yr;
        const pg = t.kind === 'day' ? newPageFor(this.nb, 'p-day', { meta: { year: this.nb.year, date: t.date, style: this.nb.dayStyle || 'planner' } }) : newPageFor(this.nb, 'p-week', { meta: { year: this.nb.year, week: t.week } });
        i = await this.insertSorted(pg);
        toast(t.kind === 'day' ? 'Günlük sayfa oluşturuldu' : 'Haftalık sayfa oluşturuldu');
      }
      return this.goTo(i);
    }
    const i = resolve(t);
    if (i != null) this.goTo(i);
  }
  async insertSorted(pg) {
    const key = plannerSortKey(pg);
    let pos = 0;
    this.pages.forEach((p, i) => { const k = plannerSortKey(p); if (k && k <= key) pos = i + 1; });
    this.pages.splice(pos, 0, pg);
    await db.putPage({ ...pg, nbId: this.nb.id }); await this.saveStructure();
    this.thumbsDirty = true;
    return pos;
  }

  // ---------- Sayfa ekleme / sayfa menüsü ----------
  addPageDialog() {
    const planner = this.nb.kind === 'planner';
    const cur = this.page.meta || {};
    const defDate = cur.date || (cur.week) || (cur.month != null ? iso(new Date(this.nb.year, cur.month, 1)) : '') || iso(new Date(Math.max(new Date(this.nb.year || 2027, 0, 1), Math.min(new Date(), new Date(this.nb.year || 2027, 11, 31)))));
    const body = el(`<div class="addpage">
      <p class="muted">Sayfa türünü seç. Yeni sayfa ${planner ? 'tarih sırasına ya da bu sayfadan sonraya' : 'bu sayfadan sonraya'} eklenir.</p>
      ${planner ? `<h3>Ajanda sayfası</h3>
      <div class="planner-add">
        <label>Tarih <input type="date" value="${defDate}" min="${this.nb.year}-01-01" max="${this.nb.year}-12-31"></label>
        <div class="lbl2">Günlük sayfa ekle <small class="muted">— türe dokununca seçtiğin tarihe eklenir</small></div>
        <div class="tpl-grid day-grid">${DAY_STYLES.map((d) => `<button class="tpl" data-day="${d.id}"><canvas width="90" height="127"></canvas><span>${d.name}</span></button>`).join('')}</div>
        <div class="btns"><button class="btn" data-p="p-week">Haftalık sayfa</button><button class="btn" data-p="p-month">Aylık sayfa</button><button class="btn" data-p="p-notes">Not sayfası</button></div>
      </div>` : ''}
      <h3>Sayfa şablonları</h3>
      ${templateGridHtml()}
      <label class="chk"><input type="checkbox" class="atend"> Sona ekle</label></div>`);
    drawTemplateThumbs(body, this.nb);
    body.querySelectorAll('[data-day] canvas').forEach((c, i) => {
      const ctx = c.getContext('2d'); ctx.scale(0.09, 0.09);
      drawPageBackground(ctx, { template: 'p-day', w: 1000, h: 1414, meta: { year: this.nb.year, date: defDate.length === 10 ? defDate : iso(new Date()), style: DAY_STYLES[i].id } }, this.nb);
    });
    body.querySelector(`[data-day="${this.nb.dayStyle || 'planner'}"]`)?.classList.add('on');
    const done = dialog({ title: 'Sayfa ekle', body, buttons: [{ label: 'Vazgeç', value: null }] });
    body.addEventListener('click', async (e) => {
      const tb = e.target.closest('[data-tpl]'); const pb = e.target.closest('[data-p]'); const db2 = e.target.closest('[data-day]');
      if (db2) {
        document.querySelector('.modal-wrap')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
        const date = body.querySelector('input[type=date]').value || defDate;
        this.nb.dayStyle = db2.dataset.day; // takvimde güne dokununca da bu tür gelir
        const pg = newPageFor(this.nb, 'p-day', { meta: { year: this.nb.year, date, style: db2.dataset.day } });
        const i = await this.insertSorted(pg);
        toast('Günlük sayfa eklendi');
        return this.goTo(i);
      }
      if (!tb && !pb) return;
      const atEnd = body.querySelector('.atend').checked;
      document.querySelector('.modal-wrap')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      if (tb) {
        if (!planner) { this.nb.defaultTemplate = tb.dataset.tpl; }
        await this.insertPage(newPageFor(this.nb, tb.dataset.tpl), atEnd);
      } else {
        const d = parseIso(body.querySelector('input[type=date]').value || defDate);
        const y = this.nb.year;
        if (pb.dataset.p === 'p-day') return this.navigateTarget({ kind: 'day', date: iso(d) });
        if (pb.dataset.p === 'p-week') return this.navigateTarget({ kind: 'week', week: iso(weekStartOf(d, this.nb.weekStart ?? 1)), year: y });
        if (pb.dataset.p === 'p-month') {
          const pg = newPageFor(this.nb, 'p-month', { meta: { year: y, month: d.getMonth() } });
          return this.goTo(await this.insertSorted(pg));
        }
        await this.insertPage(newPageFor(this.nb, 'p-notes', { meta: { year: y } }), atEnd);
      }
    });
    return done;
  }
  async insertPage(pg, atEnd = false) {
    const pos = atEnd ? this.pages.length : this.idx + 1;
    this.pages.splice(pos, 0, pg);
    await db.putPage({ ...pg, nbId: this.nb.id }); await this.saveStructure();
    this.thumbsDirty = true;
    await this.goTo(pos);
  }

  openMenu(anchor) {
    const s = this.settings;
    const box = el(`<div class="menu">
      <button data-m="pdf">${icon('pdf', 18)} PDF olarak indir</button>
      ${this.clipboard ? `<button data-m="paste">${icon('paste', 18)} Yapıştır</button>` : ''}
      <div class="set"><b>Sayfa görünümü</b>
        <div class="seg small">${[['scroll', 'Alt alta kaydır'], ['single', 'Tek sayfa']].map(([k, v]) => `<button data-view="${k}" class="${(s.view || 'scroll') === k ? 'on' : ''}">${v}</button>`).join('')}</div></div>
      <button data-m="fitw">${icon('fit', 18)} Genişliğe sığdır</button>
      <button data-m="fitp">${icon('fit', 18)} Sayfayı tam göster</button>
      <hr>
      <button data-m="dup">${icon('copy', 18)} Sayfayı çoğalt</button>
      <button data-m="tpl">${icon('pages', 18)} Sayfa türünü değiştir</button>
      <button data-m="up">↑ Sayfayı öne taşı</button>
      <button data-m="down">↓ Sayfayı arkaya taşı</button>
      <button data-m="delpage" class="danger">${icon('trash', 18)} Sayfayı sil</button>
      <hr>
      <div class="set"><b>Parmakla yazma</b>
        <div class="seg small">${[['auto', 'Otomatik'], ['on', 'Açık'], ['off', 'Kapalı']].map(([k, v]) => `<button data-f="${k}" class="${s.finger === k ? 'on' : ''}">${v}</button>`).join('')}</div>
        <small class="muted">Otomatik: Apple Pencil kullanınca parmak yalnızca kaydırır ve yakınlaştırır.</small></div>
      <label class="set row">Yazı yumuşatma <input type="range" min="0" max="1" step="0.05" value="${s.smoothing}" data-r="smoothing"></label>
      <label class="set chk"><input type="checkbox" data-c="scribble" ${s.scribble ? 'checked' : ''}> Karalayarak silme</label>
      <label class="set chk"><input type="checkbox" data-c="holdLine" ${s.holdLine ? 'checked' : ''}> Basılı tut → düz çizgi ve şekil</label>
      <label class="set chk"><input type="checkbox" data-c="snapLines" ${s.snapLines ? 'checked' : ''}> Güzelleştirince çizgiye oturt</label>
      <label class="set chk"><input type="checkbox" data-c="circleLasso" ${s.circleLasso ? 'checked' : ''}> Yazının etrafına daire çizip bekle → seç</label>
      <button data-m="tour">✨ Hareket turunu göster</button>
      <button data-m="resethints">💡 İpuçlarını yeniden göster</button>
      <button data-m="help">❓ Bütün ipuçları</button></div>`);
    box.addEventListener('click', async (e) => {
      const vb = e.target.closest('[data-view]');
      if (vb) { s.view = vb.dataset.view; LS.set('settings', s); box.querySelectorAll('[data-view]').forEach((b) => b.classList.toggle('on', b === vb)); this.goTo(this.idx); return; }
      const f = e.target.closest('[data-f]');
      if (f) { s.finger = f.dataset.f; box.querySelectorAll('[data-f]').forEach((b) => b.classList.toggle('on', b === f)); LS.set('settings', s); return; }
      const m = e.target.closest('[data-m]')?.dataset.m; if (!m) return;
      closePopover();
      if (m === 'pdf') this.exportCurrent();
      if (m === 'paste') this.pasteData(this.clipboard, 0);
      if (m === 'fitw') { this.fitWidth(); this.clampCam(); this.render(); }
      if (m === 'fitp') { this.fitPage(); this.render(); }
      if (m === 'dup') { const c = JSON.parse(JSON.stringify(this.page)); c.id = uid(); delete c._v; await this.insertPage(c); }
      if (m === 'tpl') this.changeTemplate();
      if (m === 'up' || m === 'down') this.movePage(m === 'up' ? -1 : 1);
      if (m === 'delpage') this.deletePage();
      if (m === 'help') this.app.showHelp();
      if (m === 'tour') this.showTour(true);
      if (m === 'resethints') { LS.set('hints', {}); toast('Araçları seçtikçe ipuçları yeniden görünecek'); }
    });
    box.addEventListener('change', (e) => {
      const c = e.target.dataset.c; if (c) { s[c] = e.target.checked; LS.set('settings', s); }
    });
    box.addEventListener('input', (e) => {
      if (e.target.dataset.r === 'smoothing') { s.smoothing = +e.target.value; setUserSmoothing(s.smoothing); LS.set('settings', s); this.renderInk(); }
    });
    popover(anchor, box, { className: 'menu-pop' });
  }
  async changeTemplate() {
    const body = el(`<div class="addpage">${templateGridHtml()}</div>`);
    drawTemplateThumbs(body, this.nb);
    const p = dialog({ title: 'Sayfa türünü değiştir', body, buttons: [{ label: 'Vazgeç', value: null }] });
    body.onclick = (e) => {
      const b = e.target.closest('[data-tpl]'); if (!b) return;
      this.page.template = b.dataset.tpl; delete this.page.meta;
      this.markDirty(); this.flushSave(); this.render(); this.goTo(this.idx);
      document.querySelector('.modal-wrap')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    };
    return p;
  }
  async movePage(dir) {
    const j = this.idx + dir; if (j < 0 || j >= this.pages.length) return;
    const [p] = this.pages.splice(this.idx, 1); this.pages.splice(j, 0, p);
    await this.saveStructure(); this.thumbsDirty = true; this.goTo(j);
  }
  async deletePage() {
    if (this.pages.length <= 1) return toast('Defterde en az bir sayfa kalmalı');
    const ok = await dialog({ title: 'Sayfa silinsin mi?', body: '<p>Bu sayfa ve üzerindeki yazılar silinecek. Bu işlem geri alınamaz.</p>', buttons: [{ label: 'Vazgeç', value: false }, { label: 'Sil', value: true, danger: true }] });
    if (!ok) return;
    const [p] = this.pages.splice(this.idx, 1);
    await db.deletePage(p.id); await this.saveStructure(); this.thumbsDirty = true;
    this.goTo(Math.min(this.idx, this.pages.length - 1));
  }

  // ---------- Öğe ekleme ----------
  openAddMenu(anchor) {
    const box = el(`<div class="add-grid">
      <button data-add="stickers">${icon('sticker', 28)}<span>Sticker</span></button>
      <button data-add="sticky">${icon('note', 28)}<span>Yapışkan not</span></button>
      <button data-add="label">${icon('tag', 28)}<span>Etiket</span></button>
      <button data-add="tape">${icon('tape', 28)}<span>Süs bandı</span></button>
      <button data-add="text">${icon('text', 28)}<span>Yazı kutusu</span></button>
      <button data-add="image">${icon('image', 28)}<span>Resim</span></button></div>`);
    box.onclick = (e) => {
      const b = e.target.closest('[data-add]'); if (!b) return;
      const k = b.dataset.add; closePopover();
      if (k === 'stickers') this.openStickers(anchor);
      if (k === 'sticky') this.openSticky(anchor);
      if (k === 'label') this.openLabels(anchor);
      if (k === 'tape') this.openTape(anchor);
      if (k === 'text') { this.setTool('text'); this.toolHint('text'); }
      if (k === 'image') this.root.querySelector('.img-input').click();
    };
    popover(anchor, box);
  }
  // ---- İpuçları: her biri yalnızca bir kez görünür ----
  hint(key, html) {
    const seen = LS.get('hints', {});
    if (seen[key]) return;
    seen[key] = true; LS.set('hints', seen);
    this.root.querySelector('.hint')?.remove();
    const h = el(`<div class="hint"><div class="hint-txt">${html}</div><button>Anladım</button></div>`);
    h.querySelector('button').onclick = () => h.remove();
    this.root.appendChild(h);
    clearTimeout(this._hintT); this._hintT = setTimeout(() => h.remove(), 12000);
  }
  toolHint(t) {
    const H = {
      draw: 'Kalem ayarları için <b>seçili kaleme tekrar dokun</b> (altındaki ⋯). Çizimin sonunda kalemi <b>yarım saniye beklet</b>: düz çizgi ya da düzgün şekil olur.',
      eraser: 'Silgi ayarları köşedeki <b>▾</b> işaretinde: bütün çizgi / kısmi, yalnız kalem / yalnız fosforlu. Kalemdeyken yazının üstüne <b>karalayarak</b> da silebilirsin.',
      lasso: 'Yazıyı çevrele, seçilir. Kalemdeyken de yazının etrafına <b>daire çizip beklersen</b> seçilir.',
      select: 'El aracıyla sticker ve notları taşı, köşeden büyüt, üstteki mor noktadan döndür. Kalemle boş bir yere yazınca kendiliğinden kaleme geçer.',
      shape: 'Şekli köşedeki <b>▾</b> işaretinden seç, sonra sayfada <b>sürükleyerek</b> çiz. İçini doldurma seçeneği de orada.',
      mask: 'Yazının üstüne <b>sürükle</b>: bant yazıyı kapatır. Banda <b>dokununca</b> açılır, tekrar dokununca kapanır. Renk için <b>▾</b>.',
      text: 'Sayfada yazmak istediğin yere <b>dokun</b>, klavye açılır. Yazıyı seçince rengini ve boyutunu değiştirebilirsin.',
    };
    if (H[t]) this.hint('tool-' + t, H[t]);
  }
  showTour(force = false) {
    if (!force && LS.get('tourDone', false)) return;
    LS.set('tourDone', true);
    const rows = [
      ['✍️', 'Apple Pencil ile yaz', 'Parmakla <b>kaydır</b>, iki parmakla <b>yakınlaştır</b>. Sayfalar alt alta akar.'],
      ['↩️', 'İki parmakla dokun', '<b>Geri al</b>. Üç parmakla dokun: yinele.'],
      ['📏', 'Çizimin sonunda bekle', 'Kalemi yarım saniye beklet: <b>düz çizgi</b> ya da düzgün <b>şekil</b> (daire, kalp, yıldız…).'],
      ['⭕', 'Etrafına daire çiz, bekle', 'İçindeki yazı <b>seçilir</b>; taşı, renk değiştir, güzelleştir.'],
      ['〰️', 'Üstüne karala', 'Yazının üstüne zikzak çizersen <b>silinir</b>.'],
      ['▾', 'Köşedeki küçük ok', 'Silgi, şekil ve bantın <b>ayarları</b> orada. Kalem ayarı için seçili kaleme tekrar dokun.'],
    ];
    dialog({ title: 'Fairy Notebook\'a hoş geldin ✨', body: `<div class="tour">${rows.map(([e, t, d]) => `<div class="tour-row"><span class="tour-ic">${e}</span><div><b>${t}</b><p>${d}</p></div></div>`).join('')}</div>`,
      buttons: [{ label: 'Başlayalım', value: true, primary: true }] });
  }
  hitMask(w) {
    for (let i = this.page.items.length - 1; i >= 0; i--) {
      const it = this.page.items[i];
      if (it.type === 'mask' && w.x >= it.x && w.x <= it.x + it.w && w.y >= it.y && w.y <= it.y + it.h) return it;
    }
    return null;
  }
  toggleMask(m) { m.covered = m.covered === false; this.renderItems(); this.markDirty(); }
  setAllMasks(covered) { this.page.items.forEach((it) => { if (it.type === 'mask') it.covered = covered; }); this.renderItems(); this.markDirty(); }
  circleSelect(flat) {
    const poly = []; for (let i = 0; i < flat.length; i += 3) poly.push([flat[i], flat[i + 1]]);
    if (poly.length < 10) return null;
    const a = poly[0], z = poly[poly.length - 1];
    let x1 = Infinity, x2 = -Infinity, y1 = Infinity, y2 = -Infinity;
    for (const [x, y] of poly) { x1 = Math.min(x1, x); x2 = Math.max(x2, x); y1 = Math.min(y1, y); y2 = Math.max(y2, y); }
    if (Math.hypot(a[0] - z[0], a[1] - z[1]) > Math.max(x2 - x1, y2 - y1) * 0.35) return null;
    const strokes = new Set();
    for (const st of this.page.strokes) {
      let inside = 0, tot = 0;
      for (let i = 0; i < st.pts.length; i += 6) { tot++; if (pointInPoly(st.pts[i], st.pts[i + 1], poly)) inside++; }
      if (tot && inside / tot >= 0.6) strokes.add(st);
    }
    const items = new Set(this.page.items.filter((it) => !it.locked && pointInPoly(it.x + it.w / 2, it.y + it.h / 2, poly)));
    return strokes.size || items.size ? this.makeSel(strokes, items) : null;
  }
  shapeStroke(a) {
    const pr = this.presets[this.presetIdx];
    const kind = this.settings.shapeKind;
    const st = { t: pr.t === 'hl' ? 'hl' : 'pen', c: pr.c, w: Math.max(2, pr.w), pts: shapePoints(kind, a.start.x, a.start.y, a.end.x, a.end.y), sim: true, shape: kind };
    if (this.settings.shapeFill && CLOSED_SHAPES.has(kind)) st.fill = pr.c;
    return st;
  }
  endShape(a) {
    if (Math.hypot(a.end.x - a.start.x, a.end.y - a.start.y) < 8) return;
    const st = this.shapeStroke(a);
    this.pushHistory(); this.page.strokes.push(st); this.renderInk(); this.markDirty();
  }
  endMask(a) {
    if (Math.hypot(a.end.x - a.start.x, a.end.y - a.start.y) < 10) return;
    const r = maskRect(a);
    this.pushHistory();
    this.page.items.push({ id: uid(), type: 'mask', color: this.settings.maskColor, covered: true, rot: 0, ...r });
    this.renderItems(); this.markDirty();
  }
  openShapeMenu(anchor) {
    const s = this.settings;
    const box = el(`<div class="pen-ed"><div class="shape-grid">${SHAPE_KINDS.map(([k, n]) => `<button data-k="${k}" class="${k === s.shapeKind ? 'on' : ''}"><canvas width="60" height="44"></canvas><span>${n}</span></button>`).join('')}</div>
      <label class="chk"><input type="checkbox" ${s.shapeFill ? 'checked' : ''}> İçini renkle doldur</label>
      <small class="muted">Renk ve kalınlık seçili kalemden gelir. Sayfada sürükleyerek çiz.</small></div>`);
    box.querySelectorAll('canvas').forEach((c) => {
      const k = c.parentElement.dataset.k, ctx = c.getContext('2d');
      drawStroke(ctx, { t: 'pen', c: '#5b4bd6', w: 2.5, pts: shapePoints(k, 8, 6, 52, 38), sim: true, shape: k });
    });
    box.onclick = (e) => { const b = e.target.closest('[data-k]'); if (b) { s.shapeKind = b.dataset.k; LS.set('settings', s); box.querySelectorAll('[data-k]').forEach((x) => x.classList.toggle('on', x === b)); } };
    box.querySelector('input').onchange = (e) => { s.shapeFill = e.target.checked; LS.set('settings', s); };
    popover(anchor, box);
  }
  openMaskMenu(anchor) {
    const s = this.settings;
    const cols = ['#f7a8c4', '#b9a7f5', '#9fd8c8', '#ffd28a', '#a9cdf5', '#3b3550'];
    const box = el(`<div class="pen-ed"><div class="swatches">${cols.map((c) => `<button class="sw ${c === s.maskColor ? 'on' : ''}" data-c="${c}" style="background:${c}"></button>`).join('')}</div>
      <div class="seg"><button data-all="1">Bu sayfada hepsini kapat</button><button data-all="0">Hepsini aç</button></div>
      <small class="muted">Yazının üstüne sürükle: bant yazıyı kapatır. Banda dokununca açılır, tekrar dokununca kapanır. Silmek için El aracıyla seç.</small></div>`);
    box.onclick = (e) => {
      const c = e.target.closest('[data-c]'); const all = e.target.closest('[data-all]');
      if (c) { s.maskColor = c.dataset.c; LS.set('settings', s); box.querySelectorAll('[data-c]').forEach((x) => x.classList.toggle('on', x === c)); }
      if (all) this.setAllMasks(all.dataset.all === '1');
    };
    popover(anchor, box);
  }
  textTap(w) {
    const hit = this.hitItem(w);
    if (hit && itemTextStyle(hit)) { this.sel = this.makeSel(new Set(), new Set([hit])); this.renderLive(); return this.editText(hit); }
    const size = this.textSize || 30;
    const item = { id: uid(), type: 'text', text: '', color: this.textColor || '#2b2b33', size, rot: 0,
      x: w.x - 6, y: w.y - size * 0.75, w: Math.min(520, this.page.w - w.x + 6), h: size * 1.3 + 12 };
    this.pushHistory(); this.page.items.push(item); this.renderItems();
    this.sel = this.makeSel(new Set(), new Set([item])); this.renderLive();
    this.editText(item);
  }
  viewCenter() { return this.toWorld({ clientX: this.vp.getBoundingClientRect().left + this.vw / 2, clientY: this.vp.getBoundingClientRect().top + this.vh / 2 }); }
  addItem(it, edit = false) {
    const c = this.viewCenter();
    const item = { id: uid(), rot: 0, ...it, x: c.x - it.w / 2, y: c.y - it.h / 2 };
    this.pushHistory(); this.page.items.push(item);
    this.renderItems(); this.markDirty();
    this.setTool('select');
    this.sel = this.makeSel(new Set(), new Set([item])); this.renderLive();
    if (edit) this.editText(item);
    closePopover();
  }
  async openStickers(anchor) {
    const mine = await db.listStickers().catch(() => []);
    const box = el(`<div class="stickers">
      <h4>Benim stickerlarım</h4>
      <div class="st-grid mine"><button class="st-new" data-a="stphoto">${icon('image', 26)}<span>Fotoğraftan<br>sticker yap</span></button>
        ${mine.map((m) => `<button data-my="${m.id}"><img src="${m.src}" alt=""><i class="st-del" data-mydel="${m.id}" title="Sil">×</i></button>`).join('')}</div>
      ${Object.entries(STICKERS).map(([cat, items]) => `<h4>${cat}</h4><div class="st-grid">${Object.entries(items).map(([k, svg]) => `<button data-k="${k}"><img src="${svgUrl(svg)}" alt=""></button>`).join('')}</div>`).join('')}</div>`);
    box.onclick = async (e) => {
      if (e.target.closest('[data-a=stphoto]')) { closePopover(); return this.root.querySelector('.st-photo-input').click(); }
      const del = e.target.closest('[data-mydel]');
      if (del) {
        e.stopPropagation();
        const ok = await dialog({ title: 'Sticker silinsin mi?', body: '<p>Bu sticker listenden kalkar. Sayfalara eklediklerin olduğu gibi kalır.</p>', buttons: [{ label: 'Vazgeç', value: false }, { label: 'Sil', value: true, danger: true }] });
        if (ok) { await db.deleteSticker(del.dataset.mydel); del.closest('button').remove(); }
        return;
      }
      const my = e.target.closest('[data-my]');
      if (my) { const m = mine.find((x) => x.id === my.dataset.my); if (m) this.addItem({ type: 'image', src: m.src, w: m.w, h: m.h }); return; }
      const b = e.target.closest('[data-k]'); if (b) this.addItem({ type: 'sticker', key: b.dataset.k, w: 150, h: 150 });
    };
    popover(anchor, box, { className: 'wide' });
  }
  async photoStickerDialog(file) {
    const url = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(file); });
    const im = await loadImage(url); if (!im) return toast('Resim açılamadı');
    const st = { shape: LS.get('stShape', 'none'), removeBg: false, border: true, save: true };
    const body = el(`<div class="form ps">
      <div class="ps-prev"><img alt=""></div>
      <div class="lbl">Biçim</div><div class="seg small wrap">${STICKER_SHAPES.map(([id, n]) => `<button type="button" data-sh="${id}">${n}</button>`).join('')}</div>
      <label class="chk"><input type="checkbox" name="bg"> Arka planı kaldır <small class="muted">(düz, tek renk arka planlarda iyi çalışır)</small></label>
      <label class="chk"><input type="checkbox" name="border" checked> Beyaz kenar (sticker görünümü)</label>
      <label class="chk"><input type="checkbox" name="save" checked> “Benim stickerlarım”a kaydet</label>
      <p class="muted small ps-note"></p></div>`);
    let result = null;
    const draw = () => {
      body.querySelectorAll('[data-sh]').forEach((b) => b.classList.toggle('on', b.dataset.sh === st.shape));
      result = makePhotoSticker(im, st);
      body.querySelector('.ps-prev img').src = result.canvas.toDataURL('image/png');
      body.querySelector('.ps-note').textContent = st.removeBg && result.removedShare < 0.03 ? 'Arka plan ayırt edilemedi; fotoğrafın arka planı karışıksa bu seçenek işe yaramaz. Biçim seçerek kırpabilirsin.' : '';
    };
    body.addEventListener('click', (e) => { const b = e.target.closest('[data-sh]'); if (b) { st.shape = b.dataset.sh; LS.set('stShape', st.shape); draw(); } });
    body.addEventListener('change', () => {
      st.removeBg = body.querySelector('[name=bg]').checked; st.border = body.querySelector('[name=border]').checked; st.save = body.querySelector('[name=save]').checked; draw();
    });
    draw();
    const ok = await dialog({ title: 'Fotoğraftan sticker', body, buttons: [{ label: 'Vazgeç', value: false }, { label: 'Sayfaya ekle', value: true, primary: true }] });
    if (!ok || !result) return;
    const c = result.canvas, src = c.toDataURL('image/png');
    const w = 240, h = Math.round((240 * c.height) / c.width);
    if (st.save) await db.putSticker({ id: uid(), src, w, h, created: Date.now() }).catch((e) => console.warn(e));
    this.addItem({ type: 'image', src, w, h });
    toast(st.save ? 'Sticker eklendi ve listene kaydedildi ✨' : 'Sticker eklendi');
  }
  openSticky(anchor) {
    const st = { style: LS.get('stickyStyle', 'classic'), color: LS.get('stickyColor', STICKY_COLORS[0]) };
    const box = el(`<div class="maker"><div class="lbl2">Renk</div><div class="swatches">${STICKY_COLORS.map((c) => `<button class="sw" data-c="${c}" style="background:${c}"></button>`).join('')}</div>
      <div class="lbl2">Tür <small class="muted">— dokununca sayfaya eklenir</small></div><div class="maker-grid"></div></div>`);
    const draw = () => {
      box.querySelectorAll('[data-c]').forEach((b) => b.classList.toggle('on', b.dataset.c === st.color));
      box.querySelector('.maker-grid').innerHTML = STICKY_STYLES.map((x) => `<button data-st="${x.id}"><img src="${svgUrl(stickySvg(st.color, 120, 120, x.id))}" alt=""><span>${x.name}</span></button>`).join('');
    };
    draw();
    box.onclick = (e) => {
      const c = e.target.closest('[data-c]'); const b = e.target.closest('[data-st]');
      if (c) { st.color = c.dataset.c; LS.set('stickyColor', st.color); draw(); }
      if (b) { LS.set('stickyStyle', b.dataset.st); this.addItem({ type: 'sticky', style: b.dataset.st, color: st.color, text: '', w: 260, h: 260 }); }
    };
    popover(anchor, box, { className: 'wide' });
  }
  openLabels(anchor) {
    const st = { style: LS.get('labelStyle', 'tag'), color: LS.get('labelColor', LABEL_COLORS[0]) };
    const box = el(`<div class="maker">
      <div class="lbl2">Biçim</div><div class="seg small wrap">${LABEL_STYLES.map((x) => `<button data-ls="${x.id}">${x.name}</button>`).join('')}</div>
      <div class="lbl2">Renk</div><div class="swatches">${LABEL_COLORS.map((c) => `<button class="sw" data-c="${c}" style="background:${c}"></button>`).join('')}</div>
      <div class="lbl2">Hazır etiketler <small class="muted">— dokununca eklenir, yazısını sonra değiştirebilirsin</small></div>
      <div class="label-grid"></div></div>`);
    const draw = () => {
      box.querySelectorAll('[data-ls]').forEach((b) => b.classList.toggle('on', b.dataset.ls === st.style));
      box.querySelectorAll('[data-c]').forEach((b) => b.classList.toggle('on', b.dataset.c === st.color));
      const def = LABEL_STYLES.find((x) => x.id === st.style);
      const fake = { type: 'label', style: st.style, color: st.color, w: def.w, h: def.h };
      const ts = itemTextStyle(fake);
      box.querySelector('.label-grid').innerHTML = ['', ...LABEL_TEXTS].map((t) => `<button data-lt="${esc(t)}" style="aspect-ratio:${def.w}/${def.h}">
        <img src="${svgUrl(labelSvg(st.color, def.w, def.h, st.style))}" alt=""><span style="color:${ts.color};padding:0 ${(ts.padRight ?? 12) / def.w * 100}% ${(ts.padBottom || 0) / def.h * 100}% ${ts.padLeft / def.w * 100}%;justify-content:${ts.align === 'center' ? 'center' : 'flex-start'}">${t ? esc(t) : '<i>Boş</i>'}</span></button>`).join('');
    };
    draw();
    box.onclick = (e) => {
      const ls = e.target.closest('[data-ls]'); const c = e.target.closest('[data-c]'); const lt = e.target.closest('[data-lt]');
      if (ls) { st.style = ls.dataset.ls; LS.set('labelStyle', st.style); draw(); }
      if (c) { st.color = c.dataset.c; LS.set('labelColor', st.color); draw(); }
      if (lt) {
        const def = LABEL_STYLES.find((x) => x.id === st.style);
        const text = lt.dataset.lt;
        this.addItem({ type: 'label', style: st.style, color: st.color, text, w: def.w, h: def.h }, !text);
      }
    };
    popover(anchor, box, { className: 'wide' });
  }
  openTape(anchor) {
    let color = TAPE_COLORS[0];
    const box = el(`<div class="tapes"><div class="swatches">${TAPE_COLORS.map((c, i) => `<button class="sw ${i ? '' : 'on'}" data-c="${c}" style="background:${c}"></button>`).join('')}</div><div class="tape-list"></div></div>`);
    const list = () => { box.querySelector('.tape-list').innerHTML = TAPE_PATTERNS.map((p) => `<button data-p="${p}"><img src="${svgUrl(tapeSvg(p, color, 240, 44))}" alt=""></button>`).join(''); };
    list();
    box.onclick = (e) => {
      const c = e.target.closest('[data-c]'); const p = e.target.closest('[data-p]');
      if (c) { color = c.dataset.c; box.querySelectorAll('.sw').forEach((b) => b.classList.toggle('on', b === c)); list(); }
      if (p) this.addItem({ type: 'tape', pattern: p.dataset.p, color, w: 320, h: 56, rot: -4 });
    };
    popover(anchor, box);
  }
  async onImagePicked(e) {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    const url = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(f); });
    const im = await loadImage(url); if (!im) return toast('Resim açılamadı');
    const max = 1400, k = Math.min(1, max / Math.max(im.width, im.height));
    const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
    const ctx = c.getContext('2d'); ctx.drawImage(im, 0, 0, c.width, c.height);
    const png = /png|gif|webp/.test(f.type);
    const src = c.toDataURL(png ? 'image/png' : 'image/jpeg', 0.88);
    const w = 360, h = (360 * c.height) / c.width;
    this.addItem({ type: 'image', src, w, h });
  }
  editText(it) {
    if (!it) return;
    this.commitTextEdit();
    const ts = itemTextStyle(it);
    const p1 = this.toScreen(it.x, it.y);
    const ta = el('<textarea class="text-edit" placeholder="Yaz…" autocapitalize="sentences"></textarea>');
    ta.value = it.text || '';
    const plain = it.type === 'text';
    ta.classList.toggle('plain', plain);
    Object.assign(ta.style, {
      left: p1.x + 'px', top: p1.y + 'px', width: it.w * this.cam.s + 'px', height: Math.max(it.h, ts.size * 1.6) * this.cam.s + 'px',
      fontSize: ts.size * this.cam.s + 'px', color: it.type === 'label' || it.type === 'sticky' ? '#3b3550' : ts.color,
      fontWeight: ts.weight, transform: `rotate(${it.rot || 0}deg)`, transformOrigin: 'center center',
    });
    const grow = () => { if (!plain) return; ta.style.height = 'auto'; ta.style.height = Math.max(ta.scrollHeight + 4, ts.size * 1.6 * this.cam.s) + 'px'; };
    ta.addEventListener('input', grow);
    ta.addEventListener('pointerdown', (e) => e.stopPropagation());
    const el0 = this.itemsInner.children[this.page.items.filter((x) => x.type !== 'mask').indexOf(it)];
    if (el0) el0.style.visibility = 'hidden';
    this.vp.appendChild(ta); ta.focus(); grow();
    const before = this.snapshot();
    let finished = false;
    const done = () => {
      if (finished) return; finished = true; this._textEdit = null;
      ta.remove();
      const changed = (it.text || '') !== ta.value;
      if (changed) { this.pushHistory(before); it.text = ta.value; }
      if (plain) {
        if (!it.text.trim()) { // boş yazı kutusu kalmasın
          this.page.items = this.page.items.filter((x) => x !== it); this.sel = null;
        } else {
          const lines = String(it.text).split('\n').length;
          const mctx = document.createElement('canvas').getContext('2d');
          mctx.font = `${ts.weight} ${ts.size}px "Avenir Next", "Segoe UI", system-ui, sans-serif`;
          const longest = Math.max(...it.text.split('\n').map((l) => mctx.measureText(l).width));
          it.w = Math.max(it.w, Math.min(900, longest + ts.size));
          const wrapped = wrapCount(mctx, it.text, it.w - 12);
          it.h = Math.max(lines, wrapped) * ts.size * 1.3 + 12;
          if (this.sel) this.sel.box = this.selBox(this.sel);
        }
      }
      if (changed || plain) this.markDirty();
      this.renderItems(); this.renderLive();
    };
    this._textEdit = done;
    ta.addEventListener('blur', done, { once: true });
  }
  commitTextEdit() { this._textEdit?.(); }

  // ---------- Küçük resimler ----------
  toggleThumbs(force) {
    const open = force ?? !this.thumbs.classList.contains('open');
    this.thumbs.classList.toggle('open', open);
    if (open) this.buildThumbs();
  }
  buildThumbs() {
    if (this._thumbsFor !== this.nb.id || this.thumbsDirty || this.thumbsGrid.children.length !== this.pages.length) {
      this._thumbsFor = this.nb.id; this.thumbsDirty = false;
      this.thumbsGrid.innerHTML = this.pages.map((p, i) => `<button class="th" data-i="${i}"><div class="thc" style="aspect-ratio:${p.w}/${p.h}"></div><span>${i + 1} · ${esc(pageTitle(p))}</span></button>`).join('');
      this.thumbsGrid.onclick = (e) => {
        const b = e.target.closest('[data-i]'); if (!b) return;
        if (this.thumbSelecting) { // seçim modu: dokununca işaretle
          const id = this.pages[+b.dataset.i].id;
          this.thumbSel.has(id) ? this.thumbSel.delete(id) : this.thumbSel.add(id);
          return this.updateThumbSelection();
        }
        this.goTo(+b.dataset.i); if (window.innerWidth < 900) this.toggleThumbs(false);
      };
      this.io?.disconnect();
      this.io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) this.drawThumb(en.target); }), { root: this.thumbsGrid });
      this.thumbsGrid.querySelectorAll('.th').forEach((t) => this.io.observe(t));
    } else {
      this.thumbsGrid.querySelectorAll('.th').forEach((t) => { const p = this.pages[+t.dataset.i]; if (t._v !== (p._v || 0)) this.drawThumb(t); });
    }
    this.markThumbs();
  }
  async drawThumb(t) {
    const p = this.pages[+t.dataset.i]; if (!p) return;
    if (t._v === (p._v || 0) && t.querySelector('canvas')) return;
    t._v = p._v || 0;
    const c = await renderPageCanvas(p, this.nb, 0.16);
    const holder = t.querySelector('.thc'); holder.innerHTML = ''; holder.appendChild(c);
  }
  setThumbSelect(on) {
    this.thumbSelecting = on; this.thumbSel = new Set();
    this.thumbs.classList.toggle('selecting', on);
    this.root.querySelector('[data-a=thselect]').textContent = on ? 'Bitti' : 'Seç';
    this.updateThumbSelection();
  }
  thumbSelectAll() {
    const all = this.thumbSel.size === this.pages.length;
    this.thumbSel = new Set(all ? [] : this.pages.map((p) => p.id));
    this.updateThumbSelection();
  }
  updateThumbSelection() {
    const sel = this.thumbSel || new Set();
    this.thumbsGrid.querySelectorAll('.th').forEach((t) => t.classList.toggle('picked', sel.has(this.pages[+t.dataset.i]?.id)));
    this.root.querySelector('.th-count').textContent = `${sel.size} sayfa seçili`;
    this.root.querySelector('[data-a=thall]').textContent = sel.size === this.pages.length && sel.size ? 'Seçimi kaldır' : 'Tümünü seç';
    this.root.querySelector('[data-a=thdel]').disabled = !sel.size;
  }
  async deleteSelectedPages() {
    const sel = this.thumbSel; if (!sel?.size) return;
    if (sel.size >= this.pages.length) return toast('Defterde en az bir sayfa kalmalı. Bir sayfanın seçimini kaldır.');
    const ok = await dialog({ title: `${sel.size} sayfa silinsin mi?`, body: '<p>Seçili sayfalar ve üzerlerindeki yazılar silinecek. Bu işlem geri alınamaz.</p>',
      buttons: [{ label: 'Vazgeç', value: false }, { label: `${sel.size} sayfayı sil`, value: true, danger: true }] });
    if (!ok) return;
    this.commitTextEdit?.(); this.flushSave();
    const curId = this.page.id;
    const removed = this.pages.filter((p) => sel.has(p.id));
    this.pages = this.pages.filter((p) => !sel.has(p.id));
    for (const p of removed) { await db.deletePage(p.id); this.history.delete(p.id); this.pcache?.delete(p.id); }
    await this.saveStructure();
    let ni = this.pages.findIndex((p) => p.id === curId);
    if (ni < 0) ni = Math.min(this.idx, this.pages.length - 1);
    this.thumbsDirty = true; this.setThumbSelect(false);
    await this.goTo(ni);
    this.buildThumbs();
    toast(`${removed.length} sayfa silindi`);
  }
  markThumbs() {
    if (!this.thumbs.classList.contains('open')) return;
    this.thumbsGrid.querySelectorAll('.th').forEach((t) => t.classList.toggle('on', +t.dataset.i === this.idx));
    const cur = this.thumbsGrid.querySelector('.th.on'); cur?.scrollIntoView({ block: 'nearest' });
  }

  // ---------- PDF ----------
  async exportCurrent() {
    this.flushSave();
    await this.app.exportNotebook(this.nb, this.pages);
  }
}

// ---- yardımcılar ----
// Bütün sayfa şablonları, gruplu (Temel + hazır şablonlar)
function allTemplateGroups() { return [{ name: 'Temel', items: PAGE_TEMPLATES.map((t) => [t.id, t.name]) }, ...TEMPLATE_GROUPS]; }
function templateGridHtml() {
  return allTemplateGroups().map((g) => `<div class="lbl2 grp">${g.name}</div><div class="tpl-grid">${g.items.map(([id, name]) => `<button class="tpl" data-tpl="${id}"><canvas width="90" height="127"></canvas><span>${name}</span></button>`).join('')}</div>`).join('');
}
function drawTemplateThumbs(root, nb) {
  const cs = [...root.querySelectorAll('[data-tpl] canvas')];
  let i = 0;
  const step = () => { // tek seferde değil, parça parça çiz (arayüz donmasın)
    const end = Math.min(cs.length, i + 6);
    for (; i < end; i++) {
      const c = cs[i]; const ctx = c.getContext('2d'); ctx.setTransform(0.09, 0, 0, 0.09, 0, 0);
      drawPageBackground(ctx, { template: c.parentElement.dataset.tpl, w: 1000, h: 1414 }, nb);
    }
    if (i < cs.length) requestAnimationFrame(step);
  };
  step();
}
function maskRect(a) {
  const x = Math.min(a.start.x, a.end.x), w = Math.abs(a.end.x - a.start.x);
  let y = Math.min(a.start.y, a.end.y), h = Math.abs(a.end.y - a.start.y);
  if (h < 36) { y = (a.start.y + a.end.y) / 2 - 18; h = 36; }
  return { x, y, w: Math.max(w, 30), h };
}
function wrapCount(ctx, text, maxW) {
  let n = 0;
  for (const para of String(text).split('\n')) {
    let line = ''; n++;
    for (const w of para.split(' ')) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { n++; line = w; } else line = t; }
  }
  return n;
}
function lineTo(a, b, p) {
  const n = Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 12)); const out = [];
  for (let i = 0; i <= n; i++) out.push(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n, p);
  return out;
}
function strokeHit(s, x, y, r) {
  const b = strokeBBox(s);
  if (x < b.x1 - r || x > b.x2 + r || y < b.y1 - r || y > b.y2 + r) return false;
  const p = s.pts; const rr = r + s.w / 2;
  if (p.length === 3) return Math.hypot(p[0] - x, p[1] - y) < rr;
  for (let i = 3; i < p.length; i += 3) if (distToSeg(x, y, p[i - 3], p[i - 2], p[i], p[i + 1]) < rr) return true;
  return false;
}
function itemCorners(it) {
  const cx = it.x + it.w / 2, cy = it.y + it.h / 2, a = ((it.rot || 0) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => { const x = (u * it.w) / 2, y = (v * it.h) / 2; return [cx + x * c - y * s, cy + x * s + y * c]; });
}
function centroid(ps) { const n = ps.length || 1; return { x: ps.reduce((a, p) => a + p.x, 0) / n, y: ps.reduce((a, p) => a + p.y, 0) / n }; }
function spread(ps) { if (ps.length < 2) return 0; return Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y); }
function penGlyph(p) {
  const tip = p.t === 'hl' ? `<path d="M7 6 h10 v6 l-2 3 h-6 l-2-3z" fill="${p.c}"/>`
    : p.t === 'marker' ? `<path d="M8 4 h8 v8 l-2 4 h-4 l-2-4z" fill="${p.c}"/>`
    : p.t === 'brush' ? `<path d="M12 2 l4 10 l-4 4 l-4-4z" fill="${p.c}"/>`
    : p.t === 'pencil' ? `<path d="M12 3 l4 10 h-8z" fill="#f3d3a3"/><path d="M12 3 l1.6 4 h-3.2z" fill="${p.c}"/>`
    : `<path d="M12 3 l3.5 10 h-7z" fill="${p.c}"/>`;
  const body = p.t === 'hl' ? '#f4f4f8' : '#ffffff';
  return `${tip}<rect x="${p.t === 'hl' ? 6 : 8}" y="13" width="${p.t === 'hl' ? 12 : 8}" height="26" rx="3" fill="${body}" stroke="#d6d3e3"/><rect x="${p.t === 'hl' ? 6 : 8}" y="30" width="${p.t === 'hl' ? 12 : 8}" height="5" fill="${p.c}" opacity=".85"/>`;
}
void holidayOf; void TR_MONTHS;
