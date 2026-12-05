/** Client for the authenticated management API. */
export class RequestError extends Error {
    constructor(message, status, uncertain = false) { super(message); this.status = status; this.uncertain = uncertain; }
}

export function newRequestKey() {
    return globalThis.crypto?.randomUUID?.().replaceAll('-', '') || `op${Date.now().toString(36)}${Math.random().toString(36).slice(2, 24)}`;
}

export async function request(path, { method = 'GET', body, key, signal } = {}) {
    const headers = { Accept: 'application/json' };
    if (method !== 'GET') headers['X-CSRF-TOKEN'] = document.querySelector('meta[name="csrf-token"]')?.content || '';
    if (key) headers['Idempotency-Key'] = key;
    if (body && !(body instanceof FormData)) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(body); }
    let response;
    try { response = await fetch('/admin/api' + path, { method, headers, body, signal, credentials: 'same-origin' }); }
    catch (error) { if (error.name === 'AbortError') throw error; throw new RequestError('ارتباط با سرور برقرار نشد.', 0, method !== 'GET'); }
    if (response.redirected || response.status === 401 || response.status === 419) throw new RequestError('نشست به پایان رسیده است؛ دوباره وارد شوید.', response.status);
    let payload = {};
    try { payload = await response.json(); } catch { /* Non-JSON errors receive a generic message. */ }
    if (!response.ok) {
        const message = Object.values(payload.errors || {}).flat().find(Boolean) || payload.message || 'درخواست انجام نشد.';
        throw new RequestError(String(message), response.status, response.status >= 500 || response.status === 429);
    }
    return payload;
}

export const data = payload => payload?.data ?? null;
export const list = payload => Array.isArray(payload?.data) ? payload.data : (Array.isArray(payload?.data?.data) ? payload.data.data : []);
