import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Transaction from '../models/Transaction.js';
import Budget from '../models/Budget.js';
import { loginUser, getUserProfile, registerUser } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { demoEmail, demoPassword } from '../demo/fixtures.js';
import { createDemoWorkspace, reapExpiredDemoWorkspaces } from '../demo/workspaces.js';

const response = () => ({
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
    cookie(name, value, options) { this.session = { name, value, options }; },
});

test('demo logins seed separate owners and restore one workspace from its cookie', async t => {
    process.env.JWT_SECRET ??= 'test-secret';
    const users = new Map();
    const transactions = [];
    const budgets = [];
    t.mock.method(User, 'findOne', () => assert.fail('Demo login should not query shared credentials'));
    t.mock.method(User, 'create', async data => {
        const id = String(users.size + 1).padStart(24, '0');
        const user = { ...data, id, _id: id };
        users.set(id, user);
        return user;
    });
    t.mock.method(User, 'findById', id => ({ select: async () => users.get(id) }));
    t.mock.method(Transaction, 'insertMany', async rows => { transactions.push(...rows); });
    t.mock.method(Budget, 'insertMany', async rows => { budgets.push(...rows); });

    const first = response();
    const second = response();
    for (const res of [first, second]) {
        await loginUser({ body: { email: demoEmail, password: demoPassword } }, res);
        assert.equal(res.statusCode, 200);
        assert.equal(res.body.email, demoEmail);
        assert.equal(res.body.isDemo, true);
        assert.equal(res.session.name, 'arthveda_session');
        assert.equal(res.session.options.httpOnly, true);
        assert.ok(res.session.options.maxAge <= 24 * 60 * 60 * 1000);
        assert.ok(res.session.options.maxAge > 23 * 60 * 60 * 1000);
        assert.ok(transactions.some(row => row.user === res.body._id));
        assert.ok(budgets.some(row => row.user === res.body._id));
    }
    assert.notEqual(first.body._id, second.body._id);
    assert.equal(new Set(transactions.map(row => row.importKey)).size, transactions.length);

    const req = { headers: { cookie: `arthveda_session=${first.session.value}` } };
    const profile = response();
    await protect(req, profile, () => getUserProfile(req, profile));
    assert.equal(profile.body._id, first.body._id);
    assert.equal(profile.body.isDemo, true);
    users.get(first.body._id).demoExpiresAt = new Date(0);
    const expired = response();
    await protect(req, expired, () => assert.fail('Expired workspace was authorized'));
    assert.equal(expired.statusCode, 401);
});

test('legacy shared sessions and demo email registrations are rejected', async t => {
    process.env.JWT_SECRET ??= 'test-secret';
    const id = '507f1f77bcf86cd799439011';
    t.mock.method(User, 'findById', () => ({ select: async () => ({ id, email: demoEmail }) }));
    t.mock.method(User, 'findOne', () => assert.fail('Reserved demo email should not be queried'));

    const profile = response();
    const token = jwt.sign({ id }, process.env.JWT_SECRET);
    await protect({ headers: { cookie: `arthveda_session=${token}` } }, profile, () => assert.fail('Legacy shared account was authorized'));
    assert.equal(profile.statusCode, 401);

    const registration = response();
    await registerUser({ body: { name: 'Test', email: demoEmail.toUpperCase(), password: 'test-password' } }, registration);
    assert.equal(registration.statusCode, 400);
    const badLogin = response();
    await loginUser({ body: { email: demoEmail, password: 'wrong-password' } }, badLogin);
    assert.equal(badLogin.statusCode, 401);
});

test('a failed demo seed removes its partially created workspace', async t => {
    const user = { _id: '507f1f77bcf86cd799439011' };
    const failure = new Error('Budget write failed');
    t.mock.method(User, 'create', async () => user);
    t.mock.method(Transaction, 'insertMany', async () => {});
    t.mock.method(Budget, 'insertMany', async () => { throw failure; });
    const removedTransactions = t.mock.method(Transaction, 'deleteMany', async () => {});
    const removedBudgets = t.mock.method(Budget, 'deleteMany', async () => {});
    const removedUsers = t.mock.method(User, 'deleteMany', async () => {});

    await assert.rejects(createDemoWorkspace(), failure);
    assert.deepEqual(removedTransactions.mock.calls[0].arguments, [{ user: { $in: [user._id] } }]);
    assert.deepEqual(removedBudgets.mock.calls[0].arguments, [{ user: { $in: [user._id] } }]);
    assert.deepEqual(removedUsers.mock.calls[0].arguments, [{ _id: { $in: [user._id] } }]);
});

test('demo cleanup keeps the owner if dependent data could not be deleted', async t => {
    const id = '507f1f77bcf86cd799439011';
    const now = new Date('2026-11-29T12:00:00.000Z');
    const query = { sort: () => query, limit: () => query, select: () => query, lean: async () => [{ _id: id }] };
    const find = t.mock.method(User, 'find', () => query);
    const transactions = t.mock.method(Transaction, 'deleteMany', async () => {});
    const failure = new Error('Budget deletion failed');
    t.mock.method(Budget, 'deleteMany', async () => { throw failure; });
    const users = t.mock.method(User, 'deleteMany', async () => {});

    await assert.rejects(reapExpiredDemoWorkspaces(now), failure);
    assert.deepEqual(find.mock.calls[0].arguments, [{ demoExpiresAt: { $lte: new Date('2026-11-29T11:00:00.000Z') } }]);
    assert.deepEqual(transactions.mock.calls[0].arguments, [{ user: { $in: [id] } }]);
    assert.equal(users.mock.callCount(), 0);
});
