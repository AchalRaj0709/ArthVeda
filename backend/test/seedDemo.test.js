import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDemoTransactions } from '../scripts/seedDemo.js';

test('demo seed is repeatable and contains no future transactions', () => {
    const now = new Date('2026-11-29T12:00:00.000Z');
    const first = buildDemoTransactions('demo-user', now);
    const second = buildDemoTransactions('demo-user', now);
    assert.deepEqual(first, second);
    assert.equal(new Set(first.map(row => row.importKey)).size, first.length);
    assert.ok(first.every(row => row.importKey.startsWith('demo-v2:demo-user:')));
    assert.ok(first.length > 60);
    assert.ok(first.every(row => row.date <= now));
    assert.equal(first.filter(row => row.type === 'income' && row.date.toISOString().startsWith('2026-11')).length, 2);
    for (const month of ['2026-09', '2026-10', '2026-11']) {
        const rows = first.filter(row => row.date.toISOString().startsWith(month));
        assert.equal(rows.filter(row => row.text === 'Apartment rent').length, 1);
        assert.equal(rows.filter(row => row.text === 'Monthly salary credit').length, 1);
        assert.equal(new Set(rows.map(row => `${row.date.toISOString()}:${row.text}:${row.amount}`)).size, rows.length);
    }
    const firstDay = new Date('2026-12-01T01:00:00.000Z');
    assert.ok(buildDemoTransactions('demo-user', firstDay).every(row => row.date <= firstDay));
});
