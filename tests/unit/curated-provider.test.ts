import { describe, expect, it, vi } from "vitest";
import { getCuratedEntries } from "@/lib/providers/curated-provider";

describe("getCuratedEntries", () => {
  it("normalizes curated database entries without a real database", async () => {
    const findMany = vi.fn().mockResolvedValue([{
      id: 42,
      title: "Премьера фильма",
      explanation: "Фильм вышел в этом году.",
      sourceName: "Редакция",
      sourceUrl: "https://example.com/source",
      countryCode: "RU",
    }]);

    const facts = await getCuratedEntries("movie", {
      year: 1990,
      countryCode: "RU",
      take: 1,
      client: { curatedEntry: { findMany } },
    });

    expect(findMany).toHaveBeenCalledWith({
      where: {
        category: "movie",
        isTestData: false,
        countryCode: "RU",
        yearFrom: { lte: 1990 },
        yearTo: { gte: 1990 },
      },
      orderBy: { createdAt: "desc" },
      take: 1,
    });
    expect(facts).toEqual([{
      id: "42",
      category: "movie",
      title: "Премьера фильма",
      summary: "Фильм вышел в этом году.",
      exactness: "same_year",
      sourceName: "Редакция",
      sourceUrl: "https://example.com/source",
      countryCode: "RU",
      confidence: "editorial",
    }]);
  });

  it("returns an empty list when the provider fails", async () => {
    const facts = await getCuratedEntries("history", {
      client: { curatedEntry: { findMany: vi.fn().mockRejectedValue(new Error("database unavailable")) } },
    });

    expect(facts).toEqual([]);
  });
});
