// Uygulamaya özel çizilmiş sticker'lar, süs bandı desenleri, yapışkan not ve etiket görünümleri.
const S = (body, vb = '0 0 100 100') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${body}</svg>`;
const OUT = 'stroke="#3b3550" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';

export const STICKERS = {
  'Sevimli': {
    heart: S(`<path d="M50 86 C18 64 8 46 14 30 C20 14 42 12 50 30 C58 12 80 14 86 30 C92 46 82 64 50 86Z" fill="#ff7e9d" ${OUT}/><ellipse cx="32" cy="34" rx="7" ry="4" fill="#fff" opacity=".7" transform="rotate(-30 32 34)"/>`),
    star: S(`<path d="M50 8 L61 36 L91 38 L68 57 L76 87 L50 70 L24 87 L32 57 L9 38 L39 36Z" fill="#ffd45c" ${OUT}/><circle cx="42" cy="50" r="3" fill="#3b3550"/><circle cx="58" cy="50" r="3" fill="#3b3550"/><path d="M44 60 Q50 65 56 60" fill="none" ${OUT}/>`),
    cloud: S(`<path d="M24 72 C10 72 8 54 20 50 C18 34 38 28 46 40 C52 26 76 28 76 46 C92 46 94 72 76 72Z" fill="#e8f1ff" ${OUT}/><circle cx="42" cy="56" r="3" fill="#3b3550"/><circle cx="60" cy="56" r="3" fill="#3b3550"/><ellipse cx="36" cy="63" rx="5" ry="3" fill="#ffb3c7"/><ellipse cx="66" cy="63" rx="5" ry="3" fill="#ffb3c7"/>`),
    rainbow: S(`<path d="M10 74 A40 40 0 0 1 90 74" fill="none" stroke="#ff8a8a" stroke-width="9"/><path d="M20 74 A30 30 0 0 1 80 74" fill="none" stroke="#ffd45c" stroke-width="9"/><path d="M30 74 A20 20 0 0 1 70 74" fill="none" stroke="#8fd6a8" stroke-width="9"/><path d="M39 74 A11 11 0 0 1 61 74" fill="none" stroke="#9ab8ff" stroke-width="8"/><ellipse cx="14" cy="78" rx="12" ry="8" fill="#fff" ${OUT}/><ellipse cx="86" cy="78" rx="12" ry="8" fill="#fff" ${OUT}/>`),
    bow: S(`<path d="M50 48 C34 30 12 30 14 46 C16 62 36 60 50 52Z M50 48 C66 30 88 30 86 46 C84 62 64 60 50 52Z" fill="#ffa9c6" ${OUT}/><path d="M46 54 L36 84 L46 78 L50 86 L54 78 L64 84 L54 54Z" fill="#ff8fb4" ${OUT}/><rect x="43" y="42" width="14" height="14" rx="5" fill="#ff7eaa" ${OUT}/>`),
    sparkle: S(`<path d="M50 6 C54 36 64 46 94 50 C64 54 54 64 50 94 C46 64 36 54 6 50 C36 46 46 36 50 6Z" fill="#c9b6ff" ${OUT}/><path d="M80 12 C81 20 84 23 92 24 C84 25 81 28 80 36 C79 28 76 25 68 24 C76 23 79 20 80 12Z" fill="#ffd45c"/>`),
    cat: S(`<path d="M22 40 L20 14 L40 28 Q50 25 60 28 L80 14 L78 40 Q86 56 78 70 Q66 86 50 86 Q34 86 22 70 Q14 56 22 40Z" fill="#ffd7a8" ${OUT}/><circle cx="38" cy="54" r="4" fill="#3b3550"/><circle cx="62" cy="54" r="4" fill="#3b3550"/><path d="M46 64 L50 67 L54 64" fill="none" ${OUT}/><ellipse cx="30" cy="64" rx="6" ry="3.5" fill="#ffadc0"/><ellipse cx="70" cy="64" rx="6" ry="3.5" fill="#ffadc0"/>`),
    bunny: S(`<ellipse cx="38" cy="26" rx="9" ry="22" fill="#fff" ${OUT}/><ellipse cx="62" cy="26" rx="9" ry="22" fill="#fff" ${OUT}/><ellipse cx="50" cy="64" rx="30" ry="26" fill="#fff" ${OUT}/><circle cx="40" cy="60" r="3.5" fill="#3b3550"/><circle cx="60" cy="60" r="3.5" fill="#3b3550"/><ellipse cx="50" cy="68" rx="4" ry="3" fill="#ff9fb8"/><ellipse cx="32" cy="70" rx="6" ry="3.5" fill="#ffc4d3"/><ellipse cx="68" cy="70" rx="6" ry="3.5" fill="#ffc4d3"/>`),
  },
  'Doğa': {
    flower: S(`${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="50" cy="28" rx="14" ry="20" fill="#ffb3d1" ${OUT} transform="rotate(${a} 50 50)"/>`).join('')}<circle cx="50" cy="50" r="12" fill="#ffd45c" ${OUT}/>`),
    tulip: S(`<path d="M50 56 L50 92" ${OUT}/><path d="M50 80 Q36 70 30 76 Q38 86 50 84" fill="#8fd6a8" ${OUT}/><path d="M30 26 L40 36 L50 22 L60 36 L70 26 L68 48 Q50 64 32 48Z" fill="#ff8a8a" ${OUT}/>`),
    leaf: S(`<path d="M20 82 C20 40 50 14 86 14 C86 52 60 82 20 82Z" fill="#9edb9b" ${OUT}/><path d="M22 80 Q50 50 76 24" fill="none" ${OUT}/>`),
    sun: S(`${Array.from({ length: 12 }, (_, i) => `<path d="M50 4 L50 18" ${OUT} transform="rotate(${i * 30} 50 50)"/>`).join('')}<circle cx="50" cy="50" r="24" fill="#ffd45c" ${OUT}/><circle cx="42" cy="48" r="3" fill="#3b3550"/><circle cx="58" cy="48" r="3" fill="#3b3550"/><path d="M42 57 Q50 63 58 57" fill="none" ${OUT}/>`),
    moon: S(`<path d="M64 10 A40 40 0 1 0 90 66 A32 32 0 1 1 64 10Z" fill="#fff0a8" ${OUT}/><circle cx="76" cy="26" r="3" fill="#ffd45c"/><circle cx="88" cy="44" r="2" fill="#ffd45c"/>`),
    butterfly: S(`<path d="M50 50 C30 18 8 22 12 42 C14 54 34 56 50 52Z M50 50 C70 18 92 22 88 42 C86 54 66 56 50 52Z" fill="#b9a7f5" ${OUT}/><path d="M50 52 C34 58 20 70 28 80 C36 88 48 72 50 58Z M50 52 C66 58 80 70 72 80 C64 88 52 72 50 58Z" fill="#ffb3d1" ${OUT}/><path d="M50 36 L50 76" stroke="#3b3550" stroke-width="5" stroke-linecap="round"/>`),
    mushroom: S(`<path d="M14 52 Q14 16 50 16 Q86 16 86 52Z" fill="#ff7b7b" ${OUT}/><circle cx="34" cy="34" r="6" fill="#fff"/><circle cx="58" cy="28" r="5" fill="#fff"/><circle cx="70" cy="42" r="5" fill="#fff"/><path d="M38 52 L36 84 Q50 90 64 84 L62 52Z" fill="#fff5e6" ${OUT}/>`),
    cherry: S(`<path d="M34 62 Q44 30 64 14 Q66 40 70 62" fill="none" ${OUT}/><path d="M64 14 Q78 12 84 22 Q72 26 64 14Z" fill="#8fd6a8" ${OUT}/><circle cx="32" cy="70" r="16" fill="#ff5d73" ${OUT}/><circle cx="70" cy="70" r="16" fill="#ff5d73" ${OUT}/><circle cx="26" cy="64" r="4" fill="#fff" opacity=".7"/>`),
  },
  'Ajanda': {
    check: S(`<circle cx="50" cy="50" r="40" fill="#8fd6a8" ${OUT}/><path d="M30 52 L44 66 L72 36" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`),
    important: S(`<path d="M50 8 L94 86 L6 86Z" fill="#ffd45c" ${OUT}/><path d="M50 36 L50 60" stroke="#3b3550" stroke-width="8" stroke-linecap="round"/><circle cx="50" cy="73" r="5" fill="#3b3550"/>`),
    pin: S(`<circle cx="50" cy="34" r="24" fill="#ff7b7b" ${OUT}/><circle cx="42" cy="26" r="6" fill="#fff" opacity=".7"/><path d="M50 58 L50 92" stroke="#3b3550" stroke-width="5" stroke-linecap="round"/>`),
    coffee: S(`<path d="M18 40 L74 40 L68 84 Q66 90 60 90 L32 90 Q26 90 24 84Z" fill="#f2e3d0" ${OUT}/><path d="M72 50 Q90 50 88 64 Q86 76 68 74" fill="none" ${OUT}/><path d="M34 30 Q30 22 36 16 M48 30 Q44 22 50 16 M62 30 Q58 22 64 16" fill="none" ${OUT}/><path d="M36 62 Q46 54 56 62" fill="none" ${OUT}/>`),
    cake: S(`<rect x="16" y="50" width="68" height="38" rx="8" fill="#ffd1dc" ${OUT}/><path d="M16 62 Q26 70 34 62 Q42 70 50 62 Q58 70 66 62 Q74 70 84 62" fill="none" stroke="#fff" stroke-width="5"/><rect x="46" y="28" width="8" height="22" rx="3" fill="#9ab8ff" ${OUT}/><path d="M50 12 Q58 20 50 26 Q42 20 50 12Z" fill="#ffb13b" ${OUT}/>`),
    book: S(`<path d="M10 22 Q30 14 50 24 L50 84 Q30 74 10 82Z" fill="#a9cdf5" ${OUT}/><path d="M90 22 Q70 14 50 24 L50 84 Q70 74 90 82Z" fill="#c8e0fa" ${OUT}/>`),
    plane: S(`<path d="M8 50 L92 14 L66 88 L50 60Z" fill="#fff" ${OUT}/><path d="M50 60 L92 14 L40 56" fill="#dfe7ff" ${OUT}/>`),
    gift: S(`<rect x="14" y="42" width="72" height="46" rx="6" fill="#b9a7f5" ${OUT}/><rect x="10" y="30" width="80" height="16" rx="5" fill="#cfc2ff" ${OUT}/><path d="M50 30 L50 88" stroke="#ffd45c" stroke-width="8"/><path d="M50 30 Q34 8 26 22 Q30 32 50 30 Q66 8 74 22 Q70 32 50 30Z" fill="#ffd45c" ${OUT}/>`),
  },
};

STICKERS['Günlük'] = {
  drop: S(`<path d="M50 8 C66 32 80 48 80 64 A30 30 0 0 1 20 64 C20 48 34 32 50 8Z" fill="#8fcfff" ${OUT}/><path d="M36 62 Q36 76 48 80" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`),
  music: S(`<path d="M38 70 V20 L80 12 V60" fill="none" ${OUT} stroke-width="5"/><ellipse cx="28" cy="72" rx="12" ry="9" fill="#b9a7f5" ${OUT}/><ellipse cx="70" cy="62" rx="12" ry="9" fill="#b9a7f5" ${OUT}/>`),
  dumbbell: S(`<rect x="12" y="34" width="12" height="32" rx="4" fill="#9fd8c8" ${OUT}/><rect x="76" y="34" width="12" height="32" rx="4" fill="#9fd8c8" ${OUT}/><rect x="24" y="42" width="8" height="16" rx="2" fill="#cfece4" ${OUT}/><rect x="68" y="42" width="8" height="16" rx="2" fill="#cfece4" ${OUT}/><path d="M32 50 H68" ${OUT} stroke-width="6"/>`),
  house: S(`<path d="M12 48 L50 14 L88 48" fill="none" ${OUT}/><path d="M20 44 V88 H80 V44" fill="#ffe0c2" ${OUT}/><rect x="42" y="60" width="16" height="28" rx="3" fill="#f6b38f" ${OUT}/><rect x="62" y="54" width="12" height="12" fill="#a9cdf5" ${OUT}/>`),
  bulb: S(`<path d="M50 10 A28 28 0 0 1 66 62 V72 H34 V62 A28 28 0 0 1 50 10Z" fill="#fff0a8" ${OUT}/><path d="M36 80 H64 M40 88 H60" ${OUT}/><path d="M44 56 L50 40 L56 56" fill="none" ${OUT}/>`),
  clock: S(`<circle cx="50" cy="52" r="36" fill="#fff" ${OUT}/><path d="M50 30 V52 L66 60" fill="none" ${OUT} stroke-width="4"/><path d="M22 18 L32 26 M78 18 L68 26" ${OUT}/>`),
  mail: S(`<rect x="10" y="24" width="80" height="54" rx="8" fill="#cfe3ff" ${OUT}/><path d="M12 28 L50 56 L88 28" fill="none" ${OUT}/><path d="M50 66 C40 58 38 52 42 48 C46 44 50 48 50 50 C50 48 54 44 58 48 C62 52 60 58 50 66Z" fill="#ff7e9d"/>`),
  camera: S(`<rect x="10" y="30" width="80" height="54" rx="10" fill="#e6dcff" ${OUT}/><path d="M34 30 L40 18 H60 L66 30" fill="#cfc2ff" ${OUT}/><circle cx="50" cy="57" r="16" fill="#fff" ${OUT}/><circle cx="50" cy="57" r="7" fill="#3b3550"/><circle cx="76" cy="42" r="3" fill="#ff7b7b"/>`),
};

// Türkiye ve millî günler (uygulamaya özel çizim)
const RED = '#e30a17';
const moonStar = (cx, cy, r, fill = '#fff', bg = RED) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/><circle cx="${cx + r * 0.25}" cy="${cy}" r="${r * 0.8}" fill="${bg}"/>` +
  `<path transform="translate(${cx + r * 0.95} ${cy}) rotate(-18) scale(${r / 40})" d="M0 -20 L5.9 -8.1 L19 -6.2 L9.5 3.1 L11.8 16.2 L0 10 L-11.8 16.2 L-9.5 3.1 L-19 -6.2 L-5.9 -8.1Z" fill="${fill}"/>`;
const badge = (text, sub, fill, ink = '#fff') => S(`<path d="M50 6 L60 14 L73 12 L78 24 L90 30 L87 43 L94 54 L86 64 L87 77 L74 81 L66 92 L54 88 L42 93 L33 83 L20 81 L19 68 L9 59 L15 47 L11 34 L23 28 L28 16 L41 15Z" fill="${fill}" ${OUT}/>` +
  `<circle cx="50" cy="50" r="31" fill="none" stroke="${ink}" stroke-width="2" stroke-dasharray="3 3"/><text x="50" y="${sub ? 50 : 57}" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="${text.length > 5 ? 15 : 20}" fill="${ink}">${text}</text>` +
  (sub ? `<text x="50" y="66" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="700" font-size="10" fill="${ink}">${sub}</text>` : ''));
STICKERS['Türkiye'] = {
  trflag: S(`<path d="M8 22 Q30 14 52 22 T96 22 V76 Q74 84 52 76 T8 76Z" fill="${RED}" ${OUT}/>${moonStar(40, 49, 17)}`),
  aystar: S(`<circle cx="50" cy="50" r="42" fill="${RED}" ${OUT}/>${moonStar(42, 50, 24)}`),
  d23: badge('23', 'NİSAN', '#ff9fb5'),
  d19: badge('19', 'MAYIS', '#7ec8ff'),
  d30: badge('30', 'AĞUSTOS', '#ffd45c', '#3b3550'),
  d29: badge('29', 'EKİM', RED),
  d10: S(`<path d="M50 10 C68 10 80 24 80 40 C80 60 62 70 56 92 L50 80 L44 92 C38 70 20 60 20 40 C20 24 32 10 50 10Z" fill="#2b2b33" ${OUT}/><text x="50" y="42" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="20" fill="#fff">10</text><text x="50" y="56" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="700" font-size="10" fill="#fff">KASIM</text>`),
  cay: S(`<path d="M34 26 Q28 46 36 58 Q30 72 34 88 H66 Q70 72 64 58 Q72 46 66 26Z" fill="#fff" fill-opacity=".85" ${OUT}/><path d="M36 44 Q34 52 38 58 Q33 70 36 84 H64 Q67 70 62 58 Q66 52 64 44Z" fill="#c2410c"/><ellipse cx="50" cy="90" rx="26" ry="6" fill="#f2e3d0" ${OUT}/><path d="M42 18 Q38 12 44 6 M56 18 Q52 12 58 6" fill="none" ${OUT}/>`),
  nazar: S(`<circle cx="50" cy="50" r="42" fill="#1e5bd6" ${OUT}/><circle cx="50" cy="50" r="28" fill="#fff"/><circle cx="50" cy="50" r="18" fill="#7cc7ff"/><circle cx="50" cy="50" r="9" fill="#111"/><circle cx="38" cy="36" r="5" fill="#fff" opacity=".7"/>`),
  simit: S(`<ellipse cx="50" cy="52" rx="40" ry="34" fill="#c8782f" ${OUT}/><ellipse cx="50" cy="52" rx="15" ry="11" fill="#fff" ${OUT}/>${Array.from({ length: 22 }, (_, i) => { const a = i * 0.29; return `<ellipse cx="${50 + Math.cos(a) * 28}" cy="${52 + Math.sin(a) * 23}" rx="2.4" ry="1.4" fill="#fff3d6" transform="rotate(${a * 57} ${50 + Math.cos(a) * 28} ${52 + Math.sin(a) * 23})"/>`; }).join('')}`),
  lale: S(`<path d="M50 54 L50 94" ${OUT}/><path d="M50 82 Q34 72 28 78 Q38 90 50 88 M50 76 Q64 64 72 70 Q64 82 50 84" fill="#5bb36d" ${OUT}/><path d="M32 22 Q40 34 50 16 Q60 34 68 22 Q74 46 50 60 Q26 46 32 22Z" fill="${RED}" ${OUT}/>`),
};
// Sihir ve büyü (genel temalı, uygulamaya özel çizim)
STICKERS['Sihirli'] = {
  wand: S(`<path d="M20 86 L62 44" stroke="#5a3a22" stroke-width="9" stroke-linecap="round"/><path d="M20 86 L30 76" stroke="#e8c36a" stroke-width="9" stroke-linecap="round"/><path d="M72 10 L77 25 L92 27 L80 37 L84 52 L72 44 L60 52 L64 37 L52 27 L67 25Z" fill="#ffd45c" ${OUT}/><circle cx="46" cy="22" r="3" fill="#c9b6ff"/><circle cx="90" cy="62" r="3" fill="#c9b6ff"/>`),
  hat: S(`<path d="M18 80 L48 10 Q56 30 70 40 L80 80Z" fill="#6a4bc4" ${OUT}/><ellipse cx="50" cy="82" rx="44" ry="10" fill="#5638a8" ${OUT}/><path d="M28 70 Q50 76 76 70" fill="none" stroke="#ffd45c" stroke-width="7"/><path d="M52 40 l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#ffd45c"/>`),
  crystal: S(`<circle cx="50" cy="44" r="32" fill="#b9e3ff" fill-opacity=".9" ${OUT}/><path d="M34 34 Q38 22 50 20" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M58 42 l2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1z" fill="#c9b6ff"/><path d="M24 92 L32 72 H68 L76 92Z" fill="#8a5a36" ${OUT}/>`),
  potion: S(`<path d="M42 10 H58 V32 Q80 42 80 64 A30 30 0 0 1 20 64 Q20 42 42 32Z" fill="#fff" fill-opacity=".8" ${OUT}/><path d="M22 62 Q36 54 50 62 T78 62 A28 28 0 0 1 22 62Z" fill="#9b6bff"/><circle cx="40" cy="74" r="4" fill="#fff" opacity=".8"/><circle cx="58" cy="68" r="3" fill="#fff" opacity=".8"/><rect x="38" y="6" width="24" height="9" rx="3" fill="#8a5a36" ${OUT}/>`),
  cauldron: S(`<ellipse cx="50" cy="42" rx="38" ry="10" fill="#7de07d" ${OUT}/><path d="M12 42 Q12 86 50 86 Q88 86 88 42" fill="#3b3550" ${OUT}/><path d="M24 86 L18 96 M76 86 L82 96" ${OUT}/><circle cx="40" cy="30" r="6" fill="#7de07d" ${OUT}/><circle cx="58" cy="22" r="4" fill="#7de07d" ${OUT}/>`),
  spellbook: S(`<rect x="16" y="14" width="64" height="76" rx="6" fill="#7a3b3b" ${OUT}/><rect x="80" y="18" width="8" height="68" fill="#f2e3d0" ${OUT}/><path d="M48 34 l6 13 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2z" fill="#e8c36a"/><path d="M22 20 H74 M22 84 H74" stroke="#e8c36a" stroke-width="3"/>`),
  owl: S(`<ellipse cx="50" cy="56" rx="32" ry="36" fill="#c69c6d" ${OUT}/><path d="M22 30 L30 14 L42 26 M78 30 L70 14 L58 26" fill="#c69c6d" ${OUT}/><circle cx="37" cy="44" r="12" fill="#fff" ${OUT}/><circle cx="63" cy="44" r="12" fill="#fff" ${OUT}/><circle cx="37" cy="44" r="5" fill="#3b3550"/><circle cx="63" cy="44" r="5" fill="#3b3550"/><path d="M46 56 L50 64 L54 56Z" fill="#ffb347" ${OUT}/><path d="M32 72 Q40 78 50 72 Q60 78 68 72" fill="none" stroke="#8a6440" stroke-width="3"/>`),
  candle: S(`<path d="M50 8 Q62 24 50 34 Q38 24 50 8Z" fill="#ffb347" ${OUT}/><rect x="36" y="36" width="28" height="48" rx="4" fill="#fff6df" ${OUT}/><path d="M40 36 Q42 48 40 52" fill="none" stroke="#f2d9a6" stroke-width="4"/><ellipse cx="50" cy="88" rx="26" ry="6" fill="#c9a36b" ${OUT}/>`),
  broom: S(`<path d="M80 12 L40 60" stroke="#8a5a36" stroke-width="7" stroke-linecap="round"/><path d="M42 54 L58 70 L30 94 Q14 90 10 80Z" fill="#e8c36a" ${OUT}/><path d="M38 66 L22 86 M46 72 L32 90" stroke="#b8902e" stroke-width="3"/><path d="M38 58 L54 74" stroke="#c0392b" stroke-width="6"/>`),
  scroll: S(`<path d="M22 22 H74 Q84 22 84 32 V70 Q84 80 74 80 H30" fill="#f3e4c2" ${OUT}/><path d="M22 22 Q12 22 12 32 Q12 42 22 42 H30 V80 Q30 90 20 90 Q10 90 10 80 V40" fill="#e8d3a4" ${OUT}/><path d="M40 38 H72 M40 50 H72 M40 62 H64" stroke="#9a6a1f" stroke-width="3" stroke-linecap="round"/>`),
  quill: S(`<path d="M86 8 Q52 16 34 52 Q28 64 26 74 Q40 70 50 60 Q78 36 86 8Z" fill="#fff" ${OUT}/><path d="M86 8 Q60 30 30 72" fill="none" stroke="#9a8fb8" stroke-width="2.5"/><path d="M30 72 L20 90" ${OUT}/><path d="M10 92 L28 84" stroke="#3b3550" stroke-width="3"/><ellipse cx="72" cy="88" rx="16" ry="6" fill="#3b3550"/><path d="M58 88 V74 H86 V88" fill="#3b3550" ${OUT}/>`),
  hourglass: S(`<rect x="22" y="8" width="56" height="10" rx="4" fill="#8a5a36" ${OUT}/><rect x="22" y="82" width="56" height="10" rx="4" fill="#8a5a36" ${OUT}/><path d="M30 18 H70 Q70 40 52 50 Q70 60 70 82 H30 Q30 60 48 50 Q30 40 30 18Z" fill="#e8f4ff" fill-opacity=".9" ${OUT}/><path d="M36 30 H64 Q60 40 50 46 Q40 40 36 30Z M34 80 Q38 66 50 62 Q62 66 66 80Z" fill="#f0c25a"/><path d="M50 46 V62" stroke="#f0c25a" stroke-width="2"/>`),
  moonstars: S(`<path d="M60 10 A38 38 0 1 0 90 62 A30 30 0 1 1 60 10Z" fill="#fff0a8" ${OUT}/><path d="M24 22 l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#c9b6ff"/><path d="M80 80 l2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1z" fill="#ffd45c"/>`),
};

export function stickerSvg(key) {
  for (const cat of Object.values(STICKERS)) if (cat[key]) return cat[key];
  return STICKERS['Sevimli'].star;
}

export const TAPE_PATTERNS = ['stripes', 'dots', 'grid', 'zigzag', 'plain', 'hearts'];
export const TAPE_COLORS = ['#f7a8c4', '#b9a7f5', '#9fd8c8', '#ffd28a', '#a9cdf5', '#c7d59a'];

export function tapeSvg(pattern, color, w = 300, h = 60) {
  const light = 'rgba(255,255,255,0.55)';
  let pat = '';
  if (pattern === 'stripes') pat = `<pattern id="p" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="18" fill="${light}"/></pattern>`;
  else if (pattern === 'dots') pat = `<pattern id="p" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="9" cy="9" r="3.4" fill="${light}"/></pattern>`;
  else if (pattern === 'grid') pat = `<pattern id="p" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0 L0 0 0 16" fill="none" stroke="${light}" stroke-width="2"/></pattern>`;
  else if (pattern === 'zigzag') pat = `<pattern id="p" width="24" height="16" patternUnits="userSpaceOnUse"><path d="M0 12 L6 4 L12 12 L18 4 L24 12" fill="none" stroke="${light}" stroke-width="3"/></pattern>`;
  else if (pattern === 'hearts') pat = `<pattern id="p" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M13 20 C5 14 4 9 7 7 C10 5 12 7 13 9 C14 7 16 5 19 7 C22 9 21 14 13 20Z" fill="${light}"/></pattern>`;
  const edge = (x) => Array.from({ length: Math.ceil(h / 8) + 1 }, (_, i) => `${x + (i % 2 ? 4 : 0)},${i * 8}`).join(' ');
  const body = `M4 0 L${w - 4} 0 L${w} 6 L${w - 4} 12 L${w} 18 L${w - 4} 24 L${w} 30 L${w - 4} 36 L${w} 42 L${w - 4} 48 L${w} 54 L${w - 4} ${h} L4 ${h} L0 54 L4 48 L0 42 L4 36 L0 30 L4 24 L0 18 L4 12 L0 6Z`;
  void edge;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><defs>${pat}<clipPath id="c"><path d="${body}"/></clipPath></defs><g clip-path="url(#c)" opacity="0.82"><rect width="${w}" height="${h}" fill="${color}"/>${pat ? `<rect width="${w}" height="${h}" fill="url(#p)"/>` : ''}</g></svg>`;
}

export const STICKY_COLORS = ['#fff2a8', '#ffd1dc', '#cdeccd', '#cfe3ff', '#e6dcff', '#ffe0c2', '#ffffff', '#ffb3a7', '#b8f0e6', '#f5e6c8'];
export const STICKY_STYLES = [
  { id: 'classic', name: 'Klasik' }, { id: 'lined', name: 'Çizgili' }, { id: 'grid', name: 'Kareli' }, { id: 'card', name: 'Kart' },
  { id: 'torn', name: 'Yırtık' }, { id: 'pinned', name: 'Raptiyeli' }, { id: 'taped', name: 'Bantlı' }, { id: 'round', name: 'Yuvarlak' },
];
export function stickySvg(color, w, h, style = 'classic') {
  const shade = 'rgba(0,0,0,0.10)', line = 'rgba(60,50,90,0.18)';
  let body = '', extra = '';
  if (style === 'round') {
    body = `<ellipse cx="${w / 2}" cy="${h / 2}" rx="${w / 2 - 2}" ry="${h / 2 - 2}" fill="${color}"/>`;
    extra = `<ellipse cx="${w / 2}" cy="${h / 2}" rx="${w / 2 - 12}" ry="${h / 2 - 12}" fill="none" stroke="${line}" stroke-width="2" stroke-dasharray="6 6"/>`;
  } else if (style === 'torn') {
    let d = `M0 14`; for (let x = 0; x <= w; x += 14) d += ` L${x} ${x % 28 ? 4 : 14}`;
    body = `<path d="${d} L${w} ${h} L0 ${h}Z" fill="${color}"/>`;
    for (let y = 60; y < h - 10; y += 36) extra += `<path d="M14 ${y} H${w - 14}" stroke="${line}" stroke-width="2"/>`;
  } else {
    body = style === 'classic'
      ? `<path d="M0 0 H${w} V${h - 26} L${w - 26} ${h} H0Z" fill="${color}"/><path d="M${w} ${h - 26} L${w - 26} ${h - 26} L${w - 26} ${h}Z" fill="${shade}"/><rect width="${w}" height="10" fill="rgba(0,0,0,0.05)"/>`
      : `<rect width="${w}" height="${h}" rx="${style === 'card' ? 6 : 2}" fill="${color}"/>`;
    if (style === 'lined') for (let y = 56; y < h - 8; y += 34) extra += `<path d="M12 ${y} H${w - 12}" stroke="${line}" stroke-width="2"/>`;
    if (style === 'grid') { for (let y = 24; y < h; y += 24) extra += `<path d="M0 ${y} H${w}" stroke="${line}" stroke-width="1.2"/>`; for (let x = 24; x < w; x += 24) extra += `<path d="M${x} 0 V${h}" stroke="${line}" stroke-width="1.2"/>`; }
    if (style === 'card') {
      extra += `<path d="M0 46 H${w}" stroke="rgba(224,80,63,0.6)" stroke-width="2.5"/>`;
      for (let y = 80; y < h - 8; y += 32) extra += `<path d="M0 ${y} H${w}" stroke="rgba(90,140,210,0.35)" stroke-width="1.6"/>`;
    }
    if (style === 'pinned') extra += `<circle cx="${w / 2}" cy="16" r="11" fill="#ff6b6b" stroke="#3b3550" stroke-width="2"/><circle cx="${w / 2 - 3}" cy="13" r="3" fill="#fff" opacity=".7"/>`;
    if (style === 'taped') extra += `<rect x="${w / 2 - 48}" y="-6" width="96" height="30" fill="rgba(255,255,255,0.55)" stroke="rgba(0,0,0,0.06)" transform="rotate(-4 ${w / 2} 10)"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -8 ${w} ${h + 8}" preserveAspectRatio="none">${body}${extra}</svg>`;
}

export const LABEL_COLORS = ['#b9a7f5', '#f7a8c4', '#9fd8c8', '#ffd28a', '#a9cdf5', '#ff8a8a', '#7b61ff', '#e8453c', '#0f8a5f', '#2f7de1', '#ff9f0a', '#3b3550'];
export const LABEL_STYLES = [
  { id: 'tag', name: 'Etiket', w: 230, h: 58 }, { id: 'pill', name: 'Hap', w: 220, h: 56 }, { id: 'ribbon', name: 'Kurdele', w: 260, h: 60 },
  { id: 'flag', name: 'Bayrak', w: 240, h: 58 }, { id: 'bubble', name: 'Konuşma', w: 250, h: 110 }, { id: 'badge', name: 'Rozet', w: 140, h: 140 },
  { id: 'stamp', name: 'Damga', w: 240, h: 70 },
];
export const LABEL_TEXTS = ['ÖNEMLİ', 'YAPILACAK', 'TOPLANTI', 'RANDEVU', 'DOĞUM GÜNÜ', 'TATİL', 'SPOR', 'OKUL', 'İŞ', 'ALIŞVERİŞ', 'FATURA', 'HEDEF', 'BUGÜN', 'NOT', 'FİKİR', '✓ BİTTİ', '★ FAVORİ', 'ACİL', 'Yurtta sulh, cihanda sulh', 'Ne mutlu Türk\'üm diyene', '10 KASIM · Saygıyla', 'BAYRAM', 'MİLLÎ GÜN'];
export function labelSvg(color, w, h, style = 'tag') {
  const r = h / 2;
  let body;
  switch (style) {
    case 'pill': body = `<rect width="${w}" height="${h}" rx="${r}" fill="${color}"/>`; break;
    case 'ribbon': body = `<path d="M0 0 H${w} L${w - h * 0.35} ${r} L${w} ${h} H0 L${h * 0.35} ${r}Z" fill="${color}"/><path d="M${h * 0.35 + 8} 6 H${w - h * 0.35 - 8}" stroke="rgba(255,255,255,0.45)" stroke-width="2" stroke-dasharray="5 5"/>`; break;
    case 'flag': body = `<path d="M0 0 H${w} L${w - h * 0.35} ${r} L${w} ${h} H0Z" fill="${color}"/>`; break;
    case 'bubble': body = `<path d="M18 0 H${w - 18} Q${w} 0 ${w} 18 V${h * 0.72} Q${w} ${h * 0.8} ${w - 18} ${h * 0.8} H64 L34 ${h} L40 ${h * 0.8} H18 Q0 ${h * 0.8} 0 ${h * 0.72} V18 Q0 0 18 0Z" fill="${color}"/>`; break;
    case 'badge': {
      const pts = Array.from({ length: 24 }, (_, i) => { const a = (i * Math.PI) / 12, rr = i % 2 ? 0.92 : 1; return `${w / 2 + Math.cos(a) * (w / 2) * rr},${h / 2 + Math.sin(a) * (h / 2) * rr}`; }).join(' ');
      body = `<polygon points="${pts}" fill="${color}"/><ellipse cx="${w / 2}" cy="${h / 2}" rx="${w * 0.38}" ry="${h * 0.38}" fill="none" stroke="rgba(255,255,255,0.6)" stroke-width="3"/>`; break;
    }
    case 'stamp': body = `<rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="10" fill="rgba(255,255,255,0.7)" stroke="${color}" stroke-width="4"/><rect x="9" y="9" width="${w - 18}" height="${h - 18}" rx="6" fill="none" stroke="${color}" stroke-width="2" stroke-dasharray="6 4"/>`; break;
    default: body = `<path d="M${r} 0 H${w} V${h} H${r} L0 ${r}Z" fill="${color}"/><circle cx="${r * 0.9}" cy="${r}" r="${h * 0.12}" fill="#fff"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${body}</svg>`;
}
function textOn(color) {
  const n = parseInt(String(color).slice(1), 16); if (Number.isNaN(n)) return '#3b3550';
  const l = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return l > 0.68 ? '#3b3550' : '#ffffff';
}

// Öğe arka planının SVG'si (metinsiz). Metin ayrı çizilir.
export function itemBackgroundSvg(it) {
  switch (it.type) {
    case 'sticker': return stickerSvg(it.key);
    case 'tape': return tapeSvg(it.pattern, it.color, Math.round(it.w), Math.round(it.h));
    case 'sticky': return stickySvg(it.color, Math.round(it.w), Math.round(it.h), it.style);
    case 'label': return labelSvg(it.color, Math.round(it.w), Math.round(it.h), it.style);
    default: return null;
  }
}
export const svgUrl = (svg) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

// Metinli öğelerin yazı stili. center: dikey ortala, align: yatay hizalama
export function itemTextStyle(it) {
  if (it.type === 'sticky') {
    const st = it.style || 'classic';
    if (st === 'round') return { size: it.size || 26, color: '#3b3550', pad: 18, padLeft: 22, padRight: 22, weight: 500, center: true, align: 'center' };
    return { size: it.size || 26, color: '#3b3550', pad: 16, padTop: st === 'card' ? 10 : st === 'pinned' || st === 'taped' ? 34 : st === 'torn' ? 26 : 16, padLeft: 18, padRight: 18, weight: 500 };
  }
  if (it.type === 'label') {
    const st = it.style || 'tag';
    const color = st === 'stamp' ? it.color : textOn(it.color);
    const base = { size: it.size || (st === 'badge' ? 22 : 24), color, pad: 0, weight: 800, center: true, align: 'center', padLeft: 12, padRight: 12 };
    if (st === 'tag') return { ...base, padLeft: it.h * 0.78, align: 'left' };
    if (st === 'ribbon') return { ...base, padLeft: it.h * 0.42, padRight: it.h * 0.42 };
    if (st === 'flag') return { ...base, padLeft: 16, padRight: it.h * 0.42, align: 'left' };
    if (st === 'bubble') return { ...base, padBottom: it.h * 0.22, padLeft: 16, padRight: 16, weight: 700 };
    if (st === 'badge') return { ...base, padLeft: it.w * 0.16, padRight: it.w * 0.16 };
    if (st === 'stamp') return { ...base, padLeft: 16, padRight: 16 };
    return base;
  }
  if (it.type === 'text') return { size: it.size || 30, color: it.color || '#2b2b33', pad: 6, padLeft: 6, padRight: 6, weight: 500 };
  return null;
}
