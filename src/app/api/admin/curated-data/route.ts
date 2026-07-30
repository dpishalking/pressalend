import { curatedEntrySchema } from "@/lib/validation/schemas";
import { prisma } from "@/lib/db/prisma";
import { requireAdmin } from "@/server/http/route-helpers";

export async function GET(request: Request) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;
  const category = new URL(request.url).searchParams.get("category");
  const entries = await prisma.curatedEntry.findMany({ where: category ? { category } : undefined, orderBy: { createdAt: "desc" }, take: 100 });
  return Response.json({ entries });
}

export async function POST(request: Request) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;
  const parsed = curatedEntrySchema.safeParse(await request.json());
  if (!parsed.success) return Response.json({ error: "Некорректные данные." }, { status: 400 });
  const year = parsed.data.eventDate ? Number(parsed.data.eventDate.slice(0, 4)) : new Date().getUTCFullYear();
  const entry = await prisma.curatedEntry.create({ data: {
    category: parsed.data.category, countryCode: parsed.data.countryCode, yearFrom: year, yearTo: year, title: parsed.data.title,
    description: parsed.data.summary, sourceName: parsed.data.sourceName, sourceUrl: parsed.data.sourceUrl,
    confidence: parsed.data.exactness === "exact_day" ? "high" : "editorial", isApproved: parsed.data.isApproved,
  } });
  return Response.json(entry, { status: 201 });
}
