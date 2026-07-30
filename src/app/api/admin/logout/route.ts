import { destroySession } from "@/lib/auth/admin";
import { requireAdmin } from "@/server/http/route-helpers";

export async function POST() {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;
  await destroySession();
  return Response.json({ ok: true });
}
