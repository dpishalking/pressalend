import type {
  NarrativeChapter,
  NarrativeChapterId,
  SourceFact,
  SourceFactExactness,
} from "@/types/source-fact";

export type NarrativeContext = {
  recipientName: string;
  city: string;
  countryName: string;
  birthDate: string;
  headline: string;
  subtitle: string;
};

const EXACTNESS_ORDER: SourceFactExactness[] = ["exact_day", "same_month", "same_year", "era"];

function levelsOf(facts: SourceFact[]): SourceFactExactness[] {
  const present = new Set(facts.map((fact) => fact.exactness));
  return EXACTNESS_ORDER.filter((level) => present.has(level));
}

/** Historical materials shown in chapters must carry provenance. */
export function isPublishableFact(fact: SourceFact): boolean {
  return Boolean(fact.sourceName && fact.sourceUrl && fact.exactness && fact.confidence);
}

function pick(facts: SourceFact[], categories: SourceFact["category"][]): SourceFact[] {
  return facts.filter((fact) => categories.includes(fact.category) && isPublishableFact(fact));
}

function chapter(
  id: NarrativeChapterId,
  title: string,
  subtitle: string,
  cards: SourceFact[],
  emptyReason: string,
): NarrativeChapter {
  const coverage = cards.length >= 2 ? "full" : cards.length === 1 ? "partial" : "empty";
  return {
    id,
    title,
    subtitle,
    cards,
    coverage,
    missingReason: coverage === "empty" ? emptyReason : undefined,
    availableExactnessLevels: levelsOf(cards),
  };
}

export function buildNarrativeChapters(
  facts: SourceFact[],
  context: NarrativeContext,
): NarrativeChapter[] {
  const coverCards = [
    ...pick(facts, ["history"]).slice(0, 1),
    ...pick(facts, ["weather"]).slice(0, 1),
    ...pick(facts, ["movie", "music"]).slice(0, 1),
    ...pick(facts, ["price"]).slice(0, 1),
  ];

  return [
    {
      id: "cover",
      title: context.headline,
      subtitle: context.subtitle || `Первый выпуск жизни ${context.recipientName}`,
      cards: coverCards,
      coverage: coverCards.length ? "partial" : "empty",
      missingReason: coverCards.length
        ? undefined
        : "Пока недостаточно подтверждённых материалов для первой полосы.",
      availableExactnessLevels: levelsOf(coverCards),
    },
    chapter(
      "exactDay",
      "Мир проснулся таким",
      "События, подтверждённые для этой даты.",
      pick(facts, ["history"]),
      "Для этого дня пока нет событий с проверяемым источником.",
    ),
    chapter(
      "localWorld",
      "Таким был его город",
      `Доступный локальный контекст для ${context.city}, ${context.countryName}.`,
      pick(facts, ["weather"]),
      "Историческая погода или локальный контекст для этого города пока не подтверждены.",
    ),
    chapter(
      "culture",
      "Что слушали и смотрели",
      "Культурные материалы с явной точностью: день, месяц, год или эпоха.",
      pick(facts, ["movie", "music"]),
      "Подтверждённых культурных материалов с источником пока нет.",
    ),
    chapter(
      "prices",
      "Сколько стоила обычная жизнь",
      "Только утверждённые редакционные ценовые данные.",
      pick(facts, ["price"]),
      "Утверждённых ценовых данных для этой страны и года пока нет.",
    ),
    chapter(
      "sameBirthdayPeople",
      "Они родились в один день",
      "Известные люди с той же датой рождения — только из разрешённых источников.",
      pick(facts, ["person"]),
      "Проверенных людей с той же датой рождения пока не найдено.",
    ),
    {
      id: "personalBridge",
      title: "А дальше началась его история",
      subtitle: "Переход от исторических материалов к личным воспоминаниям семьи.",
      cards: [],
      coverage: "empty",
      missingReason: "Личный слой появится после ответов семьи.",
      availableExactnessLevels: [],
    },
    {
      id: "giftContinuation",
      title: "Сохранить этот день",
      subtitle: "Печатное продолжение выпуска — по запросу, без выдуманных сроков и цен.",
      cards: [],
      coverage: "empty",
      missingReason: "Рекомендации появятся после сохранения выпуска и интереса к подарку.",
      availableExactnessLevels: [],
    },
  ];
}
