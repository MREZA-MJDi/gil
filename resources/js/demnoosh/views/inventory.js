V.inv = function () {
  const I = D.inv;
  return `<h1>انبار و مواد اولیه</h1><button class="btn" onclick="ingredientForm()">ماده اولیه جدید</button><div class="sub">با هر فروش، مصرف از روی دستور پخت کم می‌شود</div><div class="g c3">${I.map(
    (x) => {
      const p = (x[2] / x[3]) * 100,
        low = x[2] <= x[4] * 1.2,
        c = low ? 'bad' : p < 45 ? 'ac' : 'ok';
      return `<div class="cd"><h3>${esc(x[0])} ${low ? '<span class="tag" style="background:var(--bad)">رو به اتمام</span>' : ''}</h3><div style="display:flex;align-items:center;gap:12px"><svg viewBox="0 0 36 36" style="width:74px;transform:rotate(-90deg)"><circle cx="18" cy="18" r="15" fill="none" stroke="var(--bg)" stroke-width="5"/><circle cx="18" cy="18" r="15" fill="none" stroke="var(--${c})" stroke-width="5" stroke-linecap="round" stroke-dasharray="${p * 0.942} 100"/></svg><div><b style="font-size:20px">${f(x[2])}</b> ${x[1]}<br><small style="color:var(--mut)">مقیاس نمایش ${f(x[3])} · حداقل ${f(x[4])}</small></div></div><button class="chip" onclick="ingredientForm(${x[5]})">ویرایش</button><button class="btn" style="width:100%;margin-top:10px;padding:7px" onclick="restock(${x[5]})">ثبت ورود موجودی</button></div>`;
    },
  ).join('')}</div>`;
};
