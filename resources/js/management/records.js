import { request } from './client.js';
import { element as el, pageHeader, panel, emptyState, button, date, number } from './components.js';
import { recentMonths } from './report-periods.js';

async function recordsPage(root, context, path, title, actions) {
    let page = 1;
    const list = el('div', {className:'mg-overview-alerts'});
    async function reload() {
        const result = await request(path + '?page=' + page, {signal: context.signal});
        if (context.signal.aborted) return;
        list.replaceChildren(...result.data.map(row => actions(row, reload)));
        if (!result.data.length) list.append(emptyState('موردی ثبت نشده است.'));
        for (const [label, next] of [['قبلی',page-1],['بعدی',page+1]]) {
            if (next >= 1 && next <= result.last_page) list.append(button(label, () => { page = next; reload().catch(e => list.textContent = e.message); }));
        }
    }
    root.replaceChildren(pageHeader(title,''), panel(title,list));
    await reload();
}
export function feedbackPage(root, context) {
    return recordsPage(root, context, '/feedback', 'بازخورد مشتریان', (row,reload) =>
        el('article', {className:'mg-dialog-row'}, el('strong',{text:row.customer_name}), el('p',{text:row.message}),
           button('پاسخ',async () => {
               const {dialog,submitForm,field,input,select} = await import('./dialogs.js');
               const d = dialog('پاسخ به بازخورد');
               const status = select('status',[['new','تازه'],['in_progress','در حال پیگیری'],['resolved','رسیدگی شده'],['closed','بسته']]);
               status.value = row.status;
               submitForm(d,[field('وضعیت',status),field('پاسخ',input('admin_response','text',row.admin_response || ''))],'ذخیره',
                   body => request('/feedback/'+row.id+'/response',{method:'PATCH',body,signal:context.signal}),reload);
           })));
}
export async function expensesPage(root, context) {
    await recordsPage(root,context,'/expenses','هزینه‌ها', row => el('article',{className:'mg-dialog-row'},
        el('strong',{text:row.title}),el('span',{text:number(row.amount)+' '+context.currency()}),el('small',{text:date(row.created_at)})));
    if(context.signal.aborted) return;
    root.querySelector('.mg-actions').append(button('ثبت هزینه',async () => {
        const {dialog,submitForm,field,input,select} = await import('./dialogs.js');
        submitForm(dialog('ثبت هزینه'),[field('عنوان',input('title')),field('مبلغ',input('amount','number')),field('دسته',select('category',[['rent','اجاره'],['payroll','حقوق'],['utilities','قبوض'],['ingredients','مواد اولیه'],['repairs','تعمیرات'],['packaging','بسته‌بندی'],['transport','حمل'],['other','سایر']])),field('پرداخت',select('payment_method',[['cash','نقد'],['card_terminal','کارت‌خوان'],['online','آنلاین'],['other','سایر']]))],'ذخیره',
            (body,key)=>request('/expenses',{method:'POST',body:{...body,is_paid:true},key,signal:context.signal}),()=>expensesPage(root,context));
    }));
}
export async function reportsPage(root,context) {
    const month = recentMonths(1)[0];
    const {data} = await request('/reports/sales?from='+month.from+'&to='+month.to,{signal:context.signal});
    if(context.signal.aborted) return;
    root.replaceChildren(pageHeader('گزارش فروش',month.label), panel('خلاصه فروش',
        ...[['فروش ثبت‌شده',data.summary.registered_sales],['دریافتی خالص',data.summary.collections_net]].map(([label,value])=>el('p',{},el('b',{text:label+' ' }),el('span',{text:number(value)+' '+context.currency()})))),
        panel('پرفروش‌ها', ...data.top_products.map(row=>el('p',{text:row.name+' · '+number(row.units_sold)+' عدد'}))));
}
