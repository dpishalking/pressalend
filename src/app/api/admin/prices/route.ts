import { priceEntrySchema } from "@/lib/validation/schemas";
import { prisma } from "@/lib/db/prisma";
import { requireAdmin } from "@/server/http/route-helpers";

export async function GET() {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;
  const entries = await prisma.curatedEntry.findMany({ where: { category: "price" }, orderBy: { createdAt: "desc" }, take: 100 });
  return Response.json({ entries });
}

export async function POST(request: Request) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;
  const parsed = priceEntrySchema.safeParse(await request.json());
  if (!parsed.success) return Response.json({ error: "Некорректные данные." }, { status: 400 });
  const entry = await prisma.curatedEntry.create({ data: {
    category: "price", countryCode: parsed.data.countryCode, yearFrom: parsed.data.year, yearTo: parsed.data.year, title: parsed.data.title,
    value: parsed.data.price, currency: parsed.data.currency, explanation: parsed.data.unit, sourceName: parsed.data.sourceName,
    sourceUrl: parsed.data.sourceUrl, isApproved: parsed.data.isApproved,
  } });
  return Response.json(entry, { status: 201 });
}
