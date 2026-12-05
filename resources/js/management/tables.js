import { request, list } from './client.js';
import { element as el, button, panel, pageHeader, empty, badge, number } from './components.js';

export async function tablesPage(root, context) {
    const { signal, showTableForm, showQr, navigate, run } = context;
    let filter = 'all';
    const header = pageHeader('میزها و QR', 'مدیریت میزها و دسترسی مشتری به منوی هر میز', button('＋ میز جدید', () => showTableForm(null, load), 'mg-button mg-button--primary'));
    const filterBar = el('div', {className:'mg-tabs'}); const grid = el('div', {className:'mg-table-grid'});
    root.replaceChildren(header, filterBar, grid);
    let tables = [];
    function render() {
        filterBar.replaceChildren(...[['all','همه میزها'],['active','فعال'],['inactive','غیرفعال'],['orders','دارای سفارش باز']].map(([key,label])=>button(label,()=>{filter=key;render();},`mg-tab${filter===key?' is-active':''}`)));
        const selected=tables.filter(t=>filter==='all'||(filter==='active'&&t.is_active)||(filter==='inactive'&&!t.is_active)||(filter==='orders'&&Number(t.open_orders_count)>0));
        if(!selected.length){grid.replaceChildren(empty('میزی برای نمایش وجود ندارد.'));return;}
        grid.replaceChildren(...selected.map(table => {
            const title=el('div',{className:'mg-table-title'},el('span',{className:'mg-table-icon',text:'▦'}),el('div',{},el('h2',{text:table.name}),el('p',{text:table.description || 'میز مجموعه'})),badge(table.is_active?'فعال':'غیرفعال',table.is_active?'success':'neutral'));
            const state=el('p',{className:'mg-table-state',text:`${number(table.open_orders_count)} سفارش باز`});
            const actions=el('div',{className:'mg-actions'},button('نمایش و چاپ QR',()=>showQr(table),'mg-button mg-button--primary'),button('ویرایش',()=>showTableForm(table,load)),button('سفارش‌ها',()=>navigate('orders')));
            const toggle=button(table.is_active?'غیرفعال‌سازی':'فعال‌سازی',()=>{if(confirm(`وضعیت «${table.name}» تغییر کند؟`)) run(()=>request(`/tables/${table.id}`,{method:'PATCH',body:{is_active:!table.is_active}}),load);},'mg-button mg-button--subtle');
            return el('article',{className:'mg-table-card'},title,state,actions,toggle);
        }));
    }
    async function load(){grid.replaceChildren(empty('در حال دریافت میزها…'));try{const result=await request('/tables?per_page=100',{signal});if(signal.aborted)return;tables=list(result);render();}catch(e){if(e.name!=='AbortError')grid.replaceChildren(empty(e.message));}}
    await load();
}
