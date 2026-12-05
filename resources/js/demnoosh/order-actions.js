function ptabs() {
  return `<div class="sg" style="margin-bottom:12px"><button class="${ptab == 'n' ? 'on' : ''}" onclick="ptab='n';R(true)">🧾 سفارش جدید</button><button class="${ptab == 'q' ? 'on' : ''}" onclick="ptab='q';R(true)">📥 سفارش‌های باز (QR، آنلاین، میزها)</button></div>`;
}
function oacts(o, i) {
  const b = (t, a, c = '') =>
    `<button class="btn ${c}" style="padding:6px 10px" onclick="${a}">${t}</button>`;
  let h = '';
  if (o.s == 'pending')
    h =
      b('تأیید', `oa(${i},'preparing')`) +
      b('رد', `oa(${i},'cancelled')`, 'dg');
  else if (o.s == 'preparing') h = b('آماده شد', `oa(${i},'ready')`);
  else if (o.s == 'ready')
    h = b(o.a ? 'تحویل به پیک' : 'تحویل به مشتری', `oa(${i},'served')`);
  if (!o.p) h += b('پرداخت', `opay(${i})`, 'g2');
  return h;
}
async function setStatus(id, status) {
  try {
    if (status === 'cancelled')
      await API.post('/orders/' + id + '/cancel', {
        reason: 'لغو توسط مسئول صندوق',
      });
    else
      await API.req('PATCH', '/orders/' + id + '/status', {
        status: status === 'served' ? 'delivered' : status,
      });
    await R(true);
  } catch (e) {
    toast(e.message);
  }
}
function oa(i, status) {
  return setStatus(OQ[i].id, status);
}
function mv(i, col) {
  return setStatus(KO[i][5], ['new', 'preparing', 'ready', 'delivered'][col]);
}
async function opay(i) {
  try {
    const { data: o } = await API.get('/orders/' + OQ[i].id);
    const paid = o.payments
      .filter((p) => p.status === 'succeeded')
      .reduce((s, p) => s + Number(p.amount), 0);
    const balance =
      o.total - paid + o.refunds.reduce((s, r) => s + Number(r.amount), 0);
    if (balance <= 0) {
      toast('این سفارش تسویه شده');
      return;
    }
    const token = key();
    fm(
      'پرداخت سفارش',
      [
        { k: 'total', l: 'مانده', t: 'info', v: T(balance) },
        {
          k: 'method',
          l: 'روش',
          t: 'seg',
          v: 'card_terminal',
          o: [
            ['cash', 'نقد'],
            ['card_terminal', 'کارتخوان'],
          ],
        },
      ],
      async (v) => {
        await API.post('/orders/' + o.id + '/payments', {
          amount: balance,
          method: v.method,
          idempotency_key: token,
        });
        await R(true);
      },
    );
  } catch (e) {
    toast(e.message);
  }
}
