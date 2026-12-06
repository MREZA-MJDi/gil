import { request, list } from './client.js';
import { element as el, button, panel, pageHeader, empty, badge, number, date } from './components.js';

const labels={pending:'در انتظار',confirmed:'تأیید شده',arrived:'مراجعه کرده',cancelled:'لغو شده',no_show:'عدم مراجعه'};
export async function reservationsPage(root, context) {
    const { signal, showReservationForm, showReservation, run } = context;
    let filter='all', page=1;
    const header=pageHeader('رزروها','درخواست‌های مهمانان و وضعیت میزها',button('＋ رزرو جدید',()=>showReservationForm(load),'mg-button mg-button--primary'));
    const tabs=el('div',{className:'mg-tabs'}), results=el('div');root.replaceChildren(header,panel('درخواست‌های رزرو',tabs,results));
    function renderTabs(){tabs.replaceChildren(...[['all','همه'],['pending','در انتظار'],['confirmed','تأیید شده'],['arrived','مراجعه کرده'],['cancelled','لغو شده']].map(([key,label])=>button(label,()=>{filter=key;page=1;renderTabs();load();},`mg-tab${filter===key?' is-active':''}`)));}
    let revision = 0;
    async function load(){ const current = ++revision;results.replaceChildren(empty('در حال دریافت رزروها…'));try{
        const params=new URLSearchParams({page:String(page),per_page:'25'});if(filter!=='all')params.set('status',filter);
        const response=await request('/reservations?'+params,{signal});if(signal.aborted || current !== revision)return;const items=list(response);if(!items.length){results.replaceChildren(empty('رزروی در این بخش وجود ندارد.'));return;}
        const cards=el('div',{className:'mg-reservation-list'});
        for(const item of items){const top=el('div',{className:'mg-order-top'},el('strong',{text:item.customer_name}),badge(labels[item.status]||item.status,item.status==='confirmed'?'success':item.status==='pending'?'warning':'neutral'));
            const details=el('div',{className:'mg-reservation-details'},el('span',{text:date(item.starts_at)}),el('span',{text:`${number(item.party_size)} نفر`}),el('span',{text:item.table?.name || 'میز تخصیص نیافته'}),el('span',{text:item.phone || '—'}));
            const actions=el('div',{className:'mg-actions'},button('جزئیات و مدیریت',()=>showReservation(item,load),'mg-button mg-button--primary'));
            cards.append(el('article',{className:'mg-reservation-card'},top,details,actions));}
        const pager=el('div',{className:'mg-pagination'},button('قبلی',()=>{if(page>1){page--;load();}}),el('span',{text:`صفحه ${number(response.current_page)} از ${number(response.last_page)}`}),button('بعدی',()=>{if(page<response.last_page){page++;load();}}));results.replaceChildren(cards,pager);
    }catch(e){if(current === revision && !signal.aborted && e.name!=='AbortError')results.replaceChildren(empty(e.message));}}
    renderTabs();await load();
}
