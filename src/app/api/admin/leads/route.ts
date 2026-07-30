import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAdmin } from "@/server/http/route-helpers";

const filtersSchema = z.object({
  status: z.string().max(50).optional(),
  temperature: z.string().max(50).optional(),
  minScore: z.coerce.number().int().min(0).max(100).optional(),
  take: z.coerce.number().int().min(1).max(100).default(50),
});

export async function GET(request: Request) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;
  const values = filtersSchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!values.success) return Response.json({ error: "Некорректные фильтры." }, { status: 400 });
  const { status, temperature, minScore, take } = values.data;
  const leads = await prisma.lead.findMany({
    where: { ...(status ? { status } : {}), ...(temperature ? { temperature } : {}), ...(minScore !== undefined ? { score: { gte: minScore } } : {}) },
    include: { recipients: true, stories: { select: { id: true, slug: true, status: true } } },
    orderBy: { createdAt: "desc" }, take,
  });
  return Response.json({ leads });
}
