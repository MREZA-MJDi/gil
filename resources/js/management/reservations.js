import { request, list } from './client.js';
import { element as el, button, panel, pageHeader, empty, badge, number, date } from './components.js';

const labels={pending:'در انتظار',confirmed:'تأیید شده',arrived:'مراجعه کرده',cancelled:'لغو شده',no_show:'عدم مراجعه'};
export async function reservationsPage(root, context) {
    const { signal, showReservationForm, showReservation, run } = context;
    let filter='all', page=1;
    const zone='Asia/Tehran';
    const key=d=>new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d).filter(p=>p.type!=='literal').reduce((a,p)=>({...a,[p.type]:p.value}),{});
    const iso=d=>{const p=key(d);return `${p.year}-${p.month}-${p.day}`;};
    const today=()=>new Date(iso(new Date())+'T12:00:00+03:30');
    let selected=today();
    const dayLabel=new Intl.DateTimeFormat('fa-IR-u-ca-persian',{weekday:'long',day:'numeric',month:'long',timeZone:zone});
    const dayNumber=new Intl.DateTimeFormat('fa-IR-u-ca-persian',{day:'numeric',timeZone:zone});
    const weekday=new Intl.DateTimeFormat('fa-IR',{weekday:'short',timeZone:zone});
    const shift=(d,n)=>new Date(d.getTime()+n*86400000);
    const calendar=el('section',{className:'mg-booking-calendar'});
    function selectDay(d){selected=d;page=1;renderCalendar();load();}
    function renderCalendar(){const days=Array.from({length:7},(_,i)=>shift(selected,i-3));calendar.replaceChildren(el('div',{className:'mg-calendar-heading'},button('روز قبل',()=>selectDay(shift(selected,-1))),el('strong',{text:dayLabel.format(selected)}),button('روز بعد',()=>selectDay(shift(selected,1))),button('امروز',()=>selectDay(today()))),el('div',{className:'mg-calendar-strip'},...days.map(d=>{const active=iso(d)===iso(selected);const b=button('',()=>selectDay(d),'mg-calendar-day'+(active?' is-active':''));b.setAttribute('aria-pressed',String(active));b.setAttribute('aria-label',dayLabel.format(d));b.append(el('small',{text:weekday.format(d)}),el('strong',{text:dayNumber.format(d)}));return b;})));}
    const header=pageHeader('رزروها','درخواست‌های مهمانان و وضعیت میزها',button('＋ رزرو جدید',()=>showReservationForm(load),'mg-button mg-button--primary'));
    const tabs=el('div',{className:'mg-tabs'}), results=el('div');root.replaceChildren(header,calendar,panel('برنامه پذیرایی',tabs,results));
    function renderTabs(){tabs.replaceChildren(...[['all','همه'],['pending','در انتظار'],['confirmed','تأیید شده'],['arrived','مراجعه کرده'],['cancelled','لغو شده'],['no_show','عدم مراجعه']].map(([key,label])=>button(label,()=>{filter=key;page=1;renderTabs();load();},`mg-tab${filter===key?' is-active':''}`)));}
    let revision = 0;
    async function load(){ const current = ++revision;results.replaceChildren(empty('در حال دریافت رزروها…'));try{
        const params=new URLSearchParams({page:String(page),per_page:'25',from:iso(selected),to:iso(selected)});if(filter!=='all')params.set('status',filter);
        const response=await request('/reservations?'+params,{signal});if(signal.aborted || current !== revision)return;const items=list(response);if(!items.length){results.replaceChildren(empty('رزروی در این بخش وجود ندارد.'));return;}
        const cards=el('div',{className:'mg-reservation-list mg-booking-agenda'});
        for(const item of items){const top=el('div',{className:'mg-order-top'},el('strong',{text:item.customer_name}),badge(labels[item.status]||item.status,item.status==='confirmed'?'success':item.status==='pending'?'warning':'neutral'));
            const details=el('div',{className:'mg-reservation-details'},el('span',{text:date(item.starts_at)}),el('span',{text:`${number(item.party_size)} نفر`}),el('span',{text:item.table?.name || 'میز تخصیص نیافته'}),el('span',{text:item.phone || '—'}));
            const actions=el('div',{className:'mg-actions'},button('جزئیات و مدیریت',()=>showReservation(item,load),'mg-button mg-button--primary'));
            const time=new Intl.DateTimeFormat('fa-IR',{hour:'2-digit',minute:'2-digit',timeZone:zone}).format(new Date(item.starts_at));cards.append(el('div',{className:'mg-agenda-entry'},el('time',{text:time,attrs:{datetime:item.starts_at}}),el('article',{className:'mg-reservation-card'},top,details,actions)));}
        const pager=el('div',{className:'mg-pagination'},button('قبلی',()=>{if(page>1){page--;load();}}),el('span',{text:`صفحه ${number(response.current_page)} از ${number(response.last_page)}`}),button('بعدی',()=>{if(page<response.last_page){page++;load();}}));results.replaceChildren(cards,pager);
    }catch(e){if(current === revision && !signal.aborted && e.name!=='AbortError')results.replaceChildren(empty(e.message));}}
    renderCalendar();renderTabs();await load();
}
