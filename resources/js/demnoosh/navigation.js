const NAV = [
  ['dash', '📊', 'داشبورد'],
  ['pos', '🧾', 'صندوق'],
  ['floor', '🪑', 'میزها'],
  ['kds', '👨‍🍳', 'آشپزخانه'],
  ['res', '📅', 'رزرو'],
  ['inv', '📦', 'انبار'],
  ['menu', '🍽', 'منو'],
  ['qr', '📱', 'منوی QR'],
];

let current = '',
  revision = 0;
async function R(refresh = false) {
  const page = NAV.find(([id]) => id === location.hash.slice(1))?.[0] || 'dash';
  const version = ++revision;
  $('#nav').innerHTML =
    '<b>دمنوش</b>' +
    NAV.map(
      ([id, icon, label]) =>
        `<a href="#${id}" class="${id === page ? 'on' : ''}"><i>${icon}</i>${label}</a>`,
    ).join('') +
    `<a onclick="th()" href="#${page}"><i>🌓</i>تم</a><a href="#" onclick="event.preventDefault();document.querySelector('#logout').submit()">خروج</a>`;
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
