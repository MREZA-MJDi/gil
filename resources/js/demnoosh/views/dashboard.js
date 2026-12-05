V.dash = function () {
  const d = D.dash,
    a = d.activity;
  const percent = Math.round(
    (a.paid * 100) /
      (Object.values(a.channels).reduce((x, y) => x + y, 0) || 1),
  );
  const metric = (label, value) =>
    `<div class="cd kp"><small>${label}</small><div class="v">${value}</div></div>`;
  return `<div class="hero"><div><small>${new Intl.DateTimeFormat('fa-IR', { dateStyle: 'full', timeZone: 'Asia/Tehran' }).format(new Date())}</small><div class="big">${T(d.registered_sales)}</div><small>فروش ثبت‌شده امروز</small></div><svg class="ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="none" stroke="#ffffff22" stroke-width="9"/><circle cx="50" cy="50" r="42" fill="none" stroke="var(--ac)" stroke-width="9" stroke-dasharray="${percent * 2.64} 264" transform="rotate(-90 50 50)"/><text x="50" y="55" text-anchor="middle" fill="white">${f(percent)}٪</text></svg><div class="lv"><button class="chip" onclick="brandForm()">لوگوی اصلی سایت</button><b><i class="dot"></i>تسویه سفارش‌های امروز</b><div>سفارش در انتظار <b>${f(d.pending_orders_count)}</b></div><div>رزرو امروز <b>${f(d.today_reservations_count)}</b></div></div></div>
    <div class="g c4">${metric('سفارش‌ها', f(d.orders_count))}${metric('دریافت خالص', T(d.collections_net))}${metric('مانده فاکتورها', T(d.open_invoice_amount))}${metric('اقلام کم‌موجودی', f(d.low_stock_count))}</div>
    <div class="g c2" style="margin-top:14px"><div class="cd"><h3>روند فروش ساعتی · امروز و هفته قبل</h3>${area(a.hours, a.comparison)}</div><div class="cd"><h3>کانال سفارش</h3>${donut(Object.entries(a.channels), ['#6b2d5c', '#f0a500', '#2a7fb8'])}<small>QR ${f(a.channels.qr)} · حضوری ${f(a.channels.in)} · آنلاین ${f(a.channels.on)}</small></div></div><div class="g c3" style="margin-top:14px"><div class="cd"><h3>شلوغی هفته</h3><div class="hm">${a.heat.map((n) => `<i style="opacity:${0.08 + (0.92 * n) / Math.max(1, ...a.heat)}"></i>`).join('')}</div></div><div class="cd"><h3>پرفروش‌های هفته</h3>${d.popular_products.map((p) => `<div class="row"><b>${esc(p.name)}</b><span>${f(p.units_sold)} عدد</span></div>`).join('') || 'فروشی ثبت نشده'}</div><div class="cd"><h3>تازه‌ترین سفارش‌ها</h3>${d.recent_orders.map((o) => `<div class="row"><b>${esc(o.table?.name || o.number)}</b><span>${T(o.total)}</span></div>`).join('') || 'سفارشی ثبت نشده'}</div></div><div class="g c2" style="margin-top:14px"><div class="cd"><h3>محصولات نزدیک به اتمام</h3>${(d.low_stock_products||[]).map(p=>`<div class="row">${esc(p.name)} <b>${f(p.stock_quantity)}</b></div>`).join('')||'موردی ثبت نشده'}</div><div class="cd"><h3>آخرین درخواست‌های رزرو</h3>${(d.recent_reservations||[]).map(r=>`<div class="row">${esc(r.customer_name)} <b>${f(r.party_size)} نفر</b></div>`).join('')||'رزروی ثبت نشده'}</div></div>`;
};
async function brandForm() {
  try {
    const {data} = await API.get('/settings');
    $('#mb').innerHTML = `<form class="cd fm"><h3>لوگوی اصلی سایت</h3><img class="brand-preview" alt="پیش‌نمایش لوگو"><input type="file" accept="image/png,image/jpeg,image/webp" required><div class="fa"><button class="btn">ذخیره</button><button type="button" class="chip" onclick="cl()">بستن</button></div></form>`;
    const form=$('#mb form'), preview=form.querySelector('img'), input=form.querySelector('input');
    if(data.brand_logo_url)preview.src=data.brand_logo_url;
    input.onchange=()=>{
      const file=input.files[0];
      if(file){const reader=new FileReader();reader.onload=()=>preview.src=reader.result;reader.readAsDataURL(file)}
    };
    form.onsubmit=async event=>{
      event.preventDefault();
      const body=new FormData();body.set('slot','brand_logo');body.set('image',input.files[0]);
      try{await API.post('/media',body);cl();toast('لوگو ذخیره شد')}catch(e){toast(e.message)}
    };
    $('#md').classList.add('on');
  }catch(e){toast(e.message)}
}
