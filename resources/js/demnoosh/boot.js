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
    const {data} = await API.get('/inventory-alerts');
    const banner = $('#inventory-alerts');
    const numbers = new Intl.NumberFormat('fa-IR', {maximumFractionDigits: 3});
    const units = {g: 'گرم', ml: 'میلی‌لیتر', pcs: 'عدد'};
    const message = data.map(item => item.name + ' (' + numbers.format(item.stock_quantity) + ' از حد ' + numbers.format(item.low_stock_threshold) + ' ' + (units[item.unit] || item.unit) + ')').join('، ');
    const label = message ? 'هشدار موجودی: ' + message : '';
    if (banner.textContent !== label) banner.textContent = label;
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
