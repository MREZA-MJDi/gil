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
 const pct=n=>fa(Math.round(n*1000)/10)+'٪';
 const donut=()=>{let offset=0;const circumference=2*Math.PI*40;return '<svg role="img" aria-label="سهم روش‌های پرداخت" viewBox="0 0 100 100" style="width:min(100%,180px);display:block;margin:auto"><circle cx="50" cy="50" r="40" fill="none" stroke="var(--line)" stroke-width="14"/>'+amounts.map((n,i)=>{const length=gross?n/gross*circumference:0;const start=offset;offset+=length;return n>0?'<circle tabindex="0" cx="50" cy="50" r="40" fill="none" stroke="'+PAL[i]+'" stroke-width="14" stroke-dasharray="'+length+' '+(circumference-length)+'" stroke-dashoffset="'+(-start)+'" transform="rotate(-90 50 50)"><title>'+labels[i]+' · '+money(n)+' · '+pct(n/gross)+'</title></circle>':''}).join('')+'<text x="50" y="49" text-anchor="middle" font-size="7" fill="currentColor">'+fa(gross)+'</text><text x="50" y="60" text-anchor="middle" font-size="5" fill="currentColor">تومان</text></svg>'};
 const waterfall=()=>{const vals=[gross,-refunds,...Array.from({length:4},(_,i)=>-Number(expenses[i]||0)),net-totalExpenses],names=['دریافتی','استرداد','مواد','حقوق','اجاره','سایر','مانده'];let run=0;const bars=vals.map((v,i)=>{const a=i===0||i===6?0:run,b=a+v;run=b;return [a,b,v]});const lo=Math.min(0,...bars.flatMap(b=>b.slice(0,2))),hi=Math.max(1,...bars.flatMap(b=>b.slice(0,2))),span=hi-lo||1,y=v=>20+(hi-v)/span*160;return '<div style="overflow-x:auto"><svg viewBox="0 0 700 225" style="width:100%;min-width:520px;display:block" role="img" aria-label="نمودار جریان نقدی"><line x1="10" x2="690" y1="'+y(0)+'" y2="'+y(0)+'" stroke="currentColor" stroke-dasharray="4 4" opacity=".5"/>'+bars.map(([a,b,v],i)=>{const x=620-i*98,top=Math.min(y(a),y(b)),height=Math.abs(y(a)-y(b));return '<g tabindex="0"><title>'+names[i]+' · '+money(v)+'</title><rect x="'+x+'" y="'+top+'" width="56" height="'+height+'" rx="3" fill="'+(v<0?'var(--cherry)':'var(--leaf)')+'"/><text x="'+(x+28)+'" y="'+Math.max(12,top-5)+'" text-anchor="middle" font-size="10" fill="currentColor">'+fa(v)+'</text><text x="'+(x+28)+'" y="207" text-anchor="middle" font-size="12" fill="currentColor">'+names[i]+'</text></g>'}).join('')+'</svg></div>'};
 
 return bar('گزارش‌ها','فروش ثبت‌شده و جریان نقدی')+`
 <div class="two"><section class="sec"><h2 class="h">فروش ثبت‌شده · ۷ روز اخیر<small>تومان</small></h2>
 ${'<div class="cols">'+weekly.map((n,i)=>`<div class="${i===weekly.length-1?'on':''}"><b title="${money(n)}">${fa(n)}</b><i tabindex="0" title="${dateLabel(i)} · ${money(n)}" style="height:${n/max*100}%"></i><span>${dateLabel(i)}</span></div>`).join('')+'</div>'}</section>
 <section class="sec"><h2 class="h">پرداخت‌های موفق امروز</h2>
 ${donut()}
 <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:12px">${labels.map((label,i)=>'<span style="font-size:12px"><i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:'+PAL[i]+'"></i> '+label+' '+pct(gross?(amounts[i]||0)/gross:0)+'</span>').join('')}</div></section></div>
 <section class="sec"><h2 class="h">جریان نقدی امروز<small>تومان</small></h2>
 ${waterfall()}
 <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:12px">${[['فروش ثبت‌شده',Number(metrics.sales)||0],['دریافتی خالص',net],['مانده نقدی',net-totalExpenses]].map(([label,n])=>'<div style="border:1px solid var(--line);border-radius:12px;padding:12px;text-align:center"><small>'+label+'</small><div style="font-size:18px;font-weight:800">'+money(n)+'</div></div>').join('')}</div></section>
 <section class="sec"><h2 class="h">نقشه شلوغی · ۷ روز اخیر<small>تعداد سفارش در بازه دو ساعته</small></h2>
 ${'<div class="hm"><span></span>'+Array.from({length:8},(_,i)=>'<span>'+fa(8+i*2)+'</span>').join('')+dayNames.map((d,i)=>'<span>'+d+'</span>'+Array.from({length:8},(_,k)=>{const n=Number(heat[i]?.[k])||0;return '<i tabindex="0" title="'+d+' · '+fa(8+k*2)+' تا '+fa(10+k*2)+' · '+fa(n)+' سفارش" style="background:rgba(179,32,63,'+n/peak+')"></i>'}).join('')).join('')+'</div>'}</section>`;
}
