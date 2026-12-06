function qrCard(t) {
  const code = qrcode(0, 'M');
  code.addData(t[8]);
  code.make();
  return `<div style="max-width:180px;margin:auto">${code.createSvgTag({ cellSize: 4, margin: 16, scalable: true })}</div><div class="row"><a class="chip" href="${esc(t[8])}" target="_blank" rel="noopener">منوی مشتری</a><button class="btn" onclick="printQr(${t[0]})">چاپ QR</button></div>`;
}
function printQr(id) {
  const t = TABLES.find((t) => t[0] === id);
  $('#mb').innerHTML =
    `<div class="rc"><h3>${esc(t[9])}</h3>${qrCard(t).split('<div class="row">')[0]}<button class="chip" onclick="cl()">بستن</button></div>`;
  $('#md').classList.add('on');
  window.print();
}
function tInfo(id) {
  const t = TABLES.find((t) => t[0] === id);
  $('#ti').innerHTML =
    `<h3>${esc(t[9])}</h3>${qrCard(t)}<div class="row">ظرفیت <b>${f(t[5])} نفر</b></div><button class="btn" onclick="tbl=${id};navigate('pos')">باز کردن در صندوق</button>`;
}
function rg2(d) {
  rgn = Math.min(12, Math.max(1, rgn + d));
  $('#gn').textContent = f(rgn);
}
let booking = null;
async function book() {
  const payload = {
    customer_name: $('#rn').value.trim(),
    phone: $('#rp').value.trim(),
    restaurant_table_id: Number($('#rt').value),
    party_size: Number($('#guests').value),
    starts_at: $('#rd').value + 'T' + $('#rh').value + ':00+03:30',
    duration_minutes: Number($('#duration').value),
  };
  const fingerprint = JSON.stringify(payload);
  if (booking?.fingerprint !== fingerprint)
    booking = { fingerprint, key: key() };
  try {
    await API.post('/reservations', {
      ...payload,
      idempotency_key: booking.key,
    });
    D.resDay = payload.starts_at.slice(0, 10);
    booking = null;
    toast('رزرو ثبت شد');
    await R(true);
  } catch (e) {
    toast(e.message);
  }
}
function restock(id) {
  const token = key();
  fm(
    'ثبت ورود موجودی',
    [
      { k: 'qty', l: 'مقدار', t: 'text', v: '' },
      { k: 'reason', l: 'شرح', t: 'text', v: '' },
    ],
    async (v) => {
      await API.post('/ingredients/' + id + '/movements', {
        direction: 'in',
        quantity: v.qty,
        reason: v.reason,
        idempotency_key: token,
      });
      await R(true);
    },
  );
}

function ingredientForm(id) {
  const row = D.inv.find(item => item[5] === id);
  const fields = [
    { k: 'name', l: 'نام ماده', t: 'text', v: row?.[0] || '' },
    { k: 'unit', l: 'واحد', t: 'seg', v: row?.[1] || 'g', o: [['g','گرم'],['ml','میلی‌لیتر'],['pcs','عدد']] },
    { k: 'cost_per_unit', l: 'هزینه هر واحد', t: 'text', v: row?.[6] ?? 0 },
    { k: 'low_stock_threshold', l: 'حد هشدار', t: 'text', v: row?.[4] ?? '' },
    { k: 'is_active', l: 'فعال', t: 'sw', v: row?.[7] ?? true },
  ];
  if (!row) fields.push({ k: 'stock_quantity', l: 'موجودی اولیه', t: 'text', v: 0 });
  fm(row ? 'ویرایش ماده اولیه' : 'ماده اولیه جدید', fields, async values => {
    await API.req(row ? 'PATCH' : 'POST', row ? '/ingredients/' + id : '/ingredients', values);
    await R(true);
  }, row ? `<button class="btn dg" onclick="removeRecord('/ingredients/${id}')">حذف</button>` : '');
}
async function removeRecord(path) {
  if (!confirm('این مورد حذف شود؟')) return;
  try {
    await API.req('DELETE', path);
    cl();
    await R(true);
  } catch (e) { toast(e.message); }
}
