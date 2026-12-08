export function renderPage({fa,bar,metrics,preview,dn,PAL}) {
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
 ${gross?dn(labels.map((label,i)=>[label,amounts[i]||0]),[fa(gross),'تومان']):''}
 ${gross?labels.map((label,i)=>row(label+' · '+fa(Math.round((amounts[i]||0)/gross*1000)/10)+'٪',amounts[i])).join(''):'<p class="m">پرداخت موفقی ثبت نشده است.</p>'}</section></div>
 <section class="sec"><h2 class="h">جریان نقدی امروز<small>تومان</small></h2>
 ${(()=>{const vals=[gross,-refunds,...expenses.map(n=>-Number(n||0)),net-totalExpenses],names=['دریافتی','استرداد','مواد','حقوق','اجاره','سایر','مانده'];let run=0;const bars=vals.map((v,i)=>{const a=i===0||i===vals.length-1?0:run,b=a+v;run=b;return [a,b,v]});const lo=Math.min(0,...bars.flatMap(b=>b.slice(0,2))),hi=Math.max(1,...bars.flatMap(b=>b.slice(0,2))),span=hi-lo;return '<div class="wf">'+bars.map(([a,b,v],i)=>'<div><i style="bottom:'+((Math.min(a,b)-lo)/span*100)+'%;height:'+(Math.abs(v)/span*100)+'%;background:'+(v<0?'var(--cherry)':'var(--leaf)')+'"></i><b style="bottom:calc('+((Math.max(a,b)-lo)/span*100)+'% + 3px)">'+fa(v)+'</b><span>'+names[i]+'</span></div>').join('')+'</div>'})()}
 ${row('فروش ثبت‌شده',metrics.sales)}${row('دریافتی ناخالص',gross)}${row('استرداد',refunds)}${row('دریافتی خالص',net)}
 ${['مواد و بسته‌بندی','حقوق','اجاره','سایر هزینه‌ها'].map((n,i)=>row(n,expenses[i])).join('')}
 ${row('مانده پس از هزینه‌های ثبت‌شده',net-totalExpenses)}
 <p class="m">این مانده سود خالص حسابداری نیست؛ بهای تمام‌شده و هزینه‌های ثبت‌نشده در آن محاسبه نمی‌شوند.</p></section>
 <section class="sec"><h2 class="h">نقشه شلوغی · ۷ روز اخیر<small>تعداد سفارش در بازه دو ساعته</small></h2>
 ${heat.flat().some(n=>n>0)?'<div class="hm"><span></span>'+Array.from({length:8},(_,i)=>'<span>'+fa(8+i*2)+'</span>').join('')+dayNames.map((d,i)=>'<span>'+d+'</span>'+Array.from({length:8},(_,k)=>{const n=Number(heat[i]?.[k])||0;return '<i title="'+fa(n)+' سفارش" style="background:rgba(179,32,63,'+n/peak+')"></i>'}).join('')).join('')+'</div>':'<p class="m">سفارشی در ساعات نمایش ثبت نشده است.</p>'}</section>`;
}
