export function renderPage(context) {
    const { bar, settings = {} } = context;
    const percent = value => (Number(value || 0) / 100).toFixed(2).replace(/\.00$/, '');
    const logo = settings.brand_logo_url
        ? `<img src="${settings.brand_logo_url}" alt="لوگوی اصلی سایت">`
        : '<span aria-hidden="true">گ</span>';

    return bar('تنظیمات مجموعه', 'اطلاعات پایه، دریافت سفارش و تنظیمات رسید')
        + `<div class="settings-grid">
            <section class="sec settings-section">
                <h2 class="h">اطلاعات مجموعه<small>اطلاعاتی که در رسید و صفحات عمومی استفاده می‌شود</small></h2>
                <div class="settings-fields">
                    <label>نام مجموعه<input class="in" id="setting-name" maxlength="150" value="${settings.name || ''}" autocomplete="organization"></label>
                    <label>شماره تماس<input class="in" id="setting-phone" maxlength="30" value="${settings.phone || ''}" dir="ltr"></label>
                    <label class="wide">نشانی<textarea class="in" id="setting-address" rows="3" maxlength="2000">${settings.address || ''}</textarea></label>
                    <label>واحد پول
                        <select class="in" id="setting-currency" ${settings.currency_locked ? 'disabled' : ''}>
                            <option value="تومان" ${settings.currency_label === 'تومان' ? 'selected' : ''}>تومان</option>
                            <option value="ریال" ${settings.currency_label === 'ریال' ? 'selected' : ''}>ریال</option>
                        </select>
                        ${settings.currency_locked ? '<small class="settings-hint">به دلیل وجود سوابق مالی، واحد پول قابل تغییر نیست.</small>' : ''}
                    </label>
                    <label>عرض رسید
                        <select class="in" id="setting-paper">
                            <option value="80" ${settings.paper_width === 80 ? 'selected' : ''}>۸۰ میلی‌متر</option>
                            <option value="58" ${settings.paper_width === 58 ? 'selected' : ''}>۵۸ میلی‌متر</option>
                        </select>
                    </label>
                    <label>مالیات (%)<input class="in" id="setting-tax" type="number" min="0" max="100" step="0.01" value="${percent(settings.tax_basis_points)}"></label>
                    <label>حق سرویس (%)<input class="in" id="setting-service" type="number" min="0" max="100" step="0.01" value="${percent(settings.service_basis_points)}"></label>
                    <label class="wide">متن پایین رسید<textarea class="in" id="setting-footer" rows="2" maxlength="1000">${settings.receipt_footer || ''}</textarea></label>
                </div>
            </section>

            <section class="sec settings-section">
                <h2 class="h">دسترسی مشتری و سفارش<small>وضعیت واقعی از تنظیمات ذخیره‌شده خوانده می‌شود</small></h2>
                <label class="settings-switch">
                    <span><b>نمایش منوی QR مشتری</b><small>مشتری با اسکن کد میز به منوی همان میز دسترسی داشته باشد.</small></span>
                    <input type="checkbox" id="setting-customer-menu" ${settings.customer_menu_enabled ? 'checked' : ''}>
                </label>
                <label class="settings-switch">
                    <span><b>پذیرش سفارش آنلاین</b><small>در صورت خاموش بودن، ثبت سفارش جدید از سایت متوقف می‌شود.</small></span>
                    <input type="checkbox" id="setting-online-orders" ${settings.online_orders_enabled ? 'checked' : ''}>
                </label>
                <div class="settings-note">تغییر وضعیت سفارش آنلاین از صفحه «آنلاین» نیز به همین تنظیم ذخیره‌شده متصل است.</div>
            </section>

            <section class="sec settings-section settings-brand">
                <h2 class="h">هویت بصری مجموعه<small>لوگوی اصلی سایت و منوی عمومی</small></h2>
                <div class="brand-preview" id="brand-preview" data-slot="brand_logo">${logo}</div>
                <div class="settings-fields">
                    <label class="wide">انتخاب لوگو<input class="in" type="file" id="setting-logo-file" accept="image/jpeg,image/png,image/webp"></label>
                    <label class="wide">متن جایگزین تصویر<input class="in" id="setting-logo-alt" maxlength="180" value="${settings.name || 'لوگوی مجموعه'}"></label>
                </div>
                <div class="settings-actions">
                    <button class="btn" type="button" data-settings-logo>بارگذاری لوگو</button>
                    <span class="settings-hint">JPG / PNG / WebP · حداکثر ۸ مگابایت</span>
                </div>
            </section>

            <div class="settings-save-row">
                <button class="btn pri" type="button" data-settings-save>ذخیره تنظیمات</button>
            </div>
        </div>`;
}
