import type { SourceFact } from "@/types/source-fact";
import { fetchWithRetry } from "@/lib/providers/http";
import { getCached, setCached } from "@/lib/providers/cache";

type OnThisDayItem = {
  text?: string;
  year?: number;
  pages?: Array<{
    titles?: { normalized?: string; display?: string };
    content_urls?: { desktop?: { page?: string } };
    thumbnail?: { source?: string };
    description?: string;
  }>;
};

function monthDay(date: string): { month: string; day: string } {
  return { month: date.slice(5, 7), day: date.slice(8, 10) };
}

function isYearPage(title: string): boolean {
  return /^\d{4}(\s*год)?$/i.test(title.trim());
}

function titleFromText(text: string): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  const first = cleaned.split(/(?<=[.!?])\s+/)[0] || cleaned;
  return first.length > 100 ? `${first.slice(0, 97).trim()}…` : first;
}

function itemTitle(item: OnThisDayItem, category: SourceFact["category"]): string {
  const pageTitle = (item.pages?.[0]?.titles?.normalized ?? item.pages?.[0]?.titles?.display ?? "").trim();
  if (pageTitle && !isYearPage(pageTitle)) {
    // For people, Wikipedia text usually starts with the name.
    if (category === "person") {
      const fromText = item.text?.split(",")[0]?.trim();
      if (fromText && fromText.length > 2 && fromText.length < 80) return fromText;
    }
    return pageTitle;
  }
  return titleFromText(item.text ?? "Событие дня");
}

function toFacts(
  items: OnThisDayItem[],
  category: SourceFact["category"],
  date: string,
  birthYear: number,
): SourceFact[] {
  const { month, day } = monthDay(date);
  return items
    .filter((item) => item.text && item.text.trim().length > 25 && typeof item.year === "number")
    .map((item, index) => {
      const year = item.year as number;
      const page = item.pages?.find((entry) => {
        const title = entry.titles?.normalized ?? entry.titles?.display ?? "";
        return title && !isYearPage(title);
      }) ?? item.pages?.[0];
      const title = itemTitle({ ...item, pages: page ? [page] : item.pages }, category);
      return {
        id: `wikipedia-${category}-${year}-${month}-${day}-${index}`,
        category,
        title: category === "history" ? `${year}: ${title}` : title,
        summary: item.text!.trim().slice(0, 300),
        exactness: "exact_day" as const,
        sourceName: "Wikipedia",
        sourceUrl: page?.content_urls?.desktop?.page,
        eventDate: `${String(year).padStart(4, "0")}-${month}-${day}`,
        imageUrl: page?.thumbnail?.source,
        confidence: "high" as const,
      } satisfies SourceFact;
    })
    .filter((fact) => !isYearPage(fact.title.replace(/^\d{4}:\s*/, "")))
    .sort((a, b) => {
      const yearA = Number(a.eventDate?.slice(0, 4) ?? 0);
      const yearB = Number(b.eventDate?.slice(0, 4) ?? 0);
      return Math.abs(yearA - birthYear) - Math.abs(yearB - birthYear);
    });
}

async function fetchOnThisDay(
  type: "events" | "births" | "selected",
  date: string,
  lang: "ru" | "en",
): Promise<OnThisDayItem[]> {
  const { month, day } = monthDay(date);
  const cacheKey = `${lang}:${type}:${month}-${day}`;
  const cached = await getCached<OnThisDayItem[]>("wikipedia-onthisday", cacheKey);
  if (cached) return cached;

  const url = `https://api.wikimedia.org/feed/v1/wikipedia/${lang}/onthisday/${type}/${month}/${day}`;
  const response = await fetchWithRetry(url, { timeoutMs: 12_000, retries: 1 });
  if (!response.ok) return [];
  const data = (await response.json()) as Record<string, OnThisDayItem[]>;
  const items = data[type] ?? data.events ?? data.births ?? data.selected ?? [];
  await setCached("wikipedia-onthisday", cacheKey, items, 30);
  return items;
}

export async function getWikipediaEventsOnDate(date: string): Promise<SourceFact[]> {
  const birthYear = Number(date.slice(0, 4));
  try {
    const [selectedRu, eventsRu] = await Promise.all([
      fetchOnThisDay("selected", date, "ru"),
      fetchOnThisDay("events", date, "ru"),
    ]);
    let facts = toFacts([...selectedRu, ...eventsRu], "history", date, birthYear);
    if (facts.length < 3) {
      const [selectedEn, eventsEn] = await Promise.all([
        fetchOnThisDay("selected", date, "en"),
        fetchOnThisDay("events", date, "en"),
      ]);
      facts = toFacts([...selectedRu, ...eventsRu, ...selectedEn, ...eventsEn], "history", date, birthYear);
    }

    const near = facts.filter((fact) => {
      const year = Number(fact.eventDate?.slice(0, 4) ?? 0);
      return Math.abs(year - birthYear) <= 25;
    });
    const rest = facts.filter((fact) => !near.includes(fact));
    return [...near, ...rest].slice(0, 6);
  } catch {
    return [];
  }
}

export async function getWikipediaPeopleBornOnDate(date: string): Promise<SourceFact[]> {
  const birthYear = Number(date.slice(0, 4));
  try {
    let items = await fetchOnThisDay("births", date, "ru");
    if (items.length < 3) {
      const en = await fetchOnThisDay("births", date, "en");
      items = [...items, ...en];
    }
    return toFacts(items, "person", date, birthYear)
      .filter((fact) => {
        const year = Number(fact.eventDate?.slice(0, 4) ?? 0);
        return year >= birthYear - 80 && year <= birthYear + 40;
      })
      .slice(0, 4);
  } catch {
    return [];
  }
}
