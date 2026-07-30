import type { LeadTemperature } from "@/types/source-fact";
import type { CreateStoryInput, LeadFormInput } from "@/lib/validation/schemas";

export type LeadScoreInput = Partial<
  Pick<CreateStoryInput, "occasion" | "relationship">
> & {
  contact?: Pick<LeadFormInput, "contact"> | string | null;
  urgency?: "today_tomorrow" | "week" | "days_8_14" | "month" | "later" | "just_browsing";
  requestedNewspaper?: boolean;
  hasDeliveryAddress?: boolean;
  examplesClicked?: boolean;
  contactName?: string;
  recipientName?: string;
  city?: string;
  countryName?: string;
  birthDate?: string;
  desiredReaction?: string[];
  deliveryCountry?: string;
  giftInterest?: string;
  occasionDate?: string;
};

export type LeadScore = { score: number; temperature: LeadTemperature };

const temperatureLabel: Record<LeadTemperature, string> = {
  cold: "холодный",
  interested: "заинтересованный",
  warm: "тёплый",
  hot: "горячий",
};

function hasContact(contact: LeadScoreInput["contact"]): boolean {
  if (!contact) return false;
  return typeof contact === "string" ? Boolean(contact.trim()) : Boolean(contact.contact.trim());
}

export function scoreLead(input: LeadScoreInput): LeadScore {
  let score = 0;

  if (hasContact(input.contact)) score += 20;
  if (input.urgency === "today_tomorrow") score += 25;
  if (input.urgency === "week") score += 20;
  if (input.urgency === "days_8_14") score += 15;
  if (input.occasion === "jubilee") score += 10;
  if (["father", "mother", "spouse", "grandparent"].includes(input.relationship ?? "")) score += 10;
  if (input.requestedNewspaper) score += 20;
  if (input.hasDeliveryAddress) score += 10;
  if (input.examplesClicked) score += 5;

  score = Math.min(100, score);
  const temperature: LeadTemperature =
    score >= 70 ? "hot" : score >= 50 ? "warm" : score >= 30 ? "interested" : "cold";
  return { score, temperature };
}

export function buildLeadSummary(input: LeadScoreInput): string {
  const { score, temperature } = scoreLead(input);
  const who = input.contactName?.trim() || "Клиент";
  const recipient = input.recipientName?.trim() || "получателя";
  const relation =
    input.relationship === "father"
      ? "папе"
      : input.relationship === "mother"
        ? "маме"
        : input.relationship === "spouse"
          ? "партнёру"
          : input.relationship === "grandparent"
            ? "бабушке или дедушке"
            : `человеку (${input.relationship ?? "другое"})`;
  const occasion =
    input.occasion === "jubilee"
      ? "на юбилей"
      : input.occasion === "birthday"
        ? "на день рождения"
        : input.occasion
          ? `на повод «${input.occasion}»`
          : "";
  const place = [input.city, input.countryName].filter(Boolean).join(", ");
  const reactions = input.desiredReaction?.length
    ? `Желаемая реакция: ${input.desiredReaction.join(", ")}.`
    : "";
  const interest = input.giftInterest
    ? `Интерес: ${input.giftInterest}.`
    : input.requestedNewspaper
      ? "Интерес: оригинальная газета со дня рождения."
      : "";
  const delivery = input.deliveryCountry ? `Страна доставки: ${input.deliveryCountry}.` : "";
  const birth = input.birthDate
    ? `Получатель родился ${input.birthDate}${place ? ` в ${place}` : ""}.`
    : "";

  return [
    `${who} создаёт подарок ${relation} ${recipient} ${occasion}.`.replace(/\s+/g, " ").trim(),
    birth,
    reactions,
    interest,
    delivery,
    `Скоринг: ${score}, ${temperatureLabel[temperature]} лид.`,
  ]
    .filter(Boolean)
    .join(" ");
}
