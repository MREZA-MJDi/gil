import { escapeText } from '../data.js';
import { ratioFor } from '../media-cropper.js';
export function renderPage(context) {
    const { bar, settings = {} } = context;
    const percent = value => (Number(value || 0) / 100).toFixed(2).replace(/\.00$/, '');
    const logo = settings.brand_logo_url
        ? `<img src="${settings.brand_logo_url}" alt="لوگوی اصلی سایت">`
        : '<span aria-hidden="true">گ</span>';
    const mediaSlots = [
        ['hero', 'تصویر اصلی صفحه خانه'], ['home_tile_menu', 'کارت ورود به منو'],
        ['home_tile_reservation', 'کارت رزرو میز'], ['home_tile_story', 'کارت معرفی مجموعه'],
        ['menu_cover', 'کاور صفحه منو'], ['story_main', 'تصویر معرفی مجموعه'],
        ['story_small', 'تصویر مکمل معرفی'], ['gallery_1', 'گالری تصویر ۱'],
        ['gallery_2', 'گالری تصویر ۲'], ['gallery_3', 'گالری تصویر ۳'],
        ['home_showcase_background', 'پس‌زمینه پیشنهادها'], ['home_reservation_banner', 'بنر رزرو صفحه خانه'],
        ['reservation_cover', 'کاور رزرو'],
        ['home_hero', 'تصویر اصلی کارت قهرمان خانه'],
        ['home_special', 'تصویر کارت ویژه امروز'],
        ['home_colleague', 'تصویر کارت ناهار همکار'],
        ['home_bento_qr', 'تصویر کارت منوی هوشمند QR'],
        ['home_bento_reservation', 'تصویر کارت رزرو آنلاین'],
        ['home_bento_homemade', 'تصویر کارت محصولات خانگی'],
        ['home_bento_colleague', 'تصویر کارت ناهار همکاران'],
        ['specials_loyalty', 'تصویر کارت باشگاه و وفاداری همکاران'],
        ['specials_weekly', 'تصویر کارت برنامه هفتگی ناهار'],
        ['about_story', 'تصویر کارت داستان مجموعه'],
        ['about_gallery_1', 'تصویر کارت گالری پنجره'],
        ['about_gallery_2', 'تصویر کارت گالری ویترین صبح'],
        ['about_gallery_3', 'تصویر کارت گالری بالکن سبز'],
        ['about_gallery_4', 'تصویر کارت گالری چای عصرانه'],
        ['table_special', 'تصویر کارت پیشنهاد ویژه منوی میز']
    ];
    const assets = settings.media_assets || {};
    const groups = [['صفحه خانه', /^(hero|home_)/], ['منو و سفارش میز', /^(menu_|table_)/], ['معرفی و گالری', /^(story_|gallery_|about_)/], ['رزرو و پیشنهادها', /^(reservation_|specials_)/]];
    const dayNames = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];
    const businessHours = Array.isArray(settings.homepage_content?.business_hours) ? settings.homepage_content.business_hours : [];
    const weeklyMenu = Array.isArray(settings.homepage_content?.weekly_menu) && settings.homepage_content.weekly_menu.length === 7
        ? settings.homepage_content.weekly_menu
        : dayNames.map(() => ({ dish: '', e: '', price: 0, closed: false }));
    const hoursRows = dayNames.map((day, index) => {
        const hours = businessHours[index] || { open: '08:00', close: '22:00', closed: false };
        return `<div class=\"wide settings-hours-row\"><b>${day}</b><label>شروع<input class=\"in\" type=\"time\" value=\"${hours.open || '08:00'}\" data-hours-open=\"${index}\"></label><label>پایان<input class=\"in\" type=\"time\" value=\"${hours.close || '22:00'}\" data-hours-close=\"${index}\"></label><label class=\"settings-switch\"><span>تعطیل</span><input type=\"checkbox\" data-hours-closed=\"${index}\" ${hours.closed ? 'checked' : ''}></label></div>`;
    }).join('');
    const esc = escapeText;
    const weeklyRows = dayNames.map((day, index) => {
        const item = weeklyMenu[index] || { dish: '', e: '🍽️', price: 0, closed: false };
        return `<div class="wide settings-hours-row settings-week-row"><b>${day}</b><label>غذای روز<input class="in" maxlength="120" value="${esc(item.dish || '')}" data-week-dish="${index}"></label><label>ایموجی<input class="in" maxlength="16" value="${esc(item.e || '🍽️')}" data-week-emoji="${index}"></label><label>قیمت<input class="in" type="number" min="0" value="${Number(item.price || 0)}" data-week-price="${index}"></label><label class="settings-switch"><span>تعطیل</span><input type="checkbox" data-week-closed="${index}" ${item.closed ? 'checked' : ''}></label></div>`;
    }).join('');

    return bar('تنظیمات مجموعه', 'اطلاعات پایه، دریافت سفارش و تنظیمات رسید')
        + `<div class="settings-grid">
            <section class="sec settings-section">
                <h2 class="h">اطلاعات مجموعه<small>اطلاعاتی که در رسید و صفحات عمومی استفاده می‌شود</small></h2>
                <div class="settings-fields">
                    <label>نام مجموعه<input class="in" id="setting-name" maxlength="150" value="${settings.name || ''}" autocomplete="organization"></label>
                    <label>شماره تماس<input class="in" id="setting-phone" maxlength="30" value="${settings.phone || ''}" dir="ltr"></label>
                    <label class="wide">نشانی<textarea class="in" id="setting-address" rows="3" maxlength="2000">${settings.address || ''}</textarea></label>
                    <label>واحد پول
                        <input class="in" id="setting-currency" value="تومان" readonly aria-readonly="true">
                        <small class="settings-hint">واحد ثابت سامانه؛ همه مبالغ بدون تبدیل بر مبنای تومان هستند.</small>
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


            <section class="sec settings-section">
                <h2 class="h">ساعت کاری مجموعه<small>برنامه واقعی نمایش‌داده‌شده در صفحه عمومی</small></h2>
                <div class="settings-fields">${hoursRows}</div>
            </section>

            <section class="sec settings-section">
                <h2 class="h">برنامه هفتگی ناهار همکار<small>همان برنامه‌ی هفت‌روزه‌ی نمایش‌داده‌شده در صفحه عمومی</small></h2>
                <div class="settings-fields">${weeklyRows}</div>
            </section>

            <section class="sec settings-section settings-brand">
                <h2 class="h">هویت بصری مجموعه<small>لوگوی اصلی سایت و منوی عمومی</small></h2>
                <div class="brand-preview" id="brand-preview" data-slot="brand_logo">${logo}</div>
                <div class="settings-fields">
                    <label class="wide">انتخاب لوگو<input class="in" type="file" id="setting-logo-file" accept="image/jpeg,image/png,image/webp"></label>
                    <label class="wide">متن جایگزین تصویر<input class="in" id="setting-logo-alt" maxlength="180" value="${settings.name || 'لوگوی مجموعه'}"></label>
                </div>
                <div class="settings-actions">
                    <div class="settings-actions"><button class="btn" type="button" data-settings-logo>بارگذاری لوگو</button>${settings.brand_logo_id ? `<button class="btn sm" type="button" data-settings-logo-delete="${settings.brand_logo_id}">حذف لوگو</button>` : ''} </div>
                    <span class="settings-hint">JPG / PNG / WebP · حداکثر ۸ مگابایت</span>
                </div>
            </section>

            <section class="sec settings-section settings-media-library">
                <h2 class="h">مدیریت تصاویر صفحات اصلی<small>برای هر بخش تصویر جداگانه انتخاب یا فایل را روی کادر رها کن</small></h2>
                <p class="settings-hint">ابتدا بخش سایت را باز کنید؛ تصویر را انتخاب و در کادر تنظیم کنید، سپس دکمه ذخیره تصویر را بزنید.</p>${groups.map(([group, pattern], index) => `<details class="media-group" ${index === 0 ? "open" : ""}><summary>${group} <small>${mediaSlots.filter(([slot]) => pattern.test(slot)).filter(([slot]) => assets[slot]?.url).length} تصویر ثبت شده</small></summary><div class="media-slot-grid">${mediaSlots.filter(([slot]) => pattern.test(slot)).map(([slot, label]) => {
                    const asset = assets[slot] || {};
                    return `<article class="media-slot-card"><b>${label}</b>
                        <small class="settings-hint">${asset.url ? "تصویر فعلی سایت" : "هنوز تصویری ثبت نشده"} · نسبت پیشنهادی ${ratioFor(slot) === 0.8 ? "۴:۵" : "۱۶:۹"}</small><div class="media-slot-preview" style="--media-ratio:${ratioFor(slot)}" data-media-preview="${slot}">${asset.url ? `<img src="${esc(asset.url)}" alt="${esc(asset.alt_text || label)}">` : '<span>بدون تصویر</span>'}</div>
                        <label class="media-dropzone" data-media-dropzone="${slot}">انتخاب تصویر یا کشیدن و رها کردن
                            <input type="file" accept="image/jpeg,image/png,image/webp" data-media-file="${slot}">
                        </label>
                        <input class="in" type="text" maxlength="180" placeholder="متن جایگزین تصویر" value="${esc(asset.alt_text || '')}" data-media-alt="${slot}">
                        <div class="row" style="gap:8px"><button class="btn sm" type="button" data-settings-media="${slot}">ذخیره تصویر</button>${asset.id ? `<button class="btn sm" type="button" data-settings-media-delete="${slot}" data-settings-media-id="${asset.id}">حذف تصویر</button>` : ''} </div>
                    </article>`;
                }).join('')}</div></details>`).join('')}
            </section>

            <div class="settings-save-row">
                <button class="btn pri" type="button" data-settings-save>ذخیره تنظیمات</button>
            </div>
        </div>`;
}
