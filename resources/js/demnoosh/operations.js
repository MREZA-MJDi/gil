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
    `<h3>${esc(t[9])}</h3>${qrCard(t)}<div class="row">ظرفیت <b>${f(t[5])} نفر</b></div><button class="btn" onclick="tbl=${id};location.hash='pos'">باز کردن در صندوق</button>`;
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
    party_size: rgn,
    starts_at: today() + ' ' + rh + ':00:00',
    duration_minutes: 90,
  };
  const fingerprint = JSON.stringify(payload);
  if (booking?.fingerprint !== fingerprint)
    booking = { fingerprint, key: key() };
  try {
    await API.post('/reservations', {
      ...payload,
      idempotency_key: booking.key,
    });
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
