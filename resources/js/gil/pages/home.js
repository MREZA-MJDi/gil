export function renderPage(context) {
const {fa,bar,area,tk,STG,orders,TB,lowv,pod,calc,M,CATS,cat,cart,table,disc,pay,FL,SH,st,sel,ed,qr,rtl,amt,of,AV,mg,dish,it,INV,RC,RES,lw,tube,FORM,rc,am,PAL,dl,dn,seg,SL,ONL,acc,ocard,metrics,preview}=context;
const V={};
V.home=()=>{const busy=TB.filter(t=>t[0]=='busy').length;
return bar('سلام، پیشخوان',new Date().toLocaleDateString('fa-IR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}),'<span class="chip"><i class="dot"></i>شیفت جاری</span>')+`
<div class="dash"><div>
<section class="hero"><div class="l">فروش امروز</div><div class="v">${fa(metrics.sales)}<small>تومان</small></div>${area()}</section>
<div class="stats"><div><div class="m">سفارش در جریان</div><div class="v">${fa(orders.filter(o=>o.s<3).length)}</div></div><div><div class="m">میانگین هر سفارش</div><div class="v">${fa(metrics.average)}<small>تومان</small></div></div><div><div class="m">رضایت مشتری</div><div class="v">${fa(metrics.rating)}<small>از ۵</small></div></div></div>
<section class="sec"><h2 class="h">سفارش‌های زنده<small>برای جلو بردن هر سفارش روی آن بزنید</small></h2><div class="lanes">${STG.map((s,i)=>{const l=orders.filter(o=>o.s==i);return `<div class="lane"><h4>${s[0]}<em>${fa(l.length)}</em></h4>${l.map(tk).join('')||'<span class="m">خالی</span>'}</div>`}).join('')}</div></section>
</div><div>
<section class="sec"><h2 class="h">سالن<small>${fa(busy)} از ${fa(TB.length)} میز پر است</small></h2><div class="floor">${TB.map((t,i)=>`<button class="tl ${t[0]}" data-table-pos="${i+1}" aria-label="میز ${i+1}"><b>${fa(i+1)}</b><span>${t[1]?fa(t[1])+' دقیقه':t[0]=='res'?'رزرو':'خالی'}</span></button>`).join('')}</div><div class="legend"><span><i style="background:var(--leaf)"></i>خالی</span><span><i style="background:var(--cherry)"></i>مشغول</span><span><i style="background:var(--amber)"></i>رزرو</span></div></section>
${lowv()}
${pod()}
</div></div>`};

return V.home();
}
