# GIL — سامانه مدیریت و فروش رستوران

اپلیکیشن Laravel برای مدیریت مجموعه، منوی آنلاین و QR، سفارش‌ها، صندوق، انبار، میزها و گزارش‌ها. رابط مدیریت با Blade و ES Modules پیاده‌سازی شده و منطق حساس فروش، پرداخت، موجودی و شیفت صندوق در سرویس‌های سمت سرور اجرا می‌شود.

## نصب و اجرا
وابستگی‌های PHP و Node را نصب کنید، تنظیمات محیط و دیتابیس را انجام دهید، سپس migrationها را اجرا و assets را build کنید. برای توسعه محلی، `php artisan db:seed` علاوه بر کاربر مدیر و تنظیمات پایه، منوی نمونه قابل فروش را نیز ایجاد می‌کند. منوی نمونه فقط در محیط `local` و `testing` seed می‌شود؛ در production قیمت یا محصول ساختگی به کاتالوگ واقعی اضافه نمی‌شود.

```js
'resources/css/gil/index.css',
'resources/js/gil/index.js',
```

در کنترلر خود `view('gil.index', ['gilData' => $data])` را برگردانید. `npm run build` یا `npm run dev`. برای حفظ فونت منبع، لینک Vazirmatn گوگل در layout قرار دارد؛ برای محیط بدون اینترنت آن را با فایل فونت محلی خود جایگزین کنید. فایل فونت همراه پکیج نیست.

## پیش‌نمایش
`php -S 127.0.0.1:8090` را از ریشه پکیج اجرا و `/preview.html` را باز کنید. یا فقط در محیط توسعه `gilPreview => true` به view بدهید. داده‌های نمونه صرفاً در `demo/fixtures.js` و فقط با opt-in بارگذاری می‌شوند. حالت عادی داده خالی دارد. پیش‌نمایش پرداخت و چاپ واقعی انجام نمی‌دهد.

## اتصال backend
از رویداد `gil:action` روی document یا عنصر `[data-gil-root]` استفاده کنید. هیچ URL یا endpoint فرضی ساخته نشده است.

```js
document.addEventListener('gil:action', async ({detail: {action, payload}}) => {
    // Map action to your own authorized endpoint and validate payload.
    // On confirmed success, refresh data/view from server.
});
```

Actions: `adv` advance order, `av` availability, `rs` confirm reservation, `pr` print/purchase intent (label), `addi` ingredient, `go` checkout, `open` online acceptance, `oacc` accept (id:minutes), `orej` reject, `onx` next stage, `product-new`, `layout-save`, `search`, `notifications`.

`payload.value` is the original data attribute; `cart` is a map of zero-based product indexes to quantities; `table` is the display number (0 takeaway); `discount` is percent; `payment` is card/cash. Ingredient fields are fn/fu/fq/fm/fp. Layout save carries tables with n,x,y,s,k. Map display indexes to stable database IDs in your integration; never trust them as authorization. All financial totals in UI are estimates. Backend must enforce pricing, tax, inventory, permissions, idempotency, CSRF, payment confirmation, concurrency and state transitions. After success refresh server data; no fake success is emitted for production actions. The `pr` action uses a display label inherited from source; replace with structured IDs for real printing and purchasing. Layout edits are local drafts until save event; persistence is not implemented.

## Data contract
See `resources/js/gil/data.js` for normalized schema and `demo/fixtures.js` for sample shapes. Pass raw text, not HTML-escaped strings. `M` = [name,categoryIndex,price,imageUrl,available,stockQuantity,unit]; `CATS` index 0 is all; `AV` availability; `TB` = [free|busy|res|inactive,openOrdersCount]; `layout` array aligned with TB = {x,y,s,k}; `orders` = {id,t,m,s,i,amt}; `INV` = [name,unit,quantity,minimum,unitCost,monthlyConsumption,monthlyPurchase]; `RC` = per-product array of [ingredientIndex,quantity]; `RES` = [time,table,customer,guests,confirmed]; `ONL` = {id,ch,tp,a,d,i,amt,st,t}; `LOW` = [name,quantityLabel,level]; `HRS` hourly values; `metrics` numeric dashboard and chart values (see fixture); `qrImages` maps table number to trusted same-origin image path; `accepting` boolean. Real QR generation is backend responsibility. Original decorative fake QR was removed; placeholder appears until real image is supplied. Online delivery rings are schematic; fake map pins appear only in preview. Production heatmap uses metrics.heatmap. The original source has no actual product-create form, printer or payment gateway; those remain integration actions.

## Security and verification
Text inputs from backend are escaped before HTML interpolation, numeric fields normalized, QR paths restricted to same-origin relative paths. No inline onclick attributes, no eval, no third-party JS. Original dynamic inline CSS remains (strict style CSP needs further refactoring). This is not a security audit. Production should not enable preview mode. The server remains the trust boundary.

`node tests/render-smoke.mjs` صفحه‌های پنل را در حالت نمونه و داده خالی بررسی می‌کند. CI پروژه build فرانت‌اند و تست‌های Feature لاراول را اجرا می‌کند. برای تغییرات UI صندوق، بررسی نهایی روی دستگاه و چاپگر واقعی همچنان لازم است.

## CRUD extension
Seven resource-only form schemas: product, category, ingredient, movement, table, reservation, recipe. Native dialog, shared create/edit/delete UI, category list, image preview, recipe rows. Preview does not persist changes. Dates use native Gregorian date input; a Jalali picker is not included.

Listen for `gil:action` with `detail.action === 'crud'`. `detail.payload` contains `{entity, mode, index, fields, resolve, reject}`. Call `resolve()` only after successful server persistence; call `reject(message)` for errors. Refresh authoritative page data after saving. `index` and relation values are positional references in the existing data contract (table uses its number); map them to stable server IDs, never trust them as database IDs. File values are File objects; use multipart FormData, not JSON. No network request is performed by this package. Existing arrays lack full metadata (SKU, description, reservation date/time, etc.); edit forms prefill only available values, and the integration must hydrate missing values before editing existing records. Do not overwrite missing fields blindly. Validate authorization, CSRF, uploads, prices, stock and reservation conflicts on server. Stock movements are create-only by design; no deletion of audit history. Existing layout-save action remains separate.

Checks: JS syntax and existing eight-page render smoke test (demo and empty data). Dialog interaction and visual browser testing, Laravel build and backend integration not performed.
