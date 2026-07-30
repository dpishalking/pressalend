export type FetchWithRetryOptions = RequestInit & {
  timeoutMs?: number;
  retries?: 0 | 1 | 2;
  userAgent?: string;
};

export async function fetchWithRetry(
  url: string,
  { timeoutMs = 8_000, retries = 2, headers, userAgent, ...init }: FetchWithRetryOptions = {},
): Promise<Response> {
  const contact = process.env.PROVIDER_CONTACT_EMAIL ?? "support@retropressa.ru";
  const requestHeaders = new Headers(headers);
  requestHeaders.set("User-Agent", userAgent ?? `RetroPressaBirthday/1.0 (contact: ${contact})`);
  requestHeaders.set("Accept", requestHeaders.get("Accept") ?? "application/json");

  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, { ...init, headers: requestHeaders, signal: controller.signal });
      if (response.ok || attempt === retries || response.status < 500) return response;
      lastError = new Error(`Provider responded with ${response.status}`);
    } catch (error) {
      lastError = error;
    } finally {
      clearTimeout(timeout);
    }
    await new Promise((resolve) => setTimeout(resolve, 250 * 2 ** attempt));
  }
  throw lastError instanceof Error ? lastError : new Error("Provider request failed");
}
