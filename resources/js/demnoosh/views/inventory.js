V.inv = function () {
  const I = D.inv;
  return `<h1>انبار و مواد اولیه</h1><button class="btn" onclick="ingredientForm()">ماده اولیه جدید</button><div class="sub">با هر فروش، مصرف از روی دستور پخت کم می‌شود</div><div class="g c3">${I.map(
    (x) => {
      const low = x[7] && x[4] !== null && x[2] <= x[4];
      const amount = new Intl.NumberFormat('fa-IR', {maximumFractionDigits: 3});
      return `<div class="cd"><h3>${esc(x[0])} ${low ? '<span class="tag" style="background:var(--bad)">کمبود موجودی</span>' : ''}</h3><p>موجودی: <b>${amount.format(x[2])}</b> ${x[1]}</p><p>حد هشدار: ${x[4] === null ? 'تنظیم نشده' : amount.format(x[4]) + ' ' + x[1]}</p><button class="chip" onclick="ingredientForm(${x[5]})">ویرایش</button><button class="btn" style="width:100%;margin-top:10px;padding:7px" onclick="restock(${x[5]})">ثبت ورود موجودی</button></div>`;
    },
  ).join('')}</div>`;
};
