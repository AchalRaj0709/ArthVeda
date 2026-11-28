import test from 'node:test';
import assert from 'node:assert/strict';
import Transaction from '../models/Transaction.js';
import { updateTransaction } from '../controllers/transactionController.js';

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
