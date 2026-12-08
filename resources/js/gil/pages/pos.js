export function renderPage(context) {
    const {
        fa, bar, orders, TB, FL, calc, M, CATS, cat, cart, table, disc, pay,
        metrics, cashShift, AV, settings, preview
    } = context;

    const availableCount = M.reduce((total, product, index) => total + (AV[index] ? 1 : 0), 0);
    const products = M.map((product, index) => ({ product, index }))
        .filter(({ product }) => !cat || product[1] === cat);
    const selected = Object.entries(cart)
        .map(([index, quantity]) => ({ index: Number(index), quantity: Number(quantity), product: M[Number(index)] }))
        .filter(item => item.product && item.quantity > 0);
    const totals = calc();
    const serviceRate = Number(settings?.service_basis_points || 0) / 100;
    const service = Math.round((totals.sub - totals.dc) * serviceRate / 100);
    const grandTotal = totals.tot + service;
    const selectedTable = table > 0 ? TB[table - 1] : null;

    const money = value => fa(value) + ' تومان';
    const categoryTabs = CATS.map((name, index) => `
        <button class="pos-category" type="button" data-cat="${index}" aria-pressed="${index === cat}">
            ${name}
        </button>`).join('');

    const productCards = products.map(({ product, index }) => {
        const isAvailable = AV[index] && product[4] !== false;
        const stockLabel = product[5] === null
            ? 'موجودی نامحدود'
            : product[5] <= 0 ? 'ناموجود' : `موجودی: ${fa(product[5])} ${product[6] || 'عدد'}`;
        const quantity = Number(cart[index] || 0);
        return `
            <button class="pos-product ${isAvailable ? '' : 'is-unavailable'} ${quantity ? 'is-selected' : ''}"
                type="button" data-add="${index}" data-pos-item
                data-pos-name="${product[0].toLocaleLowerCase('fa-IR')}"
                ${isAvailable ? '' : 'disabled'}>
                <span class="pos-product-image">
                    ${product[3]
                        ? `<img src="${product[3]}" alt="${product[0]}" loading="lazy">`
                        : `<span class="pos-product-placeholder">${product[0].slice(0, 1)}</span>`}
                    ${quantity ? `<b class="pos-product-quantity">${fa(quantity)}</b>` : ''}
                    ${!isAvailable ? '<b class="pos-product-unavailable">ناموجود / غیرفعال</b>' : ''}
                </span>
                <span class="pos-product-info">
                    <strong>${product[0]}</strong>
                    <span class="pos-product-stock">${product[5] == null ? '' : stockLabel}</span>
                    <b class="pos-product-price">${money(product[2])}</b>
                </span>
            </button>`;
    }).join('');

    const tableButtons = TB.map((state, index) => {
        const inactive = state[0] === 'inactive';
        return `<button class="pos-table-chip" type="button" data-tb="${index + 1}"
            aria-pressed="${table === index + 1}" ${inactive ? 'disabled' : ''}>
            ${FL?.[index]?.name||fa(index + 1)} ${state[0] === 'busy' ? '· مشغول' : state[0] === 'res' ? '· رزرو' : ''}
        </button>`;
    }).join('');

    const cartRows = selected.map(({ index, quantity, product }) => `
        <div class="pos-cart-row">
            <div class="pos-cart-item">
                <b>${product[0]}</b>
                <small>${money(product[2])} × ${fa(quantity)}</small>
            </div>
            <div class="pos-quantity-control">
                <button type="button" data-q="${index}:1" aria-label="افزایش تعداد ${product[0]}">+</button>
                <strong>${fa(quantity)}</strong>
                <button type="button" data-q="${index}:-1" aria-label="کاهش تعداد ${product[0]}">−</button>
            </div>
            <b class="pos-line-total">${money(product[2] * quantity)}</b>
        </div>`).join('');

    const tax = totals.tx;
    const emptyCatalog = M.length === 0;
    const emptyFiltered = !emptyCatalog && products.length === 0;

    return bar('صندوق', `فروش سریع · ${fa(availableCount)} محصول قابل فروش`,
        `<span class="chip ${cashShift ? 'b' : 'a'}">${cashShift ? 'شیفت باز' : 'شیفت بسته'}</span>`) + `
        <section class="pos-register">
            <div class="pos-catalog-panel">
                <div class="pos-catalog-heading">
                    <div>
                        <h2>منوی فروش</h2>
                        
                    </div>
                    <label class="pos-search">
                        <span aria-hidden="true">⌕</span>
                        <input type="search" data-pos-search placeholder="جستجوی غذا یا محصول..." autocomplete="off">
                    </label>
                </div>

                <div class="pos-categories" aria-label="دسته‌بندی محصولات">${categoryTabs}</div>

                ${emptyCatalog ? `
                    <div class="pos-empty">
                        <span class="pos-empty-icon">＋</span>
                        <h3>هنوز محصولی برای فروش ثبت نشده</h3>
                        <p>برای شروع صندوق، محصولات و قیمت‌های واقعی مجموعه را در بخش منو ثبت کنید.</p>
                        <button class="btn pri" type="button" data-product-new>افزودن اولین محصول</button>
                    </div>
                ` : emptyFiltered ? `
                    <div class="pos-empty"><h3>در این دسته محصولی وجود ندارد</h3><p>دسته دیگری را انتخاب کنید یا فیلتر را پاک کنید.</p></div>
                ` : `
                    <div class="pos-product-grid">${productCards}</div>
                    <div class="pos-empty pos-search-empty" data-pos-no-results hidden><h3>محصولی پیدا نشد</h3><p>نام محصول را تغییر دهید یا دسته دیگری انتخاب کنید.</p></div>
                    <div class="pos-catalog-footnote">
                        <span><i class="pos-dot available"></i> قابل فروش: ${fa(availableCount)}</span>
                        <span><i class="pos-dot unavailable"></i> ناموجود یا غیرفعال: ${fa(M.length - availableCount)}</span>
                    </div>
                `}
            </div>

            <aside class="pos-checkout-panel">
                <details class="pos-shift-card"><summary class="pos-shift-summary">${cashShift ? '● شیفت باز · مدیریت صندوق' : '○ باز کردن شیفت'}</summary>
                    <div class="pos-shift-status">
                        <span class="pos-shift-indicator ${cashShift ? 'open' : ''}"></span>
                        <div>
                            <b>${cashShift ? 'صندوق فعال است' : 'برای شروع فروش، شیفت را باز کنید'}</b>
                            <small>${cashShift ? `${cashShift.cashier_name} · موجودی مورد انتظار` : 'مبلغ اولیه کشوی پول را ثبت کنید.'}</small>
                        </div>
                    </div>
                    ${cashShift ? `
                        <div class="pos-shift-balance">${money(cashShift.expected_cash)}</div>
                        <div class="pos-shift-actions">
                            <input class="in" id="shift-counted-cash" type="number" min="0" inputmode="numeric" placeholder="وجه شمارش‌شده">
                            <button class="btn sm" type="button" data-shift-close>بستن شیفت</button>
                        </div>
                        <details class="pos-cash-operations">
                            <summary>ورود و خروج وجه نقد</summary>
                            <div class="pos-cash-movement-form">
                                <select class="in" id="cash-movement-direction" aria-label="نوع گردش وجه">
                                    <option value="in">واریز به صندوق</option>
                                    <option value="out">برداشت از صندوق</option>
                                </select>
                                <input class="in" id="cash-movement-amount" type="number" min="1" inputmode="numeric" placeholder="مبلغ به تومان">
                                <input class="in" id="cash-movement-reason" maxlength="500" placeholder="علت واریز یا برداشت">
                                <button class="btn sm" type="button" data-cash-movement>ثبت گردش نقدی</button>
                            </div>
                            ${cashShift.movements?.length ? `
                                <div class="pos-cash-movements">
                                    ${cashShift.movements.map(movement => `
                                        <div><span class="${movement.direction === 'in' ? 'cash-in' : 'cash-out'}">${movement.direction === 'in' ? 'واریز' : 'برداشت'}</span>
                                            <span>${movement.reason || movement.type}</span><b>${money(movement.amount)}</b></div>
                                    `).join('')}
                                </div>
                            ` : '<small class="pos-cash-no-movements">هنوز گردش دستی ثبت نشده است.</small>'}
                        </details>
                    ` : `
                        <div class="pos-shift-actions pos-shift-open">
                            <input class="in" id="shift-cashier-name" maxlength="150" value="صندوق" placeholder="نام صندوق‌دار">
                            <input class="in" id="shift-opening-cash" type="number" min="0" inputmode="numeric" value="0" placeholder="موجودی اولیه (تومان)">
                            <button class="btn pri sm" type="button" data-shift-open>باز کردن شیفت</button>
                        </div>
                    `}
                </details>

                <div class="pos-ticket-heading">
                    <div><h2>فاکتور فروش</h2><small>${fa(selected.length)} قلم کالا</small></div>
                    <button class="pos-clear" type="button" data-clr="1" ${selected.length ? '' : 'disabled'}>پاک‌کردن</button>
                </div>

                <div class="pos-order-type">
                    <button class="pos-type-chip" type="button" data-tb="0" aria-pressed="${!table}">بیرون‌بر</button>
                    <span class="pos-table-list">${tableButtons}</span>
                </div>
                

                <div class="pos-cart-list">
                    ${cartRows || '<div class="pos-cart-empty"><span>🧾</span><b>فاکتور خالی است</b><small>از منوی فروش، غذا یا محصولی انتخاب کنید.</small></div>'}
                </div>

                <div class="pos-discount-row">
                    <span>تخفیف فاکتور</span>
                    <div class="pos-discount-options">
                        ${[0, 10, 20].map(value => `<button type="button" data-dc="${value}" aria-pressed="${disc === value}">${value ? fa(value) + '٪' : 'ندارد'}</button>`).join('')}
                    </div>
                </div>

                <div class="pos-payment">
                    <span>روش پرداخت</span>
                    <div class="pos-payment-options">
                        <button type="button" data-pay="card" aria-pressed="${pay === 'card'}">▣ کارت‌خوان</button>
                        <button type="button" data-pay="cash" aria-pressed="${pay === 'cash'}" ${!cashShift ? 'disabled title="برای پرداخت نقدی ابتدا شیفت را باز کنید"' : ''}>▤ نقدی</button>
                    </div>
                </div>

                <div class="pos-totals">
                    <div><span>جمع اقلام</span><b>${money(totals.sub)}</b></div>
                    ${totals.dc ? `<div><span>تخفیف (${fa(disc)}٪)</span><b class="discount">−${money(totals.dc)}</b></div>` : ''}
                    ${tax ? `<div><span>مالیات (${fa(metrics.taxRate)}٪)</span><b>${money(tax)}</b></div>` : ''}
                    ${service ? `<div><span>حق سرویس</span><b>${money(service)}</b></div>` : ''}
                    <div class="pos-grand-total"><span>مبلغ قابل پرداخت</span><strong>${money(grandTotal)}</strong></div>
                </div>

                <button class="pos-submit" type="button" data-go="1" ${selected.length && (pay !== 'cash' || cashShift) ? '' : 'disabled'}>
                    <span>ثبت و صدور فیش</span><b>${money(grandTotal)}</b>
                </button>
                <button class="btn pos-receipt-history" type="button" data-receipt-history>بایگانی فیش‌ها</button>
            </aside>
        </section>`;
}
