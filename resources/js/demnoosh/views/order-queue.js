V.posq = function () {
  const G = [
    ['pending', 'منتظر تأیید'],
    ['preparing', 'در حال آماده‌سازی'],
    ['ready', 'آماده تحویل'],
    ['served', 'تحویل‌شده، منتظر پرداخت'],
  ];
  return `<div class="cd">${ptabs()}<div class="kd k4">${G.map(([s, h]) => `<div class="col"><h4>${h}</h4>${OQ.map((o, i) => (o.s == s ? `<div class="oc"><div class="row" style="border:0"><b>${esc(o.l)}</b><span class="tag t-${o.ch}">${{ qr: 'QR', on: 'آنلاین', in: 'صندوق' }[o.ch]}</span></div><ul>${o.it.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${o.a ? `<small>🛵 ${esc(o.a)}</small>` : ''}<div class="row" style="border:0"><b>${T(o.t)}</b><span class="tag" style="background:var(--${o.p ? 'ok' : 'bad'})">${o.p ? 'پرداخت شده' : 'پرداخت نشده'}</span></div><div style="display:flex;gap:6px;flex-wrap:wrap">${oacts(o, i)}</div></div>` : '')).join('')}</div>`).join('')}</div></div>`;
};
