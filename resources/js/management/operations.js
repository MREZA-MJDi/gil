import './operations.css';
import { request, data } from './client.js';
import { ordersPage } from './orders.js';
import { tablesPage } from './tables.js';
import { reservationsPage } from './reservations.js';
import { posPage } from './pos.js';
import { tableForm, qrDialog, productDialog, shiftDialog, orderDialog, checkoutDialog, reservationForm, reservationDialog } from './dialogs.js';

/** Mount an operational page in the new shell. Returns a cleanup function. */
export function mountOperations(root, page, navigate) {
    let controller = new AbortController(); let currentCurrency = 'تومان'; let revision = 0;
    root.classList.add('mg-workspace');
    const render = async () => {
        controller.abort(); controller = new AbortController(); const signal = controller.signal; const current = ++revision;
        root.textContent = 'در حال دریافت اطلاعات…';
        try {
            const settings = data(await request('/settings', { signal })); if (signal.aborted || current !== revision) return;
            currentCurrency = settings?.currency_label || 'تومان';
            const refresh = () => render();
            const showOrder = id => orderDialog(id, refresh, () => currentCurrency);
            const context = {
                signal, navigate, currency: () => currentCurrency, showOrder,
                run: async (work, done) => { try { await work(); await done(); } catch (error) { window.alert(error.message); } },
                showTableForm: (table, done) => tableForm(table, done), showQr: qrDialog,
                showReservationForm: done => reservationForm(done), showReservation: (item, done) => reservationDialog(item, done),
                selectProduct: productDialog, showShift: shift => shiftDialog(shift, refresh),
                showCheckout: payload => checkoutDialog(payload, refresh, showOrder),
            };
            const pages = { orders: ordersPage, tables: tablesPage, reservations: reservationsPage, pos: posPage };
            if (!pages[page]) throw new Error('این بخش هنوز منتقل نشده است.');
            await pages[page](root, context);
        } catch (error) { if (error.name !== 'AbortError' && current === revision) root.textContent = error.message || 'دریافت اطلاعات ناموفق بود.'; }
    };
    render();
    return () => { revision++; controller.abort(); root.replaceChildren(); };
}
