V.pos = function () {
  if (ptab == 'q') return V.posq();
  const sum = cartTotal();
  return `<div class="pos"><div class="cd">${ptabs()}${shiftButton()}<div style="display:flex;gap:6px;flex-wrap:wrap">${Object.entries(
    CATS,
  )
    .map(
      ([k, v]) =>
        `<button class="chip ${cat == k ? 'on' : ''}" onclick="changeCatalog('pos',1,'${k}')">${esc(v)}</button>`,
    )
    .join('')}</div>
<div class="mg">${MENU.map((m, i) => (m[5] !== false && (cat == 'all' || m[2] == cat) ? `<button class="it" onclick="add(${m[4]},1)"><div class="e">${productIcon(m)}</div><b>${esc(m[0])}</b><span>${T(m[1])}</span><span id="qty-${m[4]}">${cart[m[4]] ? f(cart[m[4]].quantity) + "×" : ""}</span></button>` : '')).join('')}</div>${catalogPager('pos')}</div>
<div class="cd" style="position:sticky;top:12px;align-self:start"><h3>${tbl ? esc(TABLES.find(t => t[0] === tbl)?.[9] || '') : 'بیرون‌بر'} <select onchange="tbl=+this.value;R()" style="font:inherit;background:var(--bg);color:var(--ink);border:1px solid var(--ln);border-radius:8px;padding:4px">${TABLES.map((t) => `<option value="${t[0]}" ${t[0] == tbl ? 'selected' : ''}>${esc(t[9])}</option>`).join('')}<option value="0" ${tbl == 0 ? 'selected' : ''}>بیرون‌بر</option></select></h3>
<div id="cart-lines">${Object.values(cart).map(cartLine).join('')}</div>
<p id="cart-empty" ${Object.keys(cart).length ? 'hidden' : ''}>روی یک آیتم بزنید تا به سفارش اضافه شود</p>
<div class="row"><span>جمع</span><b id="cart-total">${T(sum)}</b></div><div class="row"><span>تخفیف</span><b class="up">${T(0)}</b></div><div class="row"><b>قابل پرداخت</b><b id="cart-payable">${T(sum)}</b></div>
<div class="seg">${[
    ['card', '💳 کارتخوان'],
    ['cash', '💵 نقد'],
    ['split', '✂️ تقسیم'],
  ]
    .map(
      (x) =>
        `<button class="chip ${pay == x[0] ? 'on' : ''}" style="justify-content:center" onclick="pay='${x[0]}';R()">${x[1]}</button>`,
    )
    .join('')}</div>
<button class="btn" style="width:100%" onclick="receipt(cartTotal(),0)">ثبت و چاپ فیش</button></div></div>`;
};
