V.res = function () {
  const format = new Intl.DateTimeFormat('fa-IR', {hour:'2-digit', minute:'2-digit', hourCycle:'h23', timeZone:'Asia/Tehran'});
  const rows = D.res.map(r => {
    const start = new Date(r.starts_at);
    const end = new Date(start.getTime() + r.duration_minutes * 60000);
    return `<div class="row"><span><b>${esc(r.table?.name || 'بدون میز')}</b> · ${esc(r.customer_name)} · ${f(r.party_size)} نفر</span><span>${format.format(start)} تا ${format.format(end)} · ${f(r.duration_minutes)} دقیقه</span></div>`;
  });
  return `<h1>رزرو میز</h1><div class="g c2"><section class="cd"><jalali-day class="jalali-picker" data-label="روز رزروها"><input type="hidden" value="${D.resDay}" onchange="if(this.value){D.resDay=this.value;R(true)}"></jalali-day>${rows.join('') || '<p>رزروی برای این روز ثبت نشده است.</p>'}</section>
    <form class="cd fm" onsubmit="event.preventDefault();book()"><h3>رزرو جدید</h3>
    <label>نام مشتری<input id="rn" class="in" required></label>
    <label>شماره تماس<input id="rp" class="in" type="tel" required></label>
    <label>میز<select id="rt" class="in" required>${D.rows.map(t => `<option value="${t[0]}">${esc(t[9])}</option>`).join('')}</select></label>
    <jalali-day class="jalali-picker" data-label="تاریخ رزرو" data-min="${today()}"><input id="rd" type="hidden" value="${D.resDay < today() ? today() : D.resDay}"></jalali-day>
    <label>ساعت شروع<input id="rh" type="time" class="in" required></label>
    <label>مدت (دقیقه)<input id="duration" type="number" class="in" min="30" max="360" value="90" required></label>
    <label>تعداد نفرات<input id="guests" type="number" class="in" min="1" max="50" value="2" required></label>
    <button class="btn">ثبت رزرو</button></form></div>`;
};
