import '../css/app.css';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const fa = (n) => Number(n).toLocaleString('fa-IR');

function toast(msg) {
  const t = $('#toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.remove('show'), 2400);
}

/* انتخاب تکی برای دکمه‌های گروهی (روز، ساعت، محل نشستن) */
function pressGroup(group, onChange) {
  group.addEventListener('click', (e) => {
    const btn = e.target.closest('[aria-pressed]');
    if (!btn) return;
    $$('[aria-pressed]', group).forEach((b) => b.setAttribute('aria-pressed', b === btn));
    onChange?.(btn);
  });
}

/* منو: فیلتر دسته و جستجو */
const menu = $('[data-menu]');
if (menu) {
  let cat = 'all';
  const items = $$('[data-cat]', menu);
  const apply = () => {
    const q = ($('[data-search]')?.value || '').trim();
    items.forEach((el) => {
      const ok = (cat === 'all' || el.dataset.cat === cat) && el.textContent.includes(q);
      el.hidden = !ok;
    });
  };
  pressGroup($('[data-filters]'), (b) => { cat = b.dataset.filter; apply(); });
  $('[data-search]')?.addEventListener('input', apply);
}

/* رزرو: خلاصه‌ی زنده */
const reserve = $('[data-reserve]');
if (reserve) {
  const out = {};
  ['date', 'time', 'area'].forEach((k) => {
    const g = $(`[data-pick="${k}"]`, reserve);
    pressGroup(g, (b) => { out[k] = b.textContent.trim(); $(`[data-out="${k}"]`).textContent = out[k]; });
  });
  let ppl = 2;
  reserve.addEventListener('click', (e) => {
    const s = e.target.closest('[data-ppl]');
    if (!s) return;
    ppl = Math.min(12, Math.max(1, ppl + Number(s.dataset.ppl)));
    $$('[data-ppl-out]').forEach((el) => (el.textContent = `${fa(ppl)} نفر`));
  });
  $('[data-submit]', reserve).addEventListener('click', () => {
    if (!out.date || !out.time) return toast('روز و ساعت را انتخاب کنید.');
    toast('درخواست رزرو ثبت شد. تأیید با پیامک می‌آید.');
  });
}

/* منوی میز: سبد ساده */
const table = $('[data-table]');
if (table) {
  const cart = new Map();
  const bar = $('#cartbar');
  table.addEventListener('click', (e) => {
    const b = e.target.closest('[data-add]');
    if (!b) return;
    cart.set(b.dataset.add, (cart.get(b.dataset.add) || 0) + 1);
    const total = [...cart.entries()].reduce((a, [id, q]) => a + q * Number($(`[data-add="${id}"]`).dataset.price), 0);
    $('[data-cart-count]').textContent = fa([...cart.values()].reduce((a, b) => a + b, 0));
    $('[data-cart-total]').textContent = `${fa(total)} تومان`;
    bar.classList.add('show');
  });
}
