const NAV = [
  ['dash', '📊', 'داشبورد'],
  ['orders', '📋', 'سفارش‌ها'],
  ['alerts', '🔔', 'هشدارهای موجودی'],
  ['pos', '🧾', 'صندوق'],
  ['floor', '🪑', 'میزها'],
  ['kds', '👨‍🍳', 'آشپزخانه'],
  ['res', '📅', 'رزرو'],
  ['inv', '📦', 'انبار'],
  ['menu', '🍽', 'منو'],
  ['qr', '📱', 'منوی QR'],
  ['settings', '⚙️', 'تنظیمات سایت'],
];

const adminRoot = $('meta[name="admin-root"]').content.replace(/\/$/, '');
function panelUrl(id) {
  const url = new URL(adminRoot);
  if (id !== 'dash') url.searchParams.set('page', id);
  return url.href;
}
function navigate(id) {
  if (!['pos','floor','kds','menu','settings','qr'].includes(id)) { location.assign(panelUrl(id === 'alerts' ? 'inventory' : id)); return; }
  history.pushState(null, '', panelUrl(id));
  return R();
}
let current = '',
  revision = 0;
async function R(refresh = false) {
  const page = NAV.find(([id]) => id === new URL(location.href).searchParams.get('page'))?.[0] || 'dash';
  const version = ++revision;
  $('#nav').innerHTML =
    '<b>' + esc(document.querySelector('meta[name="restaurant-name"]').content) + '</b>' +
    NAV.map(
      ([id, icon, label]) =>
        `<a href="${esc(panelUrl(id))}" data-page="${id}" class="${id === page ? 'on' : ''}"><i>${icon}</i>${label}</a>`,
    ).join('') +
    `<a onclick="event.preventDefault();th()" href="${esc(panelUrl(page))}"><i>🌓</i>تم</a><a href="#" onclick="event.preventDefault();document.querySelector('#logout').submit()">خروج</a>`;
  try {
    if (current !== page || refresh === true) {
      current = '';
      $('#m').textContent = 'در حال دریافت…';
      const apply = await load(page);
      if (version !== revision) return;
      apply();
      current = page;
    }
    $('#m').innerHTML = V[page]();
  } catch (e) {
    if (version === revision) {
      current = '';
      $('#m').textContent = e.message;
      toast(e.message);
    }
  }
}
