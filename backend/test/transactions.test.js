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
        assert.equal(keys.length, 1);
    } finally { Transaction.bulkWrite = original; }
});

test('CSV import rejects impossible dates without writing', async () => {
    const res = { statusCode: 200, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } };
    await importTransactions({ user: { id: '507f1f77bcf86cd799439011' }, body: { transactions: [{ date: '2026-02-31', text: 'Rent', amount: 100, type: 'expense' }] } }, res);
    assert.equal(res.statusCode, 400);
});

test('reviewed statements preserve equal payments, check legacy matches, and deduplicate retries', async () => {
    const originalFind = Transaction.find;
    const originalBulkWrite = Transaction.bulkWrite;
    const user = '507f1f77bcf86cd799439011';
    const saved = new Map();
    Transaction.find = query => ({
        select: () => ({ lean: async () => {
            assert.equal(query.user, user);
            return [...saved.values()].filter(row => row.user === user && query.$or.some(clause =>
                clause.importKey?.$in.includes(row.importKey) || (clause.date && row.date >= clause.date.$gte && row.date < clause.date.$lt && clause.amount.$in.includes(row.amount))
            ));
        } }),
    });
    Transaction.bulkWrite = async writes => {
        let upsertedCount = 0;
        for (const { updateOne } of writes) {
            const key = updateOne.filter.importKey;
            assert.equal(updateOne.filter.user, user);
            if (saved.has(key)) continue;
            saved.set(key, updateOne.update.$setOnInsert);
            upsertedCount++;
        }
        return { upsertedCount };
    };
    const transaction = { date: '2026-11-01', text: 'Metro refill', amount: 500, type: 'expense', category: 'Transportation' };
    const statement = 'a'.repeat(64);
    const send = async (rows, preview = false) => {
        const res = { statusCode: 200, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } };
        await importTransactions({ user: { id: user }, body: { transactions: rows, preview } }, res);
        return res;
    };
    try {
        // A matching entry from a previous version uses the old key format.
        assert.equal((await send([transaction])).body.imported, 1);
        const equalRows = [1, 2].map(sourceRow => ({ ...transaction, sourceRow, statement }));
        const preview = await send(equalRows, true);
        assert.deepEqual(preview.body.matches.map(({ row, kind }) => [row, kind]), [[1, 'possible'], [2, 'possible']]);
        const unresolved = await send(equalRows);
        assert.equal(unresolved.statusCode, 409);
        assert.equal(saved.size, 1);
        const confirmed = equalRows.map(row => ({ ...row, keepMatch: true }));
        assert.deepEqual((await send(confirmed)).body, { imported: 2, duplicates: 0 });
        assert.deepEqual((await send(equalRows)).body, { imported: 0, duplicates: 2 });
        assert.deepEqual((await send([{ ...confirmed[1], category: 'Other' }])).body, { imported: 0, duplicates: 1 });
        assert.equal(saved.size, 3);

        const referenced = [1, 2].map(sourceRow => ({ ...transaction, text: 'Tea', sourceRow, statement: 'b'.repeat(64), reference: `BANK-000${sourceRow}` }));
        assert.deepEqual((await send(referenced, true)).body.matches, []);
        assert.deepEqual((await send(referenced)).body, { imported: 2, duplicates: 0 });
        const otherFile = { ...referenced[0], statement: 'c'.repeat(64), sourceRow: 19, text: 'Tea at café' };
        assert.deepEqual((await send([otherFile])).body, { imported: 0, duplicates: 1 });
    } finally {
        Transaction.find = originalFind;
        Transaction.bulkWrite = originalBulkWrite;
    }
});

test('a concurrent statement retry counts an owner-scoped duplicate-key collision as already saved', async () => {
    const originals = { find: Transaction.find, bulkWrite: Transaction.bulkWrite, countDocuments: Transaction.countDocuments };
    const user = '507f1f77bcf86cd799439011';
    const row = { date: '2026-11-01', text: 'Tea', amount: 25, type: 'expense', statement: 'a'.repeat(64), sourceRow: 1 };
    const response = { statusCode: 200, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; } };
    let racedKey;
    Transaction.find = () => ({ select: () => ({ lean: async () => [] }) });
    Transaction.bulkWrite = async writes => {
        racedKey = writes[1].updateOne.filter.importKey;
        throw Object.assign(new Error('Concurrent insert'), { writeErrors: [{ index: 1, code: 11000 }], result: { upsertedCount: 1 } });
    };
    Transaction.countDocuments = async query => {
        assert.deepEqual(query, { user, importKey: { $in: [racedKey] } });
        return 1;
    };
    try {
        await importTransactions({ user: { id: user }, body: { transactions: [row, { ...row, sourceRow: 2, text: 'Coffee' }] } }, response);
        assert.equal(response.statusCode, 200);
        assert.deepEqual(response.body, { imported: 1, duplicates: 1 });
    } finally {
        Object.assign(Transaction, originals);
    }
});
