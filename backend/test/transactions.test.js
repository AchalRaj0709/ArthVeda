import test from 'node:test';
import assert from 'node:assert/strict';
import Transaction from '../models/Transaction.js';
import { updateTransaction, importTransactions } from '../controllers/transactionController.js';

test('transaction updates cannot change the owner', async () => {
    const original = Transaction.findById;
    const transaction = {
        user: { toString: () => 'owner' }, amount: 10, text: 'Coffee',
        async save() { return this; }
    };
    Transaction.findById = async () => transaction;
    const res = {
        statusCode: 200,
        status(code) { this.statusCode = code; return this; },
        json(body) { this.body = body; return this; }
    };
    try {
        await updateTransaction({ params: { id: 'transaction' }, user: { id: 'owner' }, body: { user: 'attacker', amount: 20 } }, res);
        assert.equal(res.statusCode, 200);
        assert.equal(transaction.user.toString(), 'owner');
        assert.equal(transaction.amount, 20);
    } finally {
        Transaction.findById = original;
    }
});

test('CSV import uses a stable duplicate key and reports skipped rows', async () => {
    const original = Transaction.bulkWrite;
    let keys;
    Transaction.bulkWrite = async writes => { keys = writes.map(write => write.updateOne.filter.importKey); return { upsertedCount: 1 }; };
    const res = { statusCode: 200, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } };
    const row = { date: '2026-11-01', text: 'Groceries', amount: 500, type: 'expense', category: 'Food & Dining' };
    try {
        await importTransactions({ user: { id: '507f1f77bcf86cd799439011' }, body: { transactions: [row, row] } }, res);
        assert.equal(res.statusCode, 200);
        assert.deepEqual(res.body, { imported: 1, duplicates: 1 });
        assert.equal(keys[0], keys[1]);
    } finally { Transaction.bulkWrite = original; }
});

test('CSV import rejects impossible dates without writing', async () => {
    const res = { statusCode: 200, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } };
    await importTransactions({ user: { id: '507f1f77bcf86cd799439011' }, body: { transactions: [{ date: '2026-02-31', text: 'Rent', amount: 100, type: 'expense' }] } }, res);
    assert.equal(res.statusCode, 400);
});
