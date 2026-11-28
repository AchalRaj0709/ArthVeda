import test from 'node:test';
import assert from 'node:assert/strict';
import { generateJson, providerFailureMessage } from '../routes/reviewRoutes.js';

test('Gemini free-tier limit is reported without a generic server error', async () => {
    const response = new Response(JSON.stringify({ error: { status: 'RESOURCE_EXHAUSTED' } }), { status: 429 });
    assert.match(await providerFailureMessage(response), /free AI limit/);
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
