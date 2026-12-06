try { document.documentElement.dataset.theme = localStorage.getItem('gil-panel-theme') === 'dark' ? 'dark' : 'light'; } catch {}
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
