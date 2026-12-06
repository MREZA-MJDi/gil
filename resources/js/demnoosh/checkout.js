function add(i, delta) {
  cart[i] = Math.min(100, (cart[i] || 0) + delta);
  if (cart[i] <= 0) delete cart[i];
  R();
}
let checkoutAttempt = null,
  paying = false;
async function receipt(sum, discount) {
  if (!sum || paying) return;
  const payload = {
    channel: tbl ? 'dine_in' : 'takeaway',
    restaurant_table_id: tbl || null,
    discount,
    tender: pay,
    items: Object.entries(cart).map(([i, quantity]) => ({
      product_id: MENU[i][4],
      quantity,
    })),
  };
  const fingerprint = JSON.stringify(payload);
  if (checkoutAttempt?.fingerprint !== fingerprint)
    checkoutAttempt = { fingerprint, key: key() };
  paying = true;
  try {
    const { data: o } = await API.post('/checkout', {
      ...payload,
      idempotency_key: checkoutAttempt.key,
    });
    checkoutAttempt = null;
    cart = {};
    await R();
    $('#mb').innerHTML =
      `<div class="rc"><h3>رسید ${esc(o.number)}</h3>${o.items.map((i) => `<div><span>${esc(i.name)} × ${f(i.quantity)}</span><b>${T(i.line_total)}</b></div>`).join('')}<hr><div>پرداخت <b>${T(o.total)}</b></div><button class="btn" onclick="window.print()">چاپ</button> <button class="chip" onclick="cl()">بستن</button></div>`;
    $('#md').classList.add('on');
  } catch (e) {
    toast(e.message);
  } finally {
    paying = false;
  }
}
function shiftButton() {
  return `<button class="chip" onclick="shiftForm()">${D.shift?.status === 'open' ? 'بستن شیفت' : 'شروع شیفت صندوق'}</button>`;
}
function shiftForm() {
  const open = D.shift?.status === 'open';
  fm(
    open ? 'بستن شیفت' : 'شروع شیفت',
    [
      {
        k: 'amount',
        l: open ? 'وجه شمارش‌شده' : 'موجودی آغاز شیفت',
        t: 'text',
        v: '0',
      },
    ],
    async (v) => {
      const amount = Number(v.amount);
      if (!Number.isSafeInteger(amount) || amount < 0)
        throw Error('مبلغ صحیح وارد کنید');
      await API.post(
        open ? '/cash-shift/' + D.shift.id + '/close' : '/cash-shift/open',
        open ? { counted_cash: amount } : { opening_cash: amount },
      );
      await R(true);
    },
  );
}
