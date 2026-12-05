V.floor = function () {
  return `<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px"><div><h1>نقشه میزها</h1><div class="sub">${fe ? 'میزها را بکشید تا جابه‌جا شوند؛ روی میز بزنید تا ویرایش شود' : 'روی هر میز بزنید تا جزئیات و QR را ببینید'}</div></div><div style="display:flex;gap:8px">${fe ? '<button class="btn g2" onclick="tEdit(0)">＋ میز جدید</button>' : ''}<button class="btn ${fe ? '' : 'g2'}" onclick="fe=!fe;R()">${fe ? '✓ پایان ویرایش' : '✏️ ویرایش چیدمان'}</button></div></div><div class="g c2"><div class="floor">${TABLES.map((t) => `<div class="tb ${fe ? 'ed ' : ''}s-${t[6]}" style="right:${t[1]}%;top:${(t[2] / 100) * 430}px;width:${t[3]}px;height:${t[4]}px;border-radius:${t[7] == 'c' ? '50%' : t[7] == 'x' ? '18px' : '14px'}" ${fe ? `onpointerdown="dgs(event,${t[0]})"` : `onclick="tInfo(${t[0]})"`}>${esc(t[9])}<small>${f(t[5])} نفر</small></div>`).join('')}</div>
<div class="cd" id="ti"><h3>راهنما</h3>${[
    ['ok', 'آزاد'],
    ['bad', 'در حال سرویس'],
    ['ac', 'رزرو'],
  ]
    .map(
      (x) =>
        `<div class="row"><span><i style="display:inline-block;width:14px;height:14px;border-radius:50%;background:var(--${x[0]});vertical-align:middle"></i> ${x[1]}</span></div>`,
    )
    .join(
      '',
    )}<p style="color:var(--mut)">هر میز یک QR یکتا دارد. مشتری اسکن می‌کند، منو را می‌بیند و سفارش مستقیم به آشپزخانه می‌رسد.</p></div></div>`;
};
