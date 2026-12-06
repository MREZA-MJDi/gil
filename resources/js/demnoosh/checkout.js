function cartTotal() {
  return Object.values(cart).reduce((sum, item) => sum + item.price * item.quantity, 0);
}
function cartLine(item) {
  return `<div class="row" id="line-${item.id}"><span>${esc(item.name)}<br><small data-line-total>${T(item.price * item.quantity)}</small></span><div class="st"><button aria-label="افزایش تعداد" onclick="add(${item.id},1)">+</button><b data-line-quantity>${f(item.quantity)}</b><button aria-label="کاهش تعداد" onclick="add(${item.id},-1)">−</button></div></div>`;
}
function add(id, delta) {
  if (paying) return;
  if (!cart[id]) {
    const product = MENU.find(row => row[4] === id);
    if (!product || delta < 1) return;
    cart[id] = {id, name: product[0], price: product[1], quantity: 0};
  }
  const item = cart[id];
  item.quantity = Math.max(0, Math.min(100, item.quantity + delta));
  const row = $('#line-' + id);
  if (!item.quantity) {
    delete cart[id];
    row?.remove();
  } else if (row) {
    row.querySelector('[data-line-quantity]').textContent = f(item.quantity);
    row.querySelector('[data-line-total]').innerHTML = T(item.price * item.quantity);
  } else {
    $('#cart-lines').insertAdjacentHTML('beforeend', cartLine(item));
  }
  const badge = $('#qty-' + id);
  if (badge) badge.textContent = item.quantity ? f(item.quantity) + '×' : '';
  $('#cart-empty').hidden = Object.keys(cart).length > 0;
  $('#cart-total').innerHTML = $('#cart-payable').innerHTML = T(cartTotal());
}
let checkoutAttempt = null,
  paying = false;
async function receipt(sum, discount) {
  if (paying) return;
  if (!Object.keys(cart).length) return toast('ابتدا غذا انتخاب کنید');
  if (pay !== 'card' && D.shift?.status !== 'open') return toast('ابتدا شیفت صندوق را باز کنید');
  const payload = {
    channel: tbl ? 'dine_in' : 'takeaway',
    restaurant_table_id: tbl || null,
    discount,
    tender: pay,
    items: Object.values(cart).map(({id, quantity}) => ({
      product_id: id,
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
    await R(true);
    $('#mb').innerHTML =
      `<div class="rc"><h3>رسید ${esc(o.number)}</h3>${o.items.map((i) => `<div><span>${esc(i.name)} × ${f(i.quantity)}</span><b>${T(i.line_total)}</b></div>`).join('')}<hr><div>پرداخت <b>${T(o.total)}</b></div><button class="btn" onclick="printReceipt()">چاپ</button> <button class="chip" onclick="cl()">بستن</button></div>`;
    $('#md').classList.add('on');
  } catch (e) {
    toast(e.message);
  } finally {
    paying = false;
  }
}
function printReceipt() {
  const receipt = $('#mb .rc');
  if (!receipt) return;
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0';
  document.body.append(frame);
  const doc = frame.contentDocument;
  doc.open();
  doc.write('<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><style>@page{margin:3mm}body{font:12px sans-serif;width:72mm;margin:0} .rc div{display:flex;justify-content:space-between;gap:8px;margin:6px 0}button{display:none}</style></head><body>'+receipt.outerHTML+'</body></html>');
  doc.close();
  frame.contentWindow.addEventListener('afterprint', () => frame.remove(), {once:true});
  frame.contentWindow.focus();
  frame.contentWindow.print();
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
