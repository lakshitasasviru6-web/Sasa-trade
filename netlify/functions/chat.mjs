const MAX_MESSAGE_LENGTH = 1200;

function response(statusCode, body) {
    return {
        statusCode,
        headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store"
        },
        body: JSON.stringify(body)
    };
}

export async function handler(event) {
    if (event.httpMethod !== "POST") {
        return response(405, { error: "Method not allowed." });
    }

    if (!process.env.GEMINI_API_KEY) {
        return response(503, { error: "AI service is not configured." });
    }

    let payload;
    try {
        const body = event.isBase64Encoded
            ? Buffer.from(event.body || "", "base64").toString("utf8")
            : event.body || "";
        payload = JSON.parse(body);
    } catch {
        return response(400, { error: "Request body must be valid JSON." });
    }

    const message = typeof payload.message === "string" ? payload.message.trim() : "";
    if (!message || message.length > MAX_MESSAGE_LENGTH) {
        return response(400, {
            error: `Message must be between 1 and ${MAX_MESSAGE_LENGTH} characters.`
        });
    }

    const geminiUrl = new URL(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent"
    );
    geminiUrl.searchParams.set("key", process.env.GEMINI_API_KEY);

    let geminiResponse;
    try {
        geminiResponse = await fetch(geminiUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                systemInstruction: {
                    parts: [{
                        text: "Answer in the same language as the user, preferably Sinhala. Help estimate Sri Lankan used-market prices and trade profit or loss. Use Google Search for current listings when useful. Clearly distinguish asking prices from verified sale prices, cite uncertainty, and never invent listings or prices. For profit calculations, show the user's purchase and repair costs separately."
                    }]
                },
                contents: [{ role: "user", parts: [{ text: message }] }],
                tools: [{ google_search: {} }]
            })
        });
    } catch {
        return response(502, { error: "Could not reach the AI service. Please try again." });
    }

    if (!geminiResponse.ok) {
        const statusCode = geminiResponse.status === 429 ? 429 : 502;
        return response(statusCode, {
            error: "The AI service could not complete this request. Please try again later."
        });
    }

    let result;
    try {
        result = await geminiResponse.json();
    } catch {
        return response(502, { error: "The AI service returned an unreadable response." });
    }

    const candidate = result.candidates?.[0];
    const answer = candidate?.content?.parts
        ?.map(part => part.text)
        .filter(text => typeof text === "string")
        .join("\n")
        .trim();

    if (!answer) {
        return response(502, { error: "The AI service did not return an answer. Please try again." });
    }

    const sources = (candidate.groundingMetadata?.groundingChunks || [])
        .map(chunk => chunk.web)
        .filter(source => typeof source?.uri === "string" && typeof source?.title === "string")
        .map(source => ({ title: source.title, uri: source.uri }));

    return response(200, { answer, sources });
}
