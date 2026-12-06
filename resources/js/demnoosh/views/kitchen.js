V.kds = function () {
  const O = KO;
  return `<h1>آشپزخانه و بار</h1><div class="sub">سفارش‌های QR، آنلاین و صندوق در یک صف</div><div class="kd">${[
    'جدید',
    'در حال آماده‌سازی',
    'آماده تحویل',
  ]
    .map(
      (h, c) =>
        `<div class="col" ondragover="event.preventDefault()" ondrop="if(dg>=0){mv(dg,${c});dg=-1}"><h4>${h} <span class="tag t-in">${f(O.filter((o) => o[4] == c).length)}</span></h4>${O.filter(
          (o) => o[4] == c,
        )
          .map(
            (o) =>
              `<div class="oc" draggable="true" ondragstart="dg=${KO.indexOf(o)}" style="border-color:var(--${o[3] > 10 ? 'bad' : o[3] > 6 ? 'ac' : 'ok'})"><div class="row" style="border:0"><b>${esc(o[0])}</b><span class="tag t-${o[1]}">${{ qr: 'QR', on: 'آنلاین', in: 'صندوق' }[o[1]]}</span></div><ul>${o[2].map((x) => `<li>${esc(x)}</li>`).join('')}</ul><div class="row" style="border:0"><small>⏱ ${f(o[3])} دقیقه</small>${c < 2 ? `<button class="btn" style="padding:6px 12px" onclick="mv(${KO.indexOf(o)},${c + 1})">${c ? 'آماده شد' : 'شروع'}</button>` : `<button class="btn g2" style="padding:6px 12px" onclick="mv(${KO.indexOf(o)},3)">تحویل</button>`}</div></div>`,
          )
          .join('')}</div>`,
    )
    .join('')}</div>`;
};
