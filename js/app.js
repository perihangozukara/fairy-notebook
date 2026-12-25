// Kitaplık ekranı, yeni defter / ajanda oluşturma, PDF içe ve dışa aktarma.
import { db, requestPersistence } from './db.js';
import { newNotebook, newPlanner, COVER_COLORS, PAGE_TEMPLATES, PAPER_COLORS, uid, hasReligiousData, FORMAT_VERSION } from './model.js';
import { drawPageBackground } from './templates.js';
import { NOTEBOOK_TYPES, COVER_DESIGNS, drawCoverArt, drawCoverLabel, loadCoverPhoto } from './journal-templates.js';
import { exportPdf, findEmbeddedData, pdfToPages, downloadBytes, safeFileName } from './pdfio.js';
import { makeZip, readZip } from './zip.js';
import { Editor } from './editor.js';
import { icon, el, esc, toast, dialog, popover, closePopover, progressDialog } from './ui.js';

const APP_VERSION = '1.8.0';

class App {
  constructor() {
    this.lib = document.getElementById('library');
    this.editor = new Editor(document.getElementById('editor'), this);
    this.lastPages = JSON.parse(localStorage.getItem('fn.lastPages') || '{}');
    this.applyLook();
    matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => this.applyLook());
    this.buildLibrary();
    this.refresh();
    requestPersistence();
    // Fotoğraf kapak yüklenince kitaplığı ve açık defteri yeniden çiz
    let t = 0;
    window.addEventListener('fn-photo-loaded', () => {
      clearTimeout(t);
      t = setTimeout(() => {
        if (this.lib.classList.contains('active')) this.refresh();
        if (document.getElementById('editor').classList.contains('active') && this.editor.nb) { this.editor.pcache?.clear(); this.editor.render(); }
      }, 50);
    });
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
    window.addEventListener('pagehide', () => this.editor.flushSave());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.editor.flushSave(); });
  }

  rememberPage(id, i) { this.lastPages[id] = i; localStorage.setItem('fn.lastPages', JSON.stringify(this.lastPages)); }

  buildLibrary() {
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    this.lib.innerHTML = `
      <header class="lib-head">
        <div class="brand"><svg viewBox="0 0 40 40" width="36" height="36"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b9a7f5"/><stop offset="1" stop-color="#f7a8c4"/></linearGradient></defs><rect x="6" y="4" width="26" height="32" rx="6" fill="url(#lg)"/><rect x="10" y="4" width="3" height="32" fill="#fff" opacity=".5"/><path d="M27 10l1.4 3 3.1.5-2.3 2.1.6 3.1-2.8-1.5-2.8 1.5.6-3.1-2.3-2.1 3.1-.5z" fill="#fff"/></svg>
          <div><h1>Fairy Notebook</h1><small>Defterlerin ve ajandaların</small></div></div>
        <div class="lib-actions">
          <button class="btn primary" data-a="newnb">${icon('book', 18)} Yeni defter</button>
          <button class="btn primary alt" data-a="newpl">${icon('calendar', 18)} Yeni ajanda</button>
          <button class="btn" data-a="import" title="Bir ya da birden fazla PDF veya ZIP yükle">${icon('upload', 18)} Yükle</button>
          <button class="ib" data-a="look" title="Görünüm">${icon('palette', 20)}</button>
          <button class="ib" data-a="help" title="Yardım">?</button>
        </div>
      </header>
      <div class="lib-tools">
        <div class="search">${icon('search', 18)}<input type="search" class="q" placeholder="Defterlerde ara…"></div>
        <button class="btn" data-a="libselect">Seç</button>
        <select class="sort"><option value="updated">Son değişen</option><option value="created">Yeni oluşturulan</option><option value="title">Ada göre (A–Z)</option></select>
      </div>
      <div class="folders"></div>
      ${standalone ? '' : `<div class="tip">${icon('wand', 18)}<div><b>İpucu:</b> iPad'de Safari'de <b>Paylaş → Ana Ekrana Ekle</b> de. Uygulama tam ekran açılır ve notların daha güvenli saklanır. Yedek için defteri <b>PDF olarak indir</b>; PDF'i sonra buraya yükleyince yazmaya devam edersin.</div></div>`}
      <section class="shelf"></section>
      <footer class="lib-foot">Fairy Notebook ${APP_VERSION} · Notların yalnızca bu cihazda saklanır.</footer>
      <div class="lib-bar"><button class="btn small" data-a="liball">Tümünü seç</button><span class="lib-count">0 defter seçili</span>
        <button class="btn small primary" data-a="libdl">${icon('pdf', 16)} İndir</button><button class="btn small danger" data-a="libdel">${icon('trash', 16)} Sil</button></div>
      <input type="file" class="pdf-input" accept="application/pdf,.pdf,application/zip,.zip" multiple hidden>`;
    this.lib.addEventListener('click', (e) => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a === 'newnb') this.newNotebookDialog();
      if (a === 'newpl') this.newPlannerDialog();
      if (a === 'import') this.lib.querySelector('.pdf-input').click();
      if (a === 'help') this.showHelp();
      if (a === 'look') this.lookMenu(e.target.closest('[data-a]'));
      if (a === 'libselect') return this.setLibSelect(!this.libSelecting);
      if (a === 'liball') return this.libSelectAll();
      if (a === 'libdl') return this.exportSelected();
      if (a === 'libdel') return this.deleteSelected();
      const f = e.target.closest('[data-folder]');
      if (f) {
        const id = f.dataset.folder;
        if (id === '+') return this.folderDialog();
        if (id === this.folder && id !== 'all') return this.folderMenu(f, id);
        this.folder = id; localStorage.setItem('fn.folder', id); return this.refresh();
      }
      const card = e.target.closest('[data-nb]');
      if (card && this.libSelecting) {
        const id = card.dataset.nb; this.libSel.has(id) ? this.libSel.delete(id) : this.libSel.add(id);
        return this.updateLibSelection();
      }
      if (card && e.target.closest('.card-more')) return this.cardMenu(e.target.closest('.card-more'), card.dataset.nb);
      if (card) this.openNotebook(card.dataset.nb);
    });
    this.lib.querySelector('.q').addEventListener('input', () => this.refresh());
    const sortEl = this.lib.querySelector('.sort'); sortEl.value = localStorage.getItem('fn.sort') || 'updated';
    sortEl.addEventListener('change', () => { localStorage.setItem('fn.sort', sortEl.value); this.refresh(); });
    this.lib.querySelector('.pdf-input').addEventListener('change', (e) => { const fs = [...(e.target.files || [])]; e.target.value = ''; if (fs.length) this.importFiles(fs); });
  }

  // ---- Klasörler ----
  get folders() { try { return JSON.parse(localStorage.getItem('fn.folders') || '[]'); } catch { return []; } }
  set folders(v) { localStorage.setItem('fn.folders', JSON.stringify(v)); }
  renderFolders(all) {
    const fs = this.folders;
    if (this.folder !== 'all' && !fs.some((f) => f.id === this.folder)) this.folder = 'all';
    const count = (id) => all.filter((n) => (id === 'all' ? true : n.folderId === id)).length;
    this.lib.querySelector('.folders').innerHTML =
      `<button class="chip ${this.folder === 'all' ? 'on' : ''}" data-folder="all">Tümü <i>${count('all')}</i></button>` +
      fs.map((f) => `<button class="chip ${this.folder === f.id ? 'on' : ''}" data-folder="${f.id}"><span class="dot" style="background:${f.color}"></span>${esc(f.name)} <i>${count(f.id)}</i>${this.folder === f.id ? ' ⋯' : ''}</button>`).join('') +
      `<button class="chip add" data-folder="+">+ Klasör</button>`;
  }
  async folderDialog(edit) {
    const colors = ['#b9a7f5', '#f7a8c4', '#9fd8c8', '#ffd28a', '#a9cdf5', '#ff8a8a', '#c7d59a', '#3b3550'];
    const st = { color: edit?.color || colors[0] };
    const body = el(`<form class="form" onsubmit="return false"><label>Klasör adı <input name="n" maxlength="40" value="${esc(edit?.name || '')}" placeholder="Örn. Okul"></label>
      <div class="lbl">Renk</div><div class="swatches">${colors.map((c) => `<button type="button" class="sw ${c === st.color ? 'on' : ''}" data-fc="${c}" style="background:${c}"></button>`).join('')}</div></form>`);
    body.addEventListener('click', (e) => { const b = e.target.closest('[data-fc]'); if (b) { st.color = b.dataset.fc; body.querySelectorAll('[data-fc]').forEach((x) => x.classList.toggle('on', x === b)); } });
    const ok = await dialog({ title: edit ? 'Klasörü düzenle' : 'Yeni klasör', body, buttons: [{ label: 'Vazgeç', value: false }, { label: 'Kaydet', value: true, primary: true }] });
    if (!ok) return;
    const name = body.querySelector('[name=n]').value.trim() || 'Klasör';
    const fs = this.folders;
    if (edit) Object.assign(fs.find((f) => f.id === edit.id), { name, color: st.color });
    else { const f = { id: uid(), name, color: st.color }; fs.push(f); this.folder = f.id; localStorage.setItem('fn.folder', f.id); }
    this.folders = fs; this.refresh();
  }
  folderMenu(anchor, id) {
    const f = this.folders.find((x) => x.id === id);
    const box = el(`<div class="menu"><button data-m="edit">Adını ve rengini değiştir</button><button data-m="del" class="danger">${icon('trash', 18)} Klasörü sil</button></div>`);
    box.onclick = async (e) => {
      const m = e.target.closest('[data-m]')?.dataset.m; if (!m) return; closePopover();
      if (m === 'edit') this.folderDialog(f);
      if (m === 'del') {
        const ok = await dialog({ title: 'Klasör silinsin mi?', body: '<p>Yalnızca klasör silinir. İçindeki defterler <b>Tümü</b>\'nde kalır.</p>', buttons: [{ label: 'Vazgeç', value: false }, { label: 'Sil', value: true, danger: true }] });
        if (!ok) return;
        this.folders = this.folders.filter((x) => x.id !== id);
        for (const nb of this.notebooks.filter((n) => n.folderId === id)) { delete nb.folderId; await db.putNotebook(nb); }
        this.folder = 'all'; this.refresh();
      }
    };
    popover(anchor, box);
  }
  async moveToFolder(nb) {
    const fs = this.folders;
    if (!fs.length) { toast('Önce bir klasör oluştur (+ Klasör)'); return; }
    const body = el(`<div class="menu">${[{ id: '', name: 'Klasörsüz (Tümü)', color: '#ddd' }, ...fs].map((f) => `<button data-to="${f.id}"><span class="dot" style="background:${f.color}"></span> ${esc(f.name)}${(nb.folderId || '') === f.id ? ' ✓' : ''}</button>`).join('')}</div>`);
    const p = dialog({ title: 'Klasöre taşı', body, buttons: [{ label: 'Vazgeç', value: null }] });
    body.onclick = async (e) => {
      const b = e.target.closest('[data-to]'); if (!b) return;
      if (b.dataset.to) nb.folderId = b.dataset.to; else delete nb.folderId;
      await db.putNotebook(nb);
      document.querySelector('.modal-wrap')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      this.refresh(); toast('Taşındı');
    };
    return p;
  }
  // ---- Görünüm: tema ve vurgu rengi ----
  applyLook() {
    const theme = localStorage.getItem('fn.theme') || 'light';
    const dark = theme === 'dark' || (theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    const acc = localStorage.getItem('fn.accent');
    if (acc) document.documentElement.style.setProperty('--accent', acc); else document.documentElement.style.removeProperty('--accent');
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#16151d' : '#f6f3ff');
  }
  lookMenu(anchor) {
    const theme = localStorage.getItem('fn.theme') || 'light', acc = localStorage.getItem('fn.accent') || '#7b61ff';
    const accents = ['#7b61ff', '#e2569b', '#1f9e8a', '#e07a2e', '#2f7de1', '#5d5875'];
    const box = el(`<div class="pen-ed"><div class="lbl2">Tema</div>
      <div class="seg">${[['light', 'Açık'], ['dark', 'Koyu'], ['auto', 'Otomatik']].map(([k, n]) => `<button data-th="${k}" class="${k === theme ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="lbl2">Vurgu rengi</div>
      <div class="swatches">${accents.map((c) => `<button class="sw ${c === acc ? 'on' : ''}" data-ac="${c}" style="background:${c}"></button>`).join('')}</div>
      <small class="muted">Sayfaların kâğıt rengi defterin kendi ayarıdır; tema yalnızca uygulamanın çerçevesini değiştirir.</small></div>`);
    box.onclick = (e) => {
      const t = e.target.closest('[data-th]'); const a = e.target.closest('[data-ac]');
      if (t) { localStorage.setItem('fn.theme', t.dataset.th); box.querySelectorAll('[data-th]').forEach((x) => x.classList.toggle('on', x === t)); }
      if (a) { localStorage.setItem('fn.accent', a.dataset.ac); box.querySelectorAll('[data-ac]').forEach((x) => x.classList.toggle('on', x === a)); }
      this.applyLook();
    };
    popover(anchor, box);
  }

  async refresh() {
    const all = await db.listNotebooks();
    this.folder = this.folder || localStorage.getItem('fn.folder') || 'all';
    this.renderFolders(all);
    const q = (this.lib.querySelector('.q')?.value || '').trim().toLocaleLowerCase('tr-TR');
    const sort = localStorage.getItem('fn.sort') || 'updated';
    const list = all
      .filter((n) => this.folder === 'all' || n.folderId === this.folder)
      .filter((n) => !q || n.title.toLocaleLowerCase('tr-TR').includes(q))
      .sort((a, b) => (sort === 'title' ? a.title.localeCompare(b.title, 'tr') : sort === 'created' ? b.createdAt - a.createdAt : b.updatedAt - a.updatedAt));
    this.notebooks = all;
    const shelf = this.lib.querySelector('.shelf');
    if (!list.length) {
      shelf.innerHTML = all.length
        ? `<div class="empty"><p>Burada defter yok.</p><p class="muted">${q ? 'Aramayı değiştir ya da temizle.' : 'Yeni bir defter oluştur ya da ⋯ → Klasöre taşı ile buraya defter ekle.'}</p></div>`
        : `<div class="empty"><p>Henüz defterin yok.</p><p class="muted">Yukarıdan <b>Yeni defter</b> ya da <b>Yeni ajanda</b> oluştur.</p></div>`;
      return;
    }
    shelf.innerHTML = list.map((nb) => `
      <div class="card" data-nb="${nb.id}">
        <div class="cover ${nb.coverDesign ? 'art' : ''}" style="--c:${nb.cover}" ${nb.coverDesign ? `data-design="${nb.coverDesign}"` : ''}>
          <span class="band"></span>
          <div class="cover-label${nb.coverDesign === 'wizard' ? ' gold' : ''}">${nb.kind === 'planner' ? `<b class="yr">${nb.year}</b>` : ''}<span>${esc(nb.title)}</span></div>
        </div>
        <div class="card-info"><div><b>${esc(nb.title)}</b><small>${nb.kind === 'planner' ? 'Ajanda' : 'Defter'} · ${nb.pageIds.length} sayfa · ${new Date(nb.updatedAt).toLocaleDateString('tr-TR')}</small></div>
          <button class="ib card-more" title="Seçenekler">${icon('more', 20)}</button></div>
      </div>`).join('');
    // Desenli kapakları çiz
    shelf.querySelectorAll('.cover.art').forEach((cv) => {
      const nb = list.find((n) => n.id === cv.parentElement.dataset.nb);
      const c = document.createElement('canvas'); c.width = 300; c.height = 400; c.className = 'cover-canvas';
      const ctx = c.getContext('2d'); ctx.setTransform(300 / 1000, 0, 0, 400 / 1414, 0, 0);
      drawCoverArt(ctx, 1000, 1414, nb.coverDesign, nb.cover, nb.coverImage);
      cv.prepend(c);
    });
    if (this.libSelecting) this.updateLibSelection();
  }

  async loadPages(nb) {
    const pages = await db.getPages(nb.id);
    const map = new Map(pages.map((p) => [p.id, p]));
    const ordered = nb.pageIds.map((id) => map.get(id)).filter(Boolean);
    // pageIds dışında kalmış sayfalar (yarım kalan kayıt) sona eklenir
    for (const p of pages) if (!nb.pageIds.includes(p.id)) ordered.push(p);
    ordered.forEach((p) => { delete p.nbId; p.items ||= []; p.strokes ||= []; });
    return ordered;
  }

  async openNotebook(id) {
    const nb = await db.getNotebook(id); if (!nb) return;
    const pages = await this.loadPages(nb);
    if (!pages.length) return toast('Bu defterde sayfa bulunamadı');
    this.lib.classList.remove('active');
    await this.editor.open(nb, pages, this.lastPages[id] || 0);
  }
  showLibrary() { this.editor.close(); this.lib.classList.add('active'); this.refresh(); }

  coverPicker(sel) {
    return `<div class="swatches covers">${COVER_COLORS.map((c) => `<button type="button" class="sw ${c === sel ? 'on' : ''}" data-cover="${c}" style="background:${c}"></button>`).join('')}</div>`;
  }
  bindCover(body, state) {
    body.addEventListener('click', (e) => { const b = e.target.closest('[data-cover]'); if (!b) return; state.cover = b.dataset.cover; body.querySelectorAll('[data-cover]').forEach((x) => x.classList.toggle('on', x === b)); });
  }

  designPicker(sel) {
    const list = [['photo', '📷 Fotoğraftan'], ...COVER_DESIGNS];
    return `<div class="design-grid">${list.map(([id, name]) => `<button type="button" class="dz ${id === sel ? 'on' : ''} ${id === 'photo' ? 'photo' : ''}" data-design="${id}"><canvas width="105" height="140"></canvas><span>${name}</span></button>`).join('')}</div>
      <input type="file" class="cover-photo-input" accept="image/*" hidden>`;
  }
  drawDesigns(body, color, photo) {
    body.querySelectorAll('[data-design] canvas').forEach((c) => {
      const ctx = c.getContext('2d'); ctx.setTransform(105 / 1000, 0, 0, 140 / 1414 * 1.0, 0, 0);
      drawCoverArt(ctx, 1000, 1414, c.parentElement.dataset.design, color, photo);
    });
  }
  // Seçilen fotoğrafı küçült (en uzun kenar 1200 px, JPEG) ve veri adresi olarak döndür
  async photoToCover(file) {
    const url = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => res(null); r.readAsDataURL(file); });
    const im = await new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = url; });
    if (!im) return null;
    const k = Math.min(1, 1200 / Math.max(im.width, im.height));
    const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.85);
  }
  bindDesign(body, st) {
    const input = body.querySelector('.cover-photo-input');
    const select = (id) => { st.design = id; body.querySelectorAll('[data-design]').forEach((x) => x.classList.toggle('on', x.dataset.design === id)); };
    input.addEventListener('change', async () => {
      const f = input.files?.[0]; input.value = ''; if (!f) return;
      const src = await this.photoToCover(f);
      if (!src) return toast('Fotoğraf açılamadı');
      st.photo = src; select('photo');
      await loadCoverPhoto(src); this.drawDesigns(body, st.cover, st.photo);
    });
    body.addEventListener('click', (e) => {
      const d = e.target.closest('[data-design]');
      if (d) {
        if (d.dataset.design === 'photo' && (!st.photo || st.design === 'photo')) input.click();
        else select(d.dataset.design);
      }
      if (e.target.closest('[data-cover]')) this.drawDesigns(body, st.cover, st.photo);
    });
    if (st.photo) loadCoverPhoto(st.photo).then(() => this.drawDesigns(body, st.cover, st.photo));
    this.drawDesigns(body, st.cover, st.photo);
  }

  async newNotebookDialog() {
    const st = { cover: COVER_COLORS[Math.floor(Math.random() * COVER_COLORS.length)], tpl: 'lined', paper: 'white', orient: 'portrait', type: 'blank', design: 'solid' };
    const body = el(`<form class="form" onsubmit="return false">
      <label>Defter adı <input name="title" placeholder="Örn. Niyet defterim" maxlength="60"></label>
      <div class="lbl">Defter türü <small class="muted">— içindeki hazır sayfalar türe göre gelir</small></div>
      <div class="type-grid">${NOTEBOOK_TYPES.map((t) => `<button type="button" class="ty ${t.id === st.type ? 'on' : ''}" data-type="${t.id}"><span class="em">${t.icon}</span><b>${t.name}</b><small>${t.desc}</small></button>`).join('')}</div>
      <div class="lbl">Kapak</div>
      ${this.designPicker(st.design)}
      ${this.coverPicker(st.cover)}
      <div class="blank-only">
        <div class="lbl">Sayfa türü <small class="muted">(her yeni sayfada değiştirebilirsin)</small></div>
        <div class="tpl-grid">${PAGE_TEMPLATES.map((t) => `<button type="button" class="tpl ${t.id === st.tpl ? 'on' : ''}" data-tpl="${t.id}"><canvas width="90" height="127"></canvas><span>${t.name}</span></button>`).join('')}</div>
      </div>
      <div class="lbl">Kâğıt rengi</div>
      <div class="seg">${Object.entries(PAPER_COLORS).map(([k, v]) => `<button type="button" data-paper="${k}" class="${k === st.paper ? 'on' : ''}">${v.name}</button>`).join('')}</div>
      <div class="lbl">Sayfa yönü</div>
      <div class="orient"><button type="button" data-or="portrait" class="on"><i style="width:28px;height:40px"></i>Dikey</button><button type="button" data-or="landscape"><i style="width:40px;height:28px"></i>Yatay</button></div>
    </form>`);
    const drawTpls = () => body.querySelectorAll('.tpl canvas').forEach((c, i) => { const ctx = c.getContext('2d'); ctx.setTransform(0.09, 0, 0, 0.09, 0, 0); drawPageBackground(ctx, { template: PAGE_TEMPLATES[i].id, w: 1000, h: 1414 }, { paper: st.paper }); });
    drawTpls();
    this.bindCover(body, st);
    this.bindDesign(body, st);
    body.addEventListener('click', (e) => {
      const ty = e.target.closest('[data-type]');
      if (ty) {
        st.type = ty.dataset.type; body.querySelectorAll('[data-type]').forEach((x) => x.classList.toggle('on', x === ty));
        body.querySelector('.blank-only').style.display = st.type === 'blank' ? '' : 'none';
        const def = NOTEBOOK_TYPES.find((x) => x.id === st.type);
        if (def?.cover) { st.design = def.cover; body.querySelectorAll('[data-design]').forEach((x) => x.classList.toggle('on', x.dataset.design === st.design)); }
      }
      const t = e.target.closest('[data-tpl]'); const p = e.target.closest('[data-paper]');
      if (t) { st.tpl = t.dataset.tpl; body.querySelectorAll('[data-tpl]').forEach((x) => x.classList.toggle('on', x === t)); }
      if (p) { st.paper = p.dataset.paper; body.querySelectorAll('[data-paper]').forEach((x) => x.classList.toggle('on', x === p)); drawTpls(); }
      const o = e.target.closest('[data-or]'); if (o) { st.orient = o.dataset.or; body.querySelectorAll('[data-or]').forEach((x) => x.classList.toggle('on', x === o)); }
    });
    const ok = await dialog({ title: 'Yeni defter', body, buttons: [{ label: 'Vazgeç', value: false }, { label: 'Oluştur', value: true, primary: true }] });
    if (!ok) return;
    const titleText = body.querySelector('[name=title]').value.trim();
    if (st.type === 'ajanda') return this.newPlannerDialog({ title: titleText, cover: st.cover, design: st.design, photo: st.photo, orient: st.orient });
    const typeDef = NOTEBOOK_TYPES.find((x) => x.id === st.type);
    const { nb, pages } = newNotebook({
      title: titleText || (st.type === 'blank' ? 'Yeni defter' : typeDef.name), cover: st.cover, defaultTemplate: st.type === 'blank' ? st.tpl : 'lined',
      paper: st.paper, pages: 3, orient: st.orient, type: st.type, coverDesign: st.design,
    });
    if (st.design === 'photo' && st.photo) nb.coverImage = st.photo;
    if (this.folder && this.folder !== 'all') nb.folderId = this.folder;
    await db.saveAll(nb, pages);
    this.lib.classList.remove('active');
    await this.editor.open(nb, pages, 0);
    toast(`${nb.title}: ${pages.length} sayfa hazır ✨`);
  }

  async newPlannerDialog(pre = {}) {
    const now = new Date();
    const defYear = now.getMonth() >= 9 ? now.getFullYear() + 1 : now.getFullYear();
    const st = { cover: pre.cover || '#b9a7f5', paper: 'white', orient: pre.orient || 'portrait', layout: 'classic', design: pre.design || 'floral', photo: pre.photo };
    const years = [defYear - 1, defYear, defYear + 1, defYear + 2];
    const body = el(`<form class="form" onsubmit="return false">
      <label>Ajanda adı <input name="title" placeholder="${defYear} Ajandam" maxlength="60" value="${esc(pre.title || '')}"></label>
      <label>Yıl <select name="year">${years.map((y) => `<option ${y === defYear ? 'selected' : ''}>${y}</option>`).join('')}</select></label>
      <div class="lbl">Ajanda düzeni</div>
      <div class="layout-cards">
        <button type="button" data-lay="classic" class="on"><b>Klasik</b><small>Yıllık bakış, 12 ay, haftalık sayfalar. Günlük sayfayı istediğin gün eklersin.</small></button>
        <button type="button" data-lay="monthly"><b>Sadece aylık</b><small>Her ay tek, geniş sayfa: hangi günde ne var, kısaca yazarsın. Günlük sayfa isteğe bağlı.</small></button>
      </div>
      <div class="lbl">Sayfa yönü</div>
      <div class="orient"><button type="button" data-or="portrait" class="on"><i style="width:28px;height:40px"></i>Dikey</button><button type="button" data-or="landscape"><i style="width:40px;height:28px"></i>Yatay</button></div>
      <div class="lbl">Kapak</div>${this.designPicker(st.design)}${this.coverPicker(st.cover)}
      <div class="lbl">İçinde olacaklar</div>
      <div class="checks">
        <label class="chk"><input type="checkbox" checked disabled> Kapak, yıllık bakış ve 12 aylık takvim (resmî tatiller işaretli)</label>
        <label class="chk"><input type="checkbox" name="goals" checked> Yıllık hedefler sayfası</label>
        <label class="chk weekly-row"><input type="checkbox" name="weekly" checked> Haftalık sayfalar (yaklaşık 53 sayfa)</label>
        <label class="chk"><input type="checkbox" name="daily"> Bütün günlük sayfalar (365 sayfa)</label>
        <small class="muted">Günlük sayfaları baştan eklemezsen de olur: takvimde bir güne dokununca o günün sayfası oluşur.</small>
      </div>
      <label>Not sayfası sayısı <input name="notes" type="number" min="0" max="50" value="6"></label>
      <div class="lbl">Hafta başlangıcı</div>
      <div class="seg"><button type="button" data-ws="1" class="on">Pazartesi</button><button type="button" data-ws="0">Pazar</button></div>
      <p class="muted small yrnote"></p>
    </form>`);
    let ws = 1;
    const note = () => { const y = +body.querySelector('[name=year]').value; body.querySelector('.yrnote').textContent = hasReligiousData(y) ? '' : `Not: ${y} için dinî bayram tarihleri henüz uygulamada yok; sabit resmî tatiller işaretlenir.`; };
    note(); body.querySelector('[name=year]').addEventListener('change', note);
    this.bindCover(body, st);
    this.bindDesign(body, st);
    if (st.orient === 'landscape') body.querySelectorAll('[data-or]').forEach((x) => x.classList.toggle('on', x.dataset.or === 'landscape'));
    body.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ws]'); if (b) { ws = +b.dataset.ws; body.querySelectorAll('[data-ws]').forEach((x) => x.classList.toggle('on', x === b)); }
      const o = e.target.closest('[data-or]'); if (o) { st.orient = o.dataset.or; body.querySelectorAll('[data-or]').forEach((x) => x.classList.toggle('on', x === o)); }
      const l = e.target.closest('[data-lay]');
      if (l) {
        st.layout = l.dataset.lay; body.querySelectorAll('[data-lay]').forEach((x) => x.classList.toggle('on', x === l));
        body.querySelector('.weekly-row').style.display = st.layout === 'monthly' ? 'none' : '';
        if (st.layout === 'monthly' && st.orient === 'portrait') { st.orient = 'landscape'; body.querySelectorAll('[data-or]').forEach((x) => x.classList.toggle('on', x.dataset.or === 'landscape')); }
      }
    });
    const ok = await dialog({ title: 'Yeni ajanda', body, buttons: [{ label: 'Vazgeç', value: false }, { label: 'Ajandayı oluştur', value: true, primary: true }] });
    if (!ok) return;
    const year = +body.querySelector('[name=year]').value;
    const { nb, pages } = newPlanner({
      title: body.querySelector('[name=title]').value.trim() || `${year} Ajandam`, cover: st.cover, year, weekStart: ws,
      weekly: body.querySelector('[name=weekly]').checked, daily: body.querySelector('[name=daily]').checked,
      notes: Math.max(0, Math.min(50, +body.querySelector('[name=notes]').value || 0)), paper: st.paper,
      orient: st.orient, layout: st.layout, goals: body.querySelector('[name=goals]').checked, coverDesign: st.design,
    });
    if (st.design === 'photo' && st.photo) nb.coverImage = st.photo;
    if (this.folder && this.folder !== 'all') nb.folderId = this.folder;
    await db.saveAll(nb, pages);
    this.lib.classList.remove('active');
    await this.editor.open(nb, pages, 0);
    toast(`${pages.length} sayfalık ${year} ajandan hazır ✨`);
  }

  async cardMenu(anchor, id) {
    const nb = this.notebooks.find((n) => n.id === id);
    const box = el(`<div class="menu">
      <button data-m="open">Aç</button>
      <button data-m="pdf">${icon('pdf', 18)} PDF olarak indir</button>
      <button data-m="rename">Yeniden adlandır</button>
      <button data-m="cover">Kapak tasarımı</button>
      <button data-m="folder">${icon('pages', 18)} Klasöre taşı</button>
      <button data-m="dup">${icon('copy', 18)} Kopyasını oluştur</button>
      <button data-m="del" class="danger">${icon('trash', 18)} Sil</button></div>`);
    box.onclick = async (e) => {
      const m = e.target.closest('[data-m]')?.dataset.m; if (!m) return;
      closePopover();
      if (m === 'open') this.openNotebook(id);
      if (m === 'folder') this.moveToFolder(nb);
      if (m === 'pdf') this.exportNotebook(nb, await this.loadPages(nb));
      if (m === 'rename') {
        const body = el(`<form class="form" onsubmit="return false"><label>Yeni ad <input name="t" value="${esc(nb.title)}" maxlength="60"></label></form>`);
        const ok = await dialog({ title: 'Yeniden adlandır', body, buttons: [{ label: 'Vazgeç', value: false }, { label: 'Kaydet', value: true, primary: true }] });
        if (ok) { nb.title = body.querySelector('input').value.trim() || nb.title; nb.updatedAt = Date.now(); await db.putNotebook(nb); this.refresh(); }
      }
      if (m === 'cover') {
        const st = { cover: nb.cover, design: nb.coverDesign || 'solid', photo: nb.coverImage };
        const body = el(`<div class="form">${this.designPicker(st.design)}${this.coverPicker(nb.cover)}</div>`);
        this.bindCover(body, st); this.bindDesign(body, st);
        const ok = await dialog({ title: 'Kapak', body, buttons: [{ label: 'Vazgeç', value: false }, { label: 'Kaydet', value: true, primary: true }] });
        if (ok) {
          if (st.design === 'photo' && !st.photo) st.design = 'solid';
          nb.cover = st.cover; nb.coverDesign = st.design; nb.updatedAt = Date.now();
          if (st.design === 'photo') nb.coverImage = st.photo; else delete nb.coverImage;
          await db.putNotebook(nb); this.refresh();
        }
      }
      if (m === 'dup') {
        const pages = await this.loadPages(nb);
        await this.saveImported({ ...nb, title: nb.title + ' (kopya)' }, pages, true);
        toast('Kopya oluşturuldu');
      }
      if (m === 'del') {
        const ok = await dialog({ title: 'Defter silinsin mi?', body: `<p><b>${esc(nb.title)}</b> ve içindeki bütün sayfalar bu cihazdan silinecek. Önce PDF olarak indirmeni öneririm.</p>`, buttons: [{ label: 'Vazgeç', value: false }, { label: 'Sil', value: true, danger: true }] });
        if (ok) { await db.deleteNotebook(id); this.refresh(); toast('Defter silindi'); }
      }
    };
    popover(anchor, box);
  }

  // ---- Toplu seçim (kitaplık) ----
  setLibSelect(on) {
    this.libSelecting = on; this.libSel = new Set();
    this.lib.classList.toggle('selecting', on);
    this.lib.querySelector('[data-a=libselect]').textContent = on ? 'Bitti' : 'Seç';
    this.updateLibSelection();
  }
  visibleCardIds() { return [...this.lib.querySelectorAll('.card')].map((c) => c.dataset.nb); }
  libSelectAll() {
    const ids = this.visibleCardIds(); const all = ids.length && ids.every((id) => this.libSel.has(id));
    this.libSel = new Set(all ? [] : ids); this.updateLibSelection();
  }
  updateLibSelection() {
    const sel = this.libSel || new Set();
    this.lib.querySelectorAll('.card').forEach((c) => c.classList.toggle('picked', sel.has(c.dataset.nb)));
    const n = sel.size;
    this.lib.querySelector('.lib-count').textContent = `${n} defter seçili`;
    const ids = this.visibleCardIds();
    this.lib.querySelector('[data-a=liball]').textContent = ids.length && ids.every((id) => sel.has(id)) ? 'Seçimi kaldır' : 'Tümünü seç';
    this.lib.querySelector('[data-a=libdl]').disabled = !n; this.lib.querySelector('[data-a=libdel]').disabled = !n;
  }
  // iPad'de paylaşım menüsü ("Dosyalar'a kaydet"), değilse indirme
  async saveFile(bytes, name, mime, title) {
    const file = new File([bytes], name, { type: mime });
    if (navigator.canShare?.({ files: [file] }) && /iPad|iPhone|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document) {
      const choice = await dialog({ title: title || 'Dosya hazır', body: `<p><b>${esc(name)}</b> (${(bytes.length / 1048576).toFixed(1)} MB)</p><p class="muted">Bu dosyayı sonra <b>Yükle</b> ile geri yüklersen bütün yazıların düzenlenebilir hâlde gelir.</p>`,
        buttons: [{ label: 'İndir', value: 'dl' }, { label: 'Paylaş / Dosyalar\'a kaydet', value: 'share', primary: true }] });
      if (choice === 'share') { try { await navigator.share({ files: [file], title: name }); } catch (e) { if (e.name !== 'AbortError') downloadBytes(bytes, name); } return; }
      if (choice !== 'dl') return;
    }
    const blob = new Blob([bytes], { type: mime }); const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    toast('İndirildi');
  }
  async exportSelected() {
    const ids = [...(this.libSel || [])]; if (!ids.length) return;
    const nbs = this.notebooks.filter((n) => ids.includes(n.id));
    const totalPages = nbs.reduce((s, n) => s + n.pageIds.length, 0);
    const prog = progressDialog(`${nbs.length} defter hazırlanıyor`);
    try {
      const files = []; const used = new Set(); let done = 0;
      for (const nb of nbs) {
        const pages = await this.loadPages(nb);
        const bytes = await exportPdf(nb, pages, (i) => prog.set(done + i, totalPages, `${nb.title}: ${i} / ${pages.length} sayfa`));
        done += pages.length;
        let base = safeFileName(nb.title), name = base + '.pdf', k = 2;
        while (used.has(name)) name = `${base} (${k++}).pdf`;
        used.add(name); files.push({ name, bytes });
      }
      prog.close();
      const stamp = new Date().toISOString().slice(0, 10);
      if (files.length === 1) await this.saveFile(files[0].bytes, files[0].name.replace('.pdf', ` ${stamp}.pdf`), 'application/pdf', 'PDF hazır');
      else await this.saveFile(makeZip(files), `Fairy Notebook ${stamp} (${files.length} defter).zip`, 'application/zip', `${files.length} defter hazır`);
      this.setLibSelect(false);
    } catch (e) { prog.close(); console.error(e); dialog({ title: 'İndirilemedi', body: `<p>${esc(e.message)}</p>` }); }
  }
  async deleteSelected() {
    const ids = [...(this.libSel || [])]; if (!ids.length) return;
    const ok = await dialog({ title: `${ids.length} defter silinsin mi?`, body: '<p>Seçili defterler ve içindeki bütün sayfalar bu cihazdan silinecek. Önce <b>İndir</b> ile yedek almanı öneririm.</p>',
      buttons: [{ label: 'Vazgeç', value: false }, { label: `${ids.length} defteri sil`, value: true, danger: true }] });
    if (!ok) return;
    for (const id of ids) await db.deleteNotebook(id);
    this.setLibSelect(false); this.refresh(); toast(`${ids.length} defter silindi`);
  }
  // ---- Toplu yükleme: birden fazla PDF ve/veya ZIP ----
  async importFiles(files) {
    const prog = progressDialog('Dosyalar açılıyor');
    try {
      const pdfs = [];
      for (const f of files) {
        const bytes = new Uint8Array(await f.arrayBuffer());
        const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b;
        if (isZip) for (const z of await readZip(bytes)) { if (/\.pdf$/i.test(z.name)) pdfs.push({ name: z.name.split('/').pop(), bytes: z.bytes }); }
        else pdfs.push({ name: f.name, bytes });
      }
      if (!pdfs.length) { prog.close(); return dialog({ title: 'PDF bulunamadı', body: '<p>Seçilen dosyalarda PDF yok.</p>' }); }
      const entries = [];
      for (let i = 0; i < pdfs.length; i++) {
        prog.set(i, pdfs.length, `İnceleniyor: ${pdfs[i].name}`);
        let data = null; try { data = await findEmbeddedData(pdfs[i].bytes); } catch (e) { console.warn(e); }
        entries.push({ ...pdfs[i], data });
      }
      const existing = new Set((await db.listNotebooks()).map((n) => n.id));
      const dups = entries.filter((e) => e.data && existing.has(e.data.notebook.id));
      let policy = 'copy';
      if (dups.length) {
        prog.close();
        policy = await dialog({ title: `${dups.length} defter bu cihazda zaten var`, body: `<p>${dups.map((d) => esc(d.data.notebook.title)).join(', ')}</p><p class="muted">Ne yapayım?</p>`,
          buttons: [{ label: 'Vazgeç', value: null }, { label: 'Atla', value: 'skip' }, { label: 'Kopya olarak ekle', value: 'copy' }, { label: 'Yüklenenle değiştir', value: 'replace', primary: true }] });
        if (!policy) return;
      }
      const prog2 = dups.length ? progressDialog('Yükleniyor') : prog;
      let added = 0, lastId = null;
      for (let i = 0; i < entries.length; i++) {
        const en = entries[i]; prog2.set(i, entries.length, `Yükleniyor: ${en.name}`);
        if (en.data) {
          const nb = en.data.notebook; const isDup = existing.has(nb.id);
          if (isDup && policy === 'skip') continue;
          if (isDup && policy === 'replace') await db.deleteNotebook(nb.id);
          const saved = await this.saveImported(nb, en.data.pages, isDup && policy === 'copy');
          lastId = saved.id; added++;
        } else {
          const pages = await pdfToPages(en.bytes, (k, n) => prog2.set(i + k / Math.max(1, n), entries.length, `Sayfalar hazırlanıyor: ${en.name}`));
          const { nb } = newNotebook({ title: en.name.replace(/\.pdf$/i, ''), cover: COVER_COLORS[4], defaultTemplate: 'lined' });
          nb.pageIds = pages.map((p) => p.id);
          if (this.folder && this.folder !== 'all') nb.folderId = this.folder;
          await db.saveAll(nb, pages); lastId = nb.id; added++;
        }
      }
      prog2.close();
      await this.refresh();
      if (added === 1 && lastId) { toast('Defter yüklendi; yazmaya devam edebilirsin ✨'); return this.openNotebook(lastId); }
      toast(`${added} defter yüklendi ✨`);
    } catch (e) {
      prog.close(); console.error(e);
      dialog({ title: 'Yüklenemedi', body: `<p>${esc(e.message || String(e))}</p>` });
    }
  }
  async importPdf(file) { return this.importFiles([file]); }

  async exportNotebook(nb, pages) {
    const prog = progressDialog('PDF hazırlanıyor');
    try {
      const bytes = await exportPdf(nb, pages, (i, n) => prog.set(i, n));
      prog.close();
      const name = safeFileName(nb.title) + ' ' + new Date().toISOString().slice(0, 10) + '.pdf';
      const file = new File([bytes], name, { type: 'application/pdf' });
      // iPad'de paylaşım menüsü "Dosyalar'a Kaydet" seçeneğini verir
      if (navigator.canShare?.({ files: [file] }) && /iPad|iPhone|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document) {
        const choice = await dialog({ title: 'PDF hazır', body: `<p><b>${esc(name)}</b> (${(bytes.length / 1048576).toFixed(1)} MB)</p><p class="muted">Bu PDF'i sonra <b>Yükle</b> ile geri yüklersen bütün yazıların düzenlenebilir hâlde gelir.</p>`,
          buttons: [{ label: 'İndir', value: 'dl' }, { label: 'Paylaş / Dosyalar\'a kaydet', value: 'share', primary: true }] });
        if (choice === 'share') { try { await navigator.share({ files: [file], title: nb.title }); } catch (e) { if (e.name !== 'AbortError') downloadBytes(bytes, name); } return; }
        if (choice !== 'dl') return;
      }
      downloadBytes(bytes, name);
      toast('PDF indirildi');
    } catch (e) {
      prog.close(); console.error(e); dialog({ title: 'PDF oluşturulamadı', body: `<p>${esc(e.message)}</p>` });
    }
  }

  async saveImported(nb, pages, asCopy) {
    const copy = JSON.parse(JSON.stringify({ nb, pages }));
    if (asCopy) {
      copy.nb.id = uid();
      copy.pages.forEach((p) => { p.id = uid(); });
      if (!copy.nb.title.endsWith('(kopya)')) copy.nb.title += ' (yüklenen)';
    }
    copy.nb.pageIds = copy.pages.map((p) => p.id);
    copy.nb.updatedAt = Date.now();
    await db.saveAll(copy.nb, copy.pages);
    this.refresh();
    return copy.nb;
  }

  showHelp() {
    dialog({ title: 'İpuçları', body: `<ul class="help">
      <li><b>Kalem kutusu:</b> bir kaleme dokun, seç. Seçili kaleme tekrar dokun: tür, kalınlık ve renk değiştir.</li>
      <li><b>Apple Pencil ile yaz, parmakla gez:</b> bir parmakla kaydır, iki parmakla yakınlaştır.</li>
      <li><b>İki parmakla dokun:</b> geri al. <b>Üç parmakla dokun:</b> yinele.</li>
      <li><b>Sayfa değiştir:</b> sayfa ekrana sığmışken parmağınla hızlıca sağa/sola kaydır ya da alttaki oklar.</li>
      <li><b>Düz çizgi ve şekiller:</b> çizimin sonunda kalemi yarım saniye beklet. Çizgi dümdüz olur; daire, dikdörtgen, üçgen, kalp, yıldız ve baklava düzgün şekle dönüşür.</li>
      <li><b>Ezber bandı:</b> bant aracını seç, yazının üstüne sürükle. Banda dokununca açılır, tekrar dokununca kapanır.</li>
      <li><b>Daire çizerek seç:</b> kalemle yazının etrafına daire çiz ve kalemi yarım saniye beklet; yazı seçilir.</li>
      <li><b>Şekil aracı:</b> şekil düğmesine iki kez dokun, şekli seç; sayfada sürükleyerek çiz. "İçini doldur" ile renkli olur.</li>
      <li><b>Kilitle:</b> sticker ya da notu seç → Kilitle. Açmak için El aracıyla dokun → Kilidi aç.</li>
      <li><b>Klavyeyle yazı:</b> T aracını seç, sayfada yazmak istediğin yere dokun. Arka planı yoktur; seçince renk ve boyut değişir.</li>
      <li><b>El aracındayken</b> Apple Pencil ile boş bir yere yazmaya başlarsan kendiliğinden kaleme geçer.</li>
      <li><b>Etiketler:</b> etiket düğmesinde 7 biçim, 12 renk ve hazır etiketler (ÖNEMLİ, TOPLANTI, DOĞUM GÜNÜ…) var.</li>
      <li><b>Karalayarak sil:</b> bir yazının üzerine zikzak çiz, yazı silinir.</li>
      <li><b>Güzel yazma:</b> Kement ile yazıyı seç → <b>Güzelleştir</b>. Satır düzleşir, kelime aralıkları eşitlenir, çizgili sayfada çizgiye oturur.</li>
      <li><b>Ajanda:</b> sağdaki ay sekmelerine, takvimdeki günlere ve hafta numaralarına parmakla dokun; ilgili sayfaya gider. Olmayan günlük sayfa o an oluşur. Alttaki takvim düğmesi bugüne gider.</li>
      <li><b>Sticker, yapışkan not, bant, etiket:</b> ekledikten sonra El aracıyla taşı, köşeden büyüt, üstteki mor noktadan döndür. Seçili bir yazılı nota tekrar dokununca klavye açılır; istersen üstüne kalemle de yaz.</li>
      <li><b>Yedek ve taşıma:</b> ⋯ menüsü → PDF olarak indir. Bu PDF her yerde açılır; Fairy Notebook'a geri yüklenince yazıların düzenlenebilir gelir.</li>
      <li><b>Herhangi bir PDF:</b> <b>Yükle</b> ile açıp üzerine not alabilirsin.</li></ul>` });
  }
}

window.addEventListener('DOMContentLoaded', () => { window.fairy = new App(); });
