V.res = function () {
  const R = D.res;
  return `<h1>رزرو میز</h1><div class="sub">شبکه زمانی امروز؛ ساعت ۱۰ تا ۲۴</div><div class="g c2"><div class="cd" style="overflow:auto"><div class="tl"><div class="h"></div>${Array.from({ length: 14 }, (_, i) => `<div class="h">${f(i + 10)}</div>`).join('')}${(
    D.rows || [1, 2, 4, 6, 8, 9, 11]
  )
    .map(
      (t, i) =>
        `<div style="grid-column:1;grid-row:${i + 2}"><b>میز ${f(t)}</b></div>` +
        R.filter((x) => x[0] == t)
          .map(
            (r) =>
              `<div style="grid-column:${r[1] - 8}/span ${r[2]};grid-row:${i + 2};padding:0"><div class="rv" style="width:100%">${esc(r[3])}</div></div>`,
          )
          .join(''),
    )
    .join('')}</div></div>
<div class="cd"><h3>رزرو جدید</h3><div class="seg" style="grid-template-columns:1fr 1fr"><input id="rn" class="chip" placeholder="نام مشتری"><input id="rp" class="chip" placeholder="شماره تماس (۰۹…)"><select id="rt" class="chip" style="grid-column:1/3">${(D.rows || [1, 2, 4, 6, 8, 9, 11]).map((t) => `<option value="${t}">میز ${f(t)}</option>`).join('')}</select></div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">${['۱۸:۰۰', '۱۹:۰۰', '۲۰:۰۰', '۲۱:۰۰'].map((x, i) => `<button class="chip rc2 ${i + 18 == rh ? 'on' : ''}" onclick="rh=${i + 18};document.querySelectorAll('.rc2').forEach((b,j)=>b.classList.toggle('on',j==${i}))">${x}</button>`).join('')}</div><div class="st" style="margin-bottom:12px">تعداد نفرات <button onclick="rg2(1)">+</button><b id="gn">${f(rgn)}</b><button onclick="rg2(-1)">−</button></div><button class="btn" style="width:100%" onclick="book()">ثبت رزرو</button></div></div>`;
};
