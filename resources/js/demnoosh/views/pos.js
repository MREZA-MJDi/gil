V.pos = function () {
  if (ptab == 'q') return V.posq();
  const list = MENU.filter((m) => cat == 'all' || m[2] == cat),
    ks = Object.keys(cart),
    sum = ks.reduce((s, k) => s + MENU[k][1] * cart[k], 0),
    dis = 0;
  return `<div class="pos"><div class="cd">${ptabs()}${shiftButton()}<div style="display:flex;gap:6px;flex-wrap:wrap">${Object.entries(
    CATS,
  )
    .map(
      ([k, v]) =>
        `<button class="chip ${cat == k ? 'on' : ''}" onclick="cat='${k}';R()">${esc(v)}</button>`,
    )
    .join('')}</div>
<div class="mg">${MENU.map((m, i) => (m[5] !== false && (cat == 'all' || m[2] == cat) ? `<button class="it" onclick="add(${i},1)"><div class="e">${productIcon(m)}</div><b>${esc(m[0])}</b><span>${T(m[1])}</span>${cart[i] ? `<div class="tag t-qr" style="margin-top:4px;display:inline-block">${f(cart[i])}×</div>` : ''}</button>` : '')).join('')}</div></div>
<div class="cd" style="position:sticky;top:12px;align-self:start"><h3>${tbl ? 'میز ' + f(tbl) : 'بیرون‌بر'} <select onchange="tbl=+this.value;R()" style="font:inherit;background:var(--bg);color:var(--ink);border:1px solid var(--ln);border-radius:8px;padding:4px">${TABLES.map((t) => `<option value="${t[0]}" ${t[0] == tbl ? 'selected' : ''}>${esc(t[9])}</option>`).join('')}<option value="0" ${tbl == 0 ? 'selected' : ''}>بیرون‌بر</option></select></h3>
${ks.length ? ks.map((k) => `<div class="row"><span>${MENU[k][3]} ${esc(MENU[k][0])}<br><small style="color:var(--mut)">${T(MENU[k][1] * cart[k])}</small></span><div class="st"><button onclick="add(${k},1)">+</button><b>${f(cart[k])}</b><button onclick="add(${k},-1)">−</button></div></div>`).join('') : '<div style="text-align:center;padding:40px 0;color:var(--mut)">روی یک آیتم بزنید تا به سفارش اضافه شود</div>'}
<div class="row"><span>جمع</span><b>${T(sum)}</b></div><div class="row"><span>تخفیف</span><b class="up">−${T(dis)}</b></div><div class="row" style="font-size:18px"><b>قابل پرداخت</b><b>${T(sum - dis)}</b></div>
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
<button class="btn" style="width:100%" onclick="receipt(${sum},${dis})">ثبت و چاپ فیش</button></div></div>`;
};
