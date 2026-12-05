const $ = (s) => document.querySelector(s),
  f = (n) => Math.round(n).toLocaleString('fa-IR'),
  T = (n) => f(n) + ' ' + esc($('meta[name="currency-label"]').content);
const toast = (t) => {
  const e = $('#ts');
  e.textContent = t;
  e.style.display = 'block';
  setTimeout(() => (e.style.display = 'none'), 2000);
};

const MENU = [],
  TABLES = [],
  CATS = { all: 'همه' };
let cart = {},
  cat = 'all',
  pay = 'card',
  tbl = 0,
  D = {},
  KO = [],
  OQ = [],
  dg = -1,
  fe = false,
  ptab = 'n',
  FS = {},
  FOK = null,
  rh = 19,
  rgn = 4;
function esc(value) {
  return String(value ?? '').replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ],
  );
}
function key() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('');
}

function productIcon(m) {
  return m[6]
    ? `<img src="${esc(m[6])}" alt="" style="max-width:100%;height:46px;object-fit:contain">`
    : '🍽';
}
