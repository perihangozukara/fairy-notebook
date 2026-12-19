// Tabletteki kalıcı kayıt (IndexedDB). Defterler ve sayfalar ayrı tutulur.
const DB_NAME = 'fairy-notebook';
let dbp = null;

function open() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, 2);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains('notebooks')) db.createObjectStore('notebooks', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('pages')) {
        const s = db.createObjectStore('pages', { keyPath: 'id' });
        s.createIndex('nbId', 'nbId');
      }
      if (!db.objectStoreNames.contains('stickers')) db.createObjectStore('stickers', { keyPath: 'id' });
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}

function tx(store, mode, fn) {
  return open().then((db) => new Promise((res, rej) => {
    const t = db.transaction(store, mode);
    let out;
    Promise.resolve(fn(t)).then((v) => { out = v; });
    t.oncomplete = () => res(out);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error);
  }));
}
const req = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

export const db = {
  async listNotebooks() {
    return tx('notebooks', 'readonly', (t) => req(t.objectStore('notebooks').getAll()));
  },
  async getNotebook(id) { return tx('notebooks', 'readonly', (t) => req(t.objectStore('notebooks').get(id))); },
  async putNotebook(nb) { return tx('notebooks', 'readwrite', (t) => { t.objectStore('notebooks').put(nb); }); },
  async getPages(nbId) {
    return tx('pages', 'readonly', (t) => req(t.objectStore('pages').index('nbId').getAll(nbId)));
  },
  async putPage(page) { return tx('pages', 'readwrite', (t) => { t.objectStore('pages').put(page); }); },
  async putPages(pages) { return tx('pages', 'readwrite', (t) => { const s = t.objectStore('pages'); pages.forEach((p) => s.put(p)); }); },
  async deletePage(id) { return tx('pages', 'readwrite', (t) => { t.objectStore('pages').delete(id); }); },
  async saveAll(nb, pages) {
    return open().then((d) => new Promise((res, rej) => {
      const t = d.transaction(['notebooks', 'pages'], 'readwrite');
      t.objectStore('notebooks').put(nb);
      const s = t.objectStore('pages'); pages.forEach((p) => s.put({ ...p, nbId: nb.id }));
      t.oncomplete = () => res(); t.onerror = () => rej(t.error);
    }));
  },
  async listStickers() { return (await tx('stickers', 'readonly', (t) => req(t.objectStore('stickers').getAll()))).sort((a, b) => b.created - a.created); },
  async putSticker(st) { return tx('stickers', 'readwrite', (t) => { t.objectStore('stickers').put(st); }); },
  async deleteSticker(id) { return tx('stickers', 'readwrite', (t) => { t.objectStore('stickers').delete(id); }); },
  async deleteNotebook(id) {
    const pages = await this.getPages(id);
    return open().then((d) => new Promise((res, rej) => {
      const t = d.transaction(['notebooks', 'pages'], 'readwrite');
      t.objectStore('notebooks').delete(id);
      const s = t.objectStore('pages'); pages.forEach((p) => s.delete(p.id));
      t.oncomplete = () => res(); t.onerror = () => rej(t.error);
    }));
  },
};

// Tarayıcıdan kalıcı depolama izni iste (Safari'nin verileri silmesini zorlaştırır)
export async function requestPersistence() {
  try { if (navigator.storage?.persist) return await navigator.storage.persist(); } catch (e) { /* yok say */ }
  return false;
}
