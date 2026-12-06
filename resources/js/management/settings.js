import { request, data } from './client.js';

const TTL = 60_000;
let pending = null;
let loadedAt = 0;

/**
 * Shared, short-lived settings cache. Every page used to call `/settings`
 * before its own request; now they all share one in-flight promise.
 * The request is deliberately not tied to a caller's AbortSignal so that
 * navigating away never cancels it for the next page.
 */
export function getSettings({ force = false } = {}) {
    if (!force && pending && Date.now() - loadedAt < TTL) return pending;
    loadedAt = Date.now();
    pending = request('/settings').then(data).catch(error => {
        pending = null;
        throw error;
    });
    return pending;
}

export const invalidateSettings = () => { pending = null; };
