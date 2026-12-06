import { request } from './client.js';
import { dialog, submitForm, field, input, option } from './dialogs.js';
import { element as el, button, confirmDialog, toast } from './components.js';
import { unitLabel, useUnitOf, ratioOf } from './inventory-api.js';

const SUGGESTED_UNITS = ['گرم', 'کیلوگرم', 'عدد', 'لیتر', 'میلی‌لیتر', 'بسته', 'قوطی'];

function numberInput(name, value, { min = 0, step = 'any', required = false } = {}) {
    const control = input(name, 'number', value ?? '');
    control.min = min;
    control.step = step;
    control.inputMode = 'decimal';
    control.required = required;
    return control;
}

const optionalNumber = value => (value === '' || value === undefined ? null : Number(value));

/** Create or edit an ingredient. Unit, pack size and use-unit are typed by the user. */
export function ingredientDialog(item, done) {
    const d = dialog(item ? 'ویرایش ماده اولیه' : 'ماده اولیه جدید');
    const name = input('name', 'text', item?.name || ''); name.required = true; name.maxLength = 150;
    const unit = input('unit', 'text', item ? unitLabel(item) : ''); unit.required = true; unit.maxLength = 12; unit.setAttribute('list', 'mg-units'); unit.placeholder = 'مثلاً گرم یا عدد';
    const units = el('datalist', { attrs: { id: 'mg-units' } }, ...SUGGESTED_UNITS.map(u => option(u, u)));
    const pack = input('pack_label', 'text', item?.pack_label || ''); pack.maxLength = 80; pack.placeholder = 'مثلاً قوطی ۸۰۰ گرمی';
    const useUnit = input('use_unit', 'text', item?.use_unit || ''); useUnit.maxLength = 24; useUnit.placeholder = 'مثلاً قاشق';
    const active = input('is_active', 'checkbox', '1'); active.checked = item ? Boolean(item.is_active) : true;
    const fields = [
        field('نام ماده', name),
        field('واحد انبار (خودتان بنویسید)', unit), units,
        item ? null : field('موجودی فعلی', numberInput('stock_quantity', 0, { required: true })),
        field('اندازه بسته خرید (اختیاری)', pack),
        field('هشدار وقتی موجودی کمتر از این مقدار شد', numberInput('low_stock_threshold', item?.low_stock_threshold)),
        field('واحد مصرف در رسپی (اختیاری)', useUnit),
        field('هر ۱ واحد مصرف برابر چند واحد انبار است؟', numberInput('use_ratio', item ? ratioOf(item) : 1, { min: 0.001 })),
        field('قیمت هر واحد انبار', numberInput('cost_per_unit', item?.cost_per_unit ?? 0, { step: 1, required: true })),
        field('فعال', active),
        el('p', { className: 'mg-hint', text: 'مثال: رب گوجه، واحد انبار «گرم»، واحد مصرف «قاشق»، هر قاشق ۱۵ گرم. در رسپی «۱ قاشق» می‌نویسید و سیستم ۱۵ گرم کم می‌کند.' }),
    ].filter(Boolean);
    submitForm(d, fields, 'ذخیره', payload => {
        const body = {
            name: payload.name.trim(),
            unit: payload.unit.trim(),
            low_stock_threshold: optionalNumber(payload.low_stock_threshold),
            cost_per_unit: Math.round(Number(payload.cost_per_unit || 0)),
            use_unit: payload.use_unit?.trim() || null,
            use_ratio: Number(payload.use_ratio || 1),
            pack_label: payload.pack_label?.trim() || null,
            is_active: payload.is_active === '1',
        };
        if (!item) body.stock_quantity = Number(payload.stock_quantity || 0);
        return request(item ? `/ingredients/${item.id}` : '/ingredients', { method: item ? 'PATCH' : 'POST', body });
    }, done);
    if (item) {
        d.body.append(button('حذف ماده', async () => {
            if (!await confirmDialog(`«${item.name}» حذف شود؟`, { confirmText: 'حذف', danger: true })) return;
            try { await request(`/ingredients/${item.id}`, { method: 'DELETE' }); d.close(); done?.(); }
            catch (error) { toast(error.message, 'danger'); }
        }, 'mg-button mg-button--danger'));
    }
}

/** Record stock coming in (purchase) or going out (waste, manual use). */
export function movementDialog(item, done) {
    const d = dialog(`ورود و خروج ${item.name}`);
    const direction = el('select', { attrs: { name: 'direction' } }, option('in', 'ورود به انبار (خرید)'), option('out', 'خروج از انبار (ضایعات، مصرف دستی)'));
    const quantity = numberInput('quantity', '', { min: 0.001, required: true });
    const reason = input('reason', 'text', ''); reason.required = true; reason.minLength = 3; reason.maxLength = 500; reason.placeholder = 'مثلاً خرید از بازار';
    const hint = el('p', { className: 'mg-hint', text: `مقدار را به «${unitLabel(item)}» وارد کنید. هر ${useUnitOf(item)} = ${ratioOf(item)} ${unitLabel(item)}.` });
    submitForm(d, [field('نوع حرکت', direction), field(`مقدار (${unitLabel(item)})`, quantity), field('شرح', reason), hint], 'ثبت',
        (payload, key) => request(`/ingredients/${item.id}/movements`, {
            method: 'POST', key, body: { direction: payload.direction, quantity: Number(payload.quantity), reason: payload.reason.trim() },
        }), done);
}
