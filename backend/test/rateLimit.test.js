import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { limitLogin } from '../routes/authRoutes.js';

test('login limiter blocks the eleventh request in a MongoDB window', async () => {
    const originalDb = mongoose.connection.db;
    let count = 0;
    mongoose.connection.db = {
        collection: () => ({ findOneAndUpdate: async () => ({ count: ++count }) })
    };
    try {
        for (let i = 1; i <= 11; i++) {
            const res = {
                statusCode: 200,
                status(code) { this.statusCode = code; return this; },
                json(body) { this.body = body; return this; }
            };
            let nextCalled = false;
            await limitLogin({ ip: '127.0.0.1' }, res, () => { nextCalled = true; });
            assert.equal(nextCalled, i <= 10);
            assert.equal(res.statusCode, i <= 10 ? 200 : 429);
        }
    } finally {
        mongoose.connection.db = originalDb;
    }
});
