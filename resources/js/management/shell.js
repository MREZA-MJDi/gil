import '../../css/management/operations.css';
import { getSettings } from './settings.js';
import { element as el, skeleton } from './components.js';
import { mountOperations } from './operations.js';
import { watchStockAlerts, describeAlert } from './stock-alerts.js';

const pages = [
    ['overview', '📊', 'داشبورد'], ['pos', '🧾', 'صندوق'], ['tables', '🪑', 'میزها'], ['orders', '👨‍🍳', 'سفارش‌ها'],
    ['reservations', '📅', 'رزرو'], ['inventory', '📦', 'انبار'], ['recipes', '📖', 'رسپی'],
];

export async function mountManagement(host) {
    let active = 'overview';
    let dispose = () => {};
    let controller = new AbortController();
    let stockTotal = 0;
    const app = el('div', { className: 'mg-shell', attrs: { dir: 'rtl' } });
    const nav = el('nav', { className: 'mg-rail', attrs: { 'aria-label': 'بخش‌های پنل' } });
    const banner = el('aside', { className: 'mg-stock-alert', attrs: { role: 'status', 'aria-live': 'polite', hidden: '' } });
    const main = el('main', { className: 'mg-workspace' });
    const brand = el('b', { text: 'پنل' });
    app.append(nav, el('div', { className: 'mg-stage' }, banner, main));
    host.replaceChildren(app);
    getSettings().then(settings => { if (settings?.name) brand.textContent = settings.name; }).catch(() => {});

    function renderNav() {
        nav.replaceChildren(brand, ...pages.map(([id, icon, label]) => {
            const item = el('button', { className: `mg-rail-item${active === id ? ' is-active' : ''}`, attrs: { type: 'button', 'aria-current': active === id ? 'page' : null } },
                el('span', { text: icon, attrs: { 'aria-hidden': 'true' } }), el('small', { text: label }),
                id === 'inventory' && stockTotal ? el('em', { className: 'mg-rail-badge', text: String(stockTotal) }) : null);
            item.onclick = () => navigate(id);
            return item;
        }));
    }

    const stock = watchStockAlerts(({ items, total }) => {
        stockTotal = total; renderNav();
        if (!total) { banner.hidden = true; return; }
        const go = el('button', { className: 'mg-button', text: `بررسی انبار (${total})`, attrs: { type: 'button' } });
        go.onclick = () => navigate('inventory');
        banner.replaceChildren(el('span', { text: `هشدار موجودی: ${items.map(describeAlert).join('، ')}` }), go);
        banner.hidden = false;
    });

    function navigate(id) {
        if (!pages.some(([key]) => key === id)) return;
        active = id; dispose(); controller.abort(); controller = new AbortController(); renderNav();
        if (id === 'overview') {
            main.replaceChildren(skeleton(6));
            const signal = controller.signal;
            import('./overview.js').then(m => m.overview(main, navigate, signal)).catch(e => { if (e.name !== 'AbortError') main.textContent = e.message; });
            dispose = () => {};
        } else dispose = mountOperations(main, id, navigate, { refreshAlerts: stock.refresh });
    }
    navigate(active);
    return () => { dispose(); stock.stop(); controller.abort(); host.replaceChildren(); };
}
