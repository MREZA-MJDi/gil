// Each tab owns its draft. The endpoint separates takeaway from individual tables.
export function cartSession(endpoint) {
    const key = 'gil-cart-v1:' + endpoint;
    let draft;
    try { draft = JSON.parse(sessionStorage.getItem(key)); } catch {}
    const items = Array.isArray(draft?.items) ? draft.items.filter(item =>
        item && typeof item.key === 'string' && Number.isInteger(item.product_id)
        && Number.isInteger(item.quantity) && item.quantity > 0 && item.quantity <= 100
        && Array.isArray(item.options) && item.options.every(option => option && Number.isInteger(option.id))
    ) : [];
    const cart = new Map(items.map(item => [item.key, item]));
    const pending = cart.size && draft?.pending?.idempotency_key ? draft.pending : null;
    function save(pending) {
        try {
            if (cart.size) sessionStorage.setItem(key, JSON.stringify({items: [...cart.values()], pending}));
            else sessionStorage.removeItem(key);
        } catch { /* Storage may be unavailable in private browsing. */ }
    }
    return {cart, pending, save};
}
