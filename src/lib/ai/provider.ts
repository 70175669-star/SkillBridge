import { z } from "zod";

export type AiProviderName = "xai-grok" | "gemini" | "none";

export interface AiStructuredResponse<T> {
  ok: boolean;
  provider: AiProviderName;
  data?: T;
  error?: string;
}

const TRANSIENT_STATUS_CODES = new Set([408, 500, 502, 503, 504]);
const QUOTA_STATUS_CODES = new Set([402, 429]);

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function stripMarkdownFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced?.[1]) return fenced[1].trim();
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

async function callXaiGrok(
  systemPrompt: string,
  userPrompt: string,
  apiKey: string
): Promise<{ status: number; content?: string; error?: string }> {
  const model = process.env.XAI_MODEL?.trim() || "grok-3-mini";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);

  try {
    const res = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return {
        status: res.status,
        error: `xAI HTTP ${res.status}: ${errText.slice(0, 180)}`,
      };
    }

    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = json.choices?.[0]?.message?.content;
    if (!content) {
      return { status: 502, error: "xAI returned empty completion content." };
    }
    return { status: 200, content };
  } catch (err) {
    return {
      status: 503,
      error: err instanceof Error ? err.message : "xAI network failure",
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function callGeminiEndpoint(
  url: string,
  headers: Record<string, string>,
  systemPrompt: string,
  userPrompt: string
): Promise<{ status: number; content?: string; error?: string }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: "application/json",
        },
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return {
        status: res.status,
        error: `Gemini HTTP ${res.status}: ${errText.slice(0, 180)}`,
      };
    }

    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const content = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!content) {
      return { status: 502, error: "Gemini returned empty completion content." };
    }
    return { status: 200, content };
  } catch (err) {
    return {
      status: 503,
      error: err instanceof Error ? err.message : "Gemini network failure",
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function callGemini(
  systemPrompt: string,
  userPrompt: string,
  apiKey: string
): Promise<{ status: number; content?: string; error?: string }> {
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const aiStudioUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const primaryRes = await callGeminiEndpoint(
    aiStudioUrl,
    {},
    systemPrompt,
    userPrompt
  );
  if (primaryRes.status === 200) return primaryRes;

  // Support Google Vertex Express Mode keys (AQ.*) if enabled in Google Cloud
  if (apiKey.startsWith("AQ.") && (primaryRes.status === 401 || primaryRes.status === 403 || primaryRes.status === 404)) {
    const vertexExpressUrl = `https://aiplatform.googleapis.com/v1/publishers/google/models/${encodeURIComponent(
      model
    )}:generateContent`;
    const vertexRes = await callGeminiEndpoint(
      vertexExpressUrl,
      { "x-goog-api-key": apiKey },
      systemPrompt,
      userPrompt
    );
    if (vertexRes.status === 200) return vertexRes;
    return {
      status: vertexRes.status,
      error: `${primaryRes.error} | ${vertexRes.error}`,
    };
  }

  return primaryRes;
}

async function runWithTransientRetry(
  fn: () => Promise<{ status: number; content?: string; error?: string }>
) {
  let attempt = 0;
  while (attempt < 2) {
    const result = await fn();
    if (result.status === 200 && result.content) {
      return result;
    }
    if (QUOTA_STATUS_CODES.has(result.status) || !TRANSIENT_STATUS_CODES.has(result.status)) {
      return result;
    }
    attempt += 1;
    await sleep(400 * attempt);
  }
  return fn();
}

/**
 * Executes a structured JSON AI task on the server:
 * 1. Tries xAI Grok (XAI_API_KEY) with bounded retry on transient failures.
 * 2. Falls back to separately configured Gemini provider (GEMINI_API_KEY or GEMINI_API_KEY_2)
 *    when Grok is unconfigured, unavailable, or quota-exhausted.
 * 3. Validates JSON output strictly with Zod before returning.
 */
export async function executeStructuredAiTask<T>(
  systemPrompt: string,
  userPrompt: string,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>
): Promise<AiStructuredResponse<T>> {
  const xaiKey = process.env.XAI_API_KEY?.trim() || process.env.GROK_API_KEY?.trim();
  const geminiKey =
    process.env.GEMINI_API_KEY?.trim() || process.env.GEMINI_API_KEY_2?.trim();

  const errors: string[] = [];

  if (xaiKey) {
    const grokRes = await runWithTransientRetry(() =>
      callXaiGrok(systemPrompt, userPrompt, xaiKey)
    );
    if (grokRes.status === 200 && grokRes.content) {
      try {
        const parsedJson = JSON.parse(stripMarkdownFences(grokRes.content));
        const validated = schema.safeParse(parsedJson);
        if (validated.success) {
          return { ok: true, provider: "xai-grok", data: validated.data };
        }
        errors.push(`xAI schema mismatch: ${validated.error.issues[0]?.message}`);
      } catch {
        errors.push("xAI returned invalid JSON.");
      }
    } else if (grokRes.error) {
      errors.push(grokRes.error);
    }
  } else {
    errors.push("XAI_API_KEY is not configured.");
  }

  if (geminiKey) {
    const geminiRes = await runWithTransientRetry(() =>
      callGemini(systemPrompt, userPrompt, geminiKey)
    );
    if (geminiRes.status === 200 && geminiRes.content) {
      try {
        const parsedJson = JSON.parse(stripMarkdownFences(geminiRes.content));
        const validated = schema.safeParse(parsedJson);
        if (validated.success) {
          return { ok: true, provider: "gemini", data: validated.data };
        }
        errors.push(`Gemini schema mismatch: ${validated.error.issues[0]?.message}`);
      } catch {
        errors.push("Gemini returned invalid JSON.");
      }
    } else if (geminiRes.error) {
      errors.push(geminiRes.error);
    }
  } else {
    errors.push("GEMINI_API_KEY is not configured.");
  }

  return {
    ok: false,
    provider: "none",
    error: errors.join(" | "),
  };
}
