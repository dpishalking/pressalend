import { adminLoginSchema } from "@/lib/validation/schemas";
import { createSession, verifyAdminPassword } from "@/lib/auth/admin";
import { limited, parseJson } from "@/server/http/route-helpers";

export async function POST(request: Request) {
  const rateLimited = limited(request, "admin-login", 5, 15 * 60_000);
  if (rateLimited) return rateLimited;
  const parsed = await parseJson(request, adminLoginSchema);
  if ("response" in parsed) return parsed.response;
  if (!(await verifyAdminPassword(parsed.data.password, parsed.data.email))) return Response.json({ error: "Неверный логин или пароль." }, { status: 401 });
  if (!(await createSession())) return Response.json({ error: "Сервис авторизации не настроен." }, { status: 503 });
  return Response.json({ ok: true });
}
