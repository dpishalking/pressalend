import type { CreateStoryInput } from "@/lib/validation/schemas";

export type GiftRecommendation = {
  id:
    | "newspaper"
    | "personal_magazine"
    | "congratulatory_song"
    | "digital_newspaper"
    | "family_edition"
    | "life_book"
    | "relationship_magazine"
    | "party_newspaper";
  title: string;
  reason: string;
  alreadyHave: string[];
  stillNeeded: string[];
  nextStep: string;
};

export type GiftRecommendationInput = Pick<
  CreateStoryInput,
  "desiredReaction" | "relationship" | "occasion"
> & {
  urgency?: "today_tomorrow" | "week" | "days_8_14" | "month" | "later" | "just_browsing";
  photoCount?: number;
  familyMemoryCount?: number;
  historyFactCount?: number;
  hasCover?: boolean;
  hasOriginalNewspaperInterest?: boolean;
  deliveryCountry?: string;
};

const products: Record<
  GiftRecommendation["id"],
  Omit<GiftRecommendation, "alreadyHave" | "stillNeeded" | "nextStep" | "reason"> & {
    baseReason: string;
  }
> = {
  newspaper: {
    id: "newspaper",
    title: "Оригинальная газета со дня рождения",
    baseReason: "Главный подарок: выпуск той даты с персональной обложкой.",
  },
  personal_magazine: {
    id: "personal_magazine",
    title: "Персональный журнал",
    baseReason: "Подходит, когда уже есть первая полоса и семейные материалы.",
  },
  congratulatory_song: {
    id: "congratulatory_song",
    title: "Поздравительная песня",
    baseReason: "Быстрый эмоциональный подарок, когда дата уже близко.",
  },
  digital_newspaper: {
    id: "digital_newspaper",
    title: "Цифровая газета",
    baseReason: "Можно отправить сразу и сохранить в семейном архиве.",
  },
  family_edition: {
    id: "family_edition",
    title: "Семейное издание",
    baseReason: "Когда в выпуске уже собираются воспоминания родственников.",
  },
  life_book: {
    id: "life_book",
    title: "Книга жизни",
    baseReason: "Тёплый формат для старшего поколения.",
  },
  relationship_magazine: {
    id: "relationship_magazine",
    title: "Журнал об истории отношений",
    baseReason: "Для поводов, связанных с парой и общей датой.",
  },
  party_newspaper: {
    id: "party_newspaper",
    title: "Праздничная газета",
    baseReason: "Когда гости должны рассматривать подарок и включаться в историю.",
  },
};

function inventory(input: GiftRecommendationInput) {
  const alreadyHave: string[] = [];
  if (input.hasCover) alreadyHave.push("первая полоса");
  if ((input.historyFactCount ?? 0) > 0) {
    alreadyHave.push(`${input.historyFactCount} исторических материалов`);
  }
  if ((input.familyMemoryCount ?? 0) > 0) {
    alreadyHave.push(`${input.familyMemoryCount} семейных воспоминаний`);
  }
  if ((input.photoCount ?? 0) > 0) {
    alreadyHave.push(`${input.photoCount} фотографий`);
  }
  return alreadyHave;
}

function enrich(
  id: GiftRecommendation["id"],
  input: GiftRecommendationInput,
): GiftRecommendation {
  const product = products[id];
  const alreadyHave = inventory(input);
  const stillNeeded: string[] = [];
  if (id === "personal_magazine" && (input.familyMemoryCount ?? 0) < 3) {
    stillNeeded.push("ещё семейные воспоминания");
  }
  if (id === "family_edition" && (input.familyMemoryCount ?? 0) < 2) {
    stillNeeded.push("пригласить родственников");
  }
  if ((id === "newspaper" || id === "life_book") && !input.deliveryCountry) {
    stillNeeded.push("страна и город доставки");
  }
  if ((input.photoCount ?? 0) < 1) stillNeeded.push("хотя бы одна фотография");

  return {
    id: product.id,
    title: product.title,
    reason: alreadyHave.length
      ? `${product.baseReason} У вас уже собраны: ${alreadyHave.join(", ")}.`
      : product.baseReason,
    alreadyHave,
    stillNeeded,
    nextStep: stillNeeded.length
      ? `Следующий шаг: ${stillNeeded[0]}.`
      : "Следующий шаг: оставить запрос на этот формат.",
  };
}

export function recommendGifts(input: GiftRecommendationInput): GiftRecommendation[] {
  const ids: GiftRecommendation["id"][] = [];
  const urgent = input.urgency === "today_tomorrow" || input.urgency === "week";
  const reactions = input.desiredReaction ?? [];
  const touching = reactions.includes("touching");
  const funOrGuests = reactions.includes("fun") || reactions.includes("guests_attention");
  const familyHeirloom = reactions.includes("family_heirloom");
  const elder =
    input.relationship === "grandparent" ||
    input.relationship === "father" ||
    input.relationship === "mother";
  const couple =
    input.occasion === "anniversary" ||
    input.occasion === "wedding" ||
    input.relationship === "spouse";
  const richPersonal =
    (input.familyMemoryCount ?? 0) >= 2 || (input.photoCount ?? 0) >= 3;
  const historyInterest = (input.historyFactCount ?? 0) >= 2;

  if (input.hasOriginalNewspaperInterest || historyInterest) ids.push("newspaper");
  if (richPersonal || (touching && !urgent)) ids.push("personal_magazine");
  if (urgent) ids.push("congratulatory_song", "digital_newspaper");
  if (familyHeirloom || (input.familyMemoryCount ?? 0) >= 1) ids.push("family_edition");
  if (elder) ids.push("life_book");
  if (couple) ids.push("relationship_magazine");
  if (funOrGuests) ids.push("party_newspaper");
  if (!ids.length) ids.push("newspaper", "digital_newspaper");

  return [...new Set(ids)].slice(0, 3).map((id) => enrich(id, input));
}
