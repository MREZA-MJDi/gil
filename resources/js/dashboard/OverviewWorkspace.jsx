import React from 'react';
import './overview-workspace.css';

const number = value => new Intl.NumberFormat('fa-IR').format(Number(value || 0));
const amount = value => number(value) + ' ' + (window.__restaurantCurrencyLabel || document.querySelector('meta[name="currency-label"]')?.content || 'تومان');

export default function OverviewWorkspace({ dashboard = {}, onNavigate, onNewOrder, onOrderOpen }) {
    const stats = [
        ['فروش ثبت‌شده امروز', amount(dashboard.registered_sales), 'سفارش‌های غیرلغوشده', 'reports'],
        ['دریافتی خالص امروز', amount(dashboard.collections_net), 'پس از کسر بازپرداخت', 'pos'],
        ['سفارش‌های امروز', number(dashboard.orders_count), 'شامل همه وضعیت‌ها', 'orders'],
        ['مانده صورت‌حساب‌ها', amount(dashboard.open_invoice_amount), 'سفارش‌های تسویه‌نشده', 'orders'],
    ];
    const alerts = [
        [dashboard.pending_orders_count, 'سفارش در انتظار بررسی', 'orders'],
        [dashboard.pending_reservations_count, 'رزرو در انتظار بررسی', 'reservations'],
        [dashboard.low_stock_count, 'محصول با موجودی کم', 'inventory'],
        [dashboard.pending_feedback_count, 'بازخورد در انتظار رسیدگی', 'customers'],
    ].filter(([count]) => Number(count) > 0);
    const status = { new:'جدید', confirmed:'تأیید شده', preparing:'در حال آماده‌سازی', ready:'آماده تحویل', delivered:'تحویل شده', cancelled:'لغو شده' };

    return <div className="workspace-overview" dir="rtl">
        <header className="workspace-overview-header"><div><span>مدیریت روزانه</span><h1>نمای کلی رستوران</h1><p>فروش، سفارش‌ها و کارهایی که به توجه نیاز دارند.</p></div><div className="workspace-overview-actions"><button type="button" onClick={() => onNavigate('pos')}>صندوق</button><button type="button" className="is-primary" onClick={onNewOrder}>＋ ثبت سفارش</button></div></header>
        <section className="workspace-stats" aria-label="آمار امروز">{stats.map(([label, value, hint, page]) => <button type="button" className="workspace-stat" key={label} onClick={() => onNavigate(page)}><span>{label}</span><strong>{value}</strong><small>{hint}</small></button>)}</section>
        <div className="workspace-overview-grid">
            <section className="workspace-panel"><div className="workspace-panel-heading"><h2>آخرین سفارش‌ها</h2><button type="button" onClick={() => onNavigate('orders')}>همه سفارش‌ها ←</button></div>{dashboard.recent_orders?.length ? <div className="workspace-table-wrap"><table><thead><tr><th>سفارش</th><th>نوع</th><th>مبلغ</th><th>وضعیت</th><th></th></tr></thead><tbody>{dashboard.recent_orders.map(order => <tr key={order.id}><td>{order.number}</td><td>{order.table?.name || ({dine_in:'حضوری',takeaway:'بیرون‌بر',counter:'صندوق',online:'آنلاین'}[order.channel] || '—')}</td><td>{amount(order.total)}</td><td><span className="workspace-status">{status[order.status] || order.status}</span></td><td><button type="button" onClick={() => onOrderOpen(order.id)}>جزئیات</button></td></tr>)}</tbody></table></div> : <p className="workspace-empty">هنوز سفارشی برای نمایش وجود ندارد.</p>}</section>
            <section className="workspace-panel"><div className="workspace-panel-heading"><h2>نیاز به توجه</h2></div>{alerts.length ? <div className="workspace-alerts">{alerts.map(([count, label, page]) => <button type="button" key={page} onClick={() => onNavigate(page)}><span className="workspace-alert-count">{number(count)}</span><span>{label}</span><span aria-hidden="true">←</span></button>)}</div> : <p className="workspace-empty">در حال حاضر موردی برای پیگیری وجود ندارد.</p>}</section>
        </div>
        <div className="workspace-overview-grid workspace-overview-secondary">
            <section className="workspace-panel"><div className="workspace-panel-heading"><h2>رزروهای اخیر</h2><button type="button" onClick={() => onNavigate('reservations')}>مدیریت رزروها ←</button></div>{dashboard.recent_reservations?.length ? <div className="workspace-alerts">{dashboard.recent_reservations.map(item => <button type="button" key={item.id} onClick={() => onNavigate('reservations')}><span>{item.customer_name}</span><span>{number(item.party_size)} نفر</span><span>{item.starts_at ? new Intl.DateTimeFormat('fa-IR-u-ca-persian', {dateStyle:'short',timeStyle:'short',timeZone:'Asia/Tehran'}).format(new Date(item.starts_at)) : '—'}</span></button>)}</div> : <p className="workspace-empty">رزروی برای نمایش وجود ندارد.</p>}</section>
            <section className="workspace-panel"><div className="workspace-panel-heading"><h2>محصولات پرفروش</h2><button type="button" onClick={() => onNavigate('reports')}>گزارش فروش ←</button></div>{dashboard.popular_products?.length ? <div className="workspace-alerts">{dashboard.popular_products.map((item,index) => <button type="button" key={String(item.product_id)+'-'+index} onClick={() => onNavigate('reports')}><span>{item.name}</span><span>{number(item.units_sold)} فروش در ۷ روز</span></button>)}</div> : <p className="workspace-empty">در ۷ روز اخیر فروشی ثبت نشده است.</p>}</section>
        </div>
        <section className="workspace-panel workspace-quick"><div className="workspace-panel-heading"><h2>دسترسی سریع</h2></div><div>{[['صندوق و شیفت','pos'],['منو و محصولات','menu'],['رزروها','reservations'],['گزارش فروش','reports']].map(([label,page]) => <button type="button" key={page} onClick={() => onNavigate(page)}>{label}<span aria-hidden="true">←</span></button>)}</div></section>
    </div>;
}
