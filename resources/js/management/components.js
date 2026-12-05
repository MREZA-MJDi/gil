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
