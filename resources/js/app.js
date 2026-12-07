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

/* وضعیت باز/بسته و ساعت کاری (۰ = شنبه) */
const now = new Date();
const dayIdx = (now.getDay() + 1) % 7;
$$('[data-day]').forEach((el) => el.classList.toggle('today', Number(el.dataset.day) === dayIdx));
const st = $('[data-status]');
if (st) {
  const hours = JSON.parse(st.dataset.hours);
  const [o, c] = hours[dayIdx];
  const h = now.getHours() + now.getMinutes() / 60;
  const open = h >= o && h < c;
  st.classList.toggle('closed', !open);
  st.lastElementChild.textContent = open ? `الان باز هستیم، تا ساعت ${fa(c)}` : `الان بسته‌ایم، از ساعت ${fa(hours[h < o ? dayIdx : (dayIdx + 1) % 7][0])} منتظرتان هستیم`;
}

/* شمارنده‌ی پایان سرو ویژه */
const sp = $('[data-special]');
if (sp) {
  const [hh, mm] = sp.dataset.until.split(':').map(Number);
  const out = $('[data-count]', sp);
  const tick = () => {
    const end = new Date(); end.setHours(hh, mm, 0, 0);
    let d = Math.max(0, end - new Date());
    const p = (n) => fa(String(Math.floor(n)).padStart(2, '0'));
    out.textContent = `${p(d / 3.6e6)}:${p((d / 6e4) % 60)}:${p((d / 1e3) % 60)}`;
  };
  tick(); setInterval(tick, 1000);
}

/* ناهار همکار: ساعت تحویل، مهر، ثبت */
const col = $('[data-colleague]');
if (col) {
  pressGroup($('[data-hours-pick]', col));
  const sg = $('[data-stamps]', col), n = Number(sg.dataset.count);
  $$('i', sg).forEach((el, i) => el.classList.toggle('on', i < n));
  $('[data-stamp-txt]', col).textContent = `${fa(n)} از ۱۰ مهر`;
  $('[data-colsubmit]', col).addEventListener('click', () => {
    const f = $('[data-colform]', col);
    if (!f.reportValidity()) return;
    if (!$('[aria-pressed="true"]', f)) return toast('ساعت تحویل را انتخاب کنید.');
    toast('سفارش ثبت شد و تا دم واحد می‌آید.');
  });
}
