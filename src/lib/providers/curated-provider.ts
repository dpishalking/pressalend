import type { SourceFact } from "@/types/source-fact";
import { prisma } from "@/lib/db/prisma";

type CuratedClient = {
  curatedEntry: {
    findMany(args: { where: Record<string, unknown>; orderBy?: Record<string, "asc" | "desc">; take?: number }): Promise<Array<Record<string, unknown>>>;
  };
};

export async function getCuratedEntries(
  category: SourceFact["category"],
  options: { year?: number; countryCode?: string; take?: number; client?: typeof prisma | CuratedClient } = {},
): Promise<SourceFact[]> {
  const where: Record<string, unknown> = { category, isTestData: false };
  if (process.env.NODE_ENV === "production") where.isApproved = true;
  if (options.countryCode) where.countryCode = options.countryCode;
  if (options.year) {
    where.yearFrom = { lte: options.year };
    where.yearTo = { gte: options.year };
  }

  try {
    const client = (options.client ?? prisma) as unknown as CuratedClient;
    const entries = await client.curatedEntry.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: options.take ?? 5,
    });
    return entries.map((entry, index) => ({
      id: String(entry.id ?? `curated-${category}-${index}`),
      category,
      title: String(entry.title ?? ""),
      summary: String(entry.description ?? entry.explanation ?? ""),
      exactness: "same_year",
      sourceName: String(entry.sourceName ?? "Редакционная подборка"),
      sourceUrl: typeof entry.sourceUrl === "string" ? entry.sourceUrl : undefined,
      countryCode: typeof entry.countryCode === "string" ? entry.countryCode : undefined,
      confidence: "editorial",
    }));
  } catch {
    return [];
  }
}
