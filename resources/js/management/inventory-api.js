import { request, data, list } from './client.js';

/** Route for saving one product's recipe. Adjust here if your route differs. */
export const recipePath = productId => `/products/${productId}/recipe`;

const LEGACY_UNITS = { g: 'گرم', ml: 'میلی‌لیتر', pcs: 'عدد' };

export const unitLabel = ingredient => LEGACY_UNITS[ingredient.unit] || ingredient.unit;

/** How many stock units one "use unit" is (e.g. 1 قاشق = 15 گرم). */
export const ratioOf = ingredient => (ingredient.use_unit && Number(ingredient.use_ratio) > 0 ? Number(ingredient.use_ratio) : 1);
export const useUnitOf = ingredient => ingredient.use_unit || unitLabel(ingredient);
export const toUseAmount = (ingredient, baseAmount) => Number(baseAmount) / ratioOf(ingredient);
export const toBaseAmount = (ingredient, useAmount) => Math.round(Number(useAmount) * ratioOf(ingredient) * 1000) / 1000;

/** 'ok' | 'warning' | 'danger' relative to the alert threshold. */
export function stockState(ingredient) {
    const raw = ingredient.low_stock_threshold;
    if (!ingredient.is_active || raw === null || raw === undefined || raw === '') return 'ok';
    const threshold = Number(raw);
    const quantity = Number(ingredient.stock_quantity);
    if (quantity <= threshold * 0.6) return 'danger';
    if (quantity <= threshold) return 'warning';
    return 'ok';
}

export const stateLabel = { ok: 'عادی', warning: 'رو به اتمام', danger: 'بحرانی' };
export const stateTone = { ok: 'success', warning: 'warning', danger: 'danger' };
const rank = { danger: 0, warning: 1, ok: 2 };

/** Items needing attention first, then alphabetical. */
export function sortByUrgency(ingredients) {
    return [...ingredients].sort((a, b) => rank[stockState(a)] - rank[stockState(b)] || a.name.localeCompare(b.name, 'fa'));
}

/** Suggested purchase amount to get back to twice the alert threshold. */
export function suggestedPurchase(ingredient) {
    const threshold = Number(ingredient.low_stock_threshold || 0);
    return Math.max(0, Math.ceil((threshold * 2 - Number(ingredient.stock_quantity)) * 1000) / 1000);
}

/** Cost of one serving: sum of (base amount x cost per unit). */
export function recipeCost(lines, ingredientsById) {
    return lines.reduce((sum, line) => {
        const ingredient = ingredientsById.get(Number(line.ingredient_id));
        return ingredient ? sum + toBaseAmount(ingredient, line.amount) * Number(ingredient.cost_per_unit || 0) : sum;
    }, 0);
}

export const marginPercent = (price, cost) => (Number(price) > 0 ? Math.round(((price - cost) / price) * 100) : 0);

export async function fetchStock(signal) {
    const result = data(await request('/recipes', { signal })) || {};
    return { ingredients: result.ingredients || [], products: result.products || [] };
}

export async function fetchAlerts(perPage = 5, signal) {
    const payload = await request(`/inventory-alerts?per_page=${perPage}`, { signal });
    return { items: payload.data || [], total: Number(payload.total) || 0 };
}

export const saveRecipe = (productId, lines) => request(recipePath(productId), {
    method: 'PUT',
    body: { ingredients: lines.map(line => ({ ingredient_id: line.ingredient_id, quantity: line.quantity })) },
});

export async function fetchConsumption({ from, to }, signal) {
    return list(await request(`/inventory-consumption?from=${from}&to=${to}`, { signal }));
}
