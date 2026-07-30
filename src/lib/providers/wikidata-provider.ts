import type { SourceFact, SourceFactCategory } from "@/types/source-fact";
import { fetchWithRetry } from "@/lib/providers/http";

const endpoint = "https://query.wikidata.org/sparql";

type Binding = Record<string, { value: string } | undefined>;

const BAD_TITLES = /^(событие|event|occurrence|человек|person|album|music)$/i;

function isUsefulFact(fact: SourceFact): boolean {
  if (!fact.title || fact.title.trim().length < 3) return false;
  if (BAD_TITLES.test(fact.title.trim())) return false;
  if (!fact.summary || fact.summary.trim().length < 25) return false;
  if (/многозначн/i.test(fact.summary)) return false;
  if (/^Q\d+$/i.test(fact.title)) return false;
  return true;
}

async function queryFacts(
  query: string,
  category: SourceFactCategory,
  exactness: SourceFact["exactness"],
): Promise<SourceFact[]> {
  try {
    const url = `${endpoint}?${new URLSearchParams({ query, format: "json" })}`;
    const response = await fetchWithRetry(url, { timeoutMs: 8_000, retries: 1 });
    if (!response.ok) return [];
    const data = (await response.json()) as { results?: { bindings?: Binding[] } };
    return (data.results?.bindings ?? [])
      .map((row, index) => ({
        id: `wikidata-${category}-${row.item?.value ?? index}`,
        category,
        title: row.label?.value ?? "",
        summary: row.description?.value ?? "",
        exactness,
        sourceName: "Wikidata",
        sourceUrl: row.item?.value,
        eventDate: row.date?.value?.slice(0, 10),
        confidence: "medium" as const,
      }))
      .filter(isUsefulFact)
      .slice(0, 5);
  } catch {
    return [];
  }
}

export function getEventsOnDate(date: string): Promise<SourceFact[]> {
  const year = Number(date.slice(0, 4));
  const month = Number(date.slice(5, 7));
  const day = Number(date.slice(8, 10));
  // Narrow window around the birth year to avoid abstract entities and ancient noise.
  return queryFacts(
    `SELECT ?item ?label ?description ?date WHERE {
      ?item wdt:P31/wdt:P279* wd:Q13418847; wdt:P585 ?date.
      FILTER(YEAR(?date) >= ${year - 2} && YEAR(?date) <= ${year + 1})
      FILTER(MONTH(?date) = ${month} && DAY(?date) = ${day})
      ?item rdfs:label ?label. FILTER(LANG(?label) = "ru" || LANG(?label) = "en")
      OPTIONAL { ?item schema:description ?description. FILTER(LANG(?description) = "ru" || LANG(?description) = "en") }
    } LIMIT 8`,
    "history",
    "exact_day",
  );
}

export function getPeopleBornOnDate(date: string): Promise<SourceFact[]> {
  const year = Number(date.slice(0, 4));
  const month = Number(date.slice(5, 7));
  const day = Number(date.slice(8, 10));
  return queryFacts(
    `SELECT ?item ?label ?description ?date WHERE {
      ?item wdt:P31 wd:Q5; wdt:P569 ?date.
      FILTER(MONTH(?date) = ${month} && DAY(?date) = ${day})
      FILTER(YEAR(?date) >= ${year - 60} && YEAR(?date) <= ${year + 20})
      ?item wikibase:sitelinks ?sitelinks. FILTER(?sitelinks >= 10)
      SERVICE wikibase:label { bd:serviceParam wikibase:language "ru,en". }
    } ORDER BY DESC(?sitelinks) LIMIT 6`,
    "person",
    "exact_day",
  );
}

export function getSportsByYear(year: number): Promise<SourceFact[]> {
  return queryFacts(
    `SELECT ?item ?label ?description ?date WHERE {
      VALUES ?type { wd:Q27020041 wd:Q18608583 wd:Q500834 }
      ?item wdt:P31 ?type; wdt:P585 ?date.
      FILTER(YEAR(?date) = ${year})
      SERVICE wikibase:label { bd:serviceParam wikibase:language "ru,en". }
    } LIMIT 5`,
    "sport",
    "same_year",
  );
}

export function getMusicReleasesByYear(year: number): Promise<SourceFact[]> {
  return queryFacts(
    `SELECT ?item ?label ?description ?date WHERE {
      ?item wdt:P31/wdt:P279* wd:Q482994; wdt:P577 ?date.
      FILTER(YEAR(?date) = ${year})
      ?item wikibase:sitelinks ?sitelinks. FILTER(?sitelinks >= 5)
      SERVICE wikibase:label { bd:serviceParam wikibase:language "ru,en". }
    } ORDER BY DESC(?sitelinks) LIMIT 5`,
    "music",
    "same_year",
  );
}
