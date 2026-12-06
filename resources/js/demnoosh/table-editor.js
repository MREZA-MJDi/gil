const SH = { c: 'round', x: 'long', r: 'square' };
function dgs(e, id) {
  e.preventDefault();
  const el = e.currentTarget,
    r = $('.floor').getBoundingClientRect(),
    t = TABLES.find((x) => x[0] == id),
    sx = e.clientX,
    sy = e.clientY,
    x0 = (t[1] / 100) * r.width,
    y0 = (t[2] / 100) * 430;
  let m = false;
  el.setPointerCapture(e.pointerId);
  el.onpointermove = (ev) => {
    const dx = ev.clientX - sx,
      dy = ev.clientY - sy;
    if (Math.abs(dx) + Math.abs(dy) > 4) m = true;
    if (!m) return;
    t[1] = Math.round(
      (Math.max(0, Math.min(r.width - t[3], x0 - dx)) / r.width) * 100,
    );
    t[2] = Math.round((Math.max(0, Math.min(430 - t[4], y0 + dy)) / 430) * 100);
    el.style.right = t[1] + '%';
    el.style.top = (t[2] / 100) * 430 + 'px';
  };
  el.onpointerup = async () => {
    el.onpointermove = el.onpointerup = null;
    if (!m) return tEdit(id);
    if (API.on)
      try {
        await API.req('PATCH', '/tables/' + id, { pos_x: t[1], pos_y: t[2] });
        toast('چیدمان ذخیره شد');
      } catch (e) {
        toast(e.message);
        await R(true);
      }
  };
}
function tEdit(id) {
  const t = TABLES.find((row) => row[0] === id);
  fm(
    t ? 'ویرایش میز' : 'میز جدید',
    [
      { k: 'name', l: 'نام میز', t: 'text', v: t?.[9] || '' },
      { k: 'seats', l: 'ظرفیت', t: 'num', v: t?.[5] || 4, min: 1, max: 30 },
      {
        k: 'shape',
        l: 'شکل میز',
        t: 'seg',
        v: t ? SH[t[7]] : 'round',
        o: [
          ['round', 'گرد'],
          ['square', 'مربع'],
          ['long', 'بلند'],
        ],
      },
    ],
    async (v) => {
      const body = { name: v.name.trim(), seats: v.seats, shape: v.shape };
      if (id) await API.req('PATCH', '/tables/' + id, body);
      else await API.post('/tables', { ...body, pos_x: 8, pos_y: 8 });
      await R(true);
    },
    t ? `<button class="btn dg" onclick="tdel(${id})">بایگانی</button><button class="btn dg" onclick="removeRecord('/tables/${id}')">حذف</button>` : '',
  );
}
async function tdel(id) {
  try {
    await API.req('PATCH', '/tables/' + id, { is_active: false });
    cl();
    await R(true);
  } catch (e) {
    toast(e.message);
  }
}
