// Küçük arayüz yardımcıları: simgeler, bildirim, diyalog, açılır panel.
export const ICONS = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>',
  redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 000 12h3"/>',
  eraser: '<path d="M7 21h10"/><path d="M4.5 14.5l9-9a2 2 0 012.8 0l3.2 3.2a2 2 0 010 2.8L12 19H8.5l-4-4a.7.7 0 010-.5z"/><path d="M9 10l5 5"/>',
  lasso: '<path d="M12 4c5 0 9 2.2 9 5.5S17 15 12 15 3 12.8 3 9.5 7 4 12 4z" stroke-dasharray="3 3"/><path d="M6 14c-1 2 0 4 2 4s2 3 0 3"/>',
  hand: '<path d="M8 13V5.5a1.5 1.5 0 013 0V11"/><path d="M11 10.5V4.5a1.5 1.5 0 013 0V11"/><path d="M14 11V6.5a1.5 1.5 0 013 0V14a7 7 0 01-7 7h-.5a6 6 0 01-4.7-2.3L3 15.5a1.6 1.6 0 012.4-2L8 15"/>',
  sticker: '<path d="M14 21H8a5 5 0 01-5-5V8a5 5 0 015-5h8a5 5 0 015 5v6z"/><path d="M14 21v-3a4 4 0 014-4h3"/><circle cx="9" cy="10" r="1" fill="currentColor"/><circle cx="15" cy="10" r="1" fill="currentColor"/><path d="M9 14.5c1.5 1 3 1 4 .5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  pages: '<rect x="4" y="3" width="7" height="8" rx="1.5"/><rect x="13" y="3" width="7" height="8" rx="1.5"/><rect x="4" y="13" width="7" height="8" rx="1.5"/><rect x="13" y="13" width="7" height="8" rx="1.5"/>',
  more: '<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>',
  add: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/>',
  note: '<path d="M4 4h16v11l-5 5H4z"/><path d="M15 20v-5h5"/>',
  tape: '<path d="M3 9l14-4 4 10-14 4z"/><path d="M7 8l3 10M12 6.5l3 10"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8" r="1.5"/>',
  text: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/>',
  magic: '<path d="M4 20L16 8"/><path d="M14 6l2-2 4 4-2 2z"/><path d="M8 3v3M6.5 4.5h3M19 14v3M17.5 15.5h3"/>',
  palette: '<path d="M12 3a9 9 0 100 18c1 0 1.5-.8 1.5-1.6 0-1.2-1-1.6-1-2.8 0-1 .8-1.6 1.8-1.6H17a4 4 0 004-4c0-4.4-4-8-9-8z"/><circle cx="7.5" cy="11" r="1.2" fill="currentColor"/><circle cx="10" cy="7" r="1.2" fill="currentColor"/><circle cx="15" cy="7.5" r="1.2" fill="currentColor"/>',
  pdf: '<path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z"/><path d="M14 3v6h6M12 12v6M9 15l3 3 3-3"/>',
  upload: '<path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z"/><path d="M14 3v6h6M12 18v-6M9 15l3-3 3 3"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  book: '<path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3z"/><path d="M5 17a3 3 0 013-3h11"/>',
  front: '<rect x="8" y="8" width="12" height="12" rx="2" fill="currentColor" fill-opacity=".25"/><path d="M4 16V5a1 1 0 011-1h11"/>',
  back2: '<rect x="4" y="4" width="12" height="12" rx="2"/><path d="M20 8v11a1 1 0 01-1 1H8"/>',
  smooth: '<path d="M3 16c3-8 6-8 9 0s6 8 9 0"/>',
  today: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/><circle cx="12" cy="15" r="2" fill="currentColor"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  paste: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6"/>',
  mask: '<rect x="3" y="8" width="18" height="8" rx="2" fill="currentColor" fill-opacity=".35"/><path d="M6 12h3M11 12h7"/>',
  shape: '<rect x="3" y="11" width="9" height="9" rx="1.5"/><circle cx="16.5" cy="7.5" r="4.5"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
  unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 017.5-2"/>',
  fill: '<path d="M5 12l7-7 7 7-7 7z" fill="currentColor" fill-opacity=".3"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3"/>',
  wand: '<path d="M5 19L17 7"/><path d="M15 5l4 4"/><path d="M10 3l.8 1.7L12.5 5l-1.7.8L10 7.5l-.8-1.7L7.5 5l1.7-.3z" fill="currentColor"/><path d="M19 13l.6 1.2 1.4.3-1.4.5-.6 1.2-.5-1.2-1.4-.5 1.4-.3z" fill="currentColor"/>',
};
export const icon = (name, size = 22) =>
  `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`;

export function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let toastTimer;
export function toast(msg, ms = 2400) {
  let t = document.querySelector('.toast');
  if (!t) { t = el('<div class="toast"></div>'); document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

// Diyalog: buttons [{label, value, primary, danger}] → seçilen value döner
export function dialog({ title, body = '', buttons = [{ label: 'Tamam', value: true, primary: true }], onOpen }) {
  return new Promise((resolve) => {
    const wrap = el(`<div class="modal-wrap"><div class="modal" role="dialog" aria-modal="true">
      ${title ? `<h2>${esc(title)}</h2>` : ''}<div class="modal-body"></div><div class="modal-actions"></div></div></div>`);
    const bodyEl = wrap.querySelector('.modal-body');
    if (typeof body === 'string') bodyEl.innerHTML = body; else bodyEl.appendChild(body);
    const actions = wrap.querySelector('.modal-actions');
    const close = (v) => { wrap.classList.remove('show'); setTimeout(() => wrap.remove(), 180); resolve(v); };
    buttons.forEach((b) => {
      const btn = el(`<button class="btn ${b.primary ? 'primary' : ''} ${b.danger ? 'danger' : ''}">${esc(b.label)}</button>`);
      btn.onclick = () => close(typeof b.value === 'function' ? b.value(wrap) : b.value);
      actions.appendChild(btn);
    });
    wrap.addEventListener('pointerdown', (e) => { if (e.target === wrap) close(null); });
    document.body.appendChild(wrap);
    requestAnimationFrame(() => wrap.classList.add('show'));
    onOpen?.(wrap);
  });
}

// Bir düğmenin yanında açılan panel
let openPop = null;
export function popover(anchor, content, { onClose, className = '' } = {}) {
  closePopover();
  const pop = el(`<div class="popover ${className}"></div>`);
  if (typeof content === 'string') pop.innerHTML = content; else pop.appendChild(content);
  document.body.appendChild(pop);
  const r = anchor.getBoundingClientRect();
  const pr = pop.getBoundingClientRect();
  let left = Math.min(window.innerWidth - pr.width - 8, Math.max(8, r.left + r.width / 2 - pr.width / 2));
  let top = r.bottom + 8;
  if (top + pr.height > window.innerHeight - 8) top = Math.max(8, r.top - pr.height - 8);
  pop.style.left = left + 'px'; pop.style.top = top + 'px';
  const outside = (e) => { if (!pop.contains(e.target) && !anchor.contains(e.target)) closePopover(); };
  setTimeout(() => document.addEventListener('pointerdown', outside, true), 0);
  openPop = { pop, outside, onClose };
  requestAnimationFrame(() => pop.classList.add('show'));
  return pop;
}
export function closePopover() {
  if (!openPop) return;
  document.removeEventListener('pointerdown', openPop.outside, true);
  openPop.pop.remove(); openPop.onClose?.(); openPop = null;
}

export function progressDialog(title) {
  const wrap = el(`<div class="modal-wrap show"><div class="modal"><h2>${esc(title)}</h2>
    <div class="progress"><div class="bar"></div></div><p class="muted prog-txt">Hazırlanıyor…</p></div></div>`);
  document.body.appendChild(wrap);
  return {
    set(i, n, txt) { wrap.querySelector('.bar').style.width = (n ? (i / n) * 100 : 0) + '%'; wrap.querySelector('.prog-txt').textContent = txt || `${i} / ${n} sayfa`; },
    close() { wrap.remove(); },
  };
}
