import test from 'node:test';
import assert from 'node:assert/strict';
import User from '../models/User.js';
import jwt from 'jsonwebtoken';
import { registerUser, loginUser, migrateSession, updateProfile } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const response = () => ({
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
    cookie(name, value, options) { this.cookieValue = { name, value, options }; return this; }
});

test('registration rejects short passwords before database access', async () => {
    const res = response();
    await registerUser({ body: { name: 'Test', email: 'test@example.com', password: 'short' } }, res);
    assert.equal(res.statusCode, 400);
    assert.match(res.body.message, /at least 8/);
});

test('registration rejects object email before database access', async () => {
    const res = response();
    await registerUser({ body: { name: 'Test', email: { $gt: '' }, password: 'secret123' } }, res);
    assert.equal(res.statusCode, 400);
});

test('login sets an HTTP-only cookie and does not expose a token in JSON', async () => {
    const original = User.findOne;
    const user = { id: '507f1f77bcf86cd799439011', name: 'Test', email: 'test@example.com', matchPassword: async () => true };
    User.findOne = async () => user;
    process.env.JWT_SECRET ??= 'test-secret';
    try {
        const res = response();
        await loginUser({ body: { email: user.email, password: 'secret123' } }, res);
        assert.equal(res.statusCode, 200);
        assert.equal(res.cookieValue.name, 'arthveda_session');
        assert.equal(res.cookieValue.options.httpOnly, true);
        assert.equal(res.cookieValue.options.sameSite, 'lax');
        assert.equal(res.body.token, undefined);
    } finally {
        User.findOne = original;
    }
});

test('protected routes accept the session cookie', async () => {
    const original = User.findById;
    const user = { id: '507f1f77bcf86cd799439011' };
    User.findById = () => ({ select: async () => user });
    process.env.JWT_SECRET ??= 'test-secret';
    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET);
    try {
        const req = { headers: { cookie: `arthveda_session=${token}` } };
        let nextCalled = false;
        await protect(req, response(), () => { nextCalled = true; });
        assert.equal(nextCalled, true);
        assert.equal(req.user, user);
    } finally {
        User.findById = original;
    }
});

test('a database outage is forwarded instead of invalidating the session', async t => {
    process.env.JWT_SECRET ??= 'test-secret';
    const token = jwt.sign({ id: '507f1f77bcf86cd799439011' }, process.env.JWT_SECRET);
    const failure = new Error('Database unavailable');
    t.mock.method(User, 'findById', () => ({ select: async () => { throw failure; } }));
    await protect({ headers: { cookie: `arthveda_session=${token}` } }, response(), error => {
        assert.equal(error, failure);
    });
});

test('legacy bearer session migrates to a cookie even when an old cookie is invalid', async () => {
    const original = User.findById;
    const user = { id: '507f1f77bcf86cd799439011', name: 'Test', email: 'test@example.com' };
    User.findById = () => ({ select: async () => user });
    process.env.JWT_SECRET ??= 'test-secret';
    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET);
    try {
        const req = { headers: { cookie: 'arthveda_session=invalid', authorization: `Bearer ${token}` } };
        const res = response();
        await protect(req, res, () => migrateSession(req, res));
        assert.equal(res.statusCode, 200);
        assert.equal(res.cookieValue.name, 'arthveda_session');
        assert.equal(res.cookieValue.options.httpOnly, true);
        assert.equal(res.body.email, user.email);
        assert.equal(res.body.token, undefined);
    } finally {
        User.findById = original;
    }
});

test('profile can set salary and savings goal to zero', async () => {
    const original = User.findById;
    const user = {
        id: '507f1f77bcf86cd799439011', name: 'Test', email: 'test@example.com',
        monthlySalary: 100, savingsGoal: 20, occupation: 'Student', currency: 'INR',
        async save() { return this; }
    };
    User.findById = async () => user;
    try {
        process.env.JWT_SECRET ??= 'test-secret';
        const res = response();
        await updateProfile({ user, body: { monthlySalary: 0, savingsGoal: 0 } }, res);
        assert.equal(res.statusCode, 200);
        assert.equal(res.body.monthlySalary, 0);
        assert.equal(res.body.savingsGoal, 0);
    } finally {
        User.findById = original;
    }
});
