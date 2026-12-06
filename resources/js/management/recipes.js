import { element as el, button, panel, pageHeader, emptyState, skeleton, statCard, badge, number, toast, confirmDialog } from './components.js';
import { fetchStock, saveRecipe, stockState, stateLabel, stateTone, unitLabel, useUnitOf, toBaseAmount, toUseAmount, recipeCost, marginPercent } from './inventory-api.js';

/** Printable "standard card": what goes into one serving. Built with DOM APIs only. */
function printStandard(product, lines, byId) {
    const popup = window.open('', '_blank');
    if (!popup) { toast('پنجره چاپ مسدود شده است.', 'danger'); return; }
    const doc = popup.document;
    doc.documentElement.dir = 'rtl';
    doc.title = `استاندارد ${product.name}`;
    const style = doc.createElement('style');
    style.textContent = 'body{font:16px Vazirmatn,Tahoma,sans-serif;padding:24px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:8px;text-align:right}';
    const title = doc.createElement('h1');
    title.textContent = `استاندارد تحویل: ${product.name}`;
    const table = doc.createElement('table');
    const head = table.insertRow();
    for (const label of ['ماده', 'مقدار برای یک پرس']) { const cell = doc.createElement('th'); cell.textContent = label; head.append(cell); }
    for (const line of lines) {
        const ingredient = byId.get(Number(line.ingredient_id));
        if (!ingredient) continue;
        const rowEl = table.insertRow();
        rowEl.insertCell().textContent = ingredient.name;
        rowEl.insertCell().textContent = `${number(line.amount)} ${useUnitOf(ingredient)}`;
    }
    doc.head.append(style);
    doc.body.append(title, table);
    popup.focus();
    popup.print();
}

export async function recipesPage(root, context) {
    const { signal, refreshAlerts, currency } = context;
    let ingredients = [];
    let products = [];
    let byId = new Map();
    let selected = null;
    let lines = [];
    let saved = '[]';
    let query = '';

    const listBox = el('div', { className: 'mg-recipe-list' });
    const editor = el('div');
    const search = el('input', { attrs: { type: 'search', placeholder: 'جستجوی غذا…', 'aria-label': 'جستجوی غذا' } });
    root.classList.add('gilas-recipes');
    root.replaceChildren(
        pageHeader('رسپی و مواد اولیه', 'برای هر غذا مشخص کنید چه موادی و به چه مقدار در یک پرس مصرف می‌شود.'),
        el('div', { className: 'mg-recipe-layout' }, panel('غذاها', el('div', { className: 'mg-filter-bar' }, search), listBox), editor));

    const isDirty = () => JSON.stringify(lines) !== saved;
    const linesOf = product => (product.recipe_ingredients || []).map(item => ({
        ingredient_id: item.id, amount: toUseAmount(item, item.pivot?.quantity ?? 0),
    }));

    function drawList() {
        const q = query.trim();
        const shown = products.filter(product => product.name.includes(q));
        if (!shown.length) { listBox.replaceChildren(emptyState('غذایی پیدا نشد.')); return; }
        listBox.replaceChildren(...shown.map(product => {
            const count = (product.recipe_ingredients || []).length;
            const item = button('', () => choose(product), `mg-recipe-item${selected?.id === product.id ? ' is-active' : ''}`);
            item.append(el('strong', { text: product.name }), el('small', { text: product.category?.name || '' }), count ? badge(`${number(count)} ماده`, 'success') : badge('بدون رسپی', 'warning'));
            return item;
        }));
    }

    async function choose(product) {
        if (selected && selected.id !== product.id && isDirty() && !await confirmDialog('تغییرات ذخیره‌نشده از بین می‌رود. ادامه می‌دهید؟', { confirmText: 'ادامه' })) return;
        selected = product;
        lines = linesOf(product);
        saved = JSON.stringify(lines);
        drawList();
        drawEditor();
    }

    function updateSummary(summary) {
        const price = Number(selected.base_price || 0);
        const cost = recipeCost(lines, byId);
        const margin = marginPercent(price, cost);
        summary.replaceChildren(
            statCard('هزینه مواد هر پرس', `${number(cost)} ${currency()}`),
            statCard('قیمت منو', `${number(price)} ${currency()}`),
            statCard('حاشیه سود مواد', `${number(margin)}٪`, margin < 30 ? 'کمتر از ۳۰٪؛ قیمت یا مقدار را بررسی کنید' : 'مناسب'));
    }

    function lineRow(line, index, summary) {
        const ingredient = byId.get(Number(line.ingredient_id));
        const amount = el('input', { attrs: { type: 'number', min: '0', step: 'any', value: line.amount, 'aria-label': `مقدار ${ingredient?.name || ''}` } });
        const base = el('small', { className: 'mg-sub' });
        const refresh = () => { base.textContent = ingredient ? `= ${number(toBaseAmount(ingredient, line.amount))} ${unitLabel(ingredient)}` : ''; };
        amount.addEventListener('input', () => { line.amount = Number(amount.value); refresh(); updateSummary(summary); });
        refresh();
        const state = ingredient ? stockState(ingredient) : 'ok';
        return el('div', { className: 'mg-recipe-line' },
            el('div', {}, el('strong', { text: ingredient?.name || 'ماده حذف‌شده' }), state === 'ok' ? null : badge(stateLabel[state], stateTone[state])),
            amount, el('span', { text: ingredient ? useUnitOf(ingredient) : '' }), base,
            button('×', () => { lines.splice(index, 1); drawEditor(); }, 'mg-button mg-button--subtle'));
    }

    function drawEditor() {
        if (!selected) { editor.replaceChildren(emptyState('یک غذا را از لیست انتخاب کنید تا مواد مصرفی‌اش را ببینید.')); return; }
        const summary = el('section', { className: 'mg-overview-stats mg-overview-stats--three' });
        const used = new Set(lines.map(line => Number(line.ingredient_id)));
        const free = ingredients.filter(item => item.is_active && !used.has(item.id));
        const picker = el('select', { attrs: { 'aria-label': 'افزودن ماده' } }, ...free.map(item => el('option', { text: item.name, attrs: { value: item.id } })));
        const rows = lines.length ? lines.map((line, index) => lineRow(line, index, summary)) : [el('p', { className: 'mg-empty', text: 'هنوز ماده‌ای برای این غذا تعریف نشده است.' })];
        const add = button('＋ افزودن ماده', () => { if (!picker.value) return; lines.push({ ingredient_id: Number(picker.value), amount: 1 }); drawEditor(); });
        add.disabled = !free.length;
        const save = button('ذخیره رسپی', async () => {
            const payload = lines.map(line => ({ ingredient_id: line.ingredient_id, quantity: toBaseAmount(byId.get(Number(line.ingredient_id)), line.amount) }));
            if (payload.some(item => !(item.quantity > 0))) { toast('مقدار همه مواد باید بیشتر از صفر باشد.', 'danger'); return; }
            save.disabled = true;
            try {
                const result = await saveRecipe(selected.id, payload);
                const updated = result.data;
                if (updated) products = products.map(product => (product.id === updated.id ? { ...product, recipe_ingredients: updated.recipe_ingredients } : product));
                selected = products.find(product => product.id === selected.id) || selected;
                saved = JSON.stringify(lines);
                toast('رسپی ذخیره شد.', 'success');
                drawList(); drawEditor();
            } catch (error) { toast(error.message, 'danger'); } finally { save.disabled = false; }
        }, 'mg-button mg-button--primary');
        editor.replaceChildren(
            panel(`استاندارد ${selected.name}`,
                el('div', { className: 'mg-recipe-lines' }, ...rows),
                el('div', { className: 'mg-filter-bar' }, picker, add),
                summary,
                el('div', { className: 'mg-actions mg-recipe-actions' }, save,
                    button('چاپ کارت استاندارد', () => printStandard(selected, lines, byId)),
                    button('بازگردانی تغییرات', () => { lines = JSON.parse(saved); drawEditor(); }, 'mg-button mg-button--subtle'))));
        updateSummary(summary);
        refreshAlerts();
    }

    let timer;
    search.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { query = search.value; drawList(); }, 150); });
    editor.replaceChildren(skeleton(5));
    listBox.replaceChildren(skeleton(6));
    try {
        const result = await fetchStock(signal);
        if (signal.aborted) return;
        ingredients = result.ingredients;
        products = result.products;
        byId = new Map(ingredients.map(item => [item.id, item]));
        drawList(); if(products.length) await choose(products[0]); else drawEditor();
    } catch (error) { if (error.name !== 'AbortError') editor.replaceChildren(emptyState(error.message)); }
}
