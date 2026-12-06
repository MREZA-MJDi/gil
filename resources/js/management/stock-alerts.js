import { fetchAlerts, unitLabel } from './inventory-api.js';
import { number } from './components.js';

const POLL_MS = 60_000;

/** Text for the alert banner, e.g. «رب گوجه (۹۰۰ از حد ۱٬۰۰۰ گرم)». */
export const describeAlert = item => `${item.name} (${number(item.stock_quantity)} از حد ${number(item.low_stock_threshold)} ${unitLabel(item)})`;

/**
 * Polls the low-stock endpoint while the tab is visible and reports the result.
 * `refresh()` can be called after any stock change for an immediate update.
 */
export function watchStockAlerts(onChange) {
    let busy = false;
    const refresh = async () => {
        if (busy || document.hidden) return;
        busy = true;
        try { onChange(await fetchAlerts(3)); }
        catch { /* keep the last known state during a transient failure */ }
        finally { busy = false; }
    };
    const timer = setInterval(refresh, POLL_MS);
    document.addEventListener('visibilitychange', refresh);
    refresh();
    return { refresh, stop() { clearInterval(timer); document.removeEventListener('visibilitychange', refresh); } };
}
