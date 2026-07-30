export type SourceFactCategory =
  | "history"
  | "person"
  | "movie"
  | "music"
  | "sport"
  | "price"
  | "weather";

export type SourceFactExactness = "exact_day" | "same_month" | "same_year" | "era";

export type SourceFact = {
  id: string;
  category: SourceFactCategory;
  title: string;
  summary: string;
  exactness: SourceFactExactness;
  sourceName: string;
  sourceUrl?: string;
  eventDate?: string;
  countryCode?: string;
  imageUrl?: string;
  confidence: "high" | "medium" | "editorial";
};

export type NarrativeChapterId =
  | "cover"
  | "exactDay"
  | "localWorld"
  | "culture"
  | "prices"
  | "sameBirthdayPeople"
  | "personalBridge"
  | "giftContinuation";

export type NarrativeChapter = {
  id: NarrativeChapterId;
  title: string;
  subtitle: string;
  cards: SourceFact[];
  coverage: "full" | "partial" | "empty";
  missingReason?: string;
  availableExactnessLevels: Array<"exact_day" | "same_month" | "same_year" | "era">;
};

export type GeneratedContent = {
  headline: string;
  subtitle: string;
  atmosphere: string;
  transitions: string[];
  facts: SourceFact[];
  chapters?: NarrativeChapter[];
  disclaimer?: string;
};

export type StoryPreview = {
  slug: string;
  recipientName: string;
  birthDate: string;
  city?: string;
  countryName?: string;
  headline: string;
  subtitle: string;
  coverImageUrl?: string;
  facts: SourceFact[];
};

export type LeadTemperature = "cold" | "interested" | "warm" | "hot";
