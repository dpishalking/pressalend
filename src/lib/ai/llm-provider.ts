import { EDITOR_SYSTEM_PROMPT } from "@/lib/ai/system-prompt";

const DEFAULT_TIMEOUT_MS = 12_000;

type ChatCompletionResponse = {
  choices?: Array<{ message?: { content?: string | null } }>;
};

function extractNumbers(text: string): string[] {
  return text.match(/\d+(?:[.,]\d+)?/g) ?? [];
}

export function validateAiText(text: string, allowedNumbers: string[]): boolean {
  const allowed = new Set(allowedNumbers.flatMap((value) => [value, value.replace(",", ".")]));
  return extractNumbers(text).every((number) => allowed.has(number) || allowed.has(number.replace(",", ".")));
}

export async function generateWithFallback(
  prompt: string,
  fallback: string,
  allowedNumbers: string[] = [],
): Promise<string> {
  const baseUrl = process.env.LLM_BASE_URL?.replace(/\/$/, "");
  const apiKey = process.env.LLM_API_KEY;
  const model = process.env.LLM_MODEL;
  if (!baseUrl || !apiKey || !model) return fallback;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);
  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        messages: [
          { role: "system", content: EDITOR_SYSTEM_PROMPT },
          { role: "user", content: prompt },
        ],
      }),
      signal: controller.signal,
      cache: "no-store",
    });
    if (!response.ok) return fallback;
    const data = (await response.json()) as ChatCompletionResponse;
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text || (allowedNumbers.length > 0 && !validateAiText(text, allowedNumbers))) return fallback;
    return text;
  } catch {
    return fallback;
  } finally {
    clearTimeout(timeout);
  }
}
