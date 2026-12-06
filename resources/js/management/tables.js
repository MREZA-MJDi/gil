import { request, list } from './client.js';
import { element as el, button, panel, pageHeader, empty, badge, number, toast, confirmDialog, skeleton } from './components.js';

export const clampPosition = value => Math.max(0, Math.min(100, Math.round(value)));
export async function tablesPage(root, context) {
    const {signal, showTableForm, showQr, showOrder} = context;
    let tables=[], selectedId=null, editing=false, saving=false;
    const floor=el('div',{className:'mg-floor-map',attrs:{'aria-label':'نقشه سالن'}});
    const details=el('aside',{className:'mg-floor-details'});
    const summary=el('div',{className:'mg-floor-summary'});
    const edit=button('ویرایش چیدمان',()=>{if(saving)return;editing=!editing;render();});
    root.replaceChildren(pageHeader('نقشه سالن','میزها، مهمانان و سفارش‌های باز در یک نگاه',edit,button('＋ میز جدید',()=>showTableForm(null,load),'mg-button mg-button--primary')),summary,el('div',{className:'mg-floor-layout'},floor,details));
    function renderDetails(){
        const t=tables.find(x=>x.id===selectedId);
        if(!t){details.replaceChildren(el('h2',{text:'سالن رستوران'}),empty('برای مشاهده سفارش‌ها و QR یک میز را انتخاب کنید.'));return;}
        details.replaceChildren(el('h2',{text:t.name}),badge(!t.is_active?'غیرفعال':t.open_orders_count?'در حال سرویس':'آزاد',t.is_active&&!t.open_orders_count?'success':'neutral'),el('p',{text:number(t.seats)+' نفر · '+(t.description||'میز سالن')}),...((t.orders||[]).map(o=>button(o.number,()=>showOrder(o.id),'mg-button'))),button('نمایش و چاپ QR',()=>showQr(t),'mg-button mg-button--primary'),button('ویرایش مشخصات',()=>showTableForm(t,load)),button(t.is_active?'بایگانی میز':'فعال‌سازی',async()=>{if(await confirmDialog('وضعیت میز تغییر کند؟')){try{await request('/tables/'+t.id,{method:'PATCH',body:{is_active:!t.is_active}});await load();}catch(e){toast(e.message,'danger');}}}));
    }
    function render(){
        if(signal.aborted)return;
        edit.textContent=editing?'پایان ویرایش':'ویرایش چیدمان';edit.setAttribute('aria-pressed',String(editing));
        summary.replaceChildren(...[['آزاد',tables.filter(t=>t.is_active&&!t.open_orders_count).length,'free'],['در حال سرویس',tables.filter(t=>t.is_active&&t.open_orders_count).length,'busy'],['غیرفعال',tables.filter(t=>!t.is_active).length,'inactive']].map(([label,count,state])=>el('div',{className:'mg-floor-count'},el('i',{className:'mg-floor-dot '+state}),el('strong',{text:number(count)}),el('span',{text:label}))));
        floor.classList.toggle('is-editing',editing);
        floor.replaceChildren(...tables.map((t,i)=>{
            const state=!t.is_active?'inactive':t.open_orders_count?'busy':'free';
            const node=button('',()=>{selectedId=t.id;renderDetails();floor.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===node)));},'mg-floor-table '+state+' shape-'+(t.shape||'square'));
            node.setAttribute('aria-label',t.name+'، '+number(t.seats)+' نفر');node.setAttribute('aria-pressed',String(selectedId===t.id));
            node.append(el('strong',{text:t.name}),el('small',{text:number(t.seats)+' نفر'}));
            const position=(x,y)=>{node.style.insetInlineStart='calc((100% - var(--table-w)) * '+x/100+')';node.style.top='calc((100% - var(--table-h)) * '+y/100+')';};
            position(t.pos_x??(i%4)*25,t.pos_y??Math.min(100,Math.floor(i/4)*25));
            node.onpointerdown=e=>{
                if(!editing||saving||e.button!==0)return;
                const rect=floor.getBoundingClientRect(), box=node.getBoundingClientRect(), x=Number(t.pos_x??(i%4)*25),y=Number(t.pos_y??Math.min(100,Math.floor(i/4)*25));
                let nx=x,ny=y,moved=false;
                node.setPointerCapture(e.pointerId);
                const cleanup=()=>{node.onpointermove=node.onpointerup=node.onpointercancel=node.onlostpointercapture=null;};
                node.onpointermove=ev=>{const dx=ev.clientX-e.clientX,dy=ev.clientY-e.clientY;if(Math.abs(dx)+Math.abs(dy)>4)moved=true;if(!moved)return;nx=clampPosition(x-dx/Math.max(1,rect.width-box.width)*100);ny=clampPosition(y+dy/Math.max(1,rect.height-box.height)*100);position(nx,ny);};
                node.onpointercancel=node.onlostpointercapture=()=>{cleanup();position(x,y);};
                node.onpointerup=async()=>{cleanup();if(!moved)return;saving=true;try{await request('/tables/'+t.id,{method:'PATCH',body:{pos_x:nx,pos_y:ny}});t.pos_x=nx;t.pos_y=ny;toast('چیدمان ذخیره شد','success');}catch(err){position(x,y);toast(err.message,'danger');}finally{saving=false;}};
            };
            return node;
        }));
        if(!tables.length)floor.append(empty('هنوز میزی ثبت نشده است.'));
        renderDetails();
    }
    async function load(){if(signal.aborted)return;floor.replaceChildren(skeleton(3));try{let page=1, response, all=[];do{response=await request('/tables?per_page=100&page='+page,{signal});all.push(...list(response));page++;}while(page<=response.last_page&&!signal.aborted);if(signal.aborted)return;tables=all;render();}catch(e){if(!signal.aborted)floor.replaceChildren(empty(e.message));}}
    await load();
}
