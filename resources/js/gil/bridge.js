const API = '/admin/api';
const csrf = () => document.querySelector('meta[name="csrf-token"]')?.content || '';
const key = () => globalThis.crypto?.randomUUID?.() || `gil-${Date.now()}-${Math.random().toString(36).slice(2)}`;
const num = value => Number.isFinite(Number(value)) ? Number(value) : 0;
const idAt = (items, index) => Number(items?.[Number(index)] || 0);
const latin = value => String(value ?? '').replace(/[۰-۹٠-٩]/g, digit => {
    const fa = '۰۱۲۳۴۵۶۷۸۹'.indexOf(digit);
    return String(fa >= 0 ? fa : '٠١٢٣٤٥٦٧٨٩'.indexOf(digit));
});
const tableShape = value => ({ 'گرد': 'round', 'مربع': 'square', 'بلند': 'long' }[value] || value || 'square');

async function api(path, method = 'GET', body = null) {
    const headers = { Accept: 'application/json', 'X-CSRF-TOKEN': csrf() };
    const options = { method, headers, credentials: 'same-origin' };
    if (body instanceof FormData) options.body = body;
    else if (body !== null) {
        headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(body);
    }

    const response = await fetch(API + path, options);
    const result = response.status === 204 ? null : await response.json().catch(() => null);
    if (!response.ok) {
        const validation = result?.errors ? Object.values(result.errors).flat().join(' ') : '';
        throw new Error(validation || result?.message || `خطای سرور (${response.status})`);
    }
    return result?.data ?? result;
}

function toast(message, type = 'success') {
    const element = document.querySelector('#toast');
    if (!element) return;
    element.textContent = message;
    element.dataset.type = type;
    element.classList.add('on');
    window.setTimeout(() => element.classList.remove('on'), 2800);
}

async function changeOrderStatus(id, target = null) {
    const order = await api(`/orders/${id}`);
    const status = typeof order.status === 'string' ? order.status : order.status?.value;
    const next = target || ({ new: 'preparing', confirmed: 'preparing', preparing: 'ready', ready: 'delivered' })[status];
    if (!next) throw new Error('این سفارش دیگر قابل تغییر وضعیت نیست.');
    return api(`/orders/${id}/status`, 'PATCH', { status: next });
}

async function persistCrud(data, payload) {
    const { entity, mode = 'create', index, fields = {} } = payload;
    const productId = idAt(data.productIds, index);
    const ingredientId = idAt(data.ingredientIds, index);
    const tableId = idAt(data.tableIds, Number(index) - 1);
    const reservationId = idAt(data.reservationIds, index);

    if (entity === 'category') {
        if (mode === 'delete') return api(`/categories/${index}`, 'DELETE');
        const body = { name: String(fields.name || '').trim() };
        return mode === 'edit'
            ? api(`/categories/${index}`, 'PATCH', body)
            : api('/categories', 'POST', { ...body, sort_order: 0, is_active: true });
    }

    if (entity === 'product') {
        if (mode === 'delete') return api(`/products/${productId}`, 'DELETE');
        const body = new FormData();
        body.set('category_id', String(num(fields.category)));
        body.set('name', String(fields.name || '').trim());
        body.set('base_price', String(num(fields.price)));
        body.set('status', fields.available ? 'active' : 'unavailable');
        if (fields.description) body.set('description', fields.description);
        if (fields.image instanceof File) body.set('image', fields.image);
        if (mode === 'edit') body.set('_method', 'PATCH');
        return api(mode === 'edit' ? `/products/${productId}` : '/products', 'POST', body);
    }

    if (entity === 'ingredient') {
        if (mode === 'delete') return api(`/ingredients/${ingredientId}`, 'DELETE');
        const body = {
            name: String(fields.name || '').trim(),
            unit: String(fields.unit || ''),
            use_unit: String(fields.use_unit || '').trim() || null,
            use_ratio: num(fields.use_ratio) || 1,
            low_stock_threshold: num(fields.minimum),
            cost_per_unit: num(fields.cost),
            is_active: true,
        };
        if (mode === 'create') {
            return api('/ingredients', 'POST', { ...body, stock_quantity: num(fields.quantity) });
        }

        return api(`/ingredients/${ingredientId}`, 'PATCH', {
            ...body,
            stock_quantity: num(fields.quantity),
            idempotency_key: key(),
        });
    }

    if (entity === 'table') {
        if (mode === 'delete') return api(`/tables/${tableId}`, 'DELETE');
        const body = {
            name: String(fields.name || "").trim(),
            seats: num(fields.capacity),
            shape: tableShape(fields.shape),
            description: fields.zone || null,
        };
        const form = new FormData(); for (const [k,v] of Object.entries(body)) form.append(k,v??''); if(fields.image) form.append('image',fields.image); if(mode==='edit') form.append('_method','PATCH'); return api(mode==='edit'?`/tables/${tableId}`:'/tables','POST',form);
    }

    if (entity === 'reservation') {
        if (mode === 'delete') return api(`/reservations/${reservationId}/status`, 'PATCH', { status: 'cancelled' });
        if (!fields.date || !fields.time) throw new Error('تاریخ و ساعت رزرو الزامی است.');
        const body = {
            restaurant_table_id: fields.table ? num(fields.table) : null,
            customer_name: String(fields.customer || '').trim(),
            phone: String(fields.phone || '').trim(),
            party_size: num(fields.guests),
            starts_at: `${fields.date}T${fields.time}:00+03:30`,
            duration_minutes: num(fields.duration || 90),
            notes: fields.note || null,
        };
        return mode === 'edit'
            ? api(`/reservations/${reservationId}`, 'PATCH', body)
            : api('/reservations', 'POST', { ...body, idempotency_key: key() });
    }

    if (entity === 'recipe') {
        const selectedProductId = mode === 'delete' ? productId : num(fields.product);
        const ingredients = mode === 'delete' ? [] : (fields.lines || []).map(line => ({
            ingredient_id: num(line.ingredient),
            quantity: num(line.quantity),
            unit: line.unit || 'stock',
        }));
        return api(`/products/${selectedProductId}/recipe`, 'PUT', { ingredients });
    }

    if (entity === 'movement') {
        return api(`/ingredients/${num(fields.ingredient)}/movements`, 'POST', {
            direction: fields.direction === 'ورود' ? 'in' : 'out',
            quantity: num(fields.quantity),
            reason: fields.note,
            idempotency_key: key(),
        });
    }

    throw new Error('این عملیات در پنل تعریف نشده است.');
}

export function bindGilActions(root, data) {
    if (root.dataset.actionsBound === '1') return;
    root.dataset.actionsBound = '1';

    root.addEventListener('gil:action', async event => {
        const { action, payload = {} } = event.detail || {};
        try {
            switch (action) {
                case 'crud':
                    await persistCrud(data, payload);
                    payload.resolve?.();
                    toast('تغییرات با موفقیت ذخیره شد.');
                    window.location.reload();
                    return;

                case 'go': {
                    const items = Object.entries(payload.cart || {}).map(([index, quantity]) => ({
                        product_id: idAt(data.productIds, index),
                        quantity: num(quantity),
                    })).filter(item => item.product_id > 0 && item.quantity > 0);
                    if (!items.length) throw new Error('سبد سفارش خالی است.');

                    const subtotal = items.reduce((sum, item) => {
                        const productIndex = data.productIds.indexOf(item.product_id);
                        return sum + num(data.M[productIndex]?.[2]) * item.quantity;
                    }, 0);
                    const tender = payload.payment === 'cash' ? 'cash' : 'card';
                    const createdOrder = await api('/checkout', 'POST', {
                        channel: payload.table ? 'dine_in' : 'takeaway',
                        payment_preference: tender === 'cash' ? 'cash' : 'card_terminal',
                        tender,
                        restaurant_table_id: payload.table ? idAt(data.tableIds, Number(payload.table) - 1) : null,
                        items,
                        discount: Math.round(subtotal * num(payload.discount) / 100),
                        idempotency_key: key(),
                    });
                    window.dispatchEvent(new CustomEvent('gil:order-created', { detail: { order: createdOrder } }));
                    window.dispatchEvent(new CustomEvent('gil:checkout-complete', { detail: { order: createdOrder } }));
                    toast('سفارش و پرداخت ثبت شد.');
                    return;
                }

                case 'adv':
                    await changeOrderStatus(num(payload.value), payload.target || null);
                    window.location.reload();
                    return;

                case 'oacc': {
                    const [id] = String(payload.value || '').split(':');
                    await api(`/orders/${num(id)}/status`, 'PATCH', { status: 'confirmed' });
                    toast('سفارش پذیرفته شد.');
                    window.location.reload();
                    return;
                }

                case 'onx':
                    await changeOrderStatus(num(payload.value));
                    window.location.reload();
                    return;

                case 'orej':
                    await api(`/orders/${num(payload.value)}/cancel`, 'POST', { reason: 'رد سفارش توسط مسئول پنل' });
                    window.location.reload();
                    return;

                case 'av': {
                    const index = num(payload.value);
                    const id = idAt(data.productIds, index);
                    await api(`/products/${id}/status`, 'PATCH', { status: data.AV[index] ? 'unavailable' : 'active' });
                    window.location.reload();
                    return;
                }

                case 'rs': {
                    const index = num(payload.value);
                    const id = idAt(data.reservationIds, index);
                    if (!data.RES[index]?.[5]) throw new Error('برای تأیید این درخواست، ابتدا رزرو را ویرایش و یک میز فعال اختصاص بده.');
                    await api(`/reservations/${id}/status`, 'PATCH', { status: 'confirmed' });
                    window.location.reload();
                    return;
                }

                case 'open': {
                    const settings = await api('/settings');
                    await api('/settings', 'PATCH', { online_orders_enabled: !Boolean(settings.online_orders_enabled) });
                    window.location.reload();
                    return;
                }

                case 'addi': {
                    const values = payload.ingredient || {};
                    await api('/ingredients', 'POST', {
                        name: values.fn,
                        unit: values.fu,
                        stock_quantity: num(values.fq),
                        low_stock_threshold: num(values.fm),
                        cost_per_unit: num(values.fp),
                        is_active: true,
                    });
                    window.location.reload();
                    return;
                }

                case 'layout-save': {
                    const tables = (payload.tables || []).map(table => ({
                        id: idAt(data.tableIds, Number(table.n) - 1),
                        pos_x: Math.max(0, Math.min(100, Math.round(num(table.x)))),
                        pos_y: Math.max(0, Math.min(100, Math.round(num(table.y)))),
                        seats: Math.max(1, Math.min(30, Math.round(num(table.k)))),
                        shape: ['round', 'square', 'long'][Number(table.s)] || 'square',
                    })).filter(table => table.id > 0);
                    if (!tables.length) throw new Error('میزی برای ذخیره چیدمان وجود ندارد.');
                    const result = await api('/tables/layout', 'PUT', { tables, fixtures:payload.fixtures });
                    toast(`چیدمان ${num(result.saved)} میز به‌صورت یکپارچه ذخیره شد.`);
                    window.location.reload();
                    return;
                }

                case 'pr': {
                    const label = latin(payload.value);
                    const slip = label.match(/چاپ برگه آشپزخانه #([0-9]+)/);
                    if (slip) {
                        window.open(`/admin/api/orders/${Number(slip[1])}/kitchen-slip`, '_blank', 'noopener');
                        return;
                    }

                    const all = label.includes('چاپ QR همه میزها');
                    const selected = Number(payload.selectedTable || 0);
                    const card = label.match(/چاپ کارت QR میز ([0-9]+)/);
                    const tableNumbers = all
                        ? data.tableIds.map((_, index) => index + 1)
                        : [card ? Number(card[1]) : selected];
                    const items = tableNumbers.map(number => ({
                        number,
                        name: data.layout?.[number-1]?.name,
                        image: data.qrImages?.[String(number)],
                        url: data.qrUrls?.[number - 1],
                    })).filter(item => item.image && item.url);

                    if (!items.length) throw new Error('برای این میز QR فعالی ثبت نشده است.');
                    if (label.includes('دانلود PNG')) {
                        window.open(items[0].image, '_blank', 'noopener');
                        return;
                    }

                    const popup = window.open('', '_blank');
                    if (!popup) throw new Error('مرورگر اجازه باز کردن پنجره چاپ را نداد.');
                    const cards = items.map(item => `
                        <article>
                            <h2>خانه گیلاسی · ${item.name || ('میز ' + item.number)}</h2>
                            <img src="${item.image}" alt="QR منوی میز ${item.number}">
                            <p>برای مشاهده منو، کد را اسکن کنید.</p>
                            <small dir="ltr">${item.url}</small>
                        </article>
                    `).join('');
                    popup.document.open();
                    popup.document.write(`<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><title>کارت QR میزها</title>
                        <style>body{font-family:Arial,sans-serif;margin:24px;display:flex;flex-wrap:wrap;gap:20px;justify-content:center}article{width:280px;text-align:center;border:1px solid #ddd;padding:18px;break-inside:avoid}img{width:220px;height:220px;object-fit:contain}small{display:block;overflow-wrap:anywhere}@media print{body{margin:0}article{border:0}}</style>
                        ${cards}<script>window.onload=()=>window.print()<\/script></html>`);
                    popup.document.close();
                    return;
                }

                case 'search': {
                    const query = String(payload.query || '').trim();
                    if (!query) return;
                    const results = await api(`/orders?q=${encodeURIComponent(query)}&per_page=10`);
                    const dialog = document.createElement('dialog');
                    dialog.className = 'gil-search-results';
                    const header = document.createElement('header');
                    const title = document.createElement('h2');
                    title.textContent = `نتایج جستجو برای «${query}»`;
                    const close = document.createElement('button');
                    close.type = 'button';
                    close.className = 'btn sm';
                    close.textContent = 'بستن';
                    close.addEventListener('click', () => dialog.close());
                    header.append(title, close);
                    const list = document.createElement('div');
                    list.className = 'gil-search-list';
                    if (!Array.isArray(results) || results.length === 0) {
                        const empty = document.createElement('p');
                        empty.textContent = 'نتیجه‌ای پیدا نشد.';
                        list.append(empty);
                    } else {
                        for (const order of results) {
                            const row = document.createElement('article');
                            const name = document.createElement('b');
                            name.textContent = `#${order.number || order.id} · ${order.table?.name || order.customer_name || 'سفارش'}`;
                            const detail = document.createElement('span');
                            detail.textContent = `${order.customer_phone || 'بدون شماره'} · ${num(order.total).toLocaleString('fa-IR')} تومان · ${order.status}`;
                            row.append(name, detail);
                            list.append(row);
                        }
                    }
                    dialog.append(header, list);
                    dialog.addEventListener('click', event => {
                        if (event.target === dialog) dialog.close();
                    });
                    dialog.addEventListener('close', () => dialog.remove(), { once: true });
                    document.body.append(dialog);
                    dialog.showModal();
                    return;
                }

                case 'notifications':
                    try {
                        localStorage.setItem('gil-alert-sound-enabled', '1');
                    } catch (_) {}
                    window.dispatchEvent(new CustomEvent('gil:alerts-enabled'));
                    if ('Notification' in window && Notification.permission === 'default') {
                        await Notification.requestPermission();
                    }
                    window.location.hash = 'ord';
                    toast(('Notification' in window && Notification.permission === 'granted')
                        ? 'اعلان مرورگر فعال شد؛ صدای هشدار هم فعال است.'
                        : 'صدای هشدار فعال شد؛ برای اعلان دسکتاپ مجوز مرورگر را بده.');
                    return;

                case 'shift-open':
                    await api('/cash-shift/open', 'POST', {
                        opening_cash: num(payload.shift?.opening_cash),
                        cashier_name: String(payload.shift?.cashier_name || '').trim() || null,
                    });
                    toast('شیفت صندوق باز شد.');
                    window.location.reload();
                    return;

                case 'cash-movement': {
                    if (!data.cashShift?.id) throw new Error('برای ثبت گردش نقدی ابتدا شیفت صندوق را باز کنید.');
                    const movement = payload.shift || {};
                    const reason = String(movement.reason || '').trim();
                    if (reason.length < 3) throw new Error('علت واریز یا برداشت را حداقل با ۳ حرف وارد کنید.');
                    await api(`/cash-shift/${data.cashShift.id}/movements`, 'POST', {
                        direction: movement.direction === 'out' ? 'out' : 'in',
                        amount: num(movement.amount),
                        reason,
                        idempotency_key: key(),
                    });
                    toast('گردش وجه نقد ثبت شد.');
                    window.location.reload();
                    return;
                }

                case 'shift-close':
                    if (!data.cashShift?.id) throw new Error('شیفت بازی برای بستن وجود ندارد.');
                    if (payload.shift?.counted_cash === '' || payload.shift?.counted_cash == null) throw new Error('وجه شمارش‌شده صندوق را وارد کنید.');
                    await api(`/cash-shift/${data.cashShift.id}/close`, 'POST', {
                        counted_cash: num(payload.shift?.counted_cash),
                    });
                    toast('شیفت صندوق بسته شد.');
                    window.location.reload();
                    return;

                case 'settings-save':
                    await api('/settings', 'PATCH', payload.settings || {});
                    toast('تنظیمات مجموعه ذخیره شد.');
                    window.location.reload();
                    return;

                case 'settings-media': {
                    const file = payload.media?.image;
                    const slot = String(payload.media?.slot || '');
                    if (!/^(hero|home_tile_menu|home_tile_reservation|home_tile_story|menu_cover|brand_logo|story_main|story_small|gallery_[123]|home_showcase_background|home_reservation_banner|reservation_cover|login_background|home_hero|home_special|home_colleague|home_bento_qr|home_bento_reservation|home_bento_homemade|home_bento_colleague|specials_loyalty|specials_weekly|about_story|about_gallery_[1-4]|table_special)$/.test(slot)) throw new Error('جایگاه تصویر معتبر نیست.');
                    if (!(file instanceof File) || !file.type.startsWith('image/')) throw new Error('ابتدا یک تصویر معتبر انتخاب یا رها کنید.');
                    const body = new FormData();
                    body.set('slot', slot);
                    body.set('image', file);
                    body.set('alt_text', String(payload.media?.alt_text || '').trim());
                    await api('/media', 'POST', body);
                    toast('تصویر این بخش به‌روزرسانی شد.');
                    window.location.reload();
                    return;
                }

                case 'settings-media-delete': {
                    const id = num(payload.media?.id);
                    if (!id) throw new Error('تصویر انتخاب‌شده برای حذف معتبر نیست.');
                    await api('/media/' + id, 'DELETE');
                    toast('تصویر این بخش حذف شد.');
                    window.location.reload();
                    return;
                }

                case 'settings-logo-delete': {
                    const id = num(payload.logo?.id);
                    if (!id) throw new Error('لوگوی انتخاب‌شده برای حذف معتبر نیست.');
                    await api('/media/' + id, 'DELETE');
                    toast('لوگوی اصلی سایت حذف شد.');
                    window.location.reload();
                    return;
                }

                case 'settings-logo': {
                    const file = payload.logo?.image;
                    if (!(file instanceof File)) throw new Error('ابتدا فایل لوگو را انتخاب کنید.');
                    const body = new FormData();
                    body.set('slot', 'brand_logo');
                    body.set('image', file);
                    body.set('alt_text', String(payload.logo?.alt_text || '').trim());
                    await api('/media', 'POST', body);
                    toast('لوگوی اصلی سایت به‌روزرسانی شد.');
                    window.location.reload();
                    return;
                }

                case 'product-new':
                    window.location.hash = 'menu';
                    requestAnimationFrame(() => document.querySelector('[data-crud="product:create"]')?.click());
                    return;

                default:
                    throw new Error('عملیات ناشناخته است.');
            }
        } catch (error) {
            if (action === 'go') {
                const submit = document.querySelector('[data-go]');
                if (submit) submit.disabled = false;
            }
            payload.reject?.(error.message);
            toast(error.message || 'خطا در اجرای عملیات.', 'danger');
        }
    });
}
