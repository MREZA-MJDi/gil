import '../../css/management/operations.css';
import { sections } from './navigation.js';
import { getSettings } from './settings.js';
import { element as el, skeleton } from './components.js';
import { mountOperations } from './operations.js';
import { watchStockAlerts, describeAlert } from './stock-alerts.js';

const paths = {"overview":"M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z","pos":"M4 3h16v18H4z M8 7h8 M8 11h8 M8 15h2 M14 15h2","orders":"M5 3h14v18l-3-2-4 2-4-2-3 2z M8 8h8 M8 12h8","tables":"M3 5h18v9H3z M6 14v6 M18 14v6","reservations":"M3 5h18v16H3z M7 3v4 M17 3v4 M3 10h18 M8 14h2 M14 14h2","kitchen":"M4 12h16 M6 12a6 6 0 0 1 12 0 M3 16h18 M12 4v2","qr":"M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h3v3h4v4h-7z","menu":"M4 3h7v18H4z M13 3h7v18h-7z M6 7h3 M15 7h3","inventory":"M3 7l9-4 9 4v13H3z M3 7l9 5 9-5 M12 12v8","recipes":"M6 3h12v18H6z M9 7h6 M9 11h6 M9 15h4","feedback":"M3 4h18v13H9l-6 4z M7 9h10 M7 13h6","expenses":"M4 5h16v14H4z M8 12h8 M12 8v8","reports":"M4 3v18h17 M8 17v-5 M13 17V8 M18 17V4","settings":"M12 3v3 M12 18v3 M3 12h3 M18 12h3 M6 6l2 2 M16 16l2 2 M6 18l2-2 M16 8l2-2 M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8","media":"M3 4h18v16H3z M3 16l6-6 4 4 3-3 5 5 M16 7h1"};
function navIcon(id) { const ns='http://www.w3.org/2000/svg'; const svg=document.createElementNS(ns,'svg'); for(const [k,v] of Object.entries({viewBox:'0 0 24 24',width:'21',height:'21',fill:'none',stroke:'currentColor','stroke-width':'1.6','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'})) svg.setAttribute(k,v); const path=document.createElementNS(ns,'path');path.setAttribute('d',paths[id]);svg.append(path);return svg; }
const pages = sections.flatMap(group => group.items).map(([id, label, icon]) => [id, icon, label]);
const operational = new Set(['overview', 'orders', 'reservations', 'inventory', 'recipes', 'tables']);
const legacy = { pos: 'pos', menu: 'menu', kitchen: 'kds', settings: 'settings', media: 'settings', qr: 'qr' };
export async function mountManagement(host) {
    let active = new URL(location.href).searchParams.get('page') || 'overview';
    active = ({dash:'overview', inv:'inventory', res:'reservations', floor:'tables'})[active] || active;
    let dispose = () => {};
    let controller = new AbortController();
    let stockTotal = 0;
    const app = el('div', { className: 'mg-shell', attrs: { dir: 'rtl' } });
    const nav = el('nav', { className: 'mg-rail', attrs: { 'aria-label': 'بخش‌های پنل' } });
    const banner = el('aside', { className: 'mg-stock-alert', attrs: { role: 'status', 'aria-live': 'polite', hidden: '' } });
    const main = el('main', { className: 'mg-workspace' });
    const brand = el('b', { text: 'گیلاس' });
    app.append(nav, el('div', { className: 'mg-stage' }, banner, main));
    host.replaceChildren(app);
    getSettings().then(settings => { if (settings?.name) brand.textContent = settings.name; }).catch(() => {});

    function renderNav() {
        nav.replaceChildren(brand, ...sections.map(group => el('section',{className:'mg-nav-group'},el('h2',{text:group.title}),...group.items.map(([id,label]) => {
            const item = el('button', { className: `mg-rail-item${active === id ? ' is-active' : ''}`, attrs: { type: 'button', 'aria-current': active === id ? 'page' : null } },
                navIcon(id), el('small', { text: label }),
                id === 'inventory' && stockTotal ? el('em', { className: 'mg-rail-badge', text: String(stockTotal) }) : null);
            item.onclick = () => navigate(id);
            return item;
        }))), Object.assign(document.createElement("button"), {className:"mg-rail-item", textContent:"خروج", onclick: () => document.querySelector("#logout").requestSubmit()}));
    }

    const stock = watchStockAlerts(({ items, total }) => {
        if (stockTotal !== total) { stockTotal = total; renderNav(); }
        if (!total) { banner.hidden = true; return; }
        const go = el('button', { className: 'mg-button', text: `بررسی انبار (${total})`, attrs: { type: 'button' } });
        go.onclick = () => navigate('inventory');
        banner.replaceChildren(el('span', { text: `هشدار موجودی: ${items.map(describeAlert).join('، ')}` }), go);
        banner.hidden = false;
    });

    function navigate(id) {
        if (!pages.some(([key]) => key === id)) return;
        const url = new URL(location.href);
        url.searchParams.set('page', legacy[id] || id);
        if (legacy[id]) { location.assign(url); return; }
        if (url.href !== location.href) history.pushState(null, '', url);
        active = id; dispose(); controller.abort(); controller = new AbortController(); renderNav();
        if (id === 'overview') {
            main.replaceChildren(skeleton(6));
            const signal = controller.signal;
            import('./overview.js').then(m => m.overview(main, navigate, signal)).catch(e => { if (!signal.aborted && e.name !== 'AbortError') main.textContent = e.message; });
            dispose = () => {};
        } else dispose = mountOperations(main, id, navigate, { refreshAlerts: stock.refresh });
    }
    const onHistory = () => { const id = new URL(location.href).searchParams.get('page') || 'overview'; if (operational.has(id)) navigate(id); else location.reload(); };
    window.addEventListener('popstate', onHistory);
    navigate(operational.has(active) || pages.some(([id]) => id === active) ? active : 'overview');
    return () => { window.removeEventListener('popstate', onHistory); dispose(); stock.stop(); controller.abort(); host.replaceChildren(); };
}
