V.dash = function () {
  const d = D.dash,
    a = d.activity;
  const percent = a.paidPercent;
  const peak = Math.max(1, ...a.heat);
  const metric = (label, value) =>
    `<div class="cd kp"><small>${label}</small><div class="v">${value}</div></div>`;
  return `<div class="hero"><div><small>${new Intl.DateTimeFormat('fa-IR', { dateStyle: 'full', timeZone: 'Asia/Tehran' }).format(new Date(d.period.from))}</small><div class="big">${T(d.registered_sales)}</div><small>فروش ثبت‌شده امروز</small></div><svg class="ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="none" stroke="#ffffff22" stroke-width="9"/><circle cx="50" cy="50" r="42" fill="none" stroke="var(--ac)" stroke-width="9" stroke-dasharray="${percent * 2.64} 264" transform="rotate(-90 50 50)"/><text x="50" y="55" text-anchor="middle" fill="white">${f(percent)}٪</text></svg><div class="lv"><button class="chip" onclick="brandForm()">لوگوی اصلی سایت</button><b><i class="dot"></i>تسویه سفارش‌های امروز</b><a href="${esc(listUrl('orders', {status:'new'}))}">سفارش در انتظار <b>${f(d.pending_orders_count)}</b></a><a href="${esc(panelUrl('res'))}">رزرو امروز <b>${f(d.today_reservations_count)}</b></a></div></div>
    <div class="g c4">${metric('سفارش‌ها', f(d.orders_count))}${metric('دریافت خالص', T(d.collections_net))}${metric('مانده فاکتورها', T(d.open_invoice_amount))}${metric('اقلام کم‌موجودی', f(d.low_stock_count))}</div>
    <div class="g c2" style="margin-top:14px"><div class="cd"><h3>روند فروش ساعتی · امروز و هفته قبل</h3>${area(a.hours, a.comparison)}</div><div class="cd"><h3>کانال سفارش</h3>${donut(Object.entries(a.channels), ['#6b2d5c', '#f0a500', '#2a7fb8'])}<small>QR ${f(a.channels.qr)} · حضوری ${f(a.channels.in)} · آنلاین ${f(a.channels.on)}</small></div></div><div class="g c3" style="margin-top:14px"><div class="cd"><h3>شلوغی هفته</h3><small>شنبه تا جمعه · ساعت ۱۰ تا ۲۱</small><div class="hm">${a.heat.map((n) => `<i title="${f(n)} سفارش" style="opacity:${0.08 + (0.92 * n) / peak}"></i>`).join('')}</div></div><div class="cd"><h3>پرفروش‌های هفته</h3><a class="chip" href="${esc(panelUrl('menu'))}">مشاهده محصولات</a>${d.popular_products.map((p) => `<div class="row"><b>${esc(p.name)}</b><span>${f(p.units_sold)} عدد</span></div>`).join('') || 'فروشی ثبت نشده'}</div><div class="cd"><h3>تازه‌ترین سفارش‌ها</h3><a class="chip" href="${esc(panelUrl('orders'))}">همه سفارش‌ها</a>${d.recent_orders.map((o) => `<div class="row"><b>${esc(o.table?.name || o.number)}</b><span>${T(o.total)}</span></div>`).join('') || 'سفارشی ثبت نشده'}</div></div><div class="g c2" style="margin-top:14px"><div class="cd"><h3>محصولات نزدیک به اتمام</h3><a class="chip" href="${esc(panelUrl('menu'))}">مدیریت محصولات</a>${(d.low_stock_products||[]).map(p=>`<div class="row">${esc(p.name)} <b>${f(p.stock_quantity)}</b></div>`).join('')||'موردی ثبت نشده'}</div><div class="cd"><h3>آخرین درخواست‌های رزرو</h3><a class="chip" href="${esc(panelUrl('res'))}">مشاهده رزروها</a>${(d.recent_reservations||[]).map(r=>`<div class="row">${esc(r.customer_name)} <b>${f(r.party_size)} نفر</b></div>`).join('')||'رزروی ثبت نشده'}</div></div>`;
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

const orderStages = {
  new: 'ثبت‌شده', confirmed: 'تأییدشده', preparing: 'در حال آماده‌سازی',
  ready: 'پخته‌شده و آماده تحویل', delivered: 'تحویل‌شده', cancelled: 'لغوشده',
};
function listUrl(view, filters = {}) {
  const url = new URL(panelUrl(view));
  for (const [key, value] of Object.entries(filters)) {
    if (value) url.searchParams.set(key, value);
  }
  return url.href;
}
function listPages(view, result, filters = {}) {
  const page = result.current_page;
  const link = (number, label) => `<a class="chip" href="${esc(listUrl(view, {...filters, p:number}))}">${label}</a>`;
  return `<nav aria-label="صفحه‌بندی" class="seg">${page > 1 ? link(page-1,'قبلی') : ''}<span>${f(page)} / ${f(result.last_page)}</span>${page < result.last_page ? link(page+1,'بعدی') : ''}</nav>`;
}
V.orders = function () {
  const result = D.orders;
  const params = new URL(location.href).searchParams;
  const status = params.get('status') || '';
  const sort = params.get('sort') || 'latest';
  const options = (values, current) => Object.entries(values).map(([id,label]) =>
    `<option value="${id}" ${id === current ? 'selected' : ''}>${label}</option>`).join('');
  const date = new Intl.DateTimeFormat('fa-IR', {dateStyle:'short', timeStyle:'short', timeZone:'Asia/Tehran'});
  const rows = result.data.map(o => `<tr><th scope="row">${esc(o.number)}</th><td>${date.format(new Date(o.created_at))}</td><td>${esc(o.table?.name || (o.source === 'qr' ? 'QR' : o.channel === 'online' ? 'آنلاین' : o.channel === 'dine_in' ? 'حضوری' : 'بیرون‌بر'))}</td><td>${esc(orderStages[o.status] || o.status)}</td><td>${T(o.total)}</td></tr>`).join('');
  return `<h1>سفارش‌ها</h1><form method="get" action="${esc(adminRoot)}" class="cd"><input type="hidden" name="page" value="orders"><label>وضعیت <select name="status">${options({'':'همه وضعیت‌ها', ...orderStages}, status)}</select></label> <label>ترتیب <select name="sort">${options({latest:'آخرین ثبت', priority:'اولویت آماده‌سازی'}, sort)}</select></label> <button class="chip">اعمال</button></form>
    <section class="cd" style="overflow-x:auto">${rows ? `<table style="width:100%;text-align:start"><thead><tr><th>شماره</th><th>زمان ثبت</th><th>میز / کانال</th><th>وضعیت</th><th>مبلغ</th></tr></thead><tbody>${rows}</tbody></table>` : 'سفارشی با این شرایط ثبت نشده است.'}${listPages('orders', result, {status, sort})}</section>`;
};
V.alerts = function () {
  const result = D.alerts;
  const number = new Intl.NumberFormat('fa-IR', {maximumFractionDigits:3});
  const units = {g:'گرم', ml:'میلی‌لیتر', pcs:'عدد'};
  const rows = result.data.map(i => `<div class="row"><b>${esc(i.name)}</b><span>موجودی ${number.format(i.stock_quantity)} · حد هشدار ${number.format(i.low_stock_threshold)} ${esc(units[i.unit] || i.unit)}</span></div>`).join('');
  return `<h1>هشدارهای موجودی</h1><section class="cd"><a class="chip" href="${esc(panelUrl('inv'))}">مدیریت انبار</a>${rows || '<p>موردی به حد هشدار نرسیده است.</p>'}${listPages('alerts',result)}</section>`;
};
