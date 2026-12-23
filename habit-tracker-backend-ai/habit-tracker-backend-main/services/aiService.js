/**
 * Thin wrapper around the AI provider. Supports Google Gemini and Anthropic Claude.
 * Uses Node's built-in fetch, so no extra dependency is needed (Node 18+).
 *
 * Which provider runs:
 *   AI_PROVIDER=gemini | anthropic   (explicit choice)
 *   otherwise: Gemini if GEMINI_API_KEY is set, else Anthropic if ANTHROPIC_API_KEY is set.
 *
 * The API key never leaves the server: React calls /api/ai/*, Express calls the model.
 */

const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";
const DEFAULT_ANTHROPIC_MODEL = "claude-sonnet-5-5";
const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
// Models change often. If you get a "model not found" error, pick a current free model
// in Google AI Studio and set GEMINI_MODEL in .env.
const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";

export class AIUnavailableError extends Error {
  constructor(message, status = 503) {
    super(message);
    this.name = "AIUnavailableError";
    this.status = status;
  }
}

export const getProvider = () => {
  const explicit = (process.env.AI_PROVIDER || "").toLowerCase();
  if (explicit === "gemini" || explicit === "anthropic") return explicit;
  if (process.env.GEMINI_API_KEY) return "gemini";
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  return null;
};

export const isAIConfigured = () => {
  const p = getProvider();
  return (p === "gemini" && Boolean(process.env.GEMINI_API_KEY)) ||
    (p === "anthropic" && Boolean(process.env.ANTHROPIC_API_KEY));
};

/* ---------------- provider calls ---------------- */

async function callAnthropic({ system, messages, maxTokens }) {
  const res = await fetch(ANTHROPIC_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || DEFAULT_ANTHROPIC_MODEL,
      max_tokens: maxTokens,
      system,
      messages,
    }),
    signal: AbortSignal.timeout(30000),
  });
  return { res, extract: (data) => (data.content || []).filter((b) => b.type === "text").map((b) => b.text).join("") };
}

// Gemini wants role "model" instead of "assistant", and alternating turns
function toGeminiContents(messages) {
  const contents = [];
  for (const m of messages) {
    const role = m.role === "assistant" ? "model" : "user";
    const last = contents[contents.length - 1];
    if (last && last.role === role) last.parts.push({ text: m.content });
    else contents.push({ role, parts: [{ text: m.content }] });
  }
  return contents;
}

async function callGemini({ system, messages, maxTokens }) {
  const model = process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
  const res = await fetch(`${GEMINI_BASE}/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-goog-api-key": process.env.GEMINI_API_KEY,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: toGeminiContents(messages),
      // some Gemini models "think" first and that counts toward the limit, so leave headroom
      generationConfig: { maxOutputTokens: Math.max(maxTokens * 3, 1500) },
    }),
    signal: AbortSignal.timeout(45000),
  });
  return {
    res,
    model,
    extract: (data) => {
      const candidate = data.candidates?.[0];
      if (!candidate) {
        const reason = data.promptFeedback?.blockReason;
        throw new AIUnavailableError(
          reason ? "The AI declined to answer that. Try rephrasing." : "The AI returned an empty reply. Please try again.",
          502
        );
      }
      return (candidate.content?.parts || []).filter((p) => p.text && !p.thought).map((p) => p.text).join("");
    },
  };
}

/* ---------------- public API ---------------- */

export async function askClaude({ system, messages, maxTokens = 600 }) {
  if (!isAIConfigured()) {
    throw new AIUnavailableError(
      "AI features are not configured yet. Add GEMINI_API_KEY (or ANTHROPIC_API_KEY) to the backend .env file and restart the server."
    );
  }

  const provider = getProvider();
  let result;
  try {
    result = provider === "gemini"
      ? await callGemini({ system, messages, maxTokens })
      : await callAnthropic({ system, messages, maxTokens });
  } catch (err) {
    console.error(`${provider} request failed:`, err.message);
    throw new AIUnavailableError("Could not reach the AI service. Please try again.");
  }

  const { res, extract, model } = result;

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    console.error(`${provider} API error ${res.status}:`, body.slice(0, 500));
    if (res.status === 401 || res.status === 403 || (res.status === 400 && /API key/i.test(body))) {
      throw new AIUnavailableError("The AI API key was rejected. Check the key in your backend .env file.");
    }
    if (res.status === 404 && provider === "gemini") {
      throw new AIUnavailableError(`Gemini model "${model}" was not found. Set GEMINI_MODEL in .env to a model listed in Google AI Studio.`);
    }
    if (res.status === 429) {
      throw new AIUnavailableError("The AI service is busy or the free limit was reached. Try again in a minute.", 429);
    }
    throw new AIUnavailableError("The AI service returned an error. Please try again.");
  }

  const data = await res.json();
  return extract(data).trim();
}

/** Pull a JSON object out of a model reply, tolerating code fences or stray text. */
export function parseJsonReply(text) {
  if (!text) throw new Error("Empty AI reply");
  const cleaned = text.replace(/```json|```/gi, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("AI reply contained no JSON");
  return JSON.parse(cleaned.slice(start, end + 1));
}

export async function askClaudeJson(opts) {
  const text = await askClaude(opts);
  try {
    return parseJsonReply(text);
  } catch (err) {
    console.error("Could not parse AI JSON:", err.message, text.slice(0, 300));
    throw new AIUnavailableError("The AI reply was not in the expected format. Please try again.", 502);
  }
}
