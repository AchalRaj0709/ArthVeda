import test from 'node:test';
import assert from 'node:assert/strict';
import Transaction from '../models/Transaction.js';
import { getTransactions } from '../controllers/transactionController.js';

const response = () => ({
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
});

const user = { id: '507f1f77bcf86cd799439011' };

test('scoped ledger separates the selected month from comparison and forecast data', async t => {
    const selected = { date: new Date('2026-01-01T00:00:00Z'), type: 'expense', amount: 100 };
    const prior = { date: new Date('2025-12-31T23:59:59Z'), type: 'income', amount: 200 };
    const queries = [];

    t.mock.method(Transaction, 'find', filter => {
        queries.push(filter);
        assert.equal(filter.user, user.id);
        return {
            sort: () => ({ lean: async () => [selected, prior] }),
            select: () => ({ lean: async () => [selected] }),
        };
    });
    t.mock.method(Transaction, 'aggregate', async ([{ $match }]) => {
        assert.equal(String($match.user), user.id);
        assert.equal($match.date.$lt.toISOString(), queries[1].date.$gte.toISOString());
        return [{ count: 4, net: 550 }];
    });

    const res = response();
    await getTransactions({ user, query: { month: '2026-01' } }, res);

    assert.equal(res.statusCode, 200);
    assert.equal(queries[0].date.$gte.toISOString(), '2025-11-01T00:00:00.000Z');
    assert.equal(queries[0].date.$lt.toISOString(), '2026-02-01T00:00:00.000Z');
    assert.equal(queries[1].date.$lt - queries[1].date.$gte, 30 * 86400000);
    assert.deepEqual(res.body.data, [selected]);
    assert.deepEqual(res.body.earlierMonths, [prior]);
    assert.deepEqual(res.body.forecast, {
        start: queries[1].date.$gte.toISOString(), rows: [selected], openingNet: 550, openingCount: 4,
    });
});

test('invalid month input does not query the database', async t => {
    const find = t.mock.method(Transaction, 'find', () => { throw new Error('unexpected database call'); });
    const res = response();
    await getTransactions({ user, query: { month: ['2026-01'] } }, res);
    assert.equal(res.statusCode, 400);
    assert.equal(find.mock.callCount(), 0);
});
