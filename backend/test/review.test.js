import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import Budget from '../models/Budget.js';
import Transaction from '../models/Transaction.js';
import { generateJson, postMonthlyReview, providerFailureMessage } from '../routes/reviewRoutes.js';

test('Gemini free-tier limit is reported without a generic server error', async () => {
    const response = new Response(JSON.stringify({ error: { status: 'RESOURCE_EXHAUSTED' } }), { status: 429 });
    assert.match(await providerFailureMessage(response), /free AI limit/);
});

const mockMonth = t => {
    const owner = 'demo-user';
    const transactions = [
        { _id: 'pay', text: 'Private pay reference', type: 'income', category: 'Income', amount: 4300.10 },
        { _id: 'rent', text: 'Apartment rent', type: 'expense', category: 'Rent', amount: 2350.05 },
        { _id: 'course', text: 'Private merchant', type: 'expense', category: 'Private course category', amount: 2000.25 },
        { _id: 'book', text: 'Private book title', type: 'expense', category: 'Private course category', amount: 898.05 },
    ];
    t.mock.method(Transaction, 'find', query => {
        assert.deepEqual(query, { user: owner, date: { $gte: new Date('2026-11-01'), $lt: new Date('2026-12-01') } });
        return { select: () => ({ lean: async () => transactions }) };
    });
    t.mock.method(Budget, 'find', query => {
        assert.deepEqual(query, { user: owner });
        return { select: () => ({ lean: async () => [{ category: 'Private course category', amount: 2500 }] }) };
    });
    return async (explain = false) => {
        const res = {
            statusCode: 200,
            status(code) { this.statusCode = code; return this; },
            json(body) { this.body = body; return this; },
        };
        await postMonthlyReview({ body: { month: '2026-11', explain }, user: { id: owner, demoExpiresAt: new Date() } }, res, error => { throw error; });
        assert.equal(res.statusCode, 200);
        return res.body;
    };
};

test('monthly review calculates paise and picks evidence without Gemini', async t => {
    const previous = process.env.AI_REVIEW_ENABLED;
    process.env.AI_REVIEW_ENABLED = 'false';
    t.after(() => {
        if (previous === undefined) delete process.env.AI_REVIEW_ENABLED;
        else process.env.AI_REVIEW_ENABLED = previous;
    });
    t.mock.method(globalThis, 'fetch', () => assert.fail('Disabled review should not call Gemini'));
    const review = await mockMonth(t)(true);
    assert.deepEqual(review.observations.map(finding => [finding.kind, finding.amountPaise, finding.evidenceIds]), [
        ['budget-overrun', 39830, ['course', 'book']],
        ['recorded-net', -94825, ['pay', 'rent']],
        ['largest-expense', 235005, ['rent']],
    ]);
    assert.equal(review.geminiAvailable, false);
    assert.equal(review.focus, null);
    assert.equal(review.focusUnavailable, true);
});

test('Gemini can highlight only a verified finding and fallback preserves all evidence', async t => {
    const vars = { AI_REVIEW_ENABLED: 'true', GEMINI_API_KEY: 'test-key' };
    const previous = Object.fromEntries(Object.keys(vars).map(key => [key, process.env[key]]));
    Object.assign(process.env, vars);
    t.after(() => {
        for (const [key, value] of Object.entries(previous)) {
            if (value === undefined) delete process.env[key];
            else process.env[key] = value;
        }
    });
    const savedDatabase = mongoose.connection.db;
    mongoose.connection.db = { collection: () => ({
        findOneAndUpdate: async ({ _id }) => {
            assert.match(_id, /^demo:gemini:/);
            return { count: 1 };
        },
        updateOne: async () => {},
    }) };
    t.after(() => { mongoose.connection.db = savedDatabase; });

    const replies = [
        { choice: 'budget-overrun-0', text: 'Invented claim', evidenceIds: ['fake'] },
        { choice: 'invented-choice' },
        null,
    ];
    t.mock.method(globalThis, 'fetch', async (url, options) => {
        assert.doesNotMatch(options.body, /demo-user|Private |Apartment rent|evidenceIds|2026-11/);
        const reply = replies.shift();
        if (!reply) return new Response('{}', { status: 429 });
        return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(reply) }] } }] }));
    });

    const review = mockMonth(t);
    const plain = await review();
    const featured = await review(true);
    assert.equal(featured.focus.kind, 'budget-overrun');
    assert.doesNotMatch(featured.focus.text, /Invented claim/);
    assert.deepEqual(featured.observations, plain.observations);
    for (const fallback of [await review(true), await review(true)]) {
        assert.deepEqual(fallback.observations, plain.observations);
        assert.equal(fallback.focus, null);
        assert.equal(fallback.focusUnavailable, true);
    }
});

test('Gemini requests use the server key and parse structured output', async () => {
    const originalFetch = globalThis.fetch;
    const originalKey = process.env.GEMINI_API_KEY;
    process.env.GEMINI_API_KEY = 'test-key';
    globalThis.fetch = async (url, options) => {
        assert.match(url, /gemini-2\.5-flash:generateContent$/);
        assert.equal(options.headers['x-goog-api-key'], 'test-key');
        const body = JSON.parse(options.body);
        assert.equal(body.generationConfig.responseMimeType, 'application/json');
        assert.deepEqual(JSON.parse(body.contents[0].parts[0].text), ['Lunch']);
        return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"categories":["Food & Dining"]}' }] } }] }), { status: 200 });
    };
    try {
        assert.deepEqual(await generateJson('Classify', ['Lunch'], { type: 'object' }), { categories: ['Food & Dining'] });
    } finally {
        globalThis.fetch = originalFetch;
        if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
        else process.env.GEMINI_API_KEY = originalKey;
    }
});
