export function renderPage(context) {
const {fa,bar,area,tk,STG,orders,TB,lowv,pod,calc,M,CATS,cat,cart,table,disc,pay,FL,SH,st,sel,ed,qr,rtl,amt,of,AV,mg,dish,it,INV,RC,RES,lw,tube,FORM,rc,am,PAL,dl,dn,seg,SL,ONL,acc,ocard,metrics,cashShift,preview}=context;
const V={};
V.pos=()=>{const c=calc(),L=M.map((m,i)=>[...m,i]).filter(m=>AV[m[4]] && (!cat||m[1]==cat)),ks=Object.keys(cart);
return bar('صندوق','نوبت بعدی: '+fa(metrics.nextNumber),`<span class="chip b">${fa(orders.filter(o=>o.s==2).length)} سفارش آماده تحویل</span>`)+`
<div class="pos"><div><div class="shift-panel">
${cashShift ? `<div><b>شیفت صندوق باز است</b><small>${cashShift.cashier_name} · موجودی مورد انتظار ${fa(cashShift.expected_cash)} تومان</small></div><div class="shift-controls"><input class="in" id="shift-counted-cash" type="number" min="0" placeholder="وجه شمارش‌شده"><button class="btn sm" data-shift-close>بستن شیفت</button></div>` : `<div><b>شیفت صندوق بسته است</b><small>برای ثبت پرداخت نقدی ابتدا شیفت را باز کنید.</small></div><div class="shift-controls"><input class="in" id="shift-opening-cash" type="number" min="0" value="0" placeholder="موجودی اولیه"><input class="in" id="shift-cashier-name" maxlength="150" value="صندوق" placeholder="نام صندوق‌دار"><button class="btn pri sm" data-shift-open>باز کردن شیفت</button></div>`}
</div><div class="tabs">${CATS.map((c,i)=>`<button class="pill" data-cat="${i}" aria-pressed="${i==cat}">${c}</button>`).join('')}</div>
<div class="pg">${L.map(m=>`<button class="pt k${m[1]}" data-add="${m[4]}"><div class="art">${m[3]?`<img src="${m[3]}" alt="${m[0]}" loading="lazy">`:`<i>${m[0][0]}</i>`}</div>${cart[m[4]]?`<span class="q">${fa(cart[m[4]])}</span>`:''}<div class="b"><strong>${m[0]}</strong><span>${fa(m[2])}</span></div></button>`).join('')}</div></div>
<div class="slipw"><div class="slip"><h2 class="h" style="margin:0">سفارش جدید<small>${table?'میز '+fa(table):'بیرون‌بر'}</small></h2>
<div class="chips"><button class="pill" data-tb="0" aria-pressed="${!table}">بیرون‌بر</button>${TB.map((t,i)=>`<button class="pill" data-tb="${i+1}" aria-pressed="${table==i+1}" style="padding:0 11px">${fa(i+1)}</button>`).join('')}</div><hr>
<div>${ks.map(i=>`<div class="ln"><span class="n">${M[i][0]}</span><span class="st"><button data-q="${i}:-1" aria-label="کم">−</button>${fa(cart[i])}<button data-q="${i}:1" aria-label="زیاد">+</button></span><b style="min-width:72px;text-align:left">${fa(M[i][2]*cart[i])}</b></div>`).join('')||'<div class="m" style="text-align:center;padding:18px 0">از سمت راست محصول اضافه کنید.</div>'}</div><hr>
<div class="seg">${[0,10,20].map(d=>`<button data-dc="${d}" aria-pressed="${disc==d}">${d?'تخفیف '+fa(d)+'٪':'بدون تخفیف'}</button>`).join('')}</div>
<div class="seg">${[['card','کارت'],['cash','نقد']].map(p=>`<button data-pay="${p[0]}" aria-pressed="${pay==p[0]}" ${p[0]==='cash'&&!cashShift?'disabled title="ابتدا شیفت صندوق را باز کنید"':''}>${p[1]}</button>`).join('')}</div>
<div><div class="tot m"><span>جمع</span><span>${fa(c.sub)}</span></div>${c.dc?`<div class="tot m"><span>تخفیف</span><span>−${fa(c.dc)}</span></div>`:''}<div class="tot m"><span>مالیات ${fa(metrics.taxRate)}٪</span><span>${fa(c.tx)}</span></div><div class="tot big"><span>قابل پرداخت</span><span>${fa(c.tot)}</span></div></div>
<button class="btn pri pay" data-go="1">ثبت و پرداخت</button><button class="btn sm" data-clr="1">خالی کردن سفارش</button></div></div></div>`};

return V.pos();
}
