import { element as el, button, panel, pageHeader, emptyState, skeleton, statCard, meter, badge, number, toast } from './components.js';
import { fetchStock, stockState, stateLabel, stateTone, sortByUrgency, suggestedPurchase, unitLabel, useUnitOf, ratioOf, toUseAmount } from './inventory-api.js';
import { ingredientDialog, movementDialog } from './stock-dialogs.js';
import { consumptionReport } from './inventory-report.js';

const FILTERS = [['all', 'همه'], ['low', 'نیاز به خرید'], ['ok', 'عادی'], ['inactive', 'غیرفعال']];

function matches(item, filter) {
    if (filter === 'inactive') return !item.is_active;
    if (!item.is_active) return false;
    if (filter === 'low') return stockState(item) !== 'ok';
    if (filter === 'ok') return stockState(item) === 'ok';
    return true;
}

export async function inventoryPage(root, context) {
    const { signal, refreshAlerts, currency } = context;
    let ingredients = [];
    let filter = 'all';
    let query = '';
    let view = 'items';

    const content = el('div');
    const viewTabs = el('div', { className: 'mg-tabs' });
    const stats = el('section', { className: 'mg-overview-stats' });
    const filterBar = el('div', { className: 'mg-filter-bar' });
    const search = el('input', { attrs: { type: 'search', placeholder: 'جستجوی ماده اولیه…', 'aria-label': 'جستجوی ماده اولیه' } });
    const list = el('div');
    const header = pageHeader('موجودی و انبار', 'واحد و اندازه هر ماده را خودتان تعریف کنید؛ با هر فروش، مصرف از روی رسپی کم می‌شود.',
        button('کپی لیست خرید', copyShoppingList, 'mg-button'),
        button('＋ ماده اولیه جدید', () => ingredientDialog(null, reload), 'mg-button mg-button--primary'));

    root.classList.add('gilas-inventory');
    root.replaceChildren(header, viewTabs, content);

    async function reload() { await load(); refreshAlerts(); }

    function copyShoppingList() {
        const needed = ingredients.filter(item => item.is_active && stockState(item) !== 'ok');
        if (!needed.length) { toast('الان چیزی برای خرید لازم نیست.'); return; }
        const text = sortByUrgency(needed).map(item => `${item.name}: ${number(suggestedPurchase(item))} ${unitLabel(item)}`).join('\n');
        navigator.clipboard?.writeText(text).then(() => toast('لیست خرید کپی شد.'), () => toast(text));
    }

    function drawViewTabs() {
        viewTabs.replaceChildren(...[['items', 'مواد اولیه'], ['report', 'گزارش مصرف ماهانه']].map(([key, label]) =>
            button(label, () => { view = key; drawViewTabs(); drawView(); }, `mg-tab${view === key ? ' is-active' : ''}`)));
    }

    function drawStats() {
        const active = ingredients.filter(item => item.is_active);
        const low = active.filter(item => stockState(item) !== 'ok');
        const critical = active.filter(item => stockState(item) === 'danger');
        const value = active.reduce((sum, item) => sum + Number(item.stock_quantity) * Number(item.cost_per_unit || 0), 0);
        stats.replaceChildren(
            statCard('مواد فعال', number(active.length)),
            statCard('نیاز به خرید', number(low.length), 'رسیده به حد هشدار', () => { filter = 'low'; drawList(); }),
            statCard('وضعیت بحرانی', number(critical.length), 'کمتر از ۶۰٪ حد هشدار'),
            statCard('ارزش موجودی', `${number(value)} ${currency()}`));
    }

    function drawFilters() {
        filterBar.replaceChildren(search, el('div', { className: 'mg-tabs' }, ...FILTERS.map(([key, label]) =>
            button(label, () => { filter = key; drawFilters(); drawList(); }, `mg-tab${filter === key ? ' is-active' : ''}`))));
    }

    function row(item) {
        const state = stockState(item);
        const threshold = Number(item.low_stock_threshold || 0);
        const percent = threshold > 0 ? (Number(item.stock_quantity) / (threshold * 2)) * 100 : 100;
        const useHint = ratioOf(item) === 1 ? '' : `≈ ${number(toUseAmount(item, item.stock_quantity))} ${useUnitOf(item)}`;
        return el('tr', {},
            el('td', {}, el('strong', { text: item.name }), el('div', { className: 'mg-sub', text: item.pack_label || '—' })),
            el('td', {}, el('strong', { text: `${number(item.stock_quantity)} ${unitLabel(item)}` }), el('div', { className: 'mg-sub', text: useHint })),
            el('td', { className: 'mg-cell-meter' }, meter(percent, stateTone[state])),
            el('td', { text: threshold ? `${number(threshold)} ${unitLabel(item)}` : 'تنظیم نشده' }),
            el('td', {}, el('strong',{text:useUnitOf(item)}),el('div',{className:'mg-sub',text:`= ${number(ratioOf(item))} ${unitLabel(item)}`})),
            el('td', { text: `${number(item.cost_per_unit)} ${currency()}` }),
            el('td', {}, item.is_active ? badge(stateLabel[state], stateTone[state]) : badge('غیرفعال')),
            el('td', { className: 'mg-row-actions' },
                button('ورود / خروج', () => movementDialog(item, reload)),
                button('ویرایش', () => ingredientDialog(item, reload), 'mg-button mg-button--subtle')));
    }

    function drawList() {
        drawFilters();
        const q = query.trim();
        const shown = sortByUrgency(ingredients.filter(item => matches(item, filter) && item.name.includes(q)));
        if (!ingredients.length) { list.replaceChildren(emptyState('هنوز ماده اولیه‌ای ثبت نشده است.', '＋ اولین ماده اولیه', () => ingredientDialog(null, reload))); return; }
        if (!shown.length) { list.replaceChildren(emptyState('ماده‌ای با این شرایط پیدا نشد.')); return; }
        list.replaceChildren(el('div', { className: 'mg-table-wrap' }, el('table', { className: 'mg-table' },
            el('thead', {}, el('tr', {}, ...['ماده', 'موجودی', 'سطح', 'حد هشدار', 'واحد مصرف در رسپی', 'قیمت هر واحد', 'وضعیت', ''].map(label => el('th', { text: label })))),
            el('tbody', {}, ...shown.map(row)))));
    }

    function drawView() {
        if (view === 'report') { consumptionReport(content, context); return; }
        content.replaceChildren(stats, panel('مواد اولیه', filterBar, list));
        drawStats(); drawList();
    }

    async function load() {
        if (!ingredients.length) content.replaceChildren(skeleton(6));
        try {
            const result = await fetchStock(signal);
            if (signal.aborted) return;
            ingredients = result.ingredients;
            if (view === 'items') drawView();
        } catch (error) { if (error.name !== 'AbortError') content.replaceChildren(emptyState(error.message, 'تلاش دوباره', load)); }
    }

    let timer;
    search.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { query = search.value; drawList(); }, 150); });
    drawViewTabs();
    await load();
}
