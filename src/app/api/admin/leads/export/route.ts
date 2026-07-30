import { prisma } from "@/lib/db/prisma";
import { csvResponse, requireAdmin } from "@/server/http/route-helpers";

export async function GET() {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;
  const leads = await prisma.lead.findMany({ orderBy: { createdAt: "desc" } });
  return csvResponse(leads);
}
