import { describe, expect, it } from "vitest";
import { buildNarrativeChapters, isPublishableFact } from "@/lib/story/narrative";
import type { SourceFact } from "@/types/source-fact";

const baseFact = (overrides: Partial<SourceFact> & Pick<SourceFact, "id" | "category" | "title">): SourceFact => ({
  summary: "Подтверждённый материал достаточной длины для выпуска.",
  exactness: "exact_day",
  sourceName: "Wikipedia",
  sourceUrl: "https://example.com/source",
  confidence: "high",
  ...overrides,
});

describe("narrative chapters", () => {
  it("requires sourceUrl for publishable facts", () => {
    expect(
      isPublishableFact(
        baseFact({ id: "1", category: "history", title: "Event", sourceUrl: undefined }),
      ),
    ).toBe(false);
  });

  it("builds chapter structure and marks empty sections honestly", () => {
    const chapters = buildNarrativeChapters(
      [
        baseFact({ id: "h1", category: "history", title: "Event of the day" }),
        baseFact({
          id: "m1",
          category: "movie",
          title: "Film of the year",
          exactness: "same_year",
        }),
      ],
      {
        recipientName: "Анна",
        city: "Москва",
        countryName: "Россия",
        birthDate: "1990-05-03",
        headline: "Первый выпуск Анны",
        subtitle: "Мир того дня",
      },
    );

    expect(chapters.map((chapter) => chapter.id)).toEqual([
      "cover",
      "exactDay",
      "localWorld",
      "culture",
      "prices",
      "sameBirthdayPeople",
      "personalBridge",
      "giftContinuation",
    ]);
    expect(chapters.find((chapter) => chapter.id === "exactDay")?.coverage).toBe("partial");
    expect(chapters.find((chapter) => chapter.id === "culture")?.availableExactnessLevels).toContain(
      "same_year",
    );
    expect(chapters.find((chapter) => chapter.id === "prices")?.missingReason).toBeTruthy();
    expect(chapters.find((chapter) => chapter.id === "localWorld")?.coverage).toBe("empty");
  });
});
