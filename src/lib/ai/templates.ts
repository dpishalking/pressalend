type TemplateInput = {
  recipientName: string;
  city?: string;
  date: string;
  relationship?: string;
};

const relationRu: Record<string, string> = {
  father: "папы",
  mother: "мамы",
  spouse: "партнёра",
  grandparent: "бабушки или дедушки",
  child: "ребёнка",
  sibling: "брата или сестры",
  friend: "друга",
  colleague: "коллеги",
  other: "близкого человека",
};

function formatDateRu(date: string): string {
  const parsed = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return date;
  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}

function location(input: TemplateInput): string {
  return input.city ? ` в ${input.city}` : "";
}

export function createHeadline(input: TemplateInput): string {
  return `Пока мир жил своей жизнью${location(input)} появился ${input.recipientName}`;
}

export function createSubtitle(input: TemplateInput): string {
  const date = formatDateRu(input.date);
  const relation = relationRu[input.relationship ?? ""] ?? "близкого человека";
  return `${date}. Персональный выпуск о мире в день рождения ${relation}.`;
}

export function createAtmosphere(input: TemplateInput): string {
  const date = formatDateRu(input.date);
  return `Мир менялся быстро. Люди читали газеты, ходили в кино и слушали радио. А для одной семьи главным событием ${date.toLowerCase()} стало другое: родился ${input.recipientName}${location(input)}.`;
}

export function createTransitions(input: TemplateInput): string[] {
  return [
    `Начнём с ${formatDateRu(input.date)} и истории ${input.recipientName}.`,
    "Дальше — события, люди и детали эпохи, которые удалось подтвердить источниками.",
    "А в финале — то, что можно сохранить как настоящий подарок.",
  ];
}

type PersonalTemplateInput = {
  recipientName: string;
  valuedFor: string;
  signaturePhrase: string;
  familyMemory: string;
};

/** Template-only editorial rewrite — never invents traits beyond answers. */
export function createPersonalHeadline(input: PersonalTemplateInput): string {
  return `${input.recipientName}: за то, что ${input.valuedFor.trim().replace(/\.$/, "")}`;
}

export function createQuoteOfIssue(input: PersonalTemplateInput): string {
  return input.signaturePhrase.trim();
}

export function createFamilyColumn(input: PersonalTemplateInput): string {
  return [
    `Семья особенно ценит в ${input.recipientName} вот что: ${input.valuedFor.trim()}`,
    `Фраза, которая сразу приходит на ум: «${input.signaturePhrase.trim()}».`,
    `Случай, который вспоминают чаще всего: ${input.familyMemory.trim()}`,
  ].join(" ");
}
