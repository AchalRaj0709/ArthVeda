import test from 'node:test';
import assert from 'node:assert/strict';
import User from '../models/User.js';
import Transaction from '../models/Transaction.js';

test('user passwords are hashed before saving', async () => {
    const user = new User({ name: 'Demo', email: 'demo@example.com', password: 'secret123' });
    await user.validate();
    await user.constructor.schema.s.hooks.execPre('save', user, []);
    assert.notEqual(user.password, 'secret123');
    assert.equal(await user.matchPassword('secret123'), true);
    assert.equal(await user.matchPassword('wrong'), false);
});

test('transactions require positive amounts', async () => {
    const base = { user: '507f1f77bcf86cd799439011', text: 'Coffee', type: 'expense', category: 'Food & Dining' };
    for (const amount of [-10, 0]) {
        const transaction = new Transaction({ ...base, amount });
        await assert.rejects(transaction.validate(), /Amount must be positive/);
    }
    await new Transaction({ ...base, amount: 10 }).validate();
});
