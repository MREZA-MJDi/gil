export function renderPage({fa,bar,metrics,preview}) {
 const money=n=>fa(Number(n)||0)+' تومان';
 const weekly=metrics.weekly||[], days=metrics.reportDays||[];
 const amounts=metrics.reportPaymentAmounts||[];
 const gross=Number(metrics.reportCollections)||0, refunds=Number(metrics.reportRefunds)||0;
 const expenses=metrics.reportExpenses||[];
 const totalExpenses=expenses.reduce((a,b)=>a+Number(b||0),0);
 const net=gross-refunds;
 const labels=['کارت','نقد','آنلاین','سایر'];
 const heat=metrics.heatmap||[];
 const peak=Math.max(1,...heat.flat().map(Number));
 const dayNames=['شنبه','یک‌شنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه'];
 const dateLabel=i=>days[i]?new Intl.DateTimeFormat('fa-IR',{weekday:'short',month:'numeric',day:'numeric'}).format(new Date(days[i]+'T12:00:00')):fa(i+1);
 const max=Math.max(1,...weekly);
 const row=(name,value)=>`<div class="lg"><span style="flex:1">${name}</span><b>${money(value)}</b></div>`;
 return bar('گزارش‌ها','فروش ثبت‌شده و جریان نقدی')+`
 <div class="two"><section class="sec"><h2 class="h">فروش ثبت‌شده · ۷ روز اخیر<small>تومان</small></h2>
 ${weekly.some(n=>n>0)?'<div class="cols">'+weekly.map((n,i)=>`<div class="${i===weekly.length-1?'on':''}"><b title="${money(n)}">${fa(n)}</b><i style="height:${n/max*100}%"></i><span>${dateLabel(i)}</span></div>`).join('')+'</div>':'<p class="m">فروشی ثبت نشده است.</p>'}</section>
 <section class="sec"><h2 class="h">پرداخت‌های موفق امروز</h2>
 ${gross?labels.map((label,i)=>row(label+' · '+fa(Math.round((amounts[i]||0)/gross*1000)/10)+'٪',amounts[i])).join(''):'<p class="m">پرداخت موفقی ثبت نشده است.</p>'}</section></div>
 <section class="sec"><h2 class="h">جریان نقدی امروز<small>تومان</small></h2>
 ${row('فروش ثبت‌شده',metrics.sales)}${row('دریافتی ناخالص',gross)}${row('استرداد',refunds)}${row('دریافتی خالص',net)}
 ${['مواد و بسته‌بندی','حقوق','اجاره','سایر هزینه‌ها'].map((n,i)=>row(n,expenses[i])).join('')}
 ${row('مانده پس از هزینه‌های ثبت‌شده',net-totalExpenses)}
 <p class="m">این مانده سود خالص حسابداری نیست؛ بهای تمام‌شده و هزینه‌های ثبت‌نشده در آن محاسبه نمی‌شوند.</p></section>
 <section class="sec"><h2 class="h">نقشه شلوغی · ۷ روز اخیر<small>تعداد سفارش در بازه دو ساعته</small></h2>
 ${heat.flat().some(n=>n>0)?'<div class="hm"><span></span>'+Array.from({length:8},(_,i)=>'<span>'+fa(8+i*2)+'</span>').join('')+dayNames.map((d,i)=>'<span>'+d+'</span>'+Array.from({length:8},(_,k)=>{const n=Number(heat[i]?.[k])||0;return '<i title="'+fa(n)+' سفارش" style="background:rgba(179,32,63,'+n/peak+')"></i>'}).join('')).join('')+'</div>':'<p class="m">سفارشی در ساعات نمایش ثبت نشده است.</p>'}</section>`;
}
