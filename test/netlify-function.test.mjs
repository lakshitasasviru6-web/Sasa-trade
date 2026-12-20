import assert from "node:assert/strict";
import test from "node:test";
import { handler } from "../netlify/functions/chat.mjs";

function event(body, method = "POST") {
    return {
        httpMethod: method,
        body: JSON.stringify(body),
        isBase64Encoded: false
    };
}

test("returns Gemini answer and Google Search source links", async () => {
    const originalFetch = globalThis.fetch;
    const originalKey = process.env.GEMINI_API_KEY;
    process.env.GEMINI_API_KEY = "test-secret";
    let upstreamRequest;
    globalThis.fetch = async (url, init) => {
        upstreamRequest = { url: new URL(url), init };
        return Response.json({
            candidates: [{
                content: { parts: [{ text: "පිළිතුර" }] },
                groundingMetadata: {
                    groundingChunks: [{
                        web: { title: "වෙළඳ දැන්වීම", uri: "https://example.com/listing" }
                    }]
                }
            }]
        });
    };

    try {
        const result = await handler(event({ message: "බයික් මිල කීයද?" }));
        const body = JSON.parse(result.body);

        assert.equal(result.statusCode, 200);
        assert.equal(body.answer, "පිළිතුර");
        assert.deepEqual(body.sources, [{
            title: "වෙළඳ දැන්වීම",
            uri: "https://example.com/listing"
        }]);
        assert.equal(upstreamRequest.url.searchParams.get("key"), "test-secret");
        assert.match(upstreamRequest.init.body, /google_search/);
        assert.match(upstreamRequest.init.body, /බයික් මිල කීයද/);
    } finally {
        globalThis.fetch = originalFetch;
        if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
        else process.env.GEMINI_API_KEY = originalKey;
    }
});

test("rejects unsupported methods", async () => {
    const result = await handler(event({}, "GET"));

    assert.equal(result.statusCode, 405);
});

test("rejects empty or oversized messages without calling Gemini", async () => {
    const originalFetch = globalThis.fetch;
    const originalKey = process.env.GEMINI_API_KEY;
    process.env.GEMINI_API_KEY = "test-secret";
    globalThis.fetch = async () => {
        throw new Error("Gemini must not be called for invalid messages");
    };

    try {
        for (const message of [" ", "x".repeat(1201)]) {
            const result = await handler(event({ message }));
            assert.equal(result.statusCode, 400);
        }
    } finally {
        globalThis.fetch = originalFetch;
        if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
        else process.env.GEMINI_API_KEY = originalKey;
    }
});

test("reports a missing Gemini secret", async () => {
    const originalKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    try {
        const result = await handler(event({ message: "hello" }));
        assert.equal(result.statusCode, 503);
        assert.equal(JSON.parse(result.body).error, "AI service is not configured.");
    } finally {
        if (originalKey !== undefined) process.env.GEMINI_API_KEY = originalKey;
    }
});

test("decodes a base64 encoded Netlify request body", async () => {
    const originalFetch = globalThis.fetch;
    const originalKey = process.env.GEMINI_API_KEY;
    process.env.GEMINI_API_KEY = "test-secret";
    let upstreamBody;
    globalThis.fetch = async (_url, init) => {
        upstreamBody = init.body;
        return Response.json({
            candidates: [{ content: { parts: [{ text: "හරි" }] } }]
        });
    };

    try {
        const result = await handler({
            httpMethod: "POST",
            body: Buffer.from(JSON.stringify({ message: "ආයුබෝවන්" })).toString("base64"),
            isBase64Encoded: true
        });

        assert.equal(result.statusCode, 200);
        assert.match(upstreamBody, /ආයුබෝවන්/);
    } finally {
        globalThis.fetch = originalFetch;
        if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
        else process.env.GEMINI_API_KEY = originalKey;
    }
});
