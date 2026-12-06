const API = {
  on: true,
  async req(method, path, body) {
    const response = await fetch(adminRoot + '/api' + path, {
      method,
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        ...(body instanceof FormData
          ? {}
          : { 'Content-Type': 'application/json' }),
        'X-CSRF-TOKEN': $('meta[name="csrf-token"]').content,
      },
      body: body instanceof FormData ? body : JSON.stringify(body),
    });
    const json = await response.json().catch(() => null);
    if (!response.ok || !json)
      throw Error(
        Object.values(json?.errors || {}).flat()[0] ||
          json?.message ||
          'دریافت پاسخ ناموفق بود؛ نشست ورود را بررسی کنید.',
      );
    return json;
  },
  get(path) {
    return this.req('GET', path);
  },
  post(path, body) {
    return this.req('POST', path, body);
  },
};
async function list(path) {
  const separator = path.includes('?') ? '&' : '?';
  const rows = [];
  let page = 1;
  while (true) {
    const result = await API.get(
      path + separator + 'per_page=100&page=' + page,
    );
    rows.push(...result.data);
    if (!result.next_page_url || page >= result.last_page) return rows;
    page++;
  }
}
function tableRows(rows) {
  return rows
    .filter((t) => t.is_active)
    .map((t, i) => {
      const size = {
        round: [90, 90, 'c'],
        long: [120, 64, 'x'],
        square: [70, 70, 'r'],
      }[t.shape] || [70, 70, 'r'];
      return [
        t.id,
        t.pos_x ?? 5 + (i % 4) * 22,
        t.pos_y ?? 5 + (Math.floor(i / 4) % 4) * 23,
        size[0],
        size[1],
        t.seats,
        t.open_orders_count ? 'busy' : 'free',
        size[2],
        t.menu_url,
        t.name,
      ];
    });
}
const statusMap = {
  new: 'pending',
  confirmed: 'pending',
  preparing: 'preparing',
  ready: 'ready',
  delivered: 'served',
};
function queueRow(o) {
  return {
    id: o.id,
    l: o.table?.name || o.number,
    ch: o.source === 'qr' ? 'qr' : o.channel === 'online' ? 'on' : 'in',
    it: o.items.map((i) => f(i.quantity) + '× ' + i.name),
    t: o.total,
    p: o.payment_status === 'paid',
    s: statusMap[o.status],
    created: o.created_at,
  };
}
function today() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tehran' }).format(
    new Date(),
  );
}
async function load(v) {
  if (v === 'settings') {
    const [settings, media] = await Promise.all([API.get('/settings'), API.get('/media')]);
    return () => { D.settings = settings.data; D.media = media.data; };
  }
  if (v === 'dash') {
    const j = await API.get('/dashboard');
    return () => (D.dash = j.data);
  }
  if (v === 'inv') {
    const j = await API.get('/recipes');
    return () =>
      (D.inv = j.data.ingredients.map((x) => [
        x.name,
        esc(x.unit),
        +x.stock_quantity,
        Math.max(1, +x.stock_quantity, +x.low_stock_threshold),
        +x.low_stock_threshold,
        x.id, x.cost_per_unit, x.is_active,
      ]));
  }
  if (v === 'kds' || (v === 'pos' && ptab === 'q')) {
    const active = await list('/orders?active=1');
    const unpaid =
      v === 'pos' ? await list('/orders?status=delivered&unsettled=1') : [];
    const rows = [
      ...new Map(
        [...active, ...unpaid].map((o) => [o.id, queueRow(o)]),
      ).values(),
    ];
    return () => {
      OQ = rows;
      KO = rows.map((o) => [
        o.l,
        o.ch,
        o.it,
        Math.max(0, Math.floor((Date.now() - Date.parse(o.created)) / 60000)),
        { pending: 0, preparing: 1, ready: 2 }[o.s],
        o.id,
      ]);
    };
  }
  const tables = ['floor', 'pos', 'res', 'qr'].includes(v)
    ? tableRows(await list('/tables'))
    : [];
  if (v === 'res') {
    const day = today(),
      rows = await list('/reservations?from=' + day + '&to=' + day);
    return () => {
      D.rows = tables.map((t) => t[0]);
      D.res = rows
        .filter((r) => r.table && !['cancelled', 'no_show'].includes(r.status))
        .map((r) => [
          r.table.id,
          Number(
            new Intl.DateTimeFormat('en-GB', {
              timeZone: 'Asia/Tehran',
              hour: '2-digit',
              hourCycle: 'h23',
            }).format(new Date(r.starts_at)),
          ),
          Math.ceil(r.duration_minutes / 60),
          r.customer_name + ' · ' + f(r.party_size) + ' نفر',
        ]);
    };
  }
  if (v === 'floor' || v === 'qr')
    return () => TABLES.splice(0, TABLES.length, ...tables);
  const [products, categories, shift] = await Promise.all([
    list('/products' + (v === 'pos' ? '?available=1' : '')),
    list('/categories'),
    v === 'pos' ? API.get('/cash-shift') : null,
  ]);
  return () => {
    const old = Object.entries(cart).map(([index, count]) => [
      MENU[index]?.[4],
      count,
    ]);
    MENU.splice(
      0,
      MENU.length,
      ...products.map((p) => [
        p.name,
        p.base_price,
        'c' + p.category_id,
        '🍽',
        p.id,
        p.status === 'active',
        p.image_url,
      ]),
    );
    cart = {};
    for (const [id, count] of old) {
      const i = MENU.findIndex((m) => m[4] === id && m[5]);
      if (i >= 0) cart[i] = count;
    }
    Object.keys(CATS).forEach((k) => delete CATS[k]);
    CATS.all = 'همه';
    D.categories = categories;
    categories.forEach((c) => (CATS['c' + c.id] = c.name));
    if (!CATS[cat]) cat = 'all';
    if (v === 'pos') {
      TABLES.splice(0, TABLES.length, ...tables);
      D.shift = shift.data;
      if (!tables.some((t) => t[0] === tbl)) tbl = 0;
    }
  };
}
function th() {
  document.documentElement.dataset.theme =
    (document.documentElement.dataset.theme ||
      (matchMedia('(prefers-color-scheme:dark)').matches
        ? 'dark'
        : 'light')) === 'dark'
      ? 'light'
      : 'dark';
}
