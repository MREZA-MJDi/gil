import { getSettings } from './settings.js';
import QRCode from 'qrcode';
import { request, data, list, newRequestKey } from './client.js';
import { buildPrintHtml } from './receipt.js';
import { element as el, button, number, date } from './components.js';

export const field=(label, input)=>el('label',{className:'mg-field'},el('span',{text:label}),input);
export const input=(name,type='text',value='')=>el('input',{attrs:{name,type,value}});
export const option=(value,text)=>el('option',{text,attrs:{value}});
export const select=(name,values)=>el('select',{attrs:{name}},...values.map(([value,text])=>option(value,text)));
export function dialog(title) {
    const overlay=el('div',{className:'mg-dialog-backdrop'}), box=el('section',{className:'mg-dialog',attrs:{role:'dialog','aria-modal':'true','aria-label':title}});
    const body=el('div',{className:'mg-dialog-body'}), error=el('p',{className:'mg-dialog-error',attrs:{role:'alert'}});
    const onKey=event=>{if(event.key==='Escape')close();};let locked=false;const close=()=>{if(locked){error.textContent='نتیجه درخواست نامشخص است؛ برای جلوگیری از ثبت تکراری، همان درخواست را دوباره ارسال کنید.';return;}overlay.remove();document.removeEventListener('keydown',onKey);};
    box.append(el('header',{className:'mg-dialog-header'},el('h2',{text:title}),button('×',close,'mg-dialog-close')),body,error); overlay.append(box); document.body.append(overlay);document.addEventListener('keydown',onKey);queueMicrotask(()=>box.querySelector('input:not([type=hidden]),select,textarea')?.focus());
    overlay.addEventListener('click',e=>{if(e.target===overlay)close();});
    return {body,error,close,lock:()=>{locked=true;},unlock:()=>{locked=false;}};
}
export function submitForm(d, fields, label, work, onSuccess) {
    const form=el('form',{className:'mg-dialog-form'},...fields), submit=el('button',{className:'mg-button mg-button--primary',text:label,attrs:{type:'submit'}});
    form.append(submit);d.body.append(form);let pending=null, key=newRequestKey();
    form.addEventListener('submit',async event=>{event.preventDefault();if(submit.disabled)return;
        if(!pending) pending=Object.fromEntries(new FormData(form)); submit.disabled=true;d.error.textContent='';
        try{const result=await work(pending,key);d.unlock();d.close();onSuccess?.(result);}
        catch(error){d.error.textContent=error.message;if(!error.uncertain){pending=null;key=newRequestKey();d.unlock();form.querySelectorAll('input,select,textarea').forEach(x=>{x.disabled=false;});}else{d.lock();form.querySelectorAll('input,select,textarea').forEach(x=>{x.disabled=true;});d.error.textContent+=' نتیجه نامشخص است؛ همین درخواست را دوباره ارسال کنید.';}}
        finally{submit.disabled=false;}
    });
}

export function tableForm(table, done) {
    const d=dialog(table?'ویرایش میز':'میز جدید');const name=input('name','text',table?.name||'');name.required=true;name.maxLength=80;
    const description=input('description','text',table?.description||'');description.maxLength=255;
    const seats=input('seats','number',table?.seats||4);seats.min=1;seats.max=30;seats.required=true;
    const shape=select('shape',[['round','گرد'],['square','مربع'],['long','مستطیل']]);shape.value=table?.shape||'round';
    submitForm(d,[field('نام میز',name),field('ظرفیت',seats),field('شکل میز',shape),field('توضیح',description)],'ذخیره',payload=>request(table?`/tables/${table.id}`:'/tables',{method:table?'PATCH':'POST',body:{...payload,seats:Number(payload.seats),...(!table?{pos_x:8,pos_y:8}:{})}}),done);
}
export async function qrDialog(table) {
    const d=dialog(`QR ${table.name}`);try{const url=new URL(table.menu_url,location.origin).href;const img=el('img',{className:'mg-qr-image',attrs:{alt:`QR منوی ${table.name}`,src:await QRCode.toDataURL(url,{width:360,margin:2})}});const link=el('a',{text:url,attrs:{href:url,target:'_blank',rel:'noopener noreferrer'}});d.body.append(img,link,button('کپی لینک',async()=>{try{await navigator.clipboard.writeText(url);}catch{window.prompt('لینک منو را کپی کنید:',url);}}),button('چاپ QR',()=>{const popup=window.open('','_blank');if(!popup){d.error.textContent='پنجره چاپ مسدود شده است.';return;}const heading=popup.document.createElement('h1');heading.textContent=table.name;const printImg=popup.document.createElement('img');printImg.src=img.src;printImg.alt=img.alt;popup.document.body.append(heading,printImg);printImg.onload=()=>popup.print();}));}catch(e){d.error.textContent=e.message;}
}
export function productDialog(product, done) {
    const d=dialog(product.name),form=el('form',{className:'mg-dialog-form'});const quantity=input('quantity','number','1');quantity.min=1;quantity.max=100;quantity.required=true;form.append(field('تعداد',quantity));
    for(const opt of (product.options || []).filter(o=>o.is_active)) {const control=input('option','checkbox',String(opt.id));control.dataset.optionType=opt.type;control.addEventListener('change',()=>{if(control.checked&&opt.type==='size')form.querySelectorAll('input[data-option-type="size"]').forEach(x=>{if(x!==control)x.checked=false;});});form.append(field(`${opt.name} · ${number(opt.price)} `,control));}
    form.append(el('button',{className:'mg-button mg-button--primary',text:'افزودن به سفارش',attrs:{type:'submit'}}));form.onsubmit=e=>{e.preventDefault();const ids=new Set(new FormData(form).getAll('option').map(Number));done({quantity:Math.min(100,Number(quantity.value)),options:(product.options||[]).filter(o=>ids.has(Number(o.id)))});d.close();};d.body.append(form);
}

export function shiftDialog(shift, refresh) {
    const open=shift?.status==='open', d=dialog(open?'مدیریت شیفت':'شروع شیفت');
    if(!open){const name=input('cashier_name');name.required=true;const amount=input('opening_cash','number','0');amount.min=0;amount.required=true;submitForm(d,[field('نام مسئول شیفت',name),field('موجودی آغازین',amount)],'باز کردن شیفت',body=>request('/cash-shift/open',{method:'POST',body:{...body,opening_cash:Number(body.opening_cash)}}),refresh);return;}
    d.body.append(el('p',{text:`وجه مورد انتظار: ${number(shift.expected_cash)} · مسئول: ${shift.cashier_name||'—'}`}));
    const counted=input('counted_cash','number');counted.min=0;counted.required=true;
    submitForm(d,[field('وجه نقد شمارش‌شده',counted),field('یادداشت',input('note'))],'بستن شیفت',body=>request(`/cash-shift/${shift.id}/close`,{method:'POST',body:{...body,counted_cash:Number(body.counted_cash)}}),refresh);
    d.body.append(button('ثبت ورود یا خروج وجه',()=>{d.close();const m=dialog('گردش وجه صندوق');const amount=input('amount','number');amount.min=1;amount.required=true;const reason=input('reason');reason.required=true;submitForm(m,[field('نوع',select('direction',[['in','ورود وجه'],['out','خروج وجه']])),field('مبلغ',amount),field('علت',reason)],'ثبت گردش',(body,key)=>request(`/cash-shift/${shift.id}/movements`,{method:'POST',key,body:{...body,amount:Number(body.amount),idempotency_key:key}}),refresh);}));
}

export async function orderDialog(id, refresh, currency) {
    const d=dialog('جزئیات سفارش');
    try {
        const [response,settings]=await Promise.all([request(`/orders/${id}`),getSettings()]);const order=data(response);
        d.body.append(el('h3',{text:order.number}),el('p',{text:`${order.table?.name || 'سفارش'} · ${date(order.created_at)}`}));
        for(const item of order.items||[]) d.body.append(el('div',{className:'mg-dialog-row'},el('span',{text:`${number(item.quantity)} × ${item.name}`}),el('strong',{text:`${number(item.line_total)} ${currency()}`})));
        const paid=(order.payments||[]).filter(p=>p.status==='succeeded').reduce((n,p)=>n+Number(p.amount||0),0), refunds=(order.refunds||[]).reduce((n,r)=>n+Number(r.amount||0),0), remaining=Math.max(0,Number(order.total)-paid+refunds);
        d.body.append(el('p',{text:`مبلغ کل: ${number(order.total)} ${currency()} · مانده: ${number(remaining)} ${currency()}`}));
        const actions=el('div',{className:'mg-actions'});
        for(const [type,label] of [['receipt','فیش مشتری'],['kitchen','فیش آشپزخانه'],['invoice','صورت‌حساب']]) actions.append(button(label,async()=>{
            const popup=window.open('about:blank','_blank','width=460,height=800');if(!popup){d.error.textContent='پنجره چاپ مسدود شده است.';return;}
            try{const response=await request(`/orders/${id}/${type==='kitchen'?'kitchen-slip':type}`);popup.document.open();popup.document.write(buildPrintHtml(data(response),type,settings));popup.document.close();popup.focus();setTimeout(()=>popup.print(),400);
                try{await request(`/orders/${id}/print-log`,{method:'POST',body:{type}});}catch(e){d.error.textContent='درخواست چاپ باز شد، اما ثبت گزارش چاپ ناموفق بود: '+e.message;}
            }catch(e){popup.close();d.error.textContent=e.message;}
        }));
        if(remaining>0 && order.status!=='cancelled')actions.append(button('ثبت پرداخت',()=>{d.close();paymentDialog(order,remaining,refresh,currency);},'mg-button mg-button--primary'));
        d.body.append(actions);
    }catch(error){d.error.textContent=error.message;}
}
function paymentDialog(order, remaining, refresh, currency) {
    const d=dialog(`پرداخت ${order.number}`), amount=input('amount','number',String(remaining));amount.min=1;amount.max=remaining;amount.required=true;
    d.body.append(el('p',{text:`مانده: ${number(remaining)} ${currency()}. پرداخت کارت‌خوان صرفاً پس از دریافت وجه ثبت شود.`}));
    submitForm(d,[field('مبلغ',amount),field('روش پرداخت',select('method',[['cash','نقدی'],['card_terminal','کارت‌خوان'],['online','آنلاین'],['other','سایر']])),field('شماره مرجع (اختیاری)',input('reference'))],'ثبت پرداخت',(body,key)=>request(`/orders/${order.id}/payments`,{method:'POST',key,body:{...body,amount:Number(body.amount),idempotency_key:key}}),refresh);
}
export function checkoutDialog({items,tableId,shift,onSuccess}, refresh, showOrder) {
    const d=dialog('ثبت سفارش');if(shift?.status!=='open'){d.body.append(el('p',{text:'ابتدا شیفت صندوق را باز کنید.'}));return;}
    const name=input('customer_name'),phone=input('customer_phone','tel');
    submitForm(d,[field('نام مشتری (اختیاری)',name),field('تلفن (اختیاری)',phone),field('توضیح (اختیاری)',input('customer_note'))],'ثبت سفارش',(body,key)=>request('/orders',{method:'POST',key,body:{...body,channel:tableId?'dine_in':'takeaway',restaurant_table_id:tableId?Number(tableId):null,payment_preference:'at_counter',discount:0,idempotency_key:key,items:items.map(item=>({product_id:item.product.id,quantity:item.quantity,options:(item.options||[]).map(o=>({id:o.id}))}))}}),response=>{onSuccess();refresh();const order=data(response);if(order?.id)showOrder(order.id);});
}

export async function reservationForm(done) {
    const d=dialog('رزرو جدید');try {
        const tables=list(await request('/tables?per_page=100')).filter(t=>t.is_active);
        const name=input('customer_name');name.required=true;const phone=input('phone','tel');phone.required=true;
        const count=input('party_size','number','2');count.min=1;count.max=50;count.required=true;
        const starts=input('starts_at','datetime-local');starts.required=true;const duration=input('duration_minutes','number','90');duration.min=30;duration.max=360;duration.required=true;
        submitForm(d,[field('نام مهمان',name),field('شماره تماس',phone),field('تعداد نفرات',count),field('تاریخ و ساعت',starts),field('مدت حضور (دقیقه)',duration),field('میز',select('restaurant_table_id',[['','بدون تخصیص'],...tables.map(t=>[String(t.id),t.name])])),field('توضیح',input('notes'))],'ثبت رزرو',(body,key)=>request('/reservations',{method:'POST',key,body:{...body,party_size:Number(body.party_size),duration_minutes:Number(body.duration_minutes),restaurant_table_id:body.restaurant_table_id?Number(body.restaurant_table_id):null,idempotency_key:key}}),done);
    }catch(error){d.error.textContent=error.message;}
}
export async function reservationDialog(item, done) {
    const d=dialog(`رزرو ${item.reference || ''}`);d.body.append(el('p',{text:`${item.customer_name} · ${number(item.party_size)} نفر · ${date(item.starts_at)}`}),el('p',{text:`میز: ${item.table?.name || 'تخصیص نیافته'} · تماس: ${item.phone || '—'}`}));
    try {const tables=list(await request('/tables?per_page=100')).filter(t=>t.is_active),table=select('table',[['','بدون تخصیص'],...tables.map(t=>[String(t.id),t.name])]);table.value=item.restaurant_table_id?String(item.restaurant_table_id):'';d.body.append(field('میز',table));
        const allowed={pending:[['confirmed','تأیید رزرو'],['cancelled','لغو']],confirmed:[['arrived','ثبت مراجعه'],['no_show','عدم مراجعه'],['cancelled','لغو']],arrived:[['cancelled','لغو']]}[item.status]||[];
        const actions=el('div',{className:'mg-actions'});for(const [status,label] of allowed)actions.append(button(label,async()=>{if(status==='cancelled'&&!confirm('این رزرو لغو شود؟'))return;try{await request(`/reservations/${item.id}/status`,{method:'PATCH',body:{status,restaurant_table_id:table.value?Number(table.value):null}});d.close();done();}catch(e){d.error.textContent=e.message;}},status==='confirmed'?'mg-button mg-button--primary':'mg-button'));d.body.append(actions);
    }catch(error){d.error.textContent=error.message;}
}
