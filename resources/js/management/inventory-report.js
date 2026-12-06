import { element as el, button, panel, empty, skeleton, statCard, meter, number, toast } from './components.js';
import { fetchConsumption, unitLabel, useUnitOf, toUseAmount, ratioOf } from './inventory-api.js';
import { recentMonths } from './report-periods.js';

const csvCell = value => `"${String(value ?? '').replaceAll('"', '""')}"`;

function downloadCsv(rows, label) {
    const lines = [['ماده', 'واحد', 'خرید', 'مصرف طبق فروش', 'ضایعات و خروج دستی'].map(csvCell).join(',')];
    for (const row of rows) lines.push([row.name, unitLabel(row), row.purchased, row.consumed, row.wasted].map(csvCell).join(','));
    const url = URL.createObjectURL(new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8' }));
    const link = el('a', { attrs: { href: url, download: `inventory-${label}.csv` } });
    document.body.append(link); link.click(); link.remove(); URL.revokeObjectURL(url);
}

function amountLabel(row, value) {
    const base = `${number(value)} ${unitLabel(row)}`;
    return ratioOf(row) === 1 ? base : `${base} (≈ ${number(toUseAmount(row, value))} ${useUnitOf(row)})`;
}

/** Monthly purchased-vs-consumed comparison, drawn into `host`. */
export function consumptionReport(host, { signal, currency }) {
    const months = recentMonths(6);
    let pending;
    let selected = months[0];
    const picker = el('div', { className: 'mg-tabs' });
    const output = el('div');
    host.replaceChildren(picker, output);

    const drawPicker = () => picker.replaceChildren(...months.map(month => button(month.label, () => { selected = month; drawPicker(); load(); }, `mg-tab${month === selected ? ' is-active' : ''}`)));

    function draw(rows) {
        if (!rows.length) { output.replaceChildren(empty('در این ماه هیچ حرکتی در انبار ثبت نشده است.')); return; }
        const money = n => `${number(n)} ${currency()}`;
        const sum = key => rows.reduce((total, row) => total + Number(row[key] || 0), 0);
        const stats = el('section', { className: 'mg-overview-stats mg-overview-stats--three' },
            statCard('ارزش خرید این ماه', money(sum('purchase_cost')), 'با قیمت فعلی هر واحد'),
            statCard('ارزش مصرف طبق فروش', money(sum('consumed_cost')), 'از روی رسپی غذاهای فروخته‌شده'),
            statCard('ضایعات و خروج دستی', money(sum('wasted_cost')), 'ثبت‌شده با خروج از انبار'));
        const items = [...rows].sort((a, b) => Number(b.consumed_cost || 0) - Number(a.consumed_cost || 0)).map(row => {
            const top = Math.max(Number(row.purchased), Number(row.consumed), 1);
            const suspicious = Number(row.purchased) > 1.25 * Math.max(0, Number(row.consumed));
            return el('article', { className: 'mg-report-row' },
                el('strong', { text: row.name }),
                el('div', { className: 'mg-report-bars' },
                    el('small', { text: `خرید: ${amountLabel(row, row.purchased)}` }), meter((Number(row.purchased) / top) * 100, 'warning'),
                    el('small', { text: `مصرف طبق فروش: ${amountLabel(row, row.consumed)}` }), meter((Number(row.consumed) / top) * 100, 'success')),
                suspicious ? el('span', { className: 'mg-badge mg-badge--warning', text: 'خرید بیشتر از مصرف' }) : el('span'));
        });
        output.replaceChildren(stats,
            panel('خرید در برابر مصرف', el('div', { className: 'mg-report-list' }, ...items)),
            el('p', { className: 'mg-hint', text: 'اگر خرید خیلی بیشتر از مصرف باشد، یعنی موجودی روی قفسه مانده یا ضایعات و هدررفت دارید، یا مقدار رسپی کمتر از مصرف واقعی تعریف شده است.' }),
            button('دانلود جدول (CSV)', () => downloadCsv(rows, selected.key)));
    }

    async function load() {
        pending?.abort();
        pending = new AbortController();
        const current = pending;
        const abort = () => current.abort();
        signal.addEventListener('abort', abort, {once:true});
        output.replaceChildren(skeleton(5));
        try {
            const rows = await fetchConsumption(selected, current.signal);
            if (!current.signal.aborted && host.contains(output)) draw(rows);
        } catch (error) { if (error.name !== 'AbortError') { output.replaceChildren(empty(error.message)); toast(error.message, 'danger'); } }
        finally { signal.removeEventListener('abort', abort); }
    }

    drawPicker();
    return load();
}
