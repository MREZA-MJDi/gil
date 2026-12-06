import test from 'node:test';
import assert from 'node:assert/strict';
import { stockState, toBaseAmount, toUseAmount, suggestedPurchase, recipeCost, marginPercent, sortByUrgency } from './inventory-api.js';

const paste = { id: 1, name: 'رب', unit: 'گرم', use_unit: 'قاشق', use_ratio: 15, stock_quantity: 900, low_stock_threshold: 1000, cost_per_unit: 120, is_active: true };

test('spoon converts to grams and back', () => {
    assert.equal(toBaseAmount(paste, 2), 30);
    assert.equal(toUseAmount(paste, 30), 2);
});
test('stock state follows the threshold', () => {
    assert.equal(stockState(paste), 'warning');
    assert.equal(stockState({ ...paste, stock_quantity: 500 }), 'danger');
    assert.equal(stockState({ ...paste, stock_quantity: 5000 }), 'ok');
    assert.equal(stockState({ ...paste, low_stock_threshold: null }), 'ok');
});
test('purchase suggestion, cost and margin', () => {
    assert.equal(suggestedPurchase(paste), 1100);
    assert.equal(recipeCost([{ ingredient_id: 1, amount: 1 }], new Map([[1, paste]])), 1800);
    assert.equal(marginPercent(180000, 18000), 90);
});
test('urgent items sort first', () => {
    const list = sortByUrgency([{ ...paste, name: 'الف', stock_quantity: 5000 }, { ...paste, name: 'ب', stock_quantity: 100 }]);
    assert.equal(list[0].name, 'ب');
});
