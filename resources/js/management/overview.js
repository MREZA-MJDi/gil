import { request, data } from './client.js';
import { element as el, button, panel, pageHeader, empty, badge, number } from './components.js';

export async function overview(root, navigate, signal) {
    const [result, settingResult] = await Promise.all([request('/dashboard', {signal}), request('/settings', {signal})]);
    if(signal.aborted)return;
    const info=data(result) || {}, currency=data(settingResult)?.currency_label || 'تومان';
    const money=n=>`${number(n)} ${currency}`;
    const stats=el('section',{className:'mg-overview-stats'});
    for(const [label,value,description,page] of [['فروش امروز',money(info.registered_sales),'سفارش‌های غیرلغوشده','orders'],['سفارش‌ها',number(info.orders_count),'همه وضعیت‌ها','orders'],['دریافتی خالص',money(info.collections_net),'پس از بازپرداخت','pos'],['مانده صورت‌حساب',money(info.open_invoice_amount),'سفارش‌های تسویه‌نشده','orders']]) {
        const card=button('',()=>navigate(page),'mg-overview-stat');card.append(el('small',{text:label}),el('strong',{text:value}),el('small',{text:description}));stats.append(card);
    }
    const alerts=el('div',{className:'mg-overview-alerts'});
    for(const [key,label,page] of [['pending_orders_count','سفارش تازه','orders'],['pending_reservations_count','رزرو در انتظار','reservations'],['low_stock_count','محصول کم‌موجود','inventory'],['pending_feedback_count','بازخورد در انتظار','feedback']]) if(Number(info[key])>0){const row=el('div',{className:'mg-dialog-row'},badge(number(info[key]),'warning'),el('span',{text:label}),button('بررسی',()=>navigate(page)));alerts.append(row);}
    if(!alerts.children.length)alerts.append(empty('موردی برای پیگیری وجود ندارد.'));
    const recent=el('div',{className:'mg-overview-alerts'});
    for(const order of info.recent_orders||[])recent.append(el('div',{className:'mg-dialog-row'},el('span',{text:order.number}),el('span',{text:order.table?.name || 'سفارش'}),el('strong',{text:money(order.total)}),button('مشاهده',()=>navigate('orders'))));
    if(!recent.children.length)recent.append(empty('هنوز سفارشی برای نمایش وجود ندارد.'));
    root.replaceChildren(pageHeader('امروز چه خبر است؟','فروش، سفارش‌ها و کارهای نیازمند رسیدگی',button('صندوق',()=>navigate('pos'),'mg-button mg-button--primary')),stats,el('div',{className:'mg-overview-grid'},panel('نیاز به اقدام',alerts),panel('تازه‌ترین سفارش‌ها',recent)));
}
