export function element(tag, { className, text, attrs = {} } = {}, ...children) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    for (const [key, value] of Object.entries(attrs)) if (value !== null && value !== undefined) el.setAttribute(key, value);
    el.append(...children.filter(Boolean));
    return el;
}
export function button(text, action, className = 'mg-button') {
    const el = element('button', { text, className, attrs: { type: 'button' } });
    el.addEventListener('click', action); return el;
}
export function panel(title, ...children) {
    return element('section', { className: 'mg-panel' }, element('header', { className: 'mg-panel-header' }, element('h2', { text: title })), ...children);
}
export function pageHeader(title, description, ...actions) {
    return element('header', { className: 'mg-page-header' }, element('div', {}, element('h1', { text: title }), element('p', { text: description })), element('div', { className: 'mg-actions' }, ...actions));
}
export function empty(message) { return element('p', { className: 'mg-empty', text: message }); }
export function badge(text, tone = 'neutral') { return element('span', { className: `mg-badge mg-badge--${tone}`, text }); }
export const number = value => new Intl.NumberFormat('fa-IR').format(Number(value || 0));
export const date = value => value ? new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Tehran' }).format(new Date(value)) : '—';

/** Placeholder blocks shown while a page loads (replaces plain "loading…" text). */
export function skeleton(rows = 4) {
    return element('div', { className: 'mg-skeleton', attrs: { 'aria-busy': 'true', 'aria-label': 'در حال دریافت اطلاعات' } },
        ...Array.from({ length: rows }, () => element('div', { className: 'mg-skeleton-row' })));
}

/** Empty state with an optional call to action. */
export function emptyState(message, actionLabel, action) {
    return element('div', { className: 'mg-empty' }, element('p', { text: message }), actionLabel ? button(actionLabel, action, 'mg-button mg-button--primary') : null);
}

/** Non-blocking message that replaces window.alert. */
export function toast(message, tone = 'info') {
    let host = document.querySelector('.mg-toasts');
    if (!host) {
        host = element('div', { className: 'mg-toasts', attrs: { role: 'status', 'aria-live': 'polite' } });
        document.body.append(host);
    }
    const item = element('div', { className: `mg-toast mg-toast--${tone}`, text: message });
    host.append(item);
    setTimeout(() => item.remove(), tone === 'danger' ? 6000 : 3200);
}

/** In-app confirmation that replaces window.confirm. Resolves to true/false. */
export function confirmDialog(message, { confirmText = 'تأیید', danger = false } = {}) {
    return new Promise(resolve => {
        const overlay = element('div', { className: 'mg-dialog-backdrop' });
        const done = value => { document.removeEventListener('keydown', onKey); overlay.remove(); resolve(value); };
        const onKey = event => { if (event.key === 'Escape') done(false); };
        const confirm = button(confirmText, () => done(true), `mg-button ${danger ? 'mg-button--danger' : 'mg-button--primary'}`);
        const box = element('section', { className: 'mg-dialog mg-dialog--small', attrs: { role: 'alertdialog', 'aria-modal': 'true' } },
            element('div', { className: 'mg-dialog-body' }, element('p', { text: message }),
                element('div', { className: 'mg-actions' }, confirm, button('انصراف', () => done(false)))));
        overlay.append(box);
        overlay.addEventListener('click', event => { if (event.target === overlay) done(false); });
        document.addEventListener('keydown', onKey);
        document.body.append(overlay);
        confirm.focus();
    });
}

/** Clickable or static KPI tile. */
export function statCard(label, value, hint, action) {
    const tile = action ? button('', action, 'mg-overview-stat') : element('div', { className: 'mg-overview-stat' });
    tile.append(element('small', { text: label }), element('strong', { text: value }), hint ? element('small', { text: hint }) : null);
    return tile;
}

/** Horizontal progress bar; `tone` is success | warning | danger. */
export function meter(percent, tone = 'success') {
    const fill = element('i', { className: `mg-meter-fill mg-meter-fill--${tone}` });
    fill.style.width = `${Math.max(0, Math.min(100, percent))}%`;
    return element('span', { className: 'mg-meter', attrs: { role: 'presentation' } }, fill);
}
