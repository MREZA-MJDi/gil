import { request, list } from './client.js';
import { element as el, button, panel, pageHeader, empty, badge, number, date } from './components.js';

const labels = { new:'جدید', confirmed:'تأیید شده', preparing:'در حال آماده‌سازی', ready:'آماده تحویل', delivered:'تحویل شده', cancelled:'لغو شده' };
const payments = { unpaid:'تسویه نشده', partial:'پرداخت ناقص', paid:'تسویه کامل', partially_refunded:'بازپرداخت جزئی', refunded:'بازپرداخت کامل' };
const next = { new:['confirmed','تأیید سفارش'], confirmed:['preparing','شروع آماده‌سازی'], preparing:['ready','آماده تحویل'], ready:['delivered','ثبت تحویل'] };

export async function ordersPage(root, context) {
    const { signal, navigate, showOrder, run, currency } = context;
    let active = 'all'; let query = ''; let page = 1;
    const header = pageHeader('سفارش‌ها', 'پیگیری سفارش‌های سالن، صندوق و بیرون‌بر', button('＋ سفارش جدید', () => navigate('pos'), 'mg-button mg-button--primary'));
    const filters = el('div', { className:'mg-filter-bar' });
    const search = el('input', { attrs:{type:'search', placeholder:'شماره سفارش، تلفن یا میز', 'aria-label':'جست‌وجوی سفارش'} });
    const tabs = el('div', { className:'mg-tabs', attrs:{'aria-label':'فیلتر سفارش‌ها'} });
    const result = el('div'); const section = panel('فهرست سفارش‌ها', filters, result); filters.append(search, tabs); root.replaceChildren(header, section);
    let debounce;
    search.addEventListener('input', () => { clearTimeout(debounce); debounce = setTimeout(() => { query = search.value.trim(); page = 1; load(); }, 300); });
    function renderTabs() { tabs.replaceChildren(...[['all','همه'],['open','در جریان'],['unsettled','تسویه‌نشده'],['ready','آماده تحویل']].map(([key,label]) => button(label, () => {active=key; page=1; renderTabs(); load();}, `mg-tab${active===key?' is-active':''}`))); }
    let revision = 0;
    async function load(){ const current = ++revision;
        result.replaceChildren(el('p',{className:'mg-empty',text:'در حال دریافت سفارش‌ها…'}));
        const params = new URLSearchParams({page:String(page), per_page:'25'}); if(query) params.set('q',query); if(active==='open') params.set('active','1'); else if(active==='unsettled') params.set('unsettled','1'); else if(active!=='all') params.set('status',active);
        try {
            const response = await request('/orders?'+params, {signal}); if(signal.aborted || current !== revision) return;
            const items = list(response); if(!items.length) { result.replaceChildren(empty('سفارشی پیدا نشد.')); return; }
            const cards = el('div',{className:'mg-order-list'});
            for(const order of items) {
                const top=el('div',{className:'mg-order-top'},el('strong',{text:order.number}),badge(labels[order.status] || order.status,order.status==='cancelled'?'danger':order.status==='ready'?'success':'info'),badge(payments[order.payment_status] || order.payment_status,order.payment_status==='paid'?'success':'warning'));
                const info=el('div',{className:'mg-order-info'},el('span',{text:order.table?.name || ({dine_in:'حضوری',takeaway:'بیرون‌بر',counter:'صندوق',online:'آنلاین'}[order.channel] || '—')}),el('span',{text:date(order.created_at)}),el('strong',{text:`${number(order.total)} ${currency()}`}));
                const actions=el('div',{className:'mg-actions'},button('جزئیات و فیش',()=>showOrder(order.id)));
                if(next[order.status]) actions.append(button(next[order.status][1],()=>run(() => request(`/orders/${order.id}/status`,{method:'PATCH',body:{status:next[order.status][0],reason:'تغییر وضعیت از پنل'}}),load),'mg-button mg-button--primary'));
                cards.append(el('article',{className:'mg-order-card'},top,info,actions));
            }
            const pagination=el('div',{className:'mg-pagination'},button('قبلی',()=>{if(page>1){page--;load();}}),el('span',{text:`صفحه ${number(response.current_page)} از ${number(response.last_page)}`}),button('بعدی',()=>{if(page<response.last_page){page++;load();}})); result.replaceChildren(cards,pagination);
        } catch(error) { if(current === revision && !signal.aborted && error.name!=='AbortError') result.replaceChildren(empty(error.message)); }
    }
    renderTabs(); await load();
}
