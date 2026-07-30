import { prisma } from "@/lib/db/prisma";
import { requireAdmin } from "@/server/http/route-helpers";

export async function GET() {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;
  const jobs = await prisma.webhookJob.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return Response.json({ jobs });
}
