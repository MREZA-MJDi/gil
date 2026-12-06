import { request, data } from './client.js';
import { getSettings } from './settings.js';
import { element as el, button, panel, pageHeader, empty, badge, statCard, meter, number, skeleton } from './components.js';
import { describeAlert } from './stock-alerts.js';
import { stockState, stateTone } from './inventory-api.js';

const SVG = 'http://www.w3.org/2000/svg';
const REFRESH_MS = 60_000;

/** Hourly sales: today (bars) against the same weekday last week (line). Plain SVG, no library. */
function salesChart(hours, comparison) {
    const peak = Math.max(1, ...hours, ...comparison);
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', '0 0 240 90'); svg.setAttribute('class', 'mg-chart'); svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'نمودار فروش ساعتی امروز در برابر هفته قبل');
    const make = (tag, attrs) => { const node = document.createElementNS(SVG, tag); for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v); return node; };
    hours.forEach((value, hour) => { const h = (value / peak) * 78; svg.append(make('rect', { x: hour * 10 + 1, y: 84 - h, width: 8, height: Math.max(h, 0.5), rx: 2, class: 'mg-chart-bar' })); });
    svg.append(make('polyline', { points: comparison.map((value, hour) => `${hour * 10 + 5},${84 - (value / peak) * 78}`).join(' '), class: 'mg-chart-line', fill: 'none' }));
    return svg;
}

export async function overview(root, navigate, signal) {
    let busy = false;
    const render = async quiet => {
        if (busy || signal.aborted) return;
        busy = true;
        try {
        const [result, settings] = await Promise.all([request('/dashboard', { signal }), getSettings()]);
        if (signal.aborted) return;
        const info = data(result) || {};
        const currency = settings?.currency_label || 'تومان';
        const money = n => `${number(n)} ${currency}`;
        const activity = info.activity || { hours: [], comparison: [] };

        const stats = el('section', { className: 'mg-overview-stats' },
            statCard('فروش امروز', money(info.registered_sales), 'سفارش‌های غیرلغوشده', () => navigate('orders')),
            statCard('سفارش‌ها', number(info.orders_count), 'همه وضعیت‌ها', () => navigate('orders')),
            statCard('دریافتی خالص', money(info.collections_net), 'پس از بازپرداخت', () => navigate('pos')),
            statCard('مانده صورت‌حساب', money(info.open_invoice_amount), 'سفارش‌های تسویه‌نشده', () => navigate('orders')));

        const todo = el('div', { className: 'mg-overview-alerts' });
        for (const [key, label, page, tone] of [
            ['low_stock_ingredients_count', 'ماده اولیه رو به اتمام', 'inventory', 'danger'], ['pending_orders_count', 'سفارش تازه', 'orders', 'warning'],
            ['pending_reservations_count', 'رزرو در انتظار', 'reservations', 'warning'], ['low_stock_count', 'محصول کم‌موجود', 'menu', 'warning'],
            ['pending_feedback_count', 'بازخورد در انتظار', 'feedback', 'neutral'],
        ]) if (Number(info[key]) > 0) todo.append(el('div', { className: 'mg-dialog-row' }, badge(number(info[key]), tone), el('span', { text: label }), pages.has(page) ? button('بررسی', () => navigate(page)) : null));
        if (!todo.children.length) todo.append(empty('همه‌چیز مرتب است؛ موردی برای پیگیری نیست.'));

        const lowItems = info.low_stock_ingredients || [];
        const stockTile = el('div', { className: 'mg-overview-alerts' }, ...(lowItems.length ? lowItems.map(item => {
            const threshold = Number(item.low_stock_threshold) || 1;
            return el('div', { className: 'mg-stock-row' }, el('span', { text: describeAlert(item) }), meter((Number(item.stock_quantity) / threshold) * 100, stateTone[stockState({ ...item, is_active: true })]));
        }) : [empty('موجودی همه مواد اولیه کافی است.')]));

        const lists = (rows, render) => el('div', { className: 'mg-overview-alerts' }, ...(rows.length ? rows.map(render) : [empty('هنوز موردی ثبت نشده است.')]));
        const popular = lists(info.popular_products || [], p => el('div', { className: 'mg-dialog-row' }, el('span', { text: p.name }), el('strong', { text: `${number(p.units_sold)} عدد` })));
        const recent = lists(info.recent_orders || [], o => el('div', { className: 'mg-dialog-row' }, el('span', { text: o.number }), el('span', { text: o.table?.name || 'سفارش' }), el('strong', { text: money(o.total) }), button('مشاهده', () => navigate('orders'))));

        root.replaceChildren(
            pageHeader('امروز چه خبر است؟', 'فروش، سفارش‌ها و کارهای نیازمند رسیدگی', button('صندوق', () => navigate('pos'), 'mg-button mg-button--primary')),
            stats,
            el('div', { className: 'mg-overview-grid' },
                panel('نیاز به اقدام', todo),
                panel('انبار', stockTile, el('div', { className: 'mg-overview-alerts' }, button('رفتن به انبار', () => navigate('inventory'), 'mg-button mg-button--primary'))),
                panel('فروش ساعتی (میله: امروز، خط: هفته قبل)', el('div', { className: 'mg-overview-alerts' }, salesChart(activity.hours, activity.comparison))),
                panel('پرفروش‌های هفته', popular),
                panel('تازه‌ترین سفارش‌ها', recent)));
        } finally { busy = false; }
    };
    const pages = new Set(['orders', 'pos', 'reservations', 'inventory', 'tables', 'recipes', 'feedback', 'menu']);
    await render(false);
    if (signal.aborted) return;
    const timer = setInterval(() => { if (!document.hidden) render(true).catch(() => {}); }, REFRESH_MS);
    signal.addEventListener('abort', () => clearInterval(timer), { once: true });
}
