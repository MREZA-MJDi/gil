$('#nav').addEventListener('click', event => {
  const link = event.target.closest('a[data-page]');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  navigate(link.dataset.page);
});
const legacy = location.hash.slice(1);
if (NAV.some(([id]) => id === legacy)) history.replaceState(null, '', panelUrl(legacy));
addEventListener('popstate', () => R());
R();

let checkingStock = false;
async function refreshStockAlerts() {
  if (checkingStock || document.hidden) return;
  checkingStock = true;
  try {
    const {data, total} = await API.get('/inventory-alerts?per_page=3');
    const banner = $('#inventory-alerts');
    const numbers = new Intl.NumberFormat('fa-IR', {maximumFractionDigits: 3});
    const units = {g: 'گرم', ml: 'میلی‌لیتر', pcs: 'عدد'};
    const message = data.map(item => item.name + ' (' + numbers.format(item.stock_quantity) + ' از حد ' + numbers.format(item.low_stock_threshold) + ' ' + (units[item.unit] || item.unit) + ')').join('، ');
    const label = message ? 'هشدار موجودی: ' + message : '';
    const text = label + ' · مشاهده همه (' + f(total) + ')';
    if (message && banner.textContent !== text) {
      const link = document.createElement('a');
      link.href = panelUrl('alerts');
      link.textContent = text;
      banner.replaceChildren(link);
    }
    banner.hidden = !message;
  } catch {
    // Keep the latest successful result during a transient network failure.
  } finally {
    checkingStock = false;
  }
}
if (typeof window !== 'undefined') {
  refreshStockAlerts();
  window.setInterval(refreshStockAlerts, 60000);
  document.addEventListener('visibilitychange', refreshStockAlerts);
}
