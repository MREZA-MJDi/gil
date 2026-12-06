import '../../css/management/operations.css';
import { request } from './client.js';
import { getSettings } from './settings.js';
import { skeleton, toast } from './components.js';

// Pages and dialogs are loaded on demand so the first paint only ships the shell.
const pageLoaders = {
    feedback: () => import('./records.js').then(m => m.feedbackPage),
    expenses: () => import('./records.js').then(m => m.expensesPage),
    reports: () => import('./records.js').then(m => m.reportsPage),
    orders: () => import('./orders.js').then(m => m.ordersPage),
    tables: () => import('./tables.js').then(m => m.tablesPage),
    reservations: () => import('./reservations.js').then(m => m.reservationsPage),
    pos: () => import('./pos.js').then(m => m.posPage),
    inventory: () => import('./inventory.js').then(m => m.inventoryPage),
    recipes: () => import('./recipes.js').then(m => m.recipesPage),
};
const dialogs = () => import('./dialogs.js');

/** Mount an operational page in the shell. Returns a cleanup function. */
export function mountOperations(root, page, navigate, hooks = {}) {
    let controller = new AbortController();
    let currentCurrency = 'تومان';
    let revision = 0;
    root.classList.add('mg-workspace');

    const render = async () => {
        controller.abort();
        controller = new AbortController();
        const signal = controller.signal;
        const current = ++revision;
        root.replaceChildren(skeleton(6));
        try {
            const loadPage = pageLoaders[page];
            if (!loadPage) throw new Error('این بخش هنوز منتقل نشده است.');
            // Settings (cached) and the page module load in parallel instead of one after another.
            const [settings, mount, d] = await Promise.all([getSettings(), loadPage(), dialogs()]);
            if (signal.aborted || current !== revision) return;
            currentCurrency = settings?.currency_label || 'تومان';
            const refresh = () => render();
            const showOrder = id => d.orderDialog(id, refresh, () => currentCurrency);
            const context = {
                signal, navigate, currency: () => currentCurrency, showOrder,
                refreshAlerts: () => hooks.refreshAlerts?.(),
                run: async (work, done) => { try { await work(); await done(); } catch (error) { toast(error.message, 'danger'); } },
                showTableForm: (table, done) => d.tableForm(table, done), showQr: d.qrDialog,
                showReservationForm: done => d.reservationForm(done), showReservation: (item, done) => d.reservationDialog(item, done),
                selectProduct: d.productDialog, showShift: shift => d.shiftDialog(shift, refresh),
                showCheckout: payload => d.checkoutDialog(payload, refresh, showOrder),
            };
            await mount(root, context);
        } catch (error) { if (error.name !== 'AbortError' && current === revision) root.textContent = error.message || 'دریافت اطلاعات ناموفق بود.'; }
    };
    render();
    return () => { revision++; controller.abort(); root.replaceChildren(); };
}
