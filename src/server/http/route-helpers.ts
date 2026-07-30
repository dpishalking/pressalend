import { ZodError, type ZodType } from "zod";
import { verifySession } from "@/lib/auth/admin";
import { rateLimit } from "@/lib/auth/rate-limit";
import type { StoryAccessInput } from "@/server/services/story-generator";

export async function parseJson<T>(request: Request, schema: ZodType<T>): Promise<{ data: T } | { response: Response }> {
  try {
    return { data: schema.parse(await request.json()) };
  } catch (error) {
    return { response: Response.json({ error: error instanceof ZodError ? "Некорректные данные." : "Некорректный JSON." }, { status: 400 }) };
  }
}

export function getStoryAccessFromRequest(request: Request, bodyAccess?: { access?: string; accessToken?: string; share?: string }): StoryAccessInput {
  const url = new URL(request.url);
  return {
    accessToken:
      bodyAccess?.accessToken ??
      bodyAccess?.access ??
      request.headers.get("x-story-access") ??
      url.searchParams.get("access"),
    shareToken: bodyAccess?.share ?? request.headers.get("x-story-share") ?? url.searchParams.get("share"),
  };
}

export function limited(request: Request, namespace: string, limit: number, windowMs = 60_000): Response | null {
  if (process.env.E2E_DISABLE_RATE_LIMIT === "1") return null;
  const key = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const result = rateLimit(`${namespace}:${key}`, { limit, windowMs });
  return result.allowed ? null : Response.json({ error: "Слишком много запросов. Попробуйте позже." }, { status: 429 });
}

export async function requireAdmin(): Promise<Response | null> {
  return (await verifySession()) ? null : Response.json({ error: "Требуется авторизация." }, { status: 401 });
}

export function csvResponse(rows: Array<Record<string, unknown>>): Response {
  const fields = ["id", "createdAt", "contactName", "email", "phone", "messenger", "score", "temperature", "status", "urgency", "giftInterest", "deliveryCountry", "deliveryCity"];
  const escape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  return new Response([fields.join(","), ...rows.map((row) => fields.map((field) => escape(row[field])).join(","))].join("\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="leads.csv"' },
  });
}
